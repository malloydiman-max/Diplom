(function () {
  'use strict';

  var STORAGE_KEY = 'tl_profiles';
  var CAROUSEL_STORAGE_KEY = 'tl_carousel_photos';
  /** Увеличивается при любом локальном сохранении — чтобы поздний ответ Supabase при открытии страницы не затёр новые профили. */
  var __tlLocalDataGeneration = 0;

  var form = document.getElementById('profile-form');
  var profileIdInput = document.getElementById('profile-id');
  var fioInput = document.getElementById('fio');
  var positionInput = document.getElementById('position');
  var specializationSelect = document.getElementById('specialization');
  var experienceInput = document.getElementById('experience');
  var photoInput = document.getElementById('photo');
  var emailInput = document.getElementById('email');
  var internalPhoneInput = document.getElementById('internal_phone');
  var bioInput = document.getElementById('bio');
  var educationInput = document.getElementById('education');
  var casesInput = document.getElementById('cases');
  var publishedCheckbox = document.getElementById('published');
  var listContainer = document.getElementById('profiles-list');
  var emptyMessage = document.getElementById('profiles-empty');
  var btnCancel = document.getElementById('btn-cancel');

  /** Нормализация пробелов для сравнения с опциями списка услуг */
  function normalizeSpecStr(str) {
    return (str == null ? '' : String(str)).replace(/\s+/g, ' ').trim();
  }

  /**
   * Подбирает значение <select> по сохранённой строке (пробелы, несовпадение с опциями).
   */
  function resolveSpecializationSelect(selectEl, raw) {
    if (!selectEl) return '';
    var v = normalizeSpecStr(raw);
    if (!v) return '';
    var i;
    for (i = 0; i < selectEl.options.length; i++) {
      var opt = selectEl.options[i];
      if (!opt.value) continue;
      if (opt.value === v) return opt.value;
    }
    for (i = 0; i < selectEl.options.length; i++) {
      opt = selectEl.options[i];
      if (!opt.value) continue;
      if (normalizeSpecStr(opt.value) === v) return opt.value;
    }
    return v;
  }

  function removeOrphanSpecializationOption() {
    if (!specializationSelect) return;
    var orphan = specializationSelect.querySelector('option[data-orphan-spec="1"]');
    if (orphan) orphan.parentNode.removeChild(orphan);
  }

  function applySpecializationValue(raw) {
    if (!specializationSelect) return;
    removeOrphanSpecializationOption();
    var resolved = resolveSpecializationSelect(specializationSelect, raw);
    if (!resolved) {
      specializationSelect.value = '';
      return;
    }
    specializationSelect.value = resolved;
    if (specializationSelect.value !== resolved) {
      var o = document.createElement('option');
      o.value = resolved;
      o.textContent = resolved;
      o.setAttribute('data-orphan-spec', '1');
      specializationSelect.appendChild(o);
      specializationSelect.value = resolved;
    }
  }

  function getProfiles() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function setProfiles(profiles) {
    __tlLocalDataGeneration++;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
    if (typeof TL_supabasePushLocalStorageToRemote === 'function') {
      TL_supabasePushLocalStorageToRemote(STORAGE_KEY, 'tl_carousel_photos');
    }
  }

  function nextId(profiles) {
    var max = 0;
    profiles.forEach(function (p) {
      if (p.id > max) max = p.id;
    });
    return max + 1;
  }

  function validateFio(value) {
    var v = (value || '').trim();
    if (v.length < 2) return 'Укажите ФИО (не менее 2 символов).';
    if (v.length > 200) return 'ФИО не должно превышать 200 символов.';
    return '';
  }

  function validatePosition(value) {
    var v = (value || '').trim();
    if (!v) return 'Укажите должность.';
    if (v.length > 150) return 'Должность не должна превышать 150 символов.';
    return '';
  }

  function validateSpecialization(value) {
    if (!normalizeSpecStr(value)) return 'Выберите специализацию.';
    return '';
  }

  function validateExperience(value) {
    var v = (value || '').trim();
    if (!v) return 'Укажите стаж.';
    if (v.length > 100) return 'Стаж не должен превышать 100 символов.';
    return '';
  }

  var MAX_PHOTO_VALUE_LEN = 6000000;

  function validatePhoto(value) {
    var v = (value || '').trim();
    if (!v) return '';
    if (v.length > MAX_PHOTO_VALUE_LEN) {
      return 'Слишком длинное значение (уменьшите изображение или укажите ссылку).';
    }
    if (/^data:image\//i.test(v)) return '';
    try {
      var u = new URL(v);
      if (u.protocol === 'http:' || u.protocol === 'https:') return '';
    } catch (e) {
      /* fallthrough */
    }
    return 'Укажите ссылку https://… или загрузите фото кнопкой «Добавить фото».';
  }

  function validateForm() {
    var errors = {
      fio: validateFio(fioInput.value),
      position: validatePosition(positionInput.value),
      specialization: validateSpecialization(specializationSelect.value),
      experience: validateExperience(experienceInput.value),
      photo: validatePhoto(photoInput.value)
    };

    var fields = ['fio', 'position', 'specialization', 'experience', 'photo'];
    fields.forEach(function (name) {
      var input =
        name === 'specialization' && specializationSelect
          ? specializationSelect
          : form.querySelector('[name="' + name + '"]');
      var errEl = document.getElementById('error-' + name);
      if (input) {
        if (errors[name]) {
          input.classList.add('invalid');
          if (errEl) errEl.textContent = errors[name];
        } else {
          input.classList.remove('invalid');
          if (errEl) errEl.textContent = '';
        }
      }
    });

    return !errors.fio && !errors.position && !errors.specialization && !errors.experience && !errors.photo;
  }

  function getFormData() {
    return {
      id: profileIdInput.value ? parseInt(profileIdInput.value, 10) : null,
      fio: fioInput.value.trim(),
      position: positionInput.value.trim(),
      specialization: specializationSelect.value ? normalizeSpecStr(specializationSelect.value) : '',
      experience: experienceInput.value.trim(),
      photo: photoInput.value.trim(),
      email: emailInput ? emailInput.value.trim() : '',
      internal_phone: internalPhoneInput ? internalPhoneInput.value.trim() : '',
      bio: bioInput ? bioInput.value.trim() : '',
      education: educationInput ? educationInput.value.trim() : '',
      cases: casesInput ? casesInput.value.trim() : '',
      published: publishedCheckbox.checked
    };
  }

  function setFormData(data) {
    if (!data) {
      profileIdInput.value = '';
      fioInput.value = '';
      positionInput.value = '';
      removeOrphanSpecializationOption();
      specializationSelect.value = '';
      experienceInput.value = '';
      photoInput.value = '';
      if (emailInput) emailInput.value = '';
      if (internalPhoneInput) internalPhoneInput.value = '';
      if (bioInput) bioInput.value = '';
      if (educationInput) educationInput.value = '';
      if (casesInput) casesInput.value = '';
      publishedCheckbox.checked = false;
      return;
    }
    profileIdInput.value = data.id || '';
    fioInput.value = data.fio || '';
    positionInput.value = data.position || '';
    applySpecializationValue(data.specialization || '');
    experienceInput.value = data.experience || '';
    photoInput.value = data.photo || '';
    if (emailInput) emailInput.value = data.email || '';
    if (internalPhoneInput) internalPhoneInput.value = data.internal_phone || '';
    if (bioInput) bioInput.value = data.bio || '';
    if (educationInput) educationInput.value = data.education || '';
    if (casesInput) casesInput.value = data.cases || '';
    publishedCheckbox.checked = !!data.published;
  }

  function renderProfiles() {
    var profiles = getProfiles();
    listContainer.innerHTML = '';

    if (profiles.length === 0) {
      emptyMessage.classList.remove('hidden');
      return;
    }

    emptyMessage.classList.add('hidden');

    profiles.forEach(function (p) {
      var card = document.createElement('div');
      card.className = 'profile-card';
      card.setAttribute('data-id', p.id);

      var initial = (p.fio || '?').charAt(0).toUpperCase();
      var placeholderClass = p.photo ? 'profile-card-avatar-placeholder hidden' : 'profile-card-avatar-placeholder';

      card.innerHTML =
        '<div class="profile-card-header">' +
        (p.photo
          ? '<img class="profile-card-avatar" src="' + escapeHtml(p.photo) + '" alt="" onerror="this.onerror=null;this.style.display=\'none\';var n=this.nextElementSibling;if(n)n.classList.remove(\'hidden\');">' +
          '<div class="' + placeholderClass + '">' + initial + '</div>'
          : '<div class="profile-card-avatar-placeholder">' + initial + '</div>') +
        '<div class="profile-card-info">' +
        '<p class="profile-card-name">' + escapeHtml(p.fio) + '</p>' +
        '<p class="profile-card-meta">' + escapeHtml(p.position) + ' · ' + escapeHtml(p.experience) + '</p>' +
        '<p class="profile-card-spec">' + escapeHtml(p.specialization) + '</p>' +
        '<div class="profile-card-badges">' +
        (p.published ? '<span class="profile-card-badge">Опубликован</span>' : '<span class="profile-card-badge">Черновик</span>') +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div class="profile-card-actions">' +
        '<button type="button" class="btn-card btn-edit" data-action="edit">Редактировать</button>' +
        '<button type="button" class="btn-card btn-delete" data-action="delete">Удалить</button>' +
        '</div>';

      listContainer.appendChild(card);
    });

    listContainer.querySelectorAll('[data-action="edit"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = parseInt(btn.closest('.profile-card').getAttribute('data-id'), 10);
        var profiles = getProfiles();
        var profile = profiles.find(function (p) { return p.id === id; });
        if (profile) {
          setFormData(profile);
          form.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    listContainer.querySelectorAll('[data-action="delete"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!confirm('Удалить профиль?')) return;
        var id = parseInt(btn.closest('.profile-card').getAttribute('data-id'), 10);
        var all = getProfiles();
        var removed = all.find(function (p) { return p.id === id; });
        var photoUrl = removed && removed.photo ? String(removed.photo).trim() : '';
        var profiles = all.filter(function (p) { return p.id !== id; });
        if (photoUrl) {
          var carousel = getCarouselPhotos();
          var filtered = carousel.filter(function (u) {
            return String(u).trim() !== photoUrl;
          });
          if (filtered.length !== carousel.length) {
            setCarouselPhotos(filtered);
          }
        }
        setProfiles(profiles);
        renderProfiles();
        if (profileIdInput.value && parseInt(profileIdInput.value, 10) === id) {
          setFormData(null);
        }
      });
    });
  }

  function escapeHtml(str) {
    if (!str) return '';
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validateForm()) return;

    var data = getFormData();
    var profiles = getProfiles();

    var profileData = { id: data.id, fio: data.fio, position: data.position, specialization: data.specialization, experience: data.experience, photo: data.photo, email: data.email || '', internal_phone: data.internal_phone || '', bio: data.bio || '', education: data.education || '', cases: data.cases || '', published: data.published };
    if (data.id) {
      var idx = profiles.findIndex(function (p) { return p.id === data.id; });
      if (idx !== -1) {
        profiles[idx] = profileData;
      }
    } else {
      profileData.id = nextId(profiles);
      profiles.push(profileData);
    }

    setProfiles(profiles);
    setFormData(null);
    renderProfiles();
  });

  if (btnCancel) {
    btnCancel.addEventListener('click', function () {
      setFormData(null);
    });
  }

  if (specializationSelect) {
    specializationSelect.addEventListener('change', function () {
      var errEl = document.getElementById('error-specialization');
      if (specializationSelect.value) {
        specializationSelect.classList.remove('invalid');
        if (errEl) errEl.textContent = '';
      }
      var orphan = specializationSelect.querySelector('option[data-orphan-spec="1"]');
      if (orphan && specializationSelect.value !== orphan.value) {
        orphan.parentNode.removeChild(orphan);
      }
    });
  }

  function bootstrapFromSupabaseThenRender() {
    function done() {
      renderProfiles();
    }
    if (typeof TL_isSupabaseConfigured !== 'function' || !TL_isSupabaseConfigured() || typeof TL_supabaseFetchSiteState !== 'function') {
      done();
      return;
    }
    var snapshot = __tlLocalDataGeneration;
    TL_supabaseFetchSiteState()
      .then(function (s) {
        if (snapshot !== __tlLocalDataGeneration) return;
        try {
          if (s && Array.isArray(s.profiles)) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(s.profiles));
          }
          if (s && Array.isArray(s.carousel_urls)) {
            localStorage.setItem(CAROUSEL_STORAGE_KEY, JSON.stringify(s.carousel_urls));
          }
        } catch (e) { /* ignore */ }
      })
      .catch(function () {})
      .finally(done);
  }

  bootstrapFromSupabaseThenRender();
  var carouselFileInput = document.getElementById('carousel-file-admin');
  var btnAddCarouselPhoto = document.getElementById('btn-add-photo');

  function getCarouselPhotos() {
    try {
      var raw = localStorage.getItem(CAROUSEL_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function setCarouselPhotos(arr) {
    __tlLocalDataGeneration++;
    localStorage.setItem(CAROUSEL_STORAGE_KEY, JSON.stringify(arr));
    if (typeof TL_supabasePushLocalStorageToRemote === 'function') {
      TL_supabasePushLocalStorageToRemote(STORAGE_KEY, CAROUSEL_STORAGE_KEY);
    }
  }

  if (btnAddCarouselPhoto && carouselFileInput) {
    btnAddCarouselPhoto.addEventListener('click', function () {
      carouselFileInput.click();
    });
    carouselFileInput.addEventListener('change', function () {
      var files = carouselFileInput.files;
      if (!files || files.length === 0) return;
      var photos = getCarouselPhotos();
      var imageFiles = [];
      var i;
      for (i = 0; i < files.length; i++) {
        if (files[i].type.match(/^image\//)) imageFiles.push(files[i]);
      }
      if (imageFiles.length === 0) {
        carouselFileInput.value = '';
        return;
      }
      var index = 0;
      var firstDataUrl = null;
      function readNext() {
        if (index >= imageFiles.length) {
          setCarouselPhotos(photos);
          if (photoInput && firstDataUrl) {
            photoInput.value = firstDataUrl;
            photoInput.classList.remove('invalid');
            var errPhoto = document.getElementById('error-photo');
            if (errPhoto) errPhoto.textContent = '';
          }
          carouselFileInput.value = '';
          return;
        }
        var reader = new FileReader();
        reader.onload = function (e) {
          var dataUrl = e.target.result;
          photos.push(dataUrl);
          if (!firstDataUrl) firstDataUrl = dataUrl;
          index++;
          readNext();
        };
        reader.readAsDataURL(imageFiles[index]);
      }
      readNext();
    });
  }

  var credForm = document.getElementById('admin-credentials-form');
  var credUserId = document.getElementById('cred-user-id');
  var credLogin = document.getElementById('cred-login');
  var credPass = document.getElementById('cred-password');
  var credPass2 = document.getElementById('cred-password2');
  var credMsg = document.getElementById('cred-message');
  var credSupabaseOff = document.getElementById('cred-supabase-off');
  var btnCredSave = document.getElementById('btn-cred-save');
  var btnCredCancelEdit = document.getElementById('btn-cred-cancel-edit');
  var formTitle = document.getElementById('admin-user-form-title');
  var usersListEl = document.getElementById('admin-users-list');
  var credFormWrap = document.getElementById('cred-form-wrap');
  var credNonrootBanner = document.getElementById('cred-nonroot-banner');
  var SESSION_USER_ID_KEY = 'tl_admin_user_id';
  var SESSION_LOGIN_KEY = 'tl_admin_login';

  function getSessionAdminUserId() {
    try {
      var s = sessionStorage.getItem(SESSION_USER_ID_KEY);
      if (s == null || s === '') return null;
      var n = parseInt(s, 10);
      return isNaN(n) ? null : n;
    } catch (e) {
      return null;
    }
  }

  function isAdminSession() {
    try {
      return sessionStorage.getItem('tl_admin_session') === '1';
    } catch (e2) {
      return false;
    }
  }

  function isRootAdminSession() {
    return getSessionAdminUserId() === 1;
  }

  function clearAdminSessionAndGoHome() {
    try {
      sessionStorage.removeItem('tl_admin_session');
      sessionStorage.removeItem(SESSION_USER_ID_KEY);
      sessionStorage.removeItem(SESSION_LOGIN_KEY);
    } catch (e) {
      /* ignore */
    }
    window.location.replace('index.html');
  }

  function syncSessionAdminIdFromFetch(rows) {
    try {
      var L = sessionStorage.getItem(SESSION_LOGIN_KEY);
      if (!L) return;
      if (!rows || !rows.length) {
        clearAdminSessionAndGoHome();
        return;
      }
      var i;
      for (i = 0; i < rows.length; i++) {
        if (rows[i] && String(rows[i].login) === L) {
          sessionStorage.setItem(SESSION_USER_ID_KEY, String(rows[i].id));
          return;
        }
      }
      clearAdminSessionAndGoHome();
    } catch (e2) {
      /* ignore */
    }
  }

  function applyCredentialsPasswordUi() {
    if (!credForm || credForm.hasAttribute('hidden')) return;
    var sid = getSessionAdminUserId();
    var root = sid === 1;
    var editing = !!(credUserId && credUserId.value && String(credUserId.value).trim() !== '');

    if (credNonrootBanner) {
      if (!isAdminSession()) {
        credNonrootBanner.classList.add('hidden');
        credNonrootBanner.textContent = '';
      } else if (sid == null) {
        credNonrootBanner.classList.remove('hidden');
        credNonrootBanner.textContent =
          'Выйдите из админки и войдите снова — тогда будет известен id учётной записи. Смена паролей и добавление администраторов доступны только записи с id = 1.';
      } else if (!root) {
        credNonrootBanner.classList.remove('hidden');
        credNonrootBanner.textContent =
          'Смена паролей и создание новых администраторов доступны только главному администратору (id = 1). Вы можете изменить только логин при редактировании.';
      } else {
        credNonrootBanner.classList.add('hidden');
        credNonrootBanner.textContent = '';
      }
    }

    if (credPass && credPass2) {
      credPass.disabled = !root;
      credPass2.disabled = !root;
      if (root) {
        credPass.setAttribute('required', 'required');
        credPass2.setAttribute('required', 'required');
        credPass.removeAttribute('title');
        credPass2.removeAttribute('title');
      } else {
        credPass.removeAttribute('required');
        credPass2.removeAttribute('required');
        credPass.setAttribute('title', 'Пароль может менять только главный администратор (id = 1)');
        credPass2.setAttribute('title', 'Пароль может менять только главный администратор (id = 1)');
      }
    }

    if (credFormWrap) {
      if (root || editing) credFormWrap.classList.remove('hidden');
      else credFormWrap.classList.add('hidden');
    }

    if (formTitle) {
      if (editing) formTitle.textContent = root ? 'Редактирование администратора' : 'Редактирование логина';
      else formTitle.textContent = 'Новый администратор';
    }

    if (btnCredSave) {
      if (editing && !root && sid != null) btnCredSave.textContent = 'Сохранить логин';
      else if (editing && root) btnCredSave.textContent = 'Сохранить изменения';
      else btnCredSave.textContent = 'Добавить администратора';
    }
  }

  function clearCredFormForNew() {
    if (credUserId) credUserId.value = '';
    if (credLogin) credLogin.value = '';
    if (credPass) credPass.value = '';
    if (credPass2) credPass2.value = '';
    if (btnCredCancelEdit) btnCredCancelEdit.classList.add('hidden');
    applyCredentialsPasswordUi();
  }

  function setEditingUser(id, login) {
    if (credUserId) credUserId.value = String(id);
    if (credLogin) credLogin.value = login || '';
    if (credPass) credPass.value = '';
    if (credPass2) credPass2.value = '';
    if (btnCredCancelEdit) btnCredCancelEdit.classList.remove('hidden');
    if (credForm) credForm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    applyCredentialsPasswordUi();
  }

  function setCredMessage(text, kind) {
    if (!credMsg) return;
    credMsg.textContent = text || '';
    credMsg.classList.remove('admin-credentials-msg--ok', 'admin-credentials-msg--err');
    if (kind === 'ok') credMsg.classList.add('admin-credentials-msg--ok');
    if (kind === 'err') credMsg.classList.add('admin-credentials-msg--err');
  }

  var usersModal = document.getElementById('admin-users-modal');
  var btnOpenUsersModal = document.getElementById('btn-open-admin-users-modal');
  var usersModalBackdrop = document.getElementById('admin-users-modal-backdrop');
  var usersModalClose = document.getElementById('admin-users-modal-close');

  function openAdminUsersModal() {
    if (!usersModal) return;
    usersModal.setAttribute('aria-hidden', 'false');
    usersModal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    if (typeof TL_isSupabaseConfigured === 'function' && TL_isSupabaseConfigured()) {
      renderAdminUsersList();
    }
    if (usersModalClose) setTimeout(function () { usersModalClose.focus(); }, 30);
    applyCredentialsPasswordUi();
  }

  function closeAdminUsersModal() {
    if (!usersModal) return;
    usersModal.setAttribute('aria-hidden', 'true');
    usersModal.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  if (btnOpenUsersModal) btnOpenUsersModal.addEventListener('click', openAdminUsersModal);
  if (usersModalBackdrop) usersModalBackdrop.addEventListener('click', closeAdminUsersModal);
  if (usersModalClose) usersModalClose.addEventListener('click', closeAdminUsersModal);

  document.addEventListener(
    'keydown',
    function (e) {
      if (e.key !== 'Escape') return;
      if (!usersModal || !usersModal.classList.contains('is-open')) return;
      closeAdminUsersModal();
      e.preventDefault();
    },
    true
  );

  function renderAdminUsersList() {
    if (!usersListEl) return;
    if (typeof TL_supabaseFetchAdminUsers !== 'function') return;
    TL_supabaseFetchAdminUsers().then(function (rows) {
      rows = rows || [];
      syncSessionAdminIdFromFetch(rows);
      try {
        if (sessionStorage.getItem('tl_admin_session') !== '1') return;
      } catch (e0) {
        return;
      }
      if (!usersListEl) return;
      usersListEl.innerHTML = '';
      if (!rows.length) {
        var empty = document.createElement('p');
        empty.className = 'admin-users-empty';
        empty.textContent = 'Нет записей. Выполните SQL migration_003 или добавьте администратора ниже.';
        usersListEl.appendChild(empty);
        return;
      }
      var ul = document.createElement('ul');
      ul.className = 'admin-users-ul';
      rows.forEach(function (u) {
        var li = document.createElement('li');
        li.className = 'admin-users-li glass-card';
        var loginSpan = document.createElement('span');
        loginSpan.className = 'admin-users-login';
        loginSpan.textContent = u.login || '';
        var meta = document.createElement('span');
        meta.className = 'admin-users-meta';
        meta.textContent = 'id ' + u.id;
        var actions = document.createElement('div');
        actions.className = 'admin-users-actions';
        var canEditRow = Number(u.id) !== 1 || getSessionAdminUserId() === 1;
        if (canEditRow) {
          var btnEdit = document.createElement('button');
          btnEdit.type = 'button';
          btnEdit.className = 'btn btn-save btn-sm';
          btnEdit.textContent = 'Изменить';
          btnEdit.addEventListener('click', function () {
            setEditingUser(u.id, u.login);
          });
          actions.appendChild(btnEdit);
        } else {
          var edHint = document.createElement('span');
          edHint.className = 'admin-users-last-hint';
          edHint.textContent = 'Только вход под id = 1';
          actions.appendChild(edHint);
        }
        if (Number(u.id) === 1) {
          var hintRoot = document.createElement('span');
          hintRoot.className = 'admin-users-last-hint';
          hintRoot.textContent = 'Главный администратор — удаление недоступно';
          actions.appendChild(hintRoot);
        } else if (rows.length > 1) {
          var btnDel = document.createElement('button');
          btnDel.type = 'button';
          btnDel.className = 'btn btn-delete btn-sm';
          btnDel.textContent = 'Удалить';
          btnDel.addEventListener('click', function () {
            if (!confirm('Удалить администратора «' + (u.login || '') + '»?')) return;
            if (typeof TL_supabaseDeleteAdminUser !== 'function') return;
            TL_supabaseDeleteAdminUser(u.id).then(function (r) {
              if (r.ok) {
                if (!isRootAdminSession()) {
                  clearAdminSessionAndGoHome();
                  return;
                }
                clearCredFormForNew();
                renderAdminUsersList();
                setCredMessage('Администратор удалён.', 'ok');
              } else {
                setCredMessage(
                  (r.error && r.error.message) ? String(r.error.message) : 'Не удалось удалить.',
                  'err'
                );
              }
            });
          });
          actions.appendChild(btnDel);
        } else {
          var hint = document.createElement('span');
          hint.className = 'admin-users-last-hint';
          hint.textContent = 'Нельзя удалить последнего';
          actions.appendChild(hint);
        }
        li.appendChild(loginSpan);
        li.appendChild(meta);
        li.appendChild(actions);
        ul.appendChild(li);
      });
      usersListEl.appendChild(ul);
      applyCredentialsPasswordUi();
    });
  }

  if (credForm) {
    if (typeof TL_isSupabaseConfigured !== 'function' || !TL_isSupabaseConfigured()) {
      if (credSupabaseOff) credSupabaseOff.classList.remove('hidden');
      credForm.setAttribute('hidden', 'hidden');
      if (usersListEl) usersListEl.innerHTML = '';
    } else {
      renderAdminUsersList();
      applyCredentialsPasswordUi();
      if (btnCredCancelEdit) {
        btnCredCancelEdit.addEventListener('click', function () {
          clearCredFormForNew();
          setCredMessage('');
        });
      }
      credForm.addEventListener('submit', function (e) {
        e.preventDefault();
        setCredMessage('');
        var actingId = getSessionAdminUserId();
        if (actingId == null) {
          setCredMessage('Выйдите из админки и войдите снова — не удалось определить вашу учётную запись.', 'err');
          return;
        }
        var L = credLogin ? credLogin.value.trim() : '';
        if (!L) {
          setCredMessage('Укажите логин.', 'err');
          return;
        }
        var rawId = credUserId && credUserId.value ? credUserId.value.trim() : '';
        var idNum = rawId ? parseInt(rawId, 10) : NaN;
        var editing = !isNaN(idNum);

        if (typeof TL_supabaseSaveAdminUser !== 'function') {
          setCredMessage('Клиент Supabase не загружен.', 'err');
          return;
        }

        if (!isRootAdminSession()) {
          if (!editing) {
            setCredMessage('Добавлять администраторов может только главный администратор (id = 1).', 'err');
            return;
          }
          TL_supabaseSaveAdminUser({ id: idNum, login: L, password: '' }, actingId).then(function (r) {
            if (r.ok) {
              setCredMessage('Логин сохранён.', 'ok');
              clearCredFormForNew();
              renderAdminUsersList();
            } else {
              var msg2 =
                (r.error && r.error.message) ? String(r.error.message) : 'Ошибка сохранения.';
              if (/duplicate|unique|23505/i.test(msg2)) msg2 = 'Такой логин уже занят.';
              setCredMessage(msg2 + ' Проверьте migration_003_admin_users_table.sql.', 'err');
            }
          });
          return;
        }

        var p1 = credPass ? credPass.value : '';
        var p2 = credPass2 ? credPass2.value : '';
        if (!p1 || !p2) {
          setCredMessage('Введите пароль и повтор.', 'err');
          return;
        }
        if (p1 !== p2) {
          setCredMessage('Пароли не совпадают.', 'err');
          return;
        }
        if (p1.length < 4) {
          setCredMessage('Пароль не короче 4 символов.', 'err');
          return;
        }
        var payload = { login: L, password: p1 };
        if (editing) payload.id = idNum;
        TL_supabaseSaveAdminUser(payload, actingId).then(function (r) {
          if (r.ok) {
            setCredMessage(
              payload.id ? 'Изменения сохранены.' : 'Администратор добавлен. Он может войти с сайта.',
              'ok'
            );
            clearCredFormForNew();
            renderAdminUsersList();
            if (credPass) credPass.value = '';
            if (credPass2) credPass2.value = '';
          } else {
            var msg =
              (r.error && r.error.message) ? String(r.error.message) : 'Ошибка сохранения.';
            if (/duplicate|unique|23505/i.test(msg)) msg = 'Такой логин уже занят.';
            setCredMessage(msg + ' Проверьте migration_003_admin_users_table.sql.', 'err');
          }
        });
      });
    }
  }
})();
