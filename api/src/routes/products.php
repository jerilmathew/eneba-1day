<?php

declare(strict_types=1);

use App\Db;
use App\Json;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\App;

const PRODUCTS_PER_PAGE = 12;

// Allowed sort values, mapped to SQL. Only these strings ever reach the
// query, so ORDER BY can't be used for SQL injection.
const PRODUCT_SORTS = [
    'name'       => 'p.title ASC',
    'price_asc'  => 'best.price_cents ASC NULLS LAST, p.title ASC',
    'price_desc' => 'best.price_cents DESC NULLS LAST, p.title ASC',
    'newest'     => 'p.release_date DESC NULLS LAST, p.title ASC',
];

// Every product with its cheapest offer that still has unsold keys.
// Products with no stock keep NULL prices (shown as "Out of stock").
const PRODUCTS_FROM = <<<SQL
    FROM products p
    LEFT JOIN LATERAL (
        SELECT o.price_cents, o.old_price_cents
        FROM offers o
        WHERE o.product_id = p.id
          AND EXISTS (
              SELECT 1 FROM product_keys k
              WHERE k.offer_id = o.id AND k.order_item_id IS NULL
          )
        ORDER BY o.price_cents
        LIMIT 1
    ) best ON true
    SQL;

return function (App $app): void {
    // GET /api/products?platform=&region=&type=&min_price=&max_price=&sort=&page=
    // Prices in the query are in euros (e.g. min_price=10.50).
    $app->get('/api/products', function (Request $request, Response $response) {
        $query = $request->getQueryParams();
        $where = [];
        $params = [];

        foreach (['platform', 'region', 'type'] as $field) {
            if (($query[$field] ?? '') !== '') {
                $where[] = "p.$field = :$field";
                $params[$field] = $query[$field];
            }
        }

        foreach (['min_price' => '>=', 'max_price' => '<='] as $field => $operator) {
            $value = $query[$field] ?? '';
            if ($value === '') {
                continue;
            }
            if (!is_numeric($value) || $value < 0) {
                return Json::error($response, "$field must be a positive number", 422);
            }
            $where[] = "best.price_cents $operator :$field";
            $params[$field] = (int) round($value * 100);
        }

        $sort = $query['sort'] ?? 'name';
        if (!isset(PRODUCT_SORTS[$sort])) {
            return Json::error($response, 'sort must be one of: ' . implode(', ', array_keys(PRODUCT_SORTS)), 422);
        }

        $page = filter_var($query['page'] ?? 1, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($page === false) {
            return Json::error($response, 'page must be a whole number from 1', 422);
        }

        $whereSql = $where ? 'WHERE ' . implode(' AND ', $where) : '';
        $db = Db::get();

        $count = $db->prepare('SELECT COUNT(*) ' . PRODUCTS_FROM . " $whereSql");
        $count->execute($params);
        $total = (int) $count->fetchColumn();

        $list = $db->prepare(
            'SELECT p.id, p.slug, p.title, p.platform, p.region, p.type, p.cover_url, p.release_date,
                    best.price_cents, best.old_price_cents '
            . PRODUCTS_FROM
            . " $whereSql ORDER BY " . PRODUCT_SORTS[$sort]
            . ' LIMIT :limit OFFSET :offset'
        );
        $list->execute($params + [
            'limit'  => PRODUCTS_PER_PAGE,
            'offset' => ($page - 1) * PRODUCTS_PER_PAGE,
        ]);

        return Json::send($response, [
            'items'       => $list->fetchAll(),
            'page'        => $page,
            'per_page'    => PRODUCTS_PER_PAGE,
            'total'       => $total,
            'total_pages' => (int) ceil($total / PRODUCTS_PER_PAGE),
        ]);
    });

    // GET /api/products/filters: the choices the store's filter sidebar offers.
    $app->get('/api/products/filters', function (Request $request, Response $response) {
        $db = Db::get();
        $distinct = fn (string $column) => $db
            ->query("SELECT DISTINCT $column FROM products ORDER BY $column")
            ->fetchAll(PDO::FETCH_COLUMN);

        $prices = $db->query(
            'SELECT MIN(best.price_cents) AS min_price_cents, MAX(best.price_cents) AS max_price_cents '
            . PRODUCTS_FROM
        )->fetch();

        return Json::send($response, [
            'platforms' => $distinct('platform'),
            'regions'   => $distinct('region'),
            'types'     => $distinct('type'),
            ...$prices,
        ]);
    });
};
