/**
 * Клиент Laravel API — те же глобальные функции, что tl-supabase.js (для admin, team, auth-login).
 * Подключать после backend-config.js; активируется из tl-backend.js при mode: 'laravel'.
 */
(function (global) {
  'use strict';

  var apiBase = '';

  function jsonFetch(path, options) {
    var url = apiBase + path;
    var opts = options || {};
    opts.headers = Object.assign(
      { Accept: 'application/json', 'Content-Type': 'application/json' },
      opts.headers || {}
    );
    return fetch(url, opts).then(function (res) {
      return res.json().catch(function () {
        return { ok: false, message: 'Некорректный ответ сервера (' + res.status + ')' };
      });
    });
  }

  global.TL_installLaravelApi = function (baseUrl) {
    apiBase = (baseUrl || '').replace(/\/+$/, '') + '/api';

    global.TL_isSupabaseConfigured = function () {
      return !!apiBase;
    };

    global.TL_supabaseFetchSiteState = function () {
      return jsonFetch('/site-state', { method: 'GET' }).then(function (data) {
        if (!data || data.profiles === undefined) return null;
        return {
          profiles: Array.isArray(data.profiles) ? data.profiles : [],
          carousel_urls: Array.isArray(data.carousel_urls) ? data.carousel_urls : []
        };
      }).catch(function () {
        return null;
      });
    };

    global.TL_supabasePushLocalStorageToRemote = function (profilesKey, carouselKey) {
      var profiles = [];
      var carousel = [];
      try {
        var pr = global.localStorage.getItem(profilesKey || 'tl_profiles');
        profiles = pr ? JSON.parse(pr) : [];
        if (!Array.isArray(profiles)) profiles = [];
        var cr = global.localStorage.getItem(carouselKey || 'tl_carousel_photos');
        carousel = cr ? JSON.parse(cr) : [];
        if (!Array.isArray(carousel)) carousel = [];
      } catch (e) {
        return Promise.resolve();
      }
      return jsonFetch('/site-state', {
        method: 'PUT',
        body: JSON.stringify({ profiles: profiles, carousel_urls: carousel })
      }).then(function () {
        try {
          console.info('[TL Laravel] сохранено: профилей ' + profiles.length + ', снимков карусели ' + carousel.length);
        } catch (e2) { /* ignore */ }
      });
    };

    global.TL_supabaseFetchAdminUsers = function () {
      return jsonFetch('/admin/users', { method: 'GET' }).then(function (data) {
        return Array.isArray(data) ? data : [];
      }).catch(function () {
        return [];
      });
    };

    global.TL_supabaseVerifyAdminLogin = function (login, password) {
      var L = login == null ? '' : String(login).trim();
      var P = password == null ? '' : String(password);
      if (!L || !P) return Promise.resolve({ ok: false, id: null });
      return jsonFetch('/admin/login', {
        method: 'POST',
        body: JSON.stringify({ login: L, password: P })
      }).then(function (data) {
        if (data && data.ok) {
          var idNum = typeof data.id === 'number' ? data.id : parseInt(data.id, 10);
          return { ok: true, id: isNaN(idNum) ? null : idNum };
        }
        return { ok: false, id: null };
      }).catch(function () {
        return { ok: false, id: null };
      });
    };

    global.TL_supabaseInsertConsult = function (payload) {
      return jsonFetch('/consult', {
        method: 'POST',
        body: JSON.stringify(payload || {})
      }).then(function (data) {
        if (data && data.ok) return { ok: true };
        return { ok: false, message: (data && data.message) || 'Ошибка записи' };
      }).catch(function (e) {
        return { ok: false, message: e && e.message ? e.message : String(e) };
      });
    };

    global.TL_supabaseSaveAdminUser = function (payload, actingUserId) {
      var actor =
        actingUserId != null && actingUserId !== '' ? parseInt(actingUserId, 10) : NaN;
      if (isNaN(actor)) {
        return Promise.resolve({
          ok: false,
          error: { message: 'Не удалось определить учётную запись. Войдите в систему заново.' }
        });
      }
      var L = payload.login == null ? '' : String(payload.login).trim();
      var P = payload.password == null ? '' : String(payload.password);
      if (!L) return Promise.resolve({ ok: false, error: { message: 'Пустой логин' } });
      var id = payload.id != null && payload.id !== '' ? parseInt(payload.id, 10) : null;
      var body = { login: L, password: P, acting_user_id: actor };

      if (id != null && !isNaN(id)) {
        return jsonFetch('/admin/users/' + id, {
          method: 'PUT',
          body: JSON.stringify(body)
        }).then(function (data) {
          if (data && data.ok) return { ok: true };
          return { ok: false, error: data && data.error ? data.error : { message: 'Ошибка сохранения' } };
        });
      }

      return jsonFetch('/admin/users', {
        method: 'POST',
        body: JSON.stringify(body)
      }).then(function (data) {
        if (data && data.ok) return { ok: true };
        return { ok: false, error: data && data.error ? data.error : { message: 'Ошибка сохранения' } };
      });
    };

    global.TL_supabaseDeleteAdminUser = function (userId) {
      var id = parseInt(userId, 10);
      if (isNaN(id)) return Promise.resolve({ ok: false, error: { message: 'Некорректный id' } });
      return jsonFetch('/admin/users/' + id, { method: 'DELETE' }).then(function (data) {
        if (data && data.ok) return { ok: true };
        return { ok: false, error: data && data.error ? data.error : { message: 'Ошибка удаления' } };
      });
    };

    global.TL_runSupabaseDiagnostics = function () {
      return jsonFetch('/diagnostics', { method: 'GET' }).then(function (data) {
        return (data && data.report) ? data.report : 'Нет данных диагностики.';
      }).catch(function (e) {
        return '[✗] Laravel API недоступен: ' + (e && e.message ? e.message : String(e));
      });
    };
  };
})(typeof window !== 'undefined' ? window : this);
