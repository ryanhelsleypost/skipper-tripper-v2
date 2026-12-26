// Moving one thing to another day, and swapping two days. Nothing else on the trip shifts along with it.
// Everything here only changes fields that already sync: an item's or booking's day, and a day's own details.
let moveAsk = null, moved = '';   // a meal waiting on "swap or replace", and what was just moved
// Said in the sheet with its own Undo, since a phone can't tap the usual message while a sheet is open.
const moveAs = (msg, fn) => { moved = msg; change('', fn); };
const movedBar = () => `${moved && prev ? `<div class="grp mvd" role="status"><div><span class="f">${E(moved)}</span><button type="button" class="txt" data-a="undo">Undo</button></div></div>` : ''}`;
const dayNum = (t, id) => t.days.findIndex(d => d.id === id);
const dayName = (t, d) => dayLabel(t, t.days.indexOf(d));
const plainMeal = x => x.x === MEALS[x.meal][0];
const placedMeal = (d, k, not) => d.items.find(x => x.meal === k && x !== not && !plainMeal(x));
const laneRides = p => Object.values(LANES[p] || {}).flat();

// What's on a day that can move: [key, icon, name, time, booked].
function movable(t, d) {
  const out = [], put = (key, icon, name, time = '', set = false) => out.push({ key, icon, name, time, set }), mark = x => dayFlowIcon(x);
  [d, ...d.hops].forEach((p, n) => p.park && put('park:' + n, WATER.includes(p.park) ? '🌊' : '🎡', p.park, n ? p.t : ''));
  (t.parts.flight || []).filter(x => x.day === d.id).forEach(x => put('line:' + x.id, '✈️', x.f && x.f.from && x.f.to ? `${x.f.from} to ${x.f.to}` : x.x, x.t, x.ok));
  [...(t.parts.car || []), ...(t.parts.ride || [])].forEach(x => { const two = x.f && (x.f.type === 'rental' || isLot(x)), name = x.f ? (isLot(x) ? 'Park the car' : two ? 'Rental car pickup' : rideTitle(x.f)) : x.x;
    if (x.day === d.id) put('line:' + x.id, isLot(x) ? '🅿️' : '🚗', name, x.t, x.ok); if (two && x.f.endDay === d.id) put('end:' + x.id, isLot(x) ? '🅿️' : '🚗', isLot(x) ? 'Pick up the car' : 'Return the rental car', x.f.endT, x.ok); });
  (t.parts.hotel || []).forEach(x => { if (x.day === d.id) put('line:' + x.id, '🏨', x.stay ? 'Check in, ' + x.x : x.x, x.t, x.ok); if (x.stay && x.stay.out === d.id) put('out:' + x.id, '🏨', 'Check out, ' + x.x, x.stay.outT, x.ok); });
  (t.parts.cruise || []).filter(x => x.day === d.id).forEach(x => put('line:' + x.id, '🚢', x.x, x.t, x.ok));
  d.items.filter(x => x.kind !== 'll' && (!x.meal || !plainMeal(x) || x.res)).sort(byTime).forEach(x => put('item:' + x.id, mark(x), x.meal ? `${MEALS[x.meal][0]}, ${x.x}` : x.x, x.t, x.res));
  return out;
}
const dayFlowIcon = x => x.kind === 'event' ? '🎟️' : x.kind === 'exc' ? '🤿' : x.meal ? '🍽️' : '📌';

// Days a thing can go to. Leaves out ones that make no sense, such as a park at sea or a return before the pickup.
function moveDays(t, d, key) {
  const [k, id] = key.split(':'), x = k === 'park' ? null : find(t, id), i = v => dayNum(t, v);
  return t.days.filter(to => {
    if (to === d) return false; const n = t.days.indexOf(to);
    if (k === 'park') return (canAddPark(t, to) || typeOf(t, to) !== 'cruise') && !parksOf(to).includes([d, ...d.hops][id].park) && to.hops.length < 4;
    if (k === 'end') return i(x.day) < 0 || n >= i(x.day);
    if (k === 'out') return i(x.day) < 0 || n > i(x.day);
    if (k === 'line') return x.stay ? i(x.stay.out) < 0 || n < i(x.stay.out) : !(x.f && x.f.endDay) || n <= i(x.f.endDay);
    if (x.kind === 'exc') return canExc(t, to);
    if (x.kind === 'event') return !to.items.some(y => y.kind === 'event');   // a day shows one ticketed event
    return true;
  });
}
SHEETS.move = id => {
  const t = trip(), d = t.days.find(d => d.id === id), l = movable(t, d), opt = x => `<option value="${E(x.id)}">${dayName(t, x)}${parksOf(x).length ? ', ' + E(parksOf(x).map(p => SHORT[p] || p).join(' and ')) : ''}</option>`;
  const ask = moveAsk && moveAsk.from === id ? moveAsk : null, mine_ = ask && find(t, ask.id), to = ask && t.days.find(x => x.id === ask.to), other = to && mine_ && placedMeal(to, mine_.meal, mine_);
  if (other) return head('Move one thing', `<div class="g"><p><b>${MEALS[mine_.meal][0]} on ${dayName(t, to)} is already ${E(other.x)}.</b> What should happen to it?</p><button class="go" data-a="moveMeal" data-v="swap">Trade places</button><button class="alt" data-a="moveMeal" data-v="replace">Replace ${E(other.x)}</button><button class="txt" data-a="moveMeal" data-v="">Leave both alone</button></div>`);
  return head('Move one thing', `<div class="g">${movedBar()}${l.length ? `<div class="grp mvs">${l.map(x => { const ds = moveDays(t, d, x.key); return `<label><i aria-hidden="true">${x.icon}</i><span class="f">${E(x.name)}${x.time ? `<small>${clock(x.time)}</small>` : ''}</span>${ds.length ? `<select data-c="move" data-k="${E(x.key)}" aria-label="Move ${E(x.name)} to"><option value="">Move to</option>${ds.map(opt).join('')}</select>` : '<span class="dim">No other day fits</span>'}</label>`; }).join('')}</div>${l.some(x => x.key.startsWith('park')) ? '<p class="dim">A park takes its Lightning Lane with it. Meals stay on this day.</p>' : ''}` : '<p class="dim">Nothing on this day to move yet.</p>'}<button type="button" class="txt wide1" data-a="day" data-v="${E(id)}">Back</button></div>`);
};

// ── Moving ──
const withSpending = (t, x, to) => t.exps.forEach(e => { if (e.item === x.id) e.day = to.id; });
function carryItem(t, x, from, to) { from.items = from.items.filter(y => y !== x); to.items.push(x); withSpending(t, x, to); }
// A meal with no place picked gives way, and anything logged against it follows the one arriving.
function carryMeal(t, x, from, to) {
  const plain = to.items.find(y => y.meal === x.meal && y !== x); if (plain) { t.exps.forEach(e => { if (e.item === plain.id) e.item = x.id; }); to.items = to.items.filter(y => y !== plain); }
  carryItem(t, x, from, to); to.skip = to.skip.filter(k => k !== x.meal);
}
// With its first park gone, a day's next park becomes the main one. With none left it's an open day again.
function firstPark(d) {
  const h = d.hops.shift(); d.park = h ? h.park : ''; d.hours = h ? h.hours : ''; d.checked = h ? h.checked : ''; d.type = !h ? '' : WATER.includes(h.park) ? 'water' : 'park';
}
function movePark(t, from, n, to) {
  const p = n ? from.hops[n - 1] : from, name = p.park, time = n ? p.t : '', rides = laneRides(name);
  retitle(t, () => {
    if (n) from.hops.splice(n - 1, 1); else firstPark(from);
    // Hours belong to the date, so confirmed ones don't come along; the usual ones for the new date fill in.
    const ty = typeOf(t, to); if ((!ty || ty === 'park' || ty === 'water') && !to.park) { to.park = name; to.hours = to.checked = ''; to.type = WATER.includes(name) ? 'water' : 'park'; } else to.hops.push({ park: name, t: time || '14:00', hours: '', checked: '' });
  });
  const lanes = parksOf(from).some(q => LANES[q]); from.items.filter(x => x.kind === 'll' && (rides.includes(x.x) || !lanes)).forEach(x => carryItem(t, x, from, to));
  if (!lanes) { if (!to.pass && from.pass && LANES[name]) { to.pass = from.pass; to.passEach = from.passEach; } from.pass = ''; from.passEach = null; }
  if (!hasEvening(t, from) && from.eeh) { if (!to.eeh && hasEvening(t, to)) ['eeh', 'eehT', 'eehE'].forEach(k => { to[k] = from[k]; }); from.eeh = false; from.eehT = from.eehE = ''; }
}
// After a flight or ride changes days: a Travel day with no travel left stops being one, and a blank day that gets a flight becomes one.
function travelKinds(t, from, to, flight) {
  const i = t.days.indexOf(from), left = TRAVEL.some(k => (t.parts[k] || []).some(x => x.day === from?.id || (x.f && x.f.endDay && x.f.endDay === from?.id))) || (t.parts.flight || []).some(x => x.f && x.f.next && i > 0 && x.day === t.days[i - 1].id);
  retitle(t, () => { if (from && from !== to && from.type === 'travel' && !left) firstPark(from); if (to && flight && !typeOf(t, to)) to.type = 'travel'; }); applyRates(t);
}
function moveIt(t, key, from, to) {
  const [k, id] = key.split(':');
  if (k === 'park') movePark(t, from, +id, to);
  else if (k === 'item') { const x = find(t, id); x.meal ? carryMeal(t, x, from, to) : carryItem(t, x, from, to); }
  else { const x = find(t, id); if (k === 'line') x.day = to.id; else if (k === 'end') x.f = { ...x.f, endDay: to.id }; else x.stay = { ...x.stay, out: to.id }; if (TRAVEL.some(p => (t.parts[p] || []).includes(x))) travelKinds(t, from, to, (t.parts.flight || []).includes(x)); }
  applyRates(t);
}
CHANGE.move = el => {
  const t = trip(), from = t.days.find(d => d.id === sheet[1]), to = t.days.find(d => d.id === el.value), x = movable(t, from).find(x => x.key === el.dataset.k); if (!to || !x) return;
  const it = x.key.startsWith('item:') && find(t, x.key.slice(5)); if (it && it.meal && placedMeal(to, it.meal, it)) { moveAsk = { id: it.id, from: from.id, to: to.id }; setTimeout(again); return; }
  moveAs(`Moved ${x.name} to ${dayName(t, to)}${x.set ? ". Change the real booking too" : ''}`, t => moveIt(t, x.key, t.days.find(d => d.id === from.id), t.days.find(d => d.id === to.id))); setTimeout(again);
};
ACT.moveMeal = b => {
  const a = moveAsk; moveAsk = null; if (!a || !b.v) return again(); const t = trip(), x = find(t, a.id), from = t.days.find(d => d.id === a.from), to = t.days.find(d => d.id === a.to), y = placedMeal(to, x.meal, x);
  moveAs(b.v === 'swap' ? `Traded ${x.x} and ${y.x}` : `Moved ${x.x} to ${dayName(t, to)}`, t => {
    to.items = to.items.filter(z => z !== y);
    if (b.v === 'swap') { from.items.push(y); withSpending(t, y, from); } else t.exps.forEach(e => { if (e.item === y.id) { e.item = ''; e.note = e.note || y.x; } });
    carryMeal(t, x, from, to); applyRates(t);
  }); again();
};

// ── Swapping two days ──
// The plans trade places: parks, Lightning Lane, meals, events and notes. Flights, cars and hotels belong to their dates and stay,
// and so does a day being a Travel day. Cruise days never take part. With nothing on the other day, a swap is simply a move.
const canSwap = (t, d) => typeOf(t, d) !== 'cruise' && !atSea(t, d);
const pinned = (t, d) => typeOf(t, d) === 'travel';
const hasPlan = (t, d) => parksOf(d).length > 0 || ['off', 'misc'].includes(d.type) || !!d.memo || (!isAuto(d) && !pinned(t, d)) || d.items.some(x => !x.meal || !plainMeal(x) || x.res);
const DAY_OWN = ['pass', 'passEach', 'eeh', 'eehT', 'eehE', 'memo', 'skip', 'items'];
function swapDays(t, a, b) {
  const get = d => ({ pin: pinned(t, d), type: d.type, title: isAuto(d) ? '' : d.title, parks: [d, ...d.hops].filter(p => p.park).map(p => ({ park: p.park, t: p === d ? '' : p.t })), main: !!d.park }), p = get(a), q = get(b);
  const stay = (p.pin && p.title) || (q.pin && q.title);   // a Travel day with a name of its own keeps it, and then the other day does too
  const lay = (d, me, it) => {
    clearPark(d); const l = it.parks.map(x => ({ ...x, hours: '', checked: '' }));   // hours belong to the date, so the usual ones fill back in
    if (me.pin) d.hops = l; else if (it.pin || it.main) { const [x, ...rest] = l; d.park = x ? x.park : ''; d.hops = rest; d.type = it.pin ? (x ? (WATER.includes(x.park) ? 'water' : 'park') : '') : it.type; } else { d.type = it.type; d.hops = l; }
    d.title = stay ? me.title : it.title;
  };
  DAY_OWN.forEach(k => { [a[k], b[k]] = [b[k], a[k]]; }); lay(a, p, q); lay(b, q, p);
  [a, b].forEach(d => { d.items.forEach(x => withSpending(t, x, d)); if (!d.title) d.title = autoTitle(t, d); }); fillHours(t); applyRates(t);
}
// What has a real date on it and would need changing with Disney or the restaurant.
const dated = d => d.items.filter(x => x.res || x.kind === 'event' || x.ll === 'got').map(x => x.x);
function swapSays(t, a, b) {
  const l = [...new Set([...dated(a), ...dated(b)])], some = l.length > 3 ? `${l.slice(0, 2).join(', ')} and ${l.length - 2} more` : l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0];
  return (hasPlan(t, b) ? `Swapped ${dayName(t, a)} and ${dayName(t, b)}` : `Moved ${dayName(t, a)} to ${dayName(t, b)}`) + (l.length ? `. Remember to rebook ${some}` : '');
}
SHEETS.swap = id => {
  const t = trip(), d = t.days.find(d => d.id === id), here = hasPlan(t, d), l = t.days.filter(x => x !== d && canSwap(t, x) && (here || hasPlan(t, x)));
  return head('Swap ' + dayName(t, d), `<div class="g">${movedBar()}<p class="dim">Parks, Lightning Lane, meals, events and notes trade places. Flights, cars and hotels stay put.</p>${l.map(x => `<button type="button" class="pickbig swd tone-${parksOf(x).length ? toneOf(parksOf(x)[0]) : 'none'}" data-a="swapWith" data-v="${E(id)}|${E(x.id)}"><span class="f"><b>${dayName(t, x)}</b><small>${E(parksOf(x).join(' and ') || (hasPlan(t, x) ? x.title : 'Nothing planned'))}</small></span><em>${here && hasPlan(t, x) ? 'Swap' : here ? 'Move here' : 'Bring here'}</em></button>`).join('') || '<p>No other day to swap with yet.</p>'}<button type="button" class="txt wide1" data-a="day" data-v="${E(id)}">Back</button></div>`);
};
ACT.swapWith = b => {
  const t = trip(), [a, c] = b.v.split('|').map(id => t.days.find(d => d.id === id)); if (!a || !c || !canSwap(t, a) || !canSwap(t, c)) return;
  moveAs(hasPlan(t, a) ? swapSays(t, a, c) : swapSays(t, c, a), t => swapDays(t, a, c)); again(); $('#d').scrollTop = 0;
};

// ── Dragging a day on the calendar, on a computer ──
// Only the grip in a tile's corner drags, so a click anywhere still opens the day. A phone has the button inside the day instead.
let dragDay = '';
const canDrag = (t, d) => !asGuest() && isWide() && canSwap(t, d) && hasPlan(t, d);
const dayTile = el => { const li = el.closest && el.closest('.cal .days li'), b = li && li.querySelector('[data-a=day]'); return b ? [li, trip().days.find(d => d.id === b.dataset.v)] : []; };
const noTarget = () => document.querySelectorAll('.cal .drop').forEach(x => { x.classList.remove('drop'); x.querySelector('.dropl')?.remove(); });
const dragOver = () => { dragDay = ''; noTarget(); $('.cal')?.classList.remove('dragging'); document.querySelectorAll('.cal .nodrop,.cal .lifted').forEach(x => x.classList.remove('nodrop', 'lifted')); };
document.addEventListener('dragstart', e => {
  if (!e.target.matches || !e.target.matches('.grip')) return; const [li, d] = dayTile(e.target), t = trip(); if (!d) return;
  dragDay = d.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dayName(t, d)); const r = li.getBoundingClientRect(); e.dataTransfer.setDragImage(li, e.clientX - r.left, e.clientY - r.top);
  setTimeout(() => { if (!dragDay) return; $('.cal').classList.add('dragging'); li.classList.add('lifted'); document.querySelectorAll('.cal .days li').forEach(x => { const o = dayTile(x)[1]; if (o && !canSwap(t, o)) x.classList.add('nodrop'); }); });
});
document.addEventListener('dragover', e => {
  if (!dragDay) return; const [li, d] = dayTile(e.target), t = trip(); if (!d || d.id === dragDay || !canSwap(t, d)) { noTarget(); return; }
  e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (li.classList.contains('drop')) return;
  noTarget(); li.classList.add('drop'); li.insertAdjacentHTML('beforeend', `<span class="dropl">${hasPlan(t, d) ? 'Swap with' : 'Move to'} ${dayName(t, d)}</span>`);
});
document.addEventListener('drop', e => {
  if (!dragDay) return; e.preventDefault(); const t = trip(), a = t.days.find(d => d.id === dragDay), b = dayTile(e.target)[1]; dragOver(); if (!a || !b || a === b || !canSwap(t, a) || !canSwap(t, b)) return;
  change(swapSays(t, a, b), t => swapDays(t, a, b));
});
document.addEventListener('dragend', dragOver); document.addEventListener('pointerdown', () => { if (dragDay) dragOver(); });
