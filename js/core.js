// Helpers, the data shape, and saving. Loaded first; every file shares these names.
const VERSION = '2026-12-25-3';            // bump together with CACHE in sw.js
const VERSION_NAME = 'Bus Driver Rubber Ducky';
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
// Park hours small enough for a calendar tile: 9a–9p, 8:30a–12a.
const hourShort = s => { const p = hourPair(s), f = t => { const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? 'a' : 'p'); }; return !s ? '' : p[0] && p[1] ? `${f(p[0])}–${f(p[1])}` : s; };
const hourText = (o, c) => o && c ? [o, c].map(t => clock(t).replace(':00', '')).join(' to ') : '';

// Money. $0 shows whole dollars, $c shows cents when there are any.
const $0 = n => '$' + Math.round(n).toLocaleString('en-US');
const $c = n => { n = Math.round(n * 100) / 100; const f = Number.isInteger(n) ? 0 : 2; return '$' + n.toLocaleString('en-US', { minimumFractionDigits: f, maximumFractionDigits: 2 }); };
// The one budget rule: money left is green in parentheses; an overage is red, no parentheses.
const balance = (budget, spent, tag = 'span') => {
  const g = Math.round((budget - spent) * 100) / 100;
  return g >= 0 ? `<${tag} class="left" aria-label="${$c(g)} left">(${$c(g)})</${tag}>` : `<${tag} class="over" aria-label="${$c(-g)} over budget">${$c(-g)}</${tag}>`;
};

const balanceWord = (budget, spent) => balance(budget, spent).replace(/ aria-label="[^"]*"/, '') + (Math.round((budget - spent) * 100) >= 0 ? ' left' : ' over');

const KINDS = { wdw: 'Walt Disney World', dlr: 'Disneyland', dcl: 'Disney Cruise', other: 'Somewhere else' };
const PARKS = { wdw: ['Magic Kingdom', 'EPCOT', 'Hollywood Studios', 'Animal Kingdom'], dlr: ['Disneyland Park', 'California Adventure'] };
// A trip can go to more than one place. kind holds the park resorts ('wdw', 'dlr' or 'wdw+dlr'), else 'dcl' or 'other';
// a cruise alongside parks is simply the cruise part switched on.
const resorts = t => t.kind.split('+').filter(k => PARKS[k]);
// The other big parks in Orlando, offered on any Walt Disney World trip. They're park days like the rest, but none of Disney's own rules apply:
// no Lightning Lane, evening hours or booking windows. Hours stay blank until you set them, since they change day to day.
const ORLANDO = ['Universal Studios', 'Islands of Adventure', 'Epic Universe', 'SeaWorld'];
const parkList = t => resorts(t).flatMap(k => k === 'wdw' ? [...PARKS[k], ...ORLANDO] : PARKS[k]);
const places = t => [...resorts(t), ...(t.kind === 'dcl' || (t.parts.cruise && t.kind !== 'other') ? ['dcl'] : []), ...(t.kind === 'other' ? ['other'] : [])];
const placeNames = t => places(t).map(k => KINDS[k]).join(' and ');
const kindFrom = ks => ks.filter(k => PARKS[k]).join('+') || (ks.includes('dcl') ? 'dcl' : 'other');
const HOURS_PAGE = { wdw: 'https://disneyworld.disney.go.com/calendars/', dlr: 'https://disneyland.disney.go.com/calendars/', uni: 'https://www.universalorlando.com/web/en/us/plan-your-visit/hours-information/park-hours', sea: 'https://seaworld.com/orlando/park-info/theme-park-hours/' };

// Optional parts of a trip. `costs` are the money lines a part brings with it (left blank).
const PARTS = {
  flight: { name: 'Flights', ok: 'booked', hint: 'e.g. LAX to Orlando, seat 12A', costs: ['Flights'] },
  hotel:  { name: 'Hotel', ok: 'booked', hint: 'e.g. Check in at the resort', costs: ['Hotel'] },
  parks:  { name: 'Park days', costs: ['Park tickets', 'Lightning Lane'] },
  cruise: { name: 'Cruise', ok: 'booked', hint: 'e.g. Port arrival time', costs: ['Cruise fare', 'Crew tips'] },
  fish:   { name: 'Fish Extender', costs: ['Fish Extender gifts'] },
  car:    { name: 'Rental car', ok: 'booked', hint: 'e.g. Pick up at the airport', costs: ['Rental car'] },
  ride:   { name: 'Rides and transfers', ok: 'booked', hint: 'e.g. Uber to the hotel', costs: ['Rides'] },
  pack:   { name: 'Packing', ok: 'packed', hint: 'e.g. Ponchos, chargers, sunscreen', costs: [] },
};
const canUse = (t, k) => k === 'parks' ? !!resorts(t).length : k === 'fish' ? !!t.parts.cruise && t.kind !== 'other' : true;

// Costs are the plan. These ones are set aside for the trip and expenses count against them; the rest are paid ahead.
const ON_TRIP = ['Meals and snacks', 'Souvenirs and merch', 'Lightning Lane', 'Excursions', 'Onboard extras', 'Specialty dining', 'Palo', 'Rides', 'Photos', 'Spa', 'Cash tips', 'Extras', 'Other'];
const CALC = { 'Meals and snacks': 'meals', 'Crew tips': 'tips', 'Palo': 'palo' };
const MEALS = { b: ['Breakfast', '08:00'], l: ['Lunch', '12:30'], d: ['Dinner', '18:00'], s: ['Snacks', ''] };
// Meals with no particular restaurant. Several in a day can share one, so lists that show only the name add which meal it is.
const QUICK = ['Quick service', 'Starbucks'];
const SITDOWN = 'Sit-down restaurant', NOWHERE = [...QUICK, SITDOWN];
const mealName = x => x.meal && NOWHERE.includes(x.x) ? `${x.x}, ${MEALS[x.meal][0].toLowerCase()}` : x.x;

const mkItem = (t, x, o = {}) => ({ id: newId(), t: t || '', x, kind: '', done: false, budget: null, meal: '', ll: '', auto: false, res: false, conf: '', fee: null, serve: '', ...o });
const mkLine = (x, o = {}) => ({ id: newId(), x, ok: false, day: '', t: '', done: false, who: '', f: null, fee: null, both: false, dvc: false, view: '', stay: null, bus: null, ...o });   // f holds a flight's or ride's details; fee is for everyone
const mkDay = title => ({ id: newId(), title, type: '', park: '', hours: '', checked: '', skip: [], pass: '', passEach: null, hops: [], ship: '', port: '', ashore: '', aboard: '', tender: false, night: '', memo: '', eeh: false, eehT: '', eehE: '', items: [] });
const mkCost = (name, o = {}) => ({ id: newId(), name, plan: null, guess: true, paid: false, calc: CALC[name] || '', memo: '', due: '', onTrip: ON_TRIP.includes(name), ...o });
const mkTrip = o => ({ id: newId(), name: 'New trip', kind: 'other', start: today_(), adults: 2, kids: 0, nights: null, tip: 16, drink: 0, drinkKid: 0, drinksMigrated: true, palo: null, paloN: null, rates: null, parts: {}, days: [], costs: [mkCost('Meals and snacks'), mkCost('Souvenirs and merch')], exps: [], pays: [], sched: [], fish: { groups: [], cabins: [] }, people: [], names: [], info: [], guest: '', board: '', leave: '', repack: false, vessel: '', route: '', home: '', room: '', pat: '', club: '', conc: false, dvc: false, dvcHome: false, resort: '', pkg: false, checkIn: '', marks: [], ...o });

function setPart(t, k, on) {
  if (on) {
    t.parts[k] = t.parts[k] || [];
    PARTS[k].costs.forEach(n => { if (!t.costs.some(c => c.name === n)) t.costs.push(mkCost(n)); });
    return;
  }
  delete t.parts[k];
  // A cost line goes too, unless a price or an expense is on it.
  t.costs = t.costs.filter(c => !PARTS[k].costs.includes(c.name) || c.plan != null || t.exps.some(e => e.cost === c.id));
  if (k === 'parks') t.days.forEach(d => { clearPark(d); });
  if (k === 'cruise') setCruise(t, -1, -1);
  if (k === 'cruise' && t.parts.fish) setPart(t, 'fish', false);   // cabins stay in t.fish and come back if it's turned on again
}

// Kinds of day. A day's title follows its kind (or park) until you name it yourself.
const DAY_TYPES = { travel: 'Travel day', park: 'Park day', water: 'Water park day', off: 'Off day', cruise: 'Cruise day', misc: 'Miscellaneous' };
const WATER = ['Typhoon Lagoon', 'Blizzard Beach'];
// What a cruise day is about. The two ends are worked out from the cruise dates; days between are yours to set.
const SHIP_DAYS = { embark: 'Embarkation day', sea: 'Sea day', land: 'Port day', debark: 'Disembarkation day' };
const AUTO_TITLE = /^(Embarkation day|Sea day|Land day|Port day|Disembarkation day|Day \d+|Board the ship|Cruise day( \d+)?|Leave the ship|Travel day|Park day|Water park day|Off day|Miscellaneous)$/;
// Everywhere you'll be that day: the first park, then any you hop to.
// A day spent only at parks that aren't Disney's.
const notDisney = d => parksOf(d).length > 0 && parksOf(d).every(p => ORLANDO.includes(p));
const parksOf = d => [d.park, ...d.hops.map(h => h.park)].filter(Boolean);
const clearPark = d => { d.park = d.hours = d.checked = ''; d.hops = []; };
// Fills in usual hours wherever nobody has entered real ones.
function fillHours(t) { t.days.forEach((d, i) => [d, ...d.hops].forEach(p => { if (p.park && !p.checked) p.hours = usualHours(p.park, dateOf(t, i)) || p.hours; })); }
const hopTail = d => d.hops.filter(h => h.park).map(h => ' → ' + h.park).join('');
const isAuto = d => { const tail = hopTail(d), base = tail && d.title.endsWith(tail) ? d.title.slice(0, -tail.length) : d.title; return !base || base === d.park || base === d.port || AUTO_TITLE.test(base); };
const onCruise = (t, d) => { const s = cruiseSpan(t), i = t.days.indexOf(d); return !!s && i >= s[0] && i <= s[1]; };
const typeOf = (t, d) => d.type || (WATER.includes(d.park) ? 'water' : d.park ? 'park' : onCruise(t, d) ? 'cruise' : '');
const shipDay = (t, d) => d.ship || (d.id === t.board ? 'embark' : d.id === t.leave ? 'debark' : '');
// Days that aren't park days but can still take a park or two: all of them, except the ones spent at sea or in port.
const canAddPark = (t, d) => ['travel', 'off', 'misc'].includes(typeOf(t, d)) || (typeOf(t, d) === 'cruise' && ['embark', 'debark'].includes(shipDay(t, d)));
// Meals show on every day but a cruise day; one with a park on it shows them blank, to fill in only if you want.
const showsMeals = (t, d) => buysMeal(t, d) || parksOf(d).length > 0;
function autoTitle(t, d) {
  const i = t.days.indexOf(d), s = cruiseSpan(t), ty = typeOf(t, d);
  const base = d.park || (ty === 'cruise' && ((shipDay(t, d) === 'land' && d.port) || SHIP_DAYS[shipDay(t, d)] || (s && i > s[0] ? 'Cruise day ' + (i - s[0] + 1) : ''))) || DAY_TYPES[ty] || 'Day ' + (i + 1);
  return base + hopTail(d);
}
// Runs a change to the days, then refreshes every title that wasn't typed in.
function retitle(t, fn) { const own = new Set(t.days.filter(d => !isAuto(d)).map(d => d.id)); fn(); t.days.forEach(d => { if (!own.has(d.id)) d.title = autoTitle(t, d); }); fillHours(t); }

// Drops cruise details that no longer fit the kind of day.
function tidyCruise(t, d) {
  const on = typeOf(t, d) === 'cruise', k = on ? shipDay(t, d) : '';
  if (k !== 'land') { d.port = ''; d.tender = false; }
  if (k !== 'land' && k !== 'embark') d.aboard = '';
  if (k !== 'land' && k !== 'debark') d.ashore = '';
  if (!on) d.night = '';
}
// "7-night Western Caribbean", from the route and the dates.
const sailing = t => [t.vessel, t.route && (t.nights && !/\d+\s*-?\s*nights?\b/i.test(t.route) ? t.nights + '-night ' : '') + t.route].filter(Boolean).join(', ');
// The short version of a cruise day, for its card and headings.
const shipFacts = (t, d) => [d.port && !d.title.includes(d.port) ? d.port : '', d.ashore && (shipDay(t, d) === 'debark' ? 'Off the ship ' : 'Ashore ') + clock(d.ashore), d.aboard && 'All aboard ' + clock(d.aboard), d.tender && 'Tender port', d.night].filter(Boolean).join(', ');

// Cruise dates: puts the sailing on the trip's days and works out the nights. -1 clears it.
function setCruise(t, from, to) {
  const set = from >= 0 && to > from && to < t.days.length, was = { to: t.board, from: t.leave };
  retitle(t, () => {
    t.days.forEach((d, i) => {
      if (d.type === 'cruise') d.type = '';
      if (d.ship === 'embark' || d.ship === 'debark' || !set || i <= from || i >= to) d.ship = '';
      if (!set || i < from || i > to) return;
      if (i > from && i < to) { clearPark(d); if (!d.type || d.type === 'park' || d.type === 'water') d.type = 'cruise'; }
      else if (!d.type && !d.park) d.type = 'cruise';
    });
    t.board = set ? t.days[from].id : ''; t.leave = set ? t.days[to].id : ''; t.nights = set ? to - from : null;
    if (set) (t.parts.ride || []).forEach(x => { if (x.bus && (!x.day || x.day === was[x.bus.dir])) x.day = x.bus.dir === 'to' ? t.board : t.leave; });   // the bus goes with the ship
    t.days.forEach(d => tidyCruise(t, d));
  });
  applyRates(t);
}

// Usual meal amounts (t.rates, for the whole group). They fill in each day's meals until you change a meal on a day (auto turns off) or clear it (skip).
const DINING = { quick: ['Quick service', { b: 12, l: 20, d: 25, s: 10 }], mixed: ['Mixed', { b: 15, l: 30, d: 55, s: 12 }], table: ['Table service', { b: 28, l: 45, d: 85, s: 15 }] };   // per person, from Skipper 1.0; the form multiplies by the headcount
// Food on the ship is in the fare, so cruise days have no meals to budget.
const buysMeal = (t, d) => typeOf(t, d) !== 'cruise' && !atSea(t, d);
function applyRates(t, reset) {
  if (!t.rates) return;
  t.days.forEach((d, i) => {
    if (dateOf(t, i) < today_()) return;   // days gone by keep what they had
    if (reset) d.skip = [];
    Object.entries(MEALS).forEach(([k, m]) => {
      const x = d.items.find(x => x.meal === k), want = buysMeal(t, d) && t.rates[k] ? t.rates[k] : null, plain = x && x.x === m[0] && !wasLogged(t, x.id);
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
const expName = (t, e) => { const x = e.item && find(t, e.item); return x ? mealName(x) : e.note || (t.costs.find(c => c.id === e.cost) || {}).name || 'Other'; };
const dailyRate = t => t.rates ? sum(Object.keys(MEALS), k => t.rates[k]) : 0;
// Lightning Lane plan for a park day. Prices are for the whole group and only ever what you typed.
const PASSES = { multi: 'Multi Pass', premier: 'Premier Pass' };
const laneDay = (t, d) => { const l = [d.pass ? d.passEach : null, ...d.items.filter(x => x.kind === 'll' && x.ll !== 'missed').map(x => x.fee)].filter(x => x != null); return l.length ? sum(l, x => x) : null; };
const laneBudget = t => { const l = t.days.map(d => laneDay(t, d)).filter(x => x != null); return l.length ? sum(l, x => x) : null; };
const excBudget = t => { const l = t.days.flatMap(d => d.items).filter(x => x.kind === 'exc' && x.fee != null); return l.length ? sum(l, x => x.fee) : null; };
// Ticketed evenings such as After Hours sit on a park day and add up in Event tickets.
const eventBudget = t => { const l = t.days.flatMap(d => d.items).filter(x => x.kind === 'event' && x.fee != null); return l.length ? sum(l, x => x.fee) : null; };
const isEvent = c => c.name === 'Event tickets';
const isExc = c => c.name === 'Excursions';
// One typed amount for excursions and onboard extras. It covers the ones priced on cruise days, unless those come to more.
const excPlan = (t, c) => { const b = excBudget(t); return c.plan == null ? b : Math.max(c.plan, b || 0); };
// Transportation: rentals live in the car part, every other ride in the ride part.
const RIDES = { rental: 'Rental car', share: 'Uber or taxi', shuttle: 'Shuttle or transfer', own: 'Own car', train: 'Train', parking: 'Parking', other: 'Other' };
const isLot = x => !!x.f && x.f.type === 'parking';   // dropped off one day and picked up another, like a rental the other way round
const TRAVEL = ['flight', 'car', 'ride'];
const rideTitle = f => f.type === 'parking' ? (/parking/i.test(f.company) ? f.company : ['Parking', f.company].filter(Boolean).join(', ')) : f.type === 'rental' ? ['Rental car', f.company, f.from && f.endAt && f.from !== f.endAt ? `${f.from} to ${f.endAt}` : f.from ? 'from ' + f.from : ''].filter(Boolean).join(', ') : [f.company || RIDES[f.type], f.from && f.to ? `${f.from} to ${f.to}` : f.to ? 'to ' + f.to : f.from ? 'from ' + f.from : ''].filter(Boolean).join(', ');
const TRAVEL_COST = { 'Flights': 'flight', 'Rental car': 'car', 'Rides': 'ride', 'Parking': 'ride', 'DCL Bus': 'ride', 'Hotel': 'hotel' };
// The bookings behind a cost. Parking sits with the rides but has a cost of its own.
const linesFor = (t, c) => (t.parts[TRAVEL_COST[c.name]] || []).filter(x => TRAVEL_COST[c.name] !== 'ride' || (x.bus ? 'DCL Bus' : isLot(x) ? 'Parking' : 'Rides') === c.name);
const travelSum = (t, c) => { const l = linesFor(t, c).filter(x => x.fee != null); return l.length ? sum(l, x => x.fee) : null; };
// How many of the bookings or events behind a cost have no price, and where to price them.
// both: the price on this flight is for the round trip, so the flight back needs none.
const inRoundTrip = (t, x) => x.fee == null && !!x.f && (t.parts.flight || []).some(y => y !== x && y.both && y.fee != null && y.f && y.f.from === x.f.to && y.f.to === x.f.from);
const unpriced = (t, c) => (isEvent(c) ? t.days.flatMap(d => d.items).filter(x => x.kind === 'event') : TRAVEL_COST[c.name] ? linesFor(t, c).filter(x => !(x.f && x.f.type === 'own') && !inRoundTrip(t, x) && (TRAVEL_COST[c.name] !== 'hotel' || (x.stay && !isDvc(t, x)))) : []).filter(x => x.fee == null).length;
// DVC is one fact, whether it's switched on in the planning checklist or on a hotel. A stay marked DVC is it; with none marked,
// it's the stay around the first park day. DVC stays are paid in points, so a blank price on one isn't missing.
const WDW_PARKS = [...PARKS.wdw, ...WATER];
function wdwStay(t) {
  const at = id => t.days.findIndex(d => d.id === id), l = (t.parts.hotel || []).filter(x => x.stay && at(x.day) >= 0).sort((a, b) => at(a.day) - at(b.day));
  const own = t.dvc && l.find(x => x.dvc); if (own) return own;
  const p = t.days.findIndex(d => parksOf(d).some(x => WDW_PARKS.includes(x)));
  return p < 0 ? l[0] : l.filter(x => at(x.day) <= p && (at(x.stay.out) < 0 || at(x.stay.out) >= p)).at(-1);
}
const anyDvc = t => (t.parts.hotel || []).some(x => x.dvc);
const isDvc = (t, x) => !!t.dvc && (x.dvc || (!anyDvc(t) && wdwStay(t) === x));
// Food on the ship is in the fare, so with no other days there's nothing to budget for meals.
// Palo is the one meal to plan on a Disney ship: a price each, times however many are going (the adults, unless changed).
// t.palo is null until it's decided. Zero with no cost line means they're not going, so Money stops asking.
const paloFor = t => t.paloN ?? t.adults;
const askPalo = t => t.palo == null && !!t.parts.cruise && places(t).includes('dcl') && !t.costs.some(c => ['Palo', 'Specialty dining'].includes(c.name));
const noMeals = t => !t.days.some(d => showsMeals(t, d));
const quietMeals = t => noMeals(t) && !t.costs.some(c => c.calc === 'meals' && (costPlan(t, c) != null || costSpent(t, c)));
const notMissing = (t, c) => onPoints(t, c) || c.calc === 'palo' || (c.calc === 'meals' && noMeals(t));
const onPoints = (t, c) => c.name === 'Hotel' && !!t.dvc && costPlan(t, c) == null && (t.parts.hotel || []).filter(x => x.stay).every(x => isDvc(t, x));
const takesOver = (t, c) => TRAVEL_COST[c.name] ? (travelSum(t, c) == null ? (c.name === 'Hotel' ? 'your hotels' : 'Travel') : '') : isEvent(c) && eventBudget(t) == null ? 'your park days' : '';
// A clock time some minutes earlier: ["05:15", days earlier].
const before = (t, mins) => { const [h, m] = t.split(':').map(Number); let n = h * 60 + m - mins, back = 0; while (n < 0) { n += 1440; back++; } return [String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'), back]; };
// When to get up, leave and be at the airport for a flight.
function leavePlan(x) {
  const f = x.f; if (!f || !x.t || f.early == null) return null;
  const at = f.early, leave = at + (f.drive || 0), up = leave + (f.ready || 0);
  return [...(f.ready ? [['Wake up', ...before(x.t, up)]] : []), ...(f.drive ? [['Leave', ...before(x.t, leave)]] : []), ['At the airport', ...before(x.t, at)]];
}
const isLane = c => c.name === 'Lightning Lane';
// "United 1234, LAX to MCO"
const flightTitle = f => [[f.airline.replace(/ (Air Lines|Airlines|Airways|Air)$/, ''), f.num].filter(Boolean).join(' '), f.from && f.to ? `${f.from} to ${f.to}` : f.to ? 'to ' + f.to : f.from ? 'from ' + f.from : ''].filter(Boolean).join(', ') || 'Flight';
const mealBudget = t => { const l = t.days.flatMap(d => d.items).filter(x => x.kind === 'meal' && x.budget != null); return l.length ? sum(l, x => x.budget) : null; };
const costPlan = (t, c) => c.calc === 'tips' ? (t.nights ? t.nights * t.tip * people(t) : null)
  : c.calc === 'drinks' ? (t.nights ? t.nights * (t.drink * t.adults + t.drinkKid * t.kids) : null)
  : c.calc === 'palo' ? (t.palo == null ? null : t.palo * paloFor(t))
  : c.calc === 'meals' ? mealBudget(t) : isLane(c) ? laneBudget(t) ?? c.plan : isExc(c) ? excPlan(t, c) : isEvent(c) ? eventBudget(t) ?? c.plan : TRAVEL_COST[c.name] ? travelSum(t, c) ?? c.plan : c.plan;
// Paying ahead: part payments, what's left, and when it's due.
const paysFor = (t, c) => t.pays.filter(p => p.cost === c.id).sort((a, b) => a.on.localeCompare(b.on) || inOrder(a, b));
const isPaid = (t, c) => { const p = costPlan(t, c); return c.paid || (p != null && p > 0 && sum(paysFor(t, c), x => x.amt) >= p); };
const paidSoFar = (t, c) => c.paid ? costPlan(t, c) ?? sum(paysFor(t, c), x => x.amt) : sum(paysFor(t, c), x => x.amt);
const owed = (t, c) => isPaid(t, c) ? 0 : Math.max(0, (costPlan(t, c) || 0) - paidSoFar(t, c));
const dueText = c => { const w = dayDiff(c.due, today_()), on = fmt(c.due, { month: 'short', day: 'numeric', ...(c.due.slice(0, 4) !== today_().slice(0, 4) && { year: 'numeric' }) }); return w < 0 ? 'Overdue, was due ' + on : w === 0 ? 'Due today' : 'Due ' + on; };
const costSpent = (t, c) => sum(t.exps.filter(e => e.cost === c.id), e => e.amt);
const byTime = (a, b) => (a.t || '99').localeCompare(b.t || '99');
// Everything on one day: its own items plus any flight, hotel, cruise or car line given that day.
const dayAll = (t, d) => [
  ...d.items.map(x => ({ ...x, part: '' })),
  ...Object.keys(t.parts).flatMap(k => t.parts[k].filter(x => x.day === d.id).map(x => ({ ...x, x: x.f && x.f.type === 'rental' ? rideTitle(x.f) : x.stay ? 'Check in, ' + x.x : x.x, part: k, kind: 'travel' }))),
].sort(byTime);

// Meal amounts the group actually spent on the latest finished trip, or null.
function lastMeals(t) {
  const past = S.trips.filter(x => x.id !== t.id && endOf(x) < today_()).sort((a, b) => b.start.localeCompare(a.start));
  for (const p of past) {
    const out = {};
    Object.keys(MEALS).forEach(k => {
      const l = p.days.flatMap(d => d.items).filter(x => x.meal === k && wasLogged(p, x.id));
      if (l.length) out[k] = Math.round(sum(l, x => spentOn(p, x.id)) / l.length);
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
// Details on a flight, or on a rental or ride. Same field order every time, so sync can compare them.
const FLIGHT = { airline: '', num: '', from: '', to: '', arr: '', seat: '', conf: '', next: false, on: [], notes: '', link: '', early: null, drive: null, ready: null };
// Personal and emergency info, one record per person, under the person's id. It syncs with the trip for people who edit.
// It is never in a guest's copy, the printout or the calendar file.
const INFO = { dob: 'date', pass: '', passIss: 'date', passExp: 'date', ktn: '', dl: '', ins: '', med: '', c1: '', c1p: '', c2: '', c2p: '', note: '' };
const infoOf = (t, id) => t.info.find(p => p.id === id);
// A passport that runs out before the trip ends, or within six months after, which some countries turn away.
function passNote(t, p) {
  if (!p || !p.passExp) return ''; const end = endOf(t), w = dayDiff(p.passExp, end), on = fmt(p.passExp, { month: 'short', day: 'numeric', year: 'numeric' });
  return w < 0 ? `Passport expires before this trip ends, ${on}` : w < 183 ? `Passport expires within 6 months of this trip, ${on}. Check the entry rules` : '';
}
const STAY = { out: '', outT: '', room: '', conf: '', notes: '', link: '' };   // a hotel stay's check-out and room
const GROUND = { type: 'share', company: '', from: '', to: '', mins: null, endDay: '', endT: '', endAt: '', conf: '', notes: '', link: '' };
function cleanDetails(k, f) {
  return Object.fromEntries(Object.entries(k === 'flight' ? FLIGHT : GROUND).map(([key, d]) => { const x = f[key];
    if (key === 'arr' || key === 'endT') return [key, /^\d\d:\d\d$/.test(x) ? x : ''];
    if (key === 'type') return [key, RIDES[x] ? x : 'other'];
    return [key, d === null ? (Number.isFinite(x) ? x : null) : Array.isArray(d) ? (Array.isArray(x) ? x.map(String) : []) : typeof x === typeof d ? x : d]; }));
}
function cleanTrip(t) {   // fills gaps in saved or restored trips, and drops anything that isn't the right type
  const str = v => typeof v === 'string' ? v : '', time = v => /^\d\d:\d\d$/.test(v) ? v : '', arr = v => Array.isArray(v) ? v : [], id_ = v => str(v).replace(/[^\w-]/g, '_').slice(0, 40), n = (v, d) => Number.isFinite(v) ? v : d;
  const out = mkTrip({ id: id_(t.id) || newId(), name: str(t.name) || 'Trip', kind: KINDS[t.kind] || t.kind === 'wdw+dlr' ? t.kind : 'other', start: /^\d{4}-\d\d-\d\d$/.test(t.start) ? t.start : today_(), adults: n(t.adults, 1), kids: n(t.kids, 0), nights: n(t.nights, null), tip: n(t.tip, 16), drink: n(t.drink, 40), drinkKid: n(t.drinkKid, 0), drinksMigrated: !!t.drinksMigrated, palo: n(t.palo, null), paloN: n(t.paloN, null), names: arr(t.names).map(str).filter(Boolean).slice(0, 30), guest: /^[A-Z2-9]{16}$/.test(t.guest) ? t.guest : '' });
  // people is the list; names is just the filled-in names from it, which packing, deliveries and guests use
  out.people = arr(t.people).slice(0, 60).map((p, i) => ({ id: id_(p.id) || 'p' + i, name: str(p.name), kid: !!p.kid }));
  if (out.people.length) out.names = namesOf(out.people);
  out.info = arr(t.info).map(p => ({ id: id_(p.id), ...Object.fromEntries(Object.keys(INFO).map(k => [k, INFO[k] === 'date' ? (/^\d{4}-\d\d-\d\d$/.test(p[k]) ? p[k] : '') : str(p[k])])) })).filter(p => p.id);
  out.board = id_(t.board); out.leave = id_(t.leave);   // day ids, so they move with the trip
  ['vessel', 'route', 'home', 'room'].forEach(k => { out[k] = str(t[k]); }); out.pat = time(t.pat);
  // What the planning checklist goes by, and its ticks and skips
  out.club = ['silver', 'gold', 'plat', 'pearl'].includes(t.club) ? t.club : ''; ['conc', 'dvc', 'dvcHome', 'pkg'].forEach(k => { out[k] = !!t[k]; }); out.resort = ['y', 'n'].includes(t.resort) ? t.resort : ''; out.checkIn = id_(t.checkIn);
  out.marks = arr(t.marks).map(m => ({ id: id_(m.id), s: ['done', 'skip'].includes(m.s) ? m.s : '', on: /^\d{4}-\d\d-\d\d$/.test(m.on) ? m.on : '' })).filter(m => m.id);
  out.repack = !!t.repack;   // the packing list was cleared to pack for home
  if (t.sample) out.sample = true;
  if (/^[A-Z2-9]{16}$/.test(t.guestOf)) { out.guestOf = t.guestOf; out.me = str(t.me); out.ticks = t.ticks && typeof t.ticks === 'object' ? t.ticks : {}; }
  if (t.rates && typeof t.rates === 'object') { const each = t.rates.group ? 1 : out.adults + out.kids; out.rates = { ...Object.fromEntries(Object.keys(MEALS).map(k => [k, Number.isFinite(t.rates[k]) ? t.rates[k] * each : null])), group: true }; }   // amounts saved before this were per person
  out.days = arr(t.days).map(d => ({ ...mkDay(str(d.title)), type: DAY_TYPES[d.type] ? d.type : '', ship: SHIP_DAYS[d.ship] ? d.ship : '', port: str(d.port), ashore: time(d.ashore), aboard: time(d.aboard), tender: !!d.tender, night: str(d.night), memo: str(d.memo), eeh: !!d.eeh, eehT: time(d.eehT), eehE: time(d.eehE), skip: arr(d.skip).filter(k => MEALS[k]), pass: PASSES[d.pass] ? d.pass : '', passEach: n(d.passEach, null), hops: arr(d.hops).slice(0, 4).map(h => ({ park: str(h.park), t: time(h.t), hours: str(h.hours), checked: /^\d{4}-\d\d-\d\d$/.test(h.checked) ? h.checked : '' })), id: id_(d.id) || newId(), n: n(d.n, 0), park: str(d.park), hours: str(d.hours), checked: /^\d{4}-\d\d-\d\d$/.test(d.checked) ? d.checked : '',
    items: arr(d.items).map(x => mkItem(time(x.t), str(x.x), { n: n(x.n, 0), id: id_(x.id) || newId(), kind: str(x.kind), done: !!x.done, budget: n(x.budget, null), meal: MEALS[x.meal] ? x.meal : '', ll: str(x.ll), auto: !!x.auto, res: !!x.res, conf: str(x.conf), fee: n(x.fee, null), serve: ['q', 's'].includes(x.serve) ? x.serve : '' })) }));
  if (!out.days.length) out.days = [mkDay('Day 1')];
  Object.keys(PARTS).forEach(k => { if (t.parts && t.parts[k]) out.parts[k] = arr(t.parts[k]).map(x => mkLine(str(x.x), { n: n(x.n, 0), fee: n(x.fee, null), both: !!x.both, bus: k === 'ride' && x.bus && typeof x.bus === 'object' ? { dir: x.bus.dir === 'from' ? 'from' : 'to', n: n(x.bus.n, 1), each: n(x.bus.each, null) } : null, dvc: k === 'hotel' && !!x.dvc, view: k === 'hotel' && ['r', 'p', 't'].includes(x.view) ? x.view : '', stay: k === 'hotel' && x.stay && typeof x.stay === 'object' ? { out: id_(x.stay.out), outT: time(x.stay.outT), room: str(x.stay.room), conf: str(x.stay.conf), notes: str(x.stay.notes), link: str(x.stay.link) } : null, f: x.f && (k === 'flight' || k === 'car' || k === 'ride') ? cleanDetails(k, x.f) : null, who: str(x.who), id: id_(x.id) || newId(), ok: !!x.ok, day: id_(x.day), t: time(x.t), done: !!x.done })); });
  out.costs = arr(t.costs).map(c => mkCost(c.name === 'Merch' ? 'Souvenirs and merch' : str(c.name), { n: n(c.n, 0), id: id_(c.id) || newId(), plan: n(c.plan, null), guess: !!c.guess, paid: !!c.paid, calc: str(c.calc), due: /^\d{4}-\d\d-\d\d$/.test(c.due) ? c.due : '', memo: typeof c.memo === 'string' ? c.memo : str(c.note), onTrip: !!c.onTrip }));
  out.exps = arr(t.exps).map(e => ({ n: n(e.n, 0), id: id_(e.id) || newId(), day: id_(e.day), cost: id_(e.cost), amt: n(e.amt, 0), note: str(e.note), item: id_(e.item) }));
  out.sched = cleanSched(t.sched);   // the payment plan
  out.pays = arr(t.pays).map(p => ({ n: n(p.n, 0), id: id_(p.id) || newId(), cost: id_(p.cost), amt: n(p.amt, 0), on: /^\d{4}-\d\d-\d\d$/.test(p.on) ? p.on : '', note: str(p.note) }));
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
  if (!raw) return { v: 1, cur: '', tab: 'plan', trips: [], folk: [], eats: [], my: { ...MY } };
  try { const j = JSON.parse(raw), y = j.sync || {}; SY = /^[A-Z2-9]{16}$/.test(y.code) ? { code: y.code, shadow: y.shadow || {}, dirty: y.dirty || {}, clock: y.clock || 0, fresh: !!y.fresh } : { code: '', shadow: {}, dirty: {}, clock: y.clock || 0, fresh: false }; return { v: 1, cur: String(j.cur || ''), tab: j.tab || 'plan', trips: (j.trips || []).map(cleanTrip), folk: cleanFolk(j.folk), eats: cleanEats(j.eats), my: cleanMy(j.my) }; }
  catch (e) { try { localStorage.setItem(KEY + '-damaged', raw); } catch (_) {} return { v: 1, cur: '', tab: 'plan', trips: [], folk: [], eats: [], my: { ...MY } }; }
}
// Loads what's saved here. An older version may have received fields it couldn't show, so synced trips are read back
// from the synced copy; otherwise those fields would look blank and be sent out as cleared.
function start() {
  S = load(); if (!SY.code || SY.fresh) return;
  const shared = rebuild(SY.shadow), ids = new Set(shared.map(t => t.id)); S.trips = [...shared, ...S.trips.filter(t => !ids.has(t.id))]; S.folk = mergeFolk(); S.eats = mergeEats(); S.my = mergeMy(); settle();
}
function toast(msg, undo) {
  $('#toast span').textContent = msg; $('#toast button').hidden = !undo; $('#toast').hidden = false;
  const el = $('#toast'), up = $('#d').matches(':modal') && el.showPopover;   // an open sheet covers everything else, so lift the message above it
  if (el.showPopover && el.matches(':popover-open')) el.hidePopover();
  if (up) { el.setAttribute('popover', 'manual'); el.showPopover(); $('#d').addEventListener('close', () => el.removeAttribute('popover'), { once: true }); } else el.removeAttribute('popover');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('#toast').hidden = true; }, undo ? 6000 : 5000);
}
// Every change goes through here, so it is saved, redrawn, synced and can be undone.
function change(msg, fn) {
  prev = JSON.stringify(S); fn(trip());
  const ok = save(); draw(); if (msg && ok) toast(msg, true); else if (ok) $('#toast').hidden = true;   // an older Undo would now undo the wrong thing
}
