# Laravel API для сайта T&L

В папке **`backend/`** — серверная часть на **PHP 8.2 + Laravel 11**. Она повторяет логику Supabase: профили, карусель, администраторы, заявки на консультацию.

## 1. Установка PHP и Composer (Windows)

1. [PHP 8.2+](https://windows.php.net/download/) — в PATH.
2. [Composer](https://getcomposer.org/download/).

Проверка в терминале:

```bash
php -v
composer -V
```

## 2. Первый запуск API

Дважды щёлкните **`start-laravel.cmd`** в корне сайта (рядом с `index.html`).

Или вручную:

```bash
cd backend
composer install
copy .env.example .env
php artisan key:generate
type nul > database\database.sqlite
php artisan migrate --seed
php artisan serve
```

API: [http://127.0.0.1:8000/api/health](http://127.0.0.1:8000/api/health)

## 3. Подключение фронтенда

1. Скопируйте **`backend-config.example.js`** → **`backend-config.js`** в корне сайта.
2. Убедитесь, что `mode: 'laravel'` и `laravelApiUrl: 'http://127.0.0.1:8000'`.
3. На страницах с Supabase подключены скрипты (порядок важен):

   - `backend-config.js`
   - `tl-laravel-api.js`
   - `tl-supabase.js` (можно оставить; при Laravel не используется)
   - `tl-backend.js`

4. Запустите фронт: **`serve-site.cmd`** или `npx serve .`
5. Откройте сайт по **http://localhost:3000** (не `file://`).

Демо-вход в админку после seed: **admin** / **tl2026**.

## 4. Режимы бэкенда

| `TL_BACKEND.mode` | Поведение |
|-------------------|-----------|
| `laravel` | Все запросы в Laravel API |
| `supabase` | Как раньше — `supabase-config.js` + Supabase |

Если **`backend-config.js`** нет — используется только Supabase или localStorage.

## 5. Эндпоинты API

| Метод | Путь | Назначение |
|-------|------|------------|
| GET | `/api/health` | Проверка сервера |
| GET | `/api/site-state` | Профили и карусель |
| PUT | `/api/site-state` | Сохранение JSON |
| POST | `/api/admin/login` | Вход в админку |
| GET | `/api/admin/users` | Список администраторов |
| POST | `/api/admin/users` | Новый администратор |
| PUT | `/api/admin/users/{id}` | Изменение |
| DELETE | `/api/admin/users/{id}` | Удаление |
| POST | `/api/consult` | Заявка на консультацию |
| GET | `/api/diagnostics` | Отчёт для `diagnostic.html` |

## 6. PostgreSQL / Supabase (опционально)

В **`backend/.env`** можно указать `DB_CONNECTION=pgsql` и параметры из Supabase (**Settings → Database**), чтобы Laravel работал с той же БД, что и раньше. Для диплома проще SQLite (`database/database.sqlite`).

## 7. Структура

```
backend/
  app/Http/Controllers/Api/   — контроллеры
  app/Models/                 — модели
  database/migrations/        — таблицы tl_*
  routes/api.php              — маршруты
  public/index.php            — точка входа
```

Фронт по-прежнему в корне: `index.html`, `admin.js`, `team.js`, …
