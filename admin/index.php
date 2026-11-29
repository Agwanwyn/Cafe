<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Панель хостес — Cherry Bomb</title>
    <link rel="stylesheet" href="admin.css?v=21">
    <script>
    const ADMIN_TEXT = {
        docTitle: 'Панель хостес — Cherry Bomb',
        headerTitle: 'CHERRY BOMB • ПАНЕЛЬ ХОСТЕС',
        btnNavBack: '← На страницу бронирования',
        labelDate: 'Дата смены:',
        labelSearch: 'Поиск:',
        searchPlaceholder: '№ брони',
        btnSearch: 'Найти',
        legendTitle: 'Легенда:',
        legendWaiting: 'Ожидает гостей',
        legendSeated: 'В зале',
        legendCleaning: 'Уборка (30 мин)',
        legendCompleted: 'Завершено',
        legendLate: 'Опоздание > 15 мин',
        tableColHeader: 'Столик',
        modalTitle: 'Управление бронированием',
        btnMarkSeated: 'Гости прибыли',
        btnMarkCompleted: 'Освободить столик',
        btnMarkCancelled: 'Отменить бронирование',
        btnCloseModal: 'Закрыть'
    };
    </script>
    <script src="../assets/js/common.js?v=1"></script>
</head>
<body>

<div class="admin-wrapper">
    <header class="admin-header">
        <div class="admin-title">
            <span>🍒</span>
            <span data-t="headerTitle"></span>
        </div>
        <a href="../index.php" class="btn-nav-back" data-t="btnNavBack"></a>
    </header>

    <div class="admin-control-bar">
        <div class="date-selector-group">
            <label for="adminDate" data-t="labelDate"></label>
            <input type="date" id="adminDate">
        </div>
        <div class="admin-search-group">
            <label for="adminSearchInput" data-t="labelSearch"></label>
            <input type="text" id="adminSearchInput" data-t-placeholder="searchPlaceholder" autocomplete="off">
            <button type="button" id="btnAdminSearch" class="btn-admin-search" data-t="btnSearch"></button>
        </div>
        <div style="font-size: 13px; font-weight: 700; color: #332B25; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span data-t="legendTitle"></span> 
            <span style="background: #FFE8B6; color: #7A4B00; border: 1px solid #FFC857; padding: 2px 8px; border-radius: 4px;" data-t="legendWaiting"></span>
            <span style="background: #CFF6D8; color: #0E6B24; border: 1px solid #27C93F; padding: 2px 8px; border-radius: 4px;" data-t="legendSeated"></span>
            <span style="background: repeating-linear-gradient(45deg, #E0F2FE, #E0F2FE 4px, #BAE6FD 4px, #BAE6FD 8px); color: #0369A1; border: 1px dashed #38BDF8; padding: 2px 8px; border-radius: 4px;" data-t="legendCleaning"></span>
            <span style="background: #E8E8E8; color: #666; border: 1px solid #ccc; padding: 2px 8px; border-radius: 4px;" data-t="legendCompleted"></span>
            <span style="background: #FFE8B6; color: #991B1B; border: 3px solid #DC2626; padding: 1px 7px; border-radius: 4px; font-weight: 800;" data-t="legendLate"></span>
        </div>
    </div>

    <section class="timeline-section">
        <table class="timeline-grid-table">
            <thead>
                <tr>
                    <th class="table-col-header" data-t="tableColHeader"></th>
                    <th>10:00</th>
                    <th>11:00</th>
                    <th>12:00</th>
                    <th>13:00</th>
                    <th>14:00</th>
                    <th>15:00</th>
                    <th>16:00</th>
                    <th>17:00</th>
                    <th>18:00</th>
                    <th>19:00</th>
                    <th>20:00</th>
                    <th>21:00</th>
                    <th>22:00</th>
                    <th>23:00</th>
                </tr>
            </thead>
            <tbody id="timelineBody">
                <!-- Заполняется динамически через admin.js -->
            </tbody>
        </table>
    </section>
</div>

<!-- Модальное окно управления бронью -->
<div class="admin-modal-overlay" id="modalOverlay">
    <div class="admin-modal-card">
        <h3 style="margin-bottom: 12px; color: #9E1A36;" data-t="modalTitle"></h3>
        <div id="modalDetails" style="font-size: 14px; line-height: 1.5; margin-bottom: 18px;">
            <!-- Детали бронирования -->
        </div>
        <div style="display: flex; flex-direction: column; gap: 8px;">
            <button id="btnMarkSeated" style="background:#27C93F; color:#fff; border:none; padding:10px; border-radius:6px; font-weight:700; cursor:pointer;" data-t="btnMarkSeated">
            </button>
            <button id="btnMarkCompleted" style="background:#6c757d; color:#fff; border:none; padding:10px; border-radius:6px; font-weight:700; cursor:pointer;" data-t="btnMarkCompleted">
            </button>
            <button id="btnMarkCancelled" style="background:#dc3545; color:#fff; border:none; padding:10px; border-radius:6px; font-weight:700; cursor:pointer;" data-t="btnMarkCancelled">
            </button>
            <button id="btnCloseModal" style="background:transparent; border:1px solid #ccc; padding:8px; border-radius:6px; margin-top:6px; cursor:pointer;" data-t="btnCloseModal">
            </button>
        </div>
    </div>
</div>

<script>applyTextContent(ADMIN_TEXT);</script>
<script src="admin.js?v=22"></script>
</body>
</html>
