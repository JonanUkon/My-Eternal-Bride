<?php
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || empty($_FILES['file'])) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'File tidak ditemukan']);
    exit;
}

$file = $_FILES['file'];
if ($file['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Error upload kode: ' . $file['error']]);
    exit;
}

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($file['tmp_name']);
$allowed = [
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/webp' => 'webp',
    'image/gif'  => 'gif'
];

if (!isset($allowed[$mime])) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Tipe file harus JPG, PNG, WebP, atau GIF']);
    exit;
}

$imagesDir = __DIR__ . '/../images';
if (!is_dir($imagesDir)) {
    mkdir($imagesDir, 0775, true);
}

$filename = time() . '-' . bin2hex(random_bytes(4)) . '.' . $allowed[$mime];
$dest = $imagesDir . '/' . $filename;

if (!move_uploaded_file($file['tmp_name'], $dest)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Gagal memindahkan file ke folder images']);
    exit;
}

echo json_encode([
    'ok' => true,
    'path' => 'images/' . $filename
]);