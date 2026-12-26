// Disney Cruise Line's own bus between Orlando and the ship, and folding the old drinks calculator into Excursions.

// ── DCL Bus ──
// Each direction is its own booking in Travel, so it shows on its own day and either one can stand alone. What makes it a bus is
// `bus: { dir, n, each }` on the line, a field of its own; the price is riders times the rate, saved as an ordinary price.
// The rate is what Disney quoted for Port Canaveral in 2026 (checked December 2026). Other ports start with no rate.
const BUS = 'DCL Bus', BUS_RATE = 45;
const busLines = t => (t.parts.ride || []).filter(x => x.bus);
const canBus = t => places(t).includes('dcl') && !!cruiseSpan(t);
const fromCanaveral = t => !t.home || /canaveral/i.test(t.home);
// Everyone on the trip except children who'll be under 3 when you sail, where a birthday is filled in.
function busRiders(t) {
  const sail = dateOf(t, cruiseSpan(t)[0]), tot = infoPeople(t).filter(p => { const b = (infoOf(t, p.id) || {}).dob; return b && addYears(b, 3) > sail; }).length;
  return Math.max(1, people(t) - tot);
}
const addYears = (s, n) => (+s.slice(0, 4) + n) + s.slice(4);
const GIFT = 'It goes on your cruise reservation, so Disney gift cards can pay for it, including any you bought at 5% off.';
SHEETS.bus = () => {
  const t = trip(), l = busLines(t), s = cruiseSpan(t), to = l.find(x => x.bus.dir === 'to'), back = l.find(x => x.bus.dir === 'from'), one = l[0], n = t.days.length - 1, wdw = resorts(t).includes('wdw'), port = fromCanaveral(t), car = t.parts.car || [];
  const way = one && l.length === 1 ? one.bus.dir : 'round', ends = [['Hotel', port ? 'Disney World hotel' : 'Hotel'], [port ? 'MCO' : 'Airport', port ? 'Orlando airport' : 'Airport']], hotel = (x, k, land) => x ? x.f[k] : wdw && land ? 'Hotel' : ends[1][0];
  const spot = (name, on) => `<select name="${name}">${[...ends, ...(on && !ends.some(e => e[0] === on) ? [[on, on]] : [])].map(([v, x]) => `<option value="${E(v)}" ${v === on ? 'selected' : ''}>${E(x)}</option>`).join('')}</select>`;
  return head(BUS, `<form data-f="bus">${radios('way', [['round', 'Round trip'], ['to', 'To the ship'], ['from', 'From the ship']], way)}
    <div class="grp" id="bto"><label>To the ship from${spot('from', hotel(to, 'from', s[0] > 0))}</label><label>Pickup, ${dayLabel(t, s[0])}<input type="time" name="tTo" value="${to ? to.t : ''}"></label></div>
    <div class="grp" id="bfrom"><label>From the ship to${spot('to', hotel(back, 'to', s[1] < n))}</label><label>Leaves, ${dayLabel(t, s[1])}<input type="time" name="tFrom" value="${back ? back.t : ''}"></label></div>
    <div class="grp">${stepper('Riders<small>Ages 3 and up</small>', 'bn', 'n', one ? one.bus.n : busRiders(t), { min: 1, max: 30 })}${stepper('Each person, each way', 'be', 'each', one ? one.bus.each : port ? BUS_RATE : '', { max: 999, step: 5, money: true, blank: true })}</div>
    <p style="text-align:center" role="status"><b id="btot"></b></p>
    <p class="dim">${port ? 'It was $45 each way, $90 round trip, for ages 3 and up in 2026.' : "The app's 2026 price is for Port Canaveral only, so add the one Disney gives you."} ${GIFT}</p><p class="dim">With this bus, Disney picks your port arrival time.</p>
    <div class="grp"><label class="sw"><span>Booked</span><input type="checkbox" name="ok" ${one && l.every(x => x.ok) ? 'checked' : ''}></label><label>Confirmation<input name="conf" value="${E(one ? one.f.conf : '')}" placeholder="Optional" maxlength="30" autocapitalize="characters" autocomplete="off"></label></div>
    ${car.length ? `<b class="cap">${car.length > 1 ? `You also have ${car.length} rental cars` : 'You also have a rental car'}</b>${radios('car', [['keep', 'Keep both'], ['swap', car.length > 1 ? 'Replace the cars' : 'Replace the car']], 'keep')}` : ''}
    <button class="go">Save</button>${one ? '<button type="button" class="txt" data-a="noBus">Remove the bus</button>' : ''}</form>`);
};
function busTotal() {
  const f = $('#d form[data-f=bus]'); if (!f) return; const way = f.elements.way.value, n = num(f.elements.n.value) || 0, e = num(f.elements.each.value);
  $('#bto').hidden = way === 'from'; $('#bfrom').hidden = way === 'to'; $('#btot').textContent = e == null || !n ? '' : `${plural(n, 'rider')} × ${$c(e)}${way === 'round' ? ' × 2 ways' : ''} = ${$c(n * e * (way === 'round' ? 2 : 1))}`;
}
// Takes a cost and its unpaid payments off a trip once its bookings are gone. Money already paid on it stays put.
function dropCost(t, name, paid) {
  const c = t.costs.find(c => c.name === name); if (!c) return 0; const had = t.sched.filter(p => p.cost === c.id && !p.paid).length; t.sched = t.sched.filter(p => p.cost !== c.id || p.paid);
  if (paid || t.exps.some(e => e.cost === c.id)) { c.plan = paid || null; return had; }
  t.costs = t.costs.filter(x => x !== c); t.sched.forEach(p => { if (p.cost === c.id) p.cost = ''; }); return had;
}
const paidOn = (t, name) => { const c = t.costs.find(c => c.name === name); return c ? paidSoFar(t, c) : 0; };
function saveBus(o) {
  const t0 = trip(), swap = o.car === 'swap', paid = swap ? paidOn(t0, 'Rental car') : 0, car = t0.costs.find(c => c.name === 'Rental car'), rows = swap && car ? t0.sched.filter(p => p.cost === car.id && !p.paid).length : 0;
  change(`DCL Bus saved${swap ? `. Rental car removed${rows ? `, with ${plural(rows, 'unpaid payment')}` : ''}${paid ? `. The ${$c(paid)} you paid on it is still in Money` : ''}` : ''}`, t => {
    const dirs = o.way === 'round' ? ['to', 'from'] : [o.way], n = num(o.n) || 1, each = num(o.each); t.parts.ride = t.parts.ride || [];
    t.parts.ride = t.parts.ride.filter(x => !x.bus || dirs.includes(x.bus.dir));
    dirs.forEach(dir => {
      let x = t.parts.ride.find(x => x.bus && x.bus.dir === dir); if (!x) t.parts.ride.push(x = mkLine('', { day: dir === 'to' ? t.board : t.leave }));
      const f = { ...GROUND, ...(x.f || {}), type: 'shuttle', company: BUS, from: dir === 'to' ? o.from : 'Cruise port', to: dir === 'to' ? 'Cruise port' : o.to, conf: (o.conf || '').trim() };
      Object.assign(x, { f, x: rideTitle(f), t: dir === 'to' ? o.tTo : o.tFrom, ok: !!o.ok, fee: each == null ? null : Math.round(n * each * 100) / 100, bus: { dir, n, each } });
    });
    if (!t.costs.some(c => c.name === BUS)) t.costs.push(mkCost(BUS));
    if (swap) { delete t.parts.car; dropCost(t, 'Rental car', paid); }
  }); finish();
}
ACT.bus = () => { from(); open_('bus'); };
ACT.noBus = () => { change('DCL Bus removed', t => { const paid = paidOn(t, BUS); t.parts.ride = t.parts.ride.filter(x => !x.bus); if (!t.parts.ride.length) delete t.parts.ride; dropCost(t, BUS, paid); }); finish(); };
FORM.bus = o => saveBus(o);

// ── The drinks calculator that used to be here ──
// Its amount moves into Excursions, once for each trip. Two phones can both do this safely: they start from the same shared trip and write
// the same answer, and `drinksMigrated` goes out ahead of everything else (see send), so a phone that has the flag never adds it again.
// A synced phone waits until it has heard from the shared copy. Returns true if the trip changed.
function foldDrinks(t) {
  if (t.guestOf) return false;
  const l = t.costs.filter(c => c.calc === 'drinks'), exc = t.costs.find(isExc), into = (a, b) => { t.exps.forEach(e => { if (e.cost === a.id) e.cost = b.id; }); t.sched.forEach(p => { if (p.cost === a.id) p.cost = b.id; }); if (a.memo) b.memo = [b.memo, a.memo].filter(Boolean).join('. ').slice(0, 500); t.costs = t.costs.filter(c => c !== a); };
  if (t.drinksMigrated) { if (!l.length) return false; l.forEach(c => { if (exc) into(c, exc); else { c.name = 'Excursions'; c.calc = ''; } }); return true; }   // an older version put the line back
  const priced = excBudget(t), cents = n => Math.round(n * 100) / 100;
  if (exc && priced != null) exc.plan = null;   // prices on the cruise days were what counted, so a typed amount was already being ignored
  l.forEach((c, i) => {
    const amt = i ? 0 : cents(costPlan(t, c) || 0);
    if (!amt && !c.memo && ![...t.exps, ...t.pays, ...t.sched].some(e => e.cost === c.id)) { t.costs = t.costs.filter(x => x !== c); return; }
    if (!c.onTrip || (exc && !exc.onTrip)) { Object.assign(c, { name: 'Onboard extras', calc: '', plan: amt || null }); return; }   // one of them is being paid ahead: keep that money where it is
    if (!exc) { Object.assign(c, { name: 'Excursions', calc: '', plan: amt || null }); return; }   // the same line, renamed, so two phones can't each make one
    if (amt) exc.plan = cents((priced ?? exc.plan ?? 0) + amt); into(c, exc);
  });
  t.drink = t.drinkKid = 0; t.drinksMigrated = true; return true;
}
const foldAll = () => S.trips.map(foldDrinks).some(Boolean);
// Under the amount on Excursions: what it's for, and the ones already priced on cruise days.
function excNote(t) {
  const b = excBudget(t), l = t.days.flatMap((d, i) => d.items.filter(x => x.kind === 'exc' && x.fee != null).map(x => [x, d, i]));
  return `<p class="dim">Excursions & onboard extras.${b != null ? ` Your cruise days add up to ${$c(b)}. This amount covers them, and if they come to more, Money uses the higher number.` : ''}</p>${l.map(([x, d, i]) => `<button type="button" class="txt" data-a="day" data-v="${E(d.id)}">${E(x.x)}, ${dayLabel(t, i)}, ${$c(x.fee)}</button>`).join('')}`;
}
