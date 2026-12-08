<?php

declare(strict_types=1);

use App\Auth;
use App\Db;
use App\Json;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\App;
use Slim\Routing\RouteCollectorProxy;

// Simulated payment: the card number decides the outcome. No real money.
const TEST_CARDS = [
    '4242' => null,                   // success
    '0002' => 'Your card was declined',
    '9995' => 'Insufficient funds on this card',
];

const MAX_QUANTITY = 10;

/** One order with its lines; keys are included only once it is paid. */
function loadOrder(PDO $db, int $orderId, int $userId): ?array
{
    $stmt = $db->prepare('SELECT id, status, total_cents, created_at FROM orders WHERE id = :id AND user_id = :user');
    $stmt->execute(['id' => $orderId, 'user' => $userId]);
    $order = $stmt->fetch();
    if (!$order) {
        return null;
    }

    $items = $db->prepare(
        'SELECT oi.id, oi.offer_id, oi.quantity, oi.unit_price_cents,
                p.slug, p.title, p.platform, p.region, p.cover_url, s.name AS seller
         FROM order_items oi
         JOIN offers o ON o.id = oi.offer_id
         JOIN products p ON p.id = o.product_id
         JOIN sellers s ON s.id = o.seller_id
         WHERE oi.order_id = :id
         ORDER BY oi.id'
    );
    $items->execute(['id' => $orderId]);
    $order['items'] = $items->fetchAll();

    $keys = $db->prepare('SELECT code FROM product_keys WHERE order_item_id = :item ORDER BY id');
    foreach ($order['items'] as &$item) {
        $item['keys'] = [];
        if ($order['status'] === 'paid') {
            $keys->execute(['item' => $item['id']]);
            $item['keys'] = $keys->fetchAll(PDO::FETCH_COLUMN);
        }
    }
    unset($item); // end the reference used by the loop above

    return $order;
}

return function (App $app): void {
    // Every orders route needs a signed-in user.
    $app->group('/api/orders', function (RouteCollectorProxy $group) {

        // POST /api/orders { items: [{ offer_id, quantity }] }
        // Checks stock and creates a pending order with today's prices.
        $group->post('', function (Request $request, Response $response) {
            $body = (array) $request->getParsedBody();
            $wanted = []; // offer_id => quantity (repeated offers are added up)
            foreach ((array) ($body['items'] ?? []) as $line) {
                $offerId = filter_var($line['offer_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
                $quantity = filter_var($line['quantity'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
                if ($offerId === false || $quantity === false) {
                    return Json::error($response, 'Each item needs an offer_id and a quantity of at least 1', 422);
                }
                $wanted[$offerId] = ($wanted[$offerId] ?? 0) + $quantity;
            }
            if (!$wanted) {
                return Json::error($response, 'The cart is empty', 422);
            }

            $db = Db::get();
            $db->beginTransaction();
            try {
                $offer = $db->prepare(
                    'SELECT o.id, o.price_cents, p.title,
                            (SELECT COUNT(*) FROM product_keys k WHERE k.offer_id = o.id AND k.order_item_id IS NULL) AS stock
                     FROM offers o JOIN products p ON p.id = o.product_id
                     WHERE o.id = :id'
                );
                $lines = [];
                $total = 0;
                foreach ($wanted as $offerId => $quantity) {
                    $offer->execute(['id' => $offerId]);
                    $row = $offer->fetch();
                    if (!$row) {
                        $db->rollBack();
                        return Json::error($response, "Offer $offerId does not exist", 422);
                    }
                    if ($quantity > MAX_QUANTITY) {
                        $db->rollBack();
                        return Json::error($response, "At most " . MAX_QUANTITY . " keys of {$row['title']} per order", 422);
                    }
                    if ($row['stock'] < $quantity) {
                        $db->rollBack();
                        $left = (int) $row['stock'];
                        return Json::error($response, $left === 0
                            ? "{$row['title']} is sold out at this seller"
                            : "Only $left left of {$row['title']} at this seller", 409);
                    }
                    $lines[] = [$offerId, $quantity, (int) $row['price_cents']];
                    $total += $quantity * (int) $row['price_cents'];
                }

                $order = $db->prepare("INSERT INTO orders (user_id, status, total_cents) VALUES (:user, 'pending', :total) RETURNING id");
                $order->execute(['user' => $request->getAttribute('user_id'), 'total' => $total]);
                $orderId = (int) $order->fetchColumn();

                // The price is copied onto the order line, so later price changes don't alter the order.
                $item = $db->prepare('INSERT INTO order_items (order_id, offer_id, quantity, unit_price_cents) VALUES (:order, :offer, :qty, :price)');
                foreach ($lines as [$offerId, $quantity, $price]) {
                    $item->execute(['order' => $orderId, 'offer' => $offerId, 'qty' => $quantity, 'price' => $price]);
                }
                $db->commit();
            } catch (Throwable $e) {
                $db->rollBack();
                throw $e;
            }

            return Json::send($response, loadOrder($db, $orderId, $request->getAttribute('user_id')), 201);
        });

        // POST /api/orders/{id}/pay { card: "4242" }
        // Simulated payment. On success, assigns the keys and marks the order paid.
        $group->post('/{id:[0-9]+}/pay', function (Request $request, Response $response, array $args) {
            $userId = $request->getAttribute('user_id');
            $orderId = (int) $args['id'];
            $card = preg_replace('/\D/', '', (string) (((array) $request->getParsedBody())['card'] ?? ''));
            $card = substr($card, -4); // the last four digits pick the test outcome

            if (!array_key_exists($card, TEST_CARDS)) {
                return Json::error($response, 'Use one of the test cards: 4242 (success), 0002 (declined), 9995 (insufficient funds)', 422);
            }

            $db = Db::get();
            $db->beginTransaction();
            try {
                // Lock the order row: paying the same order twice at once waits here.
                $stmt = $db->prepare('SELECT status FROM orders WHERE id = :id AND user_id = :user FOR UPDATE');
                $stmt->execute(['id' => $orderId, 'user' => $userId]);
                $status = $stmt->fetchColumn();
                if ($status === false) {
                    $db->rollBack();
                    return Json::error($response, 'Order not found', 404); // also for other users' orders
                }
                if ($status !== 'pending') {
                    $db->rollBack();
                    return Json::error($response, "This order is already $status", 409);
                }

                $declined = TEST_CARDS[$card];
                if ($declined !== null) {
                    $db->prepare("UPDATE orders SET status = 'failed' WHERE id = :id")->execute(['id' => $orderId]);
                    $db->commit();
                    return Json::error($response, $declined, 402);
                }

                // Take unsold keys for each line. FOR UPDATE SKIP LOCKED locks the
                // rows we take and skips rows another buyer has locked, so two
                // buyers paying at the same moment never get the same key.
                $items = $db->prepare('SELECT oi.id, oi.offer_id, oi.quantity, p.title
                    FROM order_items oi JOIN offers o ON o.id = oi.offer_id JOIN products p ON p.id = o.product_id
                    WHERE oi.order_id = :id');
                $items->execute(['id' => $orderId]);
                $takeKeys = $db->prepare('SELECT id FROM product_keys
                    WHERE offer_id = :offer AND order_item_id IS NULL
                    ORDER BY id LIMIT :qty FOR UPDATE SKIP LOCKED');
                $assign = $db->prepare('UPDATE product_keys SET order_item_id = :item WHERE id = :key');

                foreach ($items->fetchAll() as $item) {
                    $takeKeys->execute(['offer' => $item['offer_id'], 'qty' => $item['quantity']]);
                    $keyIds = $takeKeys->fetchAll(PDO::FETCH_COLUMN);
                    if (count($keyIds) < $item['quantity']) {
                        // Someone bought the last keys after this order was created.
                        $db->rollBack();
                        $db->prepare("UPDATE orders SET status = 'failed' WHERE id = :id AND status = 'pending'")->execute(['id' => $orderId]);
                        return Json::error($response, "Sorry, {$item['title']} sold out while you were paying. You have not been charged.", 409);
                    }
                    foreach ($keyIds as $keyId) {
                        $assign->execute(['item' => $item['id'], 'key' => $keyId]);
                    }
                }

                $db->prepare("UPDATE orders SET status = 'paid' WHERE id = :id")->execute(['id' => $orderId]);
                $db->commit();
            } catch (Throwable $e) {
                if ($db->inTransaction()) {
                    $db->rollBack();
                }
                throw $e;
            }

            return Json::send($response, loadOrder($db, $orderId, $userId));
        });

        // GET /api/orders: the user's order history, newest first.
        $group->get('', function (Request $request, Response $response) {
            $stmt = Db::get()->prepare(
                'SELECT ord.id, ord.status, ord.total_cents, ord.created_at,
                        SUM(oi.quantity) AS key_count,
                        (ARRAY_AGG(p.title ORDER BY oi.id))[1] AS first_title,
                        (ARRAY_AGG(p.cover_url ORDER BY oi.id))[1] AS first_cover_url,
                        (ARRAY_AGG(p.slug ORDER BY oi.id))[1] AS first_slug,
                        COUNT(oi.id) AS line_count,
                        json_agg(p.cover_url ORDER BY oi.id) AS covers
                 FROM orders ord
                 JOIN order_items oi ON oi.order_id = ord.id
                 JOIN offers o ON o.id = oi.offer_id
                 JOIN products p ON p.id = o.product_id
                 WHERE ord.user_id = :user
                 GROUP BY ord.id
                 ORDER BY ord.created_at DESC, ord.id DESC'
            );
            $stmt->execute(['user' => $request->getAttribute('user_id')]);
            $orders = $stmt->fetchAll();
            foreach ($orders as &$order) {
                $order['covers'] = array_slice(json_decode($order['covers'], true), 0, 3); // up to 3, for a small stack
            }
            unset($order);

            return Json::send($response, $orders);
        });

        // GET /api/orders/{id}: one order, with its keys if paid. Only the owner sees it.
        $group->get('/{id:[0-9]+}', function (Request $request, Response $response, array $args) {
            $order = loadOrder(Db::get(), (int) $args['id'], $request->getAttribute('user_id'));
            if (!$order) {
                return Json::error($response, 'Order not found', 404);
            }

            return Json::send($response, $order);
        });
    })->add(Auth::required());
};
