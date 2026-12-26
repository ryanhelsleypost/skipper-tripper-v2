// What buttons (data-a) and forms (data-f) do, then start-up.
const go = tab => { behind = null; close_(); S.tab = tab; look = null; filter = ''; save(); history.replaceState(null, '', '#' + tab); draw(); scrollTo(0, 0); toToday(); };
// Run of show opens at today while the trip is on.
function toToday() { const t = trip(), i = t && S.tab === 'show' ? liveDay(t) : -1; if (i > 0) $('#day' + i).scrollIntoView({ block: isWide() ? 'nearest' : 'start' }); }
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
let armed = '';
// First tap warns, second tap does it.
const twice = (b, el, warning, fn) => { const k = b.a + b.v; if (armed === k) { armed = ''; fn(); } else { armed = k; el.textContent = warning; el.classList.add('warn'); } };

// Sheets opened from a day or a list go back to it when they're done.
let behind = null;
const from = () => { if (sheet && ['ride', 'addTo', 'food'].includes(sheet[0])) return; behind = sheet && ['day', 'part', 'ahead'].includes(sheet[0]) ? [...sheet] : null; };
const finish = () => { const b = behind; behind = null; if (b) open_(...b); else close_(); };

const ACT = {
  lastDay: () => { const x = $('.cal .days').lastElementChild; x.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); x.firstElementChild.focus({ preventScroll: true }); },
  home: () => go(trip() ? tabsFor(trip())[0] : 'plan'),
  ride: b => { from(); open_('ride', b.v); },
  more: b => { moveAsk = null; moved = ''; from(); open_(...b.v.split('|')); },
  eats: () => { eatsBack = sheet && sheet[0] === 'food' ? [...sheet] : null; if (!eatsBack) from(); open_('eats'); }, eatsDone: () => { const b = eatsBack; eatsBack = null; b ? open_(...b) : finish(); },
  saveEat: b => { change('Place saved', () => saveEat(b.v)); again(); }, dropEat: b => { change('Place removed', () => { S.eats = S.eats.filter(p => p.id !== folkId(b.v)); }); again(); },
  layout: () => { behind = null; close_(); oneColumn = !oneColumn; try { localStorage.setItem(KEY + '-layout', oneColumn ? 'one' : ''); } catch (e) {} draw(); },
  tab: b => go(b.v), close: close_, trips: () => open_('trips'), sheet: b => { if (b.v === 'paste') pasted = null; from(); open_(b.v); },
  part: b => TRAVEL.includes(b.v) ? go('travel') : open_('part', b.v), day: (b, el) => { const inside = el && $('#d').contains(el); behind = null; open_('day', b.v); if (inside && isWide()) $('#d .strip [aria-current]').focus({ preventScroll: true }); }, edit: b => { from(); const t = trip(), k = TRAVEL.find(k => (t.parts[k] || []).some(x => x.id === b.v)); open_((t.parts.hotel || []).some(x => x.id === b.v) ? 'hotel' : k === 'flight' ? 'flight' : k ? 'ground' : 'edit', b.v); }, ground: b => { from(); open_('ground', b.v); }, flight: b => { from(); open_('flight', b.v); }, endDay: b => open_('endDay', b.v), exp: b => open_('exp', b.v), cabin: b => open_('cabin', b.v), group: b => open_('group', b.v),
  cost: b => { const c = trip().costs.find(c => c.id === b.v); open_(c && isLane(c) && laneBudget(trip()) != null ? 'lanes' : c && isExc(c) && excBudget(trip()) != null ? 'excs' : c && c.calc === 'meals' ? (mealBudget(trip()) != null ? 'dining' : 'meals') : c && c.calc === 'palo' ? 'palo' : c && c.calc ? 'cruiseCosts' : 'cost', b.v); },
  look: b => { look = +b.v; if (S.tab !== 'today') S.tab = 'today'; draw(); }, filter: b => { filter = b.v; draw(); }, moneyView: b => { moneyView = b.v; draw(); },
  jump: () => $('#day' + liveDay(trip())).scrollIntoView({ behavior: calm() }),
  pickTrip: b => { S.cur = b.v; $('#toast').hidden = true; fishGroup = ''; go(liveDay(trip()) >= 0 ? 'today' : 'plan'); },
  undo: () => { if (prev) { S = JSON.parse(prev); prev = null; save(); draw(); if (sheet) try { again(); } catch (e) { close_(); } } $('#toast').hidden = true; },
  update: () => location.reload(),
  repack: () => change('Packing list cleared for the trip home', t => { t.parts.pack.forEach(x => { x.ok = false; }); t.repack = true; }),
  restoreNow: () => {
    const ts = restoring; restoring = null; if (!ts) return close_();
    ts.forEach(t => { const o = S.trips.find(x => x.id === t.id); if (o) t.guest = o.guest; });
    change(plural(ts.length, 'trip') + ' restored', () => { S.folk = [...S.folk, ...restoringPeople.filter(p => !folkFor(p.name))]; S.eats = cleanEats([...S.eats, ...restoringEats]); if (restoringMy && !S.my.club && !S.my.dvc) S.my = restoringMy; S.trips = [...S.trips.filter(t => !ts.some(x => x.id === t.id)), ...ts]; if (!S.trips.some(t => t.id === S.cur)) S.cur = ts[0].id; }); close_();
  },
  sample: () => { change('Sample trip added', () => { const t = sampleTrip(); S.trips.push(t); S.cur = t.id; }); go('show'); },

  hoursOk: b => { change('Hours marked as checked today', t => { const d = t.days.find(d => d.id === b.v); [d, ...d.hops].forEach(p => { if (p.hours) p.checked = today_(); }); }); again(); },
  ahead: b => { aheadOpen = null; open_('ahead', b.v); const r = b.v && $('#ah_' + b.v); if (r) { r.scrollIntoView({ block: 'center' }); r.classList.add('here'); } },
  mark: b => { const on = markOf(trip(), b.v) === 'done'; change(on ? 'Back on the list' : 'Marked done', t => setMark(t, b.v, on ? '' : 'done')); again(); },
  markSkip: b => { const on = markOf(trip(), b.v) === 'skip'; change(on ? 'Back on the list' : 'Skipped', t => setMark(t, b.v, on ? '' : 'skip')); again(); },
  addTo: b => { from(); open_('addTo', b.v); },
  addPark: b => {
    change('', t => { const d = t.days.find(d => d.id === b.v), rest = parkList(t).filter(p => !parksOf(d).includes(p))[0] || '';
      retitle(t, () => { if (!d.type && !d.park && !typeOf(t, d)) { d.type = 'park'; d.park = rest; } else if (['park', 'water'].includes(typeOf(t, d)) && !d.park) d.park = typeOf(t, d) === 'park' ? rest : ''; else d.hops = [...d.hops, { park: rest, t: '14:00', hours: '', checked: '' }]; }); applyRates(t); }); finish(); },
  delHop: b => { const id = sheet[1]; change('', t => { const d = t.days.find(d => d.id === id); retitle(t, () => { d.hops = d.hops.filter((_, n) => n !== +b.v); }); if (typeOf(t, d) !== 'park' && !parksOf(d).length) { d.pass = ''; d.passEach = null; } }); again(); },
  step: (b, el) => {
    const i = document.getElementById(b.v), by = +el.dataset.by, min = +i.dataset.min, max = +i.dataset.max, was = num(i.value);
    // Steps land on round numbers: from $22, plus goes to $25.
    const size = Math.abs(by), at = was ?? 0, next = by > 0 ? Math.floor(at / size + 1e-9) * size + size : Math.ceil(at / size - 1e-9) * size - size, v = Math.max(min, Math.min(max, next));
    i.value = i.dataset.blank && v <= 0 ? '' : v; i.dispatchEvent(new Event('input', { bubbles: true }));
  },
  addPerson: () => { $('#pa_').value = +$('#pa_').value + 1; const had = new Set(personRows()); rowsFromCounts(); personRows().find(r => !had.has(r)).querySelector('input').focus(); },
  dropPerson: (b, el) => { const r = el.closest('.prow'); if (oneAdult(r)) { r.remove(); countPeople(); } },
  setAge: (b, el) => { const r = el.closest('.prow'); if (r.dataset.kid === b.v || !oneAdult(r)) return; r.dataset.kid = b.v; r.querySelectorAll('.ak button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === b.v)); countPeople(); },
  startSync: () => { startSharing(); again(); }, stopSync: (b, el) => twice(b, el, 'Tap again to stop. Your trips stay on this phone', () => { stopSharing(); again(); }),
  startGuests: () => { change('', t => { t.guest = newCode(); }); publishSoon(); watchTicks(); again(); },
  endGuests: (b, el) => twice(b, el, 'Tap again to end access for every guest', async () => { await endGuests(trip()); again(); }),
  sendCode: async b => {
    const code = showCode(b.v, b.v === 'E' ? SY.code : trip().guest), text = `Join me in Skipper Tripper.\n1. Open ${appUrl()} and add it to your Home Screen.\n2. Open it from there, tap "Join with a code" and enter:\n${code}`;
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('Copied. Paste it into a message.'); } catch (e) { toast('Press and hold the code to copy it.'); }
  },
  leave: () => { const t = trip(); S.trips = S.trips.filter(x => x !== t); S.cur = (S.trips[0] || {}).id || ''; S.tab = 'plan'; save(); connect(); draw(); close_(); },
  whoAmI: () => open_('whoAmI'), iAm: b => { trip().me = b.v; save(); draw(); close_(); },

  done: b => { change('', t => { const x = find(t, b.v); x.done = !x.done; }); again(); },
  lineOk: b => { if (asGuest()) return guestTick(b.v, !find(trip(), b.v).ok); change('', t => { const x = find(t, b.v); x.ok = !x.ok; }); again(); },
  delItem: b => { change('Removed', t => { t.days.forEach(d => { d.items = d.items.filter(x => x.id !== b.v); }); Object.keys(t.parts).forEach(k => { t.parts[k] = t.parts[k].filter(x => x.id !== b.v); }); t.exps.forEach(e => { if (e.item === b.v) { e.item = ''; e.note = e.note || 'Meal'; } }); }); finish(); },
  noPalo: () => {
    const c = trip().costs.find(c => c.calc === 'palo'); if (c && costSpent(trip(), c)) { toast('You have Palo expenses logged. Move or remove them first.'); return; }
    change('No Palo. You can add it back in Add costs.', t => { t.costs = t.costs.filter(x => x.calc !== 'palo'); t.palo = 0; t.paloN = null; }); close_();
  },
  delCost: b => { const t = trip(), n = t.exps.filter(e => e.cost === b.v).length; if (n) { toast(`${plural(n, 'expense')} count${n === 1 ? 's' : ''} against this. Move or remove ${n === 1 ? 'it' : 'them'} first.`); return; } change('Cost removed', t => { t.costs = t.costs.filter(c => c.id !== b.v); t.pays = t.pays.filter(p => p.cost !== b.v); t.sched.forEach(p => { if (p.cost === b.v) p.cost = ''; }); }); close_(); },
  person: b => open_('person', b.v),
  folkOne: b => open_('folkOne', b.v),
  forget: (b, el) => twice(b, el, 'Tap again to forget it on every trip', () => { const back = sheet[0] === 'folkOne' ? 'folk' : 'info'; change('Forgotten on every trip', t => { savePerson(b.v, false, {}); if (t && !mine(t)) t.info = t.info.filter(x => !infoPeople(t).some(p => p.id === x.id && nameKey(p.name) === nameKey(b.v))); }); open_(back); }),
  addUsual: (b, el) => {   // into the first empty row of the same kind, else a new one
    const kid = el.dataset.kid || ''; let r = personRows().find(r => !r.querySelector('input').value.trim() && r.dataset.kid === kid);
    if (!r) { const l = personRows().filter(r => r.dataset.kid === kid), row = personRow({ id: newId(), name: '', kid: !!kid }); if (l.length) l.at(-1).insertAdjacentHTML('afterend', row); else $('#ppl').insertAdjacentHTML('beforeend', row); r = personRows().filter(r => r.dataset.kid === kid).at(-1); }
    r.querySelector('input').value = b.v; unsaved = true; countPeople();
  },
  sched: b => open_('sched', b.v),
  schedPaid: b => { const on = trip().sched.find(p => p.id === b.v).paid; change(on ? 'Not paid' : 'Marked paid', t => { t.sched.find(p => p.id === b.v).paid = !on; }); },
  schedCov: b => { const on = trip().sched.find(p => p.id === b.v).cov; change(on ? 'Not budgeted' : 'Covered in budget', t => { t.sched.find(p => p.id === b.v).cov = !on; }); },
  skipDate: b => { const l = skipped(); $('#sskip').value = (l.includes(b.v) ? l.filter(d => d !== b.v) : [...l, b.v]).join(','); unsaved = true; splitTotal(); },
  joinRun: b => { let n = 0; change('Joined into one run', t => { const p = t.sched.find(p => p.id === b.v), l = sameRun(t, p), set = p.set, name = runName(p); n = l.length; l.forEach((q, i) => { q.set = set; q.name = `${name} ${i + 1} of ${n}`; }); }); close_(); },
  delSched: b => { change('Payment removed', t => { t.sched = t.sched.filter(p => p.id !== b.v); }); close_(); },
  delSet: (b, el) => twice(b, el, 'Tap again to remove them all', () => { change('Payments removed', t => { const p = t.sched.find(p => p.id === b.v), l = setOf(t, p).filter(q => !q.paid); t.sched = t.sched.filter(q => !l.includes(q)); }); close_(); }),
  delPay: b => { change('Payment removed', t => { t.pays = t.pays.filter(p => p.id !== b.v); }); again(); },
  hotel: b => { from(); open_('hotel', b.v); }, outputs: () => open_('outputs'), printTrip: () => { close_(); printTrip(trip()); },
  calendar: () => saveFile(new Blob([calendarFile(trip())], { type: 'text/calendar' }), trip().name.replace(/[^\w -]+/g, '').trim().replace(/\s+/g, '-') + '.ics'),
  delExp: b => { change('Expense removed', t => { t.exps = t.exps.filter(e => e.id !== b.v); }); close_(); },
  delTrip: (b, el) => twice(b, el, 'Tap again to delete the whole trip', () => { change('Trip deleted', t => { S.trips = S.trips.filter(x => x !== t); S.cur = (S.trips[0] || {}).id || ''; S.tab = 'plan'; }); close_(); }),
  moveLeft: b => { change('Moved to tomorrow', t => { const i = t.days.findIndex(d => d.id === b.v), d = t.days[i], l = d.items.filter(x => !x.done && !x.kind); d.items = d.items.filter(x => !l.includes(x)); t.days[i + 1].items.push(...l); }); close_(); },
  lastMeals: () => { const l = lastMeals(trip()); Object.entries(l.amounts).forEach(([k, v]) => { $('#m' + k).value = v; }); mealTotal(); },

  fishView: b => { fishView = b.v; draw(); }, fishGroup: b => { fishGroup = b.v; draw(); }, printFish: () => printFish(trip()),
  cabinDone: b => asGuest() ? guestTick(b.v, !trip().fish.cabins.find(c => c.id === b.v).done) : change('', t => { const c = t.fish.cabins.find(c => c.id === b.v); c.done = !c.done; }),
  giftDone: b => change('', t => { const x = t.fish.groups.flatMap(g => g.gifts).find(x => x.id === b.v); x.done = !x.done; }),
  giftDel: b => change('Gift removed', t => t.fish.groups.forEach(g => { g.gifts = g.gifts.filter(x => x.id !== b.v); })),
  addGuest: () => { $('#guests').insertAdjacentHTML('beforeend', guestFields(mkGuest(), $('#guests').children.length)); $('#guests').lastElementChild.querySelector('[name=pname]').focus(); },
  delCabin: b => { change('Cabin removed', t => { t.fish.cabins = t.fish.cabins.filter(c => c.id !== b.v); }); close_(); },
  delGroup: (b, el) => twice(b, el, 'Tap again to remove the group and everything in it', () => { change('Group removed', t => { t.fish.groups = t.fish.groups.filter(g => g.id !== b.v); t.fish.cabins = t.fish.cabins.filter(c => c.group !== b.v); }); close_(); }),
  readSheet: () => { const raw = $('#pst').value; pasted = { raw, result: raw.trim() ? readSheet(raw) : null }; again(); },
  addSheet: () => { let r; const rows = pasted.result.rows; change('', t => { r = addSheet(t, rows); }); toast([r.added && plural(r.added, 'cabin') + ' added', r.updated && r.updated + ' updated'].filter(Boolean).join(', '), true); pasted = null; close_(); },

  export: async () => {
    const name = `skipper-backup-${today_()}.json`, blob = new Blob([JSON.stringify({ app: 'skipper-tripper-v2', saved: new Date().toISOString(), trips: S.trips.filter(mine).map(({ guest, ...t }) => t), people: S.folk, places: S.eats, memberships: S.my }, null, 1)], { type: 'application/json' });
    await saveFile(blob, name);
  },
};

const checkDates = (s, e) => { const n = s && e ? dayDiff(e, s) + 1 : 0; const bad = n < 1 ? 'The last day needs to be on or after the first.' : n > 60 ? 'Trips can be up to 60 days.' : ''; if (bad) { $('#fw').textContent = bad; $('#fw').hidden = false; return 0; } return n; };
// Reads the cruise dates off a form as day numbers within the trip, or null after showing what's wrong.
function cruiseDays(o, start, days) {
  const i = o.board ? dayDiff(o.board, start) : -1, j = o.leave ? dayDiff(o.leave, start) : -1;
  const bad = !o.board || !o.leave ? 'Add both cruise dates.' : j <= i ? 'The day you leave the ship needs to be after the day you board.' : i < 0 || j >= days ? 'The cruise dates need to fall inside the trip dates.' : '';
  if (bad) { $('#fw').textContent = bad; $('#fw').hidden = false; return null; }
  return [i, j];
}
// Fills in dates you haven't picked, so nobody scrolls back through the calendar. A date you picked never moves.
// iPhones report every date the wheel passes over, so each value is worked out from the starting point (base), not from the last one.
function followDates(el) {
  if (!el.value) return;
  const f = el.form, q = n => f.elements[n], all = ['start', 'end', 'board', 'leave'], saved = !!q('start').defaultValue;
  const base = f.base = f.base || Object.fromEntries(all.map(n => [n, q(n).defaultValue])), hand = f.hand = f.hand || {};
  hand[el.name] = true; if (el.name !== 'start') { base[el.name] = el.value; if (el.name === 'end') base.start = q('start').value; }
  const start = q('start').value; if (!start) return;
  if (!hand.end) q('end').value = !saved ? start : base.end >= start ? base.end : addDays(base.end, dayDiff(start, base.start));
  const end = q('end').value, moved = saved && base.board && base.leave < start ? dayDiff(start, base.start) : 0;   // the whole trip went past the cruise
  if (!hand.board) q('board').value = !base.board ? start : addDays(base.board, moved);
  if (!hand.leave) { const l = !base.leave ? end : addDays(base.leave, moved); q('leave').value = end && l > end ? end : l; }
  q('end').min = start;
}
// Parks plus a cruise that fills every day is nearly always a missed date, so ask once.
function noParkDays(form, ks, cr, n) {
  if (!ks.some(k => PARKS[k]) || cr[0] !== 0 || cr[1] !== n - 1 || form.dataset.allShip) return false;
  form.dataset.allShip = 1; $('#fw').textContent = 'The cruise fills the whole trip, so there are no park days. Change the cruise dates, or tap the button again to keep it.'; $('#fw').hidden = false; return true;
}
// Who's going: rows and counts kept in step.
const personRows = () => [...document.querySelectorAll('#ppl .prow')];
function countPeople() {
  let ad = 0, ki = 0; personRows().forEach(r => { r.querySelector('input').placeholder = r.dataset.kid ? 'Kid ' + ++ki : 'Adult ' + ++ad; r.querySelector('input').setAttribute('aria-label', 'Name, ' + r.querySelector('input').placeholder); });
  $('#pa_').value = ad; $('#pk_').value = ki; showUsual();
}
const oneAdult = r => { if (r.dataset.kid || personRows().filter(x => !x.dataset.kid).length > 1) return true; toast('A trip needs at least one adult.'); return false; };
function rowsFromCounts() {
  [['', '#pa_'], ['1', '#pk_']].forEach(([kid, q]) => {
    let l = personRows().filter(r => r.dataset.kid === kid); const want = +$(q).value;
    while (l.length < want) { const row = personRow({ id: newId(), name: '', kid: !!kid }); if (l.length) l.at(-1).insertAdjacentHTML('afterend', row); else $('#ppl').insertAdjacentHTML(kid ? 'beforeend' : 'afterbegin', row); l = personRows().filter(r => r.dataset.kid === kid); }
    while (l.length > want) { const r = l.filter(r => !r.querySelector('input').value.trim()).at(-1) || l.at(-1); r.remove(); l = l.filter(x => x !== r); }   // unnamed ones go first
  }); countPeople();
}
const readPeople = () => personRows().map(r => ({ id: r.dataset.id, name: r.querySelector('input').value.trim(), kid: !!r.dataset.kid }));
function setPeople(t, l) {   // a new spelling follows through to packing and deliveries
  l.forEach(p => { const old = t.people.find(x => x.id === p.id); if (old && old.name && p.name && old.name !== p.name) [...(t.parts.pack || []), ...t.fish.groups].forEach(x => { if (x.who === old.name) x.who = p.name; }); });
  t.people = l; t.names = namesOf(l); t.adults = l.filter(p => !p.kid).length; t.kids = l.length - t.adults;
  t.info = t.info.filter(p => l.some(x => x.id === p.id));
  [...(t.parts.pack || []), ...t.fish.groups].forEach(x => { if (x.who && !t.names.includes(x.who)) x.who = ''; });
  applyRates(t);
}
const whereTo = form => { const ks = new FormData(form).getAll('where'); if (ks.length) return ks; $('#fw').textContent = 'Pick at least one place.'; $('#fw').hidden = false; return null; };
// Changes where a trip goes: only what was added or taken away is touched.
function moveTo(t, ks) {
  const was = places(t), kind = kindFrom(ks); if (was.join() === ks.join()) return;
  const cruise = ks.includes('dcl'); t.kind = kind;
  if (cruise !== was.includes('dcl')) setPart(t, 'cruise', cruise);
  if (!resorts(t).length) { if (t.parts.parks) setPart(t, 'parks', false); } else if (!was.some(k => PARKS[k])) setPart(t, 'parks', true);
  const ok = [...parkList(t), ...(resorts(t).includes('wdw') ? WATER : [])], known = [...Object.values(PARKS).flat(), ...ORLANDO, ...WATER];
  retitle(t, () => t.days.forEach(d => { if (known.includes(d.park) && !ok.includes(d.park)) { clearPark(d); if (d.type === 'park' || d.type === 'water') d.type = ''; } d.hops = d.hops.filter(h => !known.includes(h.park) || ok.includes(h.park)); }));
  if (t.kind === 'other' && t.parts.fish) setPart(t, 'fish', false);
}
// Turns the picked button ("i:<meal>", "c:<cost>", "food", "other") into what the expense counts against.
function target(t, what) {
  const named = n => { let c = t.costs.find(c => c.name === n); if (!c) t.costs.push(c = mkCost(n)); return c.id; };
  if (what.startsWith('i:')) return { item: what.slice(2), cost: named('Meals and snacks') };
  if (what.startsWith('c:')) return { item: '', cost: what.slice(2) };
  return { item: '', cost: named(what === 'food' ? 'Meals and snacks' : 'Other') };
}

// The day screen saves as you go; this writes whatever its form holds.
function saveDay(o, id) {
  change('', t => {
    const d = t.days.find(d => d.id === id), was = typeOf(t, d);
    retitle(t, () => {
      if (o.type !== was) { d.type = o.type; if (!(canAddPark(t, d) && !d.park)) clearPark(d); if (o.type !== 'cruise') d.ship = ''; }
      else if ('ship' in o && o.ship !== shipDay(t, d)) { d.ship = o.ship; if (!canAddPark(t, d)) d.hops = []; }
      else if ('park' in o && o.park.trim() !== d.park) { d.park = o.park.trim(); d.hours = d.checked = ''; }
      else if ('opens' in o && [o.opens, o.closes].join() !== hourPair(d.hours).join()) { d.hours = hourText(o.opens, o.closes); d.checked = d.hours ? today_() : ''; }
      d.hops.forEach((p, n) => {
        if (!('h_park' + n in o)) return; const park = o['h_park' + n].trim(), pair = [o['h_o' + n] || '', o['h_c' + n] || '']; p.t = o['h_t' + n] || '';
        if (park !== p.park) { p.park = park; p.hours = p.checked = ''; } else if (pair.join() !== hourPair(p.hours).join()) { p.hours = hourText(...pair); p.checked = p.hours ? today_() : ''; }
      });
    });
    if (typeOf(t, d) !== 'park' && !parksOf(d).some(p => LANES[p])) { d.pass = ''; d.passEach = null; }
    else if ('pass' in o) { if (o.pass !== d.pass) d.passEach = null; else if ('lane' in o) d.passEach = num(o.lane); d.pass = o.pass; }
    if ('night' in o && typeOf(t, d) === 'cruise') {   // only what this kind of day was showing
      d.night = o.night.trim(); if ('ashore' in o) d.ashore = o.ashore; if ('aboard' in o) d.aboard = o.aboard;
      if ('s_port' in o) { d.port = o.port.trim(); d.tender = !!o.tender; }
    }
    tidyCruise(t, d); if ('d_note' in o) d.memo = o.d_note.trim();
    d.title = o.title.trim() || autoTitle(t, d);
    for (let n = 0; 'x_id' + n in o; n++) {   // excursions
      const id = o['x_id' + n], name = o['x_n' + n].trim(), fee = num(o['x_f' + n]); let x = d.items.find(x => x.id === id);
      if (!name) { if (x) d.items = d.items.filter(y => y !== x); continue; }
      if (!x) d.items.push(x = mkItem('', name, { id, kind: 'exc' }));
      Object.assign(x, { x: name, t: o['x_t' + n] || '', fee });
      if (fee != null && !t.costs.some(isExc)) t.costs.push(mkCost('Excursions'));
    }
    if ('s_eeh' in o) { d.eeh = !!o.eeh; if ('eehT' in o) { d.eehT = o.eehT; d.eehE = o.eehE; } if (!d.eeh) d.eehT = d.eehE = ''; }
    if (!hasEvening(t, d)) { d.eeh = false; d.eehT = d.eehE = ''; }
    if ('ev_x' in o) {   // ticketed event
      const name = o.ev_x.trim(); let x = d.items.find(x => x.id === o.ev_id);
      if (!name) { if (x) d.items = d.items.filter(y => y !== x); }
      else {
        if (!x) d.items.push(x = mkItem('', name, { id: o.ev_id, kind: 'event' })); x.x = name;
        if ('ev_t' in o) x.t = o.ev_t; if ('ev_f' in o) x.fee = num(o.ev_f);
        if (x.fee != null && !t.costs.some(isEvent)) t.costs.push(mkCost('Event tickets'));
      }
    }
    if (typeOf(t, d) !== was) applyRates(t);
    if ('a_b' in o && showsMeals(t, d)) Object.entries(MEALS).forEach(([k, m]) => {
      const amt = num(o['a_' + k]), place = (o['p_' + k] || '').trim(); let x = d.items.find(x => x.meal === k);
      if (amt == null && !place) { if (x && !wasLogged(t, x.id)) { d.items = d.items.filter(y => y !== x); if (!d.skip.includes(k)) d.skip = [...d.skip, k]; return; } if (!x) return; }
      if (!x) { d.items.push(x = mkItem(m[1], m[0], { kind: 'meal', meal: k })); d.skip = d.skip.filter(y => y !== k); }
      if (amt !== x.budget) { x.budget = amt; x.auto = false; }
      if (k === 's') return;
      const moved = (place || m[0]) !== x.x, shown = serveOf(x); x.x = place || m[0]; x.t = o['t_' + k] || '';
      if (!place || moved) { x.res = false; x.conf = ''; } else { x.res = !!o['r_' + k]; if ('c_' + k in o) x.conf = o['c_' + k].trim(); }
      if (moved) x.serve = ''; else setServe(x, shown, o['v_' + k]);
    });
  });
}
// Running totals while you set rates: tips and drinks, and Palo.
function rateTotal() {
  const t = trip(), v = k => num(($('#' + k) || {}).value) || 0;
  if ($('#ptot')) { const a = v('pr') * v('pq'); $('#ptot').textContent = a ? $c(a) + ' in all' : ''; }
  if ($('#ktot')) { const n = t.nights; $('#ktot').textContent = n ? `For ${plural(n, 'night')}: tips ${$c(n * v('kt') * people(t))} for ${people(t)}, drinks ${$c(n * (v('kd') * t.adults + v('kk') * t.kids))} for ${[plural(t.adults, 'adult'), t.kids && plural(t.kids, 'kid')].filter(Boolean).join(' and ')}.` : 'Set the cruise dates to see totals.'; }
}
function mealTotal() { const f = $('#mtot').closest('form'), a = sum(Object.keys(MEALS), k => num(f.elements[k].value)); $('#mtot').textContent = a ? $c(a) + ' a day for the group' : 'Nothing set yet'; }
// Trips from before people had ids get them now, so info has something to belong to.
function savePeopleOnce(t) { t.people = t.names.map((name, i) => ({ id: 'p' + i, name, kid: i >= t.adults })); }
function saveCost(t, o, id) {
  let c = t.costs.find(c => c.id === id); if (!c) t.costs.push(c = mkCost(o.name.trim(), { calc: '' }));
  if ('plan' in o) c.plan = num(o.plan); if ('note' in o) c.memo = o.note.trim(); if ('due' in o) c.due = o.due;
  c.onTrip = !!o.onTrip; c.guess = !!o.guess; c.paid = !c.onTrip && !!o.paid && costPlan(t, c) != null;
}
const FORM = {
  join: async (o, b, form) => {
    const c = readCode(o.code), warn = m => { $('#jw').textContent = m; $('#jw').hidden = false; }, btn = form.querySelector('.go');
    if (!c) return warn("That doesn't look like a Skipper code. It starts with E or G and has 16 letters and numbers after it.");
    btn.textContent = 'Joining';
    try {
      if (c.kind === 'G') { const t = await joinAsGuest(c.code); joinWith = ''; draw(); if (t.names.length) open_('whoAmI'); else close_(); return; }
      if (c.code === SY.code) { btn.textContent = 'Join'; return warn('This phone already uses that code.'); }
      if (SY.code) { btn.textContent = 'Join'; return warn('This phone already syncs with another code. Stop that first under Share and sync.'); }
      const r = await fetch(DB + 'st2e-' + c.code + '.json?shallow=true'); if (!r.ok) throw new Error('refused'); if (!await r.json()) throw new Error('none');
      joinWith = ''; startSharing(c.code); close_(); toast('Joined. Your trips are on their way.');
    } catch (e) { btn.textContent = 'Join'; warn(e.message === 'none' ? "Nothing is shared under that code. Check it, or ask for a new one." : "Couldn't connect. Check your signal and try again."); }
  },
  newTrip: (o, b, form) => { const n = checkDates(o.start, o.end), ks = whereTo(form); if (!n || !ks) return; const cr = ks.includes('dcl') ? cruiseDays(o, o.start, n) : [-1, -1]; if (!cr || noParkDays(form, ks, cr, n)) return; const ready_ = readPeople().filter(p => folkFor(p.name)).length; change(ready_ ? `Trip created, with info for ${plural(ready_, 'person', 'people')}` : 'Trip created', () => { const t = mkTrip({ name: o.name.trim() || 'New trip', kind: kindFrom(ks), start: o.start }); setPeople(t, readPeople()); t.days = Array.from({ length: n }, (_, i) => mkDay('Day ' + (i + 1))); if (resorts(t).length) setPart(t, 'parks', true); if (ks.includes('dcl')) { setPart(t, 'cruise', true); setCruise(t, ...cr); } const prior = S.trips.filter(x => mine(x) && x.rates).at(-1); if (prior) t.rates = { ...prior.rates }; applyRates(t); S.trips.push(t); S.cur = t.id; pullInfo(t); useMemberships(t, ks); }); go('plan'); },
  editTrip: (o, b, form) => {
    const n = checkDates(o.start, o.end), ks = whereTo(form); if (!n || !ks) return; const who = readPeople(), undated = trip().parts.cruise && !cruiseSpan(trip()) && !o.board && !o.leave, cr = !$('#cruisedates').hidden && !undated ? cruiseDays(o, o.start, n) : [-1, -1]; const sp = cruiseSpan(trip()), known = sp && sp[0] === 0 && sp[1] === trip().days.length - 1; if (!cr || (!known && noParkDays(form, ks, cr, n))) return; const t = trip();
    // Plans keep their dates when days are added or dropped at either end. If both ends move together, or the new dates don't touch the old ones, the plans move too.
    const by = dayDiff(o.start, t.start), together = by === dayDiff(o.end, endOf(t)) || o.start > endOf(t) || o.end < t.start, front = together ? 0 : by;
    const cut = t.days.filter((d, i) => i < front || i >= front + n), full = cut.some(d => dayAll(t, d).length || dayExps(t, d).length);
    if (full && !form.dataset.sure) { form.dataset.sure = 1; $('#fw').textContent = `This drops ${plural(cut.length, 'day')} from the trip, including anything planned or logged there. Tap Save again to go ahead.`; $('#fw').hidden = false; return; }
    change('Trip saved', t => {
      const had = places(t); moveTo(t, ks); if (mine(t)) useMemberships(t, ks.filter(k => !had.includes(k))); t.name = o.name.trim() || t.name; t.start = o.start; setPeople(t, who); pullInfo(t);
      const gone = cut.map(d => d.id); t.days = t.days.filter(d => !gone.includes(d.id));
      for (let k = 0; k < -front; k++) { const d = mkDay('Day 1'); d.n = (t.days[0] && t.days[0].n || Date.now()) - 1; t.days.unshift(d); }   // n keeps days in order on other phones
      while (t.days.length < n) t.days.push(mkDay('Day 1'));
      t.days.forEach(d => { if (isAuto(d)) d.title = autoTitle(t, d); });
      t.exps = t.exps.filter(e => !gone.includes(e.day)); allLines(t).forEach(x => { if (gone.includes(x.day)) x.day = ''; });
      if (t.parts.cruise && !undated) setCruise(t, ...cr);
      applyRates(t); fillHours(t);
    }); look = null; draw(); close_();
  },
  line: (o, b) => { change('Added', t => { const xs = b.v === 'pack' ? o.x.split(',').map(s => s.trim()).filter(Boolean) : [o.x.trim()]; xs.forEach(x => t.parts[b.v].push(mkLine(x, { day: o.day || '', t: o.t || '', ok: !!o.ok, who: o.who || '' }))); }); again(); },
  item: (o, b) => { const x = o.x.trim() || o.q || ''; if (!x) { toast('Pick one, or type what it is.'); return; } change('Added', t => { t.days.find(d => d.id === b.v).items.push(mkItem(o.t, x)); }); finish(); },
  addExc: (o, b) => { change('Excursion added', t => { const x = mkItem(o.t, o.x.trim(), { kind: 'exc', fee: num(o.fee) }); t.days.find(d => d.id === b.v).items.push(x); if (x.fee != null && !t.costs.some(isExc)) t.costs.push(mkCost('Excursions')); }); finish(); },
  eat: o => { if (eatFor(o.name)) { toast('That one is already saved.'); return; } change('Place saved', () => saveEat(o.name)); again(); },
  // One place for each meal of the day, the same as the meal cards, so a second one never replaces the first quietly.
  food: (o, b) => {
    const name = (o.x || '').trim() || o.fav || '', k = o.meal, m = MEALS[k], had = trip().days.find(d => d.id === b.v).items.find(x => x.meal === k); if (!name) { toast('Pick a place first.'); return; }
    if (had && had.x !== m[0]) { toast(`${m[0]} is already ${had.x}. Pick another meal, or change it on the day.`); return; }
    change('Food added', t => {
      const d = t.days.find(d => d.id === b.v), fee = num(o.fee); let x = d.items.find(x => x.meal === k); if (!x) d.items.push(x = mkItem(showsMeals(t, d) ? m[1] : '', m[0], { kind: 'meal', meal: k }));
      d.skip = d.skip.filter(y => y !== k); x.x = name; x.serve = ''; x.res = !!o.res; if (o.t) x.t = o.t; if (fee != null) { x.budget = fee; x.auto = false; }
      if (x.budget != null && !t.costs.some(c => c.calc === 'meals')) t.costs.push(mkCost('Meals and snacks')); if (o.keep) saveEat(name);
    }); finish();
  },
  day: (o, b, form) => { saveDay(o, b.v); close_(); },
  flight: (o, b, form) => {
    const f = { airline: o.airline.trim(), num: o.num.trim(), from: o.from.trim().toUpperCase(), to: o.to.trim().toUpperCase(), arr: o.arr, seat: o.seat.trim(), conf: o.conf.trim(), next: !!o.next, on: new FormData(form).getAll('on'), notes: o.notes.trim(), link: o.link.trim(), early: num(o.early), drive: num(o.drive), ready: num(o.ready) };
    if (!f.airline && !f.num && !f.from && !f.to) { toast('Add an airline, a flight number or the airports.'); return; }
    change('Flight saved', t => {
      if (!t.parts.flight) setPart(t, 'flight', true);
      let x = b.v.startsWith('new') ? null : find(t, b.v); if (!x) t.parts.flight.push(x = mkLine(''));
      const was = t.days.find(d => d.id === x.day); Object.assign(x, { f, x: flightTitle(f), day: o.day, t: o.t, ok: !!o.ok, fee: num(o.fee), both: !!o.both && num(o.fee) != null }); if (was && was.id !== o.day) travelKinds(t, was, t.days.find(d => d.id === o.day), true);
    }); finish();
  },
  ground: (o, b) => {
    const s = k => (o[k] || '').trim(), rental = o.type === 'rental', lot = o.type === 'parking', two = rental || lot;
    const f = { type: o.type, company: s('company'), from: s('from'), to: two ? '' : s('to'), mins: two ? null : num(o.mins), endDay: two ? s('endDay') : '', endT: two ? s('endT') : '', endAt: rental ? s('endAt') : '', conf: s('conf'), notes: s('notes'), link: s('link') };
    const di = id => trip().days.findIndex(d => d.id === id); if (two && f.endDay && o.day && di(f.endDay) < di(o.day)) { toast(lot ? 'Pick-up needs to be on or after drop-off.' : 'The return day needs to be on or after pickup.'); return; }
    change('Saved', t => {
      const k = rental ? 'car' : 'ride', others = (t.parts.ride || []).some(y => !isLot(y) && y.id !== b.v), cost = n => { if (!t.costs.some(c => c.name === n)) t.costs.push(mkCost(n)); };
      if (lot) { t.parts.ride = t.parts.ride || []; cost('Parking'); if (!others) t.costs = t.costs.filter(c => c.name !== 'Rides' || c.plan != null || c.memo || t.exps.some(e => e.cost === c.id)); }   // parking alone needs no Rides line
      else if (!t.parts[k]) setPart(t, k, true); else if (k === 'ride' && !others) cost('Rides');
      let x = b.v === 'new' ? null : find(t, b.v); if (!x) x = mkLine(''); TRAVEL.forEach(p => { if (t.parts[p]) t.parts[p] = t.parts[p].filter(y => y !== x); }); t.parts[k].push(x);   // a change of kind can move it between lists
      const was = t.days.find(d => d.id === x.day); Object.assign(x, { f, x: rideTitle(f), day: o.day, t: o.t, ok: !!o.ok, fee: num(o.fee) }); if (was && was.id !== o.day) travelKinds(t, was, t.days.find(d => d.id === o.day), false);
    }); finish();
  },
  edit: (o, b) => {
    const own = find(trip(), b.v), dest = own && own.meal && trip().days.find(d => d.id === o.day), clash = dest && !dest.items.includes(own) && placedMeal(dest, own.meal, own); if (clash) { toast(`${MEALS[own.meal][0]} is already ${clash.x} that day. Use Move one thing on the day to trade them.`); return; }
    change('Saved', t => {
      const x = find(t, b.v), from = t.days.find(d => d.items.includes(x)), shown = x.meal ? serveOf(x) : ''; x.x = o.x.trim(); if (x.meal) setServe(x, shown, o.serve); x.done = !!o.done; if ('t' in o) x.t = o.t; if ('budget' in o) x.budget = num(o.budget); if ('ll' in o) x.ll = o.ll; if ('fee' in o) x.fee = num(o.fee);
      if (!from) { x.ok = !!o.ok; if ('who' in o) x.who = o.who; if ('day' in o) x.day = o.day; }
      else if (o.day && o.day !== from.id) { (x.meal ? carryMeal : carryItem)(t, x, from, t.days.find(d => d.id === o.day)); applyRates(t); }
    }); finish();
  },
  expense: (o, b) => {
    const amt = num(o.amt); if (!amt) { toast('Enter an amount above $0.'); return; }
    const t = trip(), x = o.what.startsWith('i:') && find(t, o.what.slice(2)); let msg = $c(amt) + ' logged';
    if (x && x.budget != null) { const g = Math.round((x.budget - spentOn(t, x.id) - amt) * 100) / 100; msg += g >= 0 ? `, (${$c(g)}) left` : `, ${$c(-g)} over`; }
    change(msg, t => { t.exps.push({ id: newId(), day: b.v, amt, note: o.note.trim() || (o.what === 'food' ? 'Other food' : ''), ...target(t, o.what) }); if (x && x.meal !== 's') find(t, x.id).done = true; });
  },
  exp: (o, b) => { const amt = num(o.amt); if (!amt) { toast('Enter an amount above $0.'); return; } change('Expense saved', t => Object.assign(t.exps.find(e => e.id === b.v), { amt, note: o.note.trim() }, target(t, o.what))); close_(); },
  cost: (o, b) => { change('Saved', t => saveCost(t, o, b.v)); close_(); },
  sched: saveSched,
  payment: (o, b) => {
    const amt = num(o.amt); if (!amt) { toast('Enter an amount above $0.'); return; }
    const top = $('#d form[data-f=cost]'), had = top && Object.fromEntries(new FormData(top));   // keep anything typed above
    change($c(amt) + ' payment added', t => { if (had) saveCost(t, had, b.v); t.pays.push({ id: newId(), cost: b.v, amt, on: o.on, note: o.pnote.trim() }); }); again();
  },
  info: (o, b) => {
    const p = { id: b.v, ...Object.fromEntries(Object.keys(INFO).map(k => [k, (o[k] || '').trim()])) }, any = Object.keys(INFO).some(k => p[k]);
    change('Personal info saved', t => { if (!t.people.length) savePeopleOnce(t); t.info = [...t.info.filter(x => x.id !== b.v), ...(any ? [p] : [])]; const who = infoPeople(t).find(q => q.id === b.v); if (mine(t) && who) savePerson(who.name, who.kid, p); }); open_('info');
  },
  memberships: o => {
    const my = cleanMy({ ...o, dvc: !!o.dvc, resort: o.dvc ? o.resort : '', pts: o.dvc ? num(o.pts) : null }), l = o.catch ? catchUp(my) : [];
    change(l.length ? `Saved, and ${plural(l.length, 'trip')} updated` : 'Memberships saved', () => { S.my = my; l.forEach(({ t, club, home }) => { if (club) t.club = club; if (home !== null) t.dvcHome = home; }); }); close_();
  },
  folk: (o, b) => { const u = usual().find(p => nameKey(p.name) === nameKey(b.v)); change('Saved for every trip', () => savePerson(b.v, u && u.kid, Object.fromEntries(Object.keys(INFO).map(k => [k, (o[k] || '').trim()])))); open_('folk'); },
  hotel: (o, b) => {
    const name = o.x.trim(), di = id => trip().days.findIndex(d => d.id === id); if (o.out && o.day && di(o.out) <= di(o.day)) { toast('Check-out needs to be after check-in.'); return; }
    change('Hotel saved', t => {
      if (!t.parts.hotel) setPart(t, 'hotel', true);
      let x = b.v === 'new' ? null : find(t, b.v); if (!x) t.parts.hotel.push(x = mkLine(''));
      Object.assign(x, { x: name || 'Hotel', day: o.day, t: o.t, ok: !!o.ok, fee: num(o.fee), stay: { out: o.out, outT: o.outT, room: o.room.trim(), conf: o.conf.trim(), notes: o.notes.trim(), link: o.link.trim() } });
      if (resorts(t).includes('wdw')) {   // the same DVC choice as in the planning checklist
        x.dvc = !!o.dvc; if (x.dvc) { t.dvc = true; t.dvcHome = !!o.dvcHome; t.pkg = false; } else if (t.dvc && !anyDvc(t) && wdwStay(t) === x) t.dvc = false;
        x.view = x.dvc && isPolyStudio(x.x, x.stay.room) ? o.view || '' : '';
      }
      if (x.fee != null && !t.costs.some(c => c.name === 'Hotel')) t.costs.push(mkCost('Hotel'));
    }); finish();
  },
  costNote: (o, b) => { change('Note saved', t => { t.costs.find(c => c.id === b.v).memo = o.note.trim(); }); close_(); },
  meals: o => { change('Meal amounts saved', t => { t.rates = { ...Object.fromEntries(Object.keys(MEALS).map(k => [k, num(o[k]) || null])), group: true }; if (!dailyRate(t)) t.rates = null; applyRates(t, !!o.reset); if (!t.rates) t.days.forEach(d => { d.items = d.items.filter(x => !(x.auto && x.x === MEALS[x.meal][0] && !wasLogged(t, x.id))); }); }); finish(); },
  ship: o => { change('Cruise details saved', t => { ['vessel', 'route', 'home', 'room'].forEach(k => { t[k] = o[k].trim(); }); t.pat = o.pat; }); finish(); },
  cruiseCosts: (o, b) => { const cr = cruiseDays(o, trip().start, trip().days.length); if (!cr) return; change('Cruise updated', t => { setCruise(t, ...cr); t.tip = num(o.tip) ?? t.tip; t.drink = num(o.drink) ?? t.drink; if ('drinkKid' in o) t.drinkKid = num(o.drinkKid) ?? 0; ['Crew tips', 'Drinks'].forEach(n => { if (!t.costs.some(c => c.name === n)) t.costs.push(mkCost(n)); }); const c = t.costs.find(c => c.id === b.v); if (c && !c.onTrip) c.paid = !!o.paid && costPlan(t, c) != null; }); close_(); },
  palo: o => {
    const rate = num(o.rate), n = parseInt(o.n) || 1; if (!rate) { toast('Enter a price for each person.'); return; }
    change('Palo saved', t => { t.palo = rate; t.paloN = n === t.adults ? null : n; if (!t.costs.some(c => c.calc === 'palo')) t.costs.push(mkCost('Palo')); }); close_();
  },
  gift: (o, b) => change('Gift added', t => t.fish.groups.find(g => g.id === b.v).gifts.push({ id: newId(), x: o.x.trim(), qty: Math.max(1, parseInt(o.qty) || 1), done: false })),
  group: (o, b) => { change('Saved', t => { const g = t.fish.groups.find(g => g.id === b.v); g.name = o.name.trim(); if ('who' in o) g.who = o.who; }); close_(); },
  cabin: (o, b, form) => {
    const f = new FormData(form), all = n => f.getAll(n);
    change('Cabin saved', t => {
      let c = t.fish.cabins.find(c => c.id === b.v); if (!c) t.fish.cabins.push(c = mkCabin(''));
      let g = t.fish.groups.find(g => g.id === o.group); if (!g) t.fish.groups.push(g = { id: newId(), name: (o.newGroup || '').trim() || 'My group', gifts: [] });
      Object.assign(c, { group: g.id, room: o.room.trim(), family: o.family.trim(), celebrating: o.celebrating.trim(), notes: o.notes.trim(), spot: o.spot });
      c.people = all('pid').map((id, i) => ({ id, name: all('pname')[i].trim(), age: all('page')[i].trim(), likes: all('plikes')[i].trim(), allergy: all('pallergy')[i].trim(), gift: all('pgift')[i].trim() })).filter(p => p.name);
      if (fishGroup) fishGroup = g.id;
    }); close_();
  },
};

// A backup that's been read but not put in place yet.
let restoring = null, restoringPeople = [], restoringEats = [], restoringMy = null;
// What restoring this trip would undo here: null if the trip is new to this phone or the file matches it.
function lostBy(t) {
  const o = S.trips.find(x => x.id === t.id); if (!o) return null;
  const now = flatten([cleanTrip(o)]), then = flatten([t]), skip = /\/(n|guest)$/, differ = Object.keys(now).filter(k => !skip.test(k) && now[k] !== then[k]);
  const extra = Object.keys(then).filter(k => !skip.test(k) && !(k in now)); if (!differ.length && !extra.length) return null;
  const exps = o.exps.filter(e => { const b = t.exps.find(x => x.id === e.id); return !b || b.amt !== e.amt; });
  return { trip: o, exps, spent: sum(exps, e => e.amt), records: new Set([...differ, ...extra].map(k => k.split('/')[0])).size };
}

const CHANGE = {
  ahead: el => { const k = el.name, v = el.type === 'checkbox' ? el.checked : k === 'dvcHome' ? !!el.value : el.value; aheadOpen = true; change('', t => { t[k] = k === 'resort' ? (v ? 'y' : 'n') : v; if (k === 'dvc') { if (v) t.pkg = false; else (t.parts.hotel || []).forEach(x => { x.dvc = false; }); } }); setTimeout(again); },
  cost: el => {
    const c = trip().costs.find(c => c.name === el.value);
    if (el.checked && !c) change('', t => { t.costs.push(mkCost(el.value)); if (el.value === 'Palo') t.palo = null; });
    else if (!el.checked && c) { if (c.plan != null || (costPlan(trip(), c) != null && !['tips', 'drinks'].includes(c.calc)) || costSpent(trip(), c)) { el.checked = true; toast('That one has money on it. Open it in Money to remove it.'); return; } change('', t => { t.costs = t.costs.filter(x => x.id !== c.id); }); }
  },
  part: el => { change(PARTS[el.value].name + (el.checked ? ' added' : ' removed'), t => setPart(t, el.value, el.checked)); again(); },
  map: el => { const m = [...pasted.result.map]; if (el.value) m.forEach((v, i) => { if (v === el.value) m[i] = ''; }); m[el.dataset.i] = el.value; pasted.result = readSheet(pasted.raw, m); again(); $('#d details').open = true; },
  restore: async el => {
    if (asGuest()) return;
    try {
      const j = JSON.parse(await el.files[0].text()); if (j.app !== 'skipper-tripper-v2' || !Array.isArray(j.trips) || !j.trips.length) throw 0;
      const all = j.trips.map(cleanTrip).filter(mine), ts = all.filter(t => !S.trips.some(o => o.id === t.id && o.guestOf));   // never over a guest copy
      if (!ts.length) { toast(all.length ? "That's a trip you're a guest on, so it can't be restored here." : 'There are no trips to restore in that file.'); el.value = ''; return; }
      restoring = ts; restoringPeople = cleanFolk(j.people); restoringEats = cleanEats(j.places); restoringMy = cleanMy(j.memberships); if (ts.some(t => lostBy(t))) open_('restoring'); else ACT.restoreNow();
    } catch (e) { toast("That isn't a Skipper Tripper v2 backup file."); el.value = ''; }
  },
};

// The only buttons that do anything while a guest's trip is open.
const GUEST_OK = ['home', 'lastDay', 'step', 'addPerson', 'dropPerson', 'setAge', 'tab', 'close', 'trips', 'sheet', 'pickTrip', 'look', 'filter', 'jump', 'undo', 'update', 'sample', 'lineOk', 'cabinDone', 'fishGroup', 'printFish', 'outputs', 'printTrip', 'calendar', 'layout', 'whoAmI', 'iAm', 'startSync', 'stopSync', 'sendCode', 'export', 'leave'];
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (el && sheet && !$('#d').matches(':modal') && !$('#d').contains(el) && !['undo', 'update'].includes(el.dataset.a)) {   // the page is live beside an open panel
    if (unsaved) { toast('Save or close the open panel first.'); return; }
    sheet = null;   // so what opens next doesn't go "back" to it
  }
  if (el) { if (asGuest() && !GUEST_OK.includes(el.dataset.a)) return; if (!/^(del(Trip|Group)|stopSync|endGuests|forget|delSet)$/.test(el.dataset.a)) armed = ''; ACT[el.dataset.a]({ a: el.dataset.a, v: el.dataset.v ?? '' }, el); }
  else if (e.target === $('#d') && e.clientY < $('#d').getBoundingClientRect().top) close_();
});
document.addEventListener('submit', e => { e.preventDefault(); if (asGuest() && !['join', 'newTrip'].includes(e.target.dataset.f)) return; FORM[e.target.dataset.f](Object.fromEntries(new FormData(e.target)), e.target.dataset, e.target); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet && !$('#d').matches(':modal')) close_(); });
document.addEventListener('input', e => { const f = e.target.form; if (f && $('#d').contains(f) && f.dataset.f !== 'day') unsaved = true; });
document.addEventListener('input', e => {
  const f = e.target.form; if (!f || asGuest()) return;
  if (f.dataset.f === 'meals') mealTotal();
  if (['palo', 'cruiseCosts'].includes(f.dataset.f)) rateTotal();
  if (f.dataset.f === 'sched') splitTotal();
  if (f.dataset.f === 'day' && /^(a_|x_f|ev_f|lane$)/.test(e.target.name)) { saveDay(Object.fromEntries(new FormData(f)), f.dataset.v); showFood(); }
});
// Say so when a note hits its limit, instead of quietly dropping the rest.
document.addEventListener('input', e => { const m = e.target.maxLength; if (m >= 40 && e.target.value.length >= m) toast(`That's the limit here, ${m} characters. Anything past it is cut off.`); });
// Under the trip dates: both ends with weekdays, and how long that makes it.
document.addEventListener('input', e => {
  const f = e.target.form, out = $('#spanl'); if (!f || !out || !['start', 'end'].includes(e.target.name) || !f.contains(out)) return; const a = f.elements.start.value, b = f.elements.end.value;
  out.textContent = !a || !b ? '' : b < a ? 'The last day is before the first day.' : tripSpan(a, b, true); out.classList.toggle('bad', !!a && !!b && b < a);
});
document.addEventListener('input', e => { if (e.target.id === 'pa_' || e.target.id === 'pk_') rowsFromCounts(); });
document.addEventListener('change', e => {
  const el = e.target; if (el.dataset.c) return CHANGE[el.dataset.c](el);
  if (el.name === 'onTrip') $('#ahead').hidden = el.value === '1';
  if (el.id === 'mdvc') $('#mres').hidden = $('#mpts').hidden = !el.checked;
  if (el.name === 'x' && el.form && el.form.dataset.f === 'hotel' && homeAtWdw() && dvcName(el.value)) { const r = el.form.querySelector(`[name=dvcHome][value="${isHomeResort(el.value) ? 1 : ''}"]`); if (r) r.checked = true; }   // the hotel says which window it books in
  if (el.id === 'hdvc') $('#hhome').hidden = !el.checked;
  if (el.form && el.form.dataset.f === 'hotel') { stayDefaults(el); setTimeout(hotelPoints); }
  if (el.form && el.form.dataset.f === 'food') { if (el.name === 'fav') el.form.elements.x.value = ''; if (el.name === 'x' && el.value) el.form.querySelectorAll('[name=fav]').forEach(r => { r.checked = false; }); }
  if (el.id === 'bg') $('#bnl').hidden = el.value !== '+';
  if (el.value === '+' && el.tagName === 'SELECT') {   // "Type it": swap the menu for a text box
    const i = document.createElement('input'); i.name = el.name; i.id = el.id; i.placeholder = el.dataset.ph || 'Restaurant name'; i.maxLength = el.dataset.ph === 'Airport code' ? 3 : 60; i.autocomplete = 'off'; i.setAttribute('aria-label', el.getAttribute('aria-label') || i.placeholder); el.replaceWith(i); i.focus(); return;
  }
  if (el.form && el.form.dataset.f === 'day' && !asGuest()) {
    if (el.name === 'ride') { const x = el.value.trim(); if (x) { change('', t => t.days.find(d => d.id === el.form.dataset.v).items.push(mkItem('', x, { kind: 'll' }))); setTimeout(again); } return; }
    saveDay(Object.fromEntries(new FormData(el.form)), el.form.dataset.v);
    const hrs = el.closest('.hrs'); if (hrs) { const was = hrs.querySelector('b').textContent, x = hourText(...[...hrs.querySelectorAll('input')].map(x => x.value)); hrs.querySelector('b').textContent = x || 'Not set'; if (x !== was) hrs.querySelector('.hfr').innerHTML = hoursFrom({ hours: x, checked: today_() }); }
    if (/^(type|ship|park|pass|[pr]_.|ev_x|eeh|port|h_park\d)$/.test(el.name)) setTimeout(again); return;   // these change what the form shows
  }
  if (el.name === 'style') { Object.entries(DINING[el.value][1]).forEach(([k, n]) => { $('#m' + k).value = n * people(trip()); }); mealTotal(); }
  if ($('#fw') && el.form && el.form.contains($('#fw'))) $('#fw').hidden = true;
  if (/^(start|end|board|leave)$/.test(el.name) && el.form.elements.start) followDates(el);
  if (el.id === 'gk') {   // a rental asks different questions: redraw, keeping what's typed
    const f = el.form, keep = Object.fromEntries(new FormData(f)), id = sheet[1], old = f.dataset.v;
    const wrap = document.createElement('div'); const x = old === 'new' ? null : find(trip(), old), t0 = trip(), hold = JSON.stringify(t0);
    const tmp = mkLine('', { id: 'tmp', day: keep.day || '', t: keep.t || '', ok: !!keep.ok, fee: num(keep.fee), f: { ...GROUND, ...(x && x.f), ...Object.fromEntries(Object.keys(GROUND).filter(k => k in keep).map(k => [k, k === 'mins' ? num(keep[k]) : keep[k]])), type: el.value, company: el.value === 'rental' || f.elements.company.tagName === 'SELECT' ? '' : keep.company, ...(el.value === 'parking' && !keep.endDay && { endDay: t0.days.at(-1).id }) } });
    const had = t0.parts.ride; t0.parts.ride = [tmp]; wrap.innerHTML = SHEETS.ground('tmp'); if (had) t0.parts.ride = had; else delete t0.parts.ride;
    const nf = wrap.querySelector('form'); nf.dataset.v = old; const del = nf.querySelector('[data-a=delItem]'); if (del) { if (old === 'new') del.remove(); else del.dataset.v = old; } f.replaceWith(nf); return;
  }
  if (el.name === 'where' && el.value === 'dcl') { const q = el.form.elements; $('#cruisedates').hidden = !el.checked; if (el.checked && !q.board.value) { q.board.value = q.start.value; q.leave.value = q.end.value; } }
});
$('#d').addEventListener('close', () => { if ($('#d').open) return; sheet = null; armed = ''; });   // the event can land after a new sheet has opened
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== S.tab) { S.tab = h; draw(); toToday(); } });
addEventListener('storage', e => { if (e.key === KEY && e.newValue) {
  // Another tab saved. Take in its trips, but leave this tab on its own trip and screen with whatever is open.
  const all_ = () => JSON.stringify([S.trips, S.folk, S.eats, S.my]), was = all_(), { cur, tab } = S; start(); lastKeys = keysOf(flatAll()); S.tab = tab; if (S.trips.some(t => t.id === cur)) S.cur = cur;
  if (all_() !== was) { prev = null; gentleDraw(); }
} });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (drawnOn !== today_()) draw(); checkVersion(); } });

const sampleFlight = (from, to, arr, o) => { const f = { airline: 'Sample Air', num: '123', from, to, arr, seat: '12A, 12B, 12C', conf: '', next: false, on: [] }; return mkLine(flightTitle(f), { ...o, f }); };
function sampleTrip() {
  const T = today_(), t = mkTrip({ name: 'Sample: parks and a cruise', kind: 'wdw', start: addDays(T, -2), adults: 2, kids: 1, nights: 3, sample: true, people: [{ id: 'dad', name: 'Dad', kid: false }, { id: 'mom', name: 'Mom', kid: false }, { id: 'kid', name: 'Kid', kid: true }], names: ['Dad', 'Mom', 'Kid'] });
  t.days = ['Fly to Orlando', 'Magic Kingdom', 'EPCOT', 'Hollywood Studios', 'Board the ship', 'Day at sea', 'Island day', 'Fly home'].map(mkDay);
  ['flight', 'hotel', 'parks', 'cruise', 'fish', 'pack'].forEach(k => setPart(t, k, true));
  const D = t.days, meal = (d, m, x, budget, done) => { const i = mkItem(MEALS[m][1], x, { kind: 'meal', meal: m, budget, done: !!done }); D[d].items.push(i); return i; };
  const cost = (n, o) => Object.assign(t.costs.find(c => c.name === n), o), spend = (d, n, amt, note, i) => t.exps.push({ id: newId(), day: D[d].id, cost: t.costs.find(c => c.name === n).id, amt, note, item: i ? i.id : '' });
  [[1, '9 AM to 10 PM', -3], [2, '9 AM to 9 PM', 0], [3, '', 0]].forEach(([i, h, a]) => { D[i].park = D[i].title; D[i].hours = h; D[i].checked = h ? addDays(T, a) : ''; });
  t.parts.flight.push(sampleFlight('LAX', 'MCO', '15:05', { ok: true, day: D[0].id, t: '07:15', done: true }), sampleFlight('MCO', 'LAX', '20:20', { ok: true, day: D[7].id, t: '17:40' }));
  t.parts.hotel.push(mkLine('Check in at the resort', { ok: true, day: D[0].id, t: '16:30', done: true }), mkLine('Check out', { ok: true, day: D[4].id, t: '09:30' }));
  t.parts.cruise.push(mkLine('Port arrival time', { day: D[4].id, t: '11:30' }));
  t.parts.pack.push(mkLine('Ponchos', { ok: true }), mkLine('Swimsuits'), mkLine('Lanyards', { ok: true }));
  spend(0, 'Meals and snacks', 121, '', meal(0, 'd', 'Dinner at the hotel', 114, 1)); spend(1, 'Meals and snacks', 58, '', meal(1, 'l', 'Quick lunch', 66, 1)); spend(1, 'Lightning Lane', 78, 'Multi Pass');
  spend(2, 'Meals and snacks', 39, '', meal(2, 'b', 'Breakfast to go', 42, 1)); meal(2, 'l', 'Lunch in World Showcase', 75); meal(2, 'd', 'Dinner reservation', 180); spend(2, 'Meals and snacks', 12, 'Pretzel', meal(2, 's', 'Snacks', 30)); spend(2, 'Souvenirs and merch', 45, 'Ears'); meal(3, 'l', 'Quick lunch', 66);
  D[1].items.push(mkItem('10:40', "Peter Pan's Flight", { kind: 'll', ll: 'got', done: true }), mkItem('21:00', 'Fireworks', { done: true }));
  D[2].items.push(mkItem('08:30', 'Rope drop', { done: true }), mkItem('10:20', 'Test Track', { kind: 'll', ll: 'got', done: true }), mkItem('14:10', "Remy's Ratatouille Adventure", { kind: 'll', ll: 'got' }), mkItem('21:00', 'Fireworks'));
  D[3].items.push(mkItem('08:30', 'Rope drop'), mkItem('', 'Slinky Dog Dash', { kind: 'll' })); D[6].items.push(mkItem('09:00', 'Beach'));
  [['Flights', 1180], ['Hotel', 2140], ['Park tickets', 1650], ['Cruise fare', 3200]].forEach(([n, plan]) => cost(n, { plan, guess: false, paid: true })); cost('Lightning Lane', { plan: 180 }); cost('Souvenirs and merch', { plan: 250 });
  addSheet(t, readSheet('Stateroom\tFamily Name\tFirst Names\tAges\tFavorites\tAllergies\n7528\tRivera\tAna, Leo\t38F, 7M\tLeo - Goofy\tNone\n6142\tChen\tMay, Theo, Pip\t41F, 40M, 3F\tPip - Dumbo; May - Belle\tTheo - peanuts\n8590\tOkafor\tSam\t29M\tStar Wars\tNo').rows.map(r => ({ ...r, group: 'Kids exchange' })));
  t.fish.groups[0].gifts.push({ id: newId(), x: 'Mini cups', qty: 3, done: true }, { id: newId(), x: 'Candy bags', qty: 3, done: false }); t.fish.cabins[1].done = true; setCruise(t, 4, 7);
  return t;
}

// New versions: the page is served from the phone first, so look for a newer one and offer it.
async function checkVersion() {
  try { const r = await fetch('js/core.js?fresh=' + Date.now(), { cache: 'no-store' }), v = /VERSION = '([^']+)'/.exec(await r.text()); if (v && v[1] !== VERSION) { const reg = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration(); if (reg) await reg.update(); $('#update').hidden = false; } } catch (e) {}
}

start(); lastKeys = keysOf(flatAll()); if (!SY.code) gatherFolk();
if (!trip() || trip().id !== S.cur) S.cur = (trip() || {}).id || '';
if (TABS.includes(location.hash.slice(1))) S.tab = location.hash.slice(1); else if (trip() && liveDay(trip()) >= 0) S.tab = 'today';
S.trips.filter(mine).forEach(t => { if (endOf(t) >= today_()) { retitle(t, () => {}); applyRates(t); } });   // usual hours and meals for trips made before they existed
draw(); connect();
if (/^#join-/i.test(location.hash)) { joinWith = decodeURIComponent(location.hash.slice(6)); history.replaceState(null, '', location.pathname); open_('join'); }
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
checkVersion();
