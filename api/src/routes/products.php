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
    // Only with ?q=: titles starting with the query first, then closest match.
    'relevance'  => "(p.title ILIKE :q_prefix || '%') DESC, similarity(p.title, :q_score) DESC, p.title ASC",
];

// Typo-tolerant title match (pg_trgm). ILIKE catches partial names ("cyber"),
// word_similarity catches misspellings ("mincraft", "eldn ring").
// ILIKE can use the GIN trigram index; word_similarity() as a function can't,
// so it checks every row. Fine for 25 products (see the README for scale).
// Each placeholder is used once because PDO's native prepares don't allow
// repeating a name; all of them are bound to the same search text.
const SEARCH_MATCH = "(p.title ILIKE '%' || :q_like || '%' OR word_similarity(:q_word, p.title) > 0.3)";

/** Parameters for SEARCH_MATCH (and the relevance sort when $withSort). */
function searchParams(string $q, bool $withSort): array
{
    $params = ['q_like' => $q, 'q_word' => $q];
    return $withSort ? $params + ['q_prefix' => $q, 'q_score' => $q] : $params;
}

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
    // GET /api/products?q=&platform=&region=&type=&min_price=&max_price=&sort=&page=
    // Prices in the query are in euros (e.g. min_price=10.50).
    $app->get('/api/products', function (Request $request, Response $response) {
        $query = $request->getQueryParams();
        $where = [];
        $params = [];

        $q = trim((string) ($query['q'] ?? ''));
        if ($q !== '') {
            $where[] = SEARCH_MATCH;
            $params = searchParams($q, false);
        }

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

        $sort = $query['sort'] ?? ($q !== '' ? 'relevance' : 'name');
        if (!isset(PRODUCT_SORTS[$sort]) || ($sort === 'relevance' && $q === '')) {
            return Json::error($response, 'sort must be one of: ' . implode(', ', array_keys(PRODUCT_SORTS))
                . ' (relevance only with q)', 422);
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
        $sortParams = $sort === 'relevance' ? searchParams($q, true) : [];
        $list->execute($params + $sortParams + [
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

    // GET /api/search/suggest?q=: up to 6 quick matches for the header search box.
    $app->get('/api/search/suggest', function (Request $request, Response $response) {
        $q = trim((string) ($request->getQueryParams()['q'] ?? ''));
        if ($q === '') {
            return Json::send($response, []);
        }

        $stmt = Db::get()->prepare(
            'SELECT p.slug, p.title, p.platform, p.cover_url, best.price_cents '
            . PRODUCTS_FROM
            . ' WHERE ' . SEARCH_MATCH
            . ' ORDER BY ' . PRODUCT_SORTS['relevance']
            . ' LIMIT 6'
        );
        $stmt->execute(searchParams($q, true));

        return Json::send($response, $stmt->fetchAll());
    });

    // GET /api/products/{slug}: one product with all its offers, cheapest first.
    // Registered after /api/products/filters; Slim matches fixed paths first anyway.
    $app->get('/api/products/{slug}', function (Request $request, Response $response, array $args) {
        $db = Db::get();

        $product = $db->prepare(
            'SELECT p.id, p.slug, p.title, p.description, p.platform, p.region, p.type, p.cover_url,
                    p.release_date, best.price_cents, best.old_price_cents '
            . PRODUCTS_FROM
            . ' WHERE p.slug = :slug'
        );
        $product->execute(['slug' => $args['slug']]);
        $row = $product->fetch();
        if (!$row) {
            return Json::error($response, 'Product not found', 404);
        }

        // stock = unsold keys for that offer. Sold-out offers stay in the list.
        $offers = $db->prepare(
            'SELECT o.id, s.name AS seller, s.rating AS seller_rating,
                    o.price_cents, o.old_price_cents,
                    (SELECT COUNT(*) FROM product_keys k
                     WHERE k.offer_id = o.id AND k.order_item_id IS NULL) AS stock
             FROM offers o
             JOIN sellers s ON s.id = o.seller_id
             WHERE o.product_id = :id
             ORDER BY o.price_cents, s.name'
        );
        $offers->execute(['id' => $row['id']]);
        // PDO returns NUMERIC columns as strings; send the rating as a number.
        $row['offers'] = array_map(
            fn (array $offer) => [...$offer, 'seller_rating' => (float) $offer['seller_rating']],
            $offers->fetchAll()
        );

        return Json::send($response, $row);
    });
};
