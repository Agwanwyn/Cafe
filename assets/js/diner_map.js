// diner_map.js — Интерактивная карта столиков дайнера

// 1. Конфигурационные константы
const DEFAULT_TIME = '19:00';
const DEFAULT_DURATION = '2';
const DEFAULT_GUESTS = '1-2';
const DEFAULT_ZONE = 'all';

const TIME_SLOTS = [
    '10:00', '10:30', '11:00', '11:30', '12:00', '12:30',
    '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
    '16:00', '16:30', '17:00', '17:30', '18:00', '18:30',
    '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00'
];

const DURATION_SLOTS = [
    { value: '1', label: '1 час' },
    { value: '1.5', label: '1.5 часа' },
    { value: '2', label: '2 часа' },
    { value: '2.5', label: '2.5 часа' },
    { value: '3', label: '3 часа' },
    { value: '4', label: '4 часа' }
];

const GUESTS_SLOTS = [
    { value: '1-2', label: '1–2' },
    { value: '3-4', label: '3–4' },
    { value: '5+', label: '5+' },
    { value: 'all', label: 'Все' }
];

const TABLE_COORDINATES = {
    'У1': { x: 12.7, y: 21.8, w: 10.4, h: 21.5 },
    'У2': { x: 12.7, y: 54.7, w: 7.2, h: 21.0 },
    'У3': { x: 12.7, y: 84.6, w: 7.2, h: 21.0 },
    'О1': { x: 33.2, y: 57.3, w: 7.2, h: 20.5 },
    'О2': { x: 33.7, y: 87.1, w: 10.5, h: 20.0 },
    'Ц1': { x: 50.5, y: 57.3, w: 10.5, h: 20.0 },
    'Ц2': { x: 50.5, y: 87.2, w: 10.5, h: 20.0 },
    'Ц3': { x: 67.8, y: 57.7, w: 10.5, h: 20.0 },
    'Ц4': { x: 67.5, y: 86.5, w: 10.5, h: 20.0 },
    'Л1': { x: 86.8, y: 85.3, w: 13.5, h: 23.5 }
};

const API_TABLES_STATUS = 'api/get_tables_status.php';

document.addEventListener('DOMContentLoaded', () => {
    const floorCanvas = document.getElementById('floorCanvas');
    const filterDate = document.getElementById('filterDate');
    const filterTime = document.getElementById('filterTime');
    const filterDuration = document.getElementById('filterDuration');
    const filterGuests = document.getElementById('filterGuests');
    const btnSearch = document.getElementById('btnSearch');
    const mondayAlert = document.getElementById('mondayAlert');

    let currentTables = [];
    let selectedTable = null;
    let filterTimer = null;
    const hotspotNodes = new Map();

    function scheduleLoadTables() {
        clearTimeout(filterTimer);
        filterTimer = setTimeout(loadTablesStatus, 150);
    }

    // 1. Степпер времени (10:00–22:00 с шагом 30 мин)
    const filterTimeGroup = document.getElementById('filterTimeGroup');
    const timeDisplay = document.getElementById('timeDisplay');
    const btnTimePrev = document.getElementById('btnTimePrev');
    const btnTimeNext = document.getElementById('btnTimeNext');

    let currentTimeIndex = TIME_SLOTS.indexOf(filterTime ? filterTime.value : DEFAULT_TIME);
    if (currentTimeIndex === -1) currentTimeIndex = 18;

    function setTimeIndex(newIdx) {
        if (newIdx < 0) newIdx = 0;
        if (newIdx >= TIME_SLOTS.length) newIdx = TIME_SLOTS.length - 1;
        currentTimeIndex = newIdx;
        const val = TIME_SLOTS[currentTimeIndex];
        if (filterTime) filterTime.value = val;
        if (timeDisplay) timeDisplay.textContent = val;
        scheduleLoadTables();
    }

    if (btnTimePrev) btnTimePrev.addEventListener('click', (e) => { e.stopPropagation(); setTimeIndex(currentTimeIndex - 1); });
    if (btnTimeNext) btnTimeNext.addEventListener('click', (e) => { e.stopPropagation(); setTimeIndex(currentTimeIndex + 1); });
    if (filterTimeGroup) {
        filterTimeGroup.addEventListener('wheel', (e) => {
            e.preventDefault();
            if (e.deltaY < 0) {
                setTimeIndex(currentTimeIndex + 1);
            } else {
                setTimeIndex(currentTimeIndex - 1);
            }
        }, { passive: false });
    }

    // 2. Степпер времени пребывания (1 ч – 4 ч)
    const filterDurationGroup = document.getElementById('filterDurationGroup');
    const durationDisplay = document.getElementById('durationDisplay');
    const btnDurationPrev = document.getElementById('btnDurationPrev');
    const btnDurationNext = document.getElementById('btnDurationNext');

    let currentDurationIndex = DURATION_SLOTS.findIndex(s => s.value === (filterDuration ? filterDuration.value : DEFAULT_DURATION));
    if (currentDurationIndex === -1) currentDurationIndex = 2;

    function setDurationIndex(newIdx) {
        if (newIdx < 0) newIdx = 0;
        if (newIdx >= DURATION_SLOTS.length) newIdx = DURATION_SLOTS.length - 1;
        currentDurationIndex = newIdx;
        const slot = DURATION_SLOTS[currentDurationIndex];
        if (filterDuration) filterDuration.value = slot.value;
        if (durationDisplay) durationDisplay.textContent = slot.label;
        scheduleLoadTables();
    }

    if (btnDurationPrev) btnDurationPrev.addEventListener('click', (e) => { e.stopPropagation(); setDurationIndex(currentDurationIndex - 1); });
    if (btnDurationNext) btnDurationNext.addEventListener('click', (e) => { e.stopPropagation(); setDurationIndex(currentDurationIndex + 1); });
    if (filterDurationGroup) {
        filterDurationGroup.addEventListener('wheel', (e) => {
            e.preventDefault();
            if (e.deltaY < 0) {
                setDurationIndex(currentDurationIndex + 1);
            } else {
                setDurationIndex(currentDurationIndex - 1);
            }
        }, { passive: false });
    }

    // 3. Степпер гостей (1–2, 3–4, 5+, Все)
    const filterGuestsGroup = document.getElementById('filterGuestsGroup');
    const guestsDisplay = document.getElementById('guestsDisplay');
    const btnGuestsPrev = document.getElementById('btnGuestsPrev');
    const btnGuestsNext = document.getElementById('btnGuestsNext');

    let currentGuestsIndex = GUESTS_SLOTS.findIndex(s => s.value === (filterGuests ? filterGuests.value : DEFAULT_GUESTS));
    if (currentGuestsIndex === -1) currentGuestsIndex = 0;

    function setGuestsIndex(newIdx) {
        if (newIdx < 0) newIdx = 0;
        if (newIdx >= GUESTS_SLOTS.length) newIdx = GUESTS_SLOTS.length - 1;
        currentGuestsIndex = newIdx;
        const slot = GUESTS_SLOTS[currentGuestsIndex];
        if (filterGuests) filterGuests.value = slot.value;
        if (guestsDisplay) guestsDisplay.textContent = slot.label;
        scheduleLoadTables();
    }

    if (btnGuestsPrev) btnGuestsPrev.addEventListener('click', (e) => { e.stopPropagation(); setGuestsIndex(currentGuestsIndex - 1); });
    if (btnGuestsNext) btnGuestsNext.addEventListener('click', (e) => { e.stopPropagation(); setGuestsIndex(currentGuestsIndex + 1); });
    if (filterGuestsGroup) {
        filterGuestsGroup.addEventListener('wheel', (e) => {
            e.preventDefault();
            if (e.deltaY < 0) {
                setGuestsIndex(currentGuestsIndex + 1);
            } else {
                setGuestsIndex(currentGuestsIndex - 1);
            }
        }, { passive: false });
    }

    if (!filterDate.value) {
        const now = new Date();
        if (now.getDay() === 1) {
            now.setDate(now.getDate() + 1);
        }
        filterDate.value = now.toISOString().split('T')[0];
    }

    async function loadTablesStatus() {
        const date = filterDate.value;
        const time = filterTime.value;
        const duration = filterDuration ? filterDuration.value : '2';
        const guests = filterGuests.value;

        // Проверка на понедельник
        const dayOfWeek = new Date(date + 'T00:00:00').getDay();
        const isMonday = (dayOfWeek === 1);
        if (mondayAlert) {
            mondayAlert.style.display = isMonday ? 'flex' : 'none';
        }

        try {
            const url = `${API_TABLES_STATUS}?date=${date}&time=${time}&duration=${duration}&guests=${encodeURIComponent(guests)}&zone=${DEFAULT_ZONE}`;
            const res = await fetch(url);
            const data = await res.json();

            if (data.success) {
                currentTables = data.tables;
                renderHotspots(currentTables);
            }
        } catch (err) {
            console.error('Ошибка загрузки столиков:', err);
        }
    }

    function renderHotspots(tables) {
        // Проверяем, остается ли ранее выбранный столик подходящим под фильтр
        if (selectedTable && !tables.some(t => t.id === selectedTable.id && t.is_available)) {
            selectedTable = null;
        }

        // Если ничего не выбрано, выбираем первый доступный столик
        if (!selectedTable) {
            const firstAvailable = tables.find(t => t.is_available);
            if (firstAvailable) {
                selectedTable = firstAvailable;
            } else if (window.clearGuestCheck) {
                window.clearGuestCheck();
            }
        }

        tables.forEach(table => {
            let node = hotspotNodes.get(table.id);

            // Создаем DOM-элемент хотспота только один раз при первой загрузке
            if (!node) {
                const coords = TABLE_COORDINATES[table.number] || { x: 50, y: 50, w: 11, h: 16 };
                const spot = document.createElement('div');
                spot.className = 'table-hotspot';
                spot.style.left = `${coords.x}%`;
                spot.style.top = `${coords.y}%`;
                spot.style.width = `${coords.w}%`;
                spot.style.height = `${coords.h}%`;
                spot.dataset.id = table.id;

                const tooltip = document.createElement('div');
                tooltip.className = 'hotspot-tooltip';
                spot.appendChild(tooltip);

                spot.addEventListener('click', () => {
                    const current = hotspotNodes.get(table.id);
                    if (current && current.table && current.table.is_available) {
                        selectTable(current.table, current.spot);
                    }
                });

                floorCanvas.appendChild(spot);
                node = { spot, tooltip, table };
                hotspotNodes.set(table.id, node);
            }

            node.table = table;
            const { spot, tooltip } = node;

            // Обновляем только CSS-классы и текст тултипа без пересоздания элементов
            const isSelected = Boolean(selectedTable && selectedTable.id === table.id && table.is_available);
            spot.classList.toggle('disabled', !table.is_available);
            spot.classList.toggle('occupied', !table.is_available);
            spot.classList.toggle('filtered-out', !table.is_available);
            spot.classList.toggle('selected', isSelected);

            if (!table.is_available) {
                if (table.is_occupied) {
                    tooltip.textContent = `Столик ${table.number} • Занят`;
                } else if (!table.matches_zone) {
                    tooltip.textContent = `Столик ${table.number} • ${table.zone_name}`;
                } else if (!table.matches_guests) {
                    tooltip.textContent = `Столик ${table.number} • ${table.seats_count} мест`;
                } else {
                    tooltip.textContent = `Столик ${table.number} • Недоступен`;
                }
            } else {
                tooltip.textContent = `Столик ${table.number} • ${table.zone_name} (${table.seats_count} мест)`;
            }

            if (isSelected) {
                window.updateGuestCheck({
                    tableId: table.id,
                    tableName: `Столик ${table.number} (${table.zone_name})`,
                    time: filterTime.value,
                    duration: filterDuration ? filterDuration.value : '2',
                    guests: filterGuests.value,
                    seatsCount: table.seats_count
                });
            }
        });
    }

    function selectTable(table, spot) {
        floorCanvas.querySelectorAll('.table-hotspot').forEach(el => el.classList.remove('selected'));
        spot.classList.add('selected');
        selectedTable = table;

        const tableDesc = `Столик ${table.number} (${table.zone_name})`;

        window.updateGuestCheck({
            tableId: table.id,
            tableName: tableDesc,
            time: filterTime.value,
            duration: filterDuration ? filterDuration.value : '2',
            guests: filterGuests.value,
            seatsCount: table.seats_count
        });

        // На мобильных устройствах плавно прокручиваем экран к чеку бронирования
        if (window.innerWidth <= 768) {
            const formEl = document.getElementById('bookingForm') || document.querySelector('.guest-check-receipt');
            if (formEl) {
                setTimeout(() => {
                    formEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 120);
            }
        }
    }

    btnSearch.addEventListener('click', loadTablesStatus);
    filterDate.addEventListener('change', loadTablesStatus);
    if (filterDuration) filterDuration.addEventListener('change', loadTablesStatus);
    filterGuests.addEventListener('change', loadTablesStatus);

    loadTablesStatus();
});
