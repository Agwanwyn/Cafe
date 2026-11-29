// server.js — Локальный сервер для мгновенного запуска и демонстрации (Node.js)
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

// 1. Конфигурационные константы сервера и правил работы дайнера
const PORT = process.env.PORT || 3000;
const SQLITE_DB_FILE = path.join(__dirname, 'diner.db');
const SCHEMA_FILE = path.join(__dirname, 'config', 'schema.sql');
const PREP_BUFFER_MINUTES = 30; // Буфер на уборку столика (30 минут)
const OPEN_MINUTES = 10 * 60;   // 10:00 (открытие дайнера)
const LAST_BOOKING_MINUTES = 22 * 60; // 22:00 (время последней посадки)
const CLOSE_MINUTES = 24 * 60;  // 00:00 (закрытие заведения)
const CLOSED_DAY_OF_WEEK = 1;   // Понедельник — выходной день (1 = Monday)
const DEFAULT_TIME = '19:00';
const DEFAULT_DURATION_HOURS = 2;
const DEFAULT_GUESTS = '1-2';
const DEFAULT_ZONE = 'all';

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.php': 'text/html; charset=utf-8',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml'
};

let sqliteDb = null;
let SQL_ENGINE = null;

// Инициализация базы данных SQLite
async function initSqliteEngine() {
    try {
        const initSqlJs = require('sql.js');
        SQL_ENGINE = await initSqlJs();
        if (fs.existsSync(SQLITE_DB_FILE)) {
            sqliteDb = new SQL_ENGINE.Database(fs.readFileSync(SQLITE_DB_FILE));
            sqliteDb.run('PRAGMA foreign_keys = ON;');
        } else {
            sqliteDb = new SQL_ENGINE.Database();
            sqliteDb.run('PRAGMA foreign_keys = ON;');
            if (fs.existsSync(SCHEMA_FILE)) {
                sqliteDb.run(fs.readFileSync(SCHEMA_FILE, 'utf8'));
                saveSqliteFile();
            }
        }
    } catch (err) {
        console.error('Ошибка инициализации SQLite diner.db:', err.message);
    }
}

function saveSqliteFile() {
    if (!sqliteDb) return;
    try {
        const exported = sqliteDb.export();
        fs.writeFileSync(SQLITE_DB_FILE, Buffer.from(exported));
    } catch (err) {
        console.error('Ошибка сохранения файла SQLite diner.db:', err.message);
    }
}

// Вспомогательные методы выполнения SQL-запросов к SQLite
function queryAll(sql, params = []) {
    if (!sqliteDb) return [];
    try {
        const stmt = sqliteDb.prepare(sql);
        stmt.bind(params);
        const rows = [];
        while (stmt.step()) {
            rows.push(stmt.getAsObject());
        }
        stmt.free();
        return rows;
    } catch (err) {
        console.error('SQL Error (queryAll):', err.message, sql);
        return [];
    }
}

function queryOne(sql, params = []) {
    const rows = queryAll(sql, params);
    return rows.length > 0 ? rows[0] : null;
}

function runQuery(sql, params = []) {
    if (!sqliteDb) return;
    try {
        sqliteDb.run(sql, params);
        saveSqliteFile();
    } catch (err) {
        console.error('SQL Error (runQuery):', err.message, sql);
    }
}

const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    let pathname = parsedUrl.pathname;

    // API: Проверка доступности столиков
    if (pathname.includes('get_tables_status')) {
        const date = parsedUrl.query.date || new Date().toISOString().split('T')[0];
        const time = parsedUrl.query.time || DEFAULT_TIME;
        const durationHours = parseFloat(parsedUrl.query.duration || DEFAULT_DURATION_HOURS);
        const guestsParam = parsedUrl.query.guests || DEFAULT_GUESTS;
        const zone = parsedUrl.query.zone || DEFAULT_ZONE;

        // Проверка: понедельник — выходной день дайнера
        const dayOfWeek = new Date(date + 'T00:00:00').getDay();
        const isMonday = (dayOfWeek === CLOSED_DAY_OF_WEEK);

        const [reqH, reqM] = time.split(':').map(Number);
        const reqStartMin = reqH * 60 + (reqM || 0);
        const reqEndMin = reqStartMin + Math.round(durationHours * 60);

        // Проверка времени работы (10:00 до 00:00, последняя бронь до 22:00)
        const isOutOfHours = (reqStartMin < OPEN_MINUTES || reqStartMin > LAST_BOOKING_MINUTES || reqEndMin > CLOSE_MINUTES);

        // Получаем активные бронирования на эту дату напрямую из SQLite базы данных
        const activeReservations = queryAll(`
            SELECT * FROM reservations
            WHERE reservation_date = ? AND status NOT IN ('cancelled', 'completed')
        `, [date]);

        let occupiedIds = [];
        if (!isMonday && !isOutOfHours) {
            occupiedIds = activeReservations
                .filter(r => {
                    const [resH, resM] = r.start_time.split(':').map(Number);
                    const resStartMin = resH * 60 + (resM || 0);
                    const resDurHours = parseFloat(r.duration_hours || 2);
                    const resEndMin = resStartMin + Math.round(resDurHours * 60);

                    // Коллизия с учетом 30 мин на подготовку стола
                    return Math.max(reqStartMin, resStartMin) < Math.min(reqEndMin + PREP_BUFFER_MINUTES, resEndMin + PREP_BUFFER_MINUTES);
                })
                .map(r => r.table_id);
        }

        // Получаем столики напрямую из SQLite базы данных
        const dbTables = queryAll(`
            SELECT t.id, t.table_number, t.seats_count, t.pos_x, t.pos_y,
                   z.name as zone_name, z.slug as zone_slug
            FROM tables t
            JOIN zones z ON t.zone_id = z.id
            ORDER BY t.id ASC
        `);

        // Возвращаем ВСЕ столики, чтобы не подходящие под сортировку становились серыми
        const tables = dbTables.map(t => {
            const isOccupied = occupiedIds.includes(t.id);
            const matchesZone = (zone === 'all' || t.zone_slug === zone);

            let matchesGuests = true;
            if (guestsParam === '1-2') {
                matchesGuests = (t.seats_count === 2);
            } else if (guestsParam === '3-4') {
                matchesGuests = (t.seats_count === 4);
            } else if (guestsParam === '5+') {
                matchesGuests = (t.seats_count >= 5);
            } else if (guestsParam !== 'all' && !isNaN(parseInt(guestsParam, 10))) {
                matchesGuests = (t.seats_count >= parseInt(guestsParam, 10));
            }

            const isAvailable = (!isMonday && !isOutOfHours && !isOccupied && matchesZone && matchesGuests);

            return {
                id: t.id,
                number: t.table_number,
                zone_name: t.zone_name,
                zone_slug: t.zone_slug,
                seats_count: t.seats_count,
                pos_x: t.pos_x,
                pos_y: t.pos_y,
                is_occupied: isOccupied,
                matches_zone: matchesZone,
                matches_guests: matchesGuests,
                fits_guests: matchesGuests,
                is_available: isAvailable
            };
        });

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ 
            success: true, 
            is_monday: isMonday,
            is_out_of_hours: isOutOfHours,
            prep_buffer_minutes: 30,
            schedule: {
                hours: '10:00–00:00',
                latest_booking: '22:00',
                monday_closed: true
            },
            tables 
        }));
    }

    // API: Создание бронирования
    if (pathname.includes('create_reservation')) {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            let data = {};
            try {
                data = JSON.parse(body || '{}');
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                return res.end(JSON.stringify({ success: false, error: 'Некорректный формат JSON' }));
            }

            // Проверка понедельника
            const dayOfWeek = new Date(data.reservation_date + 'T00:00:00').getDay();
            if (dayOfWeek === CLOSED_DAY_OF_WEEK) {
                res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                return res.end(JSON.stringify({ success: false, error: 'Понедельник — выходной день кафе!' }));
            }

            const durationHours = parseFloat(data.duration_hours || DEFAULT_DURATION_HOURS);
            const [reqH, reqM] = data.start_time.split(':').map(Number);
            const reqStartMin = reqH * 60 + (reqM || 0);
            const reqEndMin = reqStartMin + Math.round(durationHours * 60);

            // Проверка часов работы: 10:00 до 00:00, последняя бронь до 22:00
            if (reqStartMin < OPEN_MINUTES || reqStartMin > LAST_BOOKING_MINUTES) {
                res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                return res.end(JSON.stringify({ success: false, error: 'Бронирование возможно только с 10:00 до 22:00.' }));
            }
            if (reqEndMin > CLOSE_MINUTES) {
                res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                return res.end(JSON.stringify({ success: false, error: 'Кафе закрывается в 00:00. Длительность брони не может превышать время закрытия.' }));
            }

            // Проверка пересечения по времени в SQLite базе данных
            const existingReservations = queryAll(`
                SELECT * FROM reservations
                WHERE table_id = ? AND reservation_date = ? AND status NOT IN ('cancelled', 'completed')
            `, [data.table_id, data.reservation_date]);

            const hasConflict = existingReservations.some(r => {
                const [resH, resM] = r.start_time.split(':').map(Number);
                const resStartMin = resH * 60 + (resM || 0);
                const resDurHours = parseFloat(r.duration_hours || 2);
                const resEndMin = resStartMin + Math.round(resDurHours * 60);

                return Math.max(reqStartMin, resStartMin) < Math.min(reqEndMin + PREP_BUFFER_MINUTES, resEndMin + PREP_BUFFER_MINUTES);
            });

            if (hasConflict) {
                res.writeHead(409, { 'Content-Type': 'application/json; charset=utf-8' });
                return res.end(JSON.stringify({ success: false, error: 'Столик занят на выбранное время. Пожалуйста, выберите другое время.' }));
            }

            const table = queryOne(`
                SELECT t.*, z.name as zone_name
                FROM tables t
                JOIN zones z ON t.zone_id = z.id
                WHERE t.id = ?
            `, [data.table_id]);

            if (!table) {
                res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
                return res.end(JSON.stringify({ success: false, error: 'Столик не найден' }));
            }

            const formatMinToTime = (min) => {
                const h = Math.floor(min / 60) % 24;
                const m = min % 60;
                return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
            };

            let finalGuests = 2;
            if (data.guests_count === '1-2') finalGuests = 2;
            else if (data.guests_count === '3-4') finalGuests = 4;
            else if (data.guests_count === '5+') finalGuests = 6;
            else if (!isNaN(parseInt(data.guests_count, 10))) finalGuests = parseInt(data.guests_count, 10);

            const startTimeStr = data.start_time.length === 5 ? data.start_time + ':00' : data.start_time;

            // 1. Поиск или создание пользователя по номеру телефона
            let user = queryOne('SELECT id FROM users WHERE phone = ?', [data.guest_phone]);
            let userId;
            if (!user) {
                runQuery('INSERT INTO users (name, phone) VALUES (?, ?)', [data.guest_name, data.guest_phone]);
                const lastUser = queryOne('SELECT last_insert_rowid() as id');
                userId = lastUser ? lastUser.id : 1;
            } else {
                userId = user.id;
                runQuery('UPDATE users SET name = ? WHERE id = ?', [data.guest_name, userId]);
            }

            // 2. Запись новой брони напрямую в базу данных SQLite (diner.db)
            runQuery(`
                INSERT INTO reservations (user_id, table_id, admin_id, reservation_date, start_time, duration_hours, guests_count, comment, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                userId,
                parseInt(data.table_id),
                null,
                data.reservation_date,
                startTimeStr,
                durationHours,
                finalGuests,
                data.comment || '',
                'confirmed'
            ]);

            const lastRes = queryOne('SELECT last_insert_rowid() as id');
            const newId = lastRes ? lastRes.id : Date.now();

            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            return res.end(JSON.stringify({
                success: true,
                reservation_id: newId,
                table_number: table.table_number,
                zone_name: table.zone_name,
                guest_name: data.guest_name,
                date: data.reservation_date,
                time: data.start_time,
                duration_hours: durationHours,
                visit_until: formatMinToTime(reqEndMin),
                cleaning_until: formatMinToTime(reqEndMin + PREP_BUFFER_MINUTES),
                guests: data.guests_count,
                status: 'confirmed'
            }));
        });
        return;
    }

    // API: Расписание для администратора (напрямую из SQLite diner.db)
    if (pathname.includes('admin_schedule')) {
        const date = parsedUrl.query.date || new Date().toISOString().split('T')[0];

        const tables = queryAll(`
            SELECT t.*, z.name AS zone_name, z.slug AS zone_slug 
            FROM tables t 
            JOIN zones z ON t.zone_id = z.id 
            ORDER BY t.zone_id ASC, t.id ASC
        `);

        const resList = queryAll(`
            SELECT r.*, u.name AS guest_name, u.phone AS guest_phone, t.table_number, z.name AS zone_name, a.username AS admin_name
            FROM reservations r
            JOIN users u ON r.user_id = u.id
            JOIN tables t ON r.table_id = t.id
            JOIN zones z ON t.zone_id = z.id
            LEFT JOIN admins a ON r.admin_id = a.id
            WHERE r.reservation_date = ?
            ORDER BY r.start_time ASC
        `, [date]);

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ success: true, tables, reservations: resList }));
    }

    // API: Смена статуса (напрямую в SQLite diner.db)
    if (pathname.includes('admin_update_status')) {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            let parsed = {};
            try {
                parsed = JSON.parse(body || '{}');
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                return res.end(JSON.stringify({ success: false, error: 'Некорректный формат JSON' }));
            }
            const { id, status, admin_id } = parsed;
            const adminId = admin_id || 1; // Привязка к дежурной хостес
            runQuery('UPDATE reservations SET status = ?, admin_id = ? WHERE id = ?', [status, adminId, id]);

            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ success: true, updated_id: id, new_status: status }));
        });
        return;
    }

    // API: Поиск бронирования по номеру ID
    if (pathname.includes('admin_search_reservation')) {
        const searchId = parseInt(parsedUrl.query.id, 10);
        if (!searchId) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            return res.end(JSON.stringify({ success: false, error: 'Укажите корректный номер брони' }));
        }

        const found = queryOne(`
            SELECT r.*, u.name AS guest_name, u.phone AS guest_phone, t.table_number, z.name AS zone_name, a.username AS admin_name
            FROM reservations r
            JOIN users u ON r.user_id = u.id
            JOIN tables t ON r.table_id = t.id
            JOIN zones z ON t.zone_id = z.id
            LEFT JOIN admins a ON r.admin_id = a.id
            WHERE r.id = ?
        `, [searchId]);

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        if (found) {
            return res.end(JSON.stringify({ success: true, reservation: found }));
        } else {
            return res.end(JSON.stringify({ success: false, error: 'Бронирование не найдено' }));
        }
    }

    // API: Скачивание .ics календаря с правильными системными заголовками
    if (pathname.includes('download_calendar')) {
        const resId = parseInt(parsedUrl.query.id, 10);
        const booking = queryOne(`
            SELECT r.*, u.name AS guest_name, u.phone AS guest_phone, t.table_number, z.name AS zone_name
            FROM reservations r
            JOIN users u ON r.user_id = u.id
            JOIN tables t ON r.table_id = t.id
            JOIN zones z ON t.zone_id = z.id
            WHERE r.id = ?
        `, [resId]);

        if (!booking) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            return res.end('Бронирование не найдено');
        }

        const [year, month, day] = booking.reservation_date.split('-');
        const [startH, startM] = (booking.start_time || '19:00').split(':');
        const durHours = parseFloat(booking.duration_hours || 2);
        const startTotalMin = parseInt(startH, 10) * 60 + parseInt(startM || 0, 10);
        const endTotalMin = startTotalMin + Math.round(durHours * 60);
        const endH = String(Math.floor(endTotalMin / 60)).padStart(2, '0');
        const endM = String(endTotalMin % 60).padStart(2, '0');

        const dtStart = `${year}${month}${day}T${startH}${startM}00`;
        const dtEnd = `${year}${month}${day}T${endH}${endM}00`;
        const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

        const title = `🍒 Кафе Cherry Bomb • Бронь #${booking.id} (Стол ${booking.table_number})`;
        const desc = `Бронирование #${booking.id} в кафе Cherry Bomb.\\nСтолик: Стол ${booking.table_number} (${booking.zone_name})\\nГость: ${booking.guest_name}\\nВремя: ${booking.start_time} - ${endH}:${endM}\\nАдрес: г. Йошкар-Ола, ул. Малиновая, 44\\nТелефон: +7 (800) 555-1950`;
        const loc = `г. Йошкар-Ола\\, ул. Малиновая\\, 44`;

        const ics = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Cherry Bomb Cafe//Reservation//RU',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'BEGIN:VEVENT',
            `UID:cherry-bomb-${booking.id}-${Date.now()}@cherrybomb.local`,
            `DTSTAMP:${nowStamp}`,
            `DTSTART:${dtStart}`,
            `DTEND:${dtEnd}`,
            `SUMMARY:${title}`,
            `DESCRIPTION:${desc}`,
            `LOCATION:${loc}`,
            'STATUS:CONFIRMED',
            'BEGIN:VALARM',
            'TRIGGER:-PT1H',
            'DESCRIPTION:Напоминание о брони в кафе Cherry Bomb',
            'ACTION:DISPLAY',
            'END:VALARM',
            'END:VEVENT',
            'END:VCALENDAR'
        ].join('\r\n');

        res.writeHead(200, {
            'Content-Type': 'text/calendar; charset=utf-8',
            'Content-Disposition': `attachment; filename="cherry-bomb-booking-${booking.id}.ics"`,
            'Cache-Control': 'no-cache'
        });
        return res.end(ics);
    }

    // Статические файлы
    if (pathname === '/' || pathname === '/index.php') pathname = '/index.php';
    if (pathname === '/admin' || pathname === '/admin/') pathname = '/admin/index.php';
    let filePath = path.join(__dirname, pathname);

    if (!filePath.startsWith(__dirname + path.sep)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Access Denied');
    }

    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath);
        const headers = { 'Content-Type': MIME_TYPES[ext] || 'text/plain' };
        if (['.png', '.jpg', '.jpeg', '.webp', '.svg', '.woff2'].includes(ext)) {
            headers['Cache-Control'] = 'public, max-age=86400';
        }
        res.writeHead(200, headers);
        fs.createReadStream(filePath).pipe(res);
    } else {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found');
    }
});

// Обработка ошибок сервера (например, занятый порт)
server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`\n[!] Ошибка: Порт ${PORT} уже занят другим приложением или предыдущей копией сервера.`);
        console.error(`[!] Завершите старый процесс Node.js или перезапустите файл start.bat.\n`);
    } else {
        console.error('\n[!] Ошибка запуска сервера:', err.message);
    }
    process.exit(1);
});

// Запуск сервера после готовности SQLite
initSqliteEngine().then(() => {
    server.listen(PORT, '0.0.0.0', () => {
        console.log(`Кафе Cherry Bomb сервер запущен на порту ${PORT} (База данных: SQLite diner.db)`);
        if (process.platform === 'win32' && !process.env.RENDER && process.env.NO_AUTO_OPEN !== '1') {
            console.log(`Панель администратора: http://localhost:${PORT}/admin/`);
            const { exec } = require('child_process');
            exec(`start http://localhost:${PORT}`);
        }
    });
});
