// "Ask R&E": website chat for R&E Heating and Air Conditioning. Answers stream from the R&E assistant server
// (Railway, ../../../agent/server), which holds the model key, the rules and the checked facts. Nothing here can change
// what the assistant knows. The conversation is kept for this tab only. It cannot book anything: it points to Call and Book.
//
// Wiring (src/hooks.mjs): css: ['assist.css'], js: ['assist.js'], and optionally
//   bodyEnd: '<div class="assist" data-api="https://re-heating-and-air-assistant-production.up.railway.app"></div>'
// The button and panel are built here inside that empty box (so the markup can't drift); if a page has no box, one is
// made with the address below. assist.css styles them. The script may sit before or after the box, with or without defer.
// Path prefix: the site root is worked out from this script's own address (<root>js/assist.js, so root = one folder up);
// icons come from <root>media/icons/ and Book opens <root>book/. It therefore works at any folder depth and from a
// sub-folder (GitHub Pages). data-base="/sub/path/" on the box overrides it.
// Icons are the site's cut-out PNGs (media/icons); nothing is drawn in code.
// Optional: [data-assist] on any other element (for example an "Ask R&E" link) opens the panel;
// <body data-assist-after="1.2"> changes how many screens of scroll pass before the button shows (default 0.6, least 0.3);
// [data-assist-clear] on any element makes the button step aside while that element passes under it.
//
// Where the button sits: bottom right, hidden on the first screen; it comes up after the visitor scrolls. The header (with
// the site's Call and Book) is at the top, so the two never meet. The button fades out while a Call or Book button, a form
// field or a form button of the page passes under it, so it never covers the closing form or an action.
(() => {
  const d = document, me = d.currentScript;
  const DEFAULT_API = 'https://re-heating-and-air-assistant-production.up.railway.app';
  const start = () => {
    let box = d.querySelector('.assist');
    if (!box) { box = d.createElement('div'); box.className = 'assist'; d.body.appendChild(box); }
    if (box.dataset.ready) return; box.dataset.ready = '1';
    const API = (box.dataset.api || (me && me.dataset.api) || DEFAULT_API).replace(/\/+$/, '');
    const BASE = (box.dataset.base || (me && me.src ? new URL('..', me.src).pathname : '/')).replace(/\/?$/, '/');
    const LABEL = 'Ask R&amp;E', phone = '(860) 970-9050', tel = 'tel:+18609709050';
    // icons load when they are first needed (the button's when it first shows, the panel's when it first opens)
    const ico = (id, s) => `<i class="assist-ico"><img data-src="${BASE}media/icons/${id}.png" alt="" width="${s}" height="${s}" decoding="async"></i>`;
    const loadIcons = root => root.querySelectorAll('img[data-src]').forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src'); });

    box.innerHTML = `
  <button type="button" class="assist-fab" aria-controls="assist-panel" aria-expanded="false" aria-label="Ask R&amp;E: ask a question" tabindex="-1">${ico('thermostat', 30)}<span>${LABEL}</span></button>
  <section class="assist-panel" id="assist-panel" role="dialog" aria-labelledby="assist-h" tabindex="-1" hidden>
    <header class="assist-hd"><div><p class="assist-tag">AI assistant · checked facts only</p><h2 id="assist-h">${LABEL}</h2></div><button type="button" class="assist-x" aria-label="Close chat">Close</button></header>
    <div class="assist-log" aria-live="polite"></div>
    <div class="assist-chips" aria-label="Suggested questions"></div>
    <form class="assist-form"><textarea id="assist-q" rows="1" maxlength="1000" placeholder="Ask about your heat or cooling" enterkeyhint="send" aria-label="Your question"></textarea><button type="submit">Send</button></form>
    <div class="assist-acts"><a class="call" href="${tel}">${ico('phone', 22)}<span>Call ${phone}</span></a><a class="book" href="${BASE}book/">${ico('calendar', 22)}<span>Book a visit</span></a></div>
  </section>`;

    const panel = box.querySelector('.assist-panel'), log = box.querySelector('.assist-log'), form = box.querySelector('.assist-form'), q = form.querySelector('textarea');
    const chips = box.querySelector('.assist-chips'), fab = box.querySelector('.assist-fab'), openers = [fab, ...d.querySelectorAll('[data-assist]')].filter(Boolean);
    const HELLO = `Hi. What’s going on with your heat, hot water or cooling? I can answer questions about what we fix, our office hours, license, reviews and ways to pay. If I don’t know, I’ll say so and give you the number, ${phone}. I can’t book a visit myself: use Book a visit or call.`;
    const SUGGEST = ['Do you work on oil boilers?', 'What are your office hours?', 'Is the estimate free?', 'My radiators are cold'];
    let msgs = []; try { msgs = JSON.parse(sessionStorage.getItem('re-chat') || '[]'); } catch (e) {}
    const save = () => { try { sessionStorage.setItem('re-chat', JSON.stringify(msgs.slice(-20))); } catch (e) {} };

    // safe, small formatter: escape everything, then add bold, lists, and links for the phone and the booking page
    const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const links = s => s
      .replace(/\s*\(\/?book\/?\)/g, '')
      .replace(/\(?860\)?[ .-]?970[ .-]9050/g, `<a href="${tel}">${phone}</a>`)
      .replace(/\b(Book a visit|Book online|Book Online|Book A Visit)( page)?/g, m => `<a href="${BASE}book/">${m}</a>`);
    const fmt = t => { const lines = esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n'); let html = '', list = null;
      for (const raw of lines) { const l = raw.trim(); const m = l.match(/^(?:[-*•]|\d+\.)\s+(.*)$/);
        if (m) { const tag = /^\d/.test(l) ? 'ol' : 'ul'; if (list !== tag) { if (list) html += `</${list}>`; html += `<${tag}>`; list = tag; } html += `<li>${links(m[1])}</li>`; continue; }
        if (list) { html += `</${list}>`; list = null; } if (l) html += `<p>${links(l)}</p>`; }
      if (list) html += `</${list}>`; return html; };

    const bubble = (role, text) => { const el = d.createElement('div'); el.className = 'am ' + role; el.innerHTML = role === 'user' ? `<p>${esc(text)}</p>` : fmt(text); log.appendChild(el); log.scrollTop = log.childElementCount > 1 ? log.scrollHeight : 0; return el; };
    const renderAll = () => { log.replaceChildren(); bubble('bot', HELLO); msgs.forEach(m => bubble(m.role === 'user' ? 'user' : 'bot', m.content)); chips.hidden = msgs.length > 0; };
    SUGGEST.forEach(s => { const b = d.createElement('button'); b.type = 'button'; b.textContent = s; b.addEventListener('click', () => ask(s)); chips.appendChild(b); });

    let busy = false;
    async function ask(text) {
      text = text.trim(); if (!text || busy) return; busy = true; chips.hidden = true; form.classList.add('busy');
      msgs.push({ role: 'user', content: text }); bubble('user', text); save();
      const dots = label => `<span class="dots" aria-label="${label}"><i></i><i></i><i></i></span>`; // moves only while an answer is loading
      const out = bubble('bot', ''); out.classList.add('typing'); out.innerHTML = dots('Typing');
      let got = '';
      try {
        const r = await fetch(API + '/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: msgs }) });
        if (!r.ok) { let t = ''; try { t = (await r.json()).text; } catch (e) {} throw new Error(t || 'HTTP ' + r.status); }
        const rd = r.body.getReader(), dec = new TextDecoder();
        for (;;) { const { done, value } = await rd.read(); if (done) break; got += dec.decode(value, { stream: true });
          const cut = got.lastIndexOf('\u001e'); if (cut >= 0) got = got.slice(cut + 1); // the assistant looked something up: replace the half-answer
          if (!got.trim()) { out.classList.add('typing'); out.innerHTML = dots('Looking that up'); continue; }
          out.classList.remove('typing'); out.innerHTML = fmt(got); log.scrollTop = log.scrollHeight; }
      } catch (e) { got = (e && e.message && !/^HTTP|Failed to fetch|NetworkError|Load failed/i.test(e.message)) ? e.message : `I can't reach the assistant right now. Please call the crew at ${phone}.`; }
      if (!got.trim()) got = `Sorry, I don't have an answer for that. Please call the crew at ${phone}.`;
      out.classList.remove('typing'); out.innerHTML = fmt(got); msgs.push({ role: 'assistant', content: got }); save();
      busy = false; form.classList.remove('busy'); log.scrollTop = log.scrollHeight;
    }
    form.addEventListener('submit', e => { e.preventDefault(); const t = q.value; q.value = ''; grow(); ask(t); });
    q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
    const grow = () => { q.style.height = 'auto'; q.style.height = Math.min(q.scrollHeight, 120) + 'px'; }; q.addEventListener('input', grow);

    // open the connection to the assistant as soon as someone shows interest, so the first answer doesn't wait for a handshake
    let warmed = 0; const warm = () => { if (Date.now() - warmed < 60000) return; warmed = Date.now(); fetch(API + '/health', { mode: 'cors' }).catch(() => {}); };
    openers.forEach(o => ['pointerenter', 'touchstart', 'focus'].forEach(t => o.addEventListener(t, warm, { passive: true })));

    // phones and upright tablets: the panel fills the screen and the page behind stops scrolling
    const phoneW = matchMedia('(max-width:900px),(orientation:portrait) and (max-width:1100px)'), fine = matchMedia('(hover:hover) and (pointer:fine)');
    const vv = window.visualViewport; // keeps the panel inside what is visible when the phone keyboard is up
    const fit = () => { if (panel.hidden || !phoneW.matches || !vv) { panel.style.height = panel.style.top = ''; return; } panel.style.height = vv.height + 'px'; panel.style.top = vv.offsetTop + 'px'; log.scrollTop = log.scrollHeight; };
    if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
    const lock = on => d.documentElement.classList.toggle('assist-on', on);
    let lastFocus = null;
    const setOpen = on => { panel.hidden = !on; box.classList.toggle('open', on); lock(on && phoneW.matches);
      openers.forEach(o => o.setAttribute('aria-expanded', on));
      if (on) { warm(); loadIcons(panel); lastFocus = d.activeElement; if (!log.childElementCount) renderAll(); fit();
        if (panel.animate) panel.animate([{ opacity: 0, transform: 'translate(0,14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' });
        setTimeout(() => (fine.matches ? q : panel).focus({ preventScroll: true }), 60); // no keyboard popping up over the greeting on phones
        log.scrollTop = log.childElementCount > 1 ? log.scrollHeight : 0; } else { fit(); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }
      place(); };
    openers.forEach(o => o.addEventListener('click', e => { e.preventDefault(); setOpen(panel.hidden); }));
    box.querySelector('.assist-x').addEventListener('click', () => setOpen(false));
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) setOpen(false); });
    phoneW.addEventListener('change', () => { lock(!panel.hidden && phoneW.matches); fit(); });

    // ---------- where the floating button sits ----------
    const after = Math.max(+(d.body.dataset.assistAfter || 0.6) || 0.6, 0.3); // screens of scroll before it shows: never on the first screen
    const CTA = 'a[href^="tel:"], a[href$="book/"], a[href*="book/?"], a[href*="book/#"], .btn, form input, form select, form textarea, form button, button[type="submit"], input[type="submit"], [data-assist-clear]';
    let loaded = d.readyState === 'complete', ctas = [], ctaAt = 0, shown = null, tick = 0;
    const place = () => { tick = 0; const vh = innerHeight, max = Math.max(0, d.documentElement.scrollHeight - vh);
      // a page too short to scroll shows the button once it has loaded; otherwise it waits for the scroll
      let on = max < 40 ? loaded : scrollY >= Math.min(after * vh, max - 2);
      if (on && panel.hidden) { // never over a Call, Book or form control of the page: step out while one passes under
        const now = Date.now(); if (now - ctaAt > 1500) { ctaAt = now; ctas = [...d.querySelectorAll(CTA)].filter(el => !el.closest('.assist, .nav, .menu')); }
        const w = fab.offsetWidth, h = fab.offsetHeight, x0 = fab.offsetLeft - 8, y0 = fab.offsetTop - 8, x1 = x0 + w + 16, y1 = y0 + h + 16; // where it rests, plus a margin
        for (const el of ctas) { const r = el.getBoundingClientRect(); if (r.width && r.bottom > y0 && r.top < y1 && r.right > x0 && r.left < x1) { on = false; break; } } }
      if (on !== shown) { shown = on; if (on) loadIcons(fab); fab.classList.toggle('show', on); if (on) fab.removeAttribute('tabindex'); else fab.setAttribute('tabindex', '-1'); } };
    const kick = () => { if (!tick) tick = requestAnimationFrame(place); };
    const relay = () => { ctaAt = 0; kick(); };
    addEventListener('scroll', kick, { passive: true }); addEventListener('resize', relay);
    addEventListener('load', () => { loaded = true; relay(); });
    relay();
  };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})();
