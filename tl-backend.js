/**
 * Выбор бэкенда: Laravel API или Supabase (см. backend-config.js).
 * Подключать после tl-laravel-api.js и tl-supabase.js.
 */
(function (global) {
  'use strict';

  var cfg = global.TL_BACKEND || { mode: 'supabase' };
  var mode = (cfg.mode || 'supabase').toLowerCase();

  if (mode === 'laravel' && cfg.laravelApiUrl && typeof global.TL_installLaravelApi === 'function') {
    global.TL_installLaravelApi(cfg.laravelApiUrl);
    try {
      console.info('[TL] Бэкенд: Laravel API', cfg.laravelApiUrl);
    } catch (e) { /* ignore */ }
    return;
  }

  try {
    if (typeof global.TL_isSupabaseConfigured === 'function' && global.TL_isSupabaseConfigured()) {
      console.info('[TL] Бэкенд: Supabase');
    }
  } catch (e2) { /* ignore */ }
})(typeof window !== 'undefined' ? window : this);
