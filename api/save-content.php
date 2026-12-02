<?php
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method tidak diizinkan']);
    exit;
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);

if (json_last_error() !== JSON_ERROR_NONE || !is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Format JSON tidak valid']);
    exit;
}

$target = __DIR__ . '/../data/content.json';
$jsonFormatted = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

if (file_put_contents($target, $jsonFormatted . PHP_EOL) === false) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Gagal menulis ke data/content.json']);
    exit;
}

echo json_encode(['ok' => true]);