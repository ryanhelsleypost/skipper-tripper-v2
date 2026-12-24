// What a new hotel stay starts out as, read off the cruise, flights and trip dates already there.
// Only for a stay being added: a saved one always opens with its own dates and times. Nothing here is stored.
const toMins = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const fromMins = n => { n = Math.max(0, Math.min(1439, n)); return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`; };
const dayAt = (t, id) => t.days.findIndex(d => d.id === id);

// Where the next stay probably begins: the first night on land without one, or else where the last one ends.
function stayStart(t) {
  const n = t.days.length - 1, s = cruiseSpan(t), l = (t.parts.hotel || []).filter(x => x.stay).map(x => [dayAt(t, x.day), dayAt(t, x.stay.out)]).filter(([a, b]) => a >= 0 && b > a).sort((a, b) => a[0] - b[0]);
  for (const [from, to] of s ? [[0, s[0]], [s[1], n]] : [[0, n]]) { let at = from; l.forEach(([a, b]) => { if (a <= at && b > at) at = b; }); if (at < to) return t.days[at].id; }
  return t.days[Math.max(0, ...l.map(x => x[1]))].id;
}
// Check out: the day you board, or the flight home, or the last day; sooner if another stay takes over first.
function stayEnd(t, from) {
  const i = dayAt(t, from), s = cruiseSpan(t), n = t.days.length - 1; if (i < 0 || i >= n || (s && i >= s[0] && i < s[1])) return '';
  let end = n; if (s && i < s[0]) end = s[0];
  else { const fl = (t.parts.flight || []).map(x => dayAt(t, x.day)).filter(k => k >= 0), home = Math.max(-1, ...fl); if (home > i && fl.length > 1) end = home; }
  const next = (t.parts.hotel || []).filter(x => x.stay).map(x => dayAt(t, x.day)).filter(k => k > i && k < end); return t.days[Math.min(end, ...next)].id;
}
// Each time comes with the reason when it isn't the usual one.
function stayOutTime(t, id) {
  let at = 660, why = ''; const sooner = (m, w) => { m = Math.floor(m / 15) * 15; if (m < at) { at = m; why = w; } };
  if (id && id === t.board && t.pat) sooner(toMins(t.pat) - 90, `90 minutes before your ${clock(t.pat)} port arrival`);
  (t.parts.flight || []).filter(x => id && x.day === id && x.t).forEach(x => {   // your own leave time for the airport, if you've set one
    const go = (leavePlan(x) || []).find(([w]) => w === 'Leave'); if (go) { if (!go[2]) sooner(toMins(go[1]), 'when you planned to leave for the airport'); } else if (x.t < '13:30') sooner(toMins(x.t) - 180, `3 hours before your ${clock(x.t)} flight`);
  });
  return { at: fromMins(at), why };
}
function stayInTime(t, id) {
  const i = dayAt(t, id), lands = (t.parts.flight || []).filter(x => x.f && x.f.arr && i >= 0 && dayAt(t, x.day) + (x.f.next ? 1 : 0) === i).map(x => x.f.arr).sort().at(-1);
  return lands > '14:00' ? { at: fromMins(Math.max(900, Math.ceil((toMins(lands) + 60) / 15) * 15)), why: `${toMins(lands) < 1380 ? "an hour" : "right"} after you land at ${clock(lands)}` } : { at: '15:00', why: '' };
}
const stayWhy = (a, b) => [a.why && `Check-in is ${a.why}.`, b.why && `Check-out is ${b.why}.`].filter(Boolean).join(' ');
// Keeps a new stay's blanks in step as days are picked. Anything you set yourself is left alone.
function stayDefaults(el) {
  const f = el.form, e = f.elements; if (f.dataset.v !== 'new') return; if (['out', 't', 'outT'].includes(el.name)) el.dataset.own = 1; if (!['day', 'out', 't', 'outT'].includes(el.name)) return;
  const t = trip(), mine_ = k => e[k].dataset.own; if (el.name === 'day' && !mine_('out')) e.out.value = stayEnd(t, e.day.value);
  const a = stayInTime(t, e.day.value), b = stayOutTime(t, e.out.value); if (!mine_('t')) e.t.value = a.at; if (!mine_('outT')) e.outT.value = b.at;
  $('#hwhy').textContent = stayWhy(mine_('t') ? {} : a, mine_('outT') ? {} : b);
}

// ── Before, during and after the cruise ──
// Only when there are days on land at both ends. Worked out from the dates each time, never saved.
function legs(t) {
  const s = cruiseSpan(t), n = t.days.length - 1; if (!s || !s[0] || s[1] >= n) return [];
  return [['Pre-cruise', 0, s[0]], ['Cruise', s[0], s[1]], ['Post-cruise', s[1], n]].map(([name, from, to]) => ({ name, from, to, dates: `${fmt(dateOf(t, from), { month: 'short', day: 'numeric' })} to ${fmt(dateOf(t, to), { month: 'short', day: 'numeric' })}` }));
}
// A ride to the port belongs with the days before, and one from the port with the days after.
const legAt = (t, i) => i < 0 ? null : legs(t).find(l => l.name === 'Cruise' ? i > l.from && i < l.to : i >= l.from && i <= l.to) || null;
const legHead = l => `<h3 class="leg">${l.name}<small>${l.dates}</small></h3>`;
const legLine = t => { const l = legs(t); return l.length ? `<ul class="lgs" aria-label="Parts of the trip">${l.map(x => `<li>${x.name} <b>${plural(x.to - x.from, 'night')}</b></li>`).join('')}</ul>` : ''; };
function byLeg(t, l, card) {   // cards with a heading wherever the part of the trip changes
  let was = null; const show = legs(t).length > 0; return l.map(x => { const g = show && legAt(t, dayAt(t, x.day)), h = g && g.name !== was ? legHead(g) : ''; if (g) was = g.name; return h + card(x); }).join('');
}
