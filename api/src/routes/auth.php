<?php

declare(strict_types=1);

use App\Auth;
use App\Db;
use App\Json;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\App;

/** The user fields that are safe to send to the browser. */
function publicUser(array $row): array
{
    return ['id' => (int) $row['id'], 'email' => $row['email'], 'name' => $row['name']];
}

return function (App $app): void {
    // POST /api/auth/register { name, email, password } -> { token, user }
    $app->post('/api/auth/register', function (Request $request, Response $response) {
        $body = (array) $request->getParsedBody();
        $name = trim((string) ($body['name'] ?? ''));
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');

        if ($name === '' || mb_strlen($name) > 60) {
            return Json::error($response, 'Please enter your name (up to 60 characters)', 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return Json::error($response, 'Please enter a valid email address', 422);
        }
        if (strlen($password) < 8) {
            return Json::error($response, 'The password must be at least 8 characters', 422);
        }

        $db = Db::get();
        $exists = $db->prepare('SELECT 1 FROM users WHERE email = :email');
        $exists->execute(['email' => $email]);
        if ($exists->fetchColumn()) {
            return Json::error($response, 'An account with this email already exists', 409);
        }

        // password_hash() salts and hashes (bcrypt); the password itself is never stored.
        $insert = $db->prepare(
            'INSERT INTO users (email, password_hash, name) VALUES (:email, :hash, :name) RETURNING id, email, name'
        );
        $insert->execute(['email' => $email, 'hash' => password_hash($password, PASSWORD_DEFAULT), 'name' => $name]);
        $user = $insert->fetch();

        return Json::send($response, ['token' => Auth::token((int) $user['id']), 'user' => publicUser($user)], 201);
    });

    // POST /api/auth/login { email, password } -> { token, user }
    $app->post('/api/auth/login', function (Request $request, Response $response) {
        $body = (array) $request->getParsedBody();
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');

        $stmt = Db::get()->prepare('SELECT id, email, name, password_hash FROM users WHERE email = :email');
        $stmt->execute(['email' => $email]);
        $user = $stmt->fetch();

        // Same message for "no such email" and "wrong password", so the form
        // doesn't reveal which emails have accounts.
        if (!$user || !password_verify($password, $user['password_hash'])) {
            return Json::error($response, 'Wrong email or password', 401);
        }

        return Json::send($response, ['token' => Auth::token((int) $user['id']), 'user' => publicUser($user)]);
    });

    // GET /api/auth/me (signed in) -> the current user
    $app->get('/api/auth/me', function (Request $request, Response $response) {
        $stmt = Db::get()->prepare('SELECT id, email, name FROM users WHERE id = :id');
        $stmt->execute(['id' => $request->getAttribute('user_id')]);
        $user = $stmt->fetch();
        if (!$user) {
            return Json::error($response, 'Sign in required', 401);
        }

        return Json::send($response, publicUser($user));
    })->add(Auth::required());

    // GET /api/account (signed in): profile and purchase stats for the account page.
    // "Saved" compares what was paid with each offer's undiscounted price.
    $app->get('/api/account', function (Request $request, Response $response) {
        $db = Db::get();
        $userId = $request->getAttribute('user_id');

        $user = $db->prepare('SELECT id, email, name, created_at FROM users WHERE id = :id');
        $user->execute(['id' => $userId]);
        $row = $user->fetch();
        if (!$row) {
            return Json::error($response, 'Sign in required', 401);
        }

        $stats = $db->prepare(
            "SELECT
                (SELECT COUNT(*) FROM orders WHERE user_id = :u1) AS orders,
                (SELECT COUNT(*) FROM orders WHERE user_id = :u2 AND status = 'paid') AS paid_orders,
                COALESCE(SUM(oi.quantity), 0) AS keys,
                COALESCE(SUM(oi.quantity * oi.unit_price_cents), 0) AS spent_cents,
                COALESCE(SUM(oi.quantity * GREATEST(COALESCE(o.old_price_cents, oi.unit_price_cents) - oi.unit_price_cents, 0)), 0) AS saved_cents
             FROM orders ord
             JOIN order_items oi ON oi.order_id = ord.id
             JOIN offers o ON o.id = oi.offer_id
             WHERE ord.user_id = :u3 AND ord.status = 'paid'"
        );
        $stats->execute(['u1' => $userId, 'u2' => $userId, 'u3' => $userId]);

        return Json::send($response, [
            'user'  => publicUser($row) + ['member_since' => $row['created_at']],
            'stats' => array_map('intval', $stats->fetch()),
        ]);
    })->add(Auth::required());
};
