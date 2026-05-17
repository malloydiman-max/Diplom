/**
 * team.js — логика страницы «Команда» (team.html).
 * Данные: localStorage (ключ tl_profiles), при настроенном Supabase — подгрузка с сервера
 * при открытии страницы (см. tl-supabase.js, supabase-config.js).
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'tl_profiles';

  // Заглушка для фото: data URI нейтрального аватара (или пустая строка — тогда показывается буква по ФИО)
  var DEFAULT_PHOTO_URL = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">' +
    '<circle cx="50" cy="50" r="50" fill="%232a2d3a"/>' +
    '<circle cx="50" cy="38" r="14" fill="%234a4d5c"/>' +
    '<path d="M25 92c0-18 11-28 25-28s25 10 25 28z" fill="%234a4d5c"/>' +
    '</svg>'
  );

  var filterSelect = document.getElementById('filter-spec');
  var teamGrid = document.getElementById('team-grid');
  var teamEmpty = document.getElementById('team-empty');
  var profileModal = document.getElementById('profile-modal');
  var profileModalContent = document.getElementById('profile-modal-content');
  var profileModalClose = document.getElementById('profile-modal-close');
  var profileModalBackdrop = document.getElementById('profile-modal-backdrop');
  var cvModal = document.getElementById('cv-modal');
  var cvContent = document.getElementById('cv-content');
  var cvBtnPdf = document.getElementById('cv-btn-pdf');
  var cvBtnPrint = document.getElementById('cv-btn-print');
  var cvBtnClose = document.getElementById('cv-btn-close');
  var CV_PDF_BTN_LABEL = 'Скачать PDF';
  var cvModalBackdrop = document.getElementById('cv-modal-backdrop');

  /**
   * Забирает массив сотрудников (employees) из localStorage.
   * Данные записываются административным модулем (admin.html).
   */
  function getEmployees() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  /**
   * Возвращает только сотрудников со статусом «Опубликовать для клиентов» (публичный профиль).
   */
  function getPublicEmployees(employees) {
    var list = employees || getEmployees();
    return list.filter(function (p) {
      return p && p.published === true;
    });
  }

  /**
   * Находит сотрудника в массиве по ID.
   */
  function findEmployeeById(id) {
    var employees = getEmployees();
    for (var i = 0; i < employees.length; i++) {
      if (employees[i].id === id) return employees[i];
    }
    return null;
  }

  function escapeHtml(str) {
    if (str == null || str === '') return '';
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /** Сравнение специализации из профиля (localStorage) и значения фильтра — с нормализацией пробелов */
  function normalizeSpecStr(str) {
    return (str == null ? '' : String(str)).replace(/\s+/g, ' ').trim();
  }

  function specializationMatches(filterValue, profileSpecialization) {
    return normalizeSpecStr(filterValue) === normalizeSpecStr(profileSpecialization);
  }

  /**
   * Возвращает HTML для фото карточки: либо фото сотрудника, либо заглушка (default image).
   * При ошибке загрузки фото показывается заглушка.
   */
  function getCardPhotoHtml(employee) {
    var initial = (employee.fio || '?').charAt(0).toUpperCase();
    if (employee.photo && employee.photo.trim()) {
      return '<img class="team-card-photo" src="' + escapeHtml(employee.photo) + '" alt="" onerror="this.onerror=null;this.style.display=\'none\';var next=this.nextElementSibling;if(next)next.style.display=\'flex\';">' +
        '<div class="team-card-photo-placeholder" style="display:none" data-default>' + initial + '</div>';
    }
    return DEFAULT_PHOTO_URL
      ? '<img class="team-card-photo team-card-photo-default" src="' + DEFAULT_PHOTO_URL + '" alt="" aria-hidden="true">'
      : '<div class="team-card-photo-placeholder" data-default>' + initial + '</div>';
  }

  /**
   * Создаёт HTML-структуру карточки сотрудника (Часть 1).
   * employee — объект из массива employees в localStorage.
   */
  function renderCard(employee) {
    var photoHtml = getCardPhotoHtml(employee);
    var tags = [];
    if (employee.specialization) tags.push(escapeHtml(employee.specialization));
    if (employee.experience) tags.push('Стаж: ' + escapeHtml(employee.experience));
    var tagsHtml = tags.length
      ? '<div class="team-card-tags">' + tags.map(function (t) { return '<span class="team-card-tag">' + t + '</span>'; }).join('') + '</div>'
      : '';

    var card = document.createElement('div');
    card.className = 'team-card glass-card';
    card.setAttribute('data-employee-id', employee.id);
    card.innerHTML =
      '<div class="team-card-inner">' +
      '<div class="team-card-photo-wrap">' + photoHtml + '</div>' +
      '<h3 class="team-card-name">' + escapeHtml(employee.fio) + '</h3>' +
      '<p class="team-card-position">' + escapeHtml(employee.position) + '</p>' +
      tagsHtml +
      '<button type="button" class="team-card-export" data-id="' + employee.id + '">Экспорт профиля</button>' +
      '</div>';

    card.querySelector('.team-card-export').addEventListener('click', function (e) {
      e.stopPropagation();
      var emp = findEmployeeById(employee.id);
      if (emp) openCvModal(emp);
    });

    card.addEventListener('click', function (e) {
      if (e.target.closest('.team-card-export')) return;
      var id = parseInt(card.getAttribute('data-employee-id'), 10);
      var emp = findEmployeeById(id);
      if (emp) {
        openProfileModal(emp);
      }
    });
    card.style.cursor = 'pointer';

    return card;
  }

  function openProfileModal(p) {
    if (!profileModal || !profileModalContent) return;

    var initial = (p.fio || '?').charAt(0).toUpperCase();
    var photoLeft;
    if (p.photo && p.photo.trim()) {
      photoLeft = '<img class="profile-detail-photo" src="' + escapeHtml(p.photo) + '" alt="" onerror="this.onerror=null;this.style.display=\'none\';var n=this.nextElementSibling;if(n)n.style.display=\'flex\';">' +
        '<div class="profile-detail-photo-placeholder" style="display:none">' + initial + '</div>';
    } else if (DEFAULT_PHOTO_URL) {
      photoLeft = '<img class="profile-detail-photo profile-detail-photo-default" src="' + DEFAULT_PHOTO_URL + '" alt="" aria-hidden="true">';
    } else {
      photoLeft = '<div class="profile-detail-photo-placeholder">' + initial + '</div>';
    }
    var email = (p.email && p.email.trim()) ? '<a href="mailto:' + escapeHtml(p.email) + '">' + escapeHtml(p.email) + '</a>' : '—';
    var phone = (p.internal_phone && p.internal_phone.trim()) ? escapeHtml(p.internal_phone) : '—';

    var casesList = '';
    if (p.cases && typeof p.cases === 'string' && p.cases.trim()) {
      var items = p.cases.split('\n').filter(function (s) { return s.trim(); });
      casesList = items.length ? '<ul class="profile-detail-cases">' + items.map(function (item) { return '<li>' + escapeHtml(item.trim()) + '</li>'; }).join('') + '</ul>' : '<p class="profile-detail-empty">—</p>';
    } else {
      casesList = '<p class="profile-detail-empty">—</p>';
    }

    profileModalContent.innerHTML =
      '<div class="profile-detail-layout">' +
      '<div class="profile-detail-left">' +
      '<div class="profile-detail-photo-wrap">' + photoLeft + '</div>' +
      '<div class="profile-detail-contacts">' +
      '<p class="profile-detail-contact"><span class="profile-detail-label">Email</span> ' + email + '</p>' +
      '<p class="profile-detail-contact"><span class="profile-detail-label">Внутренний номер</span> ' + phone + '</p>' +
      '</div>' +
      '</div>' +
      '<div class="profile-detail-right">' +
      '<h2 id="profile-modal-title" class="profile-detail-name">' + escapeHtml(p.fio) + '</h2>' +
      '<p class="profile-detail-position">' + escapeHtml(p.position || '') + '</p>' +
      '<div class="profile-detail-block"><h4>Биография</h4><div class="profile-detail-text">' + (p.bio && p.bio.trim() ? escapeHtml(p.bio).replace(/\n/g, '<br>') : '—') + '</div></div>' +
      '<div class="profile-detail-block"><h4>Образование</h4><div class="profile-detail-text">' + (p.education && p.education.trim() ? escapeHtml(p.education).replace(/\n/g, '<br>') : '—') + '</div></div>' +
      '<div class="profile-detail-block"><h4>Стаж работы</h4><p class="profile-detail-text">' + escapeHtml(p.experience || '—') + '</p></div>' +
      '<div class="profile-detail-block"><h4>Успешно завершённые дела</h4>' + casesList + '</div>' +
      '<div class="profile-detail-block"><h4>Специализация</h4><p class="profile-detail-spec">' + escapeHtml(p.specialization || '—') + '</p></div>' +
      '</div>' +
      '</div>';

    if (typeof window.tlCloseNavDrawer === 'function') window.tlCloseNavDrawer();
    profileModal.setAttribute('aria-hidden', 'false');
    profileModal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeProfileModal() {
    if (!profileModal) return;
    profileModal.setAttribute('aria-hidden', 'true');
    profileModal.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  /**
   * Строит страницу: забирает employees из localStorage, отображает только
   * сотрудников со статусом «Опубликовать для клиентов», для каждого создаёт карточку.
   */
  function render() {
    var employees = getEmployees();
    var publicList = getPublicEmployees(employees);
    var spec = (filterSelect && filterSelect.value) ? filterSelect.value : '';
    var list = spec
      ? publicList.filter(function (p) {
          return specializationMatches(spec, p.specialization);
        })
      : publicList;

    teamGrid.innerHTML = '';

    if (list.length === 0) {
      teamEmpty.classList.remove('hidden');
      return;
    }

    teamEmpty.classList.add('hidden');
    list.forEach(function (employee) {
      teamGrid.appendChild(renderCard(employee));
    });
  }

  function buildCvHtml(p) {
    var rows = [
      ['Специализация', p.specialization],
      ['Стаж', p.experience],
      ['Email', p.email],
      ['Внутренний номер', p.internal_phone],
      ['Биография', p.bio],
      ['Образование', p.education]
    ];
    var tableRows = '';
    rows.forEach(function (row) {
      var val = row[1];
      if (val == null || String(val).trim() === '') return;
      tableRows +=
        '<tr><th>' + escapeHtml(row[0]) + '</th><td>' +
        escapeHtml(String(val)).replace(/\n/g, '<br>') +
        '</td></tr>';
    });
    if (!tableRows) {
      tableRows = '<tr><th>Данные</th><td>—</td></tr>';
    }
    var casesBlock = '';
    if (p.cases && String(p.cases).trim()) {
      var items = String(p.cases).split('\n').filter(function (s) { return s.trim(); });
      if (items.length) {
        casesBlock =
          '<div class="cv-print-block"><h2 class="cv-print-block-title">Успешно завершённые дела</h2>' +
          '<ul class="cv-print-cases">' +
          items.map(function (item) { return '<li>' + escapeHtml(item.trim()) + '</li>'; }).join('') +
          '</ul></div>';
      }
    }
    return (
      '<div class="cv-print">' +
      '<div class="cv-print-header">' +
      '<h1 class="cv-print-title">' + escapeHtml(p.fio) + '</h1>' +
      '<p class="cv-print-subtitle">' + escapeHtml(p.position) + '</p>' +
      '</div>' +
      '<table class="cv-print-table">' + tableRows + '</table>' +
      (p.photo ? '<div class="cv-print-photo"><img src="' + escapeHtml(p.photo) + '" alt="Фото" onerror="this.parentNode.style.display=\'none\'"></div>' : '') +
      casesBlock +
      '<p class="cv-print-footer">T&L — Учет. Налоги. Право. Данные сформированы из профиля сотрудника.</p>' +
      '</div>'
    );
  }

  function sanitizePdfFileName(fio) {
    var base = (fio == null ? '' : String(fio)).trim();
    if (!base) base = 'сотрудник';
    base = base.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/\s+/g, '_');
    return 'Резюме_' + base.slice(0, 80) + '.pdf';
  }

  function openCvModal(p) {
    if (!cvModal || !cvContent) return;

    cvContent.innerHTML = buildCvHtml(p);
    if (typeof window.tlCloseNavDrawer === 'function') window.tlCloseNavDrawer();
    cvModal.setAttribute('aria-hidden', 'false');
    cvModal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeCvModal() {
    if (!cvModal) return;
    cvModal.setAttribute('aria-hidden', 'true');
    cvModal.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function printCv() {
    var printArea = cvContent.querySelector('.cv-print');
    if (!printArea) return;
    var w = window.open('', '_blank');
    w.document.write(
      '<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><title>Резюме</title>' +
      '<style>' +
      'body{font-family:Georgia,serif;margin:0;padding:2rem;color:#111;max-width:700px;margin:0 auto;}' +
      'h1{font-size:1.5rem;margin:0 0 0.25rem 0;}' +
      '.cv-print-subtitle{color:#444;margin:0 0 1.5rem 0;}' +
      'table{width:100%;border-collapse:collapse;margin:1rem 0;}' +
      'th,td{border:1px solid #ddd;padding:0.5rem 0.75rem;text-align:left;}' +
      'th{width:180px;background:#f5f5f5;}' +
      '.cv-print-photo{margin:1rem 0;}' +
      '.cv-print-photo img{max-width:120px;height:auto;display:block;}' +
      '.cv-print-footer{margin-top:2rem;font-size:0.85rem;color:#666;}' +
      '.cv-print-block{margin-top:1.25rem;}' +
      '.cv-print-block-title{font-size:1rem;margin:0 0 0.5rem 0;}' +
      '.cv-print-cases{margin:0;padding-left:1.25rem;}' +
      '</style></head><body>' +
      printArea.innerHTML +
      '</body></html>'
    );
    w.document.close();
    w.focus();
    setTimeout(function () {
      w.print();
      w.close();
    }, 250);
  }

  function setCvPdfButtonState(loading) {
    if (!cvBtnPdf) return;
    cvBtnPdf.disabled = !!loading;
    cvBtnPdf.textContent = loading ? 'Формирование…' : CV_PDF_BTN_LABEL;
  }

  function exportCvPdf() {
    var printArea = cvContent && cvContent.querySelector('.cv-print');
    if (!printArea) return;
    if (typeof html2pdf === 'undefined') {
      window.alert('Не удалось загрузить библиотеку PDF. Проверьте подключение к интернету и обновите страницу.');
      return;
    }
    var titleEl = printArea.querySelector('.cv-print-title');
    var fileName = sanitizePdfFileName(titleEl ? titleEl.textContent : '');
    setCvPdfButtonState(true);
    var opt = {
      margin: [12, 12, 14, 12],
      filename: fileName,
      image: { type: 'jpeg', quality: 0.92 },
      html2canvas: { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };
    html2pdf()
      .set(opt)
      .from(printArea)
      .save()
      .then(function () {
        setCvPdfButtonState(false);
      })
      .catch(function () {
        setCvPdfButtonState(false);
        window.alert('Не удалось создать PDF. Попробуйте «Печать» и сохраните документ как PDF.');
      });
  }

  if (filterSelect) {
    filterSelect.addEventListener('change', render);
    try {
      var params = new URLSearchParams(window.location.search);
      var specParam = params.get('spec');
      if (specParam) {
        for (var oi = 0; oi < filterSelect.options.length; oi++) {
          var ov = filterSelect.options[oi].value;
          if (ov && specializationMatches(specParam, ov)) {
            filterSelect.selectedIndex = oi;
            break;
          }
        }
      }
    } catch (err) { /* ignore */ }
  }

  if (profileModalClose) profileModalClose.addEventListener('click', closeProfileModal);
  if (profileModalBackdrop) profileModalBackdrop.addEventListener('click', closeProfileModal);
  if (cvBtnClose) cvBtnClose.addEventListener('click', closeCvModal);
  if (cvModalBackdrop) cvModalBackdrop.addEventListener('click', closeCvModal);
  if (cvBtnPdf) cvBtnPdf.addEventListener('click', exportCvPdf);
  if (cvBtnPrint) cvBtnPrint.addEventListener('click', printCv);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (profileModal && profileModal.classList.contains('is-open')) {
      closeProfileModal();
    } else if (cvModal && cvModal.classList.contains('is-open')) {
      closeCvModal();
    }
  });

  function hydrateFromSupabaseThenRender() {
    if (typeof TL_isSupabaseConfigured === 'function' && TL_isSupabaseConfigured() && typeof TL_supabaseFetchSiteState === 'function') {
      TL_supabaseFetchSiteState()
        .then(function (s) {
          try {
            if (s && Array.isArray(s.profiles)) {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(s.profiles));
            }
          } catch (err) { /* ignore */ }
        })
        .catch(function () {})
        .finally(function () {
          render();
        });
    } else {
      render();
    }
  }

  hydrateFromSupabaseThenRender();
})();
