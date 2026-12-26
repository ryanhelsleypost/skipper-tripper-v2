// Everything behind "Add to this day", the order-of-the-day strip, and your saved places for food.

// ── Saved places for food ──
// S.eats is a list of names kept apart from trips, like your people. It syncs to people who edit and is never in guestView.
// Nothing is built in: this repo is public.
const eatFor = name => S.eats.find(p => p.id === folkId(name));
const cleanEats = l => (Array.isArray(l) ? l : []).filter(p => p && typeof p.name === 'string' && p.name.trim()).map(p => ({ id: folkId(p.name), name: p.name.trim().slice(0, 60) })).filter((p, i, a) => a.findIndex(q => q.id === p.id) === i);
const flatEats = l => Object.fromEntries(l.map(p => [`eats~A~${p.id}/name`, JSON.stringify(p.name)]));
function rebuildEats(shadow) {
  const rec = {}; Object.entries(shadow).forEach(([p, [v]]) => { if (!p.startsWith('eats~A~')) return; const [k, f] = p.split('/'); try { (rec[k] = rec[k] || {})[f] = JSON.parse(v); } catch (e) {} });
  return cleanEats(Object.values(rec).filter(o => !o._gone));
}
const mergeEats = () => { const seen = keysOf(SY.shadow); return cleanEats([...rebuildEats(SY.shadow), ...S.eats.filter(p => !seen.has('eats~A~' + p.id))]); };
const eatNames = () => S.eats.map(p => p.name).sort((a, b) => a.localeCompare(b));
const saveEat = name => { if (name.trim() && !eatFor(name) && !NOWHERE.includes(name.trim())) S.eats = cleanEats([...S.eats, { name }]); };
// Places picked on any trip, minus the ones saved.
const ateAt = () => [...new Set(S.trips.filter(mine).flatMap(t => t.days).flatMap(d => d.items).filter(x => x.meal && x.x !== MEALS[x.meal][0] && !NOWHERE.includes(x.x) && !eatFor(x.x)).map(x => x.x))].sort((a, b) => a.localeCompare(b));
const FAST = ["Chick-fil-A", "McDonald's", "Wendy's", 'Taco Bell', 'Chipotle', 'Panera Bread', 'Five Guys', 'Shake Shack', 'Subway', "Dunkin'", 'Publix deli', 'Waffle House'];
let eatsBack = null;   // the Food form that opened this list, if one did
SHEETS.eats = () => { const used = ateAt().slice(0, 20), fast = FAST.filter(n => !eatFor(n) && !used.includes(n)), chips = l => `<div class="wrap">${l.map(n => `<button type="button" class="alt" data-a="saveEat" data-v="${E(n)}">+ ${E(n)}</button>`).join('')}</div>`;
  return head('Saved places for food', `<div class="g">${S.eats.length ? `<ul>${eatNames().map(n => `<li class="it"><span class="f">${E(n)}</span><button type="button" class="txt" data-a="dropEat" data-v="${E(n)}" aria-label="Remove ${E(n)}">Remove</button></li>`).join('')}</ul>` : '<p class="dim">Save the places you go back to, then pick them on any day.</p>'}
    <form data-f="eat"><div class="grp"><label>Add a place<input id="en_" name="name" placeholder="Name" maxlength="60" autocomplete="off" required></label></div><button class="alt">Save place</button></form>
    ${used.length ? `<b class="cap">You've used before</b>${chips(used)}` : ''}${fast.length ? `<b class="cap">Fast food</b>${chips(fast)}` : ''}<button type="button" class="go" data-a="eatsDone">Done</button></div>`); };

// ── Add to this day ──
const canExc = (t, d) => typeOf(t, d) === 'cruise' || atSea(t, d);
// Parks are left out while you're at sea or in port.
SHEETS.addTo = id => {
  const t = trip(), d = t.days.find(d => d.id === id), land = canAddPark(t, d) || typeOf(t, d) !== 'cruise', park = resorts(t).length > 0 && d.hops.length < 4 && land, more = v => v + '|' + id;
  return head('Add to this day', `<div class="tiles">${park ? bigPick('addPark', id, '🎡', parksOf(d).length ? 'Another park' : 'Park', '') : ''}${canExc(t, d) ? bigPick('more', more('addExc'), '🤿', 'Excursion', '') : ''}${bigPick('more', more('food'), '🍔', 'Food', '')}${land && d !== t.days.at(-1) ? bigPick('hotel', 'new:' + id, '🏨', 'Hotel', '') : ''}${bigPick('flight', 'new:' + id, '✈️', 'Flight', '')}${bigPick('ride', '|' + id, '🚗', 'Transportation', '')}${bigPick('more', more('addItem'), '📌', 'Something else', '')}</div><button type="button" class="txt wide1" data-a="day" data-v="${E(id)}">Back</button>`);
};
const chipPick = (name, l) => radios(name, l.map(n => [n, E(n)]), null, true);
SHEETS.food = id => {
  const t = trip(), d = t.days.find(d => d.id === id), at = k => d.items.find(x => x.meal === k), named = k => { const x = at(k); return x && x.x !== MEALS[x.meal][0]; }, open = ['b', 'l', 'd', 's'].filter(k => !named(k)), k0 = open.includes('l') && !showsMeals(t, d) ? 'l' : open[0] || 's', saved = eatNames();
  const lists = placesFor(t, d, k0).filter(([l]) => l !== 'Quick' && l !== 'Saved places').map(([l, ps]) => [l, ps.map(p => [p, p])]);
  return head('Add food', `<form data-f="food" data-v="${E(id)}">${radios('meal', Object.entries(MEALS).map(([k, m]) => [k, m[0]]), k0, true)}
    <b class="cap">${saved.length ? 'Saved places' : 'Quick picks'}</b>${chipPick('fav', [...saved, ...NOWHERE.filter(q => !saved.includes(q))])}<button type="button" class="txt" data-a="eats">${saved.length ? 'Edit saved places' : 'Add saved places'}</button>
    <div class="grp"><label>Somewhere else${pickOrType('x', '', lists, { ph: 'Place name' })}</label><label class="sw"><span>Save this place for next time</span><input type="checkbox" name="keep"></label></div>
    <div class="grp"><label>Time<input type="time" name="t"></label>${stepper('Price for everyone', 'fofe', 'fee', '', { max: 9999, step: 5, money: true, blank: true })}<label class="sw"><span>Reservation booked</span><input type="checkbox" name="res"></label></div>
    <button class="go">Add food</button></form>`);
};
SHEETS.addExc = id => head('Add an excursion', `<form data-f="addExc" data-v="${E(id)}"><div class="grp"><label>What<input name="x" placeholder="e.g. Snorkeling" required maxlength="80" autocomplete="off"></label><label>Time<input type="time" name="t"></label>${stepper('Price for everyone', 'exfe', 'fee', '', { max: 9999, step: 5, money: true, blank: true })}</div><button class="go">Add excursion</button></form>`);
const IDEAS = { park: ['Rope drop', 'Fireworks', 'Parade', 'Show', 'Character meet', 'Shopping', 'Break at the hotel'], cruise: ['Deck party', 'Show', 'Character meet', 'Pool time', 'Trivia', 'Movie', 'Kids club'], '': ['Pool time', 'Shopping', 'Groceries', 'Rest', 'Laundry', 'Movie'] };
SHEETS.addItem = id => { const t = trip(), ty = typeOf(t, t.days.find(d => d.id === id));
  return head('Something else', `<form data-f="item" data-v="${E(id)}">${chipPick('q', IDEAS[ty === 'water' ? 'park' : ty] || IDEAS[''])}<div class="grp"><label>Or type it<input id="ix" name="x" placeholder="Anything" maxlength="80" autocomplete="off"></label><label>Time<input id="it" type="time" name="t"></label></div><button class="go">Add</button></form>`); };

// ── The order of the day ──
// One chip for each thing that moves the day along. Anything without a time sits where it usually falls, and shows no time.
function dayFlow(t, d, i) {
  const out = [], mins = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; }, put = (key, icon, name, time, tone) => out.push({ key: typeof key === 'string' ? mins(key) : key, icon, name, time: time || '', tone });
  const parts = dayParts(t, d, i), fl = (t.parts.flight || []).filter(x => x.day === d.id), first = parts.findIndex(p => p.tone === 'travel') <= parts.findIndex(p => p.park), sk = typeOf(t, d) === 'cruise' ? shipDay(t, d) : null;
  const prev = t.days[i - 1], late = prev ? (t.parts.flight || []).filter(x => x.day === prev.id && x.f && x.f.next) : [];
  fl.forEach(x => put(x.t || (first ? '06:00' : '20:00'), '✈️', x.f && x.f.from && x.f.to ? `${x.f.from} to ${x.f.to}` : 'Flight', x.t, 'travel'));
  late.forEach(x => put(x.f.arr || '06:00', '🛬', x.f.to ? 'Land at ' + x.f.to : 'Land', x.f.arr, 'travel'));
  // When you're on the ground, for a flight that comes before everything else.
  const morning = fl.filter(() => first), landed = Math.max(0, ...[...morning.filter(x => !(x.f && x.f.next)).map(x => (x.f && x.f.arr) || x.t), ...late.map(x => x.f.arr)].filter(Boolean).map(mins)), leaves = first ? null : Math.min(...fl.filter(x => x.t).map(x => mins(x.t)), 1200);
  if (typeOf(t, d) === 'travel' && !fl.length && !late.length) put(0, '🧳', 'Travel', '', 'travel');
  (t.parts.car || []).forEach(x => { if (x.day === d.id) put(x.t || landed || '08:00', '🚗', x.f ? 'Rental car' : x.x, x.t, 'travel'); if (x.f && x.f.endDay === d.id) put(x.f.endT || (leaves != null ? leaves - 1 : '17:00'), '🚗', 'Return the car', x.f.endT, 'travel'); });
  (t.parts.ride || []).forEach(x => { if (x.day === d.id) put(x.t || landed || '08:00', isLot(x) ? '🅿️' : '🚕', isLot(x) ? 'Park the car' : x.f && x.f.to ? 'Ride to ' + x.f.to : 'Ride', x.t, 'travel'); if (isLot(x) && x.f.endDay === d.id) put(x.f.endT || 1200, '🅿️', 'Pick up the car', x.f.endT, 'travel'); });
  (t.parts.hotel || []).forEach(x => { if (x.stay && x.stay.out === d.id) put(x.stay.outT || '11:00', '🧳', 'Check out', x.stay.outT, 'travel'); if (x.day === d.id) put(Math.max(mins(x.t || '15:00'), x.t ? 0 : landed), '🏨', x.stay ? 'Check in' : x.x, x.t, 'travel'); });
  if (sk === 'embark') put(t.pat || d.aboard || '12:00', '🚢', 'Board the ship', d.id === t.board ? t.pat : '', 'cruise'); else if (sk === 'debark') put(d.ashore || '07:30', '🚢', 'Off the ship', d.ashore, 'cruise'); else if (sk === 'land') put(d.ashore || '08:00', '⚓', d.port || 'In port', d.ashore, 'cruise'); else if (sk != null) put(0, '🚢', sk === 'sea' ? 'Day at sea' : 'On the ship', '', 'cruise');
  [d, ...d.hops].filter(p => p.park).forEach(p => put(p === d ? Math.max(mins(hourPair(d.hours)[0] || '09:00'), landed) : p.t || '14:00', WATER.includes(p.park) ? '🌊' : '🎡', p.park, p === d ? '' : p.t, toneOf(p.park)));
  if (['off', 'misc'].includes(typeOf(t, d)) && out.length) put(0, typeOf(t, d) === 'off' ? '🌴' : '🗓️', DAY_TYPES[typeOf(t, d)], '', 'none');
  d.items.forEach(x => { if (x.kind === 'event') put(x.t || '19:00', '🎟️', x.x, x.t, 'none'); else if (x.kind === 'exc') put(x.t || '10:00', '🤿', x.x, x.t, 'none'); else if (x.meal && x.x !== MEALS[x.meal][0] && (x.res || !showsMeals(t, d))) put(x.t || MEALS[x.meal][1] || '15:00', '🍽️', x.x, x.t, 'none'); else if (!x.kind && !x.meal && x.t) put(x.t, '📌', x.x, x.t, 'none'); });
  return out.map((x, n) => [x, n]).sort((a, b) => a[0].key - b[0].key || a[1] - b[1]).map(x => x[0]);
}
const flowStrip = (t, d, i) => { const l = dayFlow(t, d, i); return l.length > 1 ? `<ol class="flow" aria-label="Order of the day">${l.map(x => `<li class="tone-${x.tone}"><i aria-hidden="true">${x.icon}</i><span><b>${E(x.name)}</b>${x.time ? `<small>${clock(x.time)}</small>` : ''}</span></li>`).join('')}</ol>` : ''; };
