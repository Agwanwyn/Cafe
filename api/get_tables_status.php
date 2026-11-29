<?php
// API: Проверка доступности столиков на дату и время

// 1. Конфигурационные константы
const DEFAULT_TIME = '19:00';
const DEFAULT_DURATION_HOURS = 2.0;
const DEFAULT_GUESTS = '1-2';
const DEFAULT_ZONE = 'all';

const PREP_BUFFER_HOURS = 0.5; // Буфер 30 минут на уборку столика
const OPEN_MINUTES = 10 * 60;   // 10:00
const LAST_BOOKING_MINUTES = 22 * 60; // 22:00
const CLOSE_MINUTES = 24 * 60;  // 00:00
const CLOSED_DAY_OF_WEEK = 1;   // Понедельник (1 = Monday)

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/db.php';

$date = $_GET['date'] ?? date('Y-m-d');
$time = $_GET['time'] ?? DEFAULT_TIME;
$duration = (float)($_GET['duration'] ?? DEFAULT_DURATION_HOURS);
$guestsParam = $_GET['guests'] ?? DEFAULT_GUESTS;
$zoneSlug = $_GET['zone'] ?? DEFAULT_ZONE;

// Проверка: понедельник — выходной (1 = Monday)
$dayOfWeek = (int)date('N', strtotime($date));
$isMonday = ($dayOfWeek === CLOSED_DAY_OF_WEEK);

// Проверка времени работы (10:00 до 00:00, бронь до 22:00)
$timeParts = explode(':', $time);
$startMin = (int)$timeParts[0] * 60 + (int)($timeParts[1] ?? 0);
$endMin = $startMin + (int)round($duration * 60);
$isOutOfHours = ($startMin < OPEN_MINUTES || $startMin > LAST_BOOKING_MINUTES || $endMin > CLOSE_MINUTES);

$db = getDb();

// Расчет временного интервала с учетом буфера 30 минут на подготовку стола
$startTime = date('H:i:s', strtotime($time));
$totalHoursWithBuffer = $duration + PREP_BUFFER_HOURS;
$endTimeWithBuffer = date('H:i:s', strtotime($time . " +{$totalHoursWithBuffer} hours"));

// Запрос всех столов
$sql = "SELECT t.*, z.name AS zone_name, z.slug AS zone_slug 
        FROM tables t 
        JOIN zones z ON t.zone_id = z.id
        ORDER BY t.id ASC";

$stmt = $db->query($sql);
$tables = $stmt->fetchAll();

// Проверка занятости каждого стола на указанный слот
$resStmt = $db->prepare("
    SELECT table_id FROM reservations 
    WHERE reservation_date = :resDate 
      AND status NOT IN ('cancelled', 'completed')
      AND (
          (start_time <= :startTime AND time(start_time, '+2 hours') > :startTime)
          OR
          (start_time < :endTime AND time(start_time, '+2 hours') >= :endTime)
          OR
          (start_time >= :startTime AND time(start_time, '+2 hours') <= :endTime)
      )
");
$resStmt->execute([
    ':resDate' => $date,
    ':startTime' => $startTime,
    ':endTime' => $endTime
]);
$occupiedIds = $resStmt->fetchAll(PDO::FETCH_COLUMN);

// Формирование итогового ответа
$result = [];
foreach ($tables as $t) {
    $isOccupied = in_array($t['id'], $occupiedIds);
    $matchesZone = ($zoneSlug === 'all' || $t['zone_slug'] === $zoneSlug);
    
    $matchesGuests = true;
    if ($guestsParam === '1-2') {
        $matchesGuests = ((int)$t['seats_count'] === 2);
    } elseif ($guestsParam === '3-4') {
        $matchesGuests = ((int)$t['seats_count'] === 4);
    } elseif ($guestsParam === '5+') {
        $matchesGuests = ((int)$t['seats_count'] >= 5);
    } elseif ($guestsParam !== 'all' && is_numeric($guestsParam)) {
        $matchesGuests = ((int)$t['seats_count'] >= (int)$guestsParam);
    }

    $isAvailable = (!$isOccupied && $matchesZone && $matchesGuests);
    
    $result[] = [
        'id' => (int)$t['id'],
        'number' => $t['table_number'],
        'zone_id' => (int)$t['zone_id'],
        'zone_name' => $t['zone_name'],
        'zone_slug' => $t['zone_slug'],
        'seats_count' => (int)$t['seats_count'],
        'pos_x' => (int)$t['pos_x'],
        'pos_y' => (int)$t['pos_y'],
        'is_occupied' => $isOccupied,
        'matches_zone' => $matchesZone,
        'matches_guests' => $matchesGuests,
        'fits_guests' => $matchesGuests,
        'is_available' => $isAvailable
    ];
}

echo json_encode(['success' => true, 'tables' => $result]);
