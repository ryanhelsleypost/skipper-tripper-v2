// Things that leave the app or come from outside it: the printed trip, the calendar file and the forecast.

// ── Weather, from Open-Meteo (free, no key). It is only ever sent the place and date, never anything about the trip. ──
const SKY_SPOTS = {
  wdw: [28.39, -81.56], dlr: [33.81, -117.92], 'Port Canaveral': [28.41, -80.61], 'Fort Lauderdale': [26.09, -80.12], 'Galveston': [29.31, -94.79], 'San Diego': [32.72, -117.17],
  'San Juan': [18.46, -66.11], 'Vancouver': [49.29, -123.11], 'Castaway Cay': [26.08, -77.53], 'Lookout Cay': [24.67, -76.15], 'Nassau': [25.08, -77.34], 'Cozumel': [20.51, -86.95], 'Costa Maya': [18.73, -87.7],
  'Progreso': [21.28, -89.66], 'Grand Cayman': [19.3, -81.38], 'Falmouth': [18.49, -77.65], 'Key West': [24.56, -81.8], 'St. Thomas': [18.34, -64.93], 'St. Maarten': [18.03, -63.05], 'Tortola': [18.43, -64.62],
  'Cabo San Lucas': [22.89, -109.91], 'Puerto Vallarta': [20.65, -105.23], 'Mazatlán': [23.2, -106.42], 'Ensenada': [31.86, -116.61], 'Juneau': [58.3, -134.42], 'Skagway': [59.46, -135.31], 'Ketchikan': [55.34, -131.65], 'Victoria': [48.42, -123.37],
};
const FORECAST_DAYS = 15, sky = {};   // sky: "place|date" -> {hi, lo, rain, at}, 'wait' or 'none'
function skyPlace(t, d) {
  const k = shipDay(t, d);
  if (typeOf(t, d) === 'cruise' && !parksOf(d).length) return SKY_SPOTS[k === 'land' ? d.port : k === 'embark' || k === 'debark' ? t.home : ''] ? (k === 'land' ? d.port : t.home) : '';
  return parksOf(d).some(p => PARKS.dlr.includes(p)) ? 'dlr' : resorts(t)[0] || '';
}
function skyLine(t, d, i) {
  const place = skyPlace(t, d), date = dateOf(t, i), w = dayDiff(date, today_()); if (!place || w < 0 || w > FORECAST_DAYS) return '';
  const key = place + '|' + date, s = sky[key];
  if (!s || (s.at && Date.now() - s.at > 36e5)) getSky(key, place, date);
  return s && s.at ? `<span class="dim sky">High ${s.hi}°, low ${s.lo}°${s.rain != null ? `, ${s.rain}% chance of rain` : ''} <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a></span>` : '';
}
async function getSky(key, place, date) {
  const old = sky[key]; sky[key] = old && old.at ? { ...old, at: Date.now() } : 'wait'; const [a, b] = SKY_SPOTS[place];
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${a}&longitude=${b}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&temperature_unit=fahrenheit&timezone=auto&start_date=${date}&end_date=${date}`);
    const d = (await r.json()).daily, hi = d.temperature_2m_max[0], lo = d.temperature_2m_min[0]; if (!Number.isFinite(hi) || !Number.isFinite(lo)) throw 0;
    const rain = d.precipitation_probability_max[0]; sky[key] = { hi: Math.round(hi), lo: Math.round(lo), rain: Number.isFinite(rain) ? Math.round(rain) : null, at: Date.now() };
    if (S.tab === 'today') gentleDraw();
  } catch (e) { if (sky[key] === 'wait') { sky[key] = 'none'; setTimeout(() => { delete sky[key]; }, 6e5); } }   // no forecast is fine; try again in ten minutes
}

// ── The whole trip on paper. Money stays off it, and a guest's copy has no private details to print. ──
function printTrip(t) {
  const table = (heads, rows) => rows.length ? `<table><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>` : '';
  const part = (h, body) => body ? `<h2>${h}</h2>${body}` : '', on = id => { const i = t.days.findIndex(d => d.id === id); return i < 0 ? '' : dayLabel(t, i); };
  const at = (id, time) => [on(id), time && clock(time)].filter(Boolean).join(', '), lines = k => [...(t.parts[k] || [])].sort((a, b) => t.days.findIndex(d => d.id === a.day) - t.days.findIndex(d => d.id === b.day) || byTime(a, b));
  const booked = x => x.ok ? 'Booked' : 'Not booked yet', was = filter; filter = '';
  const flights = table(['Flight', 'Leaves', 'Lands', 'Seats', 'Confirmation', ''], lines('flight').map(x => { const f = x.f || FLIGHT; return [E(x.x), E([f.from, at(x.day, x.t)].filter(Boolean).join(', ')), E([f.to, f.arr && clock(f.arr) + (f.next ? ', next day' : '')].filter(Boolean).join(', ')), E(f.seat), E(f.conf), booked(x)]; }));
  const hotels = table(['Hotel', 'Check in', 'Check out', 'Room', 'Confirmation', ''], lines('hotel').map(x => { const s = x.stay || STAY; return [E(x.x), at(x.day, x.t), at(s.out, s.outT), E(s.room), E(s.conf), booked(x)]; }));
  const rides = table(['Ride', 'Pick up', 'Return or drop off', 'Confirmation', ''], [...lines('car'), ...lines('ride')].map(x => { const f = x.f || GROUND; return [E(f.type === 'rental' || isLot(x) ? rideTitle(f) : x.x), E([f.from, at(x.day, x.t)].filter(Boolean).join(', ')), E(f.type === 'rental' || isLot(x) ? [f.endAt, at(f.endDay, f.endT)].filter(Boolean).join(', ') : f.to), E(f.conf), booked(x)]; }));
  const cruise = t.parts.cruise ? [sailing(t), t.home && 'From ' + t.home, t.room && 'Stateroom ' + t.room, t.pat && 'Arrive at ' + clock(t.pat)].filter(Boolean).map(E).join(', ') : '';
  const days = t.days.map((d, i) => { const rows = showRows(t, d).filter(x => x.kind !== 'spent'); return `<h3>${dayLabel(t, i)}, ${E(d.title)}</h3>${shipFacts(t, d) || d.memo ? `<p>${E([shipFacts(t, d), d.memo].filter(Boolean).join('. '))}</p>` : ''}${table(['Time', 'What', ''], rows.map(x => { const m = d.items.find(y => y.id === x.id); return [x.label || (x.t ? clock(x.t) : 'Any time'), E(x.x), E([x.kind === 'meal' ? mealNote(x.id ? m : x) : (x.note || '').replace(/, \$[\d,.]+$/, ''), m && m.conf && 'Conf. ' + m.conf].filter(Boolean).join(', '))]; })) || '<p>Nothing planned.</p>'}`; }).join('');
  const packing = (t.parts.pack || []).length ? `<ul class="pk">${t.parts.pack.map(x => `<li><span class="box"></span>${E(x.x)}${x.who ? ` (${E(x.who)})` : ''}</li>`).join('')}</ul>` : '';
  filter = was;
  $('#print').innerHTML = `<h1>${E(t.name)}</h1><p>${fmt(t.start, { month: 'long', day: 'numeric' })} to ${fmt(endOf(t), { month: 'long', day: 'numeric', year: 'numeric' })}${t.names.length ? '. ' + E(t.names.join(', ')) : ''}</p>${part('Flights', flights)}${part('Hotels', hotels)}${part('Cruise', cruise && `<p>${cruise}</p>`)}${part('Rides and rentals', rides)}${part('Run of show', days)}${part('Packing', packing)}${t.parts.fish && t.fish.cabins.length ? part('Fish Extender deliveries', fishTable(t, t.fish.cabins)) : ''}`;
  window.print();
}

// ── Calendar file. Times are "floating": they show as the local time wherever you are, which is how the trip is entered. ──
function calendarFile(t) {
  const esc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'), day = s => s.replace(/-/g, ''), out = [], was = filter; filter = '';
  const stampNow = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  // Lines may hold 75 bytes; longer ones carry on after a space.
  const fold = l => { const o = []; let cur = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { o.push(cur); cur = ' '; n = 1; } cur += ch; n += b; } return [...o, cur].join('\r\n'); };
  const add = (uid, title, date, time, note, end) => {
    const L = ['BEGIN:VEVENT', `UID:${t.id}-${uid}@skipper-tripper`, 'DTSTAMP:' + stampNow, 'SUMMARY:' + esc(title)];
    if (time) L.push(`DTSTART:${day(date)}T${time.replace(':', '')}00`, end ? `DTEND:${day(end[0])}T${end[1].replace(':', '')}00` : 'DURATION:PT1H'); else L.push('DTSTART;VALUE=DATE:' + day(date), 'DTEND;VALUE=DATE:' + day(addDays(date, 1)), 'TRANSP:TRANSPARENT');
    if (note) L.push('DESCRIPTION:' + esc(note)); out.push(...L, 'END:VEVENT');
  };
  t.days.forEach((d, i) => {
    const date = dateOf(t, i); add('day-' + d.id, `${d.title}`, date, '', [shipFacts(t, d), d.memo].filter(Boolean).join('\n'));
    showRows(t, d).filter(x => x.t && !['park', 'spent'].includes(x.kind)).forEach((x, n) => {
      const it = x.id && find(t, x.id), meal = it && it.meal; if (meal && it.x === MEALS[meal][0]) return;   // a plain "Lunch" isn't an appointment
      const f = it && it.f, s = it && it.stay, own = x.x === (it && it.x), fl = f && 'arr' in f && own;
      if (f && 'arr' in f && /^Land/.test(x.x)) return;                                                     // the flight itself covers its landing
      const end = fl && f.arr && (f.next || f.arr > x.t) ? [f.next ? addDays(date, 1) : date, f.arr] : null;
      add((x.id || d.id) + '-' + n + '-' + x.x.replace(/\W+/g, '').slice(0, 20), x.x, date, x.t, [x.kind === 'meal' ? mealNote(it) : (x.note || '').replace(/, \$[\d,.]+$/, ''), fl && f.arr && 'Lands ' + clock(f.arr) + (f.next ? ', next day' : ''), fl && f.seat && 'Seats ' + f.seat, ((f && f.conf) || (s && s.conf) || (it && it.conf)) && 'Confirmation ' + ((f && f.conf) || (s && s.conf) || it.conf)].filter(Boolean).join('\n'), end);
    });
  });
  if (!t.guestOf) t.costs.filter(c => c.due && !c.onTrip && !isPaid(t, c)).forEach(c => add('due-' + c.id, 'Pay for ' + c.name, c.due, '', owed(t, c) ? $c(owed(t, c)) + ' left to pay' : ''));
  filter = was;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Skipper Tripper//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + esc(t.name), ...out, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
async function saveFile(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
