<?php
// API: Поиск бронирования по номеру ID для панели администратора

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/db.php';

$searchId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if (!$searchId) {
    echo json_encode(['success' => false, 'error' => 'Укажите корректный номер брони']);
    exit;
}

$db = getDb();
$stmt = $db->prepare("
    SELECT r.*, u.name AS guest_name, u.phone AS guest_phone, t.table_number, z.name AS zone_name, a.username AS admin_name 
    FROM reservations r
    JOIN users u ON r.user_id = u.id
    JOIN tables t ON r.table_id = t.id
    JOIN zones z ON t.zone_id = z.id
    LEFT JOIN admins a ON r.admin_id = a.id
    WHERE r.id = ?
");
$stmt->execute([$searchId]);
$res = $stmt->fetch();

if ($res) {
    echo json_encode(['success' => true, 'reservation' => $res]);
} else {
    echo json_encode(['success' => false, 'error' => 'Бронирование не найдено']);
}
