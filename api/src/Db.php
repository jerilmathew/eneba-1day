<?php

declare(strict_types=1);

namespace App;

use PDO;
use RuntimeException;

/**
 * One shared PDO connection, built from the DATABASE_URL environment variable
 * (the format Neon gives: postgresql://user:password@host/dbname?sslmode=require).
 */
final class Db
{
    private static ?PDO $pdo = null;

    public static function get(): PDO
    {
        if (self::$pdo === null) {
            $url = getenv('DATABASE_URL');
            if (!$url) {
                throw new RuntimeException('DATABASE_URL is not set');
            }

            $parts = parse_url($url);
            parse_str($parts['query'] ?? '', $query);

            $dsn = sprintf(
                'pgsql:host=%s;port=%d;dbname=%s;sslmode=%s',
                $parts['host'],
                $parts['port'] ?? 5432,
                ltrim($parts['path'] ?? '', '/'),
                $query['sslmode'] ?? 'prefer',
            );

            self::$pdo = new PDO(
                $dsn,
                urldecode($parts['user'] ?? ''),
                urldecode($parts['pass'] ?? ''),
                [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    // Emulated prepares: PDO escapes the bound values itself
                    // (with libpq) and sends plain SQL, so the code still uses
                    // prepare() + parameters and stays injection-safe.
                    // Why not server-side prepares: Neon's connection pooler
                    // (PgBouncer) breaks PDO's DEALLOCATE inside a transaction,
                    // which silently aborts it, and COMMIT then rolls back.
                    // That lost every payment on the live site (reproduced
                    // against Neon; fine locally, where there is no pooler).
                    PDO::ATTR_EMULATE_PREPARES => true,
                ],
            );
        }

        return self::$pdo;
    }
}
