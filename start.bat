@echo off
chcp 65001 > nul
cd /d "%~dp0"
title Кафе Cherry Bomb — Запуск проекта

echo ====================================================
echo   Кафе Cherry Bomb — Запуск курсового проекта
echo ====================================================
echo.

where node >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo [OK] Обнаружен Node.js. Запуск локального сервера...
    echo.
    echo Главная страница:      http://localhost:3000
    echo Панель администратора: http://localhost:3000/admin/
    echo.
    echo Для остановки сервера нажмите Ctrl+C.
    echo ----------------------------------------------------
    node server.js
    if %ERRORLEVEL% neq 0 (
        echo.
        echo [!] Сервер был остановлен или завершился с ошибкой.
    )
    goto finish
)

where php >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo [OK] Обнаружен PHP. Запуск встроенного веб-сервера...
    echo.
    echo Главная страница:      http://localhost:8000
    echo Панель администратора: http://localhost:8000/admin/
    echo.
    echo Для остановки сервера нажмите Ctrl+C.
    echo ----------------------------------------------------
    start "" http://localhost:8000
    php -S localhost:8000
    goto finish
)

echo [!] Внимание: На компьютере не найдены Node.js или PHP в системном PATH.
echo.
echo Для запуска проекта выполните одно из действий:
echo 1. Установите Node.js с официального сайта: https://nodejs.org/
echo 2. Либо откройте проект через OpenServer / XAMPP.
echo.

:finish
echo.
pause