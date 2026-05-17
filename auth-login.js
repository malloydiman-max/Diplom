/**
 * Вход в админку: sessionStorage tl_admin_session, tl_admin_user_id, tl_admin_login (для синхронизации id после перенумерации в БД).
 * Подключать после supabase-config.js и tl-supabase.js на страницах с «Вход в систему T&L».
 *
 * Учётные данные: при настроенном Supabase проверка по таблице **tl_admin_users** (несколько админов);
 * без Supabase — демо **admin** / **tl2026**.
 */
(function () {
  'use strict';

  var SESSION_KEY = 'tl_admin_session';
  var SESSION_USER_ID_KEY = 'tl_admin_user_id';
  var SESSION_LOGIN_KEY = 'tl_admin_login';
  var SESSION_VALUE = '1';
  var FALLBACK_LOGIN = 'admin';
  var FALLBACK_PASSWORD = 'tl2026';

  function closeNavDrawer() {
    if (typeof window.tlCloseNavDrawer === 'function') {
      window.tlCloseNavDrawer();
      return;
    }
    try {
      document.body.classList.remove('tl-nav-drawer-open');
      document.body.style.overflow = '';
    } catch (e0) { /* ignore */ }
    var navDrawer = document.getElementById('nav-drawer');
    var navToggle = document.getElementById('nav-toggle');
    if (navDrawer) {
      navDrawer.classList.remove('is-open');
      navDrawer.setAttribute('aria-hidden', 'true');
    }
    if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
  }

  function ensureModal() {
    if (document.getElementById('admin-auth-modal')) return;

    var modal = document.createElement('div');
    modal.id = 'admin-auth-modal';
    modal.className = 'consult-modal admin-auth-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'admin-auth-title');
    modal.setAttribute('aria-hidden', 'true');

    modal.innerHTML =
      '<div class="consult-modal-backdrop" id="admin-auth-backdrop"></div>' +
      '<div class="consult-modal-card">' +
      '<button type="button" class="consult-modal-close" id="admin-auth-close" aria-label="Закрыть">&times;</button>' +
      '<h2 id="admin-auth-title" class="consult-modal-title">Вход в систему T&amp;L</h2>' +
      '<p class="consult-modal-context">Введите логин и пароль администратора.</p>' +
      '<form id="admin-auth-form" class="consult-form admin-auth-form" novalidate>' +
      '<div class="admin-auth-field">' +
      '<label for="admin-auth-login">Логин</label>' +
      '<input type="text" id="admin-auth-login" name="login" autocomplete="username" required placeholder="Логин">' +
      '</div>' +
      '<div class="admin-auth-field">' +
      '<label for="admin-auth-password">Пароль</label>' +
      '<input type="password" id="admin-auth-password" name="password" autocomplete="current-password" required placeholder="Пароль">' +
      '</div>' +
      '<p id="admin-auth-error" class="admin-auth-error" role="alert" hidden></p>' +
      '<button type="submit" class="consult-submit">Войти</button>' +
      '</form>' +
      '</div>';

    document.body.appendChild(modal);

    var backdrop = document.getElementById('admin-auth-backdrop');
    var btnClose = document.getElementById('admin-auth-close');
    var form = document.getElementById('admin-auth-form');
    var errEl = document.getElementById('admin-auth-error');
    var loginInput = document.getElementById('admin-auth-login');
    var passInput = document.getElementById('admin-auth-password');

    function setError(msg) {
      if (!errEl) return;
      if (msg) {
        errEl.textContent = msg;
        errEl.removeAttribute('hidden');
      } else {
        errEl.textContent = '';
        errEl.setAttribute('hidden', 'hidden');
      }
    }

    function openModal() {
      modal.setAttribute('aria-hidden', 'false');
      modal.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      setError('');
      if (form) form.reset();
      if (loginInput) setTimeout(function () { loginInput.focus(); }, 100);
    }

    function closeModal() {
      modal.setAttribute('aria-hidden', 'true');
      modal.classList.remove('is-open');
      document.body.style.overflow = '';
      setError('');
    }

    if (backdrop) backdrop.addEventListener('click', closeModal);
    if (btnClose) btnClose.addEventListener('click', closeModal);

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var login = loginInput ? loginInput.value.trim() : '';
        var pass = passInput ? passInput.value : '';
        if (!login || !pass) {
          setError('Введите логин и пароль.');
          return;
        }

        function commitSessionAndGo(userId, loginForSession) {
          try {
            sessionStorage.setItem(SESSION_KEY, SESSION_VALUE);
            if (userId != null && userId !== '') {
              sessionStorage.setItem(SESSION_USER_ID_KEY, String(userId));
            } else {
              sessionStorage.removeItem(SESSION_USER_ID_KEY);
            }
            var Ls = loginForSession == null ? '' : String(loginForSession).trim();
            if (Ls) {
              sessionStorage.setItem(SESSION_LOGIN_KEY, Ls);
            } else {
              sessionStorage.removeItem(SESSION_LOGIN_KEY);
            }
          } catch (err) {
            setError('Не удалось сохранить сессию (проверьте настройки браузера).');
            return;
          }
          closeModal();
          window.location.href = 'admin.html';
        }

        function checkAgainst(expectedLogin, expectedPass) {
          if (login === expectedLogin && pass === expectedPass) {
            commitSessionAndGo(1, login);
            return true;
          }
          return false;
        }

        if (typeof TL_isSupabaseConfigured === 'function' && TL_isSupabaseConfigured() && typeof TL_supabaseVerifyAdminLogin === 'function') {
          TL_supabaseVerifyAdminLogin(login, pass).then(function (res) {
            if (res && res.ok) commitSessionAndGo(res.id, login);
            else setError('Неверный логин или пароль.');
          }).catch(function () {
            setError('Не удалось связаться с базой. Проверьте Supabase и миграцию tl_admin_users.');
          });
          return;
        }

        if (!checkAgainst(FALLBACK_LOGIN, FALLBACK_PASSWORD)) {
          setError('Неверный логин или пароль.');
        }
      });
    }

    document.addEventListener(
      'keydown',
      function (e) {
        if (e.key !== 'Escape') return;
        if (!modal.classList.contains('is-open')) return;
        closeModal();
        e.preventDefault();
      },
      true
    );

    window.__tlOpenAdminAuthModal = openModal;
  }

  function bindNavLinks() {
    document.querySelectorAll('.nav-drawer-cta a[href="admin.html"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        closeNavDrawer();
        ensureModal();
        if (window.__tlOpenAdminAuthModal) window.__tlOpenAdminAuthModal();
      });
    });
  }

  function maybeOpenFromQuery() {
    try {
      var q = new URLSearchParams(window.location.search);
      if (q.get('login') === '1') {
        ensureModal();
        if (window.__tlOpenAdminAuthModal) window.__tlOpenAdminAuthModal();
        if (window.history && window.history.replaceState) {
          window.history.replaceState({}, document.title, window.location.pathname || 'index.html');
        }
      }
    } catch (e) { /* ignore */ }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      bindNavLinks();
      maybeOpenFromQuery();
    });
  } else {
    bindNavLinks();
    maybeOpenFromQuery();
  }
})();
