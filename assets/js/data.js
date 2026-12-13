/* ============================================================
   EcoTrack — data layer
   Local-first demo store: users, reports, schedules,
   announcements and notifications persisted in localStorage.
   ============================================================ */
(function () {
  'use strict';

  var ET = window.ET = window.ET || {};

  /* ---------------- constants ---------------- */
  ET.CENTER = { lat: 13.6218, lng: 123.1948 };
  ET.DEPOT = { lat: 13.6210, lng: 123.1933, name: 'Naga City Hall Depot' };
  ET.ZONES = ['Zone 1 - Concepcion Pequeña', 'Zone 2 - Tabuco', 'Zone 3 - Tinago'];
  ET.STREETS = {
    'Zone 1 - Concepcion Pequeña': ['Panganiban Drive', 'San Felipe St.', 'Concepcion Pequeña Rd.', 'Plaza Quezon'],
    'Zone 2 - Tabuco': ['Igualdad St.', 'P. Burgos St.', 'Tabuco Rd.', 'San Francisco St.'],
    'Zone 3 - Tinago': ['Peñafrancia Ave.', 'Barlin St.', 'Tinago Rd.', 'Naga River Rd.']
  };
  ET.CITY = 'Naga City';
  ET.PROVINCE = 'Camarines Sur';
  ET.CATEGORIES = ['Household Waste', 'Plastic Waste', 'Food Waste', 'Construction Waste', 'Other'];
  ET.WASTE_TYPES = ['Biodegradable', 'Non-biodegradable', 'Special Collection'];
  ET.STATUS = {
    pending: { label: 'Pending', cls: 'badge--pending', color: '#d97706', icon: 'fa-clock' },
    in_progress: { label: 'In Progress', cls: 'badge--progress', color: '#2563eb', icon: 'fa-truck-fast' },
    resolved: { label: 'Resolved', cls: 'badge--resolved', color: '#16a34a', icon: 'fa-circle-check' }
  };
  ET.PRIORITIES = { low: 'Low', normal: 'Normal', high: 'High' };
  ET.ROLES = {
    resident: { label: 'Resident', icon: 'fa-house-user' },
    admin: { label: 'Barangay Official', icon: 'fa-user-tie' },
    collector: { label: 'Garbage Collector', icon: 'fa-truck' }
  };

  /* ---------------- utils ---------------- */
  var util = ET.util = {
    uid: function (prefix) {
      return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    },
    esc: function (str) {
      return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
      });
    },
    pad: function (n) { return String(n).padStart(2, '0'); },
    dateKey: function (d) {
      d = d instanceof Date ? d : new Date(d);
      return d.getFullYear() + '-' + util.pad(d.getMonth() + 1) + '-' + util.pad(d.getDate());
    },
    addDays: function (d, n) {
      var copy = new Date(d.getTime());
      copy.setDate(copy.getDate() + n);
      return copy;
    },
    startOfDay: function (d) {
      var copy = new Date(d.getTime());
      copy.setHours(0, 0, 0, 0);
      return copy;
    },
    fmtDate: function (value, opts) {
      if (!value) return '—';
      var d = value instanceof Date ? value : new Date(value);
      if (isNaN(d)) return '—';
      return d.toLocaleDateString('en-PH', opts || { month: 'short', day: 'numeric', year: 'numeric' });
    },
    fmtDay: function (value) {
      var d = value instanceof Date ? value : new Date(value);
      return { num: d.getDate(), mon: d.toLocaleDateString('en-PH', { month: 'short' }) };
    },
    fmtDateTime: function (value) {
      var d = value instanceof Date ? value : new Date(value);
      if (isNaN(d)) return '—';
      return d.toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    },
    timeAgo: function (value) {
      var d = new Date(value).getTime();
      if (isNaN(d)) return '—';
      var diff = Math.max(0, Date.now() - d) / 1000;
      if (diff < 60) return 'just now';
      if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
      if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
      if (diff < 604800) return Math.floor(diff / 86400) + 'd ago';
      return util.fmtDate(value, { month: 'short', day: 'numeric' });
    },
    initials: function (name) {
      return String(name || '?').trim().split(/\s+/).slice(0, 2)
        .map(function (p) { return p.charAt(0).toUpperCase(); }).join('');
    },
    humanTime: function (t) {
      if (!t) return '';
      var parts = String(t).split(':');
      var h = parseInt(parts[0], 10);
      var m = parts[1] || '00';
      var suffix = h >= 12 ? 'PM' : 'AM';
      var hour = h % 12 || 12;
      return hour + ':' + m + ' ' + suffix;
    },
    greeting: function () {
      var h = new Date().getHours();
      if (h < 12) return 'Good morning';
      if (h < 18) return 'Good afternoon';
      return 'Good evening';
    },
    clamp: function (n, min, max) { return Math.min(max, Math.max(min, n)); },
    initialsColor: function (str) {
      var palette = ['#228B22', '#14532D', '#0f766e', '#15803d', '#3f6212', '#166534'];
      var sum = 0;
      for (var i = 0; i < String(str).length; i++) sum += str.charCodeAt(i);
      return palette[sum % palette.length];
    }
  };

  /* ---------------- storage ---------------- */
  var KEY = 'ecotrack.db.v3';

  function readStorage() {
    try {
      var raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function writeStorage(db) {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ---------------- seed ---------------- */
  function seed() {
    var now = new Date();
    var today = util.startOfDay(now);

    var users = [
      {
        id: 'u_admin', name: 'Ramon Dela Cruz', username: 'admin',
        password: 'demo1234', role: 'admin', zone: 'Zone 1 - Concepcion Pequeña',
        street: 'Plaza Quezon', phone: '0917 555 0101',
        position: 'Barangay Captain', createdAt: util.addDays(now, -120).toISOString()
      },
      {
        id: 'u_res', name: 'Maria Santos', username: 'resident',
        password: 'demo1234', role: 'resident', zone: 'Zone 1 - Concepcion Pequeña',
        street: 'Panganiban Drive', phone: '0917 555 0142',
        createdAt: util.addDays(now, -64).toISOString()
      },
      {
        id: 'u_col', name: 'Jose Bautista', username: 'collector',
        password: 'demo1234', role: 'collector', zone: 'Zone 1 - Concepcion Pequeña',
        street: 'San Felipe St.', phone: '0917 555 0188',
        position: 'Truck 01 - Driver', createdAt: util.addDays(now, -98).toISOString()
      },
      {
        id: 'u_col2', name: 'Danilo Reyes', username: 'danilo',
        password: 'demo1234', role: 'collector', zone: 'Zone 3 - Tinago',
        street: 'Barlin St.', phone: '0917 555 0199',
        position: 'Truck 02 - Driver', createdAt: util.addDays(now, -75).toISOString()
      },
      {
        id: 'u_res2', name: 'Ana Villanueva', username: 'ana',
        password: 'demo1234', role: 'resident', zone: 'Zone 2 - Tabuco',
        street: 'Igualdad St.', phone: '0917 555 0121',
        createdAt: util.addDays(now, -40).toISOString()
      },
      {
        id: 'u_res3', name: 'Pedro Lim', username: 'pedro',
        password: 'demo1234', role: 'resident', zone: 'Zone 3 - Tinago',
        street: 'Peñafrancia Ave.', phone: '0917 555 0137',
        createdAt: util.addDays(now, -22).toISOString()
      }
    ];

    var reports = [
      {
        id: 'r_01', ref: 'EC-2026-0001',
        title: 'Overflowing bins near Plaza Quezon',
        description: 'The public bins beside the plaza entrance have been full since Saturday. Trash is spilling onto the sidewalk and the smell is strong in the afternoon.',
        category: 'Plastic Waste', photo: null,
        lat: 13.6217, lng: 123.1945, street: 'Plaza Quezon', zone: 'Zone 1 - Concepcion Pequeña',
        status: 'pending', priority: 'high', residentId: 'u_res', assignedTo: null,
        createdAt: util.addDays(now, -1).toISOString(), updatedAt: util.addDays(now, -1).toISOString(),
        history: [{ status: 'pending', at: util.addDays(now, -1).toISOString(), by: 'Maria Santos', note: 'Report submitted' }]
      },
      {
        id: 'r_02', ref: 'EC-2026-0002',
        title: 'Illegal dumping along the Naga River',
        description: 'Construction debris was dumped overnight along the riverbank. It is blocking the drainage channel used during heavy rain.',
        category: 'Construction Waste', photo: null,
        lat: 13.6138, lng: 123.1869, street: 'Naga River Rd.', zone: 'Zone 3 - Tinago',
        status: 'in_progress', priority: 'high', residentId: 'u_res3', assignedTo: 'u_col2',
        createdAt: util.addDays(now, -2).toISOString(), updatedAt: util.addDays(now, -1).toISOString(),
        history: [
          { status: 'pending', at: util.addDays(now, -2).toISOString(), by: 'Pedro Lim', note: 'Report submitted' },
          { status: 'in_progress', at: util.addDays(now, -1).toISOString(), by: 'Ramon Dela Cruz', note: 'Assigned to Truck 02' }
        ]
      },
      {
        id: 'r_03', ref: 'EC-2026-0003',
        title: 'Uncollected household waste on Panganiban Drive',
        description: 'Household waste was not collected on the scheduled Thursday pickup. Three households have bags sitting outside.',
        category: 'Household Waste', photo: null,
        lat: 13.6252, lng: 123.1972, street: 'Panganiban Drive', zone: 'Zone 1 - Concepcion Pequeña',
        status: 'resolved', priority: 'normal', residentId: 'u_res', assignedTo: 'u_col',
        createdAt: util.addDays(now, -5).toISOString(), updatedAt: util.addDays(now, -3).toISOString(),
        history: [
          { status: 'pending', at: util.addDays(now, -5).toISOString(), by: 'Maria Santos', note: 'Report submitted' },
          { status: 'in_progress', at: util.addDays(now, -4).toISOString(), by: 'Ramon Dela Cruz', note: 'Assigned to Truck 01' },
          { status: 'resolved', at: util.addDays(now, -3).toISOString(), by: 'Jose Bautista', note: 'Area cleared and verified' }
        ]
      },
      {
        id: 'r_04', ref: 'EC-2026-0004',
        title: 'Food waste left outside the Tabuco market',
        description: 'Vendors are leaving vegetable trimmings and fish waste beside the market loading bay after closing time.',
        category: 'Food Waste', photo: null,
        lat: 13.6171, lng: 123.1846, street: 'Tabuco Rd.', zone: 'Zone 2 - Tabuco',
        status: 'pending', priority: 'normal', residentId: 'u_res2', assignedTo: null,
        createdAt: util.addDays(now, -1.2).toISOString(), updatedAt: util.addDays(now, -1.2).toISOString(),
        history: [{ status: 'pending', at: util.addDays(now, -1.2).toISOString(), by: 'Ana Villanueva', note: 'Report submitted' }]
      },
      {
        id: 'r_05', ref: 'EC-2026-0005',
        title: 'Plastic bottles clogging the drainage',
        description: 'Plastic bottles and sachets are packed into the street drainage near San Francisco Street. Water pools whenever it rains.',
        category: 'Plastic Waste', photo: null,
        lat: 13.6183, lng: 123.1832, street: 'San Francisco St.', zone: 'Zone 2 - Tabuco',
        status: 'resolved', priority: 'normal', residentId: 'u_res2', assignedTo: 'u_col',
        createdAt: util.addDays(now, -6).toISOString(), updatedAt: util.addDays(now, -4).toISOString(),
        history: [
          { status: 'pending', at: util.addDays(now, -6).toISOString(), by: 'Ana Villanueva', note: 'Report submitted' },
          { status: 'in_progress', at: util.addDays(now, -5).toISOString(), by: 'Ramon Dela Cruz', note: 'Assigned to Truck 01' },
          { status: 'resolved', at: util.addDays(now, -4).toISOString(), by: 'Jose Bautista', note: 'Drainage cleared' }
        ]
      },
      {
        id: 'r_06', ref: 'EC-2026-0006',
        title: 'Bulky waste blocking the sidewalk',
        description: 'An old sofa and two mattresses were left on the sidewalk along Concepcion Pequeña Road, forcing pedestrians onto the road.',
        category: 'Other', photo: null,
        lat: 13.6244, lng: 123.1991, street: 'Concepcion Pequeña Rd.', zone: 'Zone 1 - Concepcion Pequeña',
        status: 'in_progress', priority: 'normal', residentId: 'u_res', assignedTo: 'u_col',
        createdAt: util.addDays(now, -1.6).toISOString(), updatedAt: util.addDays(now, -0.6).toISOString(),
        history: [
          { status: 'pending', at: util.addDays(now, -1.6).toISOString(), by: 'Maria Santos', note: 'Report submitted' },
          { status: 'in_progress', at: util.addDays(now, -0.6).toISOString(), by: 'Ramon Dela Cruz', note: 'Scheduled for the next bulky pickup' }
        ]
      },
      {
        id: 'r_07', ref: 'EC-2026-0007',
        title: 'Construction debris near San Francisco Street',
        description: 'Renovation waste including broken tiles and cement bags has been sitting on the corner for four days.',
        category: 'Construction Waste', photo: null,
        lat: 13.6179, lng: 123.1829, street: 'San Francisco St.', zone: 'Zone 2 - Tabuco',
        status: 'pending', priority: 'high', residentId: 'u_res2', assignedTo: null,
        createdAt: util.addDays(now, -3).toISOString(), updatedAt: util.addDays(now, -3).toISOString(),
        history: [{ status: 'pending', at: util.addDays(now, -3).toISOString(), by: 'Ana Villanueva', note: 'Report submitted' }]
      },
      {
        id: 'r_08', ref: 'EC-2026-0008',
        title: 'Garbage pile at Barlin St. corner',
        description: 'Mixed garbage has been accumulating at the corner store. Residents say it has not been collected in over a week.',
        category: 'Household Waste', photo: null,
        lat: 13.6130, lng: 123.1878, street: 'Barlin St.', zone: 'Zone 3 - Tinago',
        status: 'resolved', priority: 'normal', residentId: 'u_res3', assignedTo: 'u_col2',
        createdAt: util.addDays(now, -8).toISOString(), updatedAt: util.addDays(now, -7).toISOString(),
        history: [
          { status: 'pending', at: util.addDays(now, -8).toISOString(), by: 'Pedro Lim', note: 'Report submitted' },
          { status: 'in_progress', at: util.addDays(now, -7.5).toISOString(), by: 'Ramon Dela Cruz', note: 'Assigned to Truck 02' },
          { status: 'resolved', at: util.addDays(now, -7).toISOString(), by: 'Danilo Reyes', note: 'Collected and area washed' }
        ]
      },
      {
        id: 'r_09', ref: 'EC-2026-0009',
        title: 'Overflowing bin at Naga City Hall',
        description: 'The bin beside the City Hall entrance is full and visitors are stacking bags on top of it.',
        category: 'Household Waste', photo: null,
        lat: 13.6209, lng: 123.1934, street: 'Plaza Quezon', zone: 'Zone 1 - Concepcion Pequeña',
        status: 'in_progress', priority: 'high', residentId: 'u_res', assignedTo: 'u_col',
        createdAt: util.addDays(now, -0.4).toISOString(), updatedAt: util.addDays(now, -0.2).toISOString(),
        history: [
          { status: 'pending', at: util.addDays(now, -0.4).toISOString(), by: 'Maria Santos', note: 'Report submitted' },
          { status: 'in_progress', at: util.addDays(now, -0.2).toISOString(), by: 'Ramon Dela Cruz', note: 'Added to the same-day route' }
        ]
      },
      {
        id: 'r_10', ref: 'EC-2026-0010',
        title: 'Discarded furniture along Peñafrancia Ave.',
        description: 'Two broken monobloc chairs and a cabinet were dumped beside the covered court.',
        category: 'Other', photo: null,
        lat: 13.6124, lng: 123.1883, street: 'Peñafrancia Ave.', zone: 'Zone 3 - Tinago',
        status: 'resolved', priority: 'low', residentId: 'u_res3', assignedTo: 'u_col2',
        createdAt: util.addDays(now, -10).toISOString(), updatedAt: util.addDays(now, -9).toISOString(),
        history: [
          { status: 'pending', at: util.addDays(now, -10).toISOString(), by: 'Pedro Lim', note: 'Report submitted' },
          { status: 'in_progress', at: util.addDays(now, -9.5).toISOString(), by: 'Ramon Dela Cruz', note: 'Assigned to Truck 02' },
          { status: 'resolved', at: util.addDays(now, -9).toISOString(), by: 'Danilo Reyes', note: 'Cleared by the crew' }
        ]
      },
      {
        id: 'r_11', ref: 'EC-2026-0011',
        title: 'Pile of sachets behind the covered court',
        description: 'Plastic sachets and snack wrappers are piling up in the alley behind the covered court.',
        category: 'Plastic Waste', photo: null,
        lat: 13.6188, lng: 123.1853, street: 'P. Burgos St.', zone: 'Zone 2 - Tabuco',
        status: 'resolved', priority: 'low', residentId: 'u_res2', assignedTo: 'u_col',
        createdAt: util.addDays(now, -11).toISOString(), updatedAt: util.addDays(now, -10).toISOString(),
        history: [
          { status: 'pending', at: util.addDays(now, -11).toISOString(), by: 'Ana Villanueva', note: 'Report submitted' },
          { status: 'resolved', at: util.addDays(now, -10).toISOString(), by: 'Jose Bautista', note: 'Collected during the regular route' }
        ]
      },
      {
        id: 'r_12', ref: 'EC-2026-0012',
        title: 'Mixed waste dumped beside the Tinago bridge',
        description: 'Household and market waste was dumped under the bridge, close to the Naga River.',
        category: 'Household Waste', photo: null,
        lat: 13.6117, lng: 123.1860, street: 'Naga River Rd.', zone: 'Zone 3 - Tinago',
        status: 'pending', priority: 'high', residentId: 'u_res3', assignedTo: null,
        createdAt: util.addDays(now, -0.8).toISOString(), updatedAt: util.addDays(now, -0.8).toISOString(),
        history: [{ status: 'pending', at: util.addDays(now, -0.8).toISOString(), by: 'Pedro Lim', note: 'Report submitted' }]
      }
    ];

    /* --- schedules: next 21 days, weekday-based collection --- */
    var plan = [
      { zone: 'Zone 1 - Concepcion Pequeña', weekday: 1, type: 'Biodegradable', start: '06:00', end: '09:00' },
      { zone: 'Zone 1 - Concepcion Pequeña', weekday: 4, type: 'Non-biodegradable', start: '06:00', end: '09:00' },
      { zone: 'Zone 2 - Tabuco', weekday: 2, type: 'Biodegradable', start: '06:30', end: '09:30' },
      { zone: 'Zone 2 - Tabuco', weekday: 5, type: 'Non-biodegradable', start: '06:30', end: '09:30' },
      { zone: 'Zone 3 - Tinago', weekday: 3, type: 'Biodegradable', start: '07:00', end: '10:00' },
      { zone: 'Zone 3 - Tinago', weekday: 6, type: 'Non-biodegradable', start: '07:00', end: '10:00' }
    ];

    var schedules = [];
    for (var d = 0; d <= 20; d++) {
      var day = util.addDays(today, d);
      plan.forEach(function (p) {
        if (day.getDay() !== p.weekday) return;
        schedules.push({
          id: util.uid('s'),
          date: util.dateKey(day),
          startTime: p.start,
          endTime: p.end,
          wasteType: p.type,
          zone: p.zone,
          streets: ET.STREETS[p.zone].slice(0, 3).join(', '),
          note: p.type === 'Biodegradable' ? 'Please segregate food and garden waste.' : 'Plastic, paper, glass and metal only.',
          createdBy: 'u_admin'
        });
      });
    }
    /* special bulky waste collection on the next Saturday */
    var saturday = util.addDays(today, (6 - today.getDay() + 7) % 7 || 7);
    schedules.push({
      id: util.uid('s'), date: util.dateKey(saturday), startTime: '08:00', endTime: '12:00',
      wasteType: 'Special Collection', zone: 'Zone 1 - Concepcion Pequeña',
      streets: 'All zones - bulky items, e-waste and furniture',
      note: 'Book a slot at Naga City Hall or through the report form before Friday noon.',
      createdBy: 'u_admin'
    });
    schedules.sort(function (a, b) { return (a.date + a.startTime).localeCompare(b.date + b.startTime); });

    var announcements = [
      {
        id: 'a_01', title: 'Segregation drive this Saturday at Naga City Hall',
        body: 'Bring your segregated recyclables from 8:00 AM to 12:00 PM. Plastic, paper, glass and metal will be weighed and exchanged for rice and school supplies. Volunteers from the city youth council will assist residents with sorting.',
        category: 'Community Program', pinned: true, createdBy: 'u_admin',
        createdAt: util.addDays(now, -1.4).toISOString()
      },
      {
        id: 'a_02', title: 'New collection schedule starts this week',
        body: 'Zone 1 and Zone 2 now have separate biodegradable and non-biodegradable pickups. Please check the schedule page for the exact days for your street and place your bins outside 30 minutes before the crew arrives.',
        category: 'Schedule Update', pinned: true, createdBy: 'u_admin',
        createdAt: util.addDays(now, -3).toISOString()
      },
      {
        id: 'a_03', title: 'Please do not dump waste into the Naga River',
        body: 'Dumping along the Naga River clogs the drainage and pollutes the waterway. Report illegal dumping through the app so the city can respond within 24 hours. Violations may be issued under City Ordinance No. 2009-021.',
        category: 'Reminder', pinned: false, createdBy: 'u_admin',
        createdAt: util.addDays(now, -6).toISOString()
      },
      {
        id: 'a_04', title: 'Truck 02 maintenance on Friday afternoon',
        body: 'Truck 02 will be under maintenance on Friday from 1:00 PM. Zone 3 collections scheduled for the afternoon will move to Saturday morning. We apologize for the inconvenience.',
        category: 'Operations', pinned: false, createdBy: 'u_admin',
        createdAt: util.addDays(now, -9).toISOString()
      }
    ];

    var notifications = [
      {
        id: util.uid('n'), userId: 'u_res', type: 'pickup',
        title: 'Collection tomorrow: Biodegradable',
        body: 'Zone 1 - Concepcion Pequeña · 6:00 AM to 9:00 AM. Please place your bins outside before 5:30 AM.',
        read: false, createdAt: util.addDays(now, -0.3).toISOString(), link: '#/resident/schedule'
      },
      {
        id: util.uid('n'), userId: 'u_res', type: 'report',
        title: 'Your report is now In Progress',
        body: 'EC-2026-0006 Bulky waste blocking the sidewalk has been assigned to Truck 01.',
        read: false, createdAt: util.addDays(now, -0.6).toISOString(), link: '#/resident/reports'
      },
      {
        id: util.uid('n'), userId: 'u_res', type: 'announcement',
        title: 'New announcement from the City',
        body: 'Segregation drive this Saturday at Naga City Hall.',
        read: true, createdAt: util.addDays(now, -1.4).toISOString(), link: '#/resident/announcements'
      },
      {
        id: util.uid('n'), userId: 'u_admin', type: 'report',
        title: '3 new waste reports need review',
        body: 'Reports from Concepcion Pequeña, Tabuco and Tinago are waiting for assignment.',
        read: false, createdAt: util.addDays(now, -0.5).toISOString(), link: '#/admin/reports'
      },
      {
        id: util.uid('n'), userId: 'u_admin', type: 'pickup',
        title: 'Truck 01 completed 4 stops today',
        body: 'Jose Bautista resolved 4 collection tasks. 2 tasks remain in progress.',
        read: true, createdAt: util.addDays(now, -0.9).toISOString(), link: '#/admin/collectors'
      },
      {
        id: util.uid('n'), userId: 'u_col', type: 'task',
        title: '2 collection tasks assigned to you',
        body: 'Bulky waste along Concepcion Pequeña Rd. and the City Hall bin are on the route.',
        read: false, createdAt: util.addDays(now, -0.4).toISOString(), link: '#/collector/tasks'
      }
    ];

    return {
      version: 3,
      sessionUserId: null,
      users: users,
      reports: reports,
      schedules: schedules,
      announcements: announcements,
      notifications: notifications
    };
  }

  /* ---------------- store ---------------- */
  var db = readStorage();
  if (!db || db.version !== 3) {
    db = seed();
    writeStorage(db);
  }

  function persist() {
    var ok = writeStorage(db);
    if (!ok) return false;
    return true;
  }

  function collection(name) {
    return {
      all: function () { return db[name].slice(); },
      find: function (id) { return db[name].filter(function (x) { return x.id === id; })[0] || null; },
      insert: function (obj) {
        obj.id = obj.id || util.uid(name.charAt(0));
        db[name].unshift(obj);
        persist();
        return obj;
      },
      update: function (id, patch) {
        var item = db[name].filter(function (x) { return x.id === id; })[0];
        if (!item) return null;
        Object.keys(patch).forEach(function (k) { item[k] = patch[k]; });
        persist();
        return item;
      },
      remove: function (id) {
        var before = db[name].length;
        db[name] = db[name].filter(function (x) { return x.id !== id; });
        persist();
        return db[name].length !== before;
      }
    };
  }

  ET.store = {
    db: db,
    save: persist,
    reset: function () {
      db = seed();
      ET.store.db = db;
      persist();
    },
    users: collection('users'),
    reports: collection('reports'),
    schedules: collection('schedules'),
    announcements: collection('announcements'),
    notifications: collection('notifications'),
    nextRef: function () {
      var year = new Date().getFullYear();
      var max = 0;
      db.reports.forEach(function (r) {
        var m = /EC-\d{4}-(\d+)/.exec(r.ref || '');
        if (m) max = Math.max(max, parseInt(m[1], 10));
      });
      return 'EC-' + year + '-' + String(max + 1).padStart(4, '0');
    }
  };

  /* ---------------- auth ---------------- */
  ET.auth = {
    current: function () {
      if (!db.sessionUserId) return null;
      return db.users.filter(function (u) { return u.id === db.sessionUserId; })[0] || null;
    },
    login: function (username, password) {
      var key = String(username).trim().toLowerCase();
      var user = db.users.filter(function (u) {
        return String(u.username || '').toLowerCase() === key;
      })[0];
      if (!user) return { ok: false, error: 'No account found with that username.' };
      if (user.password !== password) return { ok: false, error: 'Incorrect password. Please try again.' };
      db.sessionUserId = user.id;
      persist();
      return { ok: true, user: user };
    },
    usernameTaken: function (username, exceptId) {
      var key = String(username).trim().toLowerCase();
      return db.users.some(function (u) {
        return String(u.username || '').toLowerCase() === key && u.id !== exceptId;
      });
    },
    register: function (data) {
      var username = String(data.username || '').trim().toLowerCase();
      if (ET.auth.usernameTaken(username)) {
        return { ok: false, error: 'That username is already taken. Try another one.' };
      }
      var user = {
        id: util.uid('u'),
        name: data.name,
        username: username,
        password: data.password,
        role: data.role || 'resident',
        zone: data.zone || ET.ZONES[0],
        street: data.street || '',
        phone: data.phone || '',
        createdAt: new Date().toISOString()
      };
      db.users.push(user);
      db.sessionUserId = user.id;
      persist();
      return { ok: true, user: user };
    },
    updateProfile: function (patch) {
      var user = ET.auth.current();
      if (!user) return null;
      Object.keys(patch).forEach(function (k) { user[k] = patch[k]; });
      persist();
      return user;
    },
    changePassword: function (current, next) {
      var user = ET.auth.current();
      if (!user) return { ok: false, error: 'You are not signed in.' };
      if (user.password !== current) return { ok: false, error: 'Your current password is incorrect.' };
      user.password = next;
      persist();
      return { ok: true };
    },
    logout: function () {
      db.sessionUserId = null;
      persist();
    },
    homeFor: function (role) {
      if (role === 'admin') return '#/admin';
      if (role === 'collector') return '#/collector';
      return '#/resident';
    }
  };

  /* ---------------- notifications ---------------- */
  ET.notify = {
    forUser: function (userId) {
      return db.notifications
        .filter(function (n) { return n.userId === userId; })
        .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
    },
    unreadCount: function (userId) {
      return db.notifications.filter(function (n) { return n.userId === userId && !n.read; }).length;
    },
    send: function (userId, title, body, opts) {
      opts = opts || {};
      db.notifications.unshift({
        id: util.uid('n'), userId: userId, title: title, body: body,
        type: opts.type || 'system', read: false,
        createdAt: new Date().toISOString(), link: opts.link || ''
      });
      persist();
    },
    markRead: function (id) {
      var n = db.notifications.filter(function (x) { return x.id === id; })[0];
      if (n) { n.read = true; persist(); }
    },
    markAllRead: function (userId) {
      db.notifications.forEach(function (n) { if (n.userId === userId) n.read = true; });
      persist();
    }
  };

  /* ---------------- report helpers ---------------- */
  ET.reporting = {
    create: function (data, user) {
      var nowIso = new Date().toISOString();
      var report = {
        id: util.uid('r'),
        ref: ET.store.nextRef(),
        title: data.title,
        description: data.description,
        category: data.category,
        photo: data.photo || null,
        lat: data.lat,
        lng: data.lng,
        street: data.street,
        zone: data.zone,
        status: 'pending',
        priority: data.priority || 'normal',
        residentId: user ? user.id : null,
        assignedTo: null,
        createdAt: nowIso,
        updatedAt: nowIso,
        history: [{ status: 'pending', at: nowIso, by: user ? user.name : 'Guest', note: 'Report submitted' }]
      };
      ET.store.reports.insert(report);

      db.users.filter(function (u) { return u.role === 'admin'; }).forEach(function (admin) {
        ET.notify.send(admin.id, 'New waste report submitted',
          report.title + ' · ' + report.zone, { type: 'report', link: '#/admin/reports' });
      });
      if (user) {
        ET.notify.send(user.id, 'Report received — ' + report.ref,
          'We will review your report and send an update within 24 hours.', { type: 'report', link: '#/resident/reports' });
      }
      return report;
    },
    setStatus: function (reportId, status, note, actor) {
      var report = ET.store.reports.find(reportId);
      if (!report) return null;
      var nowIso = new Date().toISOString();
      report.status = status;
      report.updatedAt = nowIso;
      report.history = report.history || [];
      report.history.push({
        status: status,
        at: nowIso,
        by: actor ? actor.name : 'System',
        note: note || ('Status set to ' + ET.STATUS[status].label)
      });
      ET.store.save();
      if (report.residentId) {
        ET.notify.send(report.residentId, 'Report ' + report.ref + ' is now ' + ET.STATUS[status].label,
          report.title, { type: 'report', link: '#/resident/reports' });
      }
      if (report.assignedTo && status === 'in_progress') {
        ET.notify.send(report.assignedTo, 'Task updated: ' + report.ref,
          'Collect ' + report.title + ' at ' + report.street + '.', { type: 'task', link: '#/collector/tasks' });
      }
      return report;
    },
    assign: function (reportId, collectorId, actor) {
      var report = ET.store.reports.find(reportId);
      if (!report) return null;
      report.assignedTo = collectorId || null;
      report.updatedAt = new Date().toISOString();
      report.history = report.history || [];
      var collector = collectorId ? ET.store.users.find(collectorId) : null;
      report.history.push({
        status: report.status,
        at: report.updatedAt,
        by: actor ? actor.name : 'System',
        note: collector ? 'Assigned to ' + collector.name : 'Assignment removed'
      });
      ET.store.save();
      if (collector) {
        ET.notify.send(collector.id, 'New collection task assigned',
          report.title + ' · ' + report.street, { type: 'task', link: '#/collector/tasks' });
      }
      if (report.residentId) {
        ET.notify.send(report.residentId, 'Crew assigned to ' + report.ref,
          (collector ? collector.name : 'A crew') + ' will handle: ' + report.title,
          { type: 'report', link: '#/resident/reports' });
      }
      return report;
    },
    nextForZone: function (zone) {
      var todayKey = util.dateKey(new Date());
      return db.schedules
        .filter(function (s) { return s.zone === zone && s.date >= todayKey; })
        .sort(function (a, b) { return (a.date + a.startTime).localeCompare(b.date + b.startTime); })[0] || null;
    },
    upcoming: function (zone, limit) {
      var todayKey = util.dateKey(new Date());
      var list = db.schedules.filter(function (s) {
        return s.date >= todayKey && (!zone || s.zone === zone);
      }).sort(function (a, b) { return (a.date + a.startTime).localeCompare(b.date + b.startTime); });
      return limit ? list.slice(0, limit) : list;
    },
    stats: function () {
      var list = db.reports;
      var byStatus = { pending: 0, in_progress: 0, resolved: 0 };
      list.forEach(function (r) { if (byStatus[r.status] != null) byStatus[r.status]++; });
      var byCategory = {};
      ET.CATEGORIES.forEach(function (c) { byCategory[c] = 0; });
      list.forEach(function (r) { byCategory[r.category] = (byCategory[r.category] || 0) + 1; });

      var days = [];
      for (var i = 6; i >= 0; i--) {
        var day = util.addDays(util.startOfDay(new Date()), -i);
        var key = util.dateKey(day);
        days.push({
          key: key,
          label: day.toLocaleDateString('en-PH', { weekday: 'short' }),
          count: list.filter(function (r) { return util.dateKey(r.createdAt) === key; }).length,
          resolved: list.filter(function (r) {
            return r.status === 'resolved' && util.dateKey(r.updatedAt) === key;
          }).length
        });
      }
      var resolvedReports = list.filter(function (r) { return r.status === 'resolved'; });
      var avgHours = 0;
      if (resolvedReports.length) {
        var total = resolvedReports.reduce(function (sum, r) {
          return sum + Math.max(0, (new Date(r.updatedAt) - new Date(r.createdAt)) / 36e5);
        }, 0);
        avgHours = total / resolvedReports.length;
      }
      return {
        total: list.length,
        byStatus: byStatus,
        byCategory: byCategory,
        days: days,
        resolvedRate: list.length ? Math.round((byStatus.resolved / list.length) * 100) : 0,
        avgResolveHours: avgHours
      };
    }
  };
})();
