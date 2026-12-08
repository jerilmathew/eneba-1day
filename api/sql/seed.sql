-- Seed data: 25 products, 4 sellers, 3 offers per product, 5 keys per offer.
-- Real game names; descriptions, sellers, prices and keys are invented.
-- Run after schema.sql (which empties every table).

INSERT INTO sellers (name, rating) VALUES
    ('KeyVault',   4.3),
    ('PixelTrade', 4.6),
    ('GameNest',   4.9),
    ('LootLane',   4.7);

INSERT INTO products (slug, title, description, platform, region, type, release_date) VALUES
    ('elden-ring', 'Elden Ring', 'A vast open-world action RPG of hard-won victories, hidden dungeons and towering bosses.', 'Steam', 'Global', 'game', '2022-02-25'),
    ('cyberpunk-2077', 'Cyberpunk 2077', 'An open-world story in a neon megacity where every choice shapes who you become.', 'Steam', 'Global', 'game', '2020-12-10'),
    ('minecraft-java-bedrock', 'Minecraft: Java & Bedrock Edition', 'Build, explore and survive in endless blocky worlds, alone or with friends.', 'Xbox', 'Global', 'game', '2011-11-18'),
    ('red-dead-redemption-2', 'Red Dead Redemption 2', 'An outlaw''s last ride across a dying frontier, told at a slow and detailed pace.', 'Steam', 'Global', 'game', '2019-11-05'),
    ('witcher-3-complete', 'The Witcher 3: Wild Hunt Complete Edition', 'Monster hunting, hard choices and both expansions in one package.', 'Steam', 'Global', 'game', '2016-08-30'),
    ('baldurs-gate-3', 'Baldur''s Gate 3', 'A party-based RPG where dice, dialogue and tactics decide every encounter.', 'Steam', 'Global', 'game', '2023-08-03'),
    ('hogwarts-legacy', 'Hogwarts Legacy', 'Attend a school of magic in the 1800s and uncover a secret buried in its past.', 'Steam', 'Global', 'game', '2023-02-10'),
    ('ea-sports-fc-25', 'EA Sports FC 25', 'Club football with updated squads, career mode and online seasons.', 'PSN', 'EU', 'game', '2024-09-27'),
    ('forza-horizon-5', 'Forza Horizon 5', 'An open-world racing festival across deserts, jungles and volcanoes.', 'Xbox', 'Global', 'game', '2021-11-09'),
    ('starfield', 'Starfield', 'Explore a thousand planets as a member of a space-faring explorers'' guild.', 'Xbox', 'Global', 'game', '2023-09-06'),
    ('zelda-tears-of-the-kingdom', 'The Legend of Zelda: Tears of the Kingdom', 'Build contraptions and explore sky islands above a changed kingdom.', 'Nintendo', 'EU', 'game', '2023-05-12'),
    ('mario-kart-8-deluxe', 'Mario Kart 8 Deluxe', 'Kart racing for the whole family, with items, shortcuts and 48 tracks.', 'Nintendo', 'EU', 'game', '2017-04-28'),
    ('god-of-war-ragnarok', 'God of War Ragnarök', 'A father and son face the end of the Norse world.', 'PSN', 'EU', 'game', '2022-11-09'),
    ('spider-man-2', 'Marvel''s Spider-Man 2', 'Swing across New York as two heroes against a new symbiote threat.', 'PSN', 'EU', 'game', '2023-10-20'),
    ('gta-v', 'Grand Theft Auto V', 'Three criminals, one city, and a long list of heists.', 'Steam', 'Global', 'game', '2015-04-14'),
    ('stardew-valley', 'Stardew Valley', 'Inherit a farm, grow crops and become part of a small town.', 'Steam', 'Global', 'game', '2016-02-26'),
    ('hades-2', 'Hades II', 'Fight out of the underworld again in a fast roguelike full of new gods and weapons.', 'Steam', 'Global', 'game', '2025-09-25'),
    ('helldivers-2', 'Helldivers 2', 'Co-op shooter: drop onto alien planets with three friends and spread democracy.', 'Steam', 'Global', 'game', '2024-02-08'),
    ('black-myth-wukong', 'Black Myth: Wukong', 'An action RPG drawn from Journey to the West, with demanding boss fights.', 'Steam', 'Global', 'game', '2024-08-20'),
    ('elden-ring-shadow-of-the-erdtree', 'Elden Ring: Shadow of the Erdtree', 'A large expansion that opens the Land of Shadow. Requires the base game.', 'Steam', 'Global', 'dlc', '2024-06-21'),
    ('cyberpunk-2077-phantom-liberty', 'Cyberpunk 2077: Phantom Liberty', 'A spy-thriller expansion set in a new district. Requires the base game.', 'Steam', 'Global', 'dlc', '2023-09-26'),
    ('xbox-game-pass-ultimate-3-months', 'Xbox Game Pass Ultimate 3 Months', 'Hundreds of games on console and PC, plus online multiplayer, for three months.', 'Xbox', 'Global', 'subscription', NULL),
    ('playstation-plus-essential-12-months', 'PlayStation Plus Essential 12 Months', 'Online multiplayer, monthly games and cloud saves for a year.', 'PSN', 'EU', 'subscription', NULL),
    ('steam-gift-card-20-eur', 'Steam Gift Card 20 EUR', 'Adds 20 EUR to a Steam wallet in the euro region.', 'Steam', 'EU', 'gift_card', NULL),
    ('nintendo-eshop-card-25-eur', 'Nintendo eShop Card 25 EUR', 'Adds 25 EUR to a Nintendo account in the euro region.', 'Nintendo', 'EU', 'gift_card', NULL);

-- Offers: each product gets 3 of the 4 sellers. Every seller prices the
-- product as a fixed share of its base price; on "deal" products the two
-- cheapest sellers also show the base price as the crossed-out old price.
INSERT INTO offers (product_id, seller_id, price_cents, old_price_cents)
SELECT p.id,
       s.id,
       round(b.base_cents * f.factor)::int,
       CASE WHEN b.deal AND f.factor < 0.9 THEN b.base_cents END
FROM (VALUES
    ('elden-ring', 5999, true),
    ('cyberpunk-2077', 4999, true),
    ('minecraft-java-bedrock', 2999, false),
    ('red-dead-redemption-2', 5999, true),
    ('witcher-3-complete', 4999, true),
    ('baldurs-gate-3', 5999, false),
    ('hogwarts-legacy', 5999, true),
    ('ea-sports-fc-25', 6999, true),
    ('forza-horizon-5', 5999, false),
    ('starfield', 6999, true),
    ('zelda-tears-of-the-kingdom', 6999, false),
    ('mario-kart-8-deluxe', 5999, false),
    ('god-of-war-ragnarok', 6999, true),
    ('spider-man-2', 7999, false),
    ('gta-v', 2999, true),
    ('stardew-valley', 1399, false),
    ('hades-2', 2999, false),
    ('helldivers-2', 3999, true),
    ('black-myth-wukong', 5999, false),
    ('elden-ring-shadow-of-the-erdtree', 3999, false),
    ('cyberpunk-2077-phantom-liberty', 2999, true),
    ('xbox-game-pass-ultimate-3-months', 4499, false),
    ('playstation-plus-essential-12-months', 7199, false),
    ('steam-gift-card-20-eur', 2000, false),
    ('nintendo-eshop-card-25-eur', 2500, false)
) AS b (slug, base_cents, deal)
JOIN products p ON p.slug = b.slug
CROSS JOIN (VALUES
    ('KeyVault',   0.72),
    ('PixelTrade', 0.81),
    ('GameNest',   0.93),
    ('LootLane',   0.97)
) AS f (seller, factor)
JOIN sellers s ON s.name = f.seller
WHERE (p.id + s.id) % 4 <> 0; -- leaves out one seller per product, a different one each time

-- Keys: 5 unsold codes per offer, formatted like XXXXX-XXXXX-XXXXX.
INSERT INTO product_keys (offer_id, code)
SELECT o.id,
       upper(substr(h, 1, 5) || '-' || substr(h, 6, 5) || '-' || substr(h, 11, 5))
FROM offers o
CROSS JOIN generate_series(1, 5) AS n
CROSS JOIN LATERAL (SELECT md5(o.id || ':' || n || ':' || random()) AS h) AS hash;

-- Covers, served by the frontend from web/public/covers/ (so the path is
-- relative to the site, not the API). Most are painted covers (.jpg, see
-- docs/COVER_CREDITS.md); the rest use the SVG art from scripts/covers.mjs.
-- No publisher's official artwork is used.
UPDATE products SET cover_url = '/covers/' || slug || '.svg';
UPDATE products SET cover_url = '/covers/' || slug || '.jpg'
WHERE slug NOT IN ('starfield', 'spider-man-2', 'black-myth-wukong', 'xbox-game-pass-ultimate-3-months');

-- Homepage. The page renders these blocks in position order; reordering the
-- homepage means changing position here, not changing frontend code.
INSERT INTO banners (title, subtitle, image_url, link, position) VALUES
    ('Up to -28% on big releases', 'Elden Ring, Cyberpunk 2077 and more, from trusted sellers.', '/banners/neon-city.webp', '/store?sort=price_asc', 1),
    ('Gift cards for every platform', 'Steam and Nintendo eShop credit, delivered as a code.', '/banners/2.svg', '/store?type=gift_card', 2),
    ('Subscriptions', 'Game Pass and PlayStation Plus for less.', '/banners/subscriptions.webp', '/store?type=subscription', 3);

INSERT INTO homepage_blocks (type, title, position) VALUES
    ('banner', 'Featured', 1),
    ('deals', 'Top deals', 2),
    ('platforms', 'Shop by platform', 3),
    ('bestsellers', 'Best sellers', 4);
