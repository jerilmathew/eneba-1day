<?php

declare(strict_types=1);

namespace App;

use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Server\RequestHandlerInterface as Handler;
use RuntimeException;
use Slim\Psr7\Response as SlimResponse;
use Throwable;

// Login tokens (JWT). A token says "user N", is signed with JWT_SECRET (an
// environment variable, never committed) and is valid for 7 days. The browser
// sends it back as "Authorization: Bearer <token>".
final class Auth
{
    private const TOKEN_DAYS = 7;

    public static function token(int $userId): string
    {
        $now = time();
        return JWT::encode(
            ['sub' => $userId, 'iat' => $now, 'exp' => $now + self::TOKEN_DAYS * 86400],
            self::secret(),
            'HS256'
        );
    }

    /**
     * Middleware for routes that need a signed-in user. On success the user's
     * id is on the request as the "user_id" attribute; otherwise 401.
     */
    public static function required(): callable
    {
        return function (Request $request, Handler $handler): Response {
            $header = $request->getHeaderLine('Authorization');
            if (!preg_match('/^Bearer\s+(\S+)$/', $header, $match)) {
                return Json::error(new SlimResponse(), 'Sign in required', 401);
            }
            try {
                $claims = JWT::decode($match[1], new Key(self::secret(), 'HS256'));
            } catch (Throwable) {
                // Bad signature, expired or malformed: all the same to the client.
                return Json::error(new SlimResponse(), 'Your session has expired, please sign in again', 401);
            }

            return $handler->handle($request->withAttribute('user_id', (int) $claims->sub));
        };
    }

    private static function secret(): string
    {
        $secret = getenv('JWT_SECRET') ?: '';
        if (strlen($secret) < 32) {
            throw new RuntimeException('JWT_SECRET must be set and at least 32 characters');
        }
        return $secret;
    }
}
