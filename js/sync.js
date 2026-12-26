// Sync and guest access, over Firebase's plain web address (no library).
//
// Editors share one code and see every trip. A trip is broken into small records (a day, a meal, an expense...)
// and every field carries its own time stamp, so two phones only collide if they change the same field; the later one wins.
// Guests get a separate copy of one trip with all money left out. They can only send back ticks for packing and deliveries.
const DB = 'https://heath-19fe4-default-rtdb.firebaseio.com/ledgers/';

const FIELDS_OF = {
  T: ['name', 'kind', 'start', 'adults', 'kids', 'nights', 'tip', 'drinksMigrated', 'drink', 'drinkKid', 'palo', 'paloN', 'rates', 'people', 'names', 'guest', 'board', 'leave', 'repack', 'vessel', 'route', 'home', 'room', 'pat', 'club', 'conc', 'dvc', 'dvcHome', 'resort', 'pkg', 'checkIn'],
  M: ['s', 'on'],
  H: ['name', 'kid', 'dob', 'pass', 'passIss', 'passExp', 'ktn', 'dl', 'ins', 'med', 'c1', 'c1p', 'c2', 'c2p', 'note'],   // one of your people, under "folk" and not a trip; never in guestView
  U: ['club', 'dvc', 'resort', 'pts'],                                           // memberships, one record under "me"
  // M is a planning checklist row ticked or skipped
  A: ['name'],                                                                  // a saved place for food, under "eats" and not a trip; never in guestView
  P: ['on'],                                                                    // part of the trip switched on
  D: ['title', 'type', 'skip', 'pass', 'passEach', 'hops', 'ship', 'port', 'ashore', 'aboard', 'tender', 'night', 'memo', 'eeh', 'eehT', 'eehE', 'park', 'hours', 'checked', 'n'],
  I: ['day', 't', 'x', 'kind', 'done', 'budget', 'meal', 'll', 'auto', 'res', 'conf', 'fee', 'serve', 'n'],
  L: ['part', 'x', 'ok', 'day', 't', 'done', 'who', 'f', 'fee', 'both', 'stay', 'dvc', 'view', 'bus', 'n'],          // a flight, hotel, packing... line
  C: ['name', 'plan', 'guess', 'paid', 'calc', 'onTrip', 'memo', 'due', 'n'],
  Y: ['cost', 'amt', 'on', 'note', 'n'],                                          // a payment toward a cost
  S: ['name', 'amt', 'on', 'until', 'cost', 'cov', 'paid', 'note', 'set', 'n'],   // a row of the payment plan; never in guestView
  X: ['dob', 'pass', 'passIss', 'passExp', 'ktn', 'dl', 'ins', 'med', 'c1', 'c1p', 'c2', 'c2p', 'note'],   // a person's documents; never in guestView
  E: ['day', 'cost', 'amt', 'note', 'item', 'n'],
  G: ['name', 'who', 'n'], F: ['group', 'x', 'qty', 'done', 'n'],
  B: ['group', 'room', 'spot', 'family', 'celebrating', 'notes', 'done', 'people', 'more', 'n'],
};
// SY is saved together with the trips. shadow: "record/field" -> [json value, stamp]. dirty: paths still to send.
let SY = { code: '', shadow: {}, dirty: {}, clock: 0, fresh: false };
let lastKeys = new Set(), syncState = 'off', stream = null, tickStreams = {}, ready = false, sending = false, sendTimer, viewTimer, hiddenAt = 0, waitingDraw = false;
const stamp = () => (SY.clock = Math.max(Date.now(), SY.clock + 1));
const mine = t => !t.guestOf && !t.sample;

let seq = 0;
const ordered = x => { if (!x.n) x.n = seq = Math.max(Date.now(), seq + 1); return x; };
const inOrder = (a, b) => (a.n || 0) - (b.n || 0) || (a.id < b.id ? -1 : 1);

function flatten(trips) {
  const out = {};
  const put = (t, type, id, o) => { const k = `${t.id}~${type}~${id}`; FIELDS_OF[type].forEach(f => { out[k + '/' + f] = JSON.stringify(o[f] ?? null); }); };
  trips.filter(mine).forEach(t => {
    put(t, 'T', 't', t);
    t.days.forEach(d => { put(t, 'D', d.id, ordered(d)); d.items.forEach(x => put(t, 'I', x.id, { ...ordered(x), day: d.id })); });
    Object.keys(t.parts).forEach(k => { put(t, 'P', k, { on: 1 }); t.parts[k].forEach(x => put(t, 'L', x.id, { ...ordered(x), part: k })); });
    t.costs.forEach(c => put(t, 'C', c.id, ordered(c))); t.exps.forEach(e => put(t, 'E', e.id, ordered(e))); t.pays.forEach(p => put(t, 'Y', p.id, ordered(p))); t.sched.forEach(p => put(t, 'S', p.id, ordered(p))); t.info.forEach(p => put(t, 'X', p.id, p)); t.marks.forEach(m => put(t, 'M', m.id, m));
    t.fish.groups.forEach(g => { put(t, 'G', g.id, ordered(g)); g.gifts.forEach(x => put(t, 'F', x.id, { ...ordered(x), group: g.id })); });
    t.fish.cabins.forEach(c => put(t, 'B', c.id, cabinRec(ordered(c))));
  });
  return out;
}
const keysOf = flat => new Set(Object.keys(flat).map(p => p.split('/')[0]));

function rebuild(shadow) {
  const rec = {};
  Object.entries(shadow).forEach(([p, [v]]) => { const [k, f] = p.split('/'); try { (rec[k] = rec[k] || {})[f] = JSON.parse(v); } catch (e) {} });
  const by = {};
  Object.entries(rec).forEach(([k, o]) => { if (o._gone) return; const [tid, type, id] = k.split('~'); if (!FIELDS_OF[type]) return; ((by[tid] = by[tid] || {})[type] = by[tid][type] || []).push({ ...o, id }); });
  return Object.entries(by).filter(([, b]) => b.T && b.D).map(([tid, b]) => {   // half-arrived trips wait
    Object.values(b).forEach(l => l.sort(inOrder));
    const list = k => b[k] || [], last = b.D.at(-1).id, dayOk = id => b.D.some(d => d.id === id);
    const parts = {}; list('P').filter(p => p.on).forEach(p => { parts[p.id] = list('L').filter(x => x.part === p.id).map(x => ({ ...x, day: dayOk(x.day) ? x.day : '' })); });
    return cleanTrip({ ...b.T[0], id: tid, parts,
      days: b.D.map(d => ({ ...d, items: list('I').filter(x => x.day === d.id || (d.id === last && !dayOk(x.day))) })),
      costs: list('C'), pays: list('Y'), sched: list('S'), info: list('X'), marks: list('M'), exps: list('E').map(e => ({ ...e, day: dayOk(e.day) ? e.day : last })),
      fish: { groups: list('G').map(g => ({ ...g, gifts: list('F').filter(x => x.group === g.id) })), cabins: list('B') } });
  });
}

// Where reading the shared copy gave a different value than it holds (say, a detail only a newer version understands),
// that is this version tidying up, not an edit. It's remembered so it isn't sent back over the original.
let tidied = {};
function settle() { tidied = {}; Object.entries(flatAll()).forEach(([p, v]) => { const s = SY.shadow[p]; if (s && s[0] !== v) tidied[p] = v; }); }

// Called on every save: works out which fields changed here and queues them.
function noteLocal() {
  const flat = flatAll(), keys = keysOf(flat);
  if (!SY.code || SY.fresh) { lastKeys = keys; return; }   // just joined: wait to see what's shared before sending anything
  const set = (p, v) => { SY.shadow[p] = [v, stamp()]; SY.dirty[p] = 1; delete tidied[p]; };
  // A field a newer version added is blank here only because this phone hasn't heard about it yet, not because someone
  // cleared it. Sending that blank would wipe what another phone wrote, so it's left out until there's something in it.
  const known = keysOf(SY.shadow), blank = v => ['null', '""', 'false', '[]', '{}'].includes(v);
  Object.entries(flat).forEach(([p, v]) => { const s = SY.shadow[p]; if (s ? s[0] !== v && tidied[p] !== v : !(blank(v) && known.has(p.split('/')[0]))) set(p, v); });
  lastKeys.forEach(k => { if (!keys.has(k)) set(k + '/_gone', '1'); });
  keys.forEach(k => { const g = SY.shadow[k + '/_gone']; if (g && g[0] === '1') set(k + '/_gone', '0'); });   // brought back by Undo
  lastKeys = keys;
  if (Object.keys(SY.dirty).length) soon();
}

// Takes in values from the shared copy. Returns true if anything here changed.
function takeIn(path, data) {
  let hit = false;
  const leaf = (p, s) => {
    let v; try { v = JSON.parse(s); } catch (e) { return; }
    if (!Array.isArray(v) || typeof v[0] !== 'string' || !Number.isFinite(v[1]) || !/^[\w-]+~[A-Z]~[\w-]+\/\w+$/.test(p)) return;
    const have = SY.shadow[p];
    if (!have || v[1] > have[1] || (v[1] === have[1] && v[0] > have[0])) { hit = hit || !have || have[0] !== v[0]; SY.shadow[p] = v; delete SY.dirty[p]; SY.clock = Math.max(SY.clock, Math.min(v[1], Date.now() + 6e4)); }
    else if (v[1] < have[1] || v[0] !== have[0]) SY.dirty[p] = 1;   // ours is newer: send it again
  };
  const walk = (p, d) => { if (typeof d === 'string') leaf(p.join('/'), d); else if (d && typeof d === 'object') Object.entries(d).forEach(([k, x]) => walk([...p, ...k.split('/')], x)); };
  walk(path.split('/').filter(Boolean), data);
  return hit;
}
function applyShared(first) {
  const keep = S.trips.filter(t => !mine(t));
  if (first && SY.fresh) {   // just joined: what's shared wins; trips only this phone has are added to it
    const known = new Set(Object.keys(SY.shadow).map(p => p.split('~')[0]));
    keep.push(...S.trips.filter(t => mine(t) && !known.has(t.id))); SY.fresh = false;
  }
  const shared = rebuild(SY.shadow), ids = new Set(shared.map(t => t.id));
  S.trips = [...shared, ...keep.filter(t => !ids.has(t.id))];
  if (!S.trips.some(t => t.id === S.cur)) S.cur = (S.trips[0] || {}).id || '';
  S.folk = mergeFolk(); S.eats = mergeEats(); S.my = mergeMy(); settle(); lastKeys = keysOf({ ...flatten(shared), ...flatFolk(rebuildFolk(SY.shadow)), ...flatEats(rebuildEats(SY.shadow)) }); prev = null;   // Undo would also undo the other phone's change
  if (!$('#toast button').hidden) $('#toast').hidden = true;
  save(); gentleDraw();
}
// Don't redraw under someone's fingers.
function gentleDraw() {
  const el = document.activeElement;
  if (el && el.closest && el.closest('main form') && /INPUT|SELECT|TEXTAREA/.test(el.tagName) && el.type !== 'radio') { waitingDraw = true; return; }
  waitingDraw = false; draw();
}
document.addEventListener('focusout', () => setTimeout(() => { if (waitingDraw && !(document.activeElement && document.activeElement.closest('main form'))) gentleDraw(); }, 300));

function setSync(s) { syncState = s; showSync(); }
// The words in Trips and in Share and sync, and the dot on the Trips button: green in sync, amber when not yet.
function showSync() {
  document.querySelectorAll('.syncline').forEach(el => { el.textContent = syncText(); el.dataset.s = syncState; });
  const b = $('#trb'), on = !!SY.code; b.className = !on ? '' : syncState === 'ok' && !Object.keys(SY.dirty).length ? 'ins' : 'outs'; on ? b.setAttribute('aria-label', 'Trips. ' + syncText()) : b.removeAttribute('aria-label');
}
const syncText = () => ({ off: '', connecting: 'Connecting', ok: Object.keys(SY.dirty).length ? 'Sending changes' : 'In sync', offline: Object.keys(SY.dirty).length ? 'Offline. Changes are saved here and will be sent later' : 'Offline', denied: "The database turned this phone away, so nothing is syncing" })[syncState];

// Opens a live connection; Firebase sends the whole thing first, then each change.
function listen(path, onData, onState) {
  const es = new EventSource(DB + path + '.json');
  const got = e => { try { const m = JSON.parse(e.data); onData(m.path, m.data); } catch (x) { console.error(x); } };
  es.addEventListener('put', got); es.addEventListener('patch', got);
  es.addEventListener('cancel', () => { es.close(); onState('denied'); });
  es.onerror = async () => {
    if (es.readyState !== 2) return onState('offline');
    onState('offline');
    try { const r = await fetch(DB + path + '.json?shallow=true'); if (r.status === 401 || r.status === 403) onState('denied'); } catch (e) {}
  };
  return es;
}
function connect() {
  if (stream) stream.close(); stream = null; ready = false; Object.values(tickStreams).forEach(s => s.close()); tickStreams = {};
  Object.values(guestStreams).forEach(s => s.close()); guestStreams = {};
  S.trips.filter(t => t.guestOf).forEach(watchAsGuest);
  if (!SY.code) return setSync('off');
  setSync('connecting');
  stream = listen('st2e-' + SY.code + '/r', (path, data) => {
    const first = !ready, hit = takeIn(path, data); ready = true; setSync('ok');
    if (hit || (first && SY.fresh)) applyShared(first); else save();
    if (foldAll()) { prev = null; save(); gentleDraw(); }
    if (first) { watchTicks(); soon(50); gatherFolk(); }
  }, s => { if (s !== 'ok') ready = false; setSync(s); });
}
function soon(ms = 700) { showSync(); clearTimeout(sendTimer); sendTimer = setTimeout(send, ms); }
async function send() {
  const paths = Object.keys(SY.dirty).sort((a, b) => b.endsWith('/drinksMigrated') - a.endsWith('/drinksMigrated')).slice(0, 400);
  if (!SY.code || !ready || sending || !paths.length) return;
  sending = true; const code = SY.code, body = {}; paths.forEach(p => { if (SY.shadow[p]) body[p] = JSON.stringify(SY.shadow[p]); });
  try {
    const r = await fetch(DB + 'st2e-' + code + '/r.json?print=silent', { method: 'PATCH', body: JSON.stringify(body) });
    if (!r.ok) { setSync(r.status === 401 || r.status === 403 ? 'denied' : 'offline'); throw 0; }
    if (code === SY.code) paths.forEach(p => { if (!SY.shadow[p] || body[p] === JSON.stringify(SY.shadow[p])) delete SY.dirty[p]; });
    store(); sending = false; setSync('ok'); publishSoon(); if (Object.keys(SY.dirty).length) soon(50); else watchTicks();
  } catch (e) { sending = false; if (syncState === 'ok') setSync('offline'); soon(15000); }
}

// ── Codes ──
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => LETTERS[b % LETTERS.length]).join('');
const showCode = (kind, c) => kind + '-' + c.match(/.{4}/g).join('-');
const readCode = s => { const m = /([EG])-?((?:[A-Z2-9]-?){16})\s*$/.exec(String(s || '').toUpperCase().trim()); return m ? { kind: m[1], code: m[2].replace(/-/g, '') } : null; };
const appUrl = () => location.origin + location.pathname;

function startSharing(code) {
  SY = { code: code || newCode(), shadow: {}, dirty: {}, clock: SY.clock, fresh: true };
  if (!code) SY.fresh = false;            // nothing shared yet: everything here goes up
  save(); connect();
}
function stopSharing() { SY = { code: '', shadow: {}, dirty: {}, clock: SY.clock, fresh: false }; save(); connect(); }

// ── Guests: the owner's side ──
// Everything a guest may see. No costs, expenses, budgets or cruise rates ever go in here.
function guestView(t) {
  const u = (type, id, f) => ((SY.shadow[`${t.id}~${type}~${id}/${f}`] || [])[1]) || 0, parts = {};
  Object.keys(t.parts).forEach(k => { parts[k] = t.parts[k].map(x => ({ id: x.id, x: x.x, ok: x.ok, day: x.day, t: x.t, done: x.done, who: x.who, f: x.f ? { ...x.f, conf: '', seat: '', notes: '', link: '' } : null, stay: x.stay ? { out: x.stay.out, outT: x.stay.outT } : null, n: x.n, u: u('L', x.id, 'ok') })); });
  return { id: t.id, name: t.name, kind: t.kind, start: t.start, adults: t.adults, kids: t.kids, names: t.names, parts, board: t.board, vessel: t.vessel, route: t.route, home: t.home, pat: t.pat,
    days: t.days.map(d => ({ id: d.id, title: d.title, park: d.park, hours: d.hours, checked: d.checked, hops: d.hops, ship: shipDay(t, d), port: d.port, ashore: d.ashore, aboard: d.aboard, tender: d.tender, night: d.night, eeh: d.eeh, eehT: d.eehT, eehE: d.eehE, n: d.n, items: d.items.map(({ id, t, x, kind, done, meal, ll, res, n }) => ({ id, t, x, kind, done, meal, ll, res, n })) })),
    fish: { groups: t.fish.groups.map(g => ({ id: g.id, name: g.name, who: g.who, n: g.n, gifts: g.gifts })), cabins: t.fish.cabins.map(c => ({ ...c, u: u('B', c.id, 'done') })) } };
}
function publishSoon() { clearTimeout(viewTimer); viewTimer = setTimeout(publish, 400); }
async function publish() {
  for (const t of S.trips.filter(t => mine(t) && t.guest)) {
    const body = JSON.stringify(JSON.stringify(guestView(t)));
    if (published[t.guest] === body) continue;
    try { const r = await fetch(DB + 'st2g-' + t.guest + '/view.json?print=silent', { method: 'PUT', body }); if (r.ok) published[t.guest] = body; } catch (e) {}
  }
}
const published = {};
function watchTicks() {
  S.trips.filter(t => mine(t) && t.guest && endOf(t) >= addDays(today_(), -3) && !tickStreams[t.guest]).forEach(t => {
    const tid = t.id; tickStreams[t.guest] = listen('st2g-' + t.guest + '/ticks', (path, data) => {
      const all = path === '/' ? data || {} : { [path.slice(1)]: data }; let hit = false; const T = S.trips.find(x => x.id === tid); if (!T) return;
      Object.entries(all).forEach(([id, s]) => {
        let v; try { v = JSON.parse(s); } catch (e) { return; } if (!Array.isArray(v)) return;
        const pack = (T.parts.pack || []).some(x => x.id === id), cab = T.fish.cabins.some(c => c.id === id); if (!pack && !cab) return;
        const p = `${tid}~${pack ? 'L' : 'B'}~${id}/${pack ? 'ok' : 'done'}`, u = Math.min(+v[1] || 0, Date.now() + 6e4), have = SY.shadow[p];
        if (!have || u > have[1]) { if (!have || have[0] !== String(!!v[0])) hit = true; SY.shadow[p] = [String(!!v[0]), u]; SY.dirty[p] = 1; }
      });
      if (hit) { applyShared(); soon(); } publishSoon();
    }, () => {});
  });
}
async function endGuests(t) { const c = t.guest; change('Guest access ended', t => { t.guest = ''; }); if (tickStreams[c]) { tickStreams[c].close(); delete tickStreams[c]; } try { await fetch(DB + 'st2g-' + c + '.json?print=silent', { method: 'DELETE' }); } catch (e) { toast("Couldn't reach the guest copy to remove it. Try again when you're online."); change('', t => { t.guest = c; }); } }

// ── Guests: the guest's side ──
let guestStreams = {};
const asGuest = () => { const t = trip(); return !!(t && t.guestOf); };
function watchAsGuest(t) {
  const code = t.guestOf;
  guestStreams[code] = listen('st2g-' + code + '/view', (path, data) => {
    const i = S.trips.findIndex(x => x.guestOf === code); if (i < 0) return;
    if (typeof data !== 'string') { if (S.trips[i].days.length) toast('The owner ended guest access to this trip. This is the last copy.'); return; }
    S.trips[i] = guestTrip(code, data, S.trips[i]); sendTicks(code); save(); gentleDraw();
  }, () => {});
}
function guestTrip(code, json, old) {
  const v = JSON.parse(json), t = cleanTrip(v); t.costs = []; t.exps = []; t.guestOf = code; t.me = old ? old.me : ''; t.ticks = (old && old.ticks) || {};
  const seen = {}; (v.parts && v.parts.pack || []).forEach(x => { seen[x.id] = x.u; }); (v.fish.cabins || []).forEach(c => { seen[c.id] = c.u; });
  Object.keys(t.ticks).forEach(id => { if (!(id in seen) || seen[id] >= t.ticks[id][1]) delete t.ticks[id]; });   // the owner has it
  (t.parts.pack || []).forEach(x => { if (t.ticks[x.id]) x.ok = t.ticks[x.id][0]; }); t.fish.cabins.forEach(c => { if (t.ticks[c.id]) c.done = t.ticks[c.id][0]; });
  return t;
}
async function joinAsGuest(code) {
  const r = await fetch(DB + 'st2g-' + code + '/view.json'), json = r.ok ? await r.json() : null;
  if (typeof json !== 'string') throw new Error('none');
  const t = guestTrip(code, json, S.trips.find(x => x.guestOf === code));
  S.trips = [...S.trips.filter(x => x.id !== t.id || mine(x)), t].filter((x, i, l) => x === t || x.id !== t.id);
  S.cur = t.id; S.tab = 'today'; save(); connect(); return t;
}
function guestTick(id, on) { const t = trip(); t.ticks[id] = [on, stamp()]; const x = (t.parts.pack || []).find(x => x.id === id), c = t.fish.cabins.find(c => c.id === id); if (x) x.ok = on; if (c) c.done = on; save(); draw(); sendTicks(t.guestOf); }
async function sendTicks(code) {
  const t = S.trips.find(t => t.guestOf === code); if (!t || !Object.keys(t.ticks).length) return;
  const body = {}; Object.entries(t.ticks).forEach(([id, v]) => { body[id] = JSON.stringify(v); });
  try { await fetch(DB + 'st2g-' + code + '/ticks.json?print=silent', { method: 'PATCH', body: JSON.stringify(body) }); } catch (e) { setTimeout(() => sendTicks(code), 15000); }
}

addEventListener('online', connect);
document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (Date.now() - hiddenAt > 20000 && (SY.code || S.trips.some(t => t.guestOf))) connect(); });
