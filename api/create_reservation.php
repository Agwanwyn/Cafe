<?php
// API: Создание нового бронирования

// 1. Конфигурационные константы
const DEFAULT_TIME = '19:00';
const DEFAULT_DURATION_HOURS = 2.0;
const DEFAULT_GUESTS = 2;
const PREP_BUFFER_HOURS = 0.5; // Буфер 30 минут на уборку столика
const OPEN_MINUTES = 10 * 60;   // 10:00
const LAST_BOOKING_MINUTES = 22 * 60; // 22:00
const CLOSE_MINUTES = 24 * 60;  // 00:00
const CLOSED_DAY_OF_WEEK = 1;   // Понедельник (1 = Monday)
const INITIAL_STATUS = 'confirmed';

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'error' => 'Метод не поддерживается']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true) ?? $_POST;

$tableId = (int)($input['table_id'] ?? 0);
$guestName = trim($input['guest_name'] ?? '');
$guestPhone = trim($input['guest_phone'] ?? '');
$date = $input['reservation_date'] ?? date('Y-m-d');
$time = $input['start_time'] ?? DEFAULT_TIME;
$duration = (float)($input['duration_hours'] ?? DEFAULT_DURATION_HOURS);
$guests = (int)($input['guests_count'] ?? DEFAULT_GUESTS);
$comment = trim($input['comment'] ?? '');

// 1. Проверка понедельника (выходной)
$dayOfWeek = (int)date('N', strtotime($date));
if ($dayOfWeek === CLOSED_DAY_OF_WEEK) {
    echo json_encode(['success' => false, 'error' => 'Понедельник — выходной день кафе!']);
    exit;
}

// 2. Проверка часов работы (10:00 до 00:00, бронь до 22:00)
$timeParts = explode(':', $time);
$startMin = (int)$timeParts[0] * 60 + (int)($timeParts[1] ?? 0);
$endMin = $startMin + (int)round($duration * 60);

if ($startMin < OPEN_MINUTES || $startMin > LAST_BOOKING_MINUTES) {
    echo json_encode(['success' => false, 'error' => 'Бронирование доступно только с 10:00 до 22:00.']);
    exit;
}
if ($endMin > CLOSE_MINUTES) {
    echo json_encode(['success' => false, 'error' => 'Кафе закрывается в 00:00. Выберите меньшую длительность визита.']);
    exit;
}

if (!$tableId || empty($guestName) || empty($guestPhone)) {
    echo json_encode(['success' => false, 'error' => 'Заполните имя, телефон и выберите столик']);
    exit;
}

$db = getDb();

// Проверка существования столика
$tableStmt = $db->prepare("SELECT t.*, z.name as zone_name FROM tables t JOIN zones z ON t.zone_id = z.id WHERE t.id = ?");
$tableStmt->execute([$tableId]);
$table = $tableStmt->fetch();

if (!$table) {
    echo json_encode(['success' => false, 'error' => 'Столик не найден']);
    exit;
}

// Проверка на пересечение бронирования
$startTime = date('H:i:s', strtotime($time));
$checkStmt = $db->prepare("
    SELECT id FROM reservations 
    WHERE table_id = :tableId 
      AND reservation_date = :resDate 
      AND status NOT IN ('cancelled', 'completed')
      AND (
          (start_time <= :startTime AND time(start_time, '+2 hours') > :startTime)
          OR
          (start_time < time(:startTime, '+2 hours') AND time(start_time, '+2 hours') >= time(:startTime, '+2 hours'))
      )
");
$checkStmt->execute([
    ':tableId' => $tableId,
    ':resDate' => $date,
    ':startTime' => $startTime
]);

if ($checkStmt->fetch()) {
    echo json_encode(['success' => false, 'error' => 'Данный столик уже забронирован на это время']);
    exit;
}

// Поиск или создание пользователя по номеру телефона
$userStmt = $db->prepare("SELECT id FROM users WHERE phone = ?");
$userStmt->execute([$guestPhone]);
$user = $userStmt->fetch();

if (!$user) {
    $insUser = $db->prepare("INSERT INTO users (name, phone) VALUES (?, ?)");
    $insUser->execute([$guestName, $guestPhone]);
    $userId = (int)$db->lastInsertId();
} else {
    $userId = (int)$user['id'];
    $updUser = $db->prepare("UPDATE users SET name = ? WHERE id = ?");
    $updUser->execute([$guestName, $userId]);
}

// Создание записи бронирования
$insertStmt = $db->prepare("
    INSERT INTO reservations (user_id, table_id, admin_id, reservation_date, start_time, duration_hours, guests_count, comment, status)
    VALUES (?, ?, NULL, ?, ?, 2, ?, ?, 'confirmed')
");
$insertStmt->execute([$userId, $tableId, $date, $startTime, $guests, $comment]);
$reservationId = $db->lastInsertId();

echo json_encode([
    'success' => true,
    'reservation_id' => (int)$reservationId,
    'table_number' => $table['table_number'],
    'zone_name' => $table['zone_name'],
    'guest_name' => $guestName,
    'date' => $date,
    'time' => substr($startTime, 0, 5),
    'guests' => $guests,
    'status' => 'confirmed'
]);
