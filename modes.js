/**
 * «Режимы»: тема (tl_theme); масштаб текста корня документа: 100%, 115%, 130%, 150% (tl_text_scale).
 */
(function () {
  'use strict';

  var THEME_KEY = 'tl_theme';
  var SCALE_KEY = 'tl_text_scale';

  var VALID_SCALES = [115, 130, 150];

  function isValidScaleNum(n) {
    return VALID_SCALES.indexOf(n) !== -1;
  }

  function readStoredAndApply() {
    try {
      if (localStorage.getItem(THEME_KEY) === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
      var s = localStorage.getItem(SCALE_KEY);
      var n = parseInt(s, 10);
      document.documentElement.style.fontSize = isValidScaleNum(n) ? n + '%' : '100%';
    } catch (e) {
      document.documentElement.removeAttribute('data-theme');
      document.documentElement.style.fontSize = '100%';
    }
  }

  function setTheme(theme) {
    var isLight = theme === 'light';
    try {
      localStorage.setItem(THEME_KEY, isLight ? 'light' : 'dark');
    } catch (e) { /* ignore */ }
    if (isLight) document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
    syncActiveStates();
  }

  function setTextScale(pct) {
    var n = typeof pct === 'number' ? pct : parseInt(pct, 10);
    var v = isValidScaleNum(n) ? String(n) : '100';
    document.documentElement.style.fontSize = v + '%';
    try {
      localStorage.setItem(SCALE_KEY, v);
    } catch (e) { /* ignore */ }
    syncActiveStates();
  }

  function syncActiveStates() {
    var theme = 'dark';
    try {
      if (localStorage.getItem(THEME_KEY) === 'light') theme = 'light';
    } catch (e) { /* ignore */ }
    var scale = '100';
    try {
      var sv = localStorage.getItem(SCALE_KEY);
      var nv = parseInt(sv, 10);
      if (isValidScaleNum(nv)) scale = String(nv);
    } catch (e2) { /* ignore */ }

    document.querySelectorAll('[data-modes-theme]').forEach(function (btn) {
      var t = btn.getAttribute('data-modes-theme');
      btn.classList.toggle('is-active', t === theme);
    });
    document.querySelectorAll('[data-modes-scale]').forEach(function (btn) {
      var s = btn.getAttribute('data-modes-scale');
      btn.classList.toggle('is-active', s === scale);
    });
  }

  function closeDropdown(btn, panel) {
    if (btn) {
      btn.setAttribute('aria-expanded', 'false');
    }
    if (panel) {
      panel.setAttribute('aria-hidden', 'true');
      panel.setAttribute('hidden', 'hidden');
    }
  }

  function openDropdown(btn, panel) {
    if (btn) btn.setAttribute('aria-expanded', 'true');
    if (panel) {
      panel.removeAttribute('hidden');
      panel.setAttribute('aria-hidden', 'false');
    }
  }

  function init() {
    var btn = document.getElementById('header-modes-btn');
    var panel = document.getElementById('header-modes-dropdown');
    if (!btn || !panel) return;

    syncActiveStates();

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !panel.hasAttribute('hidden');
      if (open) closeDropdown(btn, panel);
      else openDropdown(btn, panel);
    });

    document.addEventListener('click', function (e) {
      var wrap = document.querySelector('.header-modes-wrap');
      if (wrap && wrap.contains(e.target)) return;
      closeDropdown(btn, panel);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!panel.hasAttribute('hidden')) {
        closeDropdown(btn, panel);
      }
    });

    panel.querySelectorAll('[data-modes-theme]').forEach(function (b) {
      b.addEventListener('click', function () {
        setTheme(b.getAttribute('data-modes-theme'));
      });
    });

    panel.querySelectorAll('[data-modes-scale]').forEach(function (b) {
      b.addEventListener('click', function () {
        var n = parseInt(b.getAttribute('data-modes-scale'), 10);
        setTextScale(n);
      });
    });
  }

  readStoredAndApply();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
