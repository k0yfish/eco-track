/* ============================================================
   EcoTrack — application shell, router and interactions
   ============================================================ */
(function () {
  'use strict';

  var ET = window.ET;
  var V = ET.views;
  var R = ET.viewsHelpers;
  var ui = ET.ui;
  var util = ET.util;
  var store = ET.store;
  var auth = ET.auth;
  var notify = ET.notify;
  var esc = util.esc;

  var publicShell = document.getElementById('publicShell');
  var appShell = document.getElementById('appShell');
  var publicView = document.getElementById('publicView');
  var appView = document.getElementById('appView');
  var sidebar = document.getElementById('sidebar');
  var sidebarNav = document.getElementById('sidebarNav');
  var sidebarOverlay = document.getElementById('sidebarOverlay');
  var sidebarRole = document.getElementById('sidebarRole');
  var sidebarAvatar = document.getElementById('sidebarAvatar');
  var sidebarName = document.getElementById('sidebarName');
  var sidebarSub = document.getElementById('sidebarSub');
  var menuBtn = document.getElementById('menuBtn');
  var topbarTitle = document.getElementById('topbarTitle');
  var topbarSub = document.getElementById('topbarSub');
  var notifBtn = document.getElementById('notifBtn');
  var notifPanel = document.getElementById('notifPanel');
  var notifList = document.getElementById('notifList');
  var notifDot = document.getElementById('notifDot');
  var notifAllLink = document.getElementById('notifAllLink');
  var avatarBtn = document.getElementById('avatarBtn');
  var avatarMenu = document.getElementById('avatarMenu');
  var avatarInitials = document.getElementById('avatarInitials');
  var menuName = document.getElementById('menuName');
  var menuUsername = document.getElementById('menuUsername');
  var pubMenuBtn = document.getElementById('pubMenuBtn');
  var pubNavLinks = document.getElementById('pubNavLinks');

  var state = { map: null, markers: {}, mapLayers: null, formCoords: null, formPhoto: null };
  var current = { path: '/', route: null, user: null };

  var ZONE_CENTERS = {
    'Zone 1 - Concepcion Pequeña': [13.6218, 123.1948],
    'Zone 2 - Tabuco': [13.6171, 123.1846],
    'Zone 3 - Tinago': [13.6138, 123.1869]
  };

  /* ============================================================
     ROUTES
     ============================================================ */
  var ROUTES = {
    '/': { shell: 'public', view: V.landing, title: 'Smart Waste Collection & Management' },
    '/login': { shell: 'public', view: V.login, guestOnly: true, title: 'Sign in', sub: 'Access your EcoTrack account' },
    '/register': { shell: 'public', view: V.register, guestOnly: true, title: 'Create an account', sub: 'Join your barangay on EcoTrack' },
    '/forgot': { shell: 'public', view: V.forgot, guestOnly: true, title: 'Reset password', sub: 'Recover access to your account' },

    '/profile': { shell: 'app', auth: true, view: V.profile, title: 'My profile', sub: 'Account details and security' },

    '/resident': { shell: 'app', role: 'resident', view: V.resident.dashboard, title: 'Dashboard', sub: 'Your reports, schedule and barangay updates' },
    '/resident/report': { shell: 'app', role: 'resident', view: V.resident.report, title: 'Report garbage', sub: 'Photo, category and GPS location' },
    '/resident/reports': { shell: 'app', role: 'resident', view: V.resident.reports, title: 'My reports', sub: 'Track every report you submitted' },
    '/resident/schedule': { shell: 'app', role: 'resident', view: V.resident.schedule, title: 'Collection schedule', sub: 'Upcoming pickups for your zone' },
    '/resident/map': { shell: 'app', role: 'resident', view: V.resident.map, title: 'Community map', sub: 'Waste reports across the barangay' },
    '/resident/announcements': { shell: 'app', role: 'resident', view: V.resident.announcements, title: 'Announcements', sub: 'Updates from the barangay office' },
    '/resident/notifications': { shell: 'app', role: 'resident', view: V.resident.notifications, title: 'Notifications', sub: 'Pickup reminders and report updates' },

    '/admin': { shell: 'app', role: 'admin', view: V.admin.dashboard, title: 'Barangay overview', sub: 'Operations at a glance' },
    '/admin/reports': { shell: 'app', role: 'admin', view: V.admin.reports, title: 'Waste reports', sub: 'Review, assign and resolve' },
    '/admin/schedule': { shell: 'app', role: 'admin', view: V.admin.schedule, title: 'Collection schedule', sub: 'Publish and notify residents' },
    '/admin/map': { shell: 'app', role: 'admin', view: V.admin.map, title: 'Live map', sub: 'Monitor every open report' },
    '/admin/announcements': { shell: 'app', role: 'admin', view: V.admin.announcements, title: 'Announcements', sub: 'Post barangay-wide updates' },
    '/admin/collectors': { shell: 'app', role: 'admin', view: V.admin.collectors, title: 'Collection crew', sub: 'Workload and completed stops' },
    '/admin/notifications': { shell: 'app', role: 'admin', view: V.resident.notifications, title: 'Notifications', sub: 'Reports, tasks and announcements' },

    '/collector': { shell: 'app', role: 'collector', view: V.collector.dashboard, title: 'Today\'s route', sub: 'Your assigned collection stops' },
    '/collector/tasks': { shell: 'app', role: 'collector', view: V.collector.tasks, title: 'My tasks', sub: 'Every stop assigned to you' },
    '/collector/map': { shell: 'app', role: 'collector', view: V.collector.map, title: 'Route map', sub: 'Assigned stops and depot' },
    '/collector/history': { shell: 'app', role: 'collector', view: V.collector.history, title: 'Completed stops', sub: 'Verified collections' },
    '/collector/notifications': { shell: 'app', role: 'collector', view: V.resident.notifications, title: 'Notifications', sub: 'Tasks and barangay updates' }
  };

  function parseHash() {
    var raw = location.hash.replace(/^#/, '');
    if (!raw) return '/';
    if (raw.charAt(0) !== '/') raw = '/' + raw;
    if (raw.length > 1 && raw.charAt(raw.length - 1) === '/') raw = raw.slice(0, -1);
    return raw;
  }

  function homeFor(user) {
    return auth.homeFor(user.role);
  }

  /* ============================================================
     RENDER
     ============================================================ */
  function render() {
    var path = parseHash();
    var route = ROUTES[path];
    var user = auth.current();

    if (!route) {
      location.hash = '#/';
      return;
    }

    if (route.auth && !user) {
      location.hash = '#/login';
      return;
    }
    if (route.role && (!user || user.role !== route.role)) {
      location.hash = user ? homeFor(user) : '#/login';
      return;
    }
    if (route.guestOnly && user) {
      location.hash = homeFor(user);
      return;
    }

    current = { path: path, route: route, user: user };
    closeSidebar();
    closeNotif();
    closeAvatar();
    closePubMenu();

    if (route.shell === 'public') {
      publicShell.hidden = false;
      appShell.hidden = true;
      publicView.innerHTML = route.view(user);
      document.title = path === '/' ? 'EcoTrack — Smart Waste Collection & Management System' : route.title + ' · EcoTrack';
    } else {
      publicShell.hidden = true;
      appShell.hidden = false;
      renderShell(user, route);
      appView.innerHTML = route.view(user);
      document.title = route.title + ' · EcoTrack';
    }

    window.scrollTo(0, 0);
    afterRender(path, user);
  }

  function renderShell(user, route) {
    sidebarRole.textContent = user.role === 'resident' ? 'Resident Portal' : user.role === 'admin' ? 'Barangay Dashboard' : 'Collector App';
    sidebarNav.innerHTML = navFor(user);
    sidebarAvatar.textContent = util.initials(user.name);
    sidebarName.textContent = user.name;
    sidebarSub.textContent = ET.ROLES[user.role].label + ' · ' + user.zone;

    avatarInitials.textContent = util.initials(user.name);
    menuName.textContent = user.name;
    menuUsername.textContent = user.username || '';

    topbarTitle.textContent = route.title;
    topbarSub.textContent = typeof route.sub === 'function' ? route.sub(user) : (route.sub || '');

    notifAllLink.href = '#/' + user.role + '/notifications';
    renderNotifPanel(user);
  }

  function refreshShell() {
    if (!current.user || appShell.hidden) return;
    renderShell(auth.current() || current.user, current.route);
  }

  function navFor(user) {
    var unread = notify.unreadCount(user.id);
    var reports = store.reports.all();

    if (user.role === 'resident') {
      var mine = reports.filter(function (r) { return r.residentId === user.id; });
      return groupHtml([
        { group: 'Workspace', links: [
          { href: '#/resident', icon: 'fa-gauge-high', label: 'Dashboard' },
          { href: '#/resident/report', icon: 'fa-circle-plus', label: 'Report garbage' },
          { href: '#/resident/reports', icon: 'fa-file-lines', label: 'My reports', count: mine.filter(function (r) { return r.status !== 'resolved'; }).length },
          { href: '#/resident/schedule', icon: 'fa-calendar-days', label: 'Collection schedule' },
          { href: '#/resident/map', icon: 'fa-map-location-dot', label: 'Community map' }
        ] },
        { group: 'Updates', links: [
          { href: '#/resident/notifications', icon: 'fa-bell', label: 'Notifications', count: unread },
          { href: '#/resident/announcements', icon: 'fa-bullhorn', label: 'Announcements' }
        ] },
        { group: 'Account', links: [{ href: '#/profile', icon: 'fa-user', label: 'My profile' }] }
      ]);
    }

    if (user.role === 'admin') {
      var pending = reports.filter(function (r) { return r.status === 'pending'; }).length;
      return groupHtml([
        { group: 'Operations', links: [
          { href: '#/admin', icon: 'fa-gauge-high', label: 'Overview' },
          { href: '#/admin/reports', icon: 'fa-file-lines', label: 'Waste reports', count: pending },
          { href: '#/admin/schedule', icon: 'fa-calendar-days', label: 'Collection schedule' },
          { href: '#/admin/map', icon: 'fa-map-location-dot', label: 'Live map' }
        ] },
        { group: 'Community', links: [
          { href: '#/admin/announcements', icon: 'fa-bullhorn', label: 'Announcements' },
          { href: '#/admin/collectors', icon: 'fa-truck', label: 'Collection crew' },
          { href: '#/admin/notifications', icon: 'fa-bell', label: 'Notifications', count: unread }
        ] },
        { group: 'Account', links: [{ href: '#/profile', icon: 'fa-user', label: 'My profile' }] }
      ]);
    }

    var assigned = reports.filter(function (r) { return r.assignedTo === user.id; });
    return groupHtml([
      { group: 'Route', links: [
        { href: '#/collector', icon: 'fa-gauge-high', label: 'Today\'s route' },
        { href: '#/collector/tasks', icon: 'fa-clipboard-list', label: 'My tasks', count: assigned.filter(function (r) { return r.status !== 'resolved'; }).length },
        { href: '#/collector/map', icon: 'fa-map-location-dot', label: 'Route map' },
        { href: '#/collector/history', icon: 'fa-circle-check', label: 'Completed stops' }
      ] },
      { group: 'Updates', links: [
        { href: '#/collector/notifications', icon: 'fa-bell', label: 'Notifications', count: unread }
      ] },
      { group: 'Account', links: [{ href: '#/profile', icon: 'fa-user', label: 'My profile' }] }
    ]);
  }

  function groupHtml(groups) {
    var path = current.path;
    return groups.map(function (group) {
      return '<div class="sidebar__group">' + esc(group.group) + '</div>' +
        group.links.map(function (link) {
          var hrefPath = link.href.slice(1);
          var active = path === hrefPath;
          return '<a class="side-link' + (active ? ' active' : '') + '" href="' + link.href + '"' +
            (active ? ' aria-current="page"' : '') + '>' +
            '<i class="fa-solid ' + link.icon + '" aria-hidden="true"></i>' +
            '<span>' + esc(link.label) + '</span>' +
            (link.count ? '<span class="side-count">' + link.count + '</span>' : '') +
          '</a>';
        }).join('');
    }).join('');
  }

  /* ============================================================
     NOTIFICATIONS / MENUS
     ============================================================ */
  function renderNotifPanel(user) {
    if (!user || !notifList) return;
    var list = notify.forUser(user.id).slice(0, 6);
    notifList.innerHTML = list.length
      ? list.map(R.notificationRow).join('')
      : ui.empty('fa-bell-slash', 'All caught up', 'No notifications right now.');
    notifDot.hidden = notify.unreadCount(user.id) === 0;
  }

  function closeNotif() {
    if (!notifPanel) return;
    notifPanel.hidden = true;
    if (notifBtn) notifBtn.setAttribute('aria-expanded', 'false');
  }

  function closeAvatar() {
    if (!avatarMenu) return;
    avatarMenu.hidden = true;
    if (avatarBtn) avatarBtn.setAttribute('aria-expanded', 'false');
  }

  function toggleNotif() {
    var open = notifPanel.hidden;
    closeAvatar();
    notifPanel.hidden = !open;
    notifBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      var user = auth.current();
      if (user) renderNotifPanel(user);
    }
  }

  function toggleAvatar() {
    var open = avatarMenu.hidden;
    closeNotif();
    avatarMenu.hidden = !open;
    avatarBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function openSidebar() {
    sidebar.classList.add('open');
    sidebarOverlay.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    if (window.innerWidth <= 1024) document.body.style.overflow = 'hidden';
  }

  function closeSidebar() {
    if (!sidebar) return;
    sidebar.classList.remove('open');
    sidebarOverlay.hidden = true;
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  function closePubMenu() {
    if (!pubNavLinks) return;
    pubNavLinks.classList.remove('open');
    pubMenuBtn.setAttribute('aria-expanded', 'false');
  }

  function togglePubMenu() {
    var open = !pubNavLinks.classList.contains('open');
    pubNavLinks.classList.toggle('open', open);
    pubMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  /* ============================================================
     NAVIGATION HELPERS
     ============================================================ */
  function scrollToSection(id) {
    closePubMenu();
    var target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (parseHash() !== '/') {
      location.hash = '#/';
      setTimeout(function () {
        var el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  }

  function doLogout() {
    auth.logout();
    closeNotif();
    closeAvatar();
    closeSidebar();
    ui.toast('Signed out', 'You have been signed out safely.', 'info');
    if (parseHash() === '/') render();
    else location.hash = '#/';
  }

  /* ============================================================
     FIELD VALIDATION
     ============================================================ */
  function fieldOf(form, name) {
    return form.querySelector('[data-field="' + name + '"]');
  }

  function setFieldError(form, name, message) {
    var field = fieldOf(form, name);
    if (!field) {
      ui.toast('Check the form', message, 'warn');
      return;
    }
    field.classList.add('has-error');
    var error = field.querySelector('[data-error]');
    if (error) error.textContent = message;
  }

  function clearFieldErrors(form) {
    Array.prototype.forEach.call(form.querySelectorAll('.has-error'), function (field) {
      field.classList.remove('has-error');
      var error = field.querySelector('[data-error]');
      if (error) error.textContent = '';
    });
  }

  function isUsername(value) {
    return /^[A-Za-z0-9._-]{3,30}$/.test(value);
  }

  /* ============================================================
     AUTH FORMS
     ============================================================ */
  function handleLogin(form) {
    clearFieldErrors(form);
    var username = form.username.value.trim();
    var password = form.password.value;
    var ok = true;

    if (!isUsername(username)) { setFieldError(form, 'username', 'Enter a valid username.'); ok = false; }
    if (!password) { setFieldError(form, 'password', 'Enter your password.'); ok = false; }
    if (!ok) return;

    var result = auth.login(username, password);
    if (!result.ok) {
      setFieldError(form, 'password', result.error);
      ui.toast('Sign in failed', result.error, 'bad');
      return;
    }
    ui.toast('Welcome back, ' + result.user.name.split(' ')[0], 'You are signed in as ' + ET.ROLES[result.user.role].label + '.', 'ok');
    location.hash = homeFor(result.user);
  }

  function handleRegister(form) {
    clearFieldErrors(form);
    var name = form.name.value.trim();
    var username = form.username.value.trim().toLowerCase();
    var password = form.password.value;
    var confirm = form.confirm.value;
    var roleInput = form.querySelector('input[name="role"]:checked');
    var role = roleInput ? roleInput.value : 'resident';
    var zone = form.zone.value;
    var street = form.street.value.trim();
    var phone = form.phone.value.trim();
    var terms = document.getElementById('regTerms');
    var ok = true;

    if (name.length < 2) { setFieldError(form, 'name', 'Enter your full name.'); ok = false; }
    if (!isUsername(username)) { setFieldError(form, 'username', 'Use 3–30 letters, numbers, dots, underscores or hyphens.'); ok = false; }
    if (!password || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setFieldError(form, 'password', 'Use at least 8 characters with one letter and one number.');
      ok = false;
    }
    if (confirm !== password) { setFieldError(form, 'confirm', 'Passwords do not match.'); ok = false; }
    if (terms && !terms.checked) { ui.toast('Privacy notice', 'Please agree to the data privacy notice to continue.', 'warn'); ok = false; }
    if (!ok) return;

    var result = auth.register({ name: name, username: username, password: password, role: role, zone: zone, street: street, phone: phone });
    if (!result.ok) {
      setFieldError(form, 'username', result.error);
      ui.toast('Could not create the account', result.error, 'bad');
      return;
    }
    ui.toast('Account created', 'Welcome to EcoTrack, ' + result.user.name.split(' ')[0] + '.', 'ok');
    location.hash = homeFor(result.user);
  }

  function handleForgot(form) {
    clearFieldErrors(form);
    var username = form.username.value.trim().toLowerCase();
    if (!isUsername(username)) { setFieldError(form, 'username', 'Enter a valid username.'); return; }
    var exists = store.users.all().some(function (u) { return String(u.username || '').toLowerCase() === username; });
    if (!exists) {
      setFieldError(form, 'username', 'No EcoTrack account uses that username.');
      return;
    }
    ui.toast('Reset request sent', 'The barangay office can help recover the password for ' + username + '.', 'ok');
    form.reset();
  }

  function fillDemo(kind) {
    var form = document.getElementById('loginForm');
    if (!form) return;
    var map = { resident: 'resident', admin: 'admin', collector: 'collector' };
    form.username.value = map[kind] || map.resident;
    form.password.value = 'demo1234';
    clearFieldErrors(form);
    ui.toast('Demo credentials filled', 'Press Sign in to continue.', 'info');
  }

  /* ============================================================
     PROFILE
     ============================================================ */
  function handleProfile(form) {
    var user = auth.current();
    if (!user) return;
    var name = document.getElementById('pfName').value.trim();
    if (name.length < 2) { ui.toast('Check your name', 'Enter your full name.', 'warn'); return; }
    auth.updateProfile({
      name: name,
      phone: document.getElementById('pfPhone').value.trim(),
      zone: document.getElementById('pfZone').value,
      street: document.getElementById('pfStreet').value.trim()
    });
    ui.toast('Profile saved', 'Your account details were updated.', 'ok');
    render();
  }

  function handlePassword(form) {
    clearFieldErrors(form);
    var currentPassword = document.getElementById('pwCurrent').value;
    var next = document.getElementById('pwNext').value;
    var confirm = document.getElementById('pwConfirm').value;
    var ok = true;

    if (!currentPassword) { setFieldError(form, 'current', 'Enter your current password.'); ok = false; }
    if (!next || next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) {
      setFieldError(form, 'next', 'Use at least 8 characters with a letter and a number.');
      ok = false;
    }
    if (confirm !== next) { setFieldError(form, 'confirm', 'Passwords do not match.'); ok = false; }
    if (!ok) return;

    var result = auth.changePassword(currentPassword, next);
    if (!result.ok) { setFieldError(form, 'current', result.error); return; }
    ui.toast('Password updated', 'Use your new password next time you sign in.', 'ok');
    form.reset();
  }

  /* ============================================================
     REPORT FORM
     ============================================================ */
  function initReportForm(user) {
    var form = document.getElementById('reportForm');
    if (!form) return;

    var zoneSel = document.getElementById('rpZone');
    var streetSel = document.getElementById('rpStreet');
    var coordsEl = document.getElementById('locCoords');
    var statusEl = document.getElementById('locStatus');
    var photoInput = document.getElementById('rpPhoto');
    var preview = document.getElementById('photoPreview');
    var photoImg = document.getElementById('photoImg');
    var photoMeta = document.getElementById('photoMeta');
    var removeBtn = document.getElementById('photoRemove');
    var uploadZone = document.getElementById('uploadZone');
    var useLocation = document.getElementById('useLocation');
    var counter = document.getElementById('rpCount');
    var description = document.getElementById('rpDescription');

    state.formPhoto = null;
    state.formCoords = null;

    function fillStreets(zone, selected) {
      var list = (ET.STREETS[zone] || []).slice();
      if (user.street && list.indexOf(user.street) === -1) list.unshift(user.street);
      list.push('Other street in this zone');
      streetSel.innerHTML = list.map(function (street) {
        return '<option value="' + esc(street) + '"' + (street === selected ? ' selected' : '') + '>' + esc(street) + '</option>';
      }).join('');
    }

    fillStreets(zoneSel.value, user.street);

    function setLocationStatus(kind, text) {
      statusEl.className = 'location-status' + (kind ? ' is-' + kind : '');
      var icon = kind === 'error' ? 'fa-triangle-exclamation' : kind === 'set' ? 'fa-circle-check' : 'fa-circle-info';
      statusEl.innerHTML = '<i class="fa-solid ' + icon + '" aria-hidden="true"></i><span>' + esc(text) + '</span>';
    }

    function setCoords(lat, lng) {
      state.formCoords = { lat: lat, lng: lng };
      coordsEl.textContent = lat.toFixed(5) + ', ' + lng.toFixed(5);
      setLocationStatus('set', 'Location captured at ' + lat.toFixed(5) + ', ' + lng.toFixed(5) + '.');
    }

    var center = ZONE_CENTERS[zoneSel.value] || [ET.CENTER.lat, ET.CENTER.lng];
    setCoords(center[0], center[1]);

    zoneSel.addEventListener('change', function () {
      var nextCenter = ZONE_CENTERS[zoneSel.value] || [ET.CENTER.lat, ET.CENTER.lng];
      fillStreets(zoneSel.value, null);
      setCoords(nextCenter[0], nextCenter[1]);
    });

    if (useLocation) {
      useLocation.addEventListener('click', function () {
        if (!navigator.geolocation) {
          setLocationStatus('error', 'GPS is not available in this browser. The zone center will be used.');
          return;
        }
        setLocationStatus('', 'Getting your GPS location…');
        navigator.geolocation.getCurrentPosition(function (position) {
          setCoords(position.coords.latitude, position.coords.longitude);
          ui.toast('Location detected', 'Your GPS coordinates were attached to the report.', 'ok');
        }, function () {
          setLocationStatus('error', 'Could not get your GPS location. The zone center will be used.');
          ui.toast('Location unavailable', 'Your zone center will be used for this report.', 'warn');
        }, { timeout: 9000, maximumAge: 60000 });
      });
    }

    function applyPhoto(file) {
      if (!file) return;
      ui.readImage(file, function (error, dataUrl) {
        if (error) {
          ui.toast('Photo not accepted', error.message, 'warn');
          photoInput.value = '';
          return;
        }
        state.formPhoto = dataUrl;
        photoImg.src = dataUrl;
        photoMeta.textContent = file.name + ' · ' + Math.max(1, Math.round(file.size / 1024)) + ' KB';
        preview.hidden = false;
      });
    }

    photoInput.addEventListener('change', function () {
      applyPhoto(photoInput.files[0]);
    });

    if (removeBtn) {
      removeBtn.addEventListener('click', function () {
        state.formPhoto = null;
        preview.hidden = true;
        photoInput.value = '';
      });
    }

    if (uploadZone) {
      ['dragenter', 'dragover'].forEach(function (type) {
        uploadZone.addEventListener(type, function (event) {
          event.preventDefault();
          uploadZone.classList.add('is-drag');
        });
      });
      ['dragleave', 'drop'].forEach(function (type) {
        uploadZone.addEventListener(type, function (event) {
          event.preventDefault();
          uploadZone.classList.remove('is-drag');
        });
      });
      uploadZone.addEventListener('drop', function (event) {
        var file = event.dataTransfer.files && event.dataTransfer.files[0];
        if (file) applyPhoto(file);
      });
    }

    if (description && counter) {
      description.addEventListener('input', function () {
        counter.textContent = description.value.length;
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      clearFieldErrors(form);

      var title = form.querySelector('#rpTitle').value.trim();
      var descriptionValue = description.value.trim();
      var category = document.getElementById('rpCategory').value;
      var priority = document.getElementById('rpPriority').value;
      var zone = zoneSel.value;
      var street = streetSel.value;
      var ok = true;

      if (title.length < 6) { setFieldError(form, 'title', 'Write a short, clear title (at least 6 characters).'); ok = false; }
      if (descriptionValue.length < 15) { setFieldError(form, 'description', 'Describe the problem in at least 15 characters.'); ok = false; }
      if (!street) { setFieldError(form, 'street', 'Choose the street where the waste is.'); ok = false; }
      if (!ok) { ui.toast('Check the form', 'A few details still need your attention.', 'warn'); return; }

      var coordinates = state.formCoords || { lat: center[0], lng: center[1] };
      var report = ET.reporting.create({
        title: title,
        description: descriptionValue,
        category: category,
        priority: priority,
        zone: zone,
        street: street,
        lat: coordinates.lat,
        lng: coordinates.lng,
        photo: state.formPhoto
      }, user);

      state.formPhoto = null;
      state.formCoords = null;

      ui.toast('Report submitted', report.ref + ' was sent to the barangay office.', 'ok');
      ui.modal({
        title: 'Report submitted',
        sub: 'Reference ' + report.ref,
        body:
          '<div style="text-align:center;display:grid;gap:11px;justify-items:center;padding:6px 0">' +
            '<span style="width:58px;height:58px;border-radius:50%;background:#dcfce7;color:#15803d;display:grid;place-items:center;font-size:24px">' +
              '<i class="fa-solid fa-check" aria-hidden="true"></i></span>' +
            '<h3 style="font-size:18px">Your report is on its way</h3>' +
            '<p class="small muted" style="max-width:42ch">The barangay office will review it within 24 hours. Keep the reference number below for follow-ups.</p>' +
            '<div style="font-family:var(--font-head);font-size:21px;letter-spacing:.04em;background:var(--green-50);border:1px dashed #b9dcb9;border-radius:12px;padding:11px 22px;color:var(--dark-green)">' +
              esc(report.ref) + '</div>' +
            '<div class="pill-row" style="justify-content:center">' + ui.badge('pending') +
              '<span class="badge badge--muted">' + esc(report.category) + '</span>' +
              '<span class="badge badge--muted">' + esc(report.street) + '</span></div>' +
          '</div>',
        footer:
          '<a class="btn btn--outline" href="#/resident/report" data-modal-close>Report another</a>' +
          '<a class="btn btn--primary" href="#/resident/reports" data-modal-close>Track my report</a>'
      });

      location.hash = '#/resident/reports';
    });
  }

  /* ============================================================
     MAPS
     ============================================================ */
  function statusColor(status) {
    return (ET.STATUS[status] || ET.STATUS.pending).color;
  }

  function addDepot(map) {
    if (!map || !window.L) return;
    window.L.marker([ET.DEPOT.lat, ET.DEPOT.lng], { icon: ui.pinIcon('#14532D', 'depot') })
      .addTo(map)
      .bindPopup('<div class="map-pop"><strong>' + esc(ET.DEPOT.name) + '</strong><span>All collection routes start and end here.</span></div>');
  }

  function addReportMarker(map, report) {
    if (!map || !window.L) return null;
    var marker = window.L.marker([report.lat, report.lng], {
      icon: ui.pinIcon(statusColor(report.status))
    }).addTo(map).bindPopup(ui.popupHtml(report));
    state.markers[report.id] = marker;
    return marker;
  }

  function initResidentMap() {
    var el = document.getElementById('residentMap');
    if (!el) return;
    var map = ui.map(el, { zoom: 14 });
    state.map = map;
    state.markers = {};
    if (!map) return;
    store.reports.all().forEach(function (report) { addReportMarker(map, report); });
    addDepot(map);
  }

  function initAdminMap() {
    var el = document.getElementById('adminMap');
    if (!el) return;
    var map = ui.map(el, { zoom: 14 });
    state.map = map;
    state.markers = {};
    if (!map) return;

    var layers = {
      pending: window.L.layerGroup().addTo(map),
      in_progress: window.L.layerGroup().addTo(map),
      resolved: window.L.layerGroup().addTo(map)
    };

    store.reports.all().forEach(function (report) {
      var marker = window.L.marker([report.lat, report.lng], { icon: ui.pinIcon(statusColor(report.status)) })
        .bindPopup(ui.popupHtml(report));
      marker.addTo(layers[report.status] || layers.pending);
      state.markers[report.id] = marker;
    });

    addDepot(map);
    state.mapLayers = layers;
  }

  function initCollectorMap(user) {
    var el = document.getElementById('collectorMap');
    if (!el) return;
    var mine = store.reports.all().filter(function (r) { return r.assignedTo === user.id; });
    var map = ui.map(el, { center: ZONE_CENTERS[user.zone] || [ET.CENTER.lat, ET.CENTER.lng], zoom: 14 });
    state.map = map;
    state.markers = {};
    if (!map) return;
    mine.forEach(function (report) { addReportMarker(map, report); });
    addDepot(map);
  }

  function initCollectorMiniMap(user) {
    var el = document.getElementById('collectorMiniMap');
    if (!el) return;
    var mine = store.reports.all().filter(function (r) { return r.assignedTo === user.id && r.status !== 'resolved'; });
    var map = ui.map(el, {
      center: ZONE_CENTERS[user.zone] || [ET.CENTER.lat, ET.CENTER.lng],
      zoom: 14,
      zoomControl: false,
      scrollWheelZoom: false
    });
    if (!map) return;
    mine.forEach(function (report) {
      window.L.marker([report.lat, report.lng], { icon: ui.pinIcon(statusColor(report.status)) })
        .addTo(map)
        .bindPopup(ui.popupHtml(report));
    });
    addDepot(map);
  }

  function initAdminCharts() {
    var stats = ET.reporting.stats();
    ui.barChart(document.getElementById('reportChart'), stats.days);
    ui.donutChart(document.getElementById('categoryChart'), stats.byCategory);
  }

  function afterRender(path, user) {
    state.map = null;
    state.markers = {};
    state.mapLayers = null;

    switch (path) {
      case '/resident/report': initReportForm(user); break;
      case '/resident/map': initResidentMap(); break;
      case '/admin': initAdminCharts(); break;
      case '/admin/map': initAdminMap(); break;
      case '/collector': initCollectorMiniMap(user); break;
      case '/collector/map': initCollectorMap(user); break;
    }
  }

  function flyToReport(id) {
    var report = store.reports.find(id);
    if (!report || !state.map) return;
    state.map.setView([report.lat, report.lng], 17, { animate: true });
    if (state.markers[id]) state.markers[id].openPopup();
    var mapEl = state.map.getContainer();
    if (mapEl && (window.innerWidth <= 1024 || mapEl.getBoundingClientRect().top < 0)) {
      mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function filterMap(value) {
    if (!state.map || !state.mapLayers) return;
    Object.keys(state.mapLayers).forEach(function (status) {
      var layer = state.mapLayers[status];
      var show = value === 'all' || value === status;
      if (show) {
        if (!state.map.hasLayer(layer)) state.map.addLayer(layer);
      } else if (state.map.hasLayer(layer)) {
        state.map.removeLayer(layer);
      }
    });
  }

  /* ============================================================
     REPORT DETAIL / ASSIGNMENT
     ============================================================ */
  function statusOptions(selected) {
    return Object.keys(ET.STATUS).map(function (key) {
      return '<option value="' + key + '"' + (selected === key ? ' selected' : '') + '>' + ET.STATUS[key].label + '</option>';
    }).join('');
  }

  function openReportDetail(id) {
    var report = store.reports.find(id);
    var user = auth.current();
    if (!report || !user) return;

    var footer = '<button type="button" class="btn btn--outline" data-modal-close>Close</button>';
    if (user.role === 'admin') {
      footer =
        '<select class="select" id="detailStatus" aria-label="Change report status" style="width:auto;margin-right:auto;padding:9px 30px 9px 11px;font-size:12.5px">' +
          statusOptions(report.status) + '</select>' +
        '<button type="button" class="btn btn--outline" data-action="assign-report" data-id="' + report.id + '">' +
          '<i class="fa-solid fa-user-plus" aria-hidden="true"></i> Assign crew</button>' +
        footer;
    } else if (user.role === 'collector' && report.assignedTo === user.id && report.status !== 'resolved') {
      footer =
        (report.status === 'pending'
          ? '<button type="button" class="btn btn--primary" data-action="task-start" data-id="' + report.id + '"><i class="fa-solid fa-play" aria-hidden="true"></i> Start collection</button>'
          : '<button type="button" class="btn btn--primary" data-action="task-complete" data-id="' + report.id + '"><i class="fa-solid fa-check" aria-hidden="true"></i> Mark collected</button>') +
        footer;
    }

    ui.modal({
      title: 'Report ' + report.ref,
      sub: report.title,
      wide: true,
      body: V.reportDetail(report),
      footer: footer,
      onOpen: function (body) {
        var mapEl = body.querySelector('#detailMap');
        if (mapEl) {
          var map = ui.map(mapEl, {
            center: [report.lat, report.lng],
            zoom: 16,
            zoomControl: false,
            scrollWheelZoom: false
          });
          if (map) {
            window.L.marker([report.lat, report.lng], { icon: ui.pinIcon(statusColor(report.status)) })
              .addTo(map)
              .bindPopup(ui.popupHtml(report));
            setTimeout(function () { map.invalidateSize(); }, 140);
          }
        }
        var statusSelect = document.getElementById('detailStatus');
        if (statusSelect) {
          statusSelect.addEventListener('change', function () {
            changeStatus(report.id, statusSelect.value);
          });
        }
      }
    });
  }

  function changeStatus(id, status) {
    var user = auth.current();
    var report = store.reports.find(id);
    if (!report || !user || report.status === status) return;
    ET.reporting.setStatus(id, status, null, user);
    ui.closeModal();
    ui.toast('Status updated', report.ref + ' is now ' + ET.STATUS[status].label + '.', 'ok');
    render();
  }

  function deleteReport(id) {
    var report = store.reports.find(id);
    if (!report) return;
    ui.confirm({
      title: 'Delete this report?',
      message: report.ref + ' — "' + report.title + '" will be permanently removed from the barangay records.',
      confirmText: 'Delete report',
      danger: true
    }).then(function (yes) {
      if (!yes) return;
      store.reports.remove(id);
      ui.toast('Report deleted', report.ref + ' was removed.', 'info');
      render();
    });
  }

  function openAssignForm(id) {
    var report = store.reports.find(id);
    if (!report) return;
    var collectors = store.users.all().filter(function (u) { return u.role === 'collector'; });
    var options = '<option value="">Unassigned</option>' + collectors.map(function (c) {
      return '<option value="' + c.id + '"' + (report.assignedTo === c.id ? ' selected' : '') + '>' +
        esc(c.name) + ' · ' + esc(c.zone) + '</option>';
    }).join('');

    ui.modal({
      title: 'Assign collection crew',
      sub: report.ref + ' · ' + report.title,
      body:
        '<form id="assignForm" class="form" style="margin-top:0" data-id="' + report.id + '">' +
          '<div class="field"><label for="assignCollector">Collector</label>' +
            '<select class="select" id="assignCollector" name="collectorId">' + options + '</select></div>' +
          '<div class="field"><label for="assignNote">Dispatch note</label>' +
            '<input class="input" id="assignNote" name="note" placeholder="e.g. Use Truck 01, bulky waste" /></div>' +
          '<p class="tiny muted">The assigned collector and the resident are notified automatically.</p>' +
        '</form>',
      footer:
        '<button type="button" class="btn btn--outline" data-modal-close>Cancel</button>' +
        '<button type="submit" form="assignForm" class="btn btn--primary">Assign crew</button>'
    });
  }

  function saveAssignment(form) {
    var id = form.dataset.id;
    var collectorId = form.querySelector('#assignCollector').value;
    var note = form.querySelector('#assignNote').value.trim();
    var user = auth.current();
    var report = ET.reporting.assign(id, collectorId || null, user);
    if (!report) return;
    if (note) {
      report.history.push({ status: report.status, at: new Date().toISOString(), by: user ? user.name : 'System', note: note });
      store.save();
    }
    ui.closeModal();
    ui.toast('Crew assigned', collectorId ? 'The stop was assigned and the collector was notified.' : 'The assignment was cleared.', 'ok');
    render();
  }

  /* ============================================================
     SCHEDULE MANAGEMENT
     ============================================================ */
  function openScheduleForm(existing) {
    var isEdit = !!existing;
    var today = util.dateKey(new Date());
    var tomorrow = util.dateKey(util.addDays(new Date(), 1));
    var selectedZone = existing ? existing.zone : ET.ZONES[0];
    var zoneOpts = ET.ZONES.map(function (zone) {
      return '<option value="' + esc(zone) + '"' + (zone === selectedZone ? ' selected' : '') + '>' + esc(zone) + '</option>';
    }).join('');
    var typeOpts = ET.WASTE_TYPES.map(function (type) {
      return '<option value="' + esc(type) + '"' + (existing && existing.wasteType === type ? ' selected' : '') + '>' + esc(type) + '</option>';
    }).join('');

    ui.modal({
      title: isEdit ? 'Edit collection schedule' : 'Add collection schedule',
      sub: 'Residents in the selected zone can be notified right away.',
      body:
        '<form id="scheduleForm" class="form" style="margin-top:0" data-id="' + (existing ? existing.id : '') + '">' +
          '<div class="field-row">' +
            '<div class="field"><label for="scZone">Zone <span class="req">*</span></label>' +
              '<select class="select" id="scZone" name="zone">' + zoneOpts + '</select></div>' +
            '<div class="field"><label for="scType">Waste type <span class="req">*</span></label>' +
              '<select class="select" id="scType" name="wasteType">' + typeOpts + '</select></div>' +
          '</div>' +
          '<div class="field"><label for="scDate">Collection date <span class="req">*</span></label>' +
            '<input class="input" type="date" id="scDate" name="date" min="' + today + '" value="' +
              (existing ? existing.date : tomorrow) + '" required /></div>' +
          '<div class="field-row">' +
            '<div class="field"><label for="scStart">Start time</label>' +
              '<input class="input" type="time" id="scStart" name="startTime" value="' +
                (existing ? existing.startTime : '06:00') + '" required /></div>' +
            '<div class="field"><label for="scEnd">End time</label>' +
              '<input class="input" type="time" id="scEnd" name="endTime" value="' +
                (existing ? existing.endTime : '09:00') + '" required /></div>' +
          '</div>' +
          '<div class="field"><label for="scStreets">Streets covered</label>' +
            '<input class="input" id="scStreets" name="streets" placeholder="Mabini St., Rizal Ave., Plaza" value="' +
              esc(existing ? existing.streets : '') + '" /></div>' +
          '<div class="field"><label for="scNote">Note for residents</label>' +
            '<textarea class="textarea" id="scNote" name="note" placeholder="e.g. Please segregate food and garden waste.">' +
              esc(existing ? existing.note : '') + '</textarea></div>' +
          '<label class="check"><input type="checkbox" name="notify" checked /> Notify residents in this zone</label>' +
        '</form>',
      footer:
        '<button type="button" class="btn btn--outline" data-modal-close>Cancel</button>' +
        '<button type="submit" form="scheduleForm" class="btn btn--primary">' +
          (isEdit ? 'Save changes' : 'Publish schedule') + '</button>'
    });
  }

  function saveSchedule(form) {
    var date = form.querySelector('#scDate').value;
    var startTime = form.querySelector('#scStart').value;
    var endTime = form.querySelector('#scEnd').value;
    var zone = form.querySelector('#scZone').value;

    if (!date) { ui.toast('Date required', 'Choose the collection date.', 'warn'); return; }
    if (!startTime || !endTime || endTime <= startTime) {
      ui.toast('Check the times', 'The end time must be after the start time.', 'warn');
      return;
    }

    var data = {
      zone: zone,
      wasteType: form.querySelector('#scType').value,
      date: date,
      startTime: startTime,
      endTime: endTime,
      streets: form.querySelector('#scStreets').value.trim() || (ET.STREETS[zone] || []).slice(0, 3).join(', '),
      note: form.querySelector('#scNote').value.trim()
    };

    var id = form.dataset.id;
    if (id) {
      store.schedules.update(id, data);
    } else {
      store.schedules.insert({
        id: util.uid('s'),
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        wasteType: data.wasteType,
        zone: data.zone,
        streets: data.streets,
        note: data.note,
        createdBy: (auth.current() || {}).id || null
      });
    }

    var notifyResidents = form.querySelector('[name="notify"]').checked;
    var sent = 0;
    if (notifyResidents) sent = notifyZoneSchedule(data);

    ui.closeModal();
    ui.toast(
      id ? 'Schedule updated' : 'Schedule published',
      sent ? sent + ' resident' + (sent === 1 ? '' : 's') + ' notified.' : 'The schedule is now live for residents.',
      'ok'
    );
    render();
  }

  function notifyZoneSchedule(schedule) {
    var message = schedule.wasteType + ' pickup on ' +
      util.fmtDate(schedule.date + 'T00:00:00', { weekday: 'long', month: 'long', day: 'numeric' }) +
      ' · ' + util.humanTime(schedule.startTime) + ' – ' + util.humanTime(schedule.endTime) + '.';
    var residents = store.users.all().filter(function (u) {
      return u.role === 'resident' && u.zone === schedule.zone;
    });
    residents.forEach(function (resident) {
      notify.send(resident.id, 'New collection schedule posted', message, { type: 'pickup', link: '#/resident/schedule' });
    });
    return residents.length;
  }

  function deleteSchedule(id) {
    var schedule = store.schedules.find(id);
    if (!schedule) return;
    ui.confirm({
      title: 'Delete this schedule?',
      message: schedule.wasteType + ' pickup on ' + util.fmtDate(schedule.date + 'T00:00:00') + ' for ' + schedule.zone + ' will be removed.',
      confirmText: 'Delete schedule',
      danger: true
    }).then(function (yes) {
      if (!yes) return;
      store.schedules.remove(id);
      ui.toast('Schedule deleted', 'Residents will no longer see this pickup.', 'info');
      render();
    });
  }

  function notifySchedule(id) {
    var schedule = store.schedules.find(id);
    if (!schedule) return;
    var sent = notifyZoneSchedule(schedule);
    ui.toast('Residents notified', sent + ' resident' + (sent === 1 ? '' : 's') + ' in ' + schedule.zone + ' received the schedule.', 'ok');
  }

  function notifyAllSchedules() {
    var sent = 0;
    store.users.all().filter(function (u) { return u.role === 'resident'; }).forEach(function (resident) {
      var next = ET.reporting.nextForZone(resident.zone);
      if (!next) return;
      sent++;
      notify.send(resident.id, 'Collection reminder', next.wasteType + ' pickup on ' +
        util.fmtDate(next.date + 'T00:00:00', { weekday: 'long', month: 'long', day: 'numeric' }) + ' · ' +
        util.humanTime(next.startTime) + ' – ' + util.humanTime(next.endTime) + '.',
        { type: 'pickup', link: '#/resident/schedule' });
    });
    ui.toast('Reminders sent', sent + ' resident' + (sent === 1 ? '' : 's') + ' received their next pickup reminder.', 'ok');
  }

  /* ============================================================
     ANNOUNCEMENTS
     ============================================================ */
  var ANNOUNCEMENT_CATEGORIES = ['Community Program', 'Schedule Update', 'Reminder', 'Operations', 'Health & Safety'];

  function openAnnouncementForm(existing) {
    var isEdit = !!existing;
    var categoryOptions = ANNOUNCEMENT_CATEGORIES.map(function (category) {
      return '<option value="' + esc(category) + '"' + (existing && existing.category === category ? ' selected' : '') + '>' + esc(category) + '</option>';
    }).join('');

    ui.modal({
      title: isEdit ? 'Edit announcement' : 'New announcement',
      sub: 'This appears on every resident dashboard and announcements page.',
      body:
        '<form id="announcementForm" class="form" style="margin-top:0" data-id="' + (existing ? existing.id : '') + '">' +
          '<div class="field"><label for="anTitle">Title <span class="req">*</span></label>' +
            '<input class="input" id="anTitle" name="title" maxlength="120" placeholder="e.g. Segregation drive this Saturday" value="' +
              esc(existing ? existing.title : '') + '" required /></div>' +
          '<div class="field"><label for="anCategory">Category</label>' +
            '<select class="select" id="anCategory" name="category">' + categoryOptions + '</select></div>' +
          '<div class="field"><label for="anBody">Message <span class="req">*</span></label>' +
            '<textarea class="textarea" id="anBody" name="body" placeholder="What should residents know?">' +
              esc(existing ? existing.body : '') + '</textarea></div>' +
          '<label class="check"><input type="checkbox" name="pinned"' + (existing && existing.pinned ? ' checked' : '') + ' /> Pin to the top</label>' +
          (isEdit ? '' : '<label class="check"><input type="checkbox" name="notify" checked /> Notify all residents</label>') +
        '</form>',
      footer:
        '<button type="button" class="btn btn--outline" data-modal-close>Cancel</button>' +
        '<button type="submit" form="announcementForm" class="btn btn--primary">' +
          (isEdit ? 'Save changes' : 'Post announcement') + '</button>'
    });
  }

  function saveAnnouncement(form) {
    var title = form.querySelector('#anTitle').value.trim();
    var body = form.querySelector('#anBody').value.trim();
    if (title.length < 5) { ui.toast('Title required', 'Give the announcement a clear title.', 'warn'); return; }
    if (body.length < 10) { ui.toast('Message required', 'Write the announcement message.', 'warn'); return; }

    var data = {
      title: title,
      body: body,
      category: form.querySelector('#anCategory').value,
      pinned: form.querySelector('[name="pinned"]').checked
    };
    var id = form.dataset.id;
    var user = auth.current();

    if (id) {
      store.announcements.update(id, data);
    } else {
      store.announcements.insert({
        id: util.uid('a'),
        title: data.title,
        body: data.body,
        category: data.category,
        pinned: data.pinned,
        createdBy: user ? user.id : null,
        createdAt: new Date().toISOString()
      });
    }

    var notifyChecked = form.querySelector('[name="notify"]');
    var sent = 0;
    if (notifyChecked && notifyChecked.checked) {
      store.users.all().filter(function (u) { return u.role === 'resident'; }).forEach(function (resident) {
        notify.send(resident.id, 'New barangay announcement', title, { type: 'announcement', link: '#/resident/announcements' });
        sent++;
      });
    }

    ui.closeModal();
    ui.toast(id ? 'Announcement updated' : 'Announcement posted', sent ? sent + ' residents notified.' : 'Residents will see it on their dashboard.', 'ok');
    render();
  }

  function deleteAnnouncement(id) {
    var announcement = store.announcements.find(id);
    if (!announcement) return;
    ui.confirm({
      title: 'Delete this announcement?',
      message: '"' + announcement.title + '" will be removed for everyone.',
      confirmText: 'Delete announcement',
      danger: true
    }).then(function (yes) {
      if (!yes) return;
      store.announcements.remove(id);
      ui.toast('Announcement deleted', 'It is no longer visible to residents.', 'info');
      render();
    });
  }

  /* ============================================================
     COLLECTOR ACTIONS
     ============================================================ */
  function startTask(id) {
    var user = auth.current();
    var report = store.reports.find(id);
    if (!user || !report) return;
    ET.reporting.setStatus(id, 'in_progress', 'Collection started by ' + user.name, user);
    ui.closeModal();
    ui.toast('Task started', report.ref + ' is now in progress.', 'ok');
    render();
  }

  function completeTask(id) {
    var user = auth.current();
    var report = store.reports.find(id);
    if (!user || !report) return;
    ui.confirm({
      title: 'Mark this stop collected?',
      message: report.ref + ' — ' + report.title + '. Only confirm once the area is verified clean.',
      confirmText: 'Mark collected'
    }).then(function (yes) {
      if (!yes) return;
      ET.reporting.setStatus(id, 'resolved', 'Marked collected by ' + user.name, user);
      ui.toast('Stop completed', report.ref + ' was marked resolved. The resident was notified.', 'ok');
      render();
    });
  }

  function openCollectorDetail(id) {
    var collector = store.users.find(id);
    if (!collector) return;
    var reports = store.reports.all().filter(function (r) { return r.assignedTo === collector.id; })
      .sort(function (a, b) { return new Date(b.updatedAt) - new Date(a.updatedAt); });
    var active = reports.filter(function (r) { return r.status !== 'resolved'; });

    ui.modal({
      title: collector.name,
      sub: collector.zone + ' · ' + (collector.position || 'Collection crew'),
      wide: true,
      body:
        '<div class="stack">' +
          '<div class="row" style="gap:14px">' +
            ui.avatar(collector.name, 'avatar--lg') +
            '<div><h3 style="font-size:17px">' + esc(collector.name) + '</h3>' +
              '<p class="small muted">' + esc(collector.username || '') + ' · ' + esc(collector.phone || 'No phone on file') + '</p>' +
              '<div class="pill-row mt-1">' +
                '<span class="badge badge--progress">' + active.length + ' active</span>' +
                '<span class="badge badge--muted">' + reports.length + ' lifetime stops</span></div></div>' +
          '</div>' +
          (reports.length
            ? '<div class="card"><div class="list">' +
                reports.slice(0, 8).map(function (r) {
                  return '<div class="list-row" style="padding:13px 16px">' +
                    '<span class="list-row__media" style="width:38px;height:38px;border-radius:10px">' + R.reportThumb(r) + '</span>' +
                    '<div class="list-row__body"><div class="list-row__title"><strong>' + esc(r.title) + '</strong>' + ui.badge(r.status) + '</div>' +
                    '<div class="list-row__meta"><span>' + esc(r.ref) + '</span><span>' + esc(r.street) + '</span>' +
                    '<span>' + util.timeAgo(r.updatedAt) + '</span></div></div></div>';
                }).join('') +
              '</div></div>'
            : ui.empty('fa-clipboard-list', 'No assigned stops', 'Dispatch reports to this collector from the report queue.')) +
        '</div>',
      footer: '<button type="button" class="btn btn--outline" data-modal-close>Close</button>'
    });
  }

  /* ============================================================
     CALENDAR EXPORT
     ============================================================ */
  function icsDate(date) {
    return String(date).replace(/-/g, '');
  }

  function buildIcs(schedules, title) {
    var lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//EcoTrack//Waste Collection//EN',
      'CALSCALE:GREGORIAN',
      'X-WR-CALNAME:' + title
    ];
    schedules.forEach(function (s, index) {
      var start = new Date(s.date + 'T00:00:00');
      var end = util.addDays(start, 1);
      lines.push(
        'BEGIN:VEVENT',
        'UID:ecotrack-' + (s.id || index) + '@ecotrack.ph',
        'DTSTAMP:' + icsDate(util.dateKey(new Date())) + 'T000000Z',
        'DTSTART;VALUE=DATE:' + icsDate(s.date),
        'DTEND;VALUE=DATE:' + icsDate(util.dateKey(end)),
        'SUMMARY:' + s.wasteType + ' collection — ' + s.zone,
        'DESCRIPTION:' + (s.note || 'EcoTrack collection schedule') + ' (' + util.humanTime(s.startTime) + ' to ' + util.humanTime(s.endTime) + ')',
        'LOCATION:' + s.zone + ', Naga City',
        'END:VEVENT'
      );
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  function download(filename, text) {
    var blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function addToCalendar(id) {
    var schedule = store.schedules.find(id);
    if (!schedule) return;
    download('ecotrack-' + schedule.date + '.ics', buildIcs([schedule], 'EcoTrack collection'));
    ui.toast('Calendar file ready', 'Open the downloaded .ics file to add the pickup.', 'ok');
  }

  function addAllToCalendar(zone) {
    var list = ET.reporting.upcoming(zone, 20);
    if (!list.length) {
      ui.toast('Nothing to export', 'No upcoming collections for your zone.', 'warn');
      return;
    }
    download('ecotrack-schedule-' + util.dateKey(new Date()) + '.ics', buildIcs(list, 'EcoTrack — ' + zone));
    ui.toast('Calendar file ready', list.length + ' pickups were added to the file.', 'ok');
  }

  /* ============================================================
     CSV EXPORT
     ============================================================ */
  function exportCsv() {
    var rows = [['Reference', 'Title', 'Category', 'Status', 'Priority', 'Zone', 'Street', 'Resident', 'Assigned to', 'Submitted', 'Updated']];
    store.reports.all().forEach(function (r) {
      var resident = r.residentId ? store.users.find(r.residentId) : null;
      var collector = r.assignedTo ? store.users.find(r.assignedTo) : null;
      rows.push([
        r.ref, r.title, r.category, ET.STATUS[r.status].label, ET.PRIORITIES[r.priority] || r.priority,
        r.zone, r.street, resident ? resident.name : '', collector ? collector.name : '',
        util.fmtDate(r.createdAt), util.fmtDate(r.updatedAt)
      ]);
    });
    var csv = rows.map(function (row) {
      return row.map(function (cell) {
        return '"' + String(cell == null ? '' : cell).replace(/"/g, '""') + '"';
      }).join(',');
    }).join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'ecotrack-reports-' + util.dateKey(new Date()) + '.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    ui.toast('Export ready', store.reports.all().length + ' reports exported as CSV.', 'ok');
  }

  /* ============================================================
     ADMIN REPORT TABLE FILTER
     ============================================================ */
  function filterAdminTable() {
    var searchEl = document.getElementById('adminSearch');
    if (!searchEl) return;
    var search = searchEl.value.trim().toLowerCase();
    var status = document.getElementById('adminStatusFilter').value;
    var category = document.getElementById('adminCategoryFilter').value;
    var zone = document.getElementById('adminZoneFilter').value;
    var rows = document.querySelectorAll('#adminReportRows tr');
    var shown = 0;

    Array.prototype.forEach.call(rows, function (row) {
      var ok = (status === 'all' || row.getAttribute('data-status') === status) &&
        (category === 'all' || row.getAttribute('data-category') === category) &&
        (zone === 'all' || row.getAttribute('data-zone') === zone) &&
        (!search || (row.getAttribute('data-search') || '').indexOf(search) !== -1);
      row.hidden = !ok;
      if (ok) shown++;
    });

    var empty = document.getElementById('adminReportsEmpty');
    if (empty) empty.hidden = shown > 0;
    var count = document.getElementById('adminReportCount');
    if (count) count.textContent = shown + ' of ' + rows.length + ' reports';
  }

  /* ============================================================
     ACTION ROUTER
     ============================================================ */
  function handleAction(action, dataset) {
    var id = dataset.id;
    switch (action) {
      case 'logout': doLogout(); break;
      case 'reset-demo': resetDemo(); break;
      case 'ics': addToCalendar(id); break;
      case 'ics-all': addAllToCalendar(dataset.zone); break;
      case 'mark-all-read': markAllRead(); break;
      case 'open-notification': openNotification(id, dataset.link); break;
      case 'view-report': openReportDetail(id); break;
      case 'fly-report': flyToReport(id); break;
      case 'assign-report': openAssignForm(id); break;
      case 'delete-report': deleteReport(id); break;
      case 'new-schedule': openScheduleForm(null); break;
      case 'edit-schedule': openScheduleForm(store.schedules.find(id)); break;
      case 'delete-schedule': deleteSchedule(id); break;
      case 'notify-schedule': notifySchedule(id); break;
      case 'notify-all': notifyAllSchedules(); break;
      case 'new-announcement': openAnnouncementForm(null); break;
      case 'edit-announcement': openAnnouncementForm(store.announcements.find(id)); break;
      case 'delete-announcement': deleteAnnouncement(id); break;
      case 'view-collector': openCollectorDetail(id); break;
      case 'task-start': startTask(id); break;
      case 'task-complete': completeTask(id); break;
      case 'republish-task-count':
        ui.toast('Route refreshed', 'Your task list is up to date.', 'info');
        render();
        break;
      case 'export-reports': exportCsv(); break;
      default: break;
    }
  }

  function markAllRead() {
    var user = auth.current();
    if (!user) return;
    notify.markAllRead(user.id);
    renderNotifPanel(user);
    ui.toast('Notifications cleared', 'Everything is marked as read.', 'ok');
    if (current.path === '/resident/notifications' || current.path === '/admin/notifications' || current.path === '/collector/notifications') {
      render();
    }
  }

  function openNotification(id, link) {
    var user = auth.current();
    notify.markRead(id);
    if (user) renderNotifPanel(user);
    closeNotif();
    if (link) location.hash = link;
    else render();
  }

  function resetDemo() {
    ui.confirm({
      title: 'Reset demo data?',
      message: 'All accounts, reports, schedules and announcements will be restored to the original seeded demo. Your browser is the only place this data exists.',
      confirmText: 'Reset demo',
      danger: true
    }).then(function (yes) {
      if (!yes) return;
      store.reset();
      auth.logout();
      location.hash = '#/';
      render();
      ui.toast('Demo reset', 'The original demo data has been restored.', 'info');
    });
  }

  /* ============================================================
     TAB FILTERS
     ============================================================ */
  function activateTab(tab) {
    var group = tab.closest('.tabs');
    if (!group) return;
    Array.prototype.forEach.call(group.querySelectorAll('.tab'), function (item) {
      item.classList.remove('active');
      item.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');

    var kind = tab.getAttribute('data-filter');
    var value = tab.getAttribute('data-value');
    var list = document.querySelector('[data-filter-list]');
    if (!list) return;

    Array.prototype.forEach.call(list.querySelectorAll('[data-' + kind + ']'), function (item) {
      var show = value === 'all' || item.getAttribute('data-' + kind) === value;
      item.hidden = !show;
    });
  }

  /* ============================================================
     GLOBAL EVENTS
     ============================================================ */
  function onClick(event) {
    if (!event.target.closest('.notif-wrap')) closeNotif();
    if (!event.target.closest('.avatar-wrap')) closeAvatar();
    if (!event.target.closest('#pubMenuBtn') && !event.target.closest('#pubNavLinks')) closePubMenu();

    if (event.target.closest('[data-modal-close]')) return;

    var scrollBtn = event.target.closest('[data-scroll]');
    if (scrollBtn) {
      event.preventDefault();
      scrollToSection(scrollBtn.getAttribute('data-scroll'));
      return;
    }

    if (event.target.closest('#pubMenuBtn')) { togglePubMenu(); return; }
    if (event.target.closest('#menuBtn')) { openSidebar(); return; }
    if (event.target.closest('#sidebarClose') || event.target.closest('#sidebarOverlay')) { closeSidebar(); return; }
    if (event.target.closest('#notifBtn')) { toggleNotif(); return; }
    if (event.target.closest('#notifMarkAll')) { markAllRead(); return; }
    if (event.target.closest('#avatarBtn')) { toggleAvatar(); return; }
    if (event.target.closest('#btnLogout') || event.target.closest('#menuLogout')) { doLogout(); return; }

    var passwordBtn = event.target.closest('[data-toggle-password]');
    if (passwordBtn) {
      var group = passwordBtn.closest('.input-group');
      var input = group ? group.querySelector('input') : null;
      if (input) {
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        passwordBtn.setAttribute('aria-pressed', show ? 'true' : 'false');
        passwordBtn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        var icon = passwordBtn.querySelector('i');
        if (icon) icon.className = show ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
      }
      return;
    }

    var demo = event.target.closest('[data-demo]');
    if (demo) { fillDemo(demo.getAttribute('data-demo')); return; }

    var tab = event.target.closest('.tab[data-filter]');
    if (tab) { activateTab(tab); return; }

    var actionEl = event.target.closest('[data-action]');
    if (actionEl) {
      handleAction(actionEl.getAttribute('data-action'), actionEl.dataset);
      return;
    }
  }

  function onSubmit(event) {
    var form = event.target;
    if (!form.id) return;

    if (form.id === 'loginForm') { event.preventDefault(); handleLogin(form); return; }
    if (form.id === 'registerForm') { event.preventDefault(); handleRegister(form); return; }
    if (form.id === 'forgotForm') { event.preventDefault(); handleForgot(form); return; }
    if (form.id === 'profileForm') { event.preventDefault(); handleProfile(form); return; }
    if (form.id === 'passwordForm') { event.preventDefault(); handlePassword(form); return; }
    if (form.id === 'scheduleForm') { event.preventDefault(); saveSchedule(form); return; }
    if (form.id === 'announcementForm') { event.preventDefault(); saveAnnouncement(form); return; }
    if (form.id === 'assignForm') { event.preventDefault(); saveAssignment(form); return; }
  }

  function onChange(event) {
    var target = event.target;

    if (target.matches('[data-status-select]')) {
      changeStatus(target.getAttribute('data-id'), target.value);
      return;
    }
    if (target.id === 'adminStatusFilter' || target.id === 'adminCategoryFilter' || target.id === 'adminZoneFilter') {
      filterAdminTable();
      return;
    }
    if (target.id === 'adminMapStatus') {
      filterMap(target.value);
      return;
    }
  }

  function onInput(event) {
    var target = event.target;
    var field = target.closest ? target.closest('.field') : null;
    if (field && field.classList.contains('has-error')) {
      field.classList.remove('has-error');
      var error = field.querySelector('[data-error]');
      if (error) error.textContent = '';
    }
    if (target.id === 'rpDescription') {
      var counter = document.getElementById('rpCount');
      if (counter) counter.textContent = target.value.length;
    }
    if (target.id === 'adminSearch') filterAdminTable();
  }

  function onKeydown(event) {
    if (event.key !== 'Escape') return;
    if (!document.getElementById('modal').hidden) return;
    closeNotif();
    closeAvatar();
    closePubMenu();
    closeSidebar();
  }

  /* ============================================================
     BOOT
     ============================================================ */
  document.addEventListener('click', onClick);
  document.addEventListener('submit', onSubmit);
  document.addEventListener('change', onChange);
  document.addEventListener('input', onInput);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('hashchange', render);

  if (!location.hash) location.hash = '#/';
  render();
})();
