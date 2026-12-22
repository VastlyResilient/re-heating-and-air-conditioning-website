/* Shared by every page: menu, timed entrances, the short form, fitted headline lines, link prefetch.
   Public API (see SYSTEM.md): window.RE = { root, reveal(el), fit(), lead }. */
(function () {
  'use strict';
  var d = document, html = d.documentElement;
  html.classList.add('js');
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  var RE = window.RE = window.RE || {};

  /* ---- menu ---- */
  var burger = $('#burger'), menu = $('#menu');
  function setMenu(open) {
    html.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
  }
  if (burger && menu) {
    burger.addEventListener('click', function () { setMenu(!html.classList.contains('menu-open')); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    d.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (html.clientWidth >= 1024) setMenu(false); });
    window.addEventListener('pageshow', function () { setMenu(false); });
  }

  /* ---- timed entrances ----
     .rv            fades up by itself when it arrives (CSS, .8s). --d = delay.
     [data-rv]      gets .in the same way but has no built-in look (the element's own CSS decides).
     [data-rv-seq]  a group: when the group arrives, every .rv / [data-rv] inside comes in, one after another,
                    data-rv-seq="0.4" seconds apart (default 0.12). data-rv-i="2" on a child gives it that place in the
                    order (several children may share a place, e.g. a mark, its line and its name).
     data-rv-at     how much of the element must be on screen first, 0 to 1 (default: its top edge 6% above the bottom).
     An entrance replays: when the visitor scrolls back up until the element is below the screen again, it is reset,
     and it comes in again on the way down. Elements already passed (above the screen) stay shown.
     Events on the element: "rv:in" and "rv:out". */
  var io = 'IntersectionObserver' in window;
  function show(el) {
    if (el.classList.contains('in')) return;
    if (el.hasAttribute('data-rv-seq')) {
      var step = parseFloat(el.getAttribute('data-rv-seq')) || 0.12;
      seqKids(el).forEach(function (k, i) { var n = k.getAttribute('data-rv-i'); k.style.setProperty('--d', ((n === null ? i : +n) * step).toFixed(2) + 's'); k.classList.add('in'); });
    }
    el.classList.add('in');
    el.dispatchEvent(new CustomEvent('rv:in'));
  }
  function hide(el) {
    if (!el.classList.contains('in')) return;
    if (el.hasAttribute('data-rv-seq')) seqKids(el).forEach(function (k) { k.classList.remove('in'); });
    el.classList.remove('in');
    el.dispatchEvent(new CustomEvent('rv:out'));
  }
  function seqKids(el) { return $$('.rv,[data-rv]', el); }
  var enterObs = {}, resetObs = null;
  function enterObserver(at) {
    var key = String(at);
    if (!enterObs[key]) {
      enterObs[key] = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting || en.boundingClientRect.top < 0) show(en.target); });
      }, at > 0 ? { threshold: at } : { rootMargin: '0px 0px -6% 0px', threshold: 0 });
    }
    return enterObs[key];
  }
  RE.reveal = function (el) {
    if (!io) { show(el); return; }
    enterObserver(parseFloat(el.getAttribute('data-rv-at')) || 0).observe(el);
    if (!resetObs) {
      /* fully below the screen (with a little margin, so nothing resets while a sliver still shows) */
      resetObs = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (!en.isIntersecting && en.boundingClientRect.top > 0 && en.rootBounds && en.boundingClientRect.top >= en.rootBounds.bottom) hide(en.target); });
      }, { rootMargin: '0px 0px 8% 0px', threshold: 0 });
    }
    if (!el.hasAttribute('data-rv-once')) resetObs.observe(el);
  };
  $$('.rv,[data-rv],[data-rv-seq]').forEach(function (el) {
    if (!el.hasAttribute('data-rv-seq') && el.parentElement && el.parentElement.closest('[data-rv-seq]')) return;   /* its group brings it in */
    RE.reveal(el);
  });

  /* ---- a headline line fitted to the width: <h2 data-fit><span>…</span> <span>…</span></h2> ----
     Phones: one part per line. From 640px: one line if it stays at least 56px tall, else stacked. */
  RE.fit = function () {
    $$('[data-fit]').forEach(function (el) {
      var parts = $$('span', el); if (!parts.length) return;
      var cs = getComputedStyle(el.parentElement), avail = el.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var vw = html.clientWidth, wide = vw >= 640;
      el.style.fontSize = '100px'; el.classList.add('fit-stack');
      var w = parts.map(function (s) { s.style.display = 'inline-block'; var x = s.getBoundingClientRect().width; s.style.display = ''; return x; });
      var widest = Math.max.apply(null, w), sum = w.reduce(function (a, b) { return a + b; }, 0) + 22 * (w.length - 1);
      var one = avail / sum * 100, stack = avail / widest * 100;
      var useOne = wide && one >= 56, size = useOne ? one : stack;
      size = Math.min(size, wide ? vw * 0.1 : vw * 0.21) * 0.985;
      el.classList.toggle('fit-stack', !useOne);
      el.style.fontSize = size.toFixed(2) + 'px';
    });
  };
  RE.fit();
  window.addEventListener('resize', function () { requestAnimationFrame(RE.fit); });
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(RE.fit);

  /* ---- the short form: nothing is sent. The three answers go to sessionStorage (never into the address) and the booking
     page opens and prefills them. Key "re.lead": {name, phone, service, serviceName, from, at}. ---- */
  RE.lead = { key: 're.lead', read: function () { try { return JSON.parse(sessionStorage.getItem('re.lead') || 'null'); } catch (e) { return null; } } };
  $$('form[data-lead]').forEach(function (f) {
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (f.reportValidity && !f.reportValidity()) return;
      var sel = $('select', f), opt = sel ? sel.options[sel.selectedIndex] : null;
      var data = { name: ($('[data-f="name"]', f) || {}).value || '', phone: ($('[data-f="phone"]', f) || {}).value || '',
        service: sel ? sel.value : '', serviceName: opt && sel.value ? opt.textContent : '', from: location.pathname, at: new Date().toISOString() };
      try { sessionStorage.setItem('re.lead', JSON.stringify(data)); } catch (e) {}
      location.href = f.getAttribute('data-href');
    });
  });

  /* ---- fetch the next page a moment early: on hover or first touch of a link to another page of this site ---- */
  var fetched = {};
  function prefetch(ev) {
    var a = ev.target.closest && ev.target.closest('a[href]'); if (!a) return;
    if (a.origin !== location.origin || a.pathname === location.pathname || a.target === '_blank' || fetched[a.pathname]) return;
    fetched[a.pathname] = 1;
    var l = d.createElement('link'); l.rel = 'prefetch'; l.href = a.pathname; d.head.appendChild(l);
  }
  d.addEventListener('pointerenter', prefetch, { capture: true, passive: true });
  d.addEventListener('touchstart', prefetch, { capture: true, passive: true });
})();
