<?php
// API: Смена статуса бронирования (подтверждено, гости прибыли, завершено, отменено)

// 1. Конфигурационные константы
const ALLOWED_STATUSES = ['confirmed', 'seated', 'completed', 'cancelled'];

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/db.php';

$input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
$reservationId = (int)($input['id'] ?? 0);
$status = trim($input['status'] ?? '');

if (!$reservationId || !in_array($status, ALLOWED_STATUSES, true)) {
    echo json_encode(['success' => false, 'error' => 'Некорректный статус или ID брони']);
    exit;
}

$adminId = isset($input['admin_id']) ? (int)$input['admin_id'] : 1; // Дежурная хостес

$db = getDb();
$stmt = $db->prepare("UPDATE reservations SET status = ?, admin_id = ? WHERE id = ?");
$stmt->execute([$status, $adminId, $reservationId]);

echo json_encode(['success' => true, 'updated_id' => $reservationId, 'new_status' => $status]);
