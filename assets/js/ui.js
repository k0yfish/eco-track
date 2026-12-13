/* ============================================================
   EcoTrack — UI toolkit
   Toasts, modals, charts, maps and small render helpers.
   ============================================================ */
(function () {
  'use strict';

  var ET = window.ET;
  var esc = ET.util.esc;
  var ui = ET.ui = {};

  /* ---------------- toasts ---------------- */
  var toastStack = document.getElementById('toastStack');
  var TOAST_ICONS = {
    ok: 'fa-circle-check',
    info: 'fa-circle-info',
    warn: 'fa-triangle-exclamation',
    bad: 'fa-circle-exclamation'
  };

  ui.toast = function (title, message, type) {
    if (!toastStack) return;
    var kind = type || 'ok';
    var el = document.createElement('div');
    el.className = 'toast toast--' + kind;
    el.innerHTML =
      '<i class="fa-solid ' + (TOAST_ICONS[kind] || TOAST_ICONS.ok) + '" aria-hidden="true"></i>' +
      '<div><strong>' + esc(title) + '</strong>' + (message ? esc(message) : '') + '</div>';
    toastStack.appendChild(el);
    while (toastStack.children.length > 3) toastStack.removeChild(toastStack.firstChild);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 240);
    }, 4200);
  };

  /* ---------------- modal ---------------- */
  var modal = document.getElementById('modal');
  var modalBody = document.getElementById('modalBody');
  var modalTitle = document.getElementById('modalTitle');
  var modalSub = document.getElementById('modalSub');
  var modalFoot = document.getElementById('modalFoot');
  var modalPanel = modal.querySelector('.modal__panel');
  var lastFocus = null;
  var closeHook = null;

  ui.closeModal = function () {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    modalPanel.classList.remove('modal__panel--wide');
    if (lastFocus && typeof lastFocus.focus === 'function' && document.contains(lastFocus)) lastFocus.focus();
    lastFocus = null;
    var hook = closeHook;
    closeHook = null;
    if (hook) hook();
  };

  ui.modal = function (opts) {
    opts = opts || {};
    if (!modal.hidden) ui.closeModal();
    lastFocus = document.activeElement;

    modalTitle.textContent = opts.title || 'Details';
    if (opts.sub) {
      modalSub.textContent = opts.sub;
      modalSub.hidden = false;
    } else {
      modalSub.hidden = true;
    }
    modalBody.innerHTML = opts.body || '';
    modalFoot.innerHTML = opts.footer || '';
    modalFoot.hidden = !opts.footer;
    modalPanel.classList.toggle('modal__panel--wide', !!opts.wide);

    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    var focusable = modal.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (focusable) focusable.focus();

    if (typeof opts.onOpen === 'function') opts.onOpen(modalBody);
    return { close: ui.closeModal, body: modalBody };
  };

  ui.confirm = function (opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var settled = false;

      function finish(value) {
        if (settled) return;
        settled = true;
        closeHook = null;
        ui.closeModal();
        resolve(value);
      }

      closeHook = null;
      ui.modal({
        title: opts.title || 'Are you sure?',
        body: '<p class="muted" style="font-size:13.5px">' + esc(opts.message || 'This action cannot be undone.') + '</p>',
        footer:
          '<button type="button" class="btn btn--outline" data-confirm-no>Cancel</button>' +
          '<button type="button" class="btn ' + (opts.danger ? 'btn--danger' : 'btn--primary') + '" data-confirm-yes>' +
          esc(opts.confirmText || 'Confirm') + '</button>',
        onOpen: function () {
          modalFoot.querySelector('[data-confirm-yes]').addEventListener('click', function () { finish(true); });
          modalFoot.querySelector('[data-confirm-no]').addEventListener('click', function () { finish(false); });
        }
      });

      closeHook = function () {
        if (!settled) {
          settled = true;
          resolve(false);
        }
      };
    });
  };

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-modal-close]')) ui.closeModal();
  });

  document.addEventListener('keydown', function (e) {
    if (modal.hidden) return;
    if (e.key === 'Escape') { ui.closeModal(); return; }
    if (e.key !== 'Tab') return;
    var items = Array.prototype.slice.call(
      modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) { return el.offsetParent !== null && !el.disabled; });
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ---------------- small render helpers ---------------- */
  ui.badge = function (status) {
    var s = ET.STATUS[status] || ET.STATUS.pending;
    return '<span class="badge ' + s.cls + '"><i class="fa-solid ' + s.icon + '" aria-hidden="true"></i>' + s.label + '</span>';
  };

  ui.wasteBadge = function (type) {
    var map = {
      'Biodegradable': 'badge--bio',
      'Non-biodegradable': 'badge--nonbio',
      'Special Collection': 'badge--special'
    };
    return '<span class="badge ' + (map[type] || 'badge--muted') + '">' + esc(type) + '</span>';
  };

  ui.categoryIcon = function (category) {
    return ({
      'Household Waste': 'fa-house',
      'Plastic Waste': 'fa-recycle',
      'Food Waste': 'fa-apple-whole',
      'Construction Waste': 'fa-trowel-bricks',
      'Other': 'fa-box-open'
    })[category] || 'fa-trash-can';
  };

  ui.empty = function (icon, title, text) {
    return '<div class="empty"><i class="fa-solid ' + icon + '" aria-hidden="true"></i>' +
      '<strong>' + esc(title) + '</strong>' +
      '<p>' + esc(text) + '</p></div>';
  };

  ui.avatar = function (name, extraClass) {
    return '<span class="avatar ' + (extraClass || '') + '">' + esc(ET.util.initials(name)) + '</span>';
  };

  ui.setBusy = function (btn, busy, label) {
    if (!btn) return;
    if (busy) {
      btn.dataset.original = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i> ' + esc(label || 'Working…');
    } else {
      btn.disabled = false;
      if (btn.dataset.original) btn.innerHTML = btn.dataset.original;
    }
  };

  /* ---------------- charts ---------------- */
  ui.barChart = function (host, days, opts) {
    opts = opts || {};
    if (!host) return;
    var w = 660, h = 240, padL = 34, padR = 8, padT = 16, padB = 30;
    var innerW = w - padL - padR;
    var innerH = h - padT - padB;
    var max = Math.max(4, Math.max.apply(null, days.map(function (d) { return d.count; })));
    var step = innerW / days.length;
    var barW = Math.min(38, step * 0.5);

    var svg = '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Reports submitted per day for the last 7 days">';
    for (var g = 0; g <= 4; g++) {
      var y = padT + (innerH / 4) * g;
      var val = Math.round(max - (max / 4) * g);
      svg += '<g class="chart-grid"><line x1="' + padL + '" y1="' + y + '" x2="' + (w - padR) + '" y2="' + y + '"/></g>';
      svg += '<text class="chart-label" x="' + (padL - 8) + '" y="' + (y + 3) + '" text-anchor="end">' + val + '</text>';
    }
    days.forEach(function (d, i) {
      var barH = (d.count / max) * innerH;
      var x = padL + step * i + (step - barW) / 2;
      var y = padT + innerH - barH;
      svg += '<rect class="chart-bar" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW +
        '" height="' + Math.max(2, barH).toFixed(1) + '" rx="6"><title>' + d.count + ' reports on ' + d.key + '</title></rect>';
      if (d.count > 0) {
        svg += '<text class="chart-value" x="' + (x + barW / 2) + '" y="' + (y - 6) + '" text-anchor="middle">' + d.count + '</text>';
      }
      svg += '<text class="chart-label" x="' + (x + barW / 2) + '" y="' + (h - 10) + '" text-anchor="middle">' + d.label + '</text>';
    });
    svg += '</svg>';
    host.innerHTML = svg;
  };

  ui.donutChart = function (host, values, opts) {
    opts = opts || {};
    if (!host) return;
    var colors = ['#228B22', '#4ade80', '#0d9488', '#f59e0b', '#94a3b8'];
    var entries = Object.keys(values).map(function (k, i) {
      return { label: k, value: values[k], color: colors[i % colors.length] };
    }).filter(function (e) { return e.value > 0; });
    var total = entries.reduce(function (s, e) { return s + e.value; }, 0);

    if (!total) {
      host.innerHTML = ui.empty('fa-chart-pie', 'No reports yet', 'Category breakdown appears once residents start reporting.');
      return;
    }

    var size = 180, r = 66, cx = size / 2, cy = size / 2, stroke = 26;
    var circumference = 2 * Math.PI * r;
    var offset = 0;
    var circles = '';
    entries.forEach(function (e) {
      var frac = e.value / total;
      var dash = frac * circumference;
      circles += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + e.color +
        '" stroke-width="' + stroke + '" stroke-dasharray="' + (dash - 2).toFixed(2) + ' ' + (circumference - dash + 2).toFixed(2) +
        '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')" stroke-linecap="round">' +
        '<title>' + esc(e.label) + ': ' + e.value + '</title></circle>';
      offset += dash;
    });

    var legend = entries.map(function (e) {
      return '<span><i style="background:' + e.color + '"></i>' + esc(e.label) + ' · <strong>' + e.value + '</strong></span>';
    }).join('');

    host.innerHTML =
      '<div style="display:flex;gap:22px;align-items:center;flex-wrap:wrap;justify-content:center">' +
        '<svg viewBox="0 0 ' + size + ' ' + size + '" style="width:170px;flex:none" role="img" aria-label="Reports by waste category">' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#eef4ee" stroke-width="' + stroke + '"/>' +
          circles +
          '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" style="font-family:var(--font-head);font-size:26px;font-weight:800;fill:#0f2417">' + total + '</text>' +
          '<text x="' + cx + '" y="' + (cy + 16) + '" text-anchor="middle" style="font-size:9.5px;letter-spacing:.1em;fill:#5f7365;font-weight:700">REPORTS</text>' +
        '</svg>' +
        '<div class="chart__legend" style="margin:0;display:grid;gap:8px;flex:1;min-width:140px">' + legend + '</div>' +
      '</div>';
  };

  /* ---------------- maps ---------------- */
  ui.leafletReady = function () { return typeof window.L !== 'undefined'; };

  // Keyless, CDN-hosted basemaps. OpenStreetMap's own tile server blocks
  // app-style traffic (no valid referer), so it is not used directly.
  ui.TILE_PROVIDERS = [
    {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; <a href="https://www.esri.com/">Esri</a> &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors',
      options: { maxZoom: 19, maxNativeZoom: 16 }
    },
    {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; <a href="https://www.esri.com/">Esri</a>',
      options: { maxZoom: 19 }
    },
    {
      url: 'https://tile.openstreetmap.de/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      options: { maxZoom: 19 }
    }
  ];

  // 1x1 transparent GIF: failed tiles become blank over the CSS grid instead
  // of rendering the provider's error graphic.
  ui.BLANK_TILE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

  ui.addTiles = function (map, el) {
    var index = 0;
    var switching = false;

    function attach() {
      var provider = ui.TILE_PROVIDERS[index];
      var options = { attribution: provider.attribution, errorTileUrl: ui.BLANK_TILE };
      var extra = provider.options || {};
      for (var key in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, key)) options[key] = extra[key];
      }
      var layer = L.tileLayer(provider.url, options);
      var failures = 0;

      layer.on('tileerror', function () {
        if (switching) return;
        failures += 1;
        if (failures < 6) return;
        if (index < ui.TILE_PROVIDERS.length - 1) {
          switching = true;
          map.removeLayer(layer);
          index += 1;
          attach();
        } else {
          el.classList.add('map--tiles-offline');
        }
      });

      layer.addTo(map);
    }

    el.classList.remove('map--tiles-offline');
    attach();
  };

  ui.map = function (el, opts) {
    opts = opts || {};
    if (!el) return null;
    if (!ui.leafletReady()) {
      el.innerHTML = '<div class="map__fallback"><i class="fa-solid fa-map-location-dot" aria-hidden="true"></i>' +
        '<strong>Map preview unavailable</strong>' +
        '<span>The map library could not load (offline or blocked). Report coordinates are still recorded.</span></div>';
      return null;
    }
    if (el._etMap) { el._etMap.remove(); el._etMap = null; }
    var map = L.map(el, {
      center: opts.center || [ET.CENTER.lat, ET.CENTER.lng],
      zoom: opts.zoom || 15,
      zoomControl: opts.zoomControl !== false,
      scrollWheelZoom: !!opts.scrollWheelZoom,
      dragging: opts.dragging !== false
    });
    ui.addTiles(map, el);
    el._etMap = map;
    return map;
  };

  ui.pinIcon = function (color, kind) {
    var cls = kind === 'depot' ? 'pin-dot pin-dot--depot' : 'pin-dot';
    var style = kind === 'depot' ? '' : 'background:' + color;
    return L.divIcon({
      className: 'pin-wrap',
      html: '<span class="' + cls + '" style="' + style + '"></span>',
      iconSize: [16, 16],
      iconAnchor: [8, 8],
      popupAnchor: [0, -8]
    });
  };

  ui.popupHtml = function (report) {
    return '<div class="map-pop">' +
      '<strong>' + esc(report.title) + '</strong>' +
      '<span>' + esc(report.ref) + ' · ' + esc(report.street) + '</span>' +
      ui.badge(report.status) +
      (report.photo ? '<img src="' + report.photo + '" alt="Photo attached to ' + esc(report.ref) + '">' : '') +
      '</div>';
  };

  ui.flyToReport = function (map, report) {
    if (!map || !report) return;
    map.setView([report.lat, report.lng], 17, { animate: true });
  };

  /* ---------------- image handling ---------------- */
  ui.readImage = function (file, callback) {
    if (!file) return callback(new Error('No file selected.'));
    if (!/^image\//.test(file.type)) return callback(new Error('Please choose an image file (JPG or PNG).'));
    if (file.size > 8 * 1024 * 1024) return callback(new Error('That image is larger than 8 MB. Please choose a smaller photo.'));

    var reader = new FileReader();
    reader.onerror = function () { callback(new Error('The image could not be read. Please try another file.')); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { callback(new Error('The image could not be processed.')); };
      img.onload = function () {
        var maxSide = 900;
        var scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        var canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(null, canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  /* ---------------- data viz helpers ---------------- */
  ui.countUp = function (el, target, opts) {
    opts = opts || {};
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { el.textContent = target; return; }
    var start = null;
    var duration = opts.duration || 900;
    var decimals = opts.decimals || 0;
    function frame(now) {
      if (!start) start = now;
      var t = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - t, 3);
      var value = target * eased;
      el.textContent = decimals ? value.toFixed(decimals) : Math.round(value).toLocaleString('en-US');
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
})();
