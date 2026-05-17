(function () {
  'use strict';

  // Год в подвале
  var yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // Выпадающее меню по гамбургеру (все страницы с шапкой T&L)
  var navToggle = document.getElementById('nav-toggle');
  var navDrawer = document.getElementById('nav-drawer');
  var navBackdrop = document.getElementById('nav-drawer-backdrop');
  function closeNavDrawer() {
    document.body.classList.remove('tl-nav-drawer-open');
    document.body.style.overflow = '';
    if (navDrawer) {
      navDrawer.classList.remove('is-open');
      navDrawer.setAttribute('aria-hidden', 'true');
    }
    if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
  }
  window.tlCloseNavDrawer = closeNavDrawer;
  if (navToggle && navDrawer) {
    navToggle.addEventListener('click', function () {
      var open = navDrawer.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', open);
      navDrawer.setAttribute('aria-hidden', !open);
      document.body.classList.toggle('tl-nav-drawer-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
    navDrawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeNavDrawer);
    });
    if (navBackdrop) navBackdrop.addEventListener('click', closeNavDrawer);
  }

  // Форма контактов
  var form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.querySelector('#name').value.trim();
      var email = form.querySelector('#email').value.trim();
      var message = form.querySelector('#message').value.trim();
      if (!name || !email || !message) return;
      alert('Спасибо, ' + name + '! Сообщение принято. (Демо: данные никуда не отправляются.)');
      form.reset();
    });
  }

  // Плавная подсветка секции при скролле (опционально)
  var sections = document.querySelectorAll('.section');
  function onScroll() {
    var scrollY = window.scrollY || window.pageYOffset;
    sections.forEach(function (section) {
      var top = section.offsetTop;
      var height = section.offsetHeight;
      if (scrollY >= top - 150 && scrollY < top + height - 150) {
        section.setAttribute('data-active', 'true');
      } else {
        section.removeAttribute('data-active');
      }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
