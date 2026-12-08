<?php

declare(strict_types=1);

use App\Db;
use App\Json;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\App;

// Where the frontend fetches each block type's content from.
const HOME_BLOCK_SOURCES = [
    'banner'      => '/api/home/banners',
    'bestsellers' => '/api/home/bestsellers',
    'deals'       => '/api/home/deals',
    'platforms'   => '/api/home/platforms',
];

// Product rows on the homepage return the same fields as the store list,
// so the frontend shows them with the same ProductCard.
const HOME_PRODUCT_COLUMNS = 'p.id, p.slug, p.title, p.platform, p.region, p.type, p.cover_url, p.release_date,
                              best.price_cents, best.old_price_cents';

return function (App $app): void {
    // GET /api/home: the homepage layout, in order. The homepage knows
    // nothing else; each block fetches its own content from `source`.
    $app->get('/api/home', function (Request $request, Response $response) {
        $rows = Db::get()->query('SELECT type, title FROM homepage_blocks ORDER BY position, id')->fetchAll();

        $blocks = array_map(fn (array $row) => $row + ['source' => HOME_BLOCK_SOURCES[$row['type']]], $rows);

        return Json::send($response, $blocks);
    });

    // GET /api/home/banners: banner block content.
    $app->get('/api/home/banners', function (Request $request, Response $response) {
        $rows = Db::get()
            ->query('SELECT id, title, subtitle, image_url, link FROM banners ORDER BY position, id')
            ->fetchAll();

        return Json::send($response, $rows);
    });

    // GET /api/home/bestsellers: top 8 in-stock products by keys sold in paid
    // orders. Before anything is sold every count is 0, so the newest products
    // fill the row until real sales exist.
    $app->get('/api/home/bestsellers', function (Request $request, Response $response) {
        $rows = Db::get()->query(
            'SELECT ' . HOME_PRODUCT_COLUMNS . ', COALESCE(sold.quantity, 0) AS sold '
            . PRODUCTS_FROM . '
            LEFT JOIN (
                SELECT o.product_id, SUM(oi.quantity) AS quantity
                FROM order_items oi
                JOIN orders ord ON ord.id = oi.order_id AND ord.status = \'paid\'
                JOIN offers o ON o.id = oi.offer_id
                GROUP BY o.product_id
            ) sold ON sold.product_id = p.id
            WHERE best.price_cents IS NOT NULL
            ORDER BY sold DESC, p.release_date DESC NULLS LAST, p.title
            LIMIT 8'
        )->fetchAll();

        return Json::send($response, $rows);
    });

    // GET /api/home/deals: top 8 products whose cheapest in-stock offer is
    // discounted, biggest discount first. One card per product, so a game
    // with two discounted offers doesn't fill the row twice.
    $app->get('/api/home/deals', function (Request $request, Response $response) {
        $rows = Db::get()->query(
            'SELECT ' . HOME_PRODUCT_COLUMNS . ' '
            . PRODUCTS_FROM . '
            WHERE best.old_price_cents IS NOT NULL
            ORDER BY best.price_cents::float / best.old_price_cents, p.title
            LIMIT 8'
        )->fetchAll();

        return Json::send($response, $rows);
    });

    // GET /api/home/platforms: one tile per platform, with how many products it
    // has, the cheapest price and three covers (newest first) for a collage.
    $app->get('/api/home/platforms', function (Request $request, Response $response) {
        $rows = Db::get()->query(
            'SELECT p.platform,
                    COUNT(*) AS product_count,
                    MIN(best.price_cents) AS from_price_cents,
                    json_agg(p.cover_url ORDER BY p.release_date DESC NULLS LAST) AS covers '
            . PRODUCTS_FROM . '
            GROUP BY p.platform
            ORDER BY product_count DESC, p.platform'
        )->fetchAll();

        // json_agg comes back as JSON text; keep the first three covers.
        foreach ($rows as &$row) {
            $row['covers'] = array_slice(array_values(array_filter(json_decode($row['covers'], true))), 0, 3);
        }
        unset($row);

        return Json::send($response, $rows);
    });
};
