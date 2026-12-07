<?php

declare(strict_types=1);

// Single entry point: Apache sends every request here (see .htaccess).

require __DIR__ . '/../vendor/autoload.php';

$app = require __DIR__ . '/../src/app.php';
$app->run();
