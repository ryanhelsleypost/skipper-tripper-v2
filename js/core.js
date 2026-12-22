// Helpers, the data shape, and saving. Loaded first; every file shares these names.
const VERSION = '2026-12-22-8';            // bump together with CACHE in sw.js
const VERSION_NAME = 'Teal Rubber Ducky';
const KEY = 'skipper-tripper-v2';          // localStorage is shared with the other apps on this domain

const $ = q => document.querySelector(q);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const newId = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36);
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
const sum = (list, fn) => list.reduce((a, x) => a + (fn(x) || 0), 0);
const num = x => { const n = parseFloat(String(x ?? '').replace(/[$,\s]/g, '')); return isFinite(n) && n >= 0 ? n : null; };

// Dates are local YYYY-MM-DD strings, never UTC.
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today_ = () => iso(new Date());
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
const dayDiff = (a, b) => Math.round((toDate(a) - toDate(b)) / 864e5);
const fmt = (s, o) => toDate(s).toLocaleDateString('en-US', o);
const clock = t => { if (!t) return 'Any time'; const [h, m] = t.split(':'); return (h % 12 || 12) + ':' + m + (h < 12 ? ' AM' : ' PM'); };
const to24 = s => { const m = /^\s*(\d+)(?::(\d+))? ?([ap])/i.exec(s || ''); return m ? String(m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0)).padStart(2, '0') + ':' + (m[2] || '00') : ''; };

// Park hours are kept as text like "9 AM to 9:30 PM"; these turn that into two times and back.
const hourPair = s => { const p = (s || '').split(/\s+to\s+|\s*[-–]\s*/i); return [to24(p[0]), to24(p[1])]; };
const hourText = (o, c) => o && c ? [o, c].map(t => clock(t).replace(':00', '')).join(' to ') : '';

// Money. $0 shows whole dollars, $c shows cents when there are any.
const $0 = n => '$' + Math.round(n).toLocaleString('en-US');
const $c = n => { n = Math.round(n * 100) / 100; const f = Number.isInteger(n) ? 0 : 2; return '$' + n.toLocaleString('en-US', { minimumFractionDigits: f, maximumFractionDigits: 2 }); };
// The one budget rule: money left is green in parentheses; an overage is red, no parentheses.
const balance = (budget, spent, tag = 'span') => {
  const g = Math.round((budget - spent) * 100) / 100;
  return g >= 0 ? `<${tag} class="left" aria-label="${$c(g)} left">(${$c(g)})</${tag}>` : `<${tag} class="over" aria-label="${$c(-g)} over budget">${$c(-g)}</${tag}>`;
};

const KINDS = { wdw: 'Walt Disney World', dlr: 'Disneyland', dcl: 'Disney Cruise', other: 'Somewhere else' };
const PARKS = { wdw: ['Magic Kingdom', 'EPCOT', 'Hollywood Studios', 'Animal Kingdom'], dlr: ['Disneyland Park', 'California Adventure'] };
// A trip can go to more than one place. kind holds the park resorts ('wdw', 'dlr' or 'wdw+dlr'), else 'dcl' or 'other';
// a cruise alongside parks is simply the cruise part switched on.
const resorts = t => t.kind.split('+').filter(k => PARKS[k]);
const parkList = t => resorts(t).flatMap(k => PARKS[k]);
const places = t => [...resorts(t), ...(t.kind === 'dcl' || (t.parts.cruise && t.kind !== 'other') ? ['dcl'] : []), ...(t.kind === 'other' ? ['other'] : [])];
const placeNames = t => places(t).map(k => KINDS[k]).join(' and ');
const kindFrom = ks => ks.filter(k => PARKS[k]).join('+') || (ks.includes('dcl') ? 'dcl' : 'other');
const HOURS_PAGE = { wdw: 'https://disneyworld.disney.go.com/calendars/', dlr: 'https://disneyland.disney.go.com/calendars/' };

// Optional parts of a trip. `costs` are the money lines a part brings with it (left blank).
const PARTS = {
  flight: { name: 'Flights', ok: 'booked', hint: 'e.g. LAX to Orlando, seat 12A', costs: ['Flights'] },
  hotel:  { name: 'Hotel', ok: 'booked', hint: 'e.g. Check in, confirmation number', costs: ['Hotel'] },
  parks:  { name: 'Park days', costs: ['Park tickets', 'Lightning Lane'] },
  cruise: { name: 'Cruise', ok: 'booked', hint: 'e.g. Port arrival time', costs: ['Cruise fare', 'Crew tips', 'Drinks'] },
  fish:   { name: 'Fish Extender', costs: ['Fish Extender gifts'] },
  car:    { name: 'Rental car', ok: 'booked', hint: 'e.g. Pick up at the airport', costs: ['Rental car'] },
  ride:   { name: 'Rides and transfers', ok: 'booked', hint: 'e.g. Uber to the hotel', costs: ['Rides'] },
  pack:   { name: 'Packing', ok: 'packed', hint: 'e.g. Ponchos, chargers, sunscreen', costs: [] },
};
const canUse = (t, k) => k === 'parks' ? !!resorts(t).length : k === 'fish' ? !!t.parts.cruise && t.kind !== 'other' : true;

// Costs are the plan. These ones are set aside for the trip and expenses count against them; the rest are paid ahead.
const ON_TRIP = ['Meals and snacks', 'Merch', 'Lightning Lane', 'Drinks', 'Rides', 'Other'];
const CALC = { 'Meals and snacks': 'meals', 'Crew tips': 'tips', 'Drinks': 'drinks' };
const MEALS = { b: ['Breakfast', '08:00'], l: ['Lunch', '12:30'], d: ['Dinner', '18:00'], s: ['Snacks', ''] };

const mkItem = (t, x, o = {}) => ({ id: newId(), t: t || '', x, kind: '', done: false, budget: null, meal: '', ll: '', auto: false, res: false, conf: '', ...o });
const mkLine = (x, o = {}) => ({ id: newId(), x, ok: false, day: '', t: '', done: false, who: '', ...o });
const mkDay = title => ({ id: newId(), title, type: '', park: '', hours: '', checked: '', skip: [], items: [] });
const mkCost = (name, o = {}) => ({ id: newId(), name, plan: null, guess: true, paid: false, calc: CALC[name] || '', onTrip: ON_TRIP.includes(name), ...o });
const mkTrip = o => ({ id: newId(), name: 'New trip', kind: 'other', start: today_(), adults: 2, kids: 0, nights: null, tip: 16, drink: 40, rates: null, parts: {}, days: [], costs: [mkCost('Meals and snacks'), mkCost('Merch')], exps: [], fish: { groups: [], cabins: [] }, people: [], names: [], guest: '', board: '', leave: '', ...o });

function setPart(t, k, on) {
  if (on) {
    t.parts[k] = t.parts[k] || [];
    PARTS[k].costs.forEach(n => { if (!t.costs.some(c => c.name === n)) t.costs.push(mkCost(n)); });
    return;
  }
  delete t.parts[k];
  // A cost line goes too, unless a price or an expense is on it.
  t.costs = t.costs.filter(c => !PARTS[k].costs.includes(c.name) || c.plan != null || t.exps.some(e => e.cost === c.id));
  if (k === 'parks') t.days.forEach(d => { d.park = d.hours = d.checked = ''; });
  if (k === 'cruise') setCruise(t, -1, -1);
  if (k === 'cruise' && t.parts.fish) setPart(t, 'fish', false);   // cabins stay in t.fish and come back if it's turned on again
}

// Kinds of day. A day's title follows its kind (or park) until you name it yourself.
const DAY_TYPES = { travel: 'Travel day', park: 'Park day', water: 'Water park day', off: 'Off day', cruise: 'Cruise day', misc: 'Miscellaneous' };
const WATER = ['Typhoon Lagoon', 'Blizzard Beach'];
const AUTO_TITLE = /^(Day \d+|Board the ship|Cruise day( \d+)?|Leave the ship|Travel day|Park day|Water park day|Off day|Miscellaneous)$/;
const isAuto = d => !d.title || d.title === d.park || AUTO_TITLE.test(d.title);
const onCruise = (t, d) => { const s = cruiseSpan(t), i = t.days.indexOf(d); return !!s && i >= s[0] && i <= s[1]; };
const typeOf = (t, d) => d.type || (WATER.includes(d.park) ? 'water' : d.park ? 'park' : onCruise(t, d) ? 'cruise' : '');
function autoTitle(t, d) {
  const i = t.days.indexOf(d), s = cruiseSpan(t), ty = typeOf(t, d);
  if (d.park) return d.park;
  if (ty === 'cruise' && onCruise(t, d)) return i === s[0] ? 'Board the ship' : i === s[1] ? 'Leave the ship' : 'Cruise day ' + (i - s[0] + 1);
  return DAY_TYPES[ty] || 'Day ' + (i + 1);
}
// Runs a change to the days, then refreshes every title that wasn't typed in.
function retitle(t, fn) { const own = new Set(t.days.filter(d => !isAuto(d)).map(d => d.id)); fn(); t.days.forEach(d => { if (!own.has(d.id)) d.title = autoTitle(t, d); }); }

// Cruise dates: puts the sailing on the trip's days and works out the nights. -1 clears it.
function setCruise(t, from, to) {
  const set = from >= 0 && to > from && to < t.days.length;
  retitle(t, () => {
    t.days.forEach((d, i) => {
      if (d.type === 'cruise') d.type = '';
      if (!set || i < from || i > to) return;
      if (i > from && i < to) { d.park = d.hours = d.checked = ''; if (!d.type || d.type === 'park' || d.type === 'water') d.type = 'cruise'; }
      else if (!d.type && !d.park) d.type = 'cruise';
    });
    t.board = set ? t.days[from].id : ''; t.leave = set ? t.days[to].id : ''; t.nights = set ? to - from : null;
  });
  applyRates(t);
}

// Usual meal amounts (t.rates, per person). They fill in each day's meals and keep up with the headcount,
// until you change a meal on a day (auto turns off) or clear it (skip).
const DINING = { quick: ['Quick service', { b: 12, l: 20, d: 25, s: 10 }], mixed: ['Mixed', { b: 15, l: 30, d: 55, s: 12 }], table: ['Table service', { b: 28, l: 45, d: 85, s: 15 }] };   // from Skipper 1.0
// Food on the ship is in the fare: nothing on full ship days, only breakfast before boarding, none on the morning you leave.
const buysMeal = (t, d, k) => { const s = cruiseSpan(t), i = t.days.indexOf(d); return !s || i < s[0] || i > s[1] || (i === s[0] && k === 'b') || (i === s[1] && k !== 'b'); };
function applyRates(t, reset) {
  if (!t.rates) return;
  t.days.forEach((d, i) => {
    if (dateOf(t, i) < today_()) return;   // days gone by keep what they had
    if (reset) d.skip = [];
    Object.entries(MEALS).forEach(([k, m]) => {
      const x = d.items.find(x => x.meal === k), want = buysMeal(t, d, k) && t.rates[k] ? t.rates[k] * people(t) : null, plain = x && x.x === m[0] && !wasLogged(t, x.id);
      if (x) { if (reset || x.auto) { if (want == null && plain) d.items = d.items.filter(y => y !== x); else if (want != null) { x.budget = want; x.auto = true; } } }
      else if (want != null && !d.skip.includes(k)) d.items.push(mkItem(m[1], m[0], { kind: 'meal', meal: k, budget: want, auto: true }));
    });
  });
}
const cruiseSpan = t => { const i = t.days.findIndex(d => d.id === t.board), j = t.days.findIndex(d => d.id === t.leave); return i >= 0 && j > i ? [i, j] : null; };
const atSea = (t, d) => { const s = cruiseSpan(t), i = t.days.indexOf(d); return !!s && i > s[0] && i < s[1]; };

const namesOf = l => [...new Set(l.map(p => p.name.trim()).filter(Boolean))];

// Lookups
let S = null, sheet = null, prev = null, toastTimer;
const trip = () => S.trips.find(t => t.id === S.cur) || S.trips[0] || null;
const endOf = t => addDays(t.start, t.days.length - 1);
const dateOf = (t, i) => addDays(t.start, i);
const liveDay = t => { const i = dayDiff(today_(), t.start); return i >= 0 && i < t.days.length ? i : -1; };
const people = t => t.adults + t.kids;
const allLines = t => Object.values(t.parts).flat();
const find = (t, id) => t.days.flatMap(d => d.items).find(x => x.id === id) || allLines(t).find(x => x.id === id);
const spentOn = (t, itemId) => sum(t.exps.filter(e => e.item === itemId), e => e.amt);
const wasLogged = (t, itemId) => t.exps.some(e => e.item === itemId);
const dayExps = (t, d) => t.exps.filter(e => e.day === d.id);
const expName = (t, e) => { const x = e.item && find(t, e.item); return x ? x.x : e.note || (t.costs.find(c => c.id === e.cost) || {}).name || 'Other'; };
const dailyRate = t => t.rates ? sum(Object.values(t.rates), x => x) : 0;
const mealBudget = t => { const l = t.days.flatMap(d => d.items).filter(x => x.kind === 'meal' && x.budget != null); return l.length ? sum(l, x => x.budget) : null; };
const costPlan = (t, c) => c.calc === 'tips' ? (t.nights ? t.nights * t.tip * people(t) : null)
  : c.calc === 'drinks' ? (t.nights ? t.nights * t.drink * t.adults : null)
  : c.calc === 'meals' ? mealBudget(t) : c.plan;
const costSpent = (t, c) => sum(t.exps.filter(e => e.cost === c.id), e => e.amt);
const byTime = (a, b) => (a.t || '99').localeCompare(b.t || '99');
// Everything on one day: its own items plus any flight, hotel, cruise or car line given that day.
const dayAll = (t, d) => [
  ...d.items.map(x => ({ ...x, part: '' })),
  ...Object.keys(t.parts).flatMap(k => t.parts[k].filter(x => x.day === d.id).map(x => ({ ...x, part: k, kind: 'travel' }))),
].sort(byTime);

// Per-person meal amounts actually spent on the latest finished trip, or null.
function lastMeals(t) {
  const past = S.trips.filter(x => x.id !== t.id && endOf(x) < today_()).sort((a, b) => b.start.localeCompare(a.start));
  for (const p of past) {
    const out = {};
    Object.keys(MEALS).forEach(k => {
      const l = p.days.flatMap(d => d.items).filter(x => x.meal === k && wasLogged(p, x.id));
      if (l.length) out[k] = Math.round(sum(l, x => spentOn(p, x.id)) / l.length / people(p));
    });
    if (Object.keys(out).length) return { name: p.name, amounts: out };
  }
  return null;
}

// Saving
function save() {
  noteLocal(); return store();
}
function store() {   // trips and sync state are written together, so one can never be lost without the other
  try { localStorage.setItem(KEY, JSON.stringify({ ...S, sync: SY })); return true; }
  catch (e) { toast("Couldn't save on this phone. Free up space, then try again."); return false; }
}
function cleanTrip(t) {   // fills gaps in saved or restored trips, and drops anything that isn't the right type
  const str = v => typeof v === 'string' ? v : '', time = v => /^\d\d:\d\d$/.test(v) ? v : '', arr = v => Array.isArray(v) ? v : [], id_ = v => str(v).replace(/[^\w-]/g, '_').slice(0, 40), n = (v, d) => Number.isFinite(v) ? v : d;
  const out = mkTrip({ id: id_(t.id) || newId(), name: str(t.name) || 'Trip', kind: KINDS[t.kind] || t.kind === 'wdw+dlr' ? t.kind : 'other', start: /^\d{4}-\d\d-\d\d$/.test(t.start) ? t.start : today_(), adults: n(t.adults, 1), kids: n(t.kids, 0), nights: n(t.nights, null), tip: n(t.tip, 16), drink: n(t.drink, 40), names: arr(t.names).map(str).filter(Boolean).slice(0, 30), guest: /^[A-Z2-9]{16}$/.test(t.guest) ? t.guest : '' });
  // people is the list; names is just the filled-in names from it, which packing, deliveries and guests use
  out.people = arr(t.people).slice(0, 60).map((p, i) => ({ id: id_(p.id) || 'p' + i, name: str(p.name), kid: !!p.kid }));
  if (out.people.length) out.names = namesOf(out.people);
  out.board = id_(t.board); out.leave = id_(t.leave);   // day ids, so they move with the trip
  if (t.sample) out.sample = true;
  if (/^[A-Z2-9]{16}$/.test(t.guestOf)) { out.guestOf = t.guestOf; out.me = str(t.me); out.ticks = t.ticks && typeof t.ticks === 'object' ? t.ticks : {}; }
  if (t.rates && typeof t.rates === 'object') out.rates = Object.fromEntries(Object.keys(MEALS).map(k => [k, n(t.rates[k], null)]));
  out.days = arr(t.days).map(d => ({ ...mkDay(str(d.title)), type: DAY_TYPES[d.type] ? d.type : '', skip: arr(d.skip).filter(k => MEALS[k]), id: id_(d.id) || newId(), n: n(d.n, 0), park: str(d.park), hours: str(d.hours), checked: /^\d{4}-\d\d-\d\d$/.test(d.checked) ? d.checked : '',
    items: arr(d.items).map(x => mkItem(time(x.t), str(x.x), { n: n(x.n, 0), id: id_(x.id) || newId(), kind: str(x.kind), done: !!x.done, budget: n(x.budget, null), meal: MEALS[x.meal] ? x.meal : '', ll: str(x.ll), auto: !!x.auto, res: !!x.res, conf: str(x.conf) })) }));
  if (!out.days.length) out.days = [mkDay('Day 1')];
  Object.keys(PARTS).forEach(k => { if (t.parts && t.parts[k]) out.parts[k] = arr(t.parts[k]).map(x => mkLine(str(x.x), { n: n(x.n, 0), who: str(x.who), id: id_(x.id) || newId(), ok: !!x.ok, day: id_(x.day), t: time(x.t), done: !!x.done })); });
  out.costs = arr(t.costs).map(c => mkCost(str(c.name), { n: n(c.n, 0), id: id_(c.id) || newId(), plan: n(c.plan, null), guess: !!c.guess, paid: !!c.paid, calc: str(c.calc), onTrip: !!c.onTrip }));
  out.exps = arr(t.exps).map(e => ({ n: n(e.n, 0), id: id_(e.id) || newId(), day: id_(e.day), cost: id_(e.cost), amt: n(e.amt, 0), note: str(e.note), item: id_(e.item) }));
  const f = t.fish || {};
  out.fish = { groups: arr(f.groups).map(g => ({ n: n(g.n, 0), who: str(g.who), id: id_(g.id) || newId(), name: str(g.name), gifts: arr(g.gifts).map(x => ({ n: n(x.n, 0), id: id_(x.id) || newId(), x: str(x.x), qty: n(x.qty, 1), done: !!x.done })) })),
    cabins: arr(f.cabins).map(c => ({ ...mkCabin(id_(c.group)), id: id_(c.id) || newId(), n: n(c.n, 0), room: str(c.room), spot: str(c.spot), family: str(c.family), celebrating: str(c.celebrating), notes: str(c.notes), done: !!c.done,
      people: arr(c.people).map(p => ({ ...mkGuest(), id: id_(p.id) || newId(), name: str(p.name), age: str(p.age), likes: str(p.likes), allergy: str(p.allergy), gift: str(p.gift) })) })) };
  return out;
}
const mkCabin = group => ({ id: newId(), group, room: '', spot: '', family: '', celebrating: '', notes: '', done: false, people: [] });
const mkGuest = () => ({ id: newId(), name: '', age: '', likes: '', allergy: '', gift: '' });
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) {}
  if (!raw) return { v: 1, cur: '', tab: 'plan', trips: [] };
  try { const j = JSON.parse(raw), y = j.sync || {}; SY = /^[A-Z2-9]{16}$/.test(y.code) ? { code: y.code, shadow: y.shadow || {}, dirty: y.dirty || {}, clock: y.clock || 0, fresh: !!y.fresh } : { code: '', shadow: {}, dirty: {}, clock: y.clock || 0, fresh: false }; return { v: 1, cur: String(j.cur || ''), tab: j.tab || 'plan', trips: (j.trips || []).map(cleanTrip) }; }
  catch (e) { try { localStorage.setItem(KEY + '-damaged', raw); } catch (_) {} return { v: 1, cur: '', tab: 'plan', trips: [] }; }
}
function toast(msg, undo) {
  $('#toast span').textContent = msg; $('#toast button').hidden = !undo; $('#toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 5000);
}
// Every change goes through here, so it is saved, redrawn, synced and can be undone.
function change(msg, fn) {
  prev = JSON.stringify(S); fn(trip());
  const ok = save(); draw(); if (msg && ok) toast(msg, true);
}
