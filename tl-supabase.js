/**
 * tl-supabase.js — клиент Supabase: tl_site_state, tl_admin_users, tl_consult_requests.
 * Требует перед этим скриптом: @supabase/supabase-js (CDN) и supabase-config.js.
 */
(function (global) {
  'use strict';

  /** createClient ждёт корень https://xxx.supabase.co, не Data API /rest/v1/ */
  function normalizeProjectUrl(url) {
    if (!url || typeof url !== 'string') return '';
    var u = url.trim().replace(/\/+$/, '');
    u = u.replace(/\/rest\/v1\/?$/i, '');
    return u;
  }

  function getClient() {
    var cfg = global.TL_SUPABASE;
    if (!cfg || !cfg.url || !cfg.anonKey) return null;
    var baseUrl = normalizeProjectUrl(cfg.url);
    if (!baseUrl) return null;
    var lib = global.supabase;
    if (!lib || typeof lib.createClient !== 'function') return null;
    try {
      return lib.createClient(baseUrl, cfg.anonKey, {
        auth: { persistSession: false, autoRefreshToken: false }
      });
    } catch (e) {
      return null;
    }
  }

  global.TL_getSupabaseClient = getClient;

  global.TL_isSupabaseConfigured = function () {
    var cfg = global.TL_SUPABASE;
    return !!(cfg && normalizeProjectUrl(cfg.url) && cfg.anonKey);
  };

  /**
   * @returns {Promise<{profiles: Array, carousel_urls: Array} | null>}
   */
  global.TL_supabaseFetchSiteState = function () {
    var c = getClient();
    if (!c) return Promise.resolve(null);
    return c
      .from('tl_site_state')
      .select('profiles, carousel_urls')
      .eq('id', 1)
      .maybeSingle()
      .then(function (res) {
        if (res.error) {
          console.warn('[TL Supabase]', res.error.message);
          return null;
        }
        if (!res.data) return null;
        var profiles = res.data.profiles;
        var carousel = res.data.carousel_urls;
        return {
          profiles: Array.isArray(profiles) ? profiles : [],
          carousel_urls: Array.isArray(carousel) ? carousel : []
        };
      });
  };

  /**
   * Сохраняет текущие localStorage tl_profiles и tl_carousel_photos в Supabase.
   * @returns {Promise<void>}
   */
  global.TL_supabasePushLocalStorageToRemote = function (profilesKey, carouselKey) {
    var c = getClient();
    if (!c) return Promise.resolve();
    var profiles;
    var carousel;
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
    return c
      .from('tl_site_state')
      .upsert(
        {
          id: 1,
          profiles: profiles,
          carousel_urls: carousel,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'id' }
      )
      .then(function (res) {
        if (res.error) {
          console.warn('[TL Supabase] upsert tl_site_state:', res.error.message, res.error);
        } else {
          try {
            console.info('[TL Supabase] сохранено: профилей ' + profiles.length + ', снимков карусели ' + carousel.length);
          } catch (e2) { /* ignore */ }
        }
      });
  };

  /**
   * Все записи администраторов (таблица tl_admin_users).
   * @returns {Promise<Array<{ id: number, login: string, password: string }>>}
   */
  global.TL_supabaseFetchAdminUsers = function () {
    var c = getClient();
    if (!c) return Promise.resolve([]);
    return c
      .from('tl_admin_users')
      .select('id, login, password')
      .order('id', { ascending: true })
      .then(function (res) {
        if (res.error) {
          console.warn('[TL Supabase] tl_admin_users:', res.error.message);
          return [];
        }
        return Array.isArray(res.data) ? res.data : [];
      })
      .catch(function () {
        return [];
      });
  };

  /**
   * Проверка логина/пароля для модального входа в админку.
   * @returns {Promise<{ ok: boolean, id: number|null }>}
   */
  global.TL_supabaseVerifyAdminLogin = function (login, password) {
    var c = getClient();
    if (!c) return Promise.resolve({ ok: false, id: null });
    var L = login == null ? '' : String(login).trim();
    var P = password == null ? '' : String(password);
    if (!L || !P) return Promise.resolve({ ok: false, id: null });
    return c
      .from('tl_admin_users')
      .select('id')
      .eq('login', L)
      .eq('password', P)
      .maybeSingle()
      .then(function (res) {
        if (res.error || !res.data) return { ok: false, id: null };
        var rid = res.data.id;
        var idNum = typeof rid === 'number' ? rid : parseInt(rid, 10);
        return { ok: true, id: isNaN(idNum) ? null : idNum };
      })
      .catch(function () {
        return { ok: false, id: null };
      });
  };

  /**
   * Заявка на консультацию → таблица tl_consult_requests (только INSERT для anon в RLS).
   * @param {{ source?: string, name: string, phone: string, message?: string, specialist_id?: string, specialist_fio?: string, specialist_email?: string, service_title?: string }} payload
   * @returns {Promise<{ ok: boolean, skipped?: boolean, message?: string }>}
   */
  global.TL_supabaseInsertConsult = function (payload) {
    var c = getClient();
    if (!c) return Promise.resolve({ ok: false, skipped: true, message: 'Supabase не настроен' });
    var src = payload && payload.source === 'services' ? 'services' : 'index';
    var name = payload && payload.name != null ? String(payload.name).trim() : '';
    var phone = payload && payload.phone != null ? String(payload.phone).trim() : '';
    var message = payload && payload.message != null ? String(payload.message).trim() : '';
    if (!name || !phone) {
      return Promise.resolve({ ok: false, message: 'Имя и телефон обязательны' });
    }
    var row = {
      source: src,
      name: name,
      phone: phone,
      message: message,
      specialist_id: payload && payload.specialist_id != null ? String(payload.specialist_id).trim() : '',
      specialist_fio: payload && payload.specialist_fio != null ? String(payload.specialist_fio).trim() : '',
      specialist_email: payload && payload.specialist_email != null ? String(payload.specialist_email).trim() : '',
      service_title: payload && payload.service_title != null ? String(payload.service_title).trim() : ''
    };
    return c
      .from('tl_consult_requests')
      .insert([row])
      .then(function (res) {
        if (res.error) {
          console.warn('[TL Supabase] tl_consult_requests insert:', res.error.message, res.error);
          return { ok: false, message: res.error.message || 'Ошибка записи' };
        }
        return { ok: true };
      })
      .catch(function (e) {
        console.warn('[TL Supabase] tl_consult_requests insert:', e);
        return { ok: false, message: e && e.message ? e.message : String(e) };
      });
  };

  /**
   * Добавить или обновить администратора (id задан — update, иначе insert).
   * Пароль в БД меняет только actingUserId === 1; иначе при update правится только login.
   * @param {{ id?: number|null, login: string, password: string }} payload
   * @param {number|null|undefined} actingUserId id вошедшего администратора (из sessionStorage)
   * @returns {Promise<{ ok: boolean, error?: object }>}
   */
  global.TL_supabaseSaveAdminUser = function (payload, actingUserId) {
    var c = getClient();
    if (!c) return Promise.resolve({ ok: false, error: { message: 'Supabase не настроен' } });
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
    if (id != null && !isNaN(id)) {
      if (id === 1 && actor !== 1) {
        return Promise.resolve({
          ok: false,
          error: { message: 'Главного администратора может менять только он сам (вход под id = 1).' }
        });
      }
      if (actor === 1) {
        if (!P) return Promise.resolve({ ok: false, error: { message: 'Пустой пароль' } });
        return c
          .from('tl_admin_users')
          .update({ login: L, password: P })
          .eq('id', id)
          .then(function (res) {
            if (res.error) {
              console.warn('[TL Supabase] update admin:', res.error.message, res.error);
              return { ok: false, error: res.error };
            }
            return { ok: true };
          });
      }
      return c
        .from('tl_admin_users')
        .update({ login: L })
        .eq('id', id)
        .then(function (res) {
          if (res.error) {
            console.warn('[TL Supabase] update admin login:', res.error.message, res.error);
            return { ok: false, error: res.error };
          }
          return { ok: true };
        });
    }
    if (actor !== 1) {
      return Promise.resolve({
        ok: false,
        error: { message: 'Создавать учётные записи может только главный администратор (id = 1).' }
      });
    }
    if (!P) return Promise.resolve({ ok: false, error: { message: 'Пустой пароль' } });
    return c
      .from('tl_admin_users')
      .insert({ login: L, password: P })
      .then(function (res) {
        if (res.error) {
          console.warn('[TL Supabase] insert admin:', res.error.message, res.error);
          return { ok: false, error: res.error };
        }
        return { ok: true };
      });
  };

  /**
   * Удалить администратора. Нельзя удалить запись с id = 1 (главный) и последнего в системе.
   * @returns {Promise<{ ok: boolean, error?: object }>}
   */
  global.TL_supabaseDeleteAdminUser = function (userId) {
    var c = getClient();
    if (!c) return Promise.resolve({ ok: false, error: { message: 'Supabase не настроен' } });
    var id = parseInt(userId, 10);
    if (isNaN(id)) return Promise.resolve({ ok: false, error: { message: 'Некорректный id' } });
    if (id === 1) {
      return Promise.resolve({
        ok: false,
        error: { message: 'Главного администратора (id = 1) удалить нельзя.' }
      });
    }
    return global.TL_supabaseFetchAdminUsers().then(function (rows) {
      if (!rows || rows.length <= 1) {
        return { ok: false, error: { message: 'Нельзя удалить последнего администратора.' } };
      }
      return c
        .from('tl_admin_users')
        .delete()
        .eq('id', id)
        .then(function (res) {
          if (res.error) {
            console.warn('[TL Supabase] delete admin:', res.error.message, res.error);
            return { ok: false, error: res.error };
          }
          return { ok: true };
        });
    });
  };

  /** Диагностика конфигурации и таблиц (страница diagnostic.html). Секреты не выводятся полностью. */
  function diagMaskUrl(url) {
    if (!url || typeof url !== 'string') return '(пусто)';
    try {
      var u = new URL(url.replace(/\/+$/, ''));
      return u.protocol + '//' + u.hostname + (u.port ? ':' + u.port : '');
    } catch (e) {
      return '(некорректный URL)';
    }
  }

  function diagMaskKey(key) {
    if (!key || typeof key !== 'string') return '(пусто)';
    var t = key.trim();
    if (t.length <= 12) return '*** (скрыто)';
    return t.slice(0, 8) + '…' + t.slice(-4) + ' (' + t.length + ' симв.)';
  }

  function diagLine(status, title, detail) {
    var icon = status === 'ok' ? '✓' : status === 'warn' ? '!' : '✗';
    return '[' + icon + '] ' + title + (detail ? '\n    ' + detail : '') + '\n';
  }

  function diagAppend(buf, status, title, detail) {
    return buf + diagLine(status, title, detail);
  }

  global.TL_runSupabaseDiagnostics = function () {
    var out = '';
    out += 'Диагностика T&L — ' + new Date().toLocaleString('ru-RU') + '\n';
    out += 'Страница: ' + (typeof location !== 'undefined' ? location.href.split('?')[0] : '') + '\n\n';

    var cfg = global.TL_SUPABASE;
    var hasUrl = !!(cfg && cfg.url && String(cfg.url).trim());
    var hasKey = !!(cfg && cfg.anonKey && String(cfg.anonKey).trim());

    out += '— Конфиг (supabase-config.js) —\n';
    out = diagAppend(out, hasUrl ? 'ok' : 'err', 'Project URL задан', hasUrl ? 'хост: ' + diagMaskUrl(cfg.url) : 'заполните url');
    out = diagAppend(out, hasKey ? 'ok' : 'err', 'Ключ (anon / publishable) задан', hasKey ? diagMaskKey(cfg.anonKey) : 'заполните anonKey');

    if (String(cfg && cfg.url).indexOf('/rest/v1') !== -1) {
      out = diagAppend(out, 'warn', 'URL', 'В url не должно быть /rest/v1/ — только корень проекта …supabase.co');
    }

    var libOk = global.supabase && typeof global.supabase.createClient === 'function';
    out += '\n— Загрузка библиотеки —\n';
    out = diagAppend(
      out,
      libOk ? 'ok' : 'err',
      '@supabase/supabase-js',
      libOk ? 'createClient доступен' : 'подключите скрипт CDN перед tl-supabase.js'
    );

    if (!hasUrl || !hasKey || !libOk) {
      out += '\nДальнейшие проверки к API не выполнялись.\n';
      return Promise.resolve(out);
    }

    var client = getClient();
    if (!client) {
      out += '\n';
      out = diagAppend(out, 'err', 'Клиент', 'getClient() вернул null');
      return Promise.resolve(out);
    }

    out += '\n— Запросы к базе —\n';

    return client
      .from('tl_site_state')
      .select('id')
      .eq('id', 1)
      .maybeSingle()
      .then(function (res) {
        if (res.error) {
          out = diagAppend(out, 'err', 'tl_site_state', res.error.message || String(res.error));
        } else if (!res.data) {
          out = diagAppend(out, 'warn', 'tl_site_state', 'строка id=1 не найдена — выполните schema.sql');
        } else {
          out = diagAppend(out, 'ok', 'tl_site_state', 'строка id=1 доступна');
        }
        return client.from('tl_site_state').select('profiles, carousel_urls').eq('id', 1).maybeSingle();
      })
      .then(function (res2) {
        if (res2 && res2.error) {
          out = diagAppend(out, 'err', 'tl_site_state (данные)', res2.error.message);
        } else if (res2 && res2.data) {
          var pl = Array.isArray(res2.data.profiles) ? res2.data.profiles.length : '?';
          var cr = Array.isArray(res2.data.carousel_urls) ? res2.data.carousel_urls.length : '?';
          out = diagAppend(out, 'ok', 'profiles / carousel_urls', 'профилей: ' + pl + ', снимков карусели: ' + cr);
        }
        return client.from('tl_admin_users').select('id', { count: 'exact', head: true });
      })
      .then(function (res3) {
        if (res3.error) {
          var msg = res3.error.message || String(res3.error);
          if (/relation|does not exist|42P01/i.test(msg)) {
            out = diagAppend(
              out,
              'err',
              'tl_admin_users',
              'таблица не найдена — выполните supabase/migration_003_admin_users_table.sql или полный schema.sql'
            );
          } else {
            out = diagAppend(out, 'err', 'tl_admin_users', msg);
          }
        } else {
          var cnt = typeof res3.count === 'number' ? res3.count : 0;
          out = diagAppend(out, 'ok', 'tl_admin_users', 'таблица доступна, записей: ' + cnt);
        }
        return client.from('tl_consult_requests').select('id', { count: 'exact', head: true });
      })
      .then(function (res4) {
        if (res4.error) {
          var msg4 = res4.error.message || String(res4.error);
          if (/relation|does not exist|42P01/i.test(msg4)) {
            out = diagAppend(
              out,
              'err',
              'tl_consult_requests',
              'таблица не найдена — выполните supabase/migration_006_tl_consult_requests.sql'
            );
          } else if (/permission|policy|42501|RLS/i.test(msg4)) {
            out = diagAppend(
              out,
              'ok',
              'tl_consult_requests',
              'таблица есть; чтение для anon отключено (RLS) — заявки смотрите в Table Editor после отправки формы'
            );
          } else {
            out = diagAppend(out, 'warn', 'tl_consult_requests', msg4);
          }
        } else {
          out = diagAppend(out, 'ok', 'tl_consult_requests', 'таблица доступна');
        }
        out += '\nГотово.\n';
        return out;
      })
      .catch(function (e) {
        out += '\n';
        out = diagAppend(out, 'err', 'Сеть / исключение', e && e.message ? e.message : String(e));
        return out;
      });
  };
})(typeof window !== 'undefined' ? window : this);
