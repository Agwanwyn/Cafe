-- Схема базы данных «Кафе Cherry Bomb»

-- 1. Зоны залов
CREATE TABLE IF NOT EXISTS zones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(50) NOT NULL UNIQUE
);

-- 2. Столики
CREATE TABLE IF NOT EXISTS tables (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    zone_id INTEGER NOT NULL,
    table_number VARCHAR(10) NOT NULL UNIQUE,
    seats_count INTEGER NOT NULL DEFAULT 2,
    pos_x INTEGER NOT NULL DEFAULT 0,
    pos_y INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE CASCADE
);

-- 3. Пользователи / Гости (контактные данные)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(30) NOT NULL UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. Администраторы / Хостес
CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'hostess'
);

-- 5. Бронирования
CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    table_id INTEGER NOT NULL,
    admin_id INTEGER DEFAULT NULL,
    reservation_date DATE NOT NULL,
    start_time TIME NOT NULL,
    duration_hours DECIMAL(3, 1) NOT NULL DEFAULT 2.0,
    guests_count INTEGER NOT NULL DEFAULT 2,
    comment TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'confirmed',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (table_id) REFERENCES tables(id) ON DELETE CASCADE,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- Индексы для оптимизации выборок
CREATE INDEX IF NOT EXISTS idx_res_date ON reservations(reservation_date);
CREATE INDEX IF NOT EXISTS idx_res_table ON reservations(table_id);
CREATE INDEX IF NOT EXISTS idx_res_user ON reservations(user_id);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);

-- Начальные данные: Зоны кафе
INSERT OR IGNORE INTO zones (id, name, slug) VALUES 
(1, 'Улица', 'street'),
(2, 'Панорамные окна', 'window'),
(3, 'Центр зала', 'center'),
(4, 'Лаундж', 'lounge');

-- Начальные данные: 10 столиков кафе по макету
INSERT OR IGNORE INTO tables (id, zone_id, table_number, seats_count, pos_x, pos_y) VALUES
(1, 1, 'У1', 4, 10, 18),
(2, 1, 'У2', 2, 10, 52),
(3, 1, 'У3', 2, 10, 80),
(4, 2, 'О1', 2, 27, 52),
(5, 2, 'О2', 4, 27, 80),
(6, 3, 'Ц1', 4, 39, 52),
(7, 3, 'Ц2', 4, 39, 80),
(8, 3, 'Ц3', 4, 49, 52),
(9, 3, 'Ц4', 4, 49, 80),
(10, 4, 'Л1', 6, 60, 76);

-- Начальный администратор (пароль: admin123)
INSERT OR IGNORE INTO admins (id, username, password_hash, role) VALUES
(1, 'admin', '$2y$10$wT0E8j7wH06wJm9p3eI4A.LzD9z1pQ5qQfR6uG6uI4r3x7l1m9y8e', 'hostess');
