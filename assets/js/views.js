/* ============================================================
   EcoTrack — public views (landing + authentication)
   ============================================================ */
(function () {
  'use strict';

  var ET = window.ET;
  var esc = ET.util.esc;
  var V = ET.views = ET.views || {};

  /* ---------------- shared illustration ---------------- */
  function scene(compact) {
    return '' +
    '<svg viewBox="0 0 560 420" role="img" aria-label="Illustration of a clean barangay street with segregated bins and a collection truck">' +
      '<defs>' +
        '<linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#f2fbf2"/><stop offset="1" stop-color="#dcf0dc"/></linearGradient>' +
        '<linearGradient id="hillG" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#a4d9a4"/><stop offset="1" stop-color="#79c279"/></linearGradient>' +
        '<linearGradient id="truckG" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#2fa32f"/><stop offset="1" stop-color="#1b6b1b"/></linearGradient>' +
        '<linearGradient id="binG" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#38b238"/><stop offset="1" stop-color="#228B22"/></linearGradient>' +
      '</defs>' +
      '<rect width="560" height="420" fill="url(#skyG)"/>' +
      '<circle cx="462" cy="74" r="40" fill="#ffe9a8"/>' +
      '<g fill="#ffffff" opacity=".85">' +
        '<ellipse cx="112" cy="70" rx="42" ry="18"/><ellipse cx="146" cy="62" rx="30" ry="15"/>' +
        '<ellipse cx="352" cy="52" rx="34" ry="14"/><ellipse cx="380" cy="46" rx="24" ry="12"/>' +
      '</g>' +
      '<path d="M0 214c64-34 120-42 186-20 62 21 108 10 168-12 74-28 142-12 206 22v216H0z" fill="url(#hillG)" opacity=".55"/>' +
      '<g>' +
        '<rect x="58" y="196" width="86" height="86" rx="8" fill="#f6fbf6" stroke="#cfe6cf"/>' +
        '<path d="M50 198l51-38 51 38z" fill="#4a9c4a"/>' +
        '<rect x="82" y="224" width="20" height="20" rx="4" fill="#cfe6cf"/>' +
        '<rect x="112" y="224" width="20" height="20" rx="4" fill="#cfe6cf"/>' +
        '<rect x="94" y="252" width="16" height="30" rx="3" fill="#90c98f"/>' +
      '</g>' +
      '<g>' +
        '<rect x="196" y="176" width="104" height="106" rx="8" fill="#ffffff" stroke="#d7ead7"/>' +
        '<path d="M186 180l61-46 61 46z" fill="#228B22"/>' +
        '<rect x="214" y="206" width="24" height="22" rx="4" fill="#dcf0dc"/>' +
        '<rect x="256" y="206" width="24" height="22" rx="4" fill="#dcf0dc"/>' +
        '<rect x="232" y="244" width="32" height="38" rx="4" fill="#a8dca8"/>' +
      '</g>' +
      '<g>' +
        '<rect x="342" y="204" width="80" height="78" rx="8" fill="#f6fbf6" stroke="#cfe6cf"/>' +
        '<path d="M334 206l48-34 48 34z" fill="#57ab57"/>' +
        '<rect x="360" y="228" width="18" height="18" rx="3" fill="#cfe6cf"/>' +
        '<rect x="386" y="228" width="18" height="18" rx="3" fill="#cfe6cf"/>' +
      '</g>' +
      '<g fill="#2f7d32">' +
        '<circle cx="486" cy="188" r="26"/><circle cx="510" cy="204" r="20"/><circle cx="464" cy="206" r="18"/>' +
        '<rect x="482" y="204" width="8" height="42" rx="3" fill="#6b4b2a"/>' +
        '<circle cx="30" cy="196" r="24"/><circle cx="8" cy="208" r="16"/>' +
        '<rect x="24" y="210" width="7" height="38" rx="3" fill="#6b4b2a"/>' +
      '</g>' +
      '<path d="M0 292h560v26H0z" fill="#e6efe6"/>' +
      '<path d="M0 318h560v72H0z" fill="#c9d6c9"/>' +
      '<g fill="#f4faf4">' +
        '<rect x="24" y="336" width="46" height="7" rx="3.5"/><rect x="106" y="336" width="46" height="7" rx="3.5"/>' +
        '<rect x="188" y="336" width="46" height="7" rx="3.5"/><rect x="270" y="336" width="46" height="7" rx="3.5"/>' +
        '<rect x="352" y="336" width="46" height="7" rx="3.5"/><rect x="434" y="336" width="46" height="7" rx="3.5"/>' +
        '<rect x="516" y="336" width="30" height="7" rx="3.5"/>' +
      '</g>' +

      /* truck */
      '<g transform="translate(196 236)">' +
        '<rect x="0" y="18" width="132" height="58" rx="9" fill="url(#truckG)"/>' +
        '<path d="M132 34h30l22 24v18h-52z" fill="#2f9b2f"/>' +
        '<rect x="140" y="40" width="20" height="16" rx="3" fill="#d6f2d6"/>' +
        '<rect x="8" y="30" width="112" height="34" rx="6" fill="#e9f7e9" opacity=".18"/>' +
        '<g fill="#eaf9ea">' +
          '<path d="M62 36l10 6v10l-9 5-9-5V42z" opacity=".9"/>' +
          '<path d="M78 44l6 3.5v7L78 58l-6-3.5v-7z" opacity=".55"/>' +
        '</g>' +
        '<circle cx="38" cy="82" r="15" fill="#22321f"/><circle cx="38" cy="82" r="7" fill="#9aa89a"/>' +
        '<circle cx="112" cy="82" r="15" fill="#22321f"/><circle cx="112" cy="82" r="7" fill="#9aa89a"/>' +
        '<circle cx="162" cy="82" r="12" fill="#22321f"/><circle cx="162" cy="82" r="5.5" fill="#9aa89a"/>' +
      '</g>' +

      /* bins */
      '<g transform="translate(372 268)">' +
        '<rect x="0" y="10" width="56" height="66" rx="7" fill="url(#binG)"/>' +
        '<rect x="-4" y="0" width="64" height="14" rx="6" fill="#2f9b2f"/>' +
        '<rect x="18" y="26" width="20" height="6" rx="3" fill="#d8f4d8" opacity=".8"/>' +
        '<rect x="18" y="38" width="20" height="6" rx="3" fill="#d8f4d8" opacity=".5"/>' +
        '<circle cx="12" cy="80" r="6" fill="#22321f"/><circle cx="44" cy="80" r="6" fill="#22321f"/>' +
        '<text x="28" y="60" text-anchor="middle" font-family="Inter,sans-serif" font-size="9" font-weight="700" fill="#ffffff">BIO</text>' +
      '</g>' +
      '<g transform="translate(438 282)">' +
        '<rect x="0" y="10" width="48" height="54" rx="7" fill="#8fe08f"/>' +
        '<rect x="-4" y="0" width="56" height="12" rx="6" fill="#76cf76"/>' +
        '<circle cx="10" cy="68" r="5" fill="#22321f"/><circle cx="38" cy="68" r="5" fill="#22321f"/>' +
        '<text x="24" y="44" text-anchor="middle" font-family="Inter,sans-serif" font-size="8" font-weight="700" fill="#14532D">NON</text>' +
      '</g>' +

      /* leaves */
      '<g fill="#228B22" opacity=".55">' +
        '<path d="M92 108c14-10 26-6 30 2-12 8-24 6-30-2z"/>' +
        '<path d="M320 148c10-8 20-4 22 2-9 6-18 5-22-2z"/>' +
        '<path d="M494 128c12-8 22-4 24 2-10 6-19 5-24-2z"/>' +
      '</g>' +
    '</svg>';
  }

  /* ---------------- landing ---------------- */
  V.landing = function () {
    var stats = [
      { icon: 'fa-house-chimney', value: '3', label: 'Zones covered' },
      { icon: 'fa-file-circle-check', value: '12', label: 'Reports in progress' },
      { icon: 'fa-truck', value: '6', label: 'Collections this week' },
      { icon: 'fa-users', value: '1,240', label: 'Residents served' }
    ];

    var features = [
      { icon: 'fa-calendar-check', title: 'Smart scheduling', text: 'Collection days for every street and zone, split between biodegradable and non-biodegradable pickups, with special collections announced ahead of time.' },
      { icon: 'fa-map-location-dot', title: 'GPS tracking', text: 'Every report is tagged with coordinates so crews know exactly where the pile is and officials can see the pattern across the barangay.' },
      { icon: 'fa-bell', title: 'Real-time notifications', text: 'Pickup reminders, status updates and barangay announcements reach the right people without a single group chat being opened.' },
      { icon: 'fa-camera-retro', title: 'Digital reporting', text: 'Residents send a title, photo, category and location in under a minute. Officials triage, assign and resolve from one dashboard.' }
    ];

    var steps = [
      { title: 'Residents report', text: 'Snap a photo, pick a category and drop a pin on the map. EcoTrack generates a reference number so the report can be tracked.' },
      { title: 'Barangay dispatches', text: 'Officials review the queue, set priority and assign the nearest collection crew. Status changes notify the resident automatically.' },
      { title: 'Crews collect', text: 'Collectors see the exact location, photo and notes on their phone, then mark the stop as cleaned once the area is verified.' }
    ];

    return '' +
    '<section class="hero">' +
      '<div class="container hero__grid">' +
        '<div class="hero__copy">' +
          '<span class="eyebrow"><i class="fa-solid fa-seedling" aria-hidden="true"></i> Naga City · Camarines Sur</span>' +
          '<h1 class="hero__title">A Cleaner Community <span class="accent">Starts With Us.</span></h1>' +
          '<p class="hero__lead">EcoTrack connects residents, barangay officials and collection crews in one platform — schedules, GPS-tagged reports, photo evidence and real-time updates, so no pile of garbage waits another week.</p>' +
          '<div class="hero__actions">' +
            '<a class="btn btn--primary" href="#/register"><i class="fa-solid fa-user-plus" aria-hidden="true"></i> Get Started</a>' +
            '<button type="button" class="btn btn--outline" data-scroll="features"><i class="fa-solid fa-circle-play" aria-hidden="true"></i> Learn More</button>' +
          '</div>' +
          '<div class="hero__proof">' +
            '<div class="avatar-stack" aria-hidden="true">' +
              '<span class="avatar">MS</span><span class="avatar">AV</span><span class="avatar">PL</span><span class="avatar">RC</span>' +
            '</div>' +
            '<p><strong>1,240 residents</strong> across 3 zones already use EcoTrack to keep their streets clean.</p>' +
          '</div>' +
        '</div>' +
        '<div class="hero__visual">' +
          '<div class="hero-illustration">' + scene() + '</div>' +
          '<div class="hero-float hero-float--a">' +
            '<span class="hero-float__icon"><i class="fa-solid fa-truck-fast" aria-hidden="true"></i></span>' +
            '<span><strong>Route dispatched</strong><small>Truck 01 · 4 stops</small></span>' +
          '</div>' +
          '<div class="hero-float hero-float--b">' +
            '<span class="hero-float__icon"><i class="fa-solid fa-location-dot" aria-hidden="true"></i></span>' +
            '<span><strong>Report resolved</strong><small>Mabini St. · 2h ago</small></span>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="stat-strip" aria-label="EcoTrack at a glance">' +
      '<div class="container stat-strip__grid">' +
        stats.map(function (s) {
          return '<div class="stat-strip__item"><i class="fa-solid ' + s.icon + '" aria-hidden="true"></i>' +
            '<div><strong>' + s.value + '</strong><span>' + s.label + '</span></div></div>';
        }).join('') +
      '</div>' +
    '</section>' +

    '<section class="section" id="features">' +
      '<div class="container">' +
        '<div class="section-head">' +
          '<span class="eyebrow"><i class="fa-solid fa-star" aria-hidden="true"></i> What EcoTrack does</span>' +
          '<h2>Everything a barangay needs to keep waste moving</h2>' +
          '<p>Four connected tools replace the group chats, paper logs and guesswork that make collection slow.</p>' +
        '</div>' +
        '<div class="feature-grid">' +
          features.map(function (f) {
            return '<article class="feature-card">' +
              '<span class="feature-card__icon"><i class="fa-solid ' + f.icon + '" aria-hidden="true"></i></span>' +
              '<h3>' + f.title + '</h3>' +
              '<p>' + f.text + '</p>' +
            '</article>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="section section--tint" id="how">' +
      '<div class="container">' +
        '<div class="section-head">' +
          '<span class="eyebrow"><i class="fa-solid fa-route" aria-hidden="true"></i> How it works</span>' +
          '<h2>From a photo to a clean street in three steps</h2>' +
          '<p>Every report has an owner, a location and a status that everyone can see.</p>' +
        '</div>' +
        '<div class="steps">' +
          steps.map(function (s, i) {
            return '<article class="step">' +
              '<span class="step__num">' + (i + 1) + '</span>' +
              '<h3>' + s.title + '</h3><p>' + s.text + '</p>' +
            '</article>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="section" id="about">' +
      '<div class="container about-grid">' +
        '<div class="about-media">' +
          '<div class="about-card">' + scene(true) + '</div>' +
          '<div class="about-badge">' +
            '<i class="fa-solid fa-recycle" aria-hidden="true"></i>' +
            '<div><strong>35%</strong><span>fewer missed pickups</span></div>' +
          '</div>' +
        '</div>' +
        '<div>' +
          '<span class="eyebrow"><i class="fa-solid fa-leaf" aria-hidden="true"></i> About EcoTrack</span>' +
          '<h2 style="font-size:clamp(24px,3vw,34px);margin:16px 0 14px">Built with barangays, for barangays</h2>' +
          '<p class="muted" style="font-size:14.5px;line-height:1.7">EcoTrack started as a simple question: why does a resident have to call the barangay hall three times before a pile of garbage is collected? The answer was visibility. This platform gives every report a location, every collection a schedule, and every resident a way to see what happens next.</p>' +
          '<ul class="about-list">' +
            '<li><i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>One shared record of every report, from submission to verified cleanup.</span></li>' +
            '<li><i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>Collection schedules residents can actually find, with reminders before pickup day.</span></li>' +
            '<li><i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>Dashboards for officials and crews that work on the phones they already carry.</span></li>' +
            '<li><i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>Open data on volume, category and response time for barangay reporting.</span></li>' +
          '</ul>' +
          '<div class="row mt-3" style="gap:12px;flex-wrap:wrap">' +
            '<a class="btn btn--primary" href="#/register">Create a free account</a>' +
            '<a class="btn btn--ghost" href="#/login">Sign in to the demo <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="section" style="padding-top:10px">' +
      '<div class="container">' +
        '<div class="cta-band">' +
          '<div>' +
            '<h2>A cleaner community starts with one report.</h2>' +
            '<p>Join the residents, officials and crews already using EcoTrack in Naga City.</p>' +
          '</div>' +
          '<div class="cta-band__actions">' +
            '<a class="btn btn--primary" href="#/register"><i class="fa-solid fa-user-plus" aria-hidden="true"></i> Get Started</a>' +
            '<a class="btn btn--outline-light" href="#/login"><i class="fa-solid fa-right-to-bracket" aria-hidden="true"></i> Explore the demo</a>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  };

  /* ---------------- auth shell ---------------- */
  function authAside(title, text, points) {
    return '<aside class="auth__aside">' +
      '<span class="eyebrow"><i class="fa-solid fa-leaf" aria-hidden="true"></i> EcoTrack Portal</span>' +
      '<h1>' + title + '</h1>' +
      '<p>' + text + '</p>' +
      '<ul class="auth-points">' +
        points.map(function (p) {
          return '<li><i class="fa-solid fa-check" aria-hidden="true"></i>' + p + '</li>';
        }).join('') +
      '</ul>' +
    '</aside>';
  }

  function demoBox() {
    return '<div class="auth-demo">' +
      '<div class="auth-demo__title"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> Try a demo account</div>' +
      '<div class="demo-btns">' +
        '<button type="button" class="demo-btn" data-demo="resident"><i class="fa-solid fa-house-user" aria-hidden="true"></i>' +
          '<span><strong>Resident</strong><span>resident</span></span></button>' +
        '<button type="button" class="demo-btn" data-demo="admin"><i class="fa-solid fa-user-tie" aria-hidden="true"></i>' +
          '<span><strong>City official</strong><span>admin</span></span></button>' +
        '<button type="button" class="demo-btn" data-demo="collector"><i class="fa-solid fa-truck" aria-hidden="true"></i>' +
          '<span><strong>Garbage collector</strong><span>collector</span></span></button>' +
      '</div>' +
      '<p class="tiny muted" style="margin-top:9px">Password for all demo accounts: <strong>demo1234</strong></p>' +
    '</div>';
  }

  V.login = function () {
    return '<section class="auth">' +
      '<div class="container auth__grid">' +
        authAside(
          'Welcome back to a cleaner barangay.',
          'Sign in to track your reports, check collection schedules and get notified before the truck arrives.',
          ['See your report status in real time', 'Pickup reminders before collection day', 'Report garbage in under a minute']
        ) +
        '<div class="auth-card">' +
          '<h2>Sign in</h2>' +
          '<p class="auth-card__sub">Use your EcoTrack account. Residents, officials and collectors sign in here.</p>' +
          '<form class="form" id="loginForm" novalidate>' +
            '<div class="field" data-field="username">' +
              '<label for="loginUsername">Username <span class="req">*</span></label>' +
              '<input class="input" type="text" id="loginUsername" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="your.username" required />' +
              '<span class="field__error" data-error></span>' +
            '</div>' +
            '<div class="field" data-field="password">' +
              '<label for="loginPassword">Password <span class="req">*</span></label>' +
              '<div class="input-group">' +
                '<input class="input" type="password" id="loginPassword" name="password" autocomplete="current-password" placeholder="Enter your password" required />' +
                '<button type="button" class="input-group__btn" data-toggle-password aria-label="Show password" aria-pressed="false"><i class="fa-regular fa-eye" aria-hidden="true"></i></button>' +
              '</div>' +
              '<span class="field__error" data-error></span>' +
            '</div>' +
            '<div class="check-row">' +
              '<label class="check"><input type="checkbox" id="loginRemember" checked /> Keep me signed in</label>' +
              '<a class="linklike" href="#/forgot">Forgot password?</a>' +
            '</div>' +
            '<button class="btn btn--primary btn--block" type="submit" id="loginSubmit">Sign in</button>' +
          '</form>' +
          demoBox() +
          '<p class="auth-switch">New to EcoTrack? <a href="#/register">Create an account</a></p>' +
        '</div>' +
      '</div>' +
    '</section>';
  };

  V.register = function () {
    var zones = ET.ZONES.map(function (z) {
      return '<option value="' + esc(z) + '">' + esc(z) + '</option>';
    }).join('');
    return '<section class="auth">' +
      '<div class="container auth__grid">' +
        authAside(
          'Join the barangay that reports, tracks and resolves.',
          'Create an account in a minute. Residents get schedules and updates; officials and crews get the dashboard their role needs.',
          ['Automatic collection reminders', 'Track every report with a reference number', 'One account for the whole barangay']
        ) +
        '<div class="auth-card auth-card--wide">' +
          '<h2>Create your account</h2>' +
          '<p class="auth-card__sub">Choose the role that matches how you will use EcoTrack.</p>' +
          '<form class="form" id="registerForm" novalidate>' +
            '<div class="field">' +
              '<label>I am signing up as <span class="req">*</span></label>' +
              '<div class="role-picker">' +
                '<label class="role-option"><input type="radio" name="role" value="resident" checked />' +
                  '<span><i class="fa-solid fa-house-user" aria-hidden="true"></i>Resident</span></label>' +
                '<label class="role-option"><input type="radio" name="role" value="admin" />' +
                  '<span><i class="fa-solid fa-user-tie" aria-hidden="true"></i>Official</span></label>' +
                '<label class="role-option"><input type="radio" name="role" value="collector" />' +
                  '<span><i class="fa-solid fa-truck" aria-hidden="true"></i>Collector</span></label>' +
              '</div>' +
            '</div>' +
            '<div class="field" data-field="name">' +
              '<label for="regName">Full name <span class="req">*</span></label>' +
              '<input class="input" type="text" id="regName" name="name" autocomplete="name" placeholder="Maria Santos" required />' +
              '<span class="field__error" data-error></span>' +
            '</div>' +
            '<div class="field" data-field="username">' +
              '<label for="regUsername">Username <span class="req">*</span></label>' +
              '<input class="input" type="text" id="regUsername" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="your.username" required />' +
              '<span class="field__error" data-error></span>' +
            '</div>' +
            '<div class="field-row">' +
              '<div class="field" data-field="zone">' +
                '<label for="regZone">Zone <span class="req">*</span></label>' +
                '<select class="select" id="regZone" name="zone">' + zones + '</select>' +
              '</div>' +
              '<div class="field">' +
                '<label for="regStreet">Street</label>' +
                '<input class="input" type="text" id="regStreet" name="street" placeholder="Panganiban Drive" />' +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<label for="regPhone">Mobile number</label>' +
              '<input class="input" type="tel" id="regPhone" name="phone" autocomplete="tel" placeholder="0917 000 0000" />' +
            '</div>' +
            '<div class="field" data-field="password">' +
              '<label for="regPassword">Password <span class="req">*</span></label>' +
              '<div class="input-group">' +
                '<input class="input" type="password" id="regPassword" name="password" autocomplete="new-password" placeholder="At least 8 characters" required />' +
                '<button type="button" class="input-group__btn" data-toggle-password aria-label="Show password" aria-pressed="false"><i class="fa-regular fa-eye" aria-hidden="true"></i></button>' +
              '</div>' +
              '<span class="field__hint">Minimum 8 characters, with at least one letter and one number.</span>' +
              '<span class="field__error" data-error></span>' +
            '</div>' +
            '<div class="field" data-field="confirm">' +
              '<label for="regConfirm">Confirm password <span class="req">*</span></label>' +
              '<input class="input" type="password" id="regConfirm" name="confirm" autocomplete="new-password" placeholder="Re-enter your password" required />' +
              '<span class="field__error" data-error></span>' +
            '</div>' +
            '<label class="check"><input type="checkbox" id="regTerms" required /> I agree to the barangay data privacy notice.</label>' +
            '<button class="btn btn--primary btn--block" type="submit" id="registerSubmit">Create account</button>' +
          '</form>' +
          '<p class="auth-switch">Already registered? <a href="#/login">Sign in</a></p>' +
        '</div>' +
      '</div>' +
    '</section>';
  };

  V.forgot = function () {
    return '<section class="auth">' +
      '<div class="container auth__grid">' +
        authAside(
          'Reset your password.',
          'Enter the username on your EcoTrack account and we will contact the barangay office to recover your password.',
          ['Works for all three roles', 'Reset links expire after 30 minutes', 'Call the barangay hall if you need help']
        ) +
        '<div class="auth-card">' +
          '<h2>Forgot password</h2>' +
          '<p class="auth-card__sub">Enter your registered username to request a password reset.</p>' +
          '<form class="form" id="forgotForm" novalidate>' +
            '<div class="field" data-field="username">' +
              '<label for="forgotUsername">Username <span class="req">*</span></label>' +
              '<input class="input" type="text" id="forgotUsername" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="your.username" required />' +
              '<span class="field__error" data-error></span>' +
            '</div>' +
            '<button class="btn btn--primary btn--block" type="submit">Send reset link</button>' +
          '</form>' +
          '<p class="auth-switch"><a href="#/login"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Back to sign in</a></p>' +
        '</div>' +
      '</div>' +
    '</section>';
  };
})();
