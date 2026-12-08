<?php

declare(strict_types=1);

use App\Db;
use App\Json;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Server\RequestHandlerInterface as Handler;
use Slim\Exception\HttpException;
use Slim\Factory\AppFactory;
use Slim\Psr7\Response as SlimResponse;

$app = AppFactory::create();
$app->addBodyParsingMiddleware();
$app->addRoutingMiddleware();

// Errors: always { "error": "message" }. Unexpected errors are logged, and the
// client only sees a generic message so internals never leak.
$errors = $app->addErrorMiddleware(false, true, true);
$errors->setDefaultErrorHandler(function (Request $request, Throwable $e) {
    $status = $e instanceof HttpException ? $e->getCode() : 500;
    $message = $e instanceof HttpException ? $e->getMessage() : 'Server error';
    if ($status === 500) {
        error_log((string) $e);
    }

    return Json::error(new SlimResponse(), $message, $status);
});

// CORS: the frontend lives on another domain (Vercel), so the browser needs
// these headers. ALLOWED_ORIGIN is the frontend's URL. Added last, so it runs
// first and also covers error responses.
$app->add(function (Request $request, Handler $handler): Response {
    $origin = getenv('ALLOWED_ORIGIN') ?: '*';
    $response = $request->getMethod() === 'OPTIONS'
        ? new SlimResponse(204)
        : $handler->handle($request);

    return $response
        ->withHeader('Access-Control-Allow-Origin', $origin)
        ->withHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        ->withHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
});

// Health check: proves the API is up and can reach the database.
$app->get('/api/health', function (Request $request, Response $response) {
    try {
        Db::get()->query('SELECT 1');
        $db = 'ok';
    } catch (Throwable $e) {
        error_log('Health check: database unreachable: ' . $e->getMessage());
        $db = 'unreachable';
    }

    return Json::send($response, ['status' => 'ok', 'database' => $db], $db === 'ok' ? 200 : 503);
});

// Feature routes, one file per area.
(require __DIR__ . '/routes/products.php')($app);
(require __DIR__ . '/routes/home.php')($app);
(require __DIR__ . '/routes/auth.php')($app);
(require __DIR__ . '/routes/orders.php')($app);

return $app;
