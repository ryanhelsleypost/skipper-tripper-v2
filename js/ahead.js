// The planning checklist: booking windows and deadlines worked out from the trip's dates. For editors only.
// Rules checked December 2026 against Disney's own pages. If Disney changes one, change it here.
// Ticks and skips are kept by id (t.marks), so never rename an id; the wording can change freely.
const CLUB = { '': ['First-time', 75, 30], silver: ['Silver', 90, 33], gold: ['Gold', 105, 35], plat: ['Platinum', 120, 38], pearl: ['Pearl', 123, 40] };   // name, days before sailing for activities, and for online check-in
const CONCIERGE = [130, 40];
const WDW_SITE = 'https://disneyworld.disney.go.com/', DCL_SITE = 'https://disneycruise.disney.go.com/', DVC_SITE = 'https://disneyvacationclub.disney.go.com/';

// The moment a window opens, given Eastern time. Disney goes by Eastern whatever phone you're on.
function eastern(day, hm) {
  const [y, m, d] = day.split('-').map(Number), [h, n] = hm.split(':').map(Number);
  for (const off of [4, 5]) { const at = new Date(Date.UTC(y, m - 1, d, h + off, n)); if (+new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' }).format(at) === h) return at; }
  return new Date(Date.UTC(y, m - 1, d, h + 5, n));
}
// Calendar months back. A day that month doesn't have becomes its last day.
function monthsBack(s, n) {
  const [y, m, d] = s.split('-').map(Number), last = new Date(y, m - n, 0).getDate(), day = Math.min(d, last);
  return [iso(new Date(y, m - 1 - n, day)), day < d];
}
const markOf = (t, id) => (t.marks.find(m => m.id === id) || {}).s || '';
function setMark(t, id, s) { const m = t.marks.find(m => m.id === id); const on = s ? today_() : ''; if (m) Object.assign(m, { s, on }); else t.marks.push({ id, s, on }); }

// The day Walt Disney World starts: the one picked, else the hotel's check-in, else the first park day.
function wdwIn(t) {
  const at = id => t.days.findIndex(d => d.id === id), picked = at(t.checkIn), s = wdwStay(t);
  return picked >= 0 ? picked : s ? at(s.day) : Math.max(0, t.days.findIndex(d => parksOf(d).some(x => WDW_PARKS.includes(x))));
}
const onProperty = t => t.resort ? t.resort === 'y' : t.dvc || !!wdwStay(t);

// Every milestone for the trip, soonest first.
// kind: open = a booking window; due = a payment, overdue once missed; last = the last day for something, simply gone afterwards; todo = best done by then.
function ahead(t) {
  if (t.guestOf) return [];
  const out = [], add = (id, kind, name, date, o) => out.push({ id, kind, name, date, time: '', note: '', until: t.start, ...o });
  const now = new Date(), today = today_(), wdw = resorts(t).includes('wdw'), span = places(t).includes('dcl') && cruiseSpan(t), end = endOf(t);
  const cost = n => t.costs.find(c => c.name === n), site = href => ({ href });
  if (t.parts.cruise || t.kind === 'other' || t.kind === 'dcl') {
    const l = infoPeople(t).map(p => infoOf(t, p.id)), set = l.filter(p => p && p.passExp), bad = set.filter(p => passNote(t, p)).length;
    add('passport', 'todo', 'Check passports', monthsBack(t.start, 6)[0], { a: 'sheet', v: 'info', auto: l.length > 0 && l.length >= people(t) && set.length === l.length && !bad && 'Everyone\'s is good for this trip',
      note: bad ? `${plural(bad, 'passport')} on file ${bad === 1 ? 'expires' : 'expire'} too soon` : (t.kind === 'other' ? 'If you\'re leaving the country. ' : '') + 'Best if good for 6 months after the trip.' });
  }
  const fl = t.parts.flight || [], fd = fl.map(x => t.days.findIndex(d => d.id === x.day)).filter(i => i >= 0), back = fd.length ? dateOf(t, Math.max(...fd)) : end;
  if (fl.length || !(t.parts.car || []).concat(t.parts.ride || []).length) add('flights', 'open', 'Flights home go on sale', addDays(back, -331), { a: 'tab', v: 'travel', auto: fl.length > 0 && fl.every(x => x.ok) && 'Flights booked', note: `American and Delta. United opens ${fmt(addDays(back, -337), { month: 'short', day: 'numeric' })}. Southwest opens in batches.` });
  if (wdw) {
    const at = dateOf(t, wdwIn(t)), home = onProperty(t), hotel = cost('Hotel'), firstPark = t.days.findIndex(d => parksOf(d).some(x => PARKS.wdw.includes(x)));
    if (t.dvc) {
      const n = t.dvcHome ? 11 : 7, [d, short] = monthsBack(at, n);
      add(t.dvcHome ? 'dvchome' : 'dvcany', 'open', (t.parts.hotel || []).some(x => x.stay && x.ok && isDvc(t, x)) ? 'DVC stay' : t.dvcHome ? 'Book DVC at your home resort' : 'Book DVC at any resort', d, { time: '08:00', until: at, ...site(DVC_SITE), auto: (x => x && 'Booked: ' + x.x)((t.parts.hotel || []).find(x => x.stay && x.ok && isDvc(t, x))), note: `${n} months before check-in, up to 7 nights at once. Phones open at 9:00 AM ET.${short ? ' Confirm the date on the DVC site.' : ''}` });
      add('dvccancel', 'last', 'Last day to change or cancel DVC', addDays(at, -31), { ...site(DVC_SITE), note: 'After this, points go into a Holding Account.' });
    }
    add('dining', 'open', 'Disney World dining', addDays(at, -60), { time: '06:00', until: end, ...site(WDW_SITE + 'dining/'), note: home ? 'Book your whole stay, up to 10 nights. Tours and extras open too.' : 'For your first day. Each later day opens a day later.' });
    if (t.pkg) add('wdwpay', 'due', 'Disney World package final payment', (hotel && hotel.due) || addDays(at, -30), { until: at, a: hotel ? 'cost' : 'tab', v: hotel ? hotel.id : 'money', inMoney: !!(hotel && hotel.due), auto: hotel && isPaid(t, hotel) && 'Paid', note: 'Also the last day to cancel for a full refund.' });
    if (home) {
      add('wdwin', 'todo', 'Disney World online check-in', addDays(at, -7), { lead: 23, until: at, ...site(WDW_SITE), note: 'Any time before you arrive; Disney suggests a week ahead.' });
      if (!t.dvc && !t.pkg) add('roomcancel', 'last', 'Last day to cancel the hotel free', addDays(at, -8), { a: 'part', v: 'hotel', note: 'For a room booked on its own. Later costs one night.' });
      const mail = addDays(at, -11), byMail = today <= mail;
      add('band', 'last', byMail ? 'Order MagicBand+ to your home' : 'Order MagicBand+ to the hotel', byMail ? mail : addDays(at, -6), { ...site(WDW_SITE), note: byMail ? 'Optional. After this they go to your hotel\'s front desk.' : 'Optional. Last day to order before you arrive.' });
    }
    const lane = home ? at : firstPark >= 0 ? dateOf(t, firstPark) : at;
    add('lanes', 'open', 'Lightning Lane', addDays(lane, home ? -7 : -3), { time: '07:00', until: end, ...site(WDW_SITE + 'lightning-lane-passes/'), note: home ? 'Buy for your whole stay, up to 14 days.' : 'Three days before your ticket starts.' });
  }
  if (span) {
    const sail = dateOf(t, span[0]), nights = span[1] - span[0], fare = cost('Cruise fare'), pay = (fare && fare.due) || addDays(sail, nights >= 6 ? -120 : -90), paid = !!fare && isPaid(t, fare);
    const club = CLUB[t.club], act = addDays(sail, -(t.conc ? CONCIERGE[0] : club[1])), who = t.conc ? 'Concierge' : club[0];
    add('cruisepay', 'due', 'Cruise final payment', pay, { until: sail, a: fare ? 'cost' : 'part', v: fare ? fare.id : 'cruise', inMoney: !!(fare && fare.due), auto: paid && 'Paid', note: fare && fare.due ? '' : `${nights >= 6 ? 120 : 90} days before sailing. Confirm on your booking.` });
    add('cruiseact', 'open', 'Cruise activities', act, { time: '00:00', until: sail, ...site(DCL_SITE), note: `Excursions, Palo, spa. ${who} date.${t.conc ? ' Email your requests at midnight or call from 8:00 AM ET.' : ''}${!paid && act <= pay ? ' You must be paid in full first, so pay before your final payment is due.' : !paid ? ' Must be paid in full.' : ''}` });
    if (t.vessel !== 'Disney Adventure') add('royal', 'open', 'Royal Gathering tickets', addDays(sail, -30), { time: '00:00', until: sail, ...site(DCL_SITE), note: 'Free princess meet and greet. Goes fast.' });
    add('cruisein', 'open', 'Cruise online check-in', addDays(sail, -(t.conc ? CONCIERGE[1] : club[2])), { time: '00:01', until: addDays(sail, -1), ...site(DCL_SITE), note: `Pick your port arrival time. ${who} date. Finish by the day before you sail.` });
  }
  const bag = t.parts.pack || [];
  add('pack', 'todo', 'Packing', addDays(t.start, -14), { a: t.parts.pack ? 'part' : 'sheet', v: t.parts.pack ? 'pack' : 'parts', auto: bag.length > 0 && bag.every(x => x.ok) && 'All packed', note: bag.length ? `${bag.filter(x => x.ok).length} of ${bag.length} packed` : 'No list yet' });
  return out.map(m => {
    const at = m.time ? eastern(m.date, m.time) : null, day = at ? iso(at) : m.date, w = dayDiff(day, today), mark = markOf(t, m.id), on = (t.marks.find(x => x.id === m.id) || {}).on;   // midnight Eastern is the evening before out west
    const come = at ? now >= at : m.kind === 'last' || m.kind === 'due' ? w < 0 : w <= 0;
    const state = mark === 'skip' ? 'skip' : mark === 'done' || m.auto ? 'done' : !come ? 'ahead' : m.kind === 'last' || today > m.until ? 'past' : m.kind === 'due' ? 'late' : 'now';
    return { ...m, at, day, w, state, on: mark ? on : '' };
  }).sort((a, b) => a.day.localeCompare(b.day) || (a.at || 0) - (b.at || 0));
}
const aheadDate = m => {   // with the year, unless today, the date and the trip all share one
  const o = { weekday: 'short', month: 'short', day: 'numeric', ...((m.date.slice(0, 4) !== today_().slice(0, 4) || m.date.slice(0, 4) !== trip().start.slice(0, 4)) && { year: 'numeric' }) };
  if (!m.at) return fmt(m.date, o);
  const west = f => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', ...f }).format(m.at), eve = +west({ day: 'numeric' }) !== toDate(m.date).getDate();
  return `${fmt(m.date, o)}, ` + `${clock(m.time)} ET (${eve ? west({ weekday: 'short' }) + ' ' : ''}${west({ hour: 'numeric', minute: '2-digit' })} PT)`.replace(/ (?!\()/g, '\u00a0');
};
const inDays = m => m.state === 'late' ? 'Overdue' : m.state === 'now' ? (m.kind === 'open' ? 'Open now' : 'Do it now') : m.w <= 0 ? 'Today' : m.w === 1 ? 'Tomorrow' : 'In ' + m.w + ' days';
const isLeft = m => ['ahead', 'now', 'late'].includes(m.state);

// The few that belong in To do right now. Packing and payments with a date in Money are already there.
const aheadSoon = t => endOf(t) < today_() ? [] : ahead(t).filter(m => isLeft(m) && m.id !== 'pack' && !(m.id === 'passport' && t.kind === 'other' && !t.parts.cruise) && !m.inMoney && (m.kind === 'open' ? m.w <= 14 && m.w >= -7 : m.w <= (m.lead ?? (m.kind === 'due' ? 30 : 14))));

function aheadButton(t) {   // the way in, in the header on every screen; put away once the trip starts on Today
  const b = $('#cl'), on = !!t && !t.guestOf && endOf(t) >= today_() && !(S.tab === 'today' && liveDay(t) >= 0); b.hidden = !on; if (!on) return;
  const n = ahead(t).filter(m => isLeft(m) && m.w <= 30).length; b.innerHTML = `<span aria-hidden="true">✅</span> Planning checklist${n ? ` <small>${n} coming up</small>` : ''}`;
}

// The countdown in the header on big screens: today, the next few big dates, then the trip. Evenly spaced, not to scale.
const BIG = { dvchome: 'Book DVC', dvcany: 'Book DVC', flights: 'Flights on sale', cruisepay: 'Pay for cruise', wdwpay: 'Pay for package', cruiseact: 'Cruise activities', dining: 'Dining', cruisein: 'Cruise check-in', lanes: 'Lightning Lane' };
function timeline(t) {
  const el = $('#tl'), w = t ? dayDiff(t.start, today_()) : 0, on = !!t && isWide() && !t.guestOf && w > 0; el.hidden = !on; document.body.classList.toggle('tl', on); if (!on) return;
  const l = ahead(t).filter(m => BIG[m.id] && (m.state === 'late' || (m.state === 'ahead' && m.w < w))), short = s => fmt(s, { month: 'short', day: 'numeric' });
  el.innerHTML = `<li class="now"><img src="logo.svg" alt="" width="46" height="46"><b>Today</b><small>${short(today_())}</small></li>${l.slice(0, 4).map(m => `<li class="${m.state === 'late' || m.w <= 7 ? 'hot' : m.w <= 30 ? 'warm' : ''}"><i></i><button data-a="ahead" data-v="${m.id}">${BIG[m.id]}</button><small>${inDays(m)}</small></li>`).join('')}<li class="go_"><i></i><b>Trip starts</b><small>${w === 1 ? 'Tomorrow' : 'In ' + w + ' days'}</small></li>`;
}

let aheadOpen = null;   // whether the choices are unfolded; null means decide by whether any were made
SHEETS.ahead = () => {
  const t = trip(), l = ahead(t), left = l.filter(isLeft), rest = l.filter(m => !isLeft(m)), wdw = resorts(t).includes('wdw'), sea = places(t).includes('dcl'), stay = (t.parts.hotel || []).find(x => isDvc(t, x)), months = left.length > 10;
  const row = m => {
    const tone = m.state === 'late' || m.state === 'now' || (m.state === 'ahead' && m.w <= 7) ? 'hot' : m.w <= 30 ? 'warm' : '', done = m.state === 'done', name = E(m.name);
    const when = isLeft(m) ? inDays(m) : { done: 'Checked off', skip: 'Skipped', past: 'Passed' }[m.state];
    return `<li id="ah_${m.id}" class="${done ? 'ok' : isLeft(m) ? 'no' : 'gone'}"><button class="mk" data-a="mark" data-v="${m.id}" aria-pressed="${done}" aria-label="Done: ${name}" ${m.auto ? 'disabled' : ''}><i aria-hidden="true">${done ? '✓' : isLeft(m) ? '✕' : m.state === 'skip' ? '»' : '–'}</i></button>
      <span class="f"><span class="top">${m.href ? `<a href="${m.href}" target="_blank" rel="noopener">${name}</a>` : `<button class="nm" data-a="${m.a}" data-v="${E(m.v)}">${name}</button>`}<b class="cd ${isLeft(m) ? tone : ''}">${when}</b></span>
      <span class="low"><span><span class="when">${aheadDate(m)}</span>${m.auto || (isLeft(m) && m.note) || m.on ? `<small>${E(m.auto || (isLeft(m) ? m.note : (done ? 'Checked off ' : 'Skipped ') + fmt(m.on, { month: 'short', day: 'numeric' })))}</small>` : ''}</span>${m.auto || done || m.state === 'past' ? '' : `<button class="txt" data-a="markSkip" data-v="${m.id}" aria-label="${m.state === 'skip' ? 'Bring back' : 'Skip'}: ${name}">${m.state === 'skip' ? 'Bring back' : 'Skip'}</button>`}</span></span></li>`;
  };
  const got = k => rest.filter(m => m.state === k), group = (k, name, open) => (g => g.length ? `<details class="arest" ${open ? 'open' : ''}><summary>${name} (${g.length})</summary><ul class="ahead">${g.map(row).join('')}</ul></details>` : '')(got(k));
  let last = ''; const list = left.map(m => { const k = fmt(m.day, { month: 'long', year: 'numeric' }), h = months && k !== last ? `<li class="mo"><h3>${k}</h3></li>` : ''; last = k; return h + row(m); }).join('');
  const sw = (k, label, on) => tick(k, label, on, 'data-c="ahead"'), made = t.club || t.conc || t.dvc || t.pkg || t.resort || t.checkIn;
  const picks = `${sea ? `<label>Castaway Club<select name="club" data-c="ahead">${Object.entries(CLUB).map(([k, c]) => `<option value="${k}" ${k === t.club ? 'selected' : ''}>${c[0]}</option>`).join('')}</select></label>${sw('conc', 'Concierge stateroom', t.conc)}` : ''}
    ${wdw ? `${sw('dvc', 'DVC stay', t.dvc)}${t.dvc ? dvcPick(t, 'data-c="ahead"') + `<p class="dim dvcn">${stay ? `This is ${E(stay.x)} in your hotels.` : 'When you add the hotel, it will come up as DVC.'}</p>` : ''}${sw('resort', 'Staying at a Disney World hotel', onProperty(t))}${t.dvc ? '' : sw('pkg', 'Booked as a vacation package', t.pkg)}
    <label>Disney World check-in<select name="checkIn" data-c="ahead"><option value="">${t.checkIn ? 'Automatic' : 'Auto, ' + fmt(dateOf(t, wdwIn(t)), { month: 'short', day: 'numeric' })}</option>${t.days.map((d, i) => `<option value="${E(d.id)}" ${d.id === t.checkIn ? 'selected' : ''}>${dayLabel(t, i)}</option>`).join('')}</select></label>` : ''}`;
  return head('Planning checklist', `<div class="g">${(sea || wdw) ? `<details class="aset" ${aheadOpen ?? !made ? 'open' : ''}><summary>What applies to this trip</summary><div class="g">${picks}</div></details>` : ''}
    ${sea && !cruiseSpan(t) ? '<p class="warn">Set the cruise dates in Edit trip to see cruise dates here.</p>' : ''}
    <div class="sum tally">${[[left.length, 'To go'], [got('done').length, 'Checked off'], [got('skip').length, 'Skipped']].map(([n, l]) => `<div><b>${n}</b><span class="dim">${l}</span></div>`).join('')}</div>
    <ul class="ahead">${list || '<li class="dim">Nothing left to do.</li>'}</ul>
    ${group('done', 'Checked off', true)}${group('skip', 'Skipped', true)}${group('past', 'Passed without a tick', false)}
    <p class="dim">Rules checked December 2026. Disney can change them, so confirm on your booking.</p></div>`);
};
