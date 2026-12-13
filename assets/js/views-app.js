/* ============================================================
   EcoTrack — application views
   Resident, official and collector pages.
   ============================================================ */
(function () {
  'use strict';

  var ET = window.ET;
  var esc = ET.util.esc;
  var fs = ET.ui;
  var V = ET.views;
  var R = {};

  /* ============================================================
     SHARED HELPERS
     ============================================================ */
  R.pageHead = function (title, sub, actions) {
    return '<div class="page-head">' +
      '<div><h2>' + title + '</h2><p>' + sub + '</p></div>' +
      (actions ? '<div class="page-head__actions">' + actions + '</div>' : '') +
    '</div>';
  };

  R.statCard = function (o) {
    return '<article class="stat-card">' +
      '<div class="stat-card__top">' +
        '<span class="stat-card__label">' + esc(o.label) + '</span>' +
        '<span class="stat-card__icon ' + (o.iconCls || '') + '"><i class="fa-solid ' + o.icon + '" aria-hidden="true"></i></span>' +
      '</div>' +
      '<div class="stat-card__value">' + o.value + (o.unit ? '<em>' + esc(o.unit) + '</em>' : '') + '</div>' +
      '<div class="stat-card__foot">' + (o.foot || '') + '</div>' +
    '</article>';
  };

  R.reportThumb = function (report) {
    if (report.photo) {
      return '<img class="thumb" src="' + report.photo + '" alt="Photo attached to ' + esc(report.ref) + '" />';
    }
    return '<span class="thumb thumb--ph"><i class="fa-solid ' + fs.categoryIcon(report.category) + '" aria-hidden="true"></i></span>';
  };

  R.collectorName = function (id) {
    if (!id) return 'Unassigned';
    var u = ET.store.users.find(id);
    return u ? u.name : 'Unassigned';
  };

  R.reportRow = function (report, opts) {
    opts = opts || {};
    var resident = report.residentId ? ET.store.users.find(report.residentId) : null;
    return '<div class="list-row" data-report="' + report.id + '">' +
      '<span class="list-row__media">' + R.reportThumb(report) + '</span>' +
      '<div class="list-row__body">' +
        '<div class="list-row__title">' +
          '<strong>' + esc(report.title) + '</strong>' +
          fs.badge(report.status) +
        '</div>' +
        '<div class="list-row__meta">' +
          '<span><i class="fa-solid fa-hashtag" aria-hidden="true"></i>' + esc(report.ref) + '</span>' +
          '<span><i class="fa-solid fa-location-dot" aria-hidden="true"></i>' + esc(report.street) + '</span>' +
          '<span><i class="fa-solid fa-layer-group" aria-hidden="true"></i>' + esc(report.category) + '</span>' +
          (opts.showResident && resident ? '<span><i class="fa-solid fa-user" aria-hidden="true"></i>' + esc(resident.name) + '</span>' : '') +
          '<span><i class="fa-regular fa-clock" aria-hidden="true"></i>' + ET.util.timeAgo(report.createdAt) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="list-row__side">' +
        '<button class="btn btn--outline btn--xs" data-action="view-report" data-id="' + report.id + '">Details</button>' +
      '</div>' +
    '</div>';
  };

  R.schedRow = function (s, opts) {
    opts = opts || {};
    var d = ET.util.fmtDay(new Date(s.date + 'T00:00:00'));
    return '<div class="sched-row" data-schedule="' + s.id + '" data-type="' + esc(s.wasteType) + '" data-zone="' + esc(s.zone) + '">' +
      '<div class="sched-date"><strong>' + d.num + '</strong><span>' + d.mon + '</span></div>' +
      '<div class="sched-body">' +
        '<h4>' + esc(s.zone) + ' · ' + esc(s.wasteType) + '</h4>' +
        '<div class="sched-meta">' +
          '<span><i class="fa-regular fa-clock" aria-hidden="true"></i>' + ET.util.humanTime(s.startTime) + ' – ' + ET.util.humanTime(s.endTime) + '</span>' +
          '<span><i class="fa-solid fa-road" aria-hidden="true"></i>' + esc(s.streets || '—') + '</span>' +
        '</div>' +
        (s.note ? '<p class="tiny muted" style="margin-top:7px">' + esc(s.note) + '</p>' : '') +
        '<div class="pill-row" style="margin-top:9px">' + fs.wasteBadge(s.wasteType) + '</div>' +
      '</div>' +
      '<div class="list-row__side">' +
        (opts.actions || (
          '<button class="btn btn--ghost btn--xs" data-action="ics" data-id="' + s.id + '" title="Add to calendar">' +
            '<i class="fa-regular fa-calendar-plus" aria-hidden="true"></i> Calendar</button>'
        )) +
      '</div>' +
    '</div>';
  };

  R.announcementCard = function (a, opts) {
    opts = opts || {};
    return '<article class="card card--pad" data-announcement="' + a.id + '">' +
      '<div class="row row--between" style="align-items:flex-start;gap:12px">' +
        '<div class="row" style="gap:10px;align-items:center">' +
          '<span class="stat-card__icon"><i class="fa-solid fa-bullhorn" aria-hidden="true"></i></span>' +
          '<div>' +
            '<h3 style="font-size:14.5px">' + esc(a.title) + '</h3>' +
            '<p class="tiny muted" style="margin-top:2px">' + esc(a.category) + ' · ' + ET.util.timeAgo(a.createdAt) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="row" style="gap:6px">' +
          (a.pinned ? '<span class="badge badge--dark"><i class="fa-solid fa-thumbtack" aria-hidden="true"></i>Pinned</span>' : '') +
          (opts.actions || '') +
        '</div>' +
      '</div>' +
      '<p style="font-size:13px;color:var(--muted);line-height:1.65;margin-top:12px">' + esc(a.body) + '</p>' +
    '</article>';
  };

  R.emptyList = function (icon, title, text) {
    return '<div class="card">' + fs.empty(icon, title, text) + '</div>';
  };

  R.notificationRow = function (n) {
    var icon = n.type === 'report' ? 'fa-file-circle-check' : n.type === 'task' ? 'fa-clipboard-check' : n.type === 'pickup' ? 'fa-truck' : 'fa-bullhorn';
    var cls = n.type === 'report' ? 'notif-item__icon--info' : n.type === 'task' ? 'notif-item__icon--warn' : '';
    return '<div class="notif-item ' + (n.read ? '' : 'unread') + '" data-action="open-notification" data-id="' + n.id + '" data-link="' + esc(n.link || '') + '" role="button" tabindex="0">' +
      '<span class="notif-item__icon ' + cls + '"><i class="fa-solid ' + icon + '" aria-hidden="true"></i></span>' +
      '<div class="notif-item__body">' +
        '<strong>' + esc(n.title) + '</strong>' +
        '<span>' + esc(n.body) + '</span>' +
        '<time>' + ET.util.timeAgo(n.createdAt) + '</time>' +
      '</div>' +
    '</div>';
  };

  /* ============================================================
     RESIDENT — DASHBOARD
     ============================================================ */
  V.resident = {};

  V.resident.dashboard = function (user) {
    var mine = ET.store.reports.all().filter(function (r) { return r.residentId === user.id; });
    var byStatus = {
      pending: mine.filter(function (r) { return r.status === 'pending'; }).length,
      in_progress: mine.filter(function (r) { return r.status === 'in_progress'; }).length,
      resolved: mine.filter(function (r) { return r.status === 'resolved'; }).length
    };
    var next = ET.reporting.nextForZone(user.zone);
    var nextDate = next ? new Date(next.date + 'T00:00:00') : null;
    var notes = ET.notify.forUser(user.id).slice(0, 3);
    var announcements = ET.store.announcements.all()
      .sort(function (a, b) { return (b.pinned - a.pinned) || (new Date(b.createdAt) - new Date(a.createdAt)); })
      .slice(0, 2);
    var recent = mine.slice().sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); }).slice(0, 4);

    return '' +
    R.pageHead(
      ET.util.greeting() + ', ' + esc(user.name.split(' ')[0]) + ' 👋',
      new Date().toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' }) + ' · ' + esc(user.zone),
      '<a class="btn btn--outline btn--sm" href="#/resident/schedule"><i class="fa-regular fa-calendar" aria-hidden="true"></i> Schedule</a>' +
      '<a class="btn btn--primary btn--sm" href="#/resident/report"><i class="fa-solid fa-plus" aria-hidden="true"></i> Report garbage</a>'
    ) +
    '<div class="grid grid--stats">' +
      R.statCard({ label: 'My reports', value: mine.length, icon: 'fa-file-lines', foot: 'Since ' + ET.util.fmtDate(user.createdAt, { month: 'short', year: 'numeric' }) }) +
      R.statCard({ label: 'Pending', value: byStatus.pending, icon: 'fa-clock', iconCls: 'stat-card__icon--amber', foot: 'Waiting for review' }) +
      R.statCard({ label: 'In progress', value: byStatus.in_progress, icon: 'fa-truck-fast', iconCls: 'stat-card__icon--blue', foot: 'Crew assigned or en route' }) +
      R.statCard({ label: 'Resolved', value: byStatus.resolved, icon: 'fa-circle-check', foot: '<span class="up">' + (mine.length ? Math.round((byStatus.resolved / mine.length) * 100) : 0) + '%</span> of your reports closed' }) +
    '</div>' +

    '<div class="grid grid--main mt-3">' +
      '<div class="stack">' +
        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-truck" aria-hidden="true"></i> Next collection</h3>' +
            '<a class="linklike" href="#/resident/schedule">Full schedule</a></div>' +
          '<div class="card__body">' +
            (next ? (
              '<div class="next-pickup">' +
                '<span class="next-pickup__label">Next pickup in ' + esc(user.zone) + '</span>' +
                '<div class="next-pickup__date">' + nextDate.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' }) + '</div>' +
                '<div class="next-pickup__time"><i class="fa-regular fa-clock" aria-hidden="true"></i>' +
                  ET.util.humanTime(next.startTime) + ' – ' + ET.util.humanTime(next.endTime) + '</div>' +
                '<div class="next-pickup__tags">' +
                  '<span class="badge">' + esc(next.wasteType) + '</span>' +
                  '<span class="badge"><i class="fa-solid fa-road" aria-hidden="true"></i>' + esc(next.streets) + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="summary-banner" style="margin-top:14px">' +
                '<i class="fa-solid fa-circle-info" aria-hidden="true"></i>' +
                '<span>Place your bins outside <strong>30 minutes before pickup</strong>. Separate biodegradable from non-biodegradable waste.</span>' +
              '</div>'
            ) : (
              '<div class="empty"><i class="fa-regular fa-calendar" aria-hidden="true"></i>' +
                '<strong>No upcoming collection yet</strong><p>A new schedule will be posted by the barangay office.</p></div>'
            )) +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-file-lines" aria-hidden="true"></i> My recent reports</h3>' +
            '<a class="linklike" href="#/resident/reports">View all</a></div>' +
          (recent.length ? '<div class="list">' + recent.map(function (r) { return R.reportRow(r); }).join('') + '</div>'
            : '<div class="empty"><i class="fa-solid fa-recycle" aria-hidden="true"></i><strong>No reports yet</strong>' +
              '<p>Spotted an overflowing bin or illegal dumping? Report it and track the cleanup here.</p>' +
              '<a class="btn btn--primary btn--sm mt-2" href="#/resident/report">Report garbage</a></div>') +
        '</section>' +
      '</div>' +

      '<div class="stack">' +
        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-bolt" aria-hidden="true"></i> Quick actions</h3></div>' +
          '<div class="card__body">' +
            '<div class="quick-actions">' +
              '<a class="quick-action" href="#/resident/report"><i class="fa-solid fa-camera" aria-hidden="true"></i>' +
                '<span><strong>Report garbage</strong><span>Photo + GPS location</span></span></a>' +
              '<a class="quick-action" href="#/resident/schedule"><i class="fa-regular fa-calendar-check" aria-hidden="true"></i>' +
                '<span><strong>Collection days</strong><span>By zone and type</span></span></a>' +
              '<a class="quick-action" href="#/resident/reports"><i class="fa-solid fa-list-check" aria-hidden="true"></i>' +
                '<span><strong>Track reports</strong><span>Status timeline</span></span></a>' +
              '<a class="quick-action" href="#/resident/map"><i class="fa-solid fa-map-location-dot" aria-hidden="true"></i>' +
                '<span><strong>Community map</strong><span>Reports near you</span></span></a>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-regular fa-bell" aria-hidden="true"></i> Notifications</h3>' +
            '<a class="linklike" href="#/resident/notifications">See all</a></div>' +
          (notes.length ? '<div class="card__body card__body--tight"><div class="stack" style="gap:2px">' +
            notes.map(function (n) {
              return '<div class="notif-item ' + (n.read ? '' : 'unread') + '">' +
                '<span class="notif-item__icon"><i class="fa-solid fa-bell" aria-hidden="true"></i></span>' +
                '<div class="notif-item__body"><strong>' + esc(n.title) + '</strong>' +
                '<span>' + esc(n.body) + '</span><time>' + ET.util.timeAgo(n.createdAt) + '</time></div></div>';
            }).join('') + '</div></div>'
            : '<div class="empty" style="padding:28px"><i class="fa-regular fa-bell-slash" aria-hidden="true"></i><strong>All caught up</strong><p>No new notifications.</p></div>') +
        '</section>' +

        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-bullhorn" aria-hidden="true"></i> Announcements</h3>' +
            '<a class="linklike" href="#/resident/announcements">See all</a></div>' +
          '<div class="list">' +
            announcements.map(function (a) {
              return '<a class="list-row" href="#/resident/announcements">' +
                '<span class="list-row__media"><i class="fa-solid fa-bullhorn" aria-hidden="true"></i></span>' +
                '<div class="list-row__body"><div class="list-row__title"><strong>' + esc(a.title) + '</strong>' +
                (a.pinned ? '<span class="badge badge--dark">Pinned</span>' : '') + '</div>' +
                '<div class="list-row__meta"><span><i class="fa-regular fa-clock" aria-hidden="true"></i>' + ET.util.timeAgo(a.createdAt) + '</span>' +
                '<span>' + esc(a.category) + '</span></div></div></a>';
            }).join('') +
          '</div>' +
        '</section>' +
      '</div>' +
    '</div>';
  };

  /* ============================================================
     RESIDENT — SCHEDULE
     ============================================================ */
  V.resident.schedule = function (user) {
    var all = ET.reporting.upcoming(user.zone);
    var special = ET.store.schedules.all().filter(function (s) {
      return s.date >= ET.util.dateKey(new Date()) && s.wasteType === 'Special Collection';
    });
    var seen = {};
    var list = all.concat(special).filter(function (s) {
      if (seen[s.id]) return false;
      seen[s.id] = true;
      return true;
    }).sort(function (a, b) { return (a.date + a.startTime).localeCompare(b.date + b.startTime); });

    return '' +
    R.pageHead(
      'Collection schedule',
      'Upcoming pickups for ' + esc(user.zone) + ' and barangay-wide special collections.',
      '<button class="btn btn--outline btn--sm" data-action="ics-all" data-zone="' + esc(user.zone) + '">' +
        '<i class="fa-regular fa-calendar-plus" aria-hidden="true"></i> Add all to calendar</button>'
    ) +
    '<div class="card">' +
      '<div class="card__head">' +
        '<h3><i class="fa-regular fa-calendar" aria-hidden="true"></i> Next 3 weeks</h3>' +
        '<div class="tabs" role="tablist" aria-label="Filter by waste type" data-filter-group="type">' +
          '<button class="tab active" data-filter="type" data-value="all" role="tab" aria-selected="true">All</button>' +
          '<button class="tab" data-filter="type" data-value="Biodegradable" role="tab" aria-selected="false">Biodegradable</button>' +
          '<button class="tab" data-filter="type" data-value="Non-biodegradable" role="tab" aria-selected="false">Non-bio</button>' +
          '<button class="tab" data-filter="type" data-value="Special Collection" role="tab" aria-selected="false">Special</button>' +
        '</div>' +
      '</div>' +
      (list.length ? '<div class="list" data-filter-list>' + list.map(function (s) { return R.schedRow(s); }).join('') + '</div>'
        : '<div class="empty"><i class="fa-regular fa-calendar-xmark" aria-hidden="true"></i>' +
          '<strong>No scheduled collections</strong><p>The barangay office will publish the next collection schedule soon.</p></div>') +
    '</div>' +
    '<div class="summary-banner mt-3">' +
      '<i class="fa-solid fa-circle-info" aria-hidden="true"></i>' +
      '<span><strong>Reminder:</strong> EcoTrack sends a notification the day before every pickup. Bins must be outside 30 minutes before the crew arrives.</span>' +
    '</div>';
  };

  /* ============================================================
     RESIDENT — REPORT FORM
     ============================================================ */
  V.resident.report = function (user) {
    var catOptions = ET.CATEGORIES.map(function (c) {
      return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
    }).join('');
    var zoneOptions = ET.ZONES.map(function (z) {
      return '<option value="' + esc(z) + '"' + (z === user.zone ? ' selected' : '') + '>' + esc(z) + '</option>';
    }).join('');
    var streetOptions = (ET.STREETS[user.zone] || []).map(function (s) {
      return '<option value="' + esc(s) + '"' + (s === user.street ? ' selected' : '') + '>' + esc(s) + '</option>';
    }).join('');

    return '' +
    R.pageHead(
      'Report garbage',
      'Give us a photo, a category and a location. The barangay receives it instantly.',
      '<a class="btn btn--outline btn--sm" href="#/resident/reports"><i class="fa-solid fa-list-check" aria-hidden="true"></i> My reports</a>'
    ) +
    '<form id="reportForm" class="card form-card" novalidate>' +
      '<div class="card__body">' +
        '<fieldset class="form-section">' +
          '<legend><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Report details</legend>' +
          '<div class="stack" style="gap:16px">' +
            '<div class="field" data-field="title">' +
              '<label for="rpTitle">Report title <span class="req">*</span></label>' +
              '<input class="input" id="rpTitle" name="title" type="text" maxlength="90" placeholder="e.g. Overflowing bin near the covered court" required />' +
              '<span class="field__error" data-error></span>' +
            '</div>' +
            '<div class="field-row">' +
              '<div class="field" data-field="category">' +
                '<label for="rpCategory">Waste category <span class="req">*</span></label>' +
                '<select class="select" id="rpCategory" name="category">' + catOptions + '</select>' +
                '<span class="field__error" data-error></span>' +
              '</div>' +
              '<div class="field">' +
                '<label for="rpPriority">How urgent is it?</label>' +
                '<select class="select" id="rpPriority" name="priority">' +
                  '<option value="normal">Normal — collect when possible</option>' +
                  '<option value="high">High — blocking the street or a health risk</option>' +
                  '<option value="low">Low — small pile</option>' +
                '</select>' +
              '</div>' +
            '</div>' +
            '<div class="field" data-field="description">' +
              '<label for="rpDescription">Description <span class="req">*</span></label>' +
              '<textarea class="textarea" id="rpDescription" name="description" maxlength="600" placeholder="What is the problem? How long has it been there? Anything the crew should know?" required></textarea>' +
              '<span class="field__hint"><span id="rpCount">0</span>/600 characters</span>' +
              '<span class="field__error" data-error></span>' +
            '</div>' +
          '</div>' +
        '</fieldset>' +

        '<fieldset class="form-section">' +
          '<legend><i class="fa-solid fa-camera" aria-hidden="true"></i> Photo evidence</legend>' +
          '<label class="upload" id="uploadZone" for="rpPhoto" style="margin-bottom:12px">' +
            '<i class="fa-solid fa-cloud-arrow-up" aria-hidden="true"></i>' +
            '<strong>Click to upload a photo</strong>' +
            '<span>JPG or PNG · up to 8 MB · stored with your report</span>' +
            '<input id="rpPhoto" type="file" accept="image/*" />' +
          '</label>' +
          '<div class="upload-preview" id="photoPreview" hidden>' +
            '<img id="photoImg" alt="Preview of the photo attached to your report" />' +
            '<div class="upload-preview__bar"><span id="photoMeta"></span>' +
              '<button type="button" class="linklike" id="photoRemove">Remove photo</button></div>' +
          '</div>' +
        '</fieldset>' +

        '<fieldset class="form-section">' +
          '<legend><i class="fa-solid fa-location-dot" aria-hidden="true"></i> Location</legend>' +
          '<div class="field-row">' +
            '<div class="field" data-field="zone">' +
              '<label for="rpZone">Zone / barangay <span class="req">*</span></label>' +
              '<select class="select" id="rpZone" name="zone">' + zoneOptions + '</select>' +
            '</div>' +
            '<div class="field" data-field="street">' +
              '<label for="rpStreet">Street <span class="req">*</span></label>' +
              '<select class="select" id="rpStreet" name="street">' + streetOptions + '</select>' +
              '<span class="field__error" data-error></span>' +
            '</div>' +
          '</div>' +
          '<div class="location-box" style="margin-top:14px">' +
            '<div class="row" style="justify-content:space-between;flex-wrap:wrap">' +
              '<button type="button" class="btn btn--outline btn--sm" id="useLocation">' +
                '<i class="fa-solid fa-crosshairs" aria-hidden="true"></i> Use my current location</button>' +
              '<span class="tiny muted"><span id="locCoords">No coordinates yet</span></span>' +
            '</div>' +
            '<div class="location-status" id="locStatus">' +
              '<i class="fa-solid fa-circle-info" aria-hidden="true"></i>' +
              '<span>Coordinates are attached from your zone automatically. Use GPS for the exact pickup point.</span>' +
            '</div>' +
          '</div>' +
        '</fieldset>' +

        '<div class="row row--between" style="gap:14px;flex-wrap:wrap">' +
          '<p class="tiny muted" style="max-width:44ch">By submitting, you confirm the information is accurate and may be shared with the collection crew.</p>' +
          '<button type="submit" class="btn btn--primary" id="reportSubmit">' +
            '<i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Submit report</button>' +
        '</div>' +
      '</div>' +
    '</form>';
  };

  /* ============================================================
     RESIDENT — MY REPORTS
     ============================================================ */
  V.resident.reports = function (user) {
    var mine = ET.store.reports.all()
      .filter(function (r) { return r.residentId === user.id; })
      .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });

    return '' +
    R.pageHead(
      'My reports',
      'Every report you submitted, with its current status and assigned crew.',
      '<a class="btn btn--primary btn--sm" href="#/resident/report"><i class="fa-solid fa-plus" aria-hidden="true"></i> New report</a>'
    ) +
    (mine.length ? (
      '<div class="card">' +
        '<div class="card__head">' +
          '<h3><i class="fa-solid fa-list-check" aria-hidden="true"></i> ' + mine.length + ' report' + (mine.length === 1 ? '' : 's') + '</h3>' +
          '<div class="tabs" role="tablist" aria-label="Filter by status" data-filter-group="status">' +
            '<button class="tab active" data-filter="status" data-value="all" role="tab" aria-selected="true">All</button>' +
            '<button class="tab" data-filter="status" data-value="pending" role="tab" aria-selected="false">Pending</button>' +
            '<button class="tab" data-filter="status" data-value="in_progress" role="tab" aria-selected="false">In progress</button>' +
            '<button class="tab" data-filter="status" data-value="resolved" role="tab" aria-selected="false">Resolved</button>' +
          '</div>' +
        '</div>' +
        '<div class="list" data-filter-list>' +
          mine.map(function (r) {
            return '<div class="list-row" data-status="' + r.status + '" data-report="' + r.id + '">' +
              '<span class="list-row__media">' + R.reportThumb(r) + '</span>' +
              '<div class="list-row__body">' +
                '<div class="list-row__title"><strong>' + esc(r.title) + '</strong>' + fs.badge(r.status) + '</div>' +
                '<div class="list-row__meta">' +
                  '<span><i class="fa-solid fa-hashtag" aria-hidden="true"></i>' + esc(r.ref) + '</span>' +
                  '<span><i class="fa-solid fa-location-dot" aria-hidden="true"></i>' + esc(r.street) + '</span>' +
                  '<span><i class="fa-regular fa-clock" aria-hidden="true"></i>' + ET.util.fmtDate(r.createdAt) + '</span>' +
                  '<span><i class="fa-solid fa-truck" aria-hidden="true"></i>' + esc(R.collectorName(r.assignedTo)) + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="list-row__side">' +
                '<button class="btn btn--outline btn--xs" data-action="view-report" data-id="' + r.id + '">Details</button>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>'
    ) : R.emptyList('fa-recycle', 'No reports yet', 'When you submit a report it will appear here with a reference number and status.'));
  };

  /* ============================================================
     RESIDENT — MAP
     ============================================================ */
  V.resident.map = function (user) {
    var mine = ET.store.reports.all().filter(function (r) { return r.residentId === user.id; });
    var community = ET.store.reports.all().filter(function (r) { return r.status !== 'resolved'; });
    return '' +
    R.pageHead(
      'Community map',
      'Reports near you and across the barangay. Select a report to see where it is.',
      '<a class="btn btn--primary btn--sm" href="#/resident/report"><i class="fa-solid fa-plus" aria-hidden="true"></i> Report garbage</a>'
    ) +
    '<div class="grid grid--main">' +
      '<section class="card" style="overflow:visible">' +
        '<div class="card__head"><h3><i class="fa-solid fa-map-location-dot" aria-hidden="true"></i> Naga City</h3>' +
          '<span class="muted">' + community.length + ' open reports</span></div>' +
        '<div class="card__body card__body--tight">' +
          '<div class="map map--lg" id="residentMap" aria-label="Map of waste reports"></div>' +
        '</div>' +
      '</section>' +
      '<div class="stack">' +
        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-user" aria-hidden="true"></i> Your reports</h3></div>' +
          (mine.length ? '<div class="list">' + mine.map(function (r) {
            return '<button type="button" class="list-row" data-action="fly-report" data-id="' + r.id + '" style="width:100%;text-align:left">' +
              '<span class="list-row__media">' + R.reportThumb(r) + '</span>' +
              '<div class="list-row__body"><div class="list-row__title"><strong>' + esc(r.title) + '</strong></div>' +
              '<div class="list-row__meta"><span>' + esc(r.street) + '</span>' + fs.badge(r.status) + '</div></div></button>';
          }).join('') + '</div>' : '<div class="empty"><i class="fa-solid fa-location-dot" aria-hidden="true"></i><strong>No pins yet</strong><p>Your reports will appear on this map.</p></div>') +
        '</section>' +
        '<section class="card card--pad">' +
          '<h3 style="font-size:14px;margin-bottom:10px"><i class="fa-solid fa-circle-info" style="color:var(--green)" aria-hidden="true"></i> Map legend</h3>' +
          '<div class="stack" style="gap:9px;font-size:12.5px;color:var(--muted)">' +
            '<span class="row" style="gap:8px"><i class="pin-dot pin-dot--pending" style="width:10px;height:10px;border-width:2px"></i> Pending — waiting for review</span>' +
            '<span class="row" style="gap:8px"><i class="pin-dot pin-dot--progress" style="width:10px;height:10px;border-width:2px"></i> In progress — crew assigned</span>' +
            '<span class="row" style="gap:8px"><i class="pin-dot pin-dot--resolved" style="width:10px;height:10px;border-width:2px"></i> Resolved — area cleaned</span>' +
          '</div>' +
        '</section>' +
      '</div>' +
    '</div>';
  };

  /* ============================================================
     RESIDENT — ANNOUNCEMENTS + NOTIFICATIONS
     ============================================================ */
  V.resident.announcements = function () {
    var list = ET.store.announcements.all().sort(function (a, b) {
      return (b.pinned - a.pinned) || (new Date(b.createdAt) - new Date(a.createdAt));
    });
    return R.pageHead('Announcements', 'Updates from the barangay office. Pinned items stay at the top.') +
      '<div class="stack">' + list.map(function (a) { return R.announcementCard(a); }).join('') + '</div>';
  };

  V.resident.notifications = function (user) {
    var list = ET.notify.forUser(user.id);
    return R.pageHead(
      'Notifications',
      'Pickup reminders, report updates and barangay announcements.',
      '<button class="btn btn--outline btn--sm" data-action="mark-all-read"><i class="fa-solid fa-check-double" aria-hidden="true"></i> Mark all read</button>'
    ) +
    (list.length ? '<section class="card"><div class="list">' + list.map(function (n) {
      return '<div class="list-row" data-action="open-notification" data-id="' + n.id + '" data-link="' + esc(n.link || '') + '" role="button" tabindex="0" style="cursor:pointer">' +
        '<span class="list-row__media ' + (n.read ? '' : 'list-row__media--amber') + '"><i class="fa-solid ' +
          (n.type === 'report' ? 'fa-file-circle-check' : n.type === 'task' ? 'fa-clipboard-check' : 'fa-bell') + '" aria-hidden="true"></i></span>' +
        '<div class="list-row__body"><div class="list-row__title"><strong>' + esc(n.title) + '</strong>' +
          (!n.read ? '<span class="badge badge--pending">New</span>' : '') + '</div>' +
          '<div class="list-row__meta"><span>' + esc(n.body) + '</span></div></div>' +
        '<div class="list-row__side"><span class="tiny muted">' + ET.util.timeAgo(n.createdAt) + '</span></div>' +
      '</div>';
    }).join('') + '</div></section>'
      : R.emptyList('fa-bell-slash', 'No notifications', 'Pickup reminders and report updates will show up here.'));
  };

  /* ============================================================
     SHARED — PROFILE
     ============================================================ */
  V.profile = function (user) {
    var zoneOptions = ET.ZONES.map(function (z) {
      return '<option value="' + esc(z) + '"' + (z === user.zone ? ' selected' : '') + '>' + esc(z) + '</option>';
    }).join('');

    return '' +
    R.pageHead('My profile', 'Account details, contact information and password.', '') +
    '<div class="grid grid--main">' +
      '<div class="stack">' +
        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-regular fa-user" aria-hidden="true"></i> Account details</h3></div>' +
          '<div class="card__body">' +
            '<div class="row" style="gap:14px;margin-bottom:20px">' +
              '<span class="avatar avatar--lg">' + esc(ET.util.initials(user.name)) + '</span>' +
              '<div><h3 style="font-size:17px">' + esc(user.name) + '</h3>' +
                '<p class="small muted">' + esc(ET.ROLES[user.role].label) + ' · ' + esc(user.zone) + '</p>' +
                '<span class="badge mt-1"><i class="fa-solid fa-circle-check" aria-hidden="true"></i>Verified account</span></div>' +
            '</div>' +
            '<form id="profileForm" class="form" style="margin-top:0" novalidate>' +
              '<div class="field-row">' +
                '<div class="field"><label for="pfName">Full name</label>' +
                  '<input class="input" id="pfName" value="' + esc(user.name) + '" required /></div>' +
                '<div class="field"><label for="pfPhone">Mobile number</label>' +
                  '<input class="input" id="pfPhone" type="tel" value="' + esc(user.phone || '') + '" placeholder="0917 000 0000" /></div>' +
              '</div>' +
              '<div class="field"><label for="pfUsername">Username</label>' +
                '<input class="input" id="pfUsername" type="text" value="' + esc(user.username || '') + '" disabled />' +
                '<span class="field__hint">Contact the barangay office to change your username.</span></div>' +
              '<div class="field-row">' +
                '<div class="field"><label for="pfZone">Zone</label>' +
                  '<select class="select" id="pfZone">' + zoneOptions + '</select></div>' +
                '<div class="field"><label for="pfStreet">Street</label>' +
                  '<input class="input" id="pfStreet" value="' + esc(user.street || '') + '" /></div>' +
              '</div>' +
              '<div class="row" style="justify-content:flex-end"><button class="btn btn--primary" type="submit">Save changes</button></div>' +
            '</form>' +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-lock" aria-hidden="true"></i> Password</h3></div>' +
          '<div class="card__body">' +
            '<form id="passwordForm" class="form" style="margin-top:0" novalidate>' +
              '<div class="field" data-field="current"><label for="pwCurrent">Current password</label>' +
                '<input class="input" type="password" id="pwCurrent" autocomplete="current-password" required />' +
                '<span class="field__error" data-error></span></div>' +
              '<div class="field-row">' +
                '<div class="field" data-field="next"><label for="pwNext">New password</label>' +
                  '<input class="input" type="password" id="pwNext" autocomplete="new-password" required />' +
                  '<span class="field__error" data-error></span></div>' +
                '<div class="field" data-field="confirm"><label for="pwConfirm">Confirm new password</label>' +
                  '<input class="input" type="password" id="pwConfirm" autocomplete="new-password" required />' +
                  '<span class="field__error" data-error></span></div>' +
              '</div>' +
              '<div class="row" style="justify-content:flex-end"><button class="btn btn--outline" type="submit">Update password</button></div>' +
            '</form>' +
          '</div>' +
        '</section>' +
      '</div>' +

      '<div class="stack">' +
        '<section class="card card--pad">' +
          '<h3 style="font-size:14px;margin-bottom:12px"><i class="fa-solid fa-shield-halved" style="color:var(--green)" aria-hidden="true"></i> Demo environment</h3>' +
          '<p class="small muted" style="line-height:1.65">This build stores accounts and reports in your browser\'s local storage. Nothing is sent to a server. Reset the demo to restore the original seeded data.</p>' +
          '<button class="btn btn--outline btn--sm btn--block mt-2" data-action="reset-demo">' +
            '<i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Reset demo data</button>' +
          '<button class="btn btn--ghost btn--sm btn--block mt-1" data-action="logout">' +
            '<i class="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i> Sign out</button>' +
        '</section>' +
        '<section class="card card--pad">' +
          '<h3 style="font-size:14px;margin-bottom:12px"><i class="fa-solid fa-headset" style="color:var(--green)" aria-hidden="true"></i> Barangay support</h3>' +
          '<div class="stack" style="gap:10px;font-size:12.5px;color:var(--muted)">' +
            '<span class="row" style="gap:9px"><i class="fa-solid fa-phone" style="color:var(--green)" aria-hidden="true"></i>(02) 8123-4567</span>' +
            '<span class="row" style="gap:9px"><i class="fa-solid fa-envelope" style="color:var(--green)" aria-hidden="true"></i>hello@ecotrack.ph</span>' +
            '<span class="row" style="gap:9px"><i class="fa-solid fa-clock" style="color:var(--green)" aria-hidden="true"></i>Mon–Sat, 8:00 AM – 5:00 PM</span>' +
          '</div>' +
        '</section>' +
      '</div>' +
    '</div>';
  };

  ET.viewsHelpers = R;
})();
