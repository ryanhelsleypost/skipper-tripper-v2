// The four main screens. Each returns HTML; draw() puts the current one on the page.
let look = null, filter = '', moneyView = 'costs', drawnOn = '';

// The header picture on every trip: our own riverboat and skipper. logo.svg is the boat alone; the app icons are a close-up of it.
const ART = '<circle cx="250" cy="42" r="22" fill="#ffc83d"/><path fill="#1b5561" d="M0 64q29.0 -34 58 0q29.0 -34 58 0q29.0 -34 58 0q29.0 -34 58 0q29.0 -34 58 0q29.0 -34 58 0q29.0 -34 58 0q29.0 -34 58 0q29.0 -34 58 0q29.0 -34 58 0q29.0 -34 58 0q29.0 -34 58 0V96H0z"/><g transform="translate(150 26) scale(0.95 0.95)"><path d="M0 0Q-6 40-2 90" fill="none" stroke="#1f6e5c" stroke-width="6"/><path d="M0 0Q19.1 -9.3 32.8 11.8Q15.5 0.1 0 0" fill="#1f6e5c"/><path d="M0 0Q17.1 -23.0 29.4 -11.0Q13.9 -12.0 0 0" fill="#1f6e5c"/><path d="M0 0Q5.1 -31.4 8.8 -25.0Q4.1 -19.5 0 0" fill="#1f6e5c"/><path d="M0 0Q-6.8 -30.9 -11.6 -24.2Q-5.5 -19.0 0 0" fill="#1f6e5c"/><path d="M0 0Q-17.1 -23.0 -29.4 -11.0Q-13.9 -12.0 0 0" fill="#1f6e5c"/><path d="M0 0Q-19.1 -9.3 -32.8 11.8Q-15.5 0.1 0 0" fill="#1f6e5c"/></g><g transform="translate(196 40) scale(-0.7 0.7)"><path d="M0 0Q-6 40-2 90" fill="none" stroke="#1b5561" stroke-width="6"/><path d="M0 0Q19.1 -9.3 32.8 11.8Q15.5 0.1 0 0" fill="#1b5561"/><path d="M0 0Q17.1 -23.0 29.4 -11.0Q13.9 -12.0 0 0" fill="#1b5561"/><path d="M0 0Q5.1 -31.4 8.8 -25.0Q4.1 -19.5 0 0" fill="#1b5561"/><path d="M0 0Q-6.8 -30.9 -11.6 -24.2Q-5.5 -19.0 0 0" fill="#1b5561"/><path d="M0 0Q-17.1 -23.0 -29.4 -11.0Q-13.9 -12.0 0 0" fill="#1b5561"/><path d="M0 0Q-19.1 -9.3 -32.8 11.8Q-15.5 0.1 0 0" fill="#1b5561"/></g><g transform="translate(486 24) scale(-1 1)"><path d="M0 0Q-6 40-2 90" fill="none" stroke="#1f6e5c" stroke-width="6"/><path d="M0 0Q19.1 -9.3 32.8 11.8Q15.5 0.1 0 0" fill="#1f6e5c"/><path d="M0 0Q17.1 -23.0 29.4 -11.0Q13.9 -12.0 0 0" fill="#1f6e5c"/><path d="M0 0Q5.1 -31.4 8.8 -25.0Q4.1 -19.5 0 0" fill="#1f6e5c"/><path d="M0 0Q-6.8 -30.9 -11.6 -24.2Q-5.5 -19.0 0 0" fill="#1f6e5c"/><path d="M0 0Q-17.1 -23.0 -29.4 -11.0Q-13.9 -12.0 0 0" fill="#1f6e5c"/><path d="M0 0Q-19.1 -9.3 -32.8 11.8Q-15.5 0.1 0 0" fill="#1f6e5c"/></g><g transform="translate(530 38) scale(0.75 0.75)"><path d="M0 0Q-6 40-2 90" fill="none" stroke="#1b5561" stroke-width="6"/><path d="M0 0Q19.1 -9.3 32.8 11.8Q15.5 0.1 0 0" fill="#1b5561"/><path d="M0 0Q17.1 -23.0 29.4 -11.0Q13.9 -12.0 0 0" fill="#1b5561"/><path d="M0 0Q5.1 -31.4 8.8 -25.0Q4.1 -19.5 0 0" fill="#1b5561"/><path d="M0 0Q-6.8 -30.9 -11.6 -24.2Q-5.5 -19.0 0 0" fill="#1b5561"/><path d="M0 0Q-17.1 -23.0 -29.4 -11.0Q-13.9 -12.0 0 0" fill="#1b5561"/><path d="M0 0Q-19.1 -9.3 -32.8 11.8Q-15.5 0.1 0 0" fill="#1b5561"/></g><g transform="translate(60 30) scale(0.9 0.9)"><path d="M0 0Q-6 40-2 90" fill="none" stroke="#1f6e5c" stroke-width="6"/><path d="M0 0Q19.1 -9.3 32.8 11.8Q15.5 0.1 0 0" fill="#1f6e5c"/><path d="M0 0Q17.1 -23.0 29.4 -11.0Q13.9 -12.0 0 0" fill="#1f6e5c"/><path d="M0 0Q5.1 -31.4 8.8 -25.0Q4.1 -19.5 0 0" fill="#1f6e5c"/><path d="M0 0Q-6.8 -30.9 -11.6 -24.2Q-5.5 -19.0 0 0" fill="#1f6e5c"/><path d="M0 0Q-17.1 -23.0 -29.4 -11.0Q-13.9 -12.0 0 0" fill="#1f6e5c"/><path d="M0 0Q-19.1 -9.3 -32.8 11.8Q-15.5 0.1 0 0" fill="#1f6e5c"/></g><g transform="translate(590 30) scale(-0.9 0.9)"><path d="M0 0Q-6 40-2 90" fill="none" stroke="#1f6e5c" stroke-width="6"/><path d="M0 0Q19.1 -9.3 32.8 11.8Q15.5 0.1 0 0" fill="#1f6e5c"/><path d="M0 0Q17.1 -23.0 29.4 -11.0Q13.9 -12.0 0 0" fill="#1f6e5c"/><path d="M0 0Q5.1 -31.4 8.8 -25.0Q4.1 -19.5 0 0" fill="#1f6e5c"/><path d="M0 0Q-6.8 -30.9 -11.6 -24.2Q-5.5 -19.0 0 0" fill="#1f6e5c"/><path d="M0 0Q-17.1 -23.0 -29.4 -11.0Q-13.9 -12.0 0 0" fill="#1f6e5c"/><path d="M0 0Q-19.1 -9.3 -32.8 11.8Q-15.5 0.1 0 0" fill="#1f6e5c"/></g><path fill="#1f6e5c" d="M0 76q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0q19.0 -20 38 0V96H0z"/><g transform="translate(306 5) scale(.54)"><path d="M52 -8h16l2 20H50z" fill="#5b7288"/><path d="M50.6 -3h18.800l.5 5H50z" fill="#ffc83d"/><path d="M34 32V110M108 32V110M198 32V110" stroke="#8a5424" stroke-width="5"/><rect x="46" y="90" width="42" height="20" rx="3" fill="#a5662e"/><path d="M56 90v20M78 90v20" stroke="#ffc83d" stroke-width="3"/><rect x="54" y="74" width="28" height="16" rx="3" fill="#2f86c4"/><path d="M63 74v-4h10v4" fill="none" stroke="#fff6e0" stroke-width="2.6"/><g transform="translate(-22.500 -16.500) scale(1.150)"><path d="M150 82L172 84" stroke="#b08f57" stroke-width="8" stroke-linecap="round"/><path d="M130 114V88Q130 75 143 75H149Q161 75 161 88V114Z" fill="#d2b47a"/><path d="M130 104h31v5h-31z" fill="#7a4a20"/><path d="M143 104h6v5h-6z" fill="#ffc83d"/><path d="M147 83h9v8h-9z" fill="#b99a60"/><path d="M141 74h12l-5 9z" fill="#d8412f"/><circle cx="148" cy="64" r="11" fill="#f0bd92"/><path d="M158 63q5 1 1 5" fill="#e3a878"/><circle cx="153.500" cy="63" r="1.500" fill="#10243c"/><path d="M149.500 68q3 3.500 6.500 1" fill="none" stroke="#10243c" stroke-width="1.600" stroke-linecap="round"/><path d="M137 60h5v9q-5-1-5-9z" fill="#6b3f1d"/><path d="M136 56Q136 45 148 45T160 56Z" fill="#c7a566"/><path d="M135.500 52.500h25v4.500h-25z" fill="#7a4a20"/><path d="M127 57.500Q148 52 171 58.500Q148 63 127 57.500Z" fill="#d9bd85"/><path d="M181 98V112" stroke="#8a5424" stroke-width="6"/><path d="M181 88L198.0 88.0M181 88L193.0 100.0M181 88L181.0 105.0M181 88L169.0 100.0M181 88L164.0 88.0M181 88L169.0 76.0M181 88L181.0 71.0M181 88L193.0 76.0" stroke="#8a5424" stroke-width="3.4" stroke-linecap="round"/><circle cx="181" cy="88" r="12" fill="none" stroke="#8a5424" stroke-width="4.4"/><circle cx="181" cy="88" r="3.6" fill="#ffc83d"/><path d="M140 84Q146 98 170 91" fill="none" stroke="#e0c48c" stroke-width="8.500" stroke-linecap="round" stroke-linejoin="round"/><circle cx="172" cy="90" r="5" fill="#f0bd92"/></g><g transform="translate(0 -10)"><clipPath id="cv"><path d="M22 40Q24 22 44 20H184Q204 22 208 40V41H22Z"/></clipPath><path d="M22 40Q24 22 44 20H184Q204 22 208 40Z" fill="#fff6e0"/><g clip-path="url(#cv)" fill="#d8412f"><path d="M22.0 18h20.7v24h-20.7z"/><path d="M63.3 18h20.7v24h-20.7z"/><path d="M104.7 18h20.7v24h-20.7z"/><path d="M146.0 18h20.7v24h-20.7z"/><path d="M187.3 18h20.7v24h-20.7z"/></g><path d="M22.0 39h20.7v6a10.33 6 0 0 1-20.7 0z" fill="#d8412f"/><path d="M42.7 39h20.7v6a10.33 6 0 0 1-20.7 0z" fill="#fff6e0"/><path d="M63.3 39h20.7v6a10.33 6 0 0 1-20.7 0z" fill="#d8412f"/><path d="M84.0 39h20.7v6a10.33 6 0 0 1-20.7 0z" fill="#fff6e0"/><path d="M104.7 39h20.7v6a10.33 6 0 0 1-20.7 0z" fill="#d8412f"/><path d="M125.3 39h20.7v6a10.33 6 0 0 1-20.7 0z" fill="#fff6e0"/><path d="M146.0 39h20.7v6a10.33 6 0 0 1-20.7 0z" fill="#d8412f"/><path d="M166.7 39h20.7v6a10.33 6 0 0 1-20.7 0z" fill="#fff6e0"/><path d="M187.3 39h20.7v6a10.33 6 0 0 1-20.7 0z" fill="#d8412f"/></g><path d="M12 108H206Q222 107 234 96Q230 128 210 152H40Q16 146 12 108Z" fill="#fff6e0"/><path d="M19 128H224Q218 143 210 152H40Q25 148 19 128Z" fill="#1f7a5a"/><path d="M12 109H206Q222 108 233 98" fill="none" stroke="#ffc83d" stroke-width="5" stroke-linecap="round"/><path d="M216 108v-19" stroke="#8a5424" stroke-width="3"/><rect x="211" y="78" width="10" height="12" rx="3" fill="#fff6e0" stroke="#8a5424" stroke-width="2"/></g><path fill="#1d5c94" d="M0 84q40-10 80 0t80 0 80 0 80 0 80 0 80 0 80 0 80 0V96H0z"/><path fill="#2f86c4" d="M0 91q40-8 80 0t80 0 80 0 80 0 80 0 80 0 80 0 80 0V96H0z"/>';
const TABS = ['plan', 'travel', 'show', 'today', 'money', 'fish', 'pack'];
// Which tabs show: guests never get Plan or Money.
const tabsFor = t => t.guestOf ? ['today', 'show', ...(t.parts.pack ? ['pack'] : []), ...(t.parts.fish ? ['fish'] : [])] : ['plan', 'travel', 'show', 'today', 'money'];

// Big screens get a side menu, more columns, and sheets as a panel beside the page. The button in the header
// switches back to one column; that choice stays on this device and is never synced.
const roomy = matchMedia('(min-width:1000px)');
let oneColumn = false; try { oneColumn = localStorage.getItem(KEY + '-layout') === 'one'; } catch (e) {}
const isWide = () => roomy.matches && !oneColumn && !!trip();
roomy.addEventListener('change', () => { if (S) { draw(); if (sheet && sheet[0] === 'day') again(); } });

function draw() {
  drawnOn = today_();
  const t = trip(), wide = isWide();
  document.body.classList.toggle('wide', wide); $('#lay').hidden = !roomy.matches || !t; $('#lay').textContent = wide ? 'One column' : 'Spread out';
  $('#nav').hidden = !t; $('#hd').className = 'none';
  aheadButton(t); timeline(t);
  if (!t) {
    document.body.classList.remove('guest');
    $('#tn').textContent = 'Where to?'; $('#ts').textContent = 'Plan it, run it, and know what it cost.'; $('#art').innerHTML = ART;
    $('#m').innerHTML = `<section style="display:grid;gap:12px"><h2>No trips yet</h2><p>A new trip asks for a type, a name, dates and who's going. You add flights, parks or a cruise only if you need them.</p><button class="go" data-a="sheet" data-v="newTrip">Start a trip</button><button class="alt" data-a="sample">Look around with a sample trip</button><button class="alt" data-a="sheet" data-v="join">Join with a code</button><button class="txt" data-a="sheet" data-v="backup">Restore from a backup</button></section>`;
    return;
  }
  const tabs = tabsFor(t); document.body.classList.toggle('guest', !!t.guestOf);
  if (!tabs.includes(S.tab) && !(S.tab === 'fish' && t.parts.fish)) S.tab = tabs[0];
  document.querySelectorAll('#nav .col button').forEach(b => { b.hidden = !tabs.includes(b.dataset.v); const on = b.dataset.v === S.tab || (S.tab === 'fish' && b.dataset.v === 'plan'); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  const i = liveDay(t), w = dayDiff(t.start, today_());
  $('#tn').textContent = t.name;
  $('#ts').textContent = fmt(t.start, { month: 'short', day: 'numeric' }) + ' to ' + fmt(endOf(t), { month: 'short', day: 'numeric' }) + (i >= 0 ? `, day ${i + 1} of ${t.days.length}` : w > 0 ? `, ${plural(w, 'day')} to go` : ', finished');
  $('#art').innerHTML = ART;
  $('#hd').className = S.tab === 'today' && !wide ? 'slim' : '';   // Today keeps the header small so logging an expense fits on one screen
  aheadButton(t);   // again, now that the screen is settled
  $('#nsy').textContent = syncText(); $('#nsy').dataset.s = syncState;
  $('#m').dataset.tab = S.tab;
  $('#m').innerHTML = { plan: vPlan, show: vShow, today: vToday, money: wide ? t => ['costs', 'exps'].map(k => `<div>${vMoney(t, k)}</div>`).join('') : vMoney, fish: vFish, pack: vPack, travel: vTravel }[S.tab](t);
}

// ── Plan ──
function partNote(t, k) {
  if (k === 'fish') { const c = t.fish.cabins; return c.length ? `${c.filter(x => x.done).length} of ${c.length} delivered` : 'no cabins'; }
  const l = t.parts[k];
  if (k === 'cruise') return cruiseSpan(t) ? plural(t.nights, 'night') : 'set dates';
  return l.length ? `${l.filter(x => x.ok).length} of ${l.length} ${PARTS[k].ok}` : 'add details';
}
function hoursNote(p) {   // p is a day or a hop: anything with hours and checked
  if (!p.hours) return '<span class="warn">Park hours not set</span>';
  if (!p.checked) return `<span class="dim">Usually ${E(p.hours)}</span>`;
  const a = dayDiff(today_(), p.checked);
  return a > 14 ? `<span class="warn">${E(p.hours)}, checked ${plural(a, 'day')} ago. Check again</span>` : `<span class="dim">${E(p.hours)}, checked ${a < 1 ? 'today' : a === 1 ? 'yesterday' : a + ' days ago'}</span>`;
}
// Nights away (first day to last), park days over parks visited (two parks in a day is two; water parks are in the tally only), and cruise days.
function tripCounts(t) {
  const s = cruiseSpan(t), parkDays = t.days.filter(d => typeOf(t, d) === 'park' || parksOf(d).some(p => !WATER.includes(p))).length, visits = sum(t.days, d => parksOf(d).filter(p => !WATER.includes(p)).length);
  const nights = Math.max(0, t.days.length - 1), out = nights ? [[nights, nights === 1 ? 'Total night' : 'Total nights']] : []; if (t.parts.parks || parkDays) out.push([`${parkDays}/${visits}`, 'Park days/parks']); if (s) out.push([s[1] - s[0] + 1, 'Cruise days']);
  return out;
}
// How many times you're in each park, hops included, in the order the parks are listed.
const SHORT = { 'Magic Kingdom': 'MK', 'Hollywood Studios': 'HS', 'Animal Kingdom': 'AK', 'Disneyland Park': 'Disneyland' };
function parkTally(t) {
  const all = t.days.flatMap(parksOf), order = [...Object.values(PARKS).flat(), ...WATER], at = p => (n => n < 0 ? 99 : n)(order.indexOf(p));
  const l = [...new Set(all)].sort((a, b) => at(a) - at(b)); return l.length ? `<ul class="tally" aria-label="Park visits">${l.map(p => `<li title="${E(p)}"><i class="tone-${toneOf(p)}" aria-hidden="true"></i>${E(SHORT[p] || p)} <b>×${all.filter(x => x === p).length}</b></li>`).join('')}</ul>` : '';
}
// A trip's dates and length in one line, such as Jan 15 – Jan 31, 2028 · 16 nights. The year shows twice only when it changes.
function tripSpan(a, b, week) {
  const o = { ...(week ? { weekday: 'short' } : {}), month: 'short', day: 'numeric' }, y = { ...o, year: 'numeric' }, n = dayDiff(b, a);
  return n ? `${fmt(a, a.slice(0, 4) === b.slice(0, 4) ? o : y)} ${week ? '→' : '–'} ${fmt(b, y)} · ${plural(n, 'night')}` : `${fmt(a, y)} · 1 day`;
}
function vPlan(t) {
  const n = liveDay(t), ks = Object.keys(PARTS).filter(k => t.parts[k] && k !== 'parks' && !TRAVEL.includes(k));
  return `${board(t)}
  <section class="ot"><div class="row"><h2 class="f">On this trip</h2><button class="txt" data-a="sheet" data-v="parts">Add or remove</button></div>${(l => l.length ? `<div class="sum counts">${l.map(([n, x]) => `<div><b>${n}</b><span class="dim">${x}</span></div>`).join('')}</div>` : '')(tripCounts(t))}${(x => x ? `<div class="under">${x}</div>` : '')(legLine(t) + parkTally(t) + pointsLine(t))}
    <div class="wrap pcs">${ks.map(k => `<button data-a="${k === 'fish' ? 'tab' : 'part'}" data-v="${k}">${PARTS[k].name} <small>${partNote(t, k)}</small></button>`).join('') }<button data-a="tab" data-v="travel">Travel <small>${(l => l.length ? l.filter(x => x.ok).length + ' of ' + l.length + ' booked' : 'add details')(TRAVEL.flatMap(k => t.parts[k] || []))}</small></button>${t.guestOf ? '' : `<button data-a="sheet" data-v="info">Personal info <small>${t.info.length ? t.info.length + ' of ' + infoPeople(t).length + ' added' : 'add details'}</small></button>`}${noMeals(t) ? '' : `<button data-a="sheet" data-v="meals">Meals <small>${t.rates ? $c(dailyRate(t)) + ' a day' : 'set amounts'}</small></button>`}</div></section>
  <section class="cal"><div class="row"><h2 class="f"><span class="spn">${tripSpan(t.start, endOf(t)).split(' · ').map((x, i) => `<span>${i ? '· ' : ''}${x}</span>`).join(' ')}</span></h2>${isWide() && toDate(t.start).getDay() + t.days.length > 21 ? '<button class="txt" data-a="lastDay">Last day ↓</button>' : ''}<button class="txt" data-a="sheet" data-v="editTrip">Edit trip</button></div><div class="wk" aria-hidden="true">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(x => `<span>${x}</span>`).join('')}</div><ul class="days" style="--lead:${toDate(t.start).getDay() + 1}">${t.days.map((d, i) => dayCard(t, d, i, i === n)).join('')}</ul></section>`;
}
// The calendar's colors: each park has its own, everything about the cruise is blue, and travel is red.
const TONES = { 'Magic Kingdom': 'mk', 'EPCOT': 'ep', 'Hollywood Studios': 'hs', 'Animal Kingdom': 'ak', 'Disneyland Park': 'dl', 'California Adventure': 'ca' };
const toneOf = p => WATER.includes(p) ? 'water' : TONES[p] || 'park';
// The parts of a day in the order they happen, such as off the ship, a park, then the flight home. Each gets its own color.
function dayParts(t, d, i) {
  const ty = typeOf(t, d), sk = ty === 'cruise' ? shipDay(t, d) : '', fl = (t.parts.flight || []).filter(x => x.day === d.id).sort(byTime), parks = [d, ...d.hops].filter(p => p.park);
  const ship = ty === 'cruise' && { tone: 'cruise', main: true, name: SHIP_DAYS[sk] || 'Cruise day', lines: [shipFacts(t, d)] };
  const go = (fl.length || ty === 'travel') && { tone: 'travel', main: ty === 'travel', name: fl.length > 1 ? 'Flights' : fl.length ? 'Flight' : 'Travel day', lines: fl.map(x => x.x + (x.t ? ', ' + clock(x.t) : '')) };
  const out = parks.map((p, n) => ({ tone: toneOf(p.park), park: p, main: p === d && !ship && !['travel', 'off', 'misc'].includes(ty), name: p.park, lines: [n && p.t ? 'From ' + clock(p.t) : ''] }));
  if ((ty === 'off' || ty === 'misc') && (out.length || go)) out.unshift({ tone: ty === 'off' ? 'off' : 'none', main: true, name: DAY_TYPES[ty], lines: [] });
  if (ship) sk === 'embark' ? out.push(ship) : out.unshift(ship);
  // Flying comes first, unless it's the afternoon, the last day or the day you leave the ship.
  if (go) (fl.length && fl[0].t ? fl[0].t >= '14:00' : i === t.days.length - 1 || sk === 'debark') ? out.push(go) : out.unshift(go);
  if (!out.length) out.push({ tone: ty === 'off' ? 'off' : 'none', main: true, name: d.title, lines: [] });
  if (!out.some(x => x.main)) out[0].main = true;
  return out;
}
// One day in the calendar, cut into its parts, with the food money at the foot.
function dayCard(t, d, i, now) {
  const s = dateOf(t, i), all = dayAll(t, d), lls = all.filter(x => x.kind === 'll'), ml = d.items.filter(x => x.meal), food = sum(ml, x => x.budget), wide = isWide(), parts = dayParts(t, d, i), split = parts.length > 1;
  const flights = (t.parts.flight || []).filter(x => x.day === d.id), cars = (t.parts.car || []).some(x => x.day === d.id || (x.f && x.f.endDay === d.id)), n = all.filter(x => x.kind !== 'll' && !x.meal && x.part !== 'flight').length;
  const icons = [flights.length && '✈️', cars && '🚗', typeOf(t, d) === 'cruise' && '🚢', ml.some(x => x.res) && '🍽️', lls.length && '⚡', all.some(x => x.kind === 'event') && '🎟️'].filter(Boolean).join('');
  // Details that aren't about one part go with the first park, or else the day's main part.
  const home = parts.find(x => x.park) || parts.find(x => x.main), extra = parts.map(() => []), put = (x, h) => extra[parts.indexOf(x)].push(h), line = x => `<span>${x}</span>`;
  parts.forEach(x => { x.lines.filter(Boolean).forEach(l => put(x, line(E(l)))); if (x.park) put(x, hoursNote(x.park)); });
  if (d.eeh) put(parts.find(x => x.park && PARKS.wdw.includes(x.park.park)) || home, line('Extended Evening Hours' + (d.eehT ? ', ' + clock(d.eehT) + (d.eehE ? ' to ' + clock(d.eehE) : '') : '')));
  // Where you're eating goes with its own park where that's known; a meal with no place picked isn't listed.
  ml.filter(x => x.x !== MEALS[x.meal][0]).sort((a, b) => 'blds'.indexOf(a.meal) - 'blds'.indexOf(b.meal)).forEach(x => put(parts.find(p => p.park && ((RESTAURANTS[p.park.park] || {})[x.meal] || []).includes(x.x)) || home, `<span>${MEALS[x.meal][0]}: <b>${E(x.x)}</b>${x.res ? `, ${x.t ? clock(x.t) + ', ' : ''}reserved` : ''}</span>`));
  if (d.memo) put(home, line(E(d.memo)));
  const count = [!wide && n ? plural(n, 'plan') : '', lls.length ? lls.length + ' Lightning Lane' : ''].filter(Boolean).join(', '); if (count) put(home, line(count));
  // A big screen also lists the timed plans, leaving out meals, flights and the cruise times already shown.
  const rows = wide ? showRows(t, d).filter(x => x.t && x.id && x.kind !== 'park' && x.kind !== 'meal' && !flights.some(f => f.id === x.id)) : [];
  rows.slice(0, split ? 3 : 5).forEach(x => put(home, `<span class="${x.done ? 'done' : ''}">${clock(x.t)} ${E(x.x)}</span>`)); if (rows.length > (split ? 3 : 5)) put(home, line(`${rows.length - (split ? 3 : 5)} more`));
  if (!split && !extra[0].length && !food) put(home, line('Nothing planned'));
  const tail = hopTail(d), own = split && tail && d.title.endsWith(tail) ? d.title.slice(0, -tail.length) : d.title, label = p => p.main ? own : p.name, kind = p => p.main && p.tone === 'cruise' && !isAuto(d) && d.title.toLowerCase() !== p.name.toLowerCase() ? line(p.name) : '';
  const ends = t.days.length < 2 ? '' : !i ? '<span class="end">First day</span>' : i === t.days.length - 1 ? '<span class="end">Last day</span>' : '';
  return `<li class="${now ? 'now' : ''} ${wide && d.id === lastDay ? 'sel' : ''}"><button class="day" data-a="day" data-v="${E(d.id)}">${parts.map((p, k) => `<span class="cut tone-${p.tone}">${k ? '' : `<span class="top"><span class="dt">${fmt(s, { weekday: 'short' })} </span>${i && !s.endsWith('-01') ? `<b class="num">${toDate(s).getDate()}</b>` : `<b class="num mth">${fmt(s, { month: 'short', day: 'numeric' })}</b>`}${ends}<span class="ic" aria-hidden="true">${icons}</span></span>`}<strong>${E(label(p))}</strong>${kind(p)}${extra[k].join('')}</span>`).join('')}${food ? `<span class="food"><span>Food</span><b>${$c(food)}</b></span>` : ''}</button></li>`;
}

// The box at the top of Plan: what still needs doing, and where the money stands.
function board(t) {
  const l = todo(t), left = l.filter(x => !x.ok), aside = t.costs.filter(c => c.onTrip), ahead = t.costs.filter(c => !c.onTrip), logged = sum(t.exps, e => e.amt), set = sum(aside, c => costPlan(t, c)), paid = sum(ahead, c => paidSoFar(t, c)), owe = sum(ahead, c => owed(t, c));
  return `<section class="board"><div class="box"><div class="bh"><h2 class="f">To do</h2>${left.length ? `<b class="cnt">${left.length}</b>` : ''}</div>${todoList(l)}</div>
  <div class="box"><div class="bh"><h2 class="f"><button data-a="tab" data-v="money">Money</button></h2></div><div class="big"><b>${$0(owe)}</b><span>${owe ? 'still to pay' : 'nothing left to pay ahead'}</span></div><div class="prog" role="img" aria-label="${$0(paid)} paid of ${$0(paid + owe)}"><i style="width:${paid + owe ? paid / (paid + owe) * 100 : 0}%"></i></div>
    <dl>${[['Paid', $0(paid)], ['Set aside for the trip', $0(set)], ...(logged ? [['Spent so far', $c(logged)], ['Left to spend', balance(set, logged)]] : [])].map(([k, n]) => `<div><dt>${k}</dt><dd>${n}</dd></div>`).join('')}</dl></div></section>`;
}
// A red X still needs doing and a green tick is done. The name is the link to where you sort it out.
const todoList = l => `<ul class="todo">${[...l].sort((a, b) => a.ok - b.ok).map(x => `<li class="${x.ok ? 'ok' : 'no'}"><button data-a="${x.a}" data-v="${E(x.v)}"><i aria-hidden="true">${x.ok ? '✓' : '✕'}</i><span><b>${E(x.name)}</b><small>${E(x.note)}</small></span></button></li>`).join('') || '<li class="dim">Nothing to do yet.</li>'}</ul>`;

// ── Run of show ──
const LL_NOTE = { got: 'booked', missed: "didn't get it" };
// Under a restaurant's name: which meal it is, and whether it's reserved.
const mealNote = x => x.meal && x.x !== MEALS[x.meal][0] ? MEALS[x.meal][0] + (x.res ? ', reservation booked' : '') : '';
function showRows(t, d) {
  const l = dayAll(t, d).map(x => ({ t: x.t, kind: x.kind, x: x.x, done: x.done, id: x.id, budget: x.budget ?? null, spent: wasLogged(t, x.id) ? spentOn(t, x.id) : null,
    note: x.part ? PARTS[x.part].name + (x.ok ? ', ' + PARTS[x.part].ok : '') : x.kind === 'll' ? 'Lightning Lane, ' + (LL_NOTE[x.ll] || 'wished for') : x.kind === 'event' ? 'Ticketed event' + (x.fee != null && !t.guestOf ? ', ' + $c(x.fee) : '') : x.kind === 'exc' ? 'Excursion' + (x.fee != null && !t.guestOf ? ', ' + $c(x.fee) : '') : mealNote(x),
    warn: x.part && !x.ok ? `Not ${PARTS[x.part].ok} yet` : '' }));
  // The run-up to a flight, and giving a rental back.
  (t.parts.flight || []).forEach(x => { const i = t.days.findIndex(y => y.id === x.day); (leavePlan(x) || []).forEach(([what, at, back]) => { if (i >= 0 && t.days[i - back] === d) l.push({ t: at, kind: 'travel', x: what + (what === 'At the airport' ? '' : ' for the airport').replace('up for the airport', 'up'), note: x.x, id: x.id, done: x.done, budget: null, spent: null }); }); });
  (t.parts.ride || []).filter(x => isLot(x) && x.f.endDay === d.id).forEach(x => l.push({ t: x.f.endT, kind: 'travel', x: 'Pick up the car', note: rideTitle(x.f), id: x.id, budget: null, spent: null }));
  (t.parts.car || []).filter(x => x.f && x.f.endDay === d.id).forEach(x => l.push({ t: x.f.endT, kind: 'travel', x: 'Return the rental car', note: [x.f.company, x.f.endAt].filter(Boolean).join(', '), id: x.id, budget: null, spent: null }));
  (t.parts.hotel || []).filter(x => x.stay && x.stay.out === d.id).forEach(x => l.push({ t: x.stay.outT, kind: 'travel', x: 'Check out, ' + x.x, id: x.id, budget: null, spent: null }));
  if (d.eeh) l.push({ t: d.eehT || '23:58', label: d.eehT ? clock(d.eehT) : 'After close', kind: 'park', x: 'Extended Evening Hours', note: d.eehE ? 'Until ' + clock(d.eehE) : '' });
  // Boarding, going ashore and being back.
  const ship = (t, x, note = '') => t && l.push({ t, kind: 'travel', x, note }), sk = shipDay(t, d);
  if (d.id === t.board) ship(t.pat, 'Arrive at ' + (t.home || 'the port'), 'Port arrival time' + (t.vessel ? ', ' + t.vessel : ''));
  ship(d.ashore, sk === 'debark' ? 'Off the ship' : 'All ashore' + (d.port ? ', ' + d.port : ''), d.tender ? 'Tender port' : ''); ship(d.aboard, 'All aboard', d.id === t.board ? t.vessel : d.port);
  // Landing gets its own row, on the next day for an overnight flight.
  (t.parts.flight || []).filter(x => x.f && x.f.arr).forEach(x => { const i = t.days.findIndex(y => y.id === x.day); if (i >= 0 && t.days[i + (x.f.next ? 1 : 0)] === d) l.push({ t: x.f.arr, kind: 'travel', x: x.f.to ? 'Land at ' + x.f.to : 'Land', note: x.x, id: x.id, done: x.done, budget: null, spent: null }); });
  const ps = [d, ...d.hops].filter(p => p.park);
  if (ps.length) {   // open the first park, hop, close the last one
    const last = ps.at(-1), [o] = hourPair(d.hours), [lo, c] = hourPair(last.hours);
    if (d.park) l.push({ t: o, kind: 'park', x: d.park + (o ? ' opens' : ' hours'), html: hoursNote(d) });
    d.hops.filter(p => p.park).forEach((p, n) => l.push({ t: p.t, kind: 'park', x: (d.park || n ? 'Hop to ' : 'Head to ') + p.park, html: hoursNote(p) }));
    if (c) l.push({ t: c > lo ? c : '23:59', label: clock(c), kind: 'park', x: last.park + ' closes' });
  }
  dayExps(t, d).filter(e => !e.item).forEach(e => l.push({ t: '', kind: 'spent', x: expName(t, e), note: 'Expense', spent: e.amt }));
  return l.filter(x => !filter || x.kind === filter).sort(byTime);
}
function vShow(t) {
  const n = liveDay(t), filters = [['', 'Everything'], ['meal', 'Meals'], ...(t.parts.parks ? [['ll', 'Lightning Lane']] : []), ['travel', 'Travel']];
  return `<section><div class="row"><h2 class="f">Run of show</h2>${n >= 0 ? '<button class="txt" data-a="jump">Jump to today</button>' : ''}<button class="txt" data-a="outputs">Print or export</button></div>
  <div class="wrap">${filters.map(([k, l]) => `<button class="${filter === k ? 'go' : 'alt'}" style="font-size:15px" data-a="filter" data-v="${k}" aria-pressed="${filter === k}">${l}</button>`).join('')}</div>
  ${t.days.map((d, i) => {
    const rows = showRows(t, d), plan = sum(d.items, x => x.kind === 'meal' ? x.budget : 0), spent = sum(dayExps(t, d), e => e.amt), dt = fmt(dateOf(t, i), { weekday: 'short', month: 'short', day: 'numeric' });
    return `<div class="sd"><div class="dh ${i === n ? 'on' : ''}" id="day${i}"><div class="f"><b>${dt}${/^Day \d+$/.test(d.title) ? '' : ', ' + E(d.title)}</b><small>Day ${i + 1}${i === n ? ', today' : ''}${plan ? `, meals ${$0(plan)} planned` : ''}${spent ? `, ${$0(spent)} spent` : ''}${d.night ? ', ' + E(d.night) : ''}</small>${d.memo ? `<small>${E(d.memo)}</small>` : ''}</div><button data-a="day" data-v="${E(d.id)}" aria-label="Add to ${dt}">Add</button></div>
    ${rows.map(x => `<button class="sr k-${E(x.kind || 'plan')} ${x.done ? 'done' : ''}" ${x.id ? `data-a="edit" data-v="${E(x.id)}"` : `data-a="${x.kind === 'spent' ? 'endDay' : 'day'}" data-v="${E(d.id)}"`}><time>${x.label || (x.t ? clock(x.t) : x.kind === 'spent' ? '' : 'Any time')}</time><span class="ln"></span>
      <span><b>${E(x.x)}</b>${x.html || ''}${x.note ? `<em>${E(x.note)}</em> ` : ''}${x.warn ? `<span class="warn">${E(x.warn)}</span>` : ''}${x.budget != null && x.spent != null ? `<em>${$c(x.spent)} spent of ${$c(x.budget)}</em>` : ''}</span>
      <span style="text-align:right">${x.budget != null ? balance(x.budget, x.spent || 0, 'b') + `<em>${x.budget >= (x.spent || 0) ? 'left' : 'over'}</em>` : x.spent != null ? `<b>${$c(x.spent)}</b><em>spent</em>` : ''}</span></button>`).join('') || `<p class="dim" style="padding:14px 0">${filter ? 'None this day.' : 'Wide open.'}</p>`}</div>`;
  }).join('')}</section>`;
}

// ── Today ──
function itemRow(t, x, extra = '') {
  const under = x.kind === 'event' ? '<span class="dim">Ticketed event</span>' : x.kind === 'll' ? '<span class="dim">Lightning Lane' + (x.ll ? ', ' + LL_NOTE[x.ll] : '') + '</span>'
    : x.kind === 'meal' ? t.guestOf ? (mealNote(x) && `<span class="dim">${mealNote(x)}</span>`) : `<span class="dim">${mealNote(x) ? mealNote(x) + ', ' : ''}${x.budget != null ? balance(x.budget, spentOn(t, x.id)) + (spentOn(t, x.id) > x.budget ? ' over' : ' left') : wasLogged(t, x.id) ? $c(spentOn(t, x.id)) + ' spent' : 'No budget'}</span>`
    : x.part ? `<span class="${x.ok ? 'dim' : 'warn'}">${x.ok ? '' : 'Not '}${PARTS[x.part].ok}${x.ok ? '' : ' yet'}</span>` : '';
  return `<li class="it ${x.done ? 'done' : ''}">${t.guestOf ? '' : `<button type="button" class="ck" data-a="done" data-v="${E(x.id)}" aria-pressed="${x.done}" aria-label="Done: ${E(x.x)}"><i>${x.done ? '✓' : ''}</i></button>`}<time>${clock(x.t)}</time><span class="f">${E(x.x)}${under ? '<br>' + under : ''}</span>${extra}</li>`;
}
function todo(t) {
  const out = [], add = (ok, a, v, name, note) => out.push({ ok, a, v, name, note }), w = dayDiff(t.start, today_());
  const dated = []; aheadSoon(t).forEach(m => dated.push([m.day, false, 'ahead', m.id, m.name, m.state === 'ahead' ? (m.kind === 'open' ? 'Opens ' : m.kind === 'due' ? 'Due ' : 'By ') + aheadDate(m) : m.state === 'late' ? 'Overdue, was due ' + aheadDate(m) : inDays(m)]));
  t.costs.filter(c => c.due && !c.onTrip && !isPaid(t, c) && dayDiff(c.due, today_()) <= 30).forEach(c => dated.push([c.due, false, 'cost', c.id, 'Pay for ' + c.name, [owed(t, c) ? $c(owed(t, c)) : '', owed(t, c) ? dueText(c).replace(/^./, x => x.toLowerCase()) : dueText(c)].filter(Boolean).join(', ')]));
  dated.sort((a, b) => a[0].localeCompare(b[0])).forEach(x => add(...x.slice(1)));
  if (!TRAVEL.some(k => (t.parts[k] || []).length)) add(false, 'tab', 'travel', 'Getting there', 'No flights or transportation yet');
  Object.keys(PARTS).forEach(k => {
    const l = t.parts[k]; if (!l || k === 'parks' || k === 'cruise' || (TRAVEL.includes(k) && !l.length)) return;
    if (k === 'fish') { const g = t.fish.groups.flatMap(g => g.gifts), n = g.filter(x => !x.done).length; add(!!t.fish.cabins.length && !n, 'tab', 'fish', 'Fish Extender', !t.fish.cabins.length ? 'No cabins yet' : n ? plural(n, 'gift') + ' to get ready' : 'Gifts ready'); return; }
    if (k === 'pack' && w > 14) return;                                                                   // too early to nag about
    const u = l.filter(x => !x.ok).length, go = TRAVEL.includes(k);
    if (k === 'hotel' && t.dvc && u) { const m = ahead(t).find(m => /^dvc(home|any)$/.test(m.id)); if (m && m.state === 'ahead') { add(false, 'ahead', m.id, 'Hotel', 'DVC booking opens ' + fmt(m.day, { month: 'short', day: 'numeric', ...(m.day.slice(0, 4) !== today_().slice(0, 4) && { year: 'numeric' }) })); return; } }
    add(!!l.length && !u, go ? 'tab' : 'part', go ? 'travel' : k, PARTS[k].name, !l.length ? 'Nothing added yet' : u ? `${u === l.length ? (u === 1 ? 'Not' : u === 2 ? 'Neither' : 'None') : u + ' of ' + l.length + ' not'} ${PARTS[k].ok}` : (l.length === 1 ? '' : 'All ') + PARTS[k].ok);
  });
  if (t.parts.cruise) { const u = t.parts.cruise.filter(x => !x.ok).length; if (!cruiseSpan(t)) add(false, 'sheet', 'cruiseCosts', 'Cruise', 'Dates not set'); else if (t.parts.cruise.length) add(!u, 'part', 'cruise', 'Cruise', u ? plural(u, 'item') + ' not booked' : 'All booked'); }
  const hrs = t.days.filter((d, i) => { const w = dayDiff(dateOf(t, i), today_()); return parksOf(d).length && w >= 0 && w <= 60 && [d, ...d.hops].some(p => p.park && !p.checked); }); if (hrs.length) add(false, 'day', hrs[0].id, 'Park hours', plural(hrs.length, 'day') + ' to confirm');
  const empty = t.days.filter(d => !dayAll(t, d).length && typeOf(t, d) !== 'cruise'); if (empty.length) add(false, 'day', empty[0].id, 'Open days', plural(empty.length, 'day') + ' with nothing planned');
  const blank = t.costs.filter(c => costPlan(t, c) == null && !notMissing(t, c)).length; if (blank) add(false, 'tab', 'money', 'Prices', plural(blank, 'cost') + ' still blank');
  return out.map(x => ({ ...x, note: x.note.replace(/^./, c => c.toUpperCase()) }));
}
// Packing on Today during the trip: while something is unpacked, and in the last two days to pack for home.
function packCard(t, live) {
  const l = t.parts.pack || [], ok = l.filter(x => x.ok).length, again = !t.repack && live > 0 && live >= t.days.length - 2;
  if (t.guestOf || !l.length || (ok === l.length && !again)) return '';
  return `<section><button class="day alt" style="padding:12px 14px;border-radius:14px" data-a="part" data-v="pack"><span class="f"><h3>${t.repack ? 'Packing for home' : 'Packing'}</h3><span class="dim">${ok} of ${l.length} packed</span></span><span class="txt">Open</span></button>${again && ok ? '<button class="alt" style="width:100%;margin-top:8px" data-a="repack">Start repacking for home</button><p class="dim" style="margin-top:6px">Clears the ticks so you can go through the list again.</p>' : ''}</section>`;
}
function vToday(t) {
  const live = liveDay(t), i = look != null ? Math.min(look, t.days.length - 1) : live;
  if (i < 0) {
    const w = dayDiff(t.start, today_());
    if (w < 0 && t.guestOf) return '<section><h2>Trip finished</h2><p style="margin-top:8px">The run of show is still here to look back on.</p></section>';
    if (w < 0) return `<section><h2>Trip finished</h2><p style="margin:8px 0 14px">You logged ${$c(sum(t.exps, e => e.amt))} on the trip. Your next trip can use these meal amounts as a starting point.</p><div class="g" style="display:grid;gap:10px"><button class="go" data-a="tab" data-v="money">See the money</button><button class="alt" data-a="look" data-v="0">Look back at day 1</button></div></section>`;
    const open = t.guestOf ? [] : todo(t).filter(x => x.v !== 'pack' || !t.parts.pack.length);   // packing has its own button here
    return `<section class="nowb"><p>Until you leave</p><h2>${plural(w, 'day')}</h2><p>This turns into Now and Next once the trip starts.</p><button class="go look" data-a="look" data-v="0">Preview day 1</button></section>
    ${!t.guestOf && (t.parts.pack || []).length ? `<section><button class="day alt" style="padding:12px 14px;border-radius:14px" data-a="part" data-v="pack"><span class="f"><h3>Packing</h3><span class="dim">${t.parts.pack.filter(x => x.ok).length} of ${t.parts.pack.length} packed</span></span><span class="txt">Open</span></button></section>` : ''}
    ${t.guestOf ? '' : `<section class="board"><div class="box"><div class="bh"><h2 class="f">To do</h2>${open.some(x => !x.ok) ? `<b class="cnt">${open.filter(x => !x.ok).length}</b>` : ''}</div>${todoList(open)}</div></section>`}`;
  }
  const d = t.days[i], all = dayAll(t, d), list = all.filter(x => x.meal !== 's' && x.ll !== 'missed'), open = list.filter(x => !x.done), done = list.length - open.length, ex = dayExps(t, d);
  const arrow = (to, sign, label, ok) => `<button class="alt" data-a="look" data-v="${to}" ${ok ? '' : 'disabled style="opacity:.35"'} aria-label="${label}">${sign}</button>`;
  const fish = t.parts.fish && t.fish.cabins.length;
  return `<section><div class="row">${arrow(i - 1, '‹', 'Previous day', i > 0)}<div class="f" style="text-align:center"><h3>${E(d.title)}</h3><span class="dim">${fmt(dateOf(t, i), { weekday: 'long', month: 'short', day: 'numeric' })}${i === live ? ', today' : ''}</span>${shipFacts(t, d) || d.memo ? `<span class="dim" style="display:block">${E([d.id === t.board && t.pat ? 'Port arrival ' + clock(t.pat) : '', shipFacts(t, d), d.memo].filter(Boolean).join(', '))}</span>` : ''}${skyLine(t, d, i)}</div>${arrow(i + 1, '›', 'Next day', i < t.days.length - 1)}</div>
  <div class="nowb">${open[0] ? `<p>Now, ${open[0].t ? clock(open[0].t) : 'any time'}</p><h2>${E(mealName(open[0]))}</h2><p>${open[1] ? 'Next: ' + E(mealName(open[1])) + (open[1].t ? ', ' + clock(open[1].t) : '') : 'Last thing today'}</p><button class="go" data-a="done" data-v="${E(open[0].id)}">Done</button>`
    : list.length ? `<h2>All done</h2><p>That was everything on the list.</p><button class="go" data-a="endDay" data-v="${E(d.id)}">Wrap up the day</button>`
    : `<h2>Nothing planned</h2><p>Leave it open, or add something.</p><button class="go" data-a="day" data-v="${E(d.id)}">Add a plan</button>`}</div>
  ${list.length ? `<div class="bar" role="img" aria-label="${done} of ${list.length} done"><i style="width:${done / list.length * 100}%"></i></div>` : ''}</section>
  ${t.guestOf ? '' : `<section><div class="row"><h2 class="f">Log an expense</h2><b>${$c(sum(ex, e => e.amt))} today</b></div>${expenseForm(t, d)}</section>`}
  ${fish ? `<section><button class="day alt" style="padding:12px 14px;border-radius:14px" data-a="tab" data-v="fish"><span class="f"><h3>Fish Extender</h3><span class="dim">${partNote(t, 'fish')}</span></span><span class="txt">Open</span></button></section>` : ''}
  ${i === live ? packCard(t, live) : ''}
  <section><div class="row"><h2 class="f">The day</h2><button class="txt" data-a="day" data-v="${E(d.id)}">Edit</button><button class="alt" data-a="endDay" data-v="${E(d.id)}">End day</button></div><ul>${all.map(x => itemRow(t, x)).join('') || '<li class="dim">Nothing on the list.</li>'}</ul></section>`;
}
function expenseForm(t, d) {
  const meals = d.items.filter(x => x.kind === 'meal').sort(byTime), next = meals.find(x => x.meal !== 's' && !wasLogged(t, x.id));
  const opts = [
    ...meals.map(x => ['i:' + x.id, E(mealName(x)) + (x.budget != null ? ' ' + balanceWord(x.budget, spentOn(t, x.id)) : '')]),
    ...t.costs.filter(c => c.onTrip && c.calc !== 'meals' && c.name !== 'Other').map(c => { const p = costPlan(t, c); return ['c:' + c.id, E(c.name) + (p != null ? ' ' + balanceWord(p, costSpent(t, c)) : '')]; }),
    ['food', 'Other food'], ['other', 'Something else'],
  ];
  const on = next ? 'i:' + next.id : opts[0][0]; opts.sort((a, b) => (b[0] === on) - (a[0] === on));   // the likely one comes first; the rest scroll sideways on a phone
  return `<form data-f="expense" data-v="${E(d.id)}" style="display:grid;gap:10px">${radios('what', opts, on, true)}<div class="sp"><input id="xa" name="amt" inputmode="decimal" placeholder="$" aria-label="Amount" autocomplete="off" required><button class="go">Log it</button><input id="xn" name="note" placeholder="Note, optional" aria-label="Note" maxlength="60"></div></form>`;
}

// ── Money ──
function vMoney(t, only) {   // the wide screen shows both halves side by side
  const rows = t.costs.map(c => ({ c, plan: costPlan(t, c), spent: costSpent(t, c) })), ahead = rows.filter(r => !r.c.onTrip), aside = rows.filter(r => r.c.onTrip && !(r.c.calc === 'meals' && quietMeals(t)));   // no meals line when the ship feeds you
  const blank = rows.filter(r => r.plan == null && !notMissing(t, r.c)).length, setAside = sum(aside, r => r.plan), logged = sum(t.exps, e => e.amt);
  const view = only || moneyView, seg = only ? '' : `<div class="seg">${[['costs', 'Costs'], ['exps', 'Expenses']].map(([k, l]) => `<button class="${moneyView === k ? 'go' : 'alt'}" data-a="moneyView" data-v="${k}" aria-pressed="${moneyView === k}">${l}</button>`).join('')}</div>`;
  if (view === 'exps') {
    const head = n => `<thead><tr><th scope="col">${n}</th><th scope="col">Budgeted</th><th scope="col">Actual</th><th scope="col">Diff</th></tr></thead>`;
    const tr = (n, p, a, c) => `<tr class="${c || ''}"><th scope="row">${E(n)}</th><td>${p == null ? '' : $c(p)}</td><td>${$c(a)}</td><td>${p == null ? '' : balance(p, a)}</td></tr>`;
    return seg + `<section><table class="bt">${head('Whole trip')}<tbody>${tr('Total', setAside, logged, 'tot')}${aside.map(r => tr(r.c.name, r.plan ?? (r.spent ? 0 : null), r.spent)).join('')}</tbody></table><p class="dim" style="margin-top:10px"><span class="left">($20)</span> is money left. <span class="over">$10</span> is over budget.</p></section>
    <section><div class="row"><h2 class="f">Day by day</h2><button class="txt" data-a="tab" data-v="today">Log one</button></div>${t.days.map((d, i) => {
      const loose = dayExps(t, d).filter(e => !e.item), meals = d.items.filter(x => x.kind === 'meal' && (x.budget != null || wasLogged(t, x.id))).sort(byTime);
      return meals.length || loose.length ? `<table class="bt" style="margin-bottom:22px">${head(fmt(dateOf(t, i), { weekday: 'short', month: 'short', day: 'numeric' }))}<tbody>${meals.map(x => tr(mealName(x), x.budget, spentOn(t, x.id))).join('')}${loose.map(e => tr(expName(t, e), null, e.amt)).join('')}</tbody></table>` : '';
    }).join('') || '<p class="dim">Nothing budgeted or logged yet.</p>'}</section>`;
  }
  const payState = c => isPaid(t, c) ? ', paid' : paidSoFar(t, c) ? `, ${$c(paidSoFar(t, c))} paid, ${$c(owed(t, c))} left` : ', not paid yet';
  const due = c => c.due && !c.onTrip && !isPaid(t, c) ? `<span class="${dayDiff(c.due, today_()) < 0 ? 'warn' : 'dim'}" style="display:block">${dueText(c)}</span>` : '';
  // Unpaid costs with a date come first, soonest at the top.
  const rank = r => r.c.due && !isPaid(t, r.c) ? r.c.due : '9'; ahead.sort((a, b) => rank(a).localeCompare(rank(b)));
  const line = ({ c, plan }) => `<button class="mo" data-a="cost" data-v="${E(c.id)}"><span class="row"><b class="f">${E(c.name)}</b>${onPoints(t, c) ? `<b>${(p => p.n && !p.part ? plural(p.n, 'point') : 'Points')(tripPoints(t))}</b>` : plan == null ? `<span class="txt">${c.calc === 'meals' ? 'Plan meals' : c.calc === 'palo' ? 'Add a price' : c.calc ? 'Set dates' : 'Add cost'}</span>` : `<b>${$c(plan)}</b>`}</span><span class="dim">${onPoints(t, c) ? 'Paid with DVC points' : plan == null ? 'Blank until you know it' : c.calc === 'meals' ? 'Added up from the meals on each day' : isLane(c) && laneBudget(t) != null ? 'Added up from your park days' : isExc(c) && excBudget(t) != null ? 'Added up from your cruise days' : (TRAVEL_COST[c.name] && travelSum(t, c) != null) || (isEvent(c) && eventBudget(t) != null) ? 'Added up from ' + (isEvent(c) ? 'your park days' : c.name === 'Hotel' ? 'your hotels' : 'Travel') + (n => n ? `, ${n} without a price` : '')(unpriced(t, c)) + (c.onTrip ? '' : payState(c)) : c.calc === 'palo' ? `${plural(paloFor(t), 'person', 'people')} at ${$c(t.palo)}` : c.calc === 'drinks' ? `${plural(t.nights, 'night')}: ${[t.drink && t.adults && `${plural(t.adults, 'adult')} at ${$c(t.drink)}`, t.drinkKid && t.kids && `${plural(t.kids, 'kid')} at ${$c(t.drinkKid)}`].filter(Boolean).join(', ') || 'nothing set'}` : c.calc ? `Worked out from ${plural(t.nights, 'night')}` : c.onTrip ? 'Your budget' : (c.guess ? 'Your guess' : 'Booked price') + payState(c)}</span>${due(c)}${c.memo ? `<span class="cn">${E(c.memo)}</span>` : ''}</button>`;
  return seg + `<section><div class="sum">${[[sum(ahead, r => paidSoFar(t, r.c)), 'Paid'], [sum(ahead, r => owed(t, r.c)), 'Still to pay'], [setAside, 'Set aside']].map(([n, l]) => `<div><b>${$0(n)}</b><span class="dim">${l}</span></div>`).join('')}</div>
    ${blank ? `<p class="warn" style="margin-top:10px">${plural(blank, 'cost')} ${blank === 1 ? 'is' : 'are'} blank and not in these totals.</p>` : ''}</section>
  <div class="segc by" role="group" aria-label="Show costs">${[['cat', 'By category'], ['plan', 'Payment plan']].map(([k, l]) => `<button class="${moneyBy === k ? 'on' : ''}" data-a="moneyBy" data-v="${k}" aria-pressed="${moneyBy === k}">${l}</button>`).join('')}</div>` + (moneyBy === 'plan' ? vPlanPay(t) : `<section><div class="row"><h2 class="f">Pay ahead</h2><button class="txt" data-a="sheet" data-v="addCosts">Add costs</button></div>${(l => l.length ? `<p class="dim">${l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0]} ${l.length > 1 || /s$/.test(l[0]) ? 'use' : 'uses'} the amount you typed until you add a price to a booking or event. Then the total from there takes over, so price every one.</p>` : '')(t.costs.filter(c => c.plan != null && takesOver(t, c)).map(c => E(c.name)))}${ahead.map(line).join('') || '<p class="dim">Nothing yet.</p>'}</section>
  <section><div class="row"><h2>Set aside for the trip</h2></div><p class="dim">Expenses you log count against these.</p>${aside.map(line).join('')}${askPalo(t) ? '<button class="mo" data-a="sheet" data-v="palo"><span class="row"><b class="f">Palo?</b><span class="txt">Add a price</span></span><span class="dim">The one meal that isn\'t in your fare</span></button>' : ''}</section>`);
}

// ── Packing, for guests: their own things plus anything shared ──
function vPack(t) {
  const l = t.parts.pack || [], own = t.me ? l.filter(x => x.who === t.me || !x.who) : l;
  return `<section><div class="row"><h2 class="f">${t.me ? E(t.me) + "'s packing" : 'Packing'}</h2>${t.names.length ? '<button class="txt" data-a="whoAmI">Not you?</button>' : ''}</div><p class="dim">${own.filter(x => x.ok).length} of ${own.length} packed</p><ul>${own.map(x => `<li class="it"><button class="ck" data-a="lineOk" data-v="${E(x.id)}" aria-pressed="${x.ok}" aria-label="Packed: ${E(x.x)}"><i>${x.ok ? '✓' : ''}</i></button><span class="f">${E(x.x)}${x.who ? '' : '<br><span class="dim">Shared</span>'}</span></li>`).join('') || '<li class="dim">Nothing to pack yet.</li>'}</ul></section>`;
}

// ── Travel: flights, rentals and rides, in the order they happen ──
function vTravel(t) {
  const all = TRAVEL.flatMap(k => (t.parts[k] || []).map(x => ({ x, k, i: t.days.findIndex(d => d.id === x.day) }))).sort((a, b) => (a.i < 0 ? 99 : a.i) - (b.i < 0 ? 99 : b.i) || byTime(a.x, b.x));
  const priced = all.filter(a => a.x.fee != null), unpriced = all.filter(a => a.x.fee == null && !(a.x.f && a.x.f.type === 'own') && !inRoundTrip(t, a.x)).length, booked = all.filter(a => a.x.ok).length; let day = null, part = '';
  return `<section><div class="row"><h2 class="f">Transportation</h2></div>${all.length ? `<div class="sum counts"><div><b>${booked} of ${all.length}</b><span class="dim">Booked</span></div><div>${priced.length ? `<b>${$c(sum(priced, a => a.x.fee))}</b><span class="dim">Added so far${unpriced ? `, ${unpriced} without a price` : ''}</span>` : '<b aria-hidden="true">–</b><span class="dim">No prices yet</span>'}</div></div>` : '<p>Add each flight and booking once. They show on their travel day, in the run of show, and in Money if you add a price.</p>'}
  ${all.map(({ x, k, i }) => { const g = legAt(t, i), top = g && g.name !== part ? legHead(g) : ''; if (g) part = g.name; const h = top + (i !== day ? `<h3 class="zone">${i < 0 ? 'No day yet' : dayLabel(t, i) + (/^Day \d+$/.test(t.days[i].title) ? '' : ', ' + E(t.days[i].title))}</h3>` : ''); day = i; return h + `<div class="tcard">${k === 'flight' ? flightCard(t, x) : rideCard(t, x)}</div>`; }).join('')}</section>
  <section><div class="row"><h2>Add</h2></div><div class="adds"><button class="tile fly" data-a="flight" data-v="new"><i aria-hidden="true">✈️</i><b>Flight</b></button><button class="tile" data-a="ride" data-v=""><i aria-hidden="true">🚗</i><b>Transportation</b><small>Rental car, rideshare, parking</small></button></div></section>`;
}
