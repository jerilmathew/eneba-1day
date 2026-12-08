-- Database schema. Safe to re-run: it drops and recreates everything.
--
-- The key idea: a product is the game, an offer is one seller's price for it,
-- and a product_key is one sellable code belonging to an offer. A product's
-- displayed price is its cheapest offer that still has unsold keys.

SET client_min_messages = warning; -- hide "does not exist, skipping" notices

CREATE EXTENSION IF NOT EXISTS pg_trgm;

DROP TABLE IF EXISTS homepage_blocks, banners, order_items, orders,
    product_keys, offers, sellers, products, users CASCADE;

CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name          TEXT NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE products (
    id           SERIAL PRIMARY KEY,
    slug         TEXT NOT NULL UNIQUE,
    title        TEXT NOT NULL,
    description  TEXT NOT NULL,
    platform     TEXT NOT NULL,              -- Steam, PSN, Xbox, Nintendo
    region       TEXT NOT NULL,              -- Global, EU
    type         TEXT NOT NULL CHECK (type IN ('game', 'dlc', 'subscription', 'gift_card')),
    cover_url    TEXT,                       -- NULL: the frontend draws a coloured placeholder
    release_date DATE
);

CREATE TABLE sellers (
    id     SERIAL PRIMARY KEY,
    name   TEXT NOT NULL UNIQUE,
    rating NUMERIC(2, 1) NOT NULL CHECK (rating BETWEEN 0 AND 5)
);

CREATE TABLE offers (
    id              SERIAL PRIMARY KEY,
    product_id      INT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    seller_id       INT NOT NULL REFERENCES sellers (id) ON DELETE CASCADE,
    price_cents     INT NOT NULL CHECK (price_cents > 0),
    old_price_cents INT CHECK (old_price_cents > price_cents), -- set = this offer is a deal
    UNIQUE (product_id, seller_id)
);

CREATE TABLE orders (
    id          SERIAL PRIMARY KEY,
    user_id     INT NOT NULL REFERENCES users (id),
    status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed')),
    total_cents INT NOT NULL CHECK (total_cents >= 0),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
    id               SERIAL PRIMARY KEY,
    order_id         INT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    offer_id         INT NOT NULL REFERENCES offers (id),
    quantity         INT NOT NULL CHECK (quantity > 0),
    unit_price_cents INT NOT NULL CHECK (unit_price_cents > 0) -- copied at purchase time
);

CREATE TABLE product_keys (
    id            SERIAL PRIMARY KEY,
    offer_id      INT NOT NULL REFERENCES offers (id) ON DELETE CASCADE,
    code          TEXT NOT NULL UNIQUE,
    order_item_id INT REFERENCES order_items (id) -- NULL until sold
);

CREATE TABLE banners (
    id        SERIAL PRIMARY KEY,
    title     TEXT NOT NULL,
    subtitle  TEXT,
    image_url TEXT,
    link      TEXT NOT NULL,
    position  INT NOT NULL
);

CREATE TABLE homepage_blocks (
    id       SERIAL PRIMARY KEY,
    type     TEXT NOT NULL CHECK (type IN ('banner', 'bestsellers', 'deals', 'platforms')),
    title    TEXT NOT NULL,
    position INT NOT NULL
);

-- Typo-tolerant search on titles (pg_trgm), and the lookups every page does.
CREATE INDEX products_title_trgm ON products USING GIN (title gin_trgm_ops);
CREATE INDEX offers_product_id ON offers (product_id);
CREATE INDEX product_keys_offer_id ON product_keys (offer_id);
