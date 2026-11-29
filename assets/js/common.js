// common.js — Общие функции клиентской части приложения Cherry Bomb

/**
 * Автоматически подставляет текстовые строки из объекта-константы
 * в элементы разметки с соответствующими data-атрибутами.
 * @param {Object} content Словарь строк интерфейса
 */
function applyTextContent(content) {
    if (!content) return;
    if (content.docTitle) document.title = content.docTitle;

    document.querySelectorAll('[data-t]').forEach(el => {
        const k = el.getAttribute('data-t');
        if (content[k] !== undefined) el.textContent = content[k];
    });

    document.querySelectorAll('[data-t-placeholder]').forEach(el => {
        const k = el.getAttribute('data-t-placeholder');
        if (content[k] !== undefined) el.setAttribute('placeholder', content[k]);
    });

    document.querySelectorAll('[data-t-title]').forEach(el => {
        const k = el.getAttribute('data-t-title');
        if (content[k] !== undefined) el.setAttribute('title', content[k]);
    });

    document.querySelectorAll('[data-t-html]').forEach(el => {
        const k = el.getAttribute('data-t-html');
        if (content[k] !== undefined) el.innerHTML = content[k];
    });
}
