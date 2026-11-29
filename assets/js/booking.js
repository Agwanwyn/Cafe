// booking.js — Управление чеком GUEST CHECK и отправка брони

// 1. Конфигурационные константы
const API_CREATE_RESERVATION = 'api/create_reservation.php';
const DEFAULT_BOOKING_TIME = '19:00';
const DEFAULT_BOOKING_DURATION = 2;
const DEFAULT_SEATS_COUNT = 2;

const GUEST_COUNT_LABELS = {
    '1-2': '1–2 гостя',
    '3-4': '3–4 гостя',
    '5+': '5+ гостей'
};

document.addEventListener('DOMContentLoaded', () => {
    const checkForm = document.getElementById('bookingForm');
    const tableSummary = document.getElementById('checkTableSummary');
    const summaryTableName = document.getElementById('summaryTableName');
    const summaryDetails = document.getElementById('summaryDetails');
    const inputTableId = document.getElementById('inputTableId');
    const inputName = document.getElementById('inputName');
    const inputPhone = document.getElementById('inputPhone');
    const inputComment = document.getElementById('inputComment');
    const btnSubmit = document.getElementById('btnSubmitBooking');
    const stamp = document.getElementById('rubberStamp');
    const stampBookingNo = document.getElementById('stampBookingNo');
    const successActions = document.getElementById('bookingSuccessActions');
    const btnSavePdf = document.getElementById('btnSavePdf');
    const btnAddCalendar = document.getElementById('btnAddCalendar');

    let lastConfirmedBooking = null;
    let currentSeatsCount = 2;
    let isSubmitting = false;

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatGuestCount(guestsVal, seatsCount) {
        if (guestsVal === '1-2') return '1–2 человека';
        if (guestsVal === '3-4') return '3–4 человека';
        if (guestsVal === '5+') return '5+ человек';
        const c = seatsCount || 2;
        return `${c} ${c >= 5 ? 'человек' : 'человека'}`;
    }

    function formatFullDate(dateStr) {
        if (!dateStr) return '';
        const [y, m, d] = dateStr.split('-').map(Number);
        const dateObj = new Date(y, m - 1, d);
        const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
        const days = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
        return `${String(d).padStart(2, '0')} ${months[dateObj.getMonth()]} ${y} (${days[dateObj.getDay()]})`;
    }

    // Функция обновления чека при выборе стола
    window.updateGuestCheck = function(data) {
        inputTableId.value = data.tableId;
        summaryTableName.textContent = data.tableName;
        currentSeatsCount = data.seatsCount || 2;
        
        const duration = parseFloat(data.duration || DEFAULT_BOOKING_DURATION);
        const [h, m] = (data.time || DEFAULT_BOOKING_TIME).split(':').map(Number);
        const startMin = h * 60 + (m || 0);
        const endMin = startMin + Math.round(duration * 60);

        const formatMin = (mins) => {
            const hh = Math.floor(mins / 60) % 24;
            const mm = mins % 60;
            return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        };

        const visitUntil = formatMin(endMin);

        let guestsLabel = GUEST_COUNT_LABELS[data.guests] || (data.guests === 'all' ? `${data.seatsCount || DEFAULT_SEATS_COUNT} мест` : `${data.guests} чел.`);

        summaryDetails.innerHTML = `
            <div>🕒 <strong>${data.time}</strong> – <strong>${visitUntil}</strong> (${duration} ч) • ${guestsLabel}</div>
        `;
        tableSummary.style.display = 'block';
        btnSubmit.style.display = 'block';
        btnSubmit.disabled = false;
        btnSubmit.textContent = 'ПОДТВЕРДИТЬ БРОНИРОВАНИЕ';
        btnSubmit.style.background = '#9E1A36';
        if (successActions) successActions.style.display = 'none';
        stamp.classList.remove('stamped');
        if (stampBookingNo) stampBookingNo.textContent = '';
        inputName.disabled = false;
        inputPhone.disabled = false;
        inputComment.disabled = false;
    };

    window.clearGuestCheck = function() {
        inputTableId.value = '';
        summaryTableName.textContent = (window.PAGE_TEXT && window.PAGE_TEXT.summaryTableNameDefault) || 'Столик не выбран';
        summaryDetails.textContent = (window.PAGE_TEXT && window.PAGE_TEXT.summaryDetailsDefault) || 'Кликните на свободный стол на плане';
        btnSubmit.style.display = 'block';
        btnSubmit.disabled = true;
        btnSubmit.textContent = (window.PAGE_TEXT && window.PAGE_TEXT.btnSubmit) || 'ПОДТВЕРДИТЬ БРОНИРОВАНИЕ';
        btnSubmit.style.background = '#9E1A36';
        if (successActions) successActions.style.display = 'none';
        stamp.classList.remove('stamped');
        if (stampBookingNo) stampBookingNo.textContent = '';
        inputName.disabled = false;
        inputPhone.disabled = false;
        inputComment.disabled = false;
    };

    // Отправка формы бронирования
    checkForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSubmitting) return;

        const tableId = inputTableId.value;
        const name = inputName.value.trim();
        const phone = inputPhone.value.trim();
        const comment = inputComment.value.trim();
        const date = document.getElementById('filterDate').value;
        const time = document.getElementById('filterTime').value;
        const durationEl = document.getElementById('filterDuration');
        const duration = durationEl ? durationEl.value : '2';
        const guests = document.getElementById('filterGuests').value;

        if (!tableId) {
            alert('Пожалуйста, выберите столик на плане зала!');
            return;
        }

        if (phone.replace(/\D/g, '').length < 11) {
            alert('Пожалуйста, введите полный номер телефона: +7 (XXX) XXX-XX-XX');
            inputPhone.focus();
            return;
        }

        isSubmitting = true;
        btnSubmit.disabled = true;
        btnSubmit.textContent = 'ОФОРМЛЕНИЕ...';

        try {
            const res = await fetch(API_CREATE_RESERVATION, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    table_id: tableId,
                    guest_name: name,
                    guest_phone: phone,
                    reservation_date: date,
                    start_time: time,
                    duration_hours: duration,
                    guests_count: guests,
                    comment: comment
                })
            });

            const result = await res.json();

            if (result.success) {
                // Подписываем номер брони на штампе
                if (stampBookingNo) {
                    stampBookingNo.textContent = `БРОНЬ #${result.reservation_id}`;
                }
                stamp.classList.add('stamped');
                const mobileBookBar = document.getElementById('mobileBookBar');
                if (mobileBookBar) mobileBookBar.classList.remove('visible');

                summaryDetails.innerHTML = `
                    <div>🕒 <strong>${result.time}</strong> – <strong>${result.visit_until || ''}</strong> (${result.duration_hours || duration} ч)</div>
                `;

                // Сохраняем данные подтвержденного визита для PDF и календаря
                lastConfirmedBooking = {
                    id: result.reservation_id,
                    guestName: name,
                    phone: phone,
                    tableNumber: result.table_number || '',
                    zoneName: result.zone_name || '',
                    tableName: result.table_number ? `Стол ${result.table_number} (Зона: ${result.zone_name})` : summaryTableName.textContent,
                    date: date,
                    startTime: result.time,
                    endTime: result.visit_until || '',
                    duration: result.duration_hours || duration,
                    guests: guests,
                    seatsCount: currentSeatsCount,
                    comment: comment
                };

                // Скрываем кнопку подтверждения и показываем 2 кнопки (Сохранить чек и В календарь)
                btnSubmit.style.display = 'none';
                if (successActions) {
                    successActions.style.display = 'flex';
                }

                // Блокируем поля формы
                inputName.disabled = true;
                inputPhone.disabled = true;
                inputComment.disabled = true;
            } else {
                alert(result.error || 'Ошибка бронирования');
                btnSubmit.disabled = false;
                btnSubmit.textContent = (window.PAGE_TEXT && window.PAGE_TEXT.btnSubmit) || 'ПОДТВЕРДИТЬ БРОНИРОВАНИЕ';
            }
        } catch (err) {
            console.error('Ошибка отправки брони:', err);
            btnSubmit.disabled = false;
            btnSubmit.textContent = (window.PAGE_TEXT && window.PAGE_TEXT.btnSubmit) || 'ПОДТВЕРДИТЬ БРОНИРОВАНИЕ';
        } finally {
            isSubmitting = false;
        }
    });

    // 1. Сохранение чека в PDF (печать утвержденной формы)
    if (btnSavePdf) {
        btnSavePdf.addEventListener('click', () => {
            if (!lastConfirmedBooking) return;
            printReceiptPdf(lastConfirmedBooking);
        });
    }

    function printReceiptPdf(booking) {
        const tpl = document.getElementById('receiptTemplate');
        if (!tpl) return;

        const guestsText = formatGuestCount(booking.guests, booking.seatsCount);
        const fullDateText = formatFullDate(booking.date);
        const timeText = `${booking.startTime} – ${booking.endTime} (${booking.duration} ч)`;
        const commentText = booking.comment && booking.comment.trim() ? booking.comment.trim() : '—';
        const tableText = booking.tableNumber ? `Стол ${booking.tableNumber} (Зона: ${booking.zoneName})` : booking.tableName;

        const fragment = tpl.content.cloneNode(true);
        const fields = {
            id: `№ ${booking.id}`,
            guestName: booking.guestName || '',
            phone: booking.phone || '',
            fullDate: fullDateText,
            time: timeText,
            table: tableText,
            guests: guestsText,
            comment: commentText,
            stampNo: `БРОНЬ #${booking.id}`
        };

        Object.entries(fields).forEach(([key, value]) => {
            const el = fragment.querySelector(`[data-field="${key}"]`);
            if (el) el.textContent = value;
        });

        const oldFrame = document.getElementById('receiptPrintFrame');
        if (oldFrame) oldFrame.remove();

        const frame = document.createElement('iframe');
        frame.id = 'receiptPrintFrame';
        frame.style.position = 'fixed';
        frame.style.right = '0';
        frame.style.bottom = '0';
        frame.style.width = '0';
        frame.style.height = '0';
        frame.style.border = '0';
        document.body.appendChild(frame);

        const doc = frame.contentWindow.document;
        doc.open();
        doc.write(`<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><title>Чек бронирования #${booking.id} — Cherry Bomb</title></head><body></body></html>`);
        doc.close();
        doc.body.appendChild(doc.importNode(fragment, true));

        setTimeout(() => {
            frame.contentWindow.focus();
            frame.contentWindow.print();
        }, 250);
    }

    // 2. Добавление бронирования в календарь
    const calendarModal = document.getElementById('calendarModal');
    const btnOptGoogle = document.getElementById('btnOptGoogle');
    const btnOptIcs = document.getElementById('btnOptIcs');
    const btnCalClose = document.getElementById('btnCalClose');

    if (btnAddCalendar) {
        btnAddCalendar.addEventListener('click', () => {
            if (!lastConfirmedBooking) return;
            openCalendarModal(lastConfirmedBooking);
        });
    }

    if (btnCalClose) {
        btnCalClose.addEventListener('click', () => {
            if (calendarModal) calendarModal.classList.remove('open');
        });
    }

    if (calendarModal) {
        calendarModal.addEventListener('click', (e) => {
            if (e.target === calendarModal) {
                calendarModal.classList.remove('open');
            }
        });
    }

    function openCalendarModal(booking) {
        const [year, month, day] = booking.date.split('-');
        const [startH, startM] = (booking.startTime || '19:00').split(':');
        const [endH, endM] = (booking.endTime || '21:00').split(':');

        const dtStart = `${year}${month}${day}T${startH}${startM}00`;
        const dtEnd = `${year}${month}${day}T${endH}${endM}00`;

        const title = `🍒 Кафе Cherry Bomb • Бронь #${booking.id} (${booking.tableName})`;
        const description = `Бронирование #${booking.id} в кафе Cherry Bomb.\nСтолик: ${booking.tableName}\nГость: ${booking.guestName}\nВремя: ${booking.startTime} - ${booking.endTime}\nАдрес: г. Йошкар-Ола, ул. Малиновая, 44\nТелефон: +7 (800) 555-1950`;
        const location = 'г. Йошкар-Ола, ул. Малиновая, 44';

        // 1. Google Календарь (открывает событие с готовыми полями)
        const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${dtStart}/${dtEnd}&details=${encodeURIComponent(description)}&location=${encodeURIComponent(location)}`;
        if (btnOptGoogle) {
            btnOptGoogle.href = gcalUrl;
        }

        // 2. Файл .ics через HTTP сервер с системным MIME-типом text/calendar (для телефона, Apple, Outlook)
        if (btnOptIcs) {
            btnOptIcs.href = `api/download_calendar.php?id=${booking.id}`;
            btnOptIcs.onclick = () => {
                setTimeout(() => {
                    if (calendarModal) calendarModal.classList.remove('open');
                }, 400);
            };
        }

        if (calendarModal) {
            calendarModal.classList.add('open');
        }
    }

    // 3. Маска ввода номера телефона: +7 (XXX) XXX-XX-XX
    function initPhoneMask(input) {
        if (!input) return;

        function getDigits(str) {
            return String(str || '').replace(/\D/g, '');
        }

        function formatPhone(val) {
            let digits = getDigits(val);
            if (!digits) return '';

            if (digits.startsWith('7') || digits.startsWith('8')) {
                digits = digits.slice(1);
            }
            digits = digits.slice(0, 10);

            let res = '+7 (';
            if (digits.length > 0) res += digits.slice(0, 3);
            if (digits.length >= 3) res += ') ' + digits.slice(3, 6);
            if (digits.length >= 6) res += '-' + digits.slice(6, 8);
            if (digits.length >= 8) res += '-' + digits.slice(8, 10);

            return res;
        }

        input.addEventListener('input', () => {
            const raw = input.value;
            const digits = getDigits(raw);
            if (!digits) {
                input.value = '';
                return;
            }
            input.value = formatPhone(raw);
        });

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace') {
                const val = input.value;
                if (val.length <= 4) {
                    input.value = '';
                    e.preventDefault();
                    return;
                }
                const lastChar = val[val.length - 1];
                if (lastChar === ')' || lastChar === '-' || lastChar === ' ') {
                    const digits = getDigits(val).slice(0, -1);
                    input.value = digits.length ? formatPhone(digits) : '';
                    e.preventDefault();
                }
            }
        });

        input.addEventListener('focus', () => {
            if (!input.value) {
                input.value = '+7 (';
            }
        });

        input.addEventListener('blur', () => {
            if (input.value === '+7 (' || input.value === '+7' || input.value === '+') {
                input.value = '';
            }
        });
    }

    initPhoneMask(inputPhone);
});
