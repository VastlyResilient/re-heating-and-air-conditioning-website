/* The booking page (/book/): R&E's own five-step flow in one panel: service, system, time, details, review.
   Step logic from the studio's own-booking-flow (assets/booking/book.js), with this site's changes:
   - DEMO. Nothing is sent anywhere and the page says so. Openings are sample data made per day, only inside the real
     office hours given on the form (data-windows, data-closed: Monday to Friday, 8 AM to 6 PM). Four fixed holidays
     (New Year's Day, July 4, Thanksgiving, Christmas Day) show no sample openings.
   - The 14 days are a grid (nothing scrolls sideways). No town list, so no "out of area" note. No texting claim.
   - Prefill: sessionStorage "re.lead" from the site's short form (name, phone, service), and ?need=…&system=…&fuel=…
     from service pages. Values are matched loosely (each choice lists other spellings in data-alias). Personal details
     are never read from or written to the address.
   Depends on the class names in src/pages/book.mjs. */
(() => {
  'use strict';
  const d = document, f = d.querySelector('.bk-panel'); if (!f) return;
  const steps = [...f.querySelectorAll('.bk-step')], marks = [...f.querySelectorAll('.bk-steps li')];
  const next = f.querySelector('.bk-next'), back = f.querySelector('.bk-back'), err = f.querySelector('.bk-err'), done = f.querySelector('.bk-done');
  const urgent = f.querySelector('.bk-urgent'), URGENT = f.dataset.urgent;
  const sum = k => d.querySelector(`[data-sum="${k}"]`);
  const F = n => f.elements.namedItem(n); /* not f.name: form properties can shadow fields */
  const p2 = n => String(n).padStart(2, '0');
  let at = 0, pick = { date: null, win: null }, autoSystem = false;
  /* tell the chat button the layout changed, so it steps out from over a control that has just appeared */
  const relay = () => { try { window.dispatchEvent(new Event('resize')); } catch (e) {} };

  /* ---------- steps 1 and 2: choices ---------- */
  const radios = n => [...f.querySelectorAll(`input[name="${n}"]`)];
  const checked = n => radios(n).find(i => i.checked);
  const val = n => (checked(n) || {}).value || '';
  const title = i => i.closest('label').querySelector('b').textContent;
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const find = (n, v) => { const k = norm(v); return k ? radios(n).find(i => norm(i.value) === k || (i.dataset.alias || '').split('|').includes(k)) : null; };
  const set = (n, v) => { const el = find(n, v); if (el) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); } return !!el; };
  const systemText = () => [val('system'), val('fuel')].filter(Boolean).join(' · ');

  f.addEventListener('change', e => {
    const t = e.target; err.hidden = true;
    if (t.name === 'need') {
      urgent.hidden = t.value !== URGENT; sum('need').textContent = title(t);
      /* the water heater tile answers the next step too; undo that guess if the visitor changes their mind */
      if (t.value === 'Water heater' && !val('system')) { set('system', 'Water heater'); autoSystem = true; }
      else if (autoSystem && t.value !== 'Water heater') { const s = checked('system'); if (s) s.checked = false; autoSystem = false; sum('system').textContent = systemText() || 'Not chosen yet'; }
      relay();
    }
    if (t.name === 'system' && e.isTrusted) autoSystem = false;
    if (t.name === 'system' || t.name === 'fuel') sum('system').textContent = systemText() || 'Not chosen yet';
  });
  f.addEventListener('input', () => { err.hidden = true; });

  /* ---------- step 3: days and arrival windows (sample availability) ---------- */
  const WINS = JSON.parse(f.dataset.windows || '[]'), CLOSED = JSON.parse(f.dataset.closed || '[0,6]'), BRAND = f.dataset.brand || 'Visit';
  const days = [], start = new Date(); start.setHours(0, 0, 0, 0);
  for (let i = 1; days.length < 14; i++) { const dt = new Date(start); dt.setDate(start.getDate() + i); days.push(dt); }
  /* a steady pseudo-random number per day and window (the last three lines mix it, so one day's windows differ from each other) */
  const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967295; };
  const key = dt => `${dt.getFullYear()}-${p2(dt.getMonth() + 1)}-${p2(dt.getDate())}`;
  const holiday = dt => { const m = dt.getMonth() + 1, n = dt.getDate(); return (m === 1 && n === 1) || (m === 7 && n === 4) || (m === 12 && n === 25) || (m === 11 && dt.getDay() === 4 && n >= 22 && n <= 28); };
  const shut = dt => CLOSED.includes(dt.getDay());
  const open = dt => shut(dt) || holiday(dt) ? [] : WINS.filter((w, i) => hash(key(dt) + i) > (i === 0 ? .55 : .3));
  const fmtDay = dt => dt.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const dateBox = f.querySelector('.bk-dates'), timeBox = f.querySelector('.bk-times'), dayLine = f.querySelector('.bk-day');
  days.forEach((dt, i) => {
    const n = open(dt).length, b = d.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.disabled = !n; b.dataset.i = i;
    const state = n ? n + ' open' : shut(dt) ? 'Closed' : holiday(dt) ? 'Holiday' : 'Full';
    [['dw', dt.toLocaleDateString('en-US', { weekday: 'short' })], ['dn', dt.getDate()], ['dm', dt.toLocaleDateString('en-US', { month: 'short' })], ['do', state]].forEach(([c, t]) => { const s = d.createElement('span'); s.className = c; s.textContent = t; b.appendChild(s); });
    b.setAttribute('aria-label', `${fmtDay(dt)}, ${n ? n + ' sample arrival windows open' : shut(dt) ? 'office closed' : holiday(dt) ? 'holiday, no openings shown' : 'no openings'}`);
    b.addEventListener('click', () => selDay(i)); dateBox.appendChild(b);
  });
  const time = () => { sum('time').textContent = pick.date ? `${fmtDay(pick.date)}${pick.win ? ', ' + pick.win[0] : ''}` : 'Not chosen yet'; };
  const renderTimes = () => {
    timeBox.replaceChildren();
    if (!pick.date) { const p = d.createElement('p'); p.className = 'bk-pick'; p.textContent = 'Pick a day to see its arrival windows.'; timeBox.appendChild(p); dayLine.textContent = 'Arrival window'; return; }
    dayLine.textContent = 'Arrival window on ' + fmtDay(pick.date);
    const o = open(pick.date).map(w => w[1]);
    WINS.forEach(([t, h]) => {
      const b = d.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.textContent = t; b.disabled = !o.includes(h);
      if (b.disabled) { b.title = 'Taken in this sample'; b.setAttribute('aria-label', t + ', taken in this sample'); }
      b.addEventListener('click', () => { pick.win = [t, h]; [...timeBox.children].forEach(x => x.setAttribute('aria-checked', x === b)); err.hidden = true; time(); });
      timeBox.appendChild(b);
    });
  };
  /* quiet = the page's own first guess (earliest open day): it shows that day's windows but claims nothing in the summary */
  const selDay = (i, quiet) => { pick.date = days[i]; pick.win = null; [...dateBox.children].forEach(b => b.setAttribute('aria-checked', b.dataset.i == i)); renderTimes(); err.hidden = true; if (!quiet) time(); };
  const first = days.findIndex(dt => open(dt).length);
  if (first >= 0) selDay(first, true); else renderTimes();

  /* ---------- step 4: details ---------- */
  const ph = F('phone');
  const fmtPhone = v => { const n = String(v || '').replace(/\D/g, '').replace(/^1/, '').slice(0, 10); return n.length > 6 ? `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}` : n.length > 3 ? `(${n.slice(0, 3)}) ${n.slice(3)}` : n; };
  ph.addEventListener('input', () => { ph.value = fmtPhone(ph.value); });
  const where = () => { const st = F('street').value.trim(), tw = F('town').value.trim(); sum('where').textContent = st || tw ? [st, tw].filter(Boolean).join(', ') : 'Not entered yet'; };
  F('street').addEventListener('input', where); F('town').addEventListener('input', where);
  f.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'radio') { e.preventDefault(); next.click(); } });

  /* ---------- what the visitor already told us ---------- */
  /* 1. the short form on another page (sessionStorage only, never the address) */
  let lead = null; try { lead = JSON.parse(sessionStorage.getItem('re.lead') || 'null'); } catch (e) {}
  if (lead && typeof lead === 'object') {
    if (lead.name) F('name').value = String(lead.name).slice(0, 80);
    if (lead.phone) ph.value = fmtPhone(lead.phone);
    if (lead.service) { set('system', lead.service); set('need', lead.service); set('fuel', lead.service); }
  }
  /* 2. a Book link on a service page: /book/?need=Repair&system=Boiler. A link wins over the short form. */
  const qs = new URLSearchParams(location.search), qNeed = qs.get('need'), qSystem = qs.get('system'), qFuel = qs.get('fuel');
  if (qNeed) set('need', qNeed);
  if (qSystem) { set('system', qSystem); if (!qNeed) set('need', qSystem); if (!qFuel) set('fuel', qSystem); }
  if (qFuel) set('fuel', qFuel);
  autoSystem = false;

  /* ---------- moving between steps ---------- */
  const check = () => {
    if (at === 0 && !val('need')) return 'Choose what you need to continue.';
    if (at === 2 && !(pick.date && pick.win)) return pick.date ? 'Choose an arrival window.' : 'Choose a day and an arrival window.';
    if (at === 3) {
      for (const [n, m] of [['name', 'Enter your name.'], ['phone', 'Enter a mobile number so the office can call you.'], ['street', 'Enter the street address.'], ['town', 'Enter your town.']]) if (!F(n).value.trim()) { F(n).focus(); return m; }
      if (ph.value.replace(/\D/g, '').length < 10) { ph.focus(); return 'Enter a 10-digit mobile number.'; }
    }
    return '';
  };
  const review = () => {
    const dl = f.querySelector('.bk-review');
    const rows = [['Service', sum('need').textContent, 0], ['System', systemText() || 'Not sure', 1], ['Arrival', sum('time').textContent, 2], ['Name', F('name').value.trim(), 3], ['Mobile', ph.value, 3], ['Address', `${F('street').value.trim()}, ${F('town').value.trim()}`, 3]];
    if (F('notes').value.trim()) rows.push(['Notes', F('notes').value.trim(), 3]);
    dl.replaceChildren();
    rows.forEach(([k, v, s]) => {
      const row = d.createElement('div'), dt = d.createElement('dt'), dd = d.createElement('dd'), b = d.createElement('button');
      dt.textContent = k; dd.textContent = v; b.type = 'button'; b.className = 'bk-edit'; b.textContent = 'Edit'; b.setAttribute('aria-label', 'Edit ' + k.toLowerCase());
      b.addEventListener('click', () => go(s)); row.append(dt, dd, b); dl.appendChild(row);
    });
  };
  const toPanel = () => { const top = f.getBoundingClientRect().top; if (top < 70 || top > innerHeight * .5) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const go = (n, quiet) => {
    at = n; steps.forEach((s, i) => { s.hidden = i !== n; });
    marks.forEach((m, i) => { m.classList.toggle('on', i === n); m.classList.toggle('ok', i < n); if (i === n) m.setAttribute('aria-current', 'step'); else m.removeAttribute('aria-current'); });
    back.hidden = n === 0; next.textContent = n === 4 ? 'Book this visit' : 'Continue'; err.hidden = true;
    if (n === 4) review();
    relay(); if (quiet) return;
    const lg = steps[n].querySelector('legend'); lg.tabIndex = -1; lg.focus({ preventScroll: true });
    toPanel();
  };
  next.addEventListener('click', () => {
    const m = check(); if (m) { err.textContent = m; err.hidden = false; return; }
    if (at === 1 && !systemText()) sum('system').textContent = 'Not sure';
    if (at < 4) return go(at + 1);
    /* "book": demo only, nothing leaves the page */
    steps.forEach(s => { s.hidden = true; }); f.querySelector('.bk-nav').hidden = true; f.querySelector('.bk-steps').hidden = true; err.hidden = true; done.hidden = false;
    done.querySelector('.bk-when').textContent = `${sum('need').textContent} · ${sum('time').textContent}`;
    try { sessionStorage.removeItem('re.lead'); } catch (e) {}
    relay(); done.focus({ preventScroll: true }); toPanel();
  });
  back.addEventListener('click', () => go(Math.max(0, at - 1)));
  f.addEventListener('submit', e => e.preventDefault());
  done.querySelector('.bk-again').addEventListener('click', () => { location.href = location.pathname; });
  done.querySelector('.bk-ics').addEventListener('click', () => {
    const dt = pick.date, h = pick.win[1], ymd = `${dt.getFullYear()}${p2(dt.getMonth() + 1)}${p2(dt.getDate())}`, text = s => String(s).replace(/[\\,;]/g, m => '\\' + m).replace(/\s+/g, ' ');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + BRAND + '//booking demo//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@booking-demo`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART:${ymd}T${p2(h)}0000`, `DTEND:${ymd}T${p2(h + 2)}0000`, 'SUMMARY:' + text(`${BRAND} visit (${sum('need').textContent}) - demo`), 'LOCATION:' + text(F('street').value.trim() + ', ' + F('town').value.trim()),
      'DESCRIPTION:' + text('Demo booking: nothing was sent to the company. To arrange a real visit, call ' + f.dataset.phone + '.'), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = d.createElement('a'), url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.href = url; a.download = 'visit.ics'; d.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  });
  go(0, true);
})();
