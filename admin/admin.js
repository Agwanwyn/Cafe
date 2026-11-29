// admin.js — Управление таймлайном бронирований

// 1. Константы таймлайна и графика работы 
const DAY_START_MIN = 600;       // 10:00 (минут от полуночи)
const DAY_END_MIN = 1440;       // 00:00 (минут от полуночи)
const TOTAL_MINUTES = DAY_END_MIN - DAY_START_MIN; // 840 минут (14 часов)
const PREP_MINUTES = 30;        // Буфер уборки стола (30 минут)
const HOURS_COUNT = 14;         // Количество часовых колонок в сетке
const API_ADMIN_SCHEDULE = '../api/admin_schedule.php';
const API_ADMIN_UPDATE_STATUS = '../api/admin_update_status.php';
const API_ADMIN_SEARCH = '../api/admin_search_reservation.php';

const STATUS_LABELS = {
    'confirmed': (typeof ADMIN_TEXT !== 'undefined' && ADMIN_TEXT.legendWaiting) || 'Ожидает гостей',
    'seated': (typeof ADMIN_TEXT !== 'undefined' && ADMIN_TEXT.legendSeated) || 'В зале',
    'completed': (typeof ADMIN_TEXT !== 'undefined' && ADMIN_TEXT.legendCompleted) || 'Завершено',
    'cancelled': 'Отменено'
};

document.addEventListener('DOMContentLoaded', () => {
    const adminDate = document.getElementById('adminDate');
    const adminSearchInput = document.getElementById('adminSearchInput');
    const btnAdminSearch = document.getElementById('btnAdminSearch');
    const timelineBody = document.getElementById('timelineBody');
    const modalOverlay = document.getElementById('modalOverlay');
    const modalDetails = document.getElementById('modalDetails');
    const btnCloseModal = document.getElementById('btnCloseModal');
    const btnMarkSeated = document.getElementById('btnMarkSeated');
    const btnMarkCompleted = document.getElementById('btnMarkCompleted');
    const btnMarkCancelled = document.getElementById('btnMarkCancelled');

    let currentResId = null;
    let currentLoadedReservations = [];
    const tableLayers = new Map();

    function getLocalDateStr(dateObj = new Date()) {
        const y = dateObj.getFullYear();
        const m = String(dateObj.getMonth() + 1).padStart(2, '0');
        const d = String(dateObj.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    if (!adminDate.value) {
        adminDate.value = getLocalDateStr();
    }

    async function loadSchedule() {
        const date = adminDate.value;
        try {
            const res = await fetch(`${API_ADMIN_SCHEDULE}?date=${date}`);
            const data = await res.json();
            if (data.success) {
                currentLoadedReservations = data.reservations || [];
                renderTimeline(data.tables, data.reservations);
            }
        } catch (err) {
            console.error('Ошибка загрузки расписания:', err);
        }
    }

    function formatTime(totalMinutes) {
        const h = Math.floor(totalMinutes / 60) % 24;
        const m = Math.floor(totalMinutes % 60);
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }

    // Проверка опоздания гостя более чем на 15 минут
    function isReservationLate(res, selectedDateStr) {
        if (res.status !== 'confirmed') return false;

        const now = new Date();
        const todayStr = getLocalDateStr(now);
        const resDateStr = res.reservation_date || selectedDateStr;

        if (resDateStr < todayStr) return true;
        if (resDateStr > todayStr) return false;

        const nowMin = now.getHours() * 60 + now.getMinutes();
        const [h, m] = res.start_time.split(':').map(Number);
        const startMin = h * 60 + (m || 0);

        return nowMin >= (startMin + 15);
    }

    function ensureTimelineGrid(tables) {
        if (tableLayers.size > 0) return;
        timelineBody.innerHTML = '';

        tables.forEach(table => {
            const tr = document.createElement('tr');

            // 1. Колонка со столиком
            const th = document.createElement('td');
            th.className = 'table-col-header';
            th.title = `Стол ${table.table_number} (${table.zone_name})`;
            th.innerHTML = `<strong>Стол ${table.table_number}</strong>`;
            tr.appendChild(th);

            // 2. Единая дорожка времени для столика
            const tdTrack = document.createElement('td');
            tdTrack.colSpan = HOURS_COUNT;
            tdTrack.className = 'timeline-track-td';

            const track = document.createElement('div');
            track.className = 'timeline-track';

            // Фоновая сетка: 14 часовых колонок
            const gridBg = document.createElement('div');
            gridBg.className = 'timeline-grid-bg';
            for (let i = 0; i < HOURS_COUNT; i++) {
                const cell = document.createElement('div');
                cell.className = 'grid-hour-cell';
                gridBg.appendChild(cell);
            }
            track.appendChild(gridBg);

            // Слой плашек бронирования и уборки
            const barsLayer = document.createElement('div');
            barsLayer.className = 'timeline-bars-layer';
            track.appendChild(barsLayer);

            tdTrack.appendChild(track);
            tr.appendChild(tdTrack);
            timelineBody.appendChild(tr);

            tableLayers.set(String(table.id), barsLayer);
        });
    }

    function renderTimeline(tables, reservations) {
        ensureTimelineGrid(tables);

        tables.forEach(table => {
            const barsLayer = tableLayers.get(String(table.id));
            if (!barsLayer) return;

            const tableReservations = reservations.filter(r => r.table_id == table.id && r.status !== 'cancelled');
            const activeIds = new Set(tableReservations.map(r => String(r.id)));

            // Удаляем только те плашки, которых больше нет в списке активных
            barsLayer.querySelectorAll('.res-timeline-bar').forEach(el => {
                const id = el.dataset.id || el.dataset.cleanId;
                if (!activeIds.has(id)) el.remove();
            });

            tableReservations.forEach(res => {
                const [startH, startM] = res.start_time.split(':').map(Number);
                const startMin = startH * 60 + (startM || 0);
                const durHours = parseFloat(res.duration_hours || 2);
                const durMin = Math.round(durHours * 60);
                const endMin = startMin + durMin;

                const clampedStart = Math.max(DAY_START_MIN, startMin);
                const clampedEnd = Math.min(DAY_END_MIN, endMin);
                if (clampedEnd <= clampedStart) return;

                const leftPct = ((clampedStart - DAY_START_MIN) / TOTAL_MINUTES) * 100;
                const widthPct = ((clampedEnd - clampedStart) / TOTAL_MINUTES) * 100;

                const startStr = formatTime(startMin);
                const endStr = formatTime(endMin);
                const isLate = isReservationLate(res, adminDate.value);
                const resIdStr = String(res.id);

                // Обновляем или создаем плашку бронирования
                let resBar = barsLayer.querySelector(`.res-timeline-bar[data-id="${resIdStr}"]`);
                if (!resBar) {
                    resBar = document.createElement('div');
                    resBar.dataset.id = resIdStr;
                    resBar.innerHTML = '<div class="bar-title"></div><div class="bar-time"></div>';
                    resBar.addEventListener('click', () => openModal(resBar._resData));
                    barsLayer.appendChild(resBar);
                }

                const isHighlighted = resBar.classList.contains('res-highlighted');
                resBar._resData = res;
                resBar.className = `res-timeline-bar bar-${res.status}${isLate ? ' bar-late' : ''}${isHighlighted ? ' res-highlighted' : ''}`;
                resBar.style.left = `${leftPct}%`;
                resBar.style.width = `${widthPct}%`;
                resBar.querySelector('.bar-title').textContent = `#${res.id} ${res.guest_name}`;
                resBar.querySelector('.bar-time').textContent = `${startStr}–${endStr} (${res.guests_count} чел)${isLate ? ' Опоздание!' : ''}`;
                resBar.title = `${isLate ? 'ВНИМАНИЕ: Опоздание более чем на 15 минут!\n' : ''}Бронь #${res.id}: ${res.guest_name} (${res.guest_phone})\nВремя: ${startStr}–${endStr} (${durHours} ч)\nГостей: ${res.guests_count}\nСтатус: ${STATUS_LABELS[res.status] || res.status}${res.comment ? '\nПожелания: ' + res.comment : ''}`;

                // Обновляем или создаем плашку уборки стола (30 минут)
                const cleanStartMin = endMin;
                const cleanEndMin = cleanStartMin + PREP_MINUTES;
                let cleanBar = barsLayer.querySelector(`.res-timeline-bar[data-clean-id="${resIdStr}"]`);

                if (cleanStartMin < DAY_END_MIN) {
                    const clampedCleanStart = Math.max(DAY_START_MIN, cleanStartMin);
                    const clampedCleanEnd = Math.min(DAY_END_MIN, cleanEndMin);
                    if (clampedCleanEnd > clampedCleanStart) {
                        const cleanLeftPct = ((clampedCleanStart - DAY_START_MIN) / TOTAL_MINUTES) * 100;
                        const cleanWidthPct = ((clampedCleanEnd - clampedCleanStart) / TOTAL_MINUTES) * 100;
                        const cleanStartStr = formatTime(cleanStartMin);
                        const cleanEndStr = formatTime(cleanEndMin);

                        if (!cleanBar) {
                            cleanBar = document.createElement('div');
                            cleanBar.className = 'res-timeline-bar bar-cleaning';
                            cleanBar.dataset.cleanId = resIdStr;
                            barsLayer.appendChild(cleanBar);
                        }
                        cleanBar.style.left = `${cleanLeftPct}%`;
                        cleanBar.style.width = `${cleanWidthPct}%`;
                        cleanBar.title = `✨ Уборка столика (30 минут): ${cleanStartStr} – ${cleanEndStr}\nПосле брони #${res.id} (${res.guest_name})`;
                    } else if (cleanBar) {
                        cleanBar.remove();
                    }
                } else if (cleanBar) {
                    cleanBar.remove();
                }
            });
        });
    }

    function openModal(res) {
        currentResId = res.id;
        const durHours = parseFloat(res.duration_hours || 2);
        const [startH, startM] = res.start_time.split(':').map(Number);
        const startMin = startH * 60 + (startM || 0);
        const endMin = startMin + Math.round(durHours * 60);
        const cleanEndMin = endMin + 30; // 30 минут уборки

        const startStr = formatTime(startMin);
        const endStr = formatTime(endMin);
        const cleanStr = formatTime(cleanEndMin);

        const isLate = isReservationLate(res, adminDate.value);
        const lateAlertHtml = isLate ? `
            <div style="background: #FEE2E2; border: 2px solid #DC2626; color: #991B1B; padding: 10px 12px; border-radius: 6px; font-weight: 700; margin-bottom: 12px; font-size: 13px; line-height: 1.4;">
                <strong>Внимание: Гость опаздывает более чем на 15 минут!</strong><br>
                <span style="font-size: 12px; font-weight: 600;">Согласно правилам кафе, бронь может быть отменена.</span>
            </div>
        ` : '';

        modalDetails.innerHTML = `
            ${lateAlertHtml}
            <div style="background: #F8F5EE; padding: 12px; border-radius: 8px; border: 1px solid #E8E0D0; margin-bottom: 14px;">
                <p style="font-size: 15px; margin-bottom: 6px;"><strong>Бронь #${res.id}</strong> — <span style="color: #9E1A36; font-weight: 800;">${res.guest_name}</span></p>
                <p>📞 Телефон: <strong>${res.guest_phone}</strong></p>
                <p>🍽️ Столик: <strong>${res.table_number}</strong> (${res.zone_name})</p>
                <p>👥 Количество гостей: <strong>${res.guests_count} чел.</strong></p>
                <p>🕒 Время бронирования: <strong>${startStr} – ${endStr}</strong> (${durHours} ч)</p>
                <p>✨ Уборка столика (30 мин): <strong>${endStr} – ${cleanStr}</strong></p>
                <p style="margin-top: 6px;">Статус: <strong style="text-transform: uppercase;">${STATUS_LABELS[res.status] || res.status}</strong></p>
                ${res.comment ? `<p style="font-size: 12px; color: #555; margin-top: 6px; padding-top: 6px; border-top: 1px dashed #DDD;">💬 <em>Пожелания: ${res.comment}</em></p>` : ''}
            </div>
        `;
        modalOverlay.classList.add('open');
    }

    async function updateStatus(newStatus) {
        if (!currentResId) return;
        try {
            const res = await fetch(API_ADMIN_UPDATE_STATUS, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: currentResId, status: newStatus })
            });
            const data = await res.json();
            if (data.success) {
                modalOverlay.classList.remove('open');
                loadSchedule();
            } else {
                alert(data.error || 'Ошибка обновления');
            }
        } catch (err) {
            console.error(err);
        }
    }

    btnMarkSeated.addEventListener('click', () => updateStatus('seated'));
    btnMarkCompleted.addEventListener('click', () => updateStatus('completed'));
    btnMarkCancelled.addEventListener('click', () => updateStatus('cancelled'));

    btnCloseModal.addEventListener('click', () => modalOverlay.classList.remove('open'));
    adminDate.addEventListener('change', loadSchedule);

    // Поиск бронирования по номеру ID
    async function searchReservation(rawQuery) {
        const cleanId = parseInt(String(rawQuery).replace(/\D/g, ''), 10);
        if (!cleanId) {
            alert('Пожалуйста, введите номер брони');
            return;
        }

        // 1. Поиск среди уже загруженных на текущую смену
        const localFound = currentLoadedReservations.find(r => Number(r.id) === cleanId);
        if (localFound) {
            highlightAndOpen(localFound);
            return;
        }

        // 2. Поиск по всей базе данных через сервер
        try {
            const res = await fetch(`${API_ADMIN_SEARCH}?id=${cleanId}`);
            const data = await res.json();
            if (data.success && data.reservation) {
                const booking = data.reservation;
                // Если бронь на другую дату, переключаем смену
                if (adminDate.value !== booking.reservation_date) {
                    adminDate.value = booking.reservation_date;
                    await loadSchedule();
                }
                highlightAndOpen(booking);
            } else {
                alert(`Бронирование #${cleanId} не найдено.`);
            }
        } catch (err) {
            console.error('Ошибка поиска бронирования:', err);
            alert('Ошибка при выполнении поиска');
        }
    }

    function highlightAndOpen(res) {
        openModal(res);
        setTimeout(() => {
            const bar = document.querySelector(`.res-timeline-bar[data-id="${res.id}"]`);
            if (bar) {
                bar.classList.add('res-highlighted');
                bar.scrollIntoView({ behavior: 'smooth', block: 'center' });
                setTimeout(() => bar.classList.remove('res-highlighted'), 3000);
            }
        }, 150);
    }

    if (btnAdminSearch && adminSearchInput) {
        btnAdminSearch.addEventListener('click', () => {
            searchReservation(adminSearchInput.value);
        });

        adminSearchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                searchReservation(adminSearchInput.value);
            }
        });
    }

    loadSchedule();

    // Автоматическая проверка опозданий каждые 30 секунд
    setInterval(loadSchedule, 60000);
});
