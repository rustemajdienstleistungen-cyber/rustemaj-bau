/* Cookie-Einwilligung – erzeugt von einwilligung-setup.mjs
   Google Analytics wird erst nach einem Klick auf „Akzeptieren“ geladen. */
(function () {
  'use strict';

  var GA4_ID = 'G-P769M6PR9F';
  var VERSION = 1;            // erhöhen, wenn neue Dienste dazukommen: fragt alle neu
  var MAX_AGE = 365 * 24 * 60 * 60 * 1000; // nach 12 Monaten neu fragen
  var KEY = 'rb_einwilligung';

  var memory = null, box = null, lastFocus = null, gaLoaded = false;

  function read() {
    var c = memory;
    try { c = JSON.parse(window.localStorage.getItem(KEY)) || memory; } catch (e) {}
    if (!c || c.v !== VERSION || typeof c.statistik !== 'boolean') return null;
    var age = new Date().getTime() - c.t;
    return age >= 0 && age < MAX_AGE ? c : null;
  }
  function save(yes) {
    memory = { v: VERSION, statistik: yes, t: new Date().getTime() };
    try { window.localStorage.setItem(KEY, JSON.stringify(memory)); } catch (e) {}
  }

  /* ----- Google Analytics ----- */
  function gtag() { window.dataLayer.push(arguments); }
  function loadGa() {
    if (!GA4_ID || gaLoaded) return;
    gaLoaded = true;
    window['ga-disable-' + GA4_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;
    gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', GA4_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: 31536000
    });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA4_ID;
    document.head.appendChild(s);
  }
  function clearGa() {
    if (GA4_ID) window['ga-disable-' + GA4_ID] = true;
    var parts = window.location.hostname.split('.');
    var cookies = document.cookie ? document.cookie.split(';') : [];
    for (var i = 0; i < cookies.length; i++) {
      var name = cookies[i].split('=')[0].replace(/^\s+|\s+$/g, '');
      if (!/^_ga(_|$)/.test(name)) continue;
      var dead = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
      document.cookie = dead;
      for (var j = 0; j < parts.length; j++) {
        document.cookie = dead + '; domain=' + parts.slice(j).join('.');
      }
    }
  }

  /* ----- Banner ----- */
  function baseUrl() {
    var s = document.querySelector('script[src*="einwilligung.js"]');
    return s ? s.src.replace(/[^\/]*$/, '') : '';
  }
  function build() {
    box = document.createElement('div');
    box.className = 'rb-consent';
    box.id = 'rb-consent';
    box.hidden = true;
    box.setAttribute('role', 'region');
    box.setAttribute('aria-labelledby', 'rb-consent-title');
    box.innerHTML =
      '<div class="rb-consent__text">' +
        '<h2 id="rb-consent-title" tabindex="-1">Cookies auf dieser Website</h2>' +
        '<p>Mit Ihrer Einwilligung messen wir per Google Analytics, wie unsere Website genutzt wird, um sie zu verbessern. Dabei werden Cookies gesetzt und Daten an Google übermittelt, auch in die USA. Ihre Auswahl können Sie jederzeit unter „Cookie-Einstellungen“ am Seitenende ändern.</p>' +
        '<p class="rb-consent__status" hidden></p>' +
        '<details><summary>Details</summary><dl>' +
          '<dt>Notwendig (immer aktiv)</dt><dd>Speichert Ihre Auswahl in Ihrem Browser. Speicherdauer: 12 Monate.</dd>' +
          '<dt>Statistik (nur mit Einwilligung)</dt><dd>Google Analytics 4, Google Ireland Limited. Cookies „_ga“ und „_ga_…“, Speicherdauer: bis zu 12 Monate.</dd>' +
        '</dl></details>' +
        '<p class="rb-consent__links"><a href="' + baseUrl() + 'datenschutz.html">Datenschutz</a><a href="' + baseUrl() + 'impressum.html">Impressum</a></p>' +
      '</div>' +
      '<div class="rb-consent__actions">' +
        '<button type="button" class="rb-consent__btn" data-rb="nein">Ablehnen</button>' +
        '<button type="button" class="rb-consent__btn" data-rb="ja">Akzeptieren</button>' +
      '</div>';
    document.body.insertBefore(box, document.body.firstChild);
    box.querySelector('[data-rb="nein"]').addEventListener('click', function () { decide(false); });
    box.querySelector('[data-rb="ja"]').addEventListener('click', function () { decide(true); });
    box.querySelector('details').addEventListener('toggle', layout);
    window.addEventListener('resize', layout);
  }
  function layout() {
    if (!box || box.hidden) return;
    var h = box.offsetHeight, root = document.documentElement;
    root.style.setProperty('--rb-h', h + 'px');
    // Knöpfe nur hochschieben, wenn darüber genug Platz ist
    root.style.setProperty('--rb-fab', (window.innerHeight - h > 220 ? h : 0) + 'px');
  }
  function show(byUser) {
    if (!box) build();
    var c = read(), st = box.querySelector('.rb-consent__status');
    st.hidden = !c;
    if (c) st.textContent = 'Ihre aktuelle Auswahl: Statistik ' + (c.statistik ? 'akzeptiert' : 'abgelehnt') + '.';
    box.hidden = false;
    document.documentElement.classList.add('rb-open');
    layout();
    if (byUser) {
      lastFocus = document.activeElement;
      box.querySelector('h2').focus();
    }
  }
  function hide() {
    box.hidden = true;
    document.documentElement.classList.remove('rb-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    lastFocus = null;
  }
  function decide(yes) {
    save(yes);
    hide();
    if (yes) { loadGa(); return; }
    clearGa();
    if (gaLoaded) window.location.reload(); // bereits geladenes Analytics sicher beenden
  }

  /* ----- Klicks: Cookie-Einstellungen und Kontakt-Messung ----- */
  function up(el, test) {
    while (el && el !== document) { if (test(el)) return el; el = el.parentNode; }
    return null;
  }
  function isOpener(n) { return n.hasAttribute && n.hasAttribute('data-rb-open'); }
  document.addEventListener('click', function (e) {
    if (up(e.target, isOpener)) {
      e.preventDefault();
      show(true);
      return;
    }
    if (!gaLoaded) return;
    var a = up(e.target, function (n) { return n.nodeName === 'A' && n.href; });
    if (!a) return;
    var name = /^tel:/i.test(a.href) ? 'phone_click'
      : /^mailto:/i.test(a.href) ? 'email_click'
      : /^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(a.href) ? 'whatsapp_click' : '';
    if (name) gtag('event', name, { page_path: window.location.pathname });
  }, true);
  document.addEventListener('keydown', function (e) {
    if ((e.key === ' ' || e.key === 'Spacebar') && up(e.target, isOpener)) { e.preventDefault(); show(true); return; }
    // Esc schliesst nur, wenn schon eine Auswahl gespeichert ist
    if ((e.key === 'Escape' || e.key === 'Esc') && box && !box.hidden && read()) hide();
  });

  /* ----- Start ----- */
  function start() {
    var c = read();
    if (!c) { clearGa(); show(false); }
    else if (c.statistik) loadGa();
    else clearGa();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
