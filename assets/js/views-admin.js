/* ============================================================
   EcoTrack — barangay official views
   Overview, report triage, schedule management, live map,
   announcements and collection crew.
   ============================================================ */
(function () {
  'use strict';

  var ET = window.ET;
  var esc = ET.util.esc;
  var fs = ET.ui;
  var R = ET.viewsHelpers;
  var V = ET.views;

  V.admin = {};

  var PRIORITY_RANK = { high: 0, normal: 1, low: 2 };

  function priorityBadge(priority) {
    if (priority === 'high') return '<span class="badge badge--pending"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>High priority</span>';
    if (priority === 'low') return '<span class="badge badge--muted">Low priority</span>';
    return '<span class="badge badge--muted">Normal priority</span>';
  }

  function sortReports(list) {
    return list.slice().sort(function (a, b) {
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }

  function statusOptions(selected) {
    return Object.keys(ET.STATUS).map(function (key) {
      return '<option value="' + key + '"' + (selected === key ? ' selected' : '') + '>' +
        esc(ET.STATUS[key].label) + '</option>';
    }).join('');
  }

  function categoryOptions(selected) {
    return ET.CATEGORIES.map(function (c) {
      return '<option value="' + esc(c) + '"' + (selected === c ? ' selected' : '') + '>' + esc(c) + '</option>';
    }).join('');
  }

  function zoneOptions(selected) {
    return ET.ZONES.map(function (z) {
      return '<option value="' + esc(z) + '"' + (selected === z ? ' selected' : '') + '>' + esc(z) + '</option>';
    }).join('');
  }

  function collectorName(id) {
    if (!id) return 'Unassigned';
    var user = ET.store.users.find(id);
    return user ? user.name : 'Unassigned';
  }

  /* ============================================================
     OVERVIEW
     ============================================================ */
  V.admin.dashboard = function (user) {
    var stats = ET.reporting.stats();
    var reports = ET.store.reports.all();
    var collectors = ET.store.users.all().filter(function (u) { return u.role === 'collector'; });
    var pending = reports.filter(function (r) { return r.status === 'pending'; });
    var inProgress = reports.filter(function (r) { return r.status === 'in_progress'; });
    var weekTotal = stats.days.reduce(function (sum, d) { return sum + d.count; }, 0);

    var urgent = pending.slice().sort(function (a, b) {
      return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) ||
        (new Date(a.createdAt) - new Date(b.createdAt));
    }).slice(0, 5);

    var activity = [];
    reports.forEach(function (r) {
      (r.history || []).forEach(function (h) {
        activity.push({ report: r, entry: h });
      });
    });
    activity.sort(function (a, b) { return new Date(b.entry.at) - new Date(a.entry.at); });
    activity = activity.slice(0, 7);

    var zones = ET.ZONES.map(function (zone) {
      var inZone = reports.filter(function (r) { return r.zone === zone; });
      var resolved = inZone.filter(function (r) { return r.status === 'resolved'; }).length;
      return {
        name: zone,
        total: inZone.length,
        open: inZone.length - resolved,
        pct: inZone.length ? Math.round((resolved / inZone.length) * 100) : 0
      };
    });

    var crews = collectors.map(function (c) {
      var active = reports.filter(function (r) {
        return r.assignedTo === c.id && r.status !== 'resolved';
      });
      var running = active.filter(function (r) { return r.status === 'in_progress'; }).length;
      return { user: c, active: active.length, running: running };
    }).sort(function (a, b) { return b.active - a.active; });

    return '' +
    R.pageHead(
      'Barangay overview',
      'Everything happening in Naga City today, ' +
        new Date().toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' }) + '.',
      '<button class="btn btn--outline btn--sm" data-action="new-schedule"><i class="fa-regular fa-calendar-plus" aria-hidden="true"></i> New schedule</button>' +
      '<a class="btn btn--primary btn--sm" href="#/admin/reports"><i class="fa-solid fa-list-check" aria-hidden="true"></i> Review reports</a>'
    ) +

    '<div class="grid grid--stats">' +
      R.statCard({
        label: 'Total reports', value: stats.total, icon: 'fa-file-lines',
        foot: '<span class="up">' + weekTotal + '</span> submitted in the last 7 days'
      }) +
      R.statCard({
        label: 'Pending review', value: stats.byStatus.pending, icon: 'fa-clock', iconCls: 'stat-card__icon--amber',
        foot: urgent.length ? 'Oldest: ' + ET.util.timeAgo(urgent[0].createdAt) : 'Queue is clear'
      }) +
      R.statCard({
        label: 'In progress', value: stats.byStatus.in_progress, icon: 'fa-truck-fast', iconCls: 'stat-card__icon--blue',
        foot: crews.reduce(function (n, c) { return n + c.running; }, 0) + ' active stops on route'
      }) +
      R.statCard({
        label: 'Resolved', value: stats.byStatus.resolved, icon: 'fa-circle-check',
        foot: '<span class="up">' + stats.resolvedRate + '%</span> resolution rate · avg ' + stats.avgResolveHours.toFixed(1) + 'h'
      }) +
    '</div>' +

    '<div class="grid grid--main mt-3">' +
      '<div class="stack">' +
        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-chart-column" aria-hidden="true"></i> Reports this week</h3>' +
            '<span class="muted">Last 7 days</span></div>' +
          '<div class="card__body"><div class="chart" id="reportChart"></div>' +
            '<div class="chart__legend"><span><i style="background:#228B22"></i>Reports submitted</span></div>' +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> Needs attention</h3>' +
            '<a class="linklike" href="#/admin/reports">Open queue</a></div>' +
          (urgent.length
            ? '<div class="list">' + urgent.map(function (r) { return R.reportRow(r, { showResident: true }); }).join('') + '</div>'
            : fs.empty('fa-circle-check', 'Queue is clear', 'No reports are waiting for review right now.')) +
        '</section>' +

        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i> Recent activity</h3></div>' +
          '<div class="card__body">' +
            '<div class="timeline">' +
              activity.map(function (a) {
                return '<div class="tl-item tl-item--done">' +
                  '<strong>' + esc(a.entry.note || (ET.STATUS[a.entry.status] || {}).label || 'Status updated') + '</strong>' +
                  '<span>' + esc(a.report.ref) + ' · ' + esc(a.report.title) + '</span>' +
                  '<time>' + ET.util.timeAgo(a.entry.at) + ' · ' + esc(a.entry.by || 'System') + '</time>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>' +

      '<div class="stack">' +
        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-chart-pie" aria-hidden="true"></i> By waste category</h3></div>' +
          '<div class="card__body"><div class="chart" id="categoryChart"></div></div>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-layer-group" aria-hidden="true"></i> Zone snapshot</h3></div>' +
          '<div class="card__body" style="display:grid;gap:16px">' +
            zones.map(function (z) {
              return '<div>' +
                '<div class="row row--between" style="margin-bottom:6px">' +
                  '<span class="small strong">' + esc(z.name) + '</span>' +
                  '<span class="tiny muted">' + z.open + ' open · ' + z.pct + '% resolved</span>' +
                '</div>' +
                '<div class="progress"><span style="width:' + z.pct + '%"></span></div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-truck" aria-hidden="true"></i> Collection crews</h3>' +
            '<a class="linklike" href="#/admin/collectors">Manage</a></div>' +
          (crews.length
            ? '<div class="list">' + crews.map(function (c) {
                return '<div class="list-row" style="padding:13px 18px">' +
                  '<span class="list-row__media" style="width:38px;height:38px;border-radius:10px">' +
                    fs.avatar(c.user.name, 'avatar--sm') + '</span>' +
                  '<div class="list-row__body">' +
                    '<div class="list-row__title"><strong>' + esc(c.user.name) + '</strong>' +
                      (c.running ? '<span class="badge badge--progress">On route</span>' : '<span class="badge">Available</span>') +
                    '</div>' +
                    '<div class="list-row__meta"><span>' + esc(c.user.zone) + '</span>' +
                      '<span>' + c.active + ' active task' + (c.active === 1 ? '' : 's') + '</span></div>' +
                  '</div>' +
                '</div>';
              }).join('') + '</div>'
            : fs.empty('fa-users', 'No collectors yet', 'Add collection crew accounts to assign reports.')) +
        '</section>' +
      '</div>' +
    '</div>';
  };

  /* ============================================================
     REPORTS TABLE
     ============================================================ */
  V.admin.reports = function () {
    var reports = sortReports(ET.store.reports.all());
    var pendingCount = reports.filter(function (r) { return r.status === 'pending'; }).length;

    return '' +
    R.pageHead(
      'Waste reports',
      'Review, assign and resolve every report submitted by residents.',
      '<button class="btn btn--outline btn--sm" data-action="export-reports"><i class="fa-solid fa-download" aria-hidden="true"></i> Export CSV</button>' +
      '<a class="btn btn--primary btn--sm" href="#/admin/map"><i class="fa-solid fa-map-location-dot" aria-hidden="true"></i> Live map</a>'
    ) +
    (pendingCount ? '<div class="summary-banner" style="margin-bottom:16px"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>' +
      '<span><strong>' + pendingCount + ' report' + (pendingCount === 1 ? '' : 's') + '</strong> waiting for review. Assign a crew or update the status to keep residents informed.</span></div>' : '') +

    '<div class="filter-bar">' +
      '<div class="search-wrap"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>' +
        '<input class="input" id="adminSearch" type="search" placeholder="Search title, reference, street or resident" aria-label="Search reports" />' +
      '</div>' +
      '<select class="select" id="adminStatusFilter" aria-label="Filter by status">' +
        '<option value="all">All statuses</option>' +
        '<option value="pending">Pending</option>' +
        '<option value="in_progress">In progress</option>' +
        '<option value="resolved">Resolved</option>' +
      '</select>' +
      '<select class="select" id="adminCategoryFilter" aria-label="Filter by category">' +
        '<option value="all">All categories</option>' + categoryOptions() +
      '</select>' +
      '<select class="select" id="adminZoneFilter" aria-label="Filter by zone">' +
        '<option value="all">All zones</option>' + zoneOptions() +
      '</select>' +
    '</div>' +

    '<section class="card">' +
      '<div class="card__head"><h3><i class="fa-solid fa-list-check" aria-hidden="true"></i> Report queue</h3>' +
        '<span class="muted" id="adminReportCount">' + reports.length + ' reports</span></div>' +
      '<div class="table-wrap">' +
        '<table class="table">' +
          '<thead><tr>' +
            '<th>Report</th><th>Location</th><th>Resident</th><th>Submitted</th>' +
            '<th>Status</th><th>Set status</th><th style="text-align:right">Actions</th>' +
          '</tr></thead>' +
          '<tbody id="adminReportRows">' +
            reports.map(function (r) {
              var resident = r.residentId ? ET.store.users.find(r.residentId) : null;
              return '<tr data-report-row data-status="' + r.status + '"' +
                ' data-category="' + esc(r.category) + '" data-zone="' + esc(r.zone) + '"' +
                ' data-search="' + esc((r.title + ' ' + r.ref + ' ' + r.street + ' ' + r.zone + ' ' + (resident ? resident.name : '')).toLowerCase()) + '">' +
                '<td><div class="cell-title">' + R.reportThumb(r) +
                  '<div><strong>' + esc(r.title) + '</strong>' +
                  '<span>' + esc(r.ref) + ' · ' + esc(r.category) + '</span></div></div></td>' +
                '<td><span class="small">' + esc(r.street) + '</span><br>' +
                  '<span class="tiny muted">' + esc(r.zone) + '</span></td>' +
                '<td><span class="small">' + (resident ? esc(resident.name) : '—') + '</span><br>' +
                  '<span class="tiny muted">' + esc(collectorName(r.assignedTo)) + '</span></td>' +
                '<td class="nowrap"><span class="tiny muted">' + ET.util.fmtDate(r.createdAt) + '</span></td>' +
                '<td>' + fs.badge(r.status) + '</td>' +
                '<td><select class="status-select" data-status-select data-id="' + r.id + '" aria-label="Change status for ' + esc(r.ref) + '">' +
                  statusOptions(r.status) + '</select></td>' +
                '<td><div class="cell-actions">' +
                  '<button type="button" class="btn btn--outline btn--xs" data-action="assign-report" data-id="' + r.id + '" title="Assign crew">' +
                    '<i class="fa-solid fa-user-plus" aria-hidden="true"></i></button>' +
                  '<button type="button" class="btn btn--outline btn--xs" data-action="view-report" data-id="' + r.id + '">View</button>' +
                  '<button type="button" class="btn btn--ghost btn--xs" data-action="delete-report" data-id="' + r.id + '" aria-label="Delete ' + esc(r.ref) + '">' +
                    '<i class="fa-solid fa-trash-can" aria-hidden="true"></i></button>' +
                '</div></td>' +
              '</tr>';
            }).join('') +
          '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="empty" id="adminReportsEmpty" hidden>' +
        '<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>' +
        '<strong>No reports match those filters</strong>' +
        '<p>Try a different status, category or search term.</p>' +
      '</div>' +
    '</section>';
  };

  /* ============================================================
     SCHEDULE MANAGEMENT
     ============================================================ */
  V.admin.schedule = function () {
    var today = ET.util.dateKey(new Date());
    var list = ET.store.schedules.all()
      .filter(function (s) { return s.date >= today; })
      .sort(function (a, b) { return (a.date + a.startTime).localeCompare(b.date + b.startTime); });
    var special = list.filter(function (s) { return s.wasteType === 'Special Collection'; }).length;

    return '' +
    R.pageHead(
      'Collection schedule',
      'Publish pickup days per zone, then notify residents in one tap.',
      '<button class="btn btn--outline btn--sm" data-action="new-schedule"><i class="fa-regular fa-calendar-plus" aria-hidden="true"></i> Add schedule</button>' +
      '<button class="btn btn--primary btn--sm" data-action="notify-all"><i class="fa-solid fa-bell" aria-hidden="true"></i> Notify residents</button>'
    ) +
    '<div class="summary-banner" style="margin-bottom:16px">' +
      '<i class="fa-solid fa-calendar-check" aria-hidden="true"></i>' +
      '<span><strong>' + list.length + ' upcoming collection' + (list.length === 1 ? '' : 's') + '</strong> in the next three weeks · ' +
        special + ' special collection' + (special === 1 ? '' : 's') + '.</span>' +
    '</div>' +
    '<section class="card">' +
      '<div class="card__head">' +
        '<h3><i class="fa-regular fa-calendar" aria-hidden="true"></i> Upcoming collections</h3>' +
        '<div class="tabs" aria-label="Filter by waste type" data-filter-group="type">' +
          '<button type="button" class="tab active" data-filter="type" data-value="all">All</button>' +
          '<button type="button" class="tab" data-filter="type" data-value="Biodegradable">Biodegradable</button>' +
          '<button type="button" class="tab" data-filter="type" data-value="Non-biodegradable">Non-bio</button>' +
          '<button type="button" class="tab" data-filter="type" data-value="Special Collection">Special</button>' +
        '</div>' +
      '</div>' +
      (list.length
        ? '<div class="list" data-filter-list>' + list.map(function (s) {
            return R.schedRow(s, {
              actions:
                '<button type="button" class="btn btn--ghost btn--xs" data-action="notify-schedule" data-id="' + s.id + '" title="Notify residents in this zone">' +
                  '<i class="fa-solid fa-bell" aria-hidden="true"></i></button>' +
                '<button type="button" class="btn btn--outline btn--xs" data-action="edit-schedule" data-id="' + s.id + '">Edit</button>' +
                '<button type="button" class="btn btn--ghost btn--xs" data-action="delete-schedule" data-id="' + s.id + '" aria-label="Delete schedule">' +
                  '<i class="fa-solid fa-trash-can" aria-hidden="true"></i></button>'
            });
          }).join('') + '</div>'
        : fs.empty('fa-calendar-xmark', 'No upcoming schedules', 'Add a collection day so residents know when to put their bins out.')) +
    '</section>';
  };

  /* ============================================================
     LIVE MAP
     ============================================================ */
  V.admin.map = function () {
    var reports = sortReports(ET.store.reports.all());
    var open = reports.filter(function (r) { return r.status !== 'resolved'; });

    return '' +
    R.pageHead(
      'Live map',
      'Monitor every open report across the barangay and dispatch the nearest crew.',
      '<button class="btn btn--outline btn--sm" data-action="new-schedule"><i class="fa-regular fa-calendar-plus" aria-hidden="true"></i> New schedule</button>' +
      '<a class="btn btn--primary btn--sm" href="#/admin/reports"><i class="fa-solid fa-list-check" aria-hidden="true"></i> Report queue</a>'
    ) +
    '<div class="grid grid--main">' +
      '<section class="card">' +
        '<div class="card__head"><h3><i class="fa-solid fa-map-location-dot" aria-hidden="true"></i> Naga City</h3>' +
          '<div class="row" style="gap:8px">' +
            '<select class="select" id="adminMapStatus" aria-label="Filter map by status" style="width:auto;padding:7px 30px 7px 11px;font-size:12px">' +
              '<option value="all">All reports</option>' +
              '<option value="pending">Pending only</option>' +
              '<option value="in_progress">In progress only</option>' +
              '<option value="resolved">Resolved only</option>' +
            '</select>' +
            '<span class="muted tiny" id="adminMapCount">' + open.length + ' open</span>' +
          '</div>' +
        '</div>' +
        '<div class="card__body card__body--tight">' +
          '<div class="map map--lg" id="adminMap" aria-label="Live map of all waste reports"></div>' +
          '<div class="pill-row mt-2">' +
            '<span class="badge badge--pending"><i class="fa-solid fa-circle" aria-hidden="true"></i>Pending</span>' +
            '<span class="badge badge--progress"><i class="fa-solid fa-circle" aria-hidden="true"></i>In progress</span>' +
            '<span class="badge badge--resolved"><i class="fa-solid fa-circle" aria-hidden="true"></i>Resolved</span>' +
            '<span class="badge badge--dark"><i class="fa-solid fa-warehouse" aria-hidden="true"></i>Depot</span>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<div class="stack">' +
        '<section class="card">' +
          '<div class="card__head"><h3><i class="fa-solid fa-location-crosshairs" aria-hidden="true"></i> Open reports</h3>' +
            '<span class="muted">' + open.length + '</span></div>' +
          (open.length
            ? '<div class="list">' + open.map(function (r) {
                return '<button type="button" class="list-row" data-action="fly-report" data-id="' + r.id + '" style="width:100%;text-align:left">' +
                  '<span class="list-row__media">' + R.reportThumb(r) + '</span>' +
                  '<div class="list-row__body">' +
                    '<div class="list-row__title"><strong>' + esc(r.title) + '</strong>' + fs.badge(r.status) + '</div>' +
                    '<div class="list-row__meta"><span>' + esc(r.street) + '</span>' +
                      '<span>' + esc(r.zone) + '</span>' +
                      '<span>' + ET.util.timeAgo(r.createdAt) + '</span></div>' +
                  '</div></button>';
              }).join('') + '</div>'
            : fs.empty('fa-circle-check', 'Nothing open', 'All reports have been resolved. Great work!')) +
        '</section>' +
        '<section class="card card--pad">' +
          '<h3 style="font-size:14px;margin-bottom:10px"><i class="fa-solid fa-bolt" style="color:var(--green)" aria-hidden="true"></i> Dispatch tips</h3>' +
          '<div class="stack" style="gap:10px;font-size:12.5px;color:var(--muted)">' +
            '<span class="row" style="gap:9px;align-items:flex-start"><i class="fa-solid fa-route" style="color:var(--green);margin-top:3px" aria-hidden="true"></i>Assign stops in the same zone to one truck to save fuel.</span>' +
            '<span class="row" style="gap:9px;align-items:flex-start"><i class="fa-solid fa-camera" style="color:var(--green);margin-top:3px" aria-hidden="true"></i>Check the photo before dispatching bulky or hazardous waste.</span>' +
            '<span class="row" style="gap:9px;align-items:flex-start"><i class="fa-solid fa-bell" style="color:var(--green);margin-top:3px" aria-hidden="true"></i>Residents are notified automatically when status changes.</span>' +
          '</div>' +
        '</section>' +
      '</div>' +
    '</div>';
  };

  /* ============================================================
     ANNOUNCEMENTS
     ============================================================ */
  V.admin.announcements = function () {
    var list = ET.store.announcements.all().sort(function (a, b) {
      return (b.pinned - a.pinned) || (new Date(b.createdAt) - new Date(a.createdAt));
    });

    return '' +
    R.pageHead(
      'Announcements',
      'Post barangay-wide updates. Pinned announcements stay at the top for residents.',
      '<button class="btn btn--primary btn--sm" data-action="new-announcement"><i class="fa-solid fa-plus" aria-hidden="true"></i> New announcement</button>'
    ) +
    (list.length
      ? '<div class="stack">' + list.map(function (a) {
          return R.announcementCard(a, {
            actions:
              '<button type="button" class="btn btn--outline btn--xs" data-action="edit-announcement" data-id="' + a.id + '">Edit</button>' +
              '<button type="button" class="btn btn--ghost btn--xs" data-action="delete-announcement" data-id="' + a.id + '" aria-label="Delete announcement">' +
                '<i class="fa-solid fa-trash-can" aria-hidden="true"></i></button>'
          });
        }).join('') + '</div>'
      : '<div class="card">' + fs.empty('fa-bullhorn', 'No announcements yet', 'Post a schedule change, program or reminder for residents.') + '</div>');
  };

  /* ============================================================
     COLLECTION CREW
     ============================================================ */
  V.admin.collectors = function () {
    var users = ET.store.users.all();
    var reports = ET.store.reports.all();
    var collectors = users.filter(function (u) { return u.role === 'collector'; });
    var todayKey = ET.util.dateKey(new Date());

    var rows = collectors.map(function (c) {
      var assigned = reports.filter(function (r) { return r.assignedTo === c.id; });
      var active = assigned.filter(function (r) { return r.status !== 'resolved'; });
      var running = active.filter(function (r) { return r.status === 'in_progress'; }).length;
      var doneToday = assigned.filter(function (r) {
        return r.status === 'resolved' && ET.util.dateKey(r.updatedAt) === todayKey;
      }).length;
      return { user: c, active: active.length, running: running, done: doneToday, total: assigned.length };
    });

    var activeTasks = reports.filter(function (r) { return r.assignedTo && r.status !== 'resolved'; }).length;
    var onRoute = rows.filter(function (r) { return r.running > 0; }).length;

    return '' +
    R.pageHead(
      'Collection crew',
      'Workload, zones and completed stops for every truck.',
      '<button class="btn btn--outline btn--sm" data-action="new-schedule"><i class="fa-regular fa-calendar-plus" aria-hidden="true"></i> New schedule</button>'
    ) +
    '<div class="grid grid--stats">' +
      R.statCard({ label: 'Collectors', value: collectors.length, icon: 'fa-truck', foot: 'Registered crew accounts' }) +
      R.statCard({ label: 'On route now', value: onRoute, icon: 'fa-route', iconCls: 'stat-card__icon--blue', foot: 'Crews with an active stop' }) +
      R.statCard({ label: 'Assigned tasks', value: activeTasks, icon: 'fa-clipboard-list', iconCls: 'stat-card__icon--amber', foot: 'Pending and in progress' }) +
      R.statCard({ label: 'Completed today', value: rows.reduce(function (n, r) { return n + r.done; }, 0), icon: 'fa-circle-check', foot: 'Marked resolved by crews' }) +
    '</div>' +

    '<section class="card mt-3">' +
      '<div class="card__head"><h3><i class="fa-solid fa-users-gear" aria-hidden="true"></i> Crew roster</h3>' +
        '<span class="muted">' + collectors.length + ' collectors</span></div>' +
      '<div class="table-wrap">' +
        '<table class="table">' +
          '<thead><tr><th>Collector</th><th>Zone</th><th>Active tasks</th><th>Completed today</th><th>Status</th><th style="text-align:right">Actions</th></tr></thead>' +
          '<tbody>' +
            rows.map(function (r) {
              return '<tr>' +
                '<td><div class="cell-title">' + fs.avatar(r.user.name, 'avatar--sm') +
                  '<div><strong>' + esc(r.user.name) + '</strong><span>' + esc(r.user.username || '') + '</span></div></div></td>' +
                '<td><span class="small">' + esc(r.user.zone) + '</span></td>' +
                '<td><span class="badge ' + (r.active ? 'badge--progress' : 'badge--muted') + '">' + r.active + ' open</span></td>' +
                '<td><span class="small">' + r.done + ' stop' + (r.done === 1 ? '' : 's') + '</span></td>' +
                '<td>' + (r.running ? '<span class="badge badge--progress"><i class="fa-solid fa-truck-fast" aria-hidden="true"></i>On route</span>'
                  : '<span class="badge badge--resolved"><i class="fa-solid fa-circle-check" aria-hidden="true"></i>Available</span>') + '</td>' +
                '<td><div class="cell-actions">' +
                  '<button type="button" class="btn btn--outline btn--xs" data-action="view-collector" data-id="' + r.user.id + '">View tasks</button>' +
                '</div></td>' +
              '</tr>';
            }).join('') +
          '</tbody>' +
        '</table>' +
      '</div>' +
      (collectors.length ? '' : fs.empty('fa-users', 'No collectors registered', 'Create a collector account from the registration page.')) +
    '</section>';
  };

  /* ============================================================
     SHARED REPORT DETAIL (used by the app router)
     ============================================================ */
  V.reportDetail = function (report) {
    if (!report) return '';
    var resident = report.residentId ? ET.store.users.find(report.residentId) : null;
    var history = (report.history || []).slice().sort(function (a, b) {
      return new Date(a.at) - new Date(b.at);
    });

    return '' +
    '<div class="detail-grid">' +
      '<div class="detail-hero">' +
        '<span class="list-row__media" style="width:52px;height:52px;border-radius:14px">' + R.reportThumb(report) + '</span>' +
        '<div style="min-width:0">' +
          '<div class="pill-row" style="margin-bottom:7px">' +
            fs.badge(report.status) + priorityBadge(report.priority) +
            '<span class="badge badge--muted">' + esc(report.category) + '</span>' +
          '</div>' +
          '<h3>' + esc(report.title) + '</h3>' +
          '<p class="small muted" style="margin-top:3px">' + esc(report.ref) + ' · submitted ' + ET.util.timeAgo(report.createdAt) + '</p>' +
        '</div>' +
      '</div>' +

      (report.photo ? '<div class="detail-photo"><img src="' + report.photo + '" alt="Photo evidence for ' + esc(report.ref) + '" /></div>' : '') +

      '<p style="font-size:13px;line-height:1.7;color:var(--text)">' + esc(report.description) + '</p>' +

      '<dl class="kv">' +
        '<dt>Reference</dt><dd>' + esc(report.ref) + '</dd>' +
        '<dt>Location</dt><dd>' + esc(report.street) + ', ' + esc(report.zone) + '</dd>' +
        '<dt>Coordinates</dt><dd>' + Number(report.lat).toFixed(5) + ', ' + Number(report.lng).toFixed(5) + '</dd>' +
        '<dt>Reported by</dt><dd>' + (resident ? esc(resident.name) : 'Resident') + '</dd>' +
        '<dt>Assigned crew</dt><dd>' + esc(collectorName(report.assignedTo)) + '</dd>' +
        '<dt>Last update</dt><dd>' + ET.util.fmtDateTime(report.updatedAt) + '</dd>' +
      '</dl>' +

      '<div>' +
        '<h4 style="font-size:12.5px;margin-bottom:12px"><i class="fa-solid fa-timeline" style="color:var(--green);margin-right:6px" aria-hidden="true"></i>Progress</h4>' +
        '<div class="timeline">' +
          history.map(function (h, i) {
            var cls = i === history.length - 1 ? 'tl-item--active' : 'tl-item--done';
            return '<div class="tl-item ' + cls + '">' +
              '<strong>' + esc((ET.STATUS[h.status] || {}).label || h.status) + '</strong>' +
              '<span>' + esc(h.note || '') + '</span>' +
              '<time>' + ET.util.fmtDateTime(h.at) + ' · ' + esc(h.by || 'System') + '</time>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>' +

      '<div id="detailMap" class="map map--sm" aria-label="Location of ' + esc(report.ref) + '"></div>' +
    '</div>';
  };
})();
