/**
 * Скопируйте как backend-config.js и выберите режим хранения данных.
 *
 * mode: 'laravel'  — API в папке backend/ (PHP Laravel)
 * mode: 'supabase' — напрямую в Supabase (по умолчанию, если файл не подключён)
 */
window.TL_BACKEND = {
  mode: 'laravel',
  /** Без завершающего слэша; префикс /api добавляется в tl-laravel-api.js */
  laravelApiUrl: 'http://127.0.0.1:8000'
};
