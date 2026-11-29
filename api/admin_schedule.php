<?php
// API: Получение расписания бронирований для администратора

// 1. Конфигурационные константы
const DEFAULT_DATE_FORMAT = 'Y-m-d';

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/db.php';

$date = $_GET['date'] ?? date(DEFAULT_DATE_FORMAT);
$db = getDb();

// Получаем все столики
$tablesStmt = $db->query("
    SELECT t.*, z.name AS zone_name, z.slug AS zone_slug 
    FROM tables t 
    JOIN zones z ON t.zone_id = z.id 
    ORDER BY t.zone_id ASC, t.id ASC
");
$tables = $tablesStmt->fetchAll();

// Получаем все бронирования на эту дату
$resStmt = $db->prepare("
    SELECT r.*, u.name AS guest_name, u.phone AS guest_phone, t.table_number, z.name AS zone_name, a.username AS admin_name 
    FROM reservations r
    JOIN users u ON r.user_id = u.id
    JOIN tables t ON r.table_id = t.id
    JOIN zones z ON t.zone_id = z.id
    LEFT JOIN admins a ON r.admin_id = a.id
    WHERE r.reservation_date = ?
    ORDER BY r.start_time ASC
");
$resStmt->execute([$date]);
$reservations = $resStmt->fetchAll();

echo json_encode([
    'success' => true,
    'date' => $date,
    'tables' => $tables,
    'reservations' => $reservations
]);
