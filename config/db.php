<?php
// Подключение к базе данных через PDO (SQLite / MySQL)

// 1. Конфигурационные константы подключения к БД
const DB_TYPE = 'sqlite'; // 'sqlite' или 'mysql'
const DB_SQLITE_PATH = __DIR__ . '/../diner.db';
const DB_SCHEMA_PATH = __DIR__ . '/schema.sql';

const DB_MYSQL_HOST = '127.0.0.1';
const DB_MYSQL_NAME = 'cherry_bomb_diner';
const DB_MYSQL_USER = 'root';
const DB_MYSQL_PASS = '';

try {
    if (DB_TYPE === 'sqlite') {
        $needInit = !file_exists(DB_SQLITE_PATH);
        $pdo = new PDO("sqlite:" . DB_SQLITE_PATH);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

        if ($needInit && file_exists(DB_SCHEMA_PATH)) {
            $sql = file_get_contents(DB_SCHEMA_PATH);
            $pdo->exec($sql);
        }
    } else {
        // Настройки для MySQL (OpenServer / XAMPP)
        $dsn = "mysql:host=" . DB_MYSQL_HOST . ";dbname=" . DB_MYSQL_NAME . ";charset=utf8mb4";
        $pdo = new PDO($dsn, DB_MYSQL_USER, DB_MYSQL_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
        ]);
    }
} catch (PDOException $e) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'error' => 'Ошибка БД: ' . $e->getMessage()]);
    exit;
}

function getDb(): PDO {
    global $pdo;
    return $pdo;
}
