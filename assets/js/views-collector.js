/* ============================================================
   EcoTrack — garbage collector views
   Today's route, assigned tasks, route map and history.
   ============================================================ */
(function () {
  'use strict';

  var ET = window.ET;
  var esc = ET.util.esc;
  var fs = ET.ui;
  var R = ET.viewsHelpers;
  var V = ET.views;

  V.collector = {};

  var PRIORITY_RANK = { high: 0, normal: 1, low: 2 };

  function assignedTo(user) {
    return ET.store.reports.all().filter(function (r) { return r.assignedTo === user.id; });
  }

  function sortActive(list) {
    return list.slice().sort(function (a, b) {
      return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) ||
        (new Date(a.createdAt) - new Date(b.createdAt));
    });
  }

  function taskActions(report) {
    if (report.status === 'pending') {
      return '<button type="button" class="btn btn--primary btn--xs" data-action="task-start" data-id="' + report.id + '">' +
        '<i class="fa-solid fa-play" aria-hidden="true"></i>Start</button>';
    }
    if (report.status === 'in_progress') {
      return '<button type="button" class="btn btn--primary btn--xs" data-action="task-complete" data-id="' + report.id + '">' +
        '<i class="fa-solid fa-check" aria-hidden="true"></i>Mark collected</button>';
    }
    return '';
  }

  function taskRow(report, opts) {
    opts = opts || {};
    var resident = report.residentId ? ET.store.users.find(report.residentId) : null;
    return '<div class="list-row" data-report="' + report.id + '" data-status="' + report.status + '">' +
      '<span class="list-row__media ' + (report.status === 'in_progress' ? 'list-row__media--blue' : 'list-row__media--amber') + '">' +
        '<i class="fa-solid ' + fs.categoryIcon(report.category) + '" aria-hidden="true"></i></span>' +
      '<div class="list-row__body">' +
        '<div class="list-row__title"><strong>' + esc(report.title) + '</strong>' + fs.badge(report.status) + '</div>' +
        '<div class="list-row__meta">' +
          '<span><i class="fa-solid fa-hashtag" aria-hidden="true"></i>' + esc(report.ref) + '</span>' +
          '<span><i class="fa-solid fa-location-dot" aria-hidden="true"></i>' + esc(report.street) + ', ' + esc(report.zone) + '</span>' +
          (resident ? '<span><i class="fa-solid fa-user" aria-hidden="true"></i>' + esc(resident.name) + '</span>' : '') +
          '<span><i class="fa-regular fa-clock" aria-hidden="true"></i>' + ET.util.timeAgo(report.createdAt) + '</span>' +
        '</div>' +
        (report.description && opts.showDescription !== false
          ? '<p class="tiny muted" style="margin-top:7px;max-width:72ch">' + esc(report.description.slice(0, 180)) + (report.description.length > 180 ? '…' : '') + '</p>'
          : '') +
      '</div>' +
      '<div class="list-row__side">' +
        taskActions(report) +
        '<button type="button" class="btn btn--outline btn--xs" data-action="view-report" data-id="' + report.id + '">Details</button>' +
      '</div>' +
    '</div>';
  }

  function nextCollection(user) {
    return ET.reporting.nextForZone(user.zone);
  }

  /* ============================================================
     TODAY'S ROUTE
     ============================================================ */
  V.collector.dashboard = function (user) {
    var mine = assignedTo(user);
    var active = sortActive(mine.filter(function (r) { return r.status !== 'resolved'; }));
    var running = mine.filter(function (r) { return r.status === 'in_progress'; });
    var resolved = mine.filter(function (r) { return r.status === 'resolved'; });
    var todayKey = ET.util.dateKey(new Date());
    var doneToday = resolved.filter(function (r) { return ET.util.dateKey(r.updatedAt) === todayKey; });
    var next = nextCollection(user);
    var total = active.length + doneToday.length;
    var pct = total ? Math.round((doneToday.length / total) * 100) : 0;

    return '' +
    R.pageHead(
      ET.util.greeting() + ', ' + esc(user.name.split(' ')[0]) + ' 👋',
      (user.position || 'Collection crew') + ' · ' + esc(user.zone) + ' · ' +
        new Date().toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' }),
      '<button class="btn btn--outline btn--sm" data-action="republish-task-count"><i class="fa-solid fa-rotate" aria-hidden="true"></i> Refresh route</button>' +
      '<a class="btn btn--primary btn--sm" href="#/collector/map"><i class="fa-solid fa-map-location-dot" aria-hidden="true"></i> Route map</a>'
    ) +

    '<div class="grid grid--stats">' +
      R.statCard({ label: 'Assigned to me', value: active.length, icon: 'fa-clipboard-list', iconCls: 'stat-card__icon--amber', foot: 'Pending and in progress' }) +
      R.statCard({ label: 'In progress', value: running.length, icon: 'fa-truck-fast', iconCls: 'stat-card__icon--blue', foot: running.length ? 'Stop started, not finished' : 'No active stop' }) +
      R.statCard({ label: 'Completed today', value: doneToday.length, icon: 'fa-circle-check', foot: 'Marked collected today' }) +
      R.statCard({ label: 'All completed', value: resolved.length, icon: 'fa-award', iconCls: 'stat-card__icon--violet', foot: 'Since you joined the crew' }) +
    '</div>' +

    '<div class="grid grid--main mt-3">' +
      '<div class="stack">' +
        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-route" aria-hidden="true"></i> Today\'s stops</h3>' +
            '<span class="muted">' + active.length + ' remaining</span></div>' +
          '<div class="card__body card__body--tight">' +
            '<div class="row row--between" style="margin-bottom:14px">' +
              '<span class="small strong">Route progress</span>' +
              '<span class="tiny muted">' + doneToday.length + ' of ' + total + ' stops cleared</span>' +
            '</div>' +
            '<div class="progress"><span style="width:' + pct + '%"></span></div>' +
          '</div>' +
          (active.length
            ? '<div class="list">' + active.map(function (r) { return taskRow(r); }).join('') + '</div>'
            : '<div class="empty"><i class="fa-solid fa-circle-check" aria-hidden="true"></i>' +
              '<strong>Route complete</strong><p>No open stops are assigned to you. Check back after the barangay dispatches new reports.</p>' +
              '<a class="btn btn--outline btn--sm mt-2" href="#/collector/history">View completed stops</a></div>') +
        '</section>' +

        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-location-crosshairs" aria-hidden="true"></i> Your route</h3>' +
            '<a class="linklike" href="#/collector/map">Open full map</a></div>' +
          '<div class="card__body card__body--tight">' +
            '<div class="map map--sm" id="collectorMiniMap" aria-label="Map of your assigned stops"></div>' +
          '</div>' +
        '</section>' +
      '</div>' +

      '<div class="stack">' +
        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-regular fa-calendar" aria-hidden="true"></i> Next collection</h3></div>' +
          '<div class="card__body">' +
            (next
              ? '<div class="next-pickup">' +
                  '<span class="next-pickup__label">' + esc(next.zone) + '</span>' +
                  '<div class="next-pickup__date">' + ET.util.fmtDate(next.date + 'T00:00:00', { weekday: 'long', month: 'long', day: 'numeric' }) + '</div>' +
                  '<div class="next-pickup__time"><i class="fa-regular fa-clock" aria-hidden="true"></i>' +
                    ET.util.humanTime(next.startTime) + ' – ' + ET.util.humanTime(next.endTime) + '</div>' +
                  '<div class="next-pickup__tags"><span class="badge">' + esc(next.wasteType) + '</span></div>' +
                '</div>'
              : '<p class="small muted">No schedule published for your zone yet.</p>') +
          '</div>' +
        '</section>' +

        '<section class="card card--pad">' +
          '<h3 style="font-size:14px;margin-bottom:12px"><i class="fa-solid fa-circle-info" style="color:var(--green)" aria-hidden="true"></i> Field reminders</h3>' +
          '<div class="stack" style="gap:10px;font-size:12.5px;color:var(--muted)">' +
            '<span class="row" style="gap:9px;align-items:flex-start"><i class="fa-solid fa-camera" style="color:var(--green);margin-top:3px" aria-hidden="true"></i>Check the report photo and description before you leave the truck.</span>' +
            '<span class="row" style="gap:9px;align-items:flex-start"><i class="fa-solid fa-shield-halved" style="color:var(--green);margin-top:3px" aria-hidden="true"></i>Wear gloves when handling construction or medical waste.</span>' +
            '<span class="row" style="gap:9px;align-items:flex-start"><i class="fa-solid fa-check-double" style="color:var(--green);margin-top:3px" aria-hidden="true"></i>Mark a stop collected only after the area is verified clean.</span>' +
          '</div>' +
        '</section>' +

        '<section class="card card--pad">' +
          '<h3 style="font-size:14px;margin-bottom:12px"><i class="fa-solid fa-headset" style="color:var(--green)" aria-hidden="true"></i> Dispatch office</h3>' +
          '<div class="stack" style="gap:10px;font-size:12.5px;color:var(--muted)">' +
            '<span class="row" style="gap:9px"><i class="fa-solid fa-phone" style="color:var(--green)" aria-hidden="true"></i>(02) 8123-4567</span>' +
            '<span class="row" style="gap:9px"><i class="fa-solid fa-envelope" style="color:var(--green)" aria-hidden="true"></i>dispatch@ecotrack.ph</span>' +
          '</div>' +
        '</section>' +
      '</div>' +
    '</div>';
  };

  /* ============================================================
     ALL TASKS
     ============================================================ */
  V.collector.tasks = function (user) {
    var mine = assignedTo(user).sort(function (a, b) {
      var ar = a.status === 'resolved' ? 1 : 0;
      var br = b.status === 'resolved' ? 1 : 0;
      return (ar - br) || (new Date(b.updatedAt) - new Date(a.updatedAt));
    });
    var active = mine.filter(function (r) { return r.status !== 'resolved'; }).length;

    return '' +
    R.pageHead(
      'My tasks',
      'Every stop assigned to you, newest activity first.',
      '<a class="btn btn--primary btn--sm" href="#/collector/map"><i class="fa-solid fa-map-location-dot" aria-hidden="true"></i> Route map</a>'
    ) +
    '<section class="card">' +
      '<div class="card__head">' +
        '<h3><i class="fa-solid fa-clipboard-list" aria-hidden="true"></i> ' + mine.length + ' assigned stop' + (mine.length === 1 ? '' : 's') + '</h3>' +
        '<div class="tabs" aria-label="Filter by status" data-filter-group="status">' +
          '<button type="button" class="tab active" data-filter="status" data-value="all">All</button>' +
          '<button type="button" class="tab" data-filter="status" data-value="pending">Pending</button>' +
          '<button type="button" class="tab" data-filter="status" data-value="in_progress">In progress</button>' +
          '<button type="button" class="tab" data-filter="status" data-value="resolved">Collected</button>' +
        '</div>' +
      '</div>' +
      (mine.length
        ? '<div class="list" data-filter-list>' + mine.map(function (r) { return taskRow(r); }).join('') + '</div>'
        : fs.empty('fa-clipboard-list', 'No tasks assigned yet', 'New stops appear here when the barangay dispatch office assigns them to you.')) +
    '</section>' +
    (active ? '<div class="summary-banner mt-3"><i class="fa-solid fa-truck-fast" aria-hidden="true"></i>' +
      '<span><strong>' + active + ' open stop' + (active === 1 ? '' : 's') + '.</strong> Mark each stop collected only after the area is clean.</span></div>' : '');
  };

  /* ============================================================
     ROUTE MAP
     ============================================================ */
  V.collector.map = function (user) {
    var mine = assignedTo(user);
    var active = mine.filter(function (r) { return r.status !== 'resolved'; });
    return '' +
    R.pageHead(
      'Route map',
      'Your assigned stops in ' + esc(user.zone) + '. Select a stop to see the exact location.',
      '<a class="btn btn--outline btn--sm" href="#/collector/tasks"><i class="fa-solid fa-clipboard-list" aria-hidden="true"></i> My tasks</a>'
    ) +
    '<div class="grid grid--main">' +
      '<section class="card">' +
        '<div class="card__head"><h3><i class="fa-solid fa-map-location-dot" aria-hidden="true"></i> Assigned stops</h3>' +
          '<span class="muted">' + active.length + ' open · ' + mine.length + ' total</span></div>' +
        '<div class="card__body card__body--tight">' +
          '<div class="map map--lg" id="collectorMap" aria-label="Map of your assigned collection stops"></div>' +
          '<div class="pill-row mt-2">' +
            '<span class="badge badge--pending"><i class="fa-solid fa-circle" aria-hidden="true"></i>Pending</span>' +
            '<span class="badge badge--progress"><i class="fa-solid fa-circle" aria-hidden="true"></i>In progress</span>' +
            '<span class="badge badge--resolved"><i class="fa-solid fa-circle" aria-hidden="true"></i>Collected</span>' +
            '<span class="badge badge--dark"><i class="fa-solid fa-warehouse" aria-hidden="true"></i>Depot</span>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<div class="stack">' +
        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-list-check" aria-hidden="true"></i> Stop list</h3></div>' +
          (mine.length
            ? '<div class="list">' + mine.map(function (r) {
                return '<button type="button" class="list-row" data-action="fly-report" data-id="' + r.id + '" style="width:100%;text-align:left">' +
                  '<span class="list-row__media"><i class="fa-solid ' + fs.categoryIcon(r.category) + '" aria-hidden="true"></i></span>' +
                  '<div class="list-row__body">' +
                    '<div class="list-row__title"><strong>' + esc(r.title) + '</strong>' + fs.badge(r.status) + '</div>' +
                    '<div class="list-row__meta"><span>' + esc(r.street) + '</span>' +
                      '<span>' + ET.util.timeAgo(r.createdAt) + '</span></div>' +
                  '</div></button>';
              }).join('') + '</div>'
            : fs.empty('fa-map', 'No stops assigned', 'Your route will appear here once reports are assigned to you.')) +
        '</section>' +
        '<section class="card card--pad">' +
          '<h3 style="font-size:14px;margin-bottom:10px"><i class="fa-solid fa-location-dot" style="color:var(--green)" aria-hidden="true"></i> Depot</h3>' +
          '<p class="small muted" style="line-height:1.65">All routes start and end at the <strong>' + esc(ET.DEPOT.name) + '</strong>. Segregate collected waste before unloading.</p>' +
        '</section>' +
      '</div>' +
    '</div>';
  };

  /* ============================================================
     HISTORY
     ============================================================ */
  V.collector.history = function (user) {
    var done = assignedTo(user)
      .filter(function (r) { return r.status === 'resolved'; })
      .sort(function (a, b) { return new Date(b.updatedAt) - new Date(a.updatedAt); });

    return '' +
    R.pageHead(
      'Completed stops',
      'Every collection you have verified and marked resolved.',
      '<a class="btn btn--outline btn--sm" href="#/collector/tasks"><i class="fa-solid fa-clipboard-list" aria-hidden="true"></i> Open tasks</a>'
    ) +
    '<section class="card">' +
      '<div class="card__head"><h3><i class="fa-solid fa-circle-check" aria-hidden="true"></i> ' + done.length + ' completed stop' + (done.length === 1 ? '' : 's') + '</h3>' +
        '<span class="muted">Most recent first</span></div>' +
      (done.length
        ? '<div class="list">' + done.map(function (r) {
            return '<div class="list-row">' +
              '<span class="list-row__media" style="background:#dcfce7;border-color:#bbf7d0;color:#15803d">' +
                '<i class="fa-solid fa-check" aria-hidden="true"></i></span>' +
              '<div class="list-row__body">' +
                '<div class="list-row__title"><strong>' + esc(r.title) + '</strong>' +
                  '<span class="badge badge--resolved"><i class="fa-solid fa-circle-check" aria-hidden="true"></i>Collected</span></div>' +
                '<div class="list-row__meta">' +
                  '<span><i class="fa-solid fa-hashtag" aria-hidden="true"></i>' + esc(r.ref) + '</span>' +
                  '<span><i class="fa-solid fa-location-dot" aria-hidden="true"></i>' + esc(r.street) + '</span>' +
                  '<span><i class="fa-solid fa-layer-group" aria-hidden="true"></i>' + esc(r.category) + '</span>' +
                  '<span><i class="fa-regular fa-clock" aria-hidden="true"></i>' + ET.util.fmtDate(r.updatedAt) + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="list-row__side">' +
                '<button type="button" class="btn btn--outline btn--xs" data-action="view-report" data-id="' + r.id + '">Details</button>' +
              '</div>' +
            '</div>';
          }).join('') + '</div>'
        : fs.empty('fa-award', 'No completed stops yet', 'Stops you mark collected will be listed here with the date and reference number.')) +
    '</section>';
  };
})();
