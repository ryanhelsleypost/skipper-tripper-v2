// DVC points for a studio at Polynesian Villas & Bungalows, night by night.
// From Disney's own 2027 and 2028 charts, checked December 24, 2026. The nightly numbers are the same in both years, but the
// dates are not: the top season follows Easter and Thanksgiving moves too, so every year needs its own list of dates.
// Friday and Saturday nights cost more. Studios in the Island Tower cost the same; only they have the theme park view.
const POLY_VIEWS = { r: 'Resort View', p: 'Preferred View', t: 'Theme Park View (Tower)' };
const POLY_RATES = {   // [Sunday to Thursday, Friday and Saturday] for seasons 1 to 7
  r: [[15, 18], [17, 20], [19, 22], [20, 23], [22, 25], [25, 28], [34, 36]],
  p: [[20, 24], [22, 24], [22, 26], [24, 27], [25, 30], [28, 32], [41, 43]],
  t: [[25, 30], [26, 30], [27, 32], [29, 33], [31, 36], [34, 39], [48, 53]],
};
const POLY_SEASONS = {   // the last night of each stretch, and its season
  2027: [['01-31', 2], ['02-15', 4], ['03-20', 6], ['03-28', 7], ['04-30', 6], ['05-14', 2], ['06-10', 3], ['08-31', 4], ['09-30', 1], ['11-23', 5], ['11-26', 6], ['11-30', 5], ['12-23', 3], ['12-31', 7]],
  2028: [['01-31', 2], ['02-15', 4], ['04-08', 6], ['04-16', 7], ['04-30', 6], ['05-14', 2], ['06-10', 3], ['08-08', 4], ['08-31', 3], ['09-30', 1], ['11-21', 5], ['11-24', 6], ['11-30', 5], ['12-23', 4], ['12-31', 7]],
};
function nightPoints(date, view) {   // null when there's no chart for that year
  const s = (POLY_SEASONS[date.slice(0, 4)] || []).find(([last]) => date.slice(5) <= last);
  return s ? POLY_RATES[view][s[1] - 1][toDate(date).getDay() >= 5 ? 1 : 0] : null;
}
const isPolyStudio = (hotel, room) => dvcName(hotel) === 'Polynesian Villas' && /studio/i.test(room || '') && !/duo/i.test(room || '');
// Points for check-in to check-out: { n, nights: [[points, how many nights], ...] }, or null if any night has no chart.
function rangePoints(from, to, view) {
  const by = []; let n = 0, d = from; if (!from || !to || to <= from || !POLY_RATES[view]) return null;
  for (; d < to; d = addDays(d, 1)) { const p = nightPoints(d, view); if (p == null) return null; n += p; const r = by.find(x => x[0] === p); r ? r[1]++ : by.push([p, 1]); }
  return { n, nights: by };
}
const stayDates = (t, day, out) => [day, out].map(id => { const i = t.days.findIndex(d => d.id === id); return i < 0 ? '' : dateOf(t, i); });
const stayPoints = (t, x) => !t.guestOf && x.stay && isDvc(t, x) && isPolyStudio(x.x, x.stay.room) && x.view ? rangePoints(...stayDates(t, x.day, x.stay.out), x.view) : null;
// A trip's points, and whether some DVC stay couldn't be worked out.
function tripPoints(t) {
  if (t.guestOf) return { n: 0, part: false };
  const l = (t.parts.hotel || []).filter(x => x.stay && isDvc(t, x)).map(x => stayPoints(t, x));
  return { n: sum(l.filter(Boolean), p => p.n), part: l.some(p => !p) };
}
// Every stay still ahead, booked or not, against the balance under Memberships.
const pointsAhead = () => sum(S.trips.filter(t => mine(t) && endOf(t) >= today_()), t => tripPoints(t).n);
function pointsLeft() { if (S.my.pts == null) return ''; const left = S.my.pts - pointsAhead(); return left < 0 ? `${plural(-left, 'point')} short of your ${S.my.pts}` : `${left} of your ${S.my.pts} points left`; }
function pointsLine(t) {
  const p = tripPoints(t); if (!p.n) return '';
  return `<button class="ptl" data-a="sheet" data-v="memberships"><b>${plural(p.n, 'DVC point')}${p.part ? ' so far' : ''}</b><span class="dim">${S.my.pts == null ? 'Add your balance' : pointsLeft() + (pointsAhead() > p.n ? ', counting your other trips' : '')}</span></button>`;
}
// Keeps the hotel form's view menu and total in step with what's picked.
function hotelPoints() {
  const f = $('#d form[data-f=hotel]'), box = $('#hview'); if (!f || !box) return;
  const v = n => (f.elements[n] || {}).value || '', on = !!(f.elements.dvc || {}).checked && isPolyStudio(v('x'), v('room')), hint = $('#hhint'); box.hidden = !on;
  // Says what's missing while there's nothing to add up yet.
  const poly = dvcName(v('x')) === 'Polynesian Villas'; hint.hidden = on || !(f.elements.dvc || {}).checked;
  hint.textContent = !v('x') ? 'Pick your DVC resort. Polynesian studios add up their points here.' : !poly ? 'Points add up here for Polynesian studios only so far.' : v('room') ? 'Points add up here for studios only so far.' : `Pick Studio${v('out') ? '' : ' and a check-out day'} to add up your DVC points.`;
  if (!on) return;
  const [a, b] = stayDates(trip(), v('day'), v('out')), at = k => rangePoints(a, b, k);
  [...f.elements.view.options].forEach(o => { if (o.value) { const p = at(o.value); o.textContent = POLY_VIEWS[o.value] + (p ? `, ${p.n}` : ''); } });
  const p = at(v('view')), all = Object.keys(POLY_VIEWS).map(at);
  $('#hpts').innerHTML = !b || b <= a ? 'Pick both dates to see the points.' : !all[0] ? 'Points are worked out for stays in 2027 and 2028, the charts Disney has out.'
    : p ? `<b>${p.n} points</b> ${p.nights.map(([n, k]) => `${plural(k, 'night')} at ${n}`).join(', ')}` : 'Pick a view to add up the points.';
}
