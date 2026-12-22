/* Work gallery: the picker (one kind of work shows at a time) and the larger view of a photo.
   Going back from the larger view (its Back button, Escape, or the browser's own Back) returns to the same scroll spot:
   the page underneath never moves, and the spot is put back by hand as well.
   Without this script every kind is simply shown, one under another. */
(function () {
  'use strict';
  var d = document, html = d.documentElement;
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  var tabs = $$('.gp-tab'), kinds = $$('.gk'), asks = $$('.gl-ask'), lb = d.getElementById('lb');
  if (!tabs.length || !kinds.length) return;

  /* ---- the picker ----
     The address carries the kind (#air-conditioning) but no element has that id, so the browser never jumps to it by itself. */
  function kindOf(el) { return el.getAttribute('data-kind'); }
  function pick(id, quiet) {
    var found = false;
    kinds.forEach(function (k) { if (kindOf(k) === id) found = true; });
    if (!found) return false;
    tabs.forEach(function (t) { t.setAttribute('aria-pressed', t.getAttribute('data-kind') === id ? 'true' : 'false'); });
    kinds.forEach(function (k) {
      var on = kindOf(k) === id, was = k.classList.contains('on');
      k.classList.toggle('on', on);
      if (on === was) return;
      /* entrances belong to the shown kind only: a hidden kind never has one waiting */
      $$('.gv', k).forEach(function (el) {
        if (!on) { el.classList.remove('rv', 'in'); return; }
        el.classList.remove('in'); el.classList.add('rv');
        if (window.RE && window.RE.reveal) window.RE.reveal(el); else el.classList.add('in');
      });
    });
    asks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-kind') === id); });
    if (window.RE && window.RE.fit) window.RE.fit();           /* the shown question is fitted to the width */
    if (!quiet) { try { history.replaceState(history.state, '', '#' + id); } catch (e) {} }
    return true;
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { pick(t.getAttribute('data-kind')); }); });
  function currentKind() { var k = kinds.filter(function (x) { return x.classList.contains('on'); })[0]; return kindOf(k || kinds[0]); }

  /* the other kinds' photos are fetched quietly once the page has settled, so choosing a kind shows pictures at once
     (a browser never fetches a lazy picture inside a hidden block by itself) */
  function warm() { $$('.gk img[loading="lazy"]').forEach(function (im) { im.loading = 'eager'; }); }
  function soon() { setTimeout(warm, 900); }
  if (d.readyState === 'complete') soon(); else window.addEventListener('load', soon);

  /* ---- the larger view ---- */
  if (!lb) return;
  var pic = d.getElementById('lbPic'), h = d.getElementById('lbH'), p = d.getElementById('lbP'), pos = d.getElementById('lbPos');
  var open = null, opener = null, spot = 0, pushed = false;
  function figureOf(id) { return d.getElementById(id); }
  function setOf(fig) { return $$('.gi[data-kind="' + fig.getAttribute('data-kind') + '"]'); }
  function fill(fig) {
    var src = fig.querySelector('img'), list = setOf(fig), n = list.indexOf(fig) + 1;
    var im = d.createElement('img');
    im.src = src.currentSrc || src.src; im.alt = src.alt; im.width = src.getAttribute('width'); im.height = src.getAttribute('height');
    im.decoding = 'async';
    pic.textContent = ''; pic.appendChild(im);
    pic.style.setProperty('--w', src.getAttribute('width'));
    h.textContent = fig.querySelector('h3').textContent;
    p.textContent = fig.querySelector('figcaption p').textContent;
    pos.textContent = n + ' of ' + list.length;
    lb.classList.remove('swap'); void lb.offsetWidth; lb.classList.add('swap');   /* replay the short arrival for each photo */
    open = fig.id;
  }
  function show(id, fromHistory) {
    var fig = figureOf(id); if (!fig || !fig.classList.contains('gi')) return false;
    if (!open) { spot = window.pageYOffset; opener = d.activeElement; }
    pick(fig.getAttribute('data-kind'), true);
    if (!open) { lb.hidden = false; lb.classList.add('show'); }
    html.classList.add('lb-open');
    fill(fig); lb.scrollTop = 0;
    if (!fromHistory) {
      try { history.pushState({ photo: id }, '', '#photo-' + id); pushed = true; } catch (e) {}
    }
    var back = lb.querySelector('[data-lb="close"]'); try { back.focus({ preventScroll: true }); } catch (e) {}
    return true;
  }
  function hide() {
    if (!open) return;
    lb.hidden = true; lb.classList.remove('show', 'swap'); html.classList.remove('lb-open');
    pic.textContent = ''; open = null; pushed = false;
    var y = spot;                                                                   /* the same spot, to the pixel: now, and once more */
    if (Math.abs(window.pageYOffset - y) > 1) window.scrollTo(0, y);               /* after the browser has finished going back */
    requestAnimationFrame(function () { if (!open && Math.abs(window.pageYOffset - y) > 1) window.scrollTo(0, y); });
    if (opener && opener.focus) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
    opener = null;
  }
  function close() {
    if (!open) return;
    if (pushed) history.back();                                                    /* popstate then hides it */
    else { try { history.replaceState(null, '', '#' + currentKind()); } catch (e) {} hide(); }
  }
  function step(dir) {
    var fig = figureOf(open); if (!fig) return;
    var list = setOf(fig), next = list[(list.indexOf(fig) + dir + list.length) % list.length];
    fill(next);
    try { history.replaceState({ photo: next.id }, '', '#photo-' + next.id); } catch (e) {}
  }
  $$('.gi-open').forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-photo')); }); });
  lb.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-lb]');
    if (b) { var a = b.getAttribute('data-lb'); if (a === 'close') close(); else step(a === 'next' ? 1 : -1); return; }
    if (!ev.target.closest('.lb-fig,.lb-bar,.lb-nav')) close();                     /* a tap on the empty dark closes it */
  });
  d.addEventListener('keydown', function (ev) {
    if (!open) return;
    if (ev.key === 'Escape') close();
    else if (ev.key === 'ArrowRight') step(1);
    else if (ev.key === 'ArrowLeft') step(-1);
    else if (ev.key === 'Tab') {                                                    /* keep the keyboard inside the larger view */
      var f = $$('button', lb), first = f[0], last = f[f.length - 1];
      if (ev.shiftKey && d.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && d.activeElement === last) { ev.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('popstate', function (ev) {
    var st = ev.state;
    if (st && st.photo) show(st.photo, true); else hide();
  });

  /* ---- arriving with an address: #air-conditioning opens that kind, #photo-… opens that photo ---- */
  var hash = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (hash.indexOf('photo-') === 0) show(hash.slice(6), true);
  else if (hash) pick(hash, true);
})();
