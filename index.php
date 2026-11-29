<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Кафе Cherry Bomb — Онлайн-бронирование столиков</title>
    <link rel="preload" as="image" href="assets/img/diner_floor_map.webp?v=1" type="image/webp">
    <link rel="stylesheet" href="assets/css/diner.css?v=29">
    <link rel="stylesheet" href="assets/css/diner_map.css?v=25">
    <link rel="stylesheet" href="assets/css/guest_check.css?v=30">
    <script>
    const PAGE_TEXT = {
        docTitle: 'Кафе Cherry Bomb — Онлайн-бронирование столиков',
        headerAddress: 'г. Йошкар-Ола, ул. Малиновая, 44',
        logoTitle: 'CHERRY BOMB',
        logoSub: 'КАФЕ',
        headerPhone: '+7 (800) 555-1950',
        btnAdmin: 'Панель хостес',
        filterDateLabel: 'Дата:',
        filterTimeLabel: 'Время:',
        btnTimePrevTitle: 'Раньше на 30 мин',
        btnTimeNextTitle: 'Позже на 30 мин',
        timeDefault: '19:00',
        filterDurationLabel: 'Визит:',
        btnDurationPrevTitle: 'Меньше',
        btnDurationNextTitle: 'Больше',
        durationDefault: '2 часа',
        filterGuestsLabel: 'Гости:',
        btnGuestsPrevTitle: 'Меньше',
        btnGuestsNextTitle: 'Больше',
        guestsDefault: '1–2',
        btnSearch: 'НАЙТИ СТОЛИК',
        mondayTitle: 'Понедельник — выходной день кафе!',
        mondayDesc: 'Зал закрыт на спецобслуживание. Пожалуйста, выберите дату со вторника по воскресенье (с 10:00 до 00:00).',
        checkHeaderTitle: 'GUEST CHECK',
        summaryTableNameDefault: 'Столик не выбран',
        summaryDetailsDefault: 'Кликните на свободный стол на плане',
        rubberStampTitle: 'ПОДТВЕРЖДЕНО',
        fieldNameLabel: 'Имя гостя',
        inputNamePlaceholder: 'Например, Анна',
        fieldPhoneLabel: 'Телефон',
        inputPhonePlaceholder: '+7 (___) ___-__-__',
        fieldCommentLabel: 'Пожелания',
        inputCommentPlaceholder: 'Особые пожелания к визиту...',
        btnSubmit: 'ПОДТВЕРДИТЬ БРОНИРОВАНИЕ',
        btnSavePdf: '📄 Чек (PDF)',
        btnAddCalendar: '📅 В календарь',
        footerHours: '🕒 Режим работы: Вт–Вс с 10:00 до 00:00 (последняя бронь в 22:00)',
        footerPhone: '☎ +7 (800) 555-1950',
        calModalTitle: 'Добавить в календарь',
        calModalDesc: 'Выберите удобный способ сохранения:',
        calOptGoogleTitle: 'Google Календарь',
        calOptIcsTitle: 'Файл .ics (для телефона / ПК)',
        btnCalClose: 'Закрыть'
    };
    </script>
    <script src="assets/js/common.js?v=1"></script>
</head>
<body>

<div class="diner-browser-window">
    <!-- Шапка дайнера -->
    <header class="diner-header">
        <div class="header-info-item header-address">
            <span class="icon">📍</span>
            <span data-t="headerAddress"></span>
        </div>
        <div class="diner-logo-wrap">
            <div class="diner-logo-title">
                <span>🍒</span> <span data-t="logoTitle"></span> <span>🍒</span>
            </div>
            <div class="diner-logo-sub" data-t="logoSub"></div>
        </div>
        <div class="header-info-item header-contacts">
            <span class="icon">☎</span>
            <span data-t="headerPhone"></span>
            <a href="admin/index.php" class="btn-header-admin" data-t="btnAdmin"></a>
        </div>
    </header>

    <!-- Черно-белая шашечная полоса -->
    <div class="checker-stripe"></div>

    <!-- Мятная строка фильтров -->
    <div class="mint-filter-bar">
        <input type="hidden" id="filterTime" value="19:00">
        <input type="hidden" id="filterDuration" value="2">
        <input type="hidden" id="filterGuests" value="1-2">

        <div class="filter-group">
            <label for="filterDate" data-t="filterDateLabel"></label>
            <input type="date" id="filterDate">
        </div>
        <div class="filter-group filter-time-group" id="filterTimeGroup" data-t-title="filterTimeGroupTitle">
            <label data-t="filterTimeLabel"></label>
            <div class="time-stepper-control">
                <button type="button" class="time-arrow" id="btnTimePrev" data-t-title="btnTimePrevTitle">◀</button>
                <span class="time-val" id="timeDisplay" data-t="timeDefault"></span>
                <button type="button" class="time-arrow" id="btnTimeNext" data-t-title="btnTimeNextTitle">▶</button>
            </div>
        </div>
        <div class="filter-group filter-stepper-group" id="filterDurationGroup" data-t-title="filterDurationGroupTitle">
            <label data-t="filterDurationLabel"></label>
            <div class="stepper-control">
                <button type="button" class="stepper-arrow" id="btnDurationPrev" data-t-title="btnDurationPrevTitle">◀</button>
                <span class="stepper-val" id="durationDisplay" data-t="durationDefault"></span>
                <button type="button" class="stepper-arrow" id="btnDurationNext" data-t-title="btnDurationNextTitle">▶</button>
            </div>
        </div>
        <div class="filter-group filter-stepper-group" id="filterGuestsGroup" data-t-title="filterGuestsGroupTitle">
            <label data-t="filterGuestsLabel"></label>
            <div class="stepper-control">
                <button type="button" class="stepper-arrow" id="btnGuestsPrev" data-t-title="btnGuestsPrevTitle">◀</button>
                <span class="stepper-val" id="guestsDisplay" data-t="guestsDefault"></span>
                <button type="button" class="stepper-arrow" id="btnGuestsNext" data-t-title="btnGuestsNextTitle">▶</button>
            </div>
        </div>
        <button class="btn-cherry" id="btnSearch" data-t="btnSearch"></button>
    </div>

    <!-- Основное рабочее пространство: Карта (слева) + Чек (справа) -->
    <main class="diner-main-layout">
        <!-- Предупреждение о выходном дне (Понедельник) -->
        <div id="mondayAlert" class="monday-closed-banner" style="display: none;">
            <span>🚫</span>
            <div>
                <strong data-t="mondayTitle"></strong>
                <div style="font-size: 13px; font-weight: 500; margin-top: 2px;" data-t="mondayDesc"></div>
            </div>
        </div>
        <!-- Интерактивная карта зала -->
        <div class="diner-map-wrapper">
            <div class="diner-floor-canvas" id="floorCanvas">
                <!-- Интерактивные кликабельные хотспоты столов с неоновой подсветкой генерируются diner_map.js -->
            </div>
        </div>

        <!-- Сайдбар: Квитанция GUEST CHECK -->
        <div class="guest-check-container">
            <div class="guest-check-receipt">
                <div class="check-header-title" data-t="checkHeaderTitle"></div>
                
                <!-- Сводка стола -->
                <div class="check-table-summary" id="checkTableSummary">
                    <div class="summary-table-name" id="summaryTableName" data-t="summaryTableNameDefault"></div>
                    <div class="summary-table-details" id="summaryDetails" data-t="summaryDetailsDefault"></div>
                </div>

                <!-- Резиновый штамп подтверждения с номером брони -->
                <div class="confirmed-rubber-stamp" id="rubberStamp">
                    <span data-t="rubberStampTitle"></span>
                    <span class="stamp-sub" id="stampBookingNo"></span>
                </div>

                <!-- Форма оформления бронирования -->
                <form id="bookingForm">
                    <input type="hidden" id="inputTableId">
                    <div class="check-field-group">
                        <label class="check-label" data-t="fieldNameLabel"></label>
                        <input type="text" class="check-input" id="inputName" data-t-placeholder="inputNamePlaceholder" required>
                    </div>
                    <div class="check-field-group">
                        <label class="check-label" data-t="fieldPhoneLabel"></label>
                        <input type="tel" class="check-input" id="inputPhone" data-t-placeholder="inputPhonePlaceholder" maxlength="18" required autocomplete="tel">
                    </div>
                    <div class="check-field-group">
                        <label class="check-label" data-t="fieldCommentLabel"></label>
                        <textarea class="check-input" id="inputComment" rows="2" data-t-placeholder="inputCommentPlaceholder"></textarea>
                    </div>
                    <button type="submit" class="btn-cherry btn-submit-booking" id="btnSubmitBooking" data-t="btnSubmit"></button>

                    <!-- Действия после подтверждения: Сохранить чек и Добавить в календарь -->
                    <div class="booking-success-actions" id="bookingSuccessActions" style="display: none;">
                        <button type="button" class="btn-check-action btn-action-pdf" id="btnSavePdf" data-t="btnSavePdf"></button>
                        <button type="button" class="btn-check-action btn-action-cal" id="btnAddCalendar" data-t="btnAddCalendar"></button>
                    </div>
                </form>
            </div>
        </div>
    </main>

    <!-- Аккуратный подвал с режимом работы на светлом фоне -->
    <footer class="diner-footer">
        <span data-t="footerHours"></span>
        <span class="footer-sep">•</span>
        <span data-t="footerPhone"></span>
    </footer>

    <!-- Модальное окно выбора календаря -->
    <div class="calendar-modal-overlay" id="calendarModal">
        <div class="calendar-modal-card">
            <div class="calendar-modal-title" data-t="calModalTitle"></div>
            <div class="calendar-modal-desc" data-t="calModalDesc"></div>
            <div class="calendar-options">
                <a href="#" class="btn-cal-opt" id="btnOptGoogle" target="_blank">
                    <span class="cal-opt-icon">
                        <svg width="28" height="28" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <rect x="6" y="6" width="36" height="36" rx="8" fill="#FFFFFF"/>
                            <path d="M38 12.5H12.5V40H33.5C35.99 40 38 37.99 38 35.5V12.5Z" fill="#4285F4"/>
                            <path d="M33.5 40H14.5C12.01 40 10 37.99 10 35.5V14.5L18 20L38 14.5V35.5C38 37.99 35.99 40 33.5 40Z" fill="#34A853"/>
                            <path d="M10 14.5C10 12.01 12.01 10 14.5 10H33.5C35.99 10 38 12.01 38 14.5L18 20L10 14.5Z" fill="#EA4335"/>
                            <path d="M10 14.5V35.5C10 37.99 12.01 40 14.5 40L20 32V18L10 14.5Z" fill="#FBBC05"/>
                            <rect x="15" y="16" width="18" height="18" rx="3" fill="#FFFFFF"/>
                            <text x="24" y="29.5" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif" font-weight="900" font-size="12" fill="#1A73E8" text-anchor="middle">31</text>
                        </svg>
                    </span>
                    <span class="cal-opt-text">
                        <strong data-t="calOptGoogleTitle"></strong>
                    </span>
                </a>
                <a href="#" class="btn-cal-opt" id="btnOptIcs">
                    <span class="cal-opt-icon">
                        <svg width="28" height="28" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <rect x="5" y="6" width="38" height="38" rx="9" fill="#F8F9FA" stroke="#D1D5DB" stroke-width="1.5"/>
                            <path d="M5 15C5 10.0294 9.02944 6 14 6H34C38.9706 6 43 10.0294 43 15V17H5V15Z" fill="#374151"/>
                            <rect x="13" y="3" width="4" height="6" rx="2" fill="#1F2937"/>
                            <rect x="31" y="3" width="4" height="6" rx="2" fill="#1F2937"/>
                            <path d="M24 23V34M24 34L19.5 29.5M24 34L28.5 29.5" stroke="#1F2937" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
                            <line x1="16" y1="36" x2="32" y2="36" stroke="#1F2937" stroke-width="2.5" stroke-linecap="round"/>
                        </svg>
                    </span>
                    <span class="cal-opt-text">
                        <strong data-t="calOptIcsTitle"></strong>
                    </span>
                </a>
            </div>
            <button type="button" class="btn-cal-close" id="btnCalClose" data-t="btnCalClose"></button>
        </div>
    </div>
</div>

<template id="receiptTemplate">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #FFF;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: #2D2520;
    padding: 15px;
    display: flex;
    justify-content: center;
  }
  .receipt-card {
    width: 100%;
    max-width: 480px;
    background: #FFFDF5;
    border-radius: 8px;
    border: 2px solid #BA181B;
    padding: 24px 20px 20px;
    position: relative;
  }
  .checker-bar {
    height: 10px;
    background-image:
      linear-gradient(45deg, #000 25%, transparent 25%),
      linear-gradient(-45deg, #000 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, #000 75%),
      linear-gradient(-45deg, transparent 75%, #000 75%);
    background-size: 10px 10px;
    background-position: 0 0, 0 5px, 5px -5px, -5px 0px;
    background-color: #fff;
    margin: 10px 0 14px;
    border-top: 1px solid #000;
    border-bottom: 1px solid #000;
  }
  .receipt-header { text-align: center; }
  .diner-title { font-size: 22px; font-weight: 900; color: #9E1A36; letter-spacing: 2px; }
  .diner-sub { font-size: 11px; letter-spacing: 4px; color: #6E6258; margin-top: 2px; font-weight: 700; text-transform: uppercase; }
  .diner-address { font-size: 11.5px; color: #55483F; margin-top: 5px; }
  .doc-title-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    border-bottom: 2px dashed #9E1A36;
    padding: 8px 0 6px;
    margin-top: 6px;
  }
  .doc-title { font-size: 16px; font-weight: 900; color: #2D2520; letter-spacing: 1.5px; }
  .doc-number { font-size: 16px; font-weight: 900; color: #BA181B; font-family: monospace; }
  .info-table { width: 100%; border-collapse: collapse; margin: 12px 0 14px; font-size: 13px; }
  .info-table td { padding: 7px 4px; border-bottom: 1px dashed #E5DEC9; }
  .info-label { color: #6E6258; font-weight: 700; width: 42%; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; }
  .info-value { color: #1F1916; font-weight: 700; text-align: right; }
  .stamp-center-wrap { display: flex; justify-content: center; align-items: center; margin: 12px 0 10px; }
  .stamp-box {
    display: inline-block;
    transform: rotate(-4deg);
    border: 4px solid #1B7A3E;
    color: #1B7A3E;
    padding: 7px 22px;
    border-radius: 9px;
    background: rgba(255, 253, 245, 0.96);
    text-align: center;
    font-weight: 900;
    letter-spacing: 2px;
    font-size: 19px;
    line-height: 1.15;
  }
  .stamp-sub { display: block; font-size: 12px; margin-top: 2px; letter-spacing: 2px; }
  .notice-row { text-align: center; margin-top: 12px; padding-top: 10px; border-top: 1px dashed #D8CEBC; }
  .notice { font-size: 11px; color: #6E6258; text-align: center; line-height: 1.45; }
  .notice strong { color: #8A2633; font-weight: 700; }
  @page { margin: 10mm; }
</style>
<div class="receipt-card">
  <div class="receipt-header">
    <div class="diner-title">🍒 CHERRY BOMB 🍒</div>
    <div class="diner-sub">КАФЕ</div>
    <div class="diner-address">г. Йошкар-Ола, ул. Малиновая, 44 • ☎ +7 (800) 555-1950</div>
  </div>
  <div class="checker-bar"></div>
  <div class="doc-title-row">
    <div class="doc-title">ЧЕК</div>
    <div class="doc-number" data-field="id"></div>
  </div>
  <table class="info-table">
    <tr><td class="info-label">Имя гостя</td><td class="info-value" data-field="guestName"></td></tr>
    <tr><td class="info-label">Телефон</td><td class="info-value" data-field="phone"></td></tr>
    <tr><td class="info-label">Дата визита</td><td class="info-value" data-field="fullDate"></td></tr>
    <tr><td class="info-label">Время визита</td><td class="info-value" data-field="time"></td></tr>
    <tr><td class="info-label">Столик</td><td class="info-value" data-field="table"></td></tr>
    <tr><td class="info-label">Количество гостей</td><td class="info-value" data-field="guests"></td></tr>
    <tr><td class="info-label">Пожелания</td><td class="info-value" data-field="comment"></td></tr>
  </table>
  <div class="stamp-center-wrap">
    <div class="stamp-box">
      ПОДТВЕРЖДЕНО
      <span class="stamp-sub" data-field="stampNo"></span>
    </div>
  </div>
  <div class="notice-row">
    <div class="notice">
      Предъявите этот чек или назовите номер брони хостес на входе.<br>
      <strong>Бронь будет отменена при опоздании более чем на 15 минут.</strong>
    </div>
  </div>
</div>
</template>

<script>applyTextContent(PAGE_TEXT);</script>
<script src="assets/js/diner_map.js?v=24"></script>
<script src="assets/js/booking.js?v=36"></script>
</body>
</html>
