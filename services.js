/**
 * Услуги: модальное окно с описанием и сотрудниками по специализации (localStorage tl_profiles).
 * Клик по специалисту — модальное окно консультации с привязкой к сотруднику (localStorage tl_consult_leads).
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'tl_profiles';
  var LEADS_KEY = 'tl_consult_leads';

  var SERVICE_DESCRIPTIONS = {
    'Банкротство физ/юр лиц':
      '<p>Полное юридическое сопровождение процедуры банкротства для физических и юридических лиц: анализ ситуации, подготовка документов, представительство в арбитражном суде и работа с финансовым управляющим.</p>',
    'Налоговый консалтинг':
      '<p>Консультации по налоговому законодательству, оптимизация налоговой нагрузки в рамках закона, сопровождение сделок и оценка налоговых рисков.</p>',
    'Представление в судах':
      '<p>Подготовка процессуальных документов и представительство ваших интересов в арбитражных и общих судах на всех стадиях процесса.</p>',
    'Защита при налоговых проверках':
      '<p>Сопровождение камеральных и выездных налоговых проверок, подготовка ответов на требования, обжалование актов и решений.</p>',
    'Налоговое планирование':
      '<p>Разработка схем налогового планирования для бизнеса и частных лиц с учётом актуального законодательства.</p>',
    'Юридическое и бухгалтерское сопровождение':
      '<p>Комплексное ведение юридических и бухгалтерских вопросов компании: договоры, отчётность, взаимодействие с контролирующими органами.</p>',
    'Регистрация юридических лиц':
      '<p>Регистрация ООО и ИП, внесение изменений в ЕГРЮЛ, ликвидация и сопутствующие услуги.</p>',
    'Абонентское обслуживание':
      '<p>Регулярное юридическое и бухгалтерское обслуживание по договору: консультации, документы, представительство по запросу.</p>'
  };

  var modal = document.getElementById('service-modal');
  var modalTitle = document.getElementById('service-modal-title');
  var modalBody = document.getElementById('service-modal-body');
  var modalStaff = document.getElementById('service-modal-staff');
  var btnClose = document.getElementById('service-modal-close');
  var backdrop = document.getElementById('service-modal-backdrop');

  var consultModal = document.getElementById('consult-modal');
  var consultBackdrop = document.getElementById('consult-modal-backdrop');
  var consultBtnClose = document.getElementById('consult-modal-close');
  var consultForm = document.getElementById('consult-form');
  var consultContext = document.getElementById('consult-modal-context');

  function escapeHtml(str) {
    if (str == null || str === '') return '';
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function getEmployees() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function findEmployeeById(id) {
    var list = getEmployees();
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === id) return list[i];
    }
    return null;
  }

  function normalizeSpecStr(str) {
    return (str == null ? '' : String(str)).replace(/\s+/g, ' ').trim();
  }

  function getSpecialistsByService(serviceTitle) {
    var want = normalizeSpecStr(serviceTitle);
    return getEmployees().filter(function (p) {
      return p && p.published === true && normalizeSpecStr(p.specialization) === want;
    });
  }

  function openConsultModal(emp, serviceTitle) {
    if (!consultModal || !emp) return;
    var sid = document.getElementById('consult-specialist-id');
    var sfio = document.getElementById('consult-specialist-fio');
    var semail = document.getElementById('consult-specialist-email');
    var stitle = document.getElementById('consult-service-title');
    if (sid) sid.value = emp.id != null ? String(emp.id) : '';
    if (sfio) sfio.value = emp.fio || '';
    if (semail) semail.value = (emp.email && String(emp.email).trim()) || '';
    if (stitle) stitle.value = serviceTitle || '';
    if (consultContext) {
      consultContext.textContent =
        'Консультация со специалистом: ' + (emp.fio || '') + (emp.position ? ' · ' + emp.position : '');
      consultContext.hidden = false;
    }
    if (typeof window.tlCloseNavDrawer === 'function') window.tlCloseNavDrawer();
    consultModal.setAttribute('aria-hidden', 'false');
    consultModal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeConsultModal() {
    if (!consultModal) return;
    consultModal.setAttribute('aria-hidden', 'true');
    consultModal.classList.remove('is-open');
    if (consultContext) {
      consultContext.textContent = '';
      consultContext.hidden = true;
    }
    if (modal && modal.classList.contains('is-open')) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }

  function openModal(serviceTitle) {
    if (!modal || !modalTitle || !modalBody || !modalStaff) return;

    var desc = SERVICE_DESCRIPTIONS[serviceTitle] || '<p>Подробная информация об услуге уточняется по телефону и e-mail, указанным в шапке сайта.</p>';

    modalTitle.textContent = serviceTitle;
    modalBody.innerHTML = desc;

    var specialists = getSpecialistsByService(serviceTitle);
    if (specialists.length === 0) {
      modalStaff.innerHTML =
        '<h3 class="service-modal-staff-title">Специалисты по направлению</h3>' +
        '<p class="service-modal-empty">Пока нет опубликованных специалистов с такой специализацией. Профили добавляются в разделе «Вход в систему T&L» с отметкой «Опубликовать на сайте».</p>' +
        '<p class="service-modal-team-link"><a href="team.html?spec=' + encodeURIComponent(serviceTitle) + '">Перейти к команде</a></p>';
    } else {
      var listHtml = '<h3 class="service-modal-staff-title">Специалисты по направлению</h3><ul class="service-modal-staff-list">';
      specialists.forEach(function (p) {
        var initial = (p.fio || '?').charAt(0).toUpperCase();
        var photoHtml = '';
        if (p.photo && String(p.photo).trim()) {
          photoHtml = '<img class="service-modal-staff-photo" src="' + escapeHtml(p.photo) + '" alt="" width="48" height="48" loading="lazy">';
        } else {
          photoHtml = '<span class="service-modal-staff-placeholder">' + initial + '</span>';
        }
        var mailLine = '';
        if (p.email && String(p.email).trim()) {
          mailLine = '<span class="service-modal-staff-mail">' + escapeHtml(String(p.email).trim()) + '</span>';
        }
        var ariaLabel = 'Записаться на консультацию: ' + (p.fio || '');
        listHtml +=
          '<li class="service-modal-staff-item service-modal-staff-item--clickable" role="button" tabindex="0" ' +
          'data-employee-id="' + escapeHtml(String(p.id)) + '" ' +
          'data-service-context="' + escapeHtml(serviceTitle) + '" ' +
          'aria-label="' + escapeHtml(ariaLabel) + '">' +
          photoHtml +
          '<div class="service-modal-staff-info">' +
          '<span class="service-modal-staff-name">' + escapeHtml(p.fio) + '</span>' +
          '<span class="service-modal-staff-pos">' + escapeHtml(p.position || '') + '</span>' +
          mailLine +
          '</div></li>';
      });
      listHtml += '</ul>';
      listHtml +=
        '<p class="service-modal-team-link"><a href="team.html?spec=' + encodeURIComponent(serviceTitle) + '">Все специалисты направления в разделе «Команда»</a></p>';
      modalStaff.innerHTML = listHtml;
    }

    modal.setAttribute('aria-hidden', 'false');
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (!modal) return;
    modal.setAttribute('aria-hidden', 'true');
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function onCardActivate(card) {
    var title = card.getAttribute('data-service');
    if (title) openModal(title);
  }

  document.querySelectorAll('.service-card--clickable').forEach(function (card) {
    card.addEventListener('click', function () {
      onCardActivate(card);
    });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onCardActivate(card);
      }
    });
  });

  if (modalStaff) {
    modalStaff.addEventListener('click', function (e) {
      var item = e.target.closest('.service-modal-staff-item--clickable');
      if (!item) return;
      var rawId = item.getAttribute('data-employee-id');
      var id = parseInt(rawId, 10);
      if (isNaN(id)) return;
      var serviceCtx = item.getAttribute('data-service-context') || '';
      var emp = findEmployeeById(id);
      if (emp) openConsultModal(emp, serviceCtx);
    });
    modalStaff.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var item = e.target.closest('.service-modal-staff-item--clickable');
      if (!item) return;
      e.preventDefault();
      var id = parseInt(item.getAttribute('data-employee-id'), 10);
      if (isNaN(id)) return;
      var emp = findEmployeeById(id);
      if (emp) openConsultModal(emp, item.getAttribute('data-service-context') || '');
    });
  }

  if (btnClose) btnClose.addEventListener('click', closeModal);
  if (backdrop) backdrop.addEventListener('click', closeModal);

  if (consultBtnClose) consultBtnClose.addEventListener('click', closeConsultModal);
  if (consultBackdrop) consultBackdrop.addEventListener('click', closeConsultModal);

  if (consultForm) {
    consultForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var consentEl = document.getElementById('consult-consent');
      if (!consentEl || !consentEl.checked) {
        alert('Необходимо согласие на обработку персональных данных.');
        return;
      }
      var nameEl = document.getElementById('consult-name');
      var phoneEl = document.getElementById('consult-phone');
      var msgEl = document.getElementById('consult-message');
      var name = nameEl ? nameEl.value.trim() : '';
      var phone = phoneEl ? phoneEl.value.trim() : '';
      var message = msgEl ? msgEl.value.trim() : '';
      if (!name || !phone) return;

      var specialistId = document.getElementById('consult-specialist-id');
      var specialistFio = document.getElementById('consult-specialist-fio');
      var specialistEmail = document.getElementById('consult-specialist-email');
      var serviceTitleEl = document.getElementById('consult-service-title');

      var lead = {
        at: new Date().toISOString(),
        name: name,
        phone: phone,
        message: message,
        specialistId: specialistId ? specialistId.value : '',
        specialistFio: specialistFio ? specialistFio.value : '',
        specialistEmail: specialistEmail ? specialistEmail.value : '',
        serviceTitle: serviceTitleEl ? serviceTitleEl.value : ''
      };

      try {
        var raw = localStorage.getItem(LEADS_KEY);
        var arr = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(arr)) arr = [];
        arr.push(lead);
        localStorage.setItem(LEADS_KEY, JSON.stringify(arr));
      } catch (err) {
        /* ignore */
      }

      var submitBtn = consultForm.querySelector('.consult-submit');
      if (submitBtn) submitBtn.disabled = true;

      var insertP =
        typeof TL_supabaseInsertConsult === 'function'
          ? TL_supabaseInsertConsult({
              source: 'services',
              name: name,
              phone: phone,
              message: message,
              specialist_id: lead.specialistId,
              specialist_fio: lead.specialistFio,
              specialist_email: lead.specialistEmail,
              service_title: lead.serviceTitle
            })
          : Promise.resolve({ ok: false, skipped: true });

      insertP.then(function (res) {
        if (submitBtn) submitBtn.disabled = false;
        var specLine = lead.specialistFio ? ' Заявка привязана к специалисту: ' + lead.specialistFio + '.' : '';
        if (res && res.ok) {
          alert('Спасибо, ' + name + '! Заявка сохранена на сервере.' + specLine);
        } else if (res && res.skipped) {
          alert(
            'Спасибо, ' +
              name +
              '! Заявка сохранена в браузере (база не настроена).' +
              specLine
          );
        } else {
          alert(
            'Спасибо, ' +
              name +
              '! Заявка сохранена в браузере; запись на сервер не удалась — попробуйте позже.' +
              specLine
          );
        }
        consultForm.reset();
        if (consultContext) {
          consultContext.textContent = '';
          consultContext.hidden = true;
        }
        closeConsultModal();
      });
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (consultModal && consultModal.classList.contains('is-open')) {
      closeConsultModal();
      e.preventDefault();
      return;
    }
    if (modal && modal.classList.contains('is-open')) {
      closeModal();
    }
  });
})();
