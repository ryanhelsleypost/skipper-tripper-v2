// The four main screens. Each returns HTML; draw() puts the current one on the page.
let look = null, filter = '', moneyView = 'costs', drawnOn = '';

const WAVE = '<path fill="#1d5c94" d="M0 66q40-14 80 0t80 0 80 0 80 0 80 0 80 0 80 0 80 0V96H0z"/><path fill="#2f86c4" d="M0 80q40-12 80 0t80 0 80 0 80 0 80 0 80 0 80 0 80 0V96H0z"/>';
const ART = {
  ship: '<circle cx="480" cy="34" r="20" fill="#ffc83d"/><path fill="#fff" d="M236 38h120l10 14H226z"/><path fill="#dbe8f4" d="M256 26h84v12h-84z"/><path fill="#d8412f" d="M276 8h14l3 18h-18zM308 8h14l3 18h-18z"/><path fill="#0a2340" d="M206 52h196l-20 30H226z"/><path stroke="#ffc83d" stroke-width="3" d="M213 60h184"/>' + WAVE,
  park: '<g stroke="#ffc83d" stroke-width="3" fill="none"><circle cx="478" cy="44" r="34"/><path d="M478 10v68M444 44h68M454 20l48 48M502 20l-48 48M478 44l-18 52M478 44l18 52"/></g><path d="M40 96C90 96 100 26 142 26s40 58 84 58 44-44 82-44 42 56 92 56" fill="none" stroke="#fff" stroke-width="5"/><path stroke="#6fa3d3" stroke-width="3" d="M112 48v48M142 28v68M172 48v48M280 50v46M308 42v54M336 54v42"/><path fill="#d8412f" d="M124 14h13v12h-13zM141 12h13v12h-13z"/>',
  city: '<circle cx="180" cy="26" r="16" fill="#ffc83d"/><path fill="#1d5c94" d="M0 60h50V40h46v20h60V30h44v30h60V44h50v16h50V28h46v32h60V42h54v18h120v36H0z"/><path fill="#2f86c4" d="M20 96V66h50v30zM100 96V52h40v44zM230 96V34h16V20h6V6h4v14h6v14h16v62zM330 96V58h48v38zM420 96V46l22-14 22 14v50zM520 96V62h60v34z"/><path stroke="#ffe08a" stroke-width="4" stroke-dasharray="4 7" d="M112 60v32M126 60v32M242 44v48M262 44v48M345 66v26M362 66v26M436 54v38M450 54v38M540 70v22M560 70v22"/>',
};
const TABS = ['plan', 'travel', 'show', 'today', 'money', 'fish', 'pack'];
// Which tabs show: guests never get Plan or Money.
const tabsFor = t => t.guestOf ? ['today', 'show', ...(t.parts.pack ? ['pack'] : []), ...(t.parts.fish ? ['fish'] : [])] : ['plan', 'travel', 'show', 'today', 'money'];

// Big screens get a side menu, more columns, and sheets as a panel beside the page. The button in the header
// switches back to one column; that choice stays on this device and is never synced.
const roomy = matchMedia('(min-width:1000px)');
let oneColumn = false; try { oneColumn = localStorage.getItem(KEY + '-layout') === 'one'; } catch (e) {}
const isWide = () => roomy.matches && !oneColumn && !!trip();
roomy.addEventListener('change', () => { if (S) draw(); });

function draw() {
  drawnOn = today_();
  const t = trip(), wide = isWide();
  document.body.classList.toggle('wide', wide); $('#lay').hidden = !roomy.matches || !t; $('#lay').textContent = wide ? 'One column' : 'Spread out';
  $('#nav').hidden = !t; $('#hd').className = t ? '' : 'none';
  if (!t) {
    document.body.classList.remove('guest');
    $('#tn').textContent = 'Where to?'; $('#ts').textContent = 'Plan it, run it, and know what it cost.'; $('#art').innerHTML = ART.ship;
    $('#m').innerHTML = `<section style="display:grid;gap:12px"><h2>No trips yet</h2><p>A new trip asks for a type, a name, dates and who's going. You add flights, parks or a cruise only if you need them.</p><button class="go" data-a="sheet" data-v="newTrip">Start a trip</button><button class="alt" data-a="sample">Look around with a sample trip</button><button class="alt" data-a="sheet" data-v="join">Join with a code</button><button class="txt" data-a="sheet" data-v="backup">Restore from a backup</button></section>`;
    return;
  }
  const tabs = tabsFor(t); document.body.classList.toggle('guest', !!t.guestOf);
  if (!tabs.includes(S.tab) && !(S.tab === 'fish' && t.parts.fish)) S.tab = tabs[0];
  document.querySelectorAll('nav button').forEach(b => { b.hidden = !tabs.includes(b.dataset.v); const on = b.dataset.v === S.tab || (S.tab === 'fish' && b.dataset.v === 'plan'); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  const i = liveDay(t), w = dayDiff(t.start, today_());
  $('#tn').textContent = t.name;
  $('#ts').textContent = fmt(t.start, { month: 'short', day: 'numeric' }) + ' to ' + fmt(endOf(t), { month: 'short', day: 'numeric' }) + (i >= 0 ? `, day ${i + 1} of ${t.days.length}` : w > 0 ? `, ${plural(w, 'day')} to go` : ', finished');
  $('#art').innerHTML = t.parts.parks ? ART.park : t.parts.cruise ? ART.ship : ART.city;
  $('#m').dataset.tab = S.tab;
  $('#m').innerHTML = { plan: vPlan, show: vShow, today: vToday, money: wide ? t => ['costs', 'exps'].map(k => `<div>${vMoney(t, k)}</div>`).join('') : vMoney, fish: vFish, pack: vPack, travel: vTravel }[S.tab](t);
}

// ── Plan ──
function partNote(t, k) {
  if (k === 'fish') { const c = t.fish.cabins; return c.length ? `${c.filter(x => x.done).length} of ${c.length} delivered` : 'no cabins'; }
  const l = t.parts[k];
  if (k === 'cruise') return cruiseSpan(t) ? plural(t.nights, 'night') : 'set dates';
  return l.length ? `${l.filter(x => x.ok).length} of ${l.length}` : 'add details';
}
function hoursNote(p) {   // p is a day or a hop: anything with hours and checked
  if (!p.hours) return '<span class="warn">Park hours not set</span>';
  if (!p.checked) return `<span class="dim">Usually ${E(p.hours)}</span>`;
  const a = dayDiff(today_(), p.checked);
  return a > 14 ? `<span class="warn">${E(p.hours)}, checked ${plural(a, 'day')} ago. Check again</span>` : `<span class="dim">${E(p.hours)}, checked ${a < 1 ? 'today' : a === 1 ? 'yesterday' : a + ' days ago'}</span>`;
}
// Park days, cruise days, and every park visit with hops counted (two parks in a day is two).
function tripCounts(t) {
  const s = cruiseSpan(t), parkDays = t.days.filter(d => typeOf(t, d) === 'park' || parksOf(d).some(p => !WATER.includes(p))).length, water = t.days.filter(d => typeOf(t, d) === 'water' || parksOf(d).some(p => WATER.includes(p))).length, visits = sum(t.days, d => parksOf(d).length);
  const out = []; if (t.parts.parks || parkDays) out.push([parkDays, parkDays === 1 ? 'Park day' : 'Park days']); if (s) out.push([s[1] - s[0] + 1, 'Cruise days']);
  if (t.parts.parks || visits) out.push([visits, visits === 1 ? 'Park, with hops' : 'Parks, with hops']); if (water) out.push([water, water === 1 ? 'Water park day' : 'Water park days']);
  return out;
}
function vPlan(t) {
  const n = liveDay(t), ks = Object.keys(PARTS).filter(k => t.parts[k] && k !== 'parks' && !TRAVEL.includes(k));
  return `<section><div class="row"><h2 class="f">On this trip</h2><button class="txt" data-a="sheet" data-v="parts">Add or remove</button></div>${(l => l.length ? `<div class="sum counts">${l.map(([n, x]) => `<div><b>${n}</b><span class="dim">${x}</span></div>`).join('')}</div>` : '')(tripCounts(t))}
    <div class="wrap pcs">${ks.map(k => `<button data-a="${k === 'fish' ? 'tab' : 'part'}" data-v="${k}">${PARTS[k].name} <small>${partNote(t, k)}</small></button>`).join('') }<button data-a="tab" data-v="travel">Travel <small>${(l => l.length ? l.filter(x => x.ok).length + ' of ' + l.length : 'add details')(TRAVEL.flatMap(k => t.parts[k] || []))}</small></button><button data-a="sheet" data-v="meals">Meals <small>${t.rates ? $c(dailyRate(t)) + ' a day' : 'set amounts'}</small></button></div></section>
  <section><div class="row"><h2 class="f">Days</h2><button class="txt" data-a="sheet" data-v="editTrip">Edit trip</button></div><ul class="days" style="--lead:${toDate(t.start).getDay() + 1}">${t.days.map((d, i) => {
    const s = dateOf(t, i), all = dayAll(t, d), ll = all.filter(x => x.kind === 'll').length, ml = d.items.filter(x => x.meal), o = all.length - ll - ml.length;
    const bits = [typeOf(t, d) === 'cruise' && !isAuto(d) ? SHIP_DAYS[shipDay(t, d)] : '', o ? plural(o, 'plan') : ll || ml.length ? '' : 'Nothing planned', ml.length ? 'Meals ' + $c(sum(ml, x => x.budget)) : '', ll ? ll + ' Lightning Lane' : ''].filter(Boolean).join(', ');
    const rows = isWide() ? showRows(t, d).filter(x => x.t && x.kind !== 'park') : [];
    const peek = rows.length ? `<span class="peek">${rows.slice(0, 5).map(x => `<span class="k-${E(x.kind || 'plan')} ${x.done ? 'done' : ''}"><time>${clock(x.t)}</time> ${E(x.x)}</span>`).join('')}${rows.length > 5 ? `<span class="dim">${rows.length - 5} more</span>` : ''}</span>` : '';
    return `<li class="${i === n ? 'now ' : ''}ty-${typeOf(t, d) || 'none'}"><button class="day" data-a="day" data-v="${E(d.id)}"><span class="dt">${fmt(s, { weekday: 'short' })}<b>${toDate(s).getDate()}</b></span><span class="f"><h3>${E(d.title)}</h3><span class="dim">${bits}</span>${(t.parts.flight || []).filter(x => x.day === d.id && (!isWide() || !x.t)).map(x => `<br><span class="dim">${E(x.x)}${x.t ? ', ' + clock(x.t) : ''}</span>`).join('')}${parksOf(d).length ? '<br>' + hoursNote([d, ...d.hops].find(p => p.park)) : ''}${peek}</span></button></li>`;
  }).join('')}</ul></section>${isWide() ? planExtras(t) : ''}`;
}

// What a big screen has room for under the calendar.
function planExtras(t) {
  const open = stillOpen(t), aside = t.costs.filter(c => c.onTrip), ahead = t.costs.filter(c => !c.onTrip), logged = sum(t.exps, e => e.amt), set = sum(aside, c => costPlan(t, c));
  return `<section><div class="row"><h2>Still open</h2></div><ul class="days">${open.map(x => `<li><button class="day" data-a="${x[0]}" data-v="${E(x[1])}"><span class="f">${E(x[2])}</span><span class="txt">Open</span></button></li>`).join('') || '<li class="it">Everything is set.</li>'}</ul></section>
  <section><div class="row"><h2 class="f">Money</h2><button class="txt" data-a="tab" data-v="money">Open</button></div><table class="bt"><tbody>${[['Paid', $0(sum(ahead.filter(c => c.paid), c => costPlan(t, c)))], ['Still to pay', $0(sum(ahead.filter(c => !c.paid), c => costPlan(t, c)))], ['Set aside for the trip', $0(set)], ['Logged so far', $c(logged)], ['Left to spend', balance(set, logged)]].map(([l, n]) => `<tr><th scope="row">${l}</th><td>${n}</td></tr>`).join('')}</tbody></table></section>`;
}

// ── Run of show ──
const LL_NOTE = { got: 'booked', missed: "didn't get it" };
// Under a restaurant's name: which meal it is, and whether it's reserved.
const mealNote = x => x.meal && x.x !== MEALS[x.meal][0] ? MEALS[x.meal][0] + (x.res ? ', reservation booked' : '') : '';
function showRows(t, d) {
  const l = dayAll(t, d).map(x => ({ t: x.t, kind: x.kind, x: x.x, done: x.done, id: x.id, budget: x.budget ?? null, spent: wasLogged(t, x.id) ? spentOn(t, x.id) : null,
    note: x.part ? PARTS[x.part].name + (x.ok ? ', ' + PARTS[x.part].ok : '') : x.kind === 'll' ? 'Lightning Lane, ' + (LL_NOTE[x.ll] || 'wished for') : x.kind === 'exc' ? 'Excursion' + (x.fee != null && !t.guestOf ? ', ' + $c(x.fee) : '') : mealNote(x),
    warn: x.part && !x.ok ? `Not ${PARTS[x.part].ok} yet` : '' }));
  // The run-up to a flight, and giving a rental back.
  (t.parts.flight || []).forEach(x => { const i = t.days.findIndex(y => y.id === x.day); (leavePlan(x) || []).forEach(([what, at, back]) => { if (i >= 0 && t.days[i - back] === d) l.push({ t: at, kind: 'travel', x: what + (what === 'At the airport' ? '' : ' for the airport').replace('up for the airport', 'up'), note: x.x, id: x.id, done: x.done, budget: null, spent: null }); }); });
  (t.parts.car || []).filter(x => x.f && x.f.endDay === d.id).forEach(x => l.push({ t: x.f.endT, kind: 'travel', x: 'Return the rental car', note: [x.f.company, x.f.endAt].filter(Boolean).join(', '), id: x.id, budget: null, spent: null }));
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
  return `<section><div class="row"><h2 class="f">Run of show</h2>${n >= 0 ? '<button class="txt" data-a="jump">Jump to today</button>' : ''}</div>
  <div class="wrap">${filters.map(([k, l]) => `<button class="${filter === k ? 'go' : 'alt'}" style="font-size:15px" data-a="filter" data-v="${k}" aria-pressed="${filter === k}">${l}</button>`).join('')}</div>
  ${t.days.map((d, i) => {
    const rows = showRows(t, d), plan = sum(d.items, x => x.kind === 'meal' ? x.budget : 0), spent = sum(dayExps(t, d), e => e.amt), dt = fmt(dateOf(t, i), { weekday: 'short', month: 'short', day: 'numeric' });
    return `<div class="sd"><div class="dh ${i === n ? 'on' : ''}" id="day${i}"><div class="f"><b>${dt}${/^Day \d+$/.test(d.title) ? '' : ', ' + E(d.title)}</b><small>Day ${i + 1}${i === n ? ', today' : ''}${plan ? `, meals ${$0(plan)} planned` : ''}${spent ? `, ${$0(spent)} spent` : ''}</small></div><button data-a="day" data-v="${E(d.id)}" aria-label="Add to ${dt}">Add</button></div>
    ${rows.map(x => `<button class="sr k-${E(x.kind || 'plan')} ${x.done ? 'done' : ''}" ${x.id ? `data-a="edit" data-v="${E(x.id)}"` : `data-a="${x.kind === 'park' ? 'day' : 'endDay'}" data-v="${E(d.id)}"`}><time>${x.label || (x.t ? clock(x.t) : x.kind === 'spent' ? '' : 'Any time')}</time><span class="ln"></span>
      <span><b>${E(x.x)}</b>${x.html || ''}${x.note ? `<em>${E(x.note)}</em> ` : ''}${x.warn ? `<span class="warn">${E(x.warn)}</span>` : ''}${x.budget != null && x.spent != null ? `<em>${$c(x.spent)} spent of ${$c(x.budget)}</em>` : ''}</span>
      <span style="text-align:right">${x.budget != null ? balance(x.budget, x.spent || 0, 'b') + `<em>${x.budget >= (x.spent || 0) ? 'left' : 'over'}</em>` : x.spent != null ? `<b>${$c(x.spent)}</b><em>spent</em>` : ''}</span></button>`).join('') || `<p class="dim" style="padding:14px 0">${filter ? 'None this day.' : 'Wide open.'}</p>`}</div>`;
  }).join('')}</section>`;
}

// ── Today ──
function itemRow(t, x, extra = '') {
  const under = x.kind === 'll' ? '<span class="dim">Lightning Lane' + (x.ll ? ', ' + LL_NOTE[x.ll] : '') + '</span>'
    : x.kind === 'meal' ? t.guestOf ? (mealNote(x) && `<span class="dim">${mealNote(x)}</span>`) : `<span class="dim">${mealNote(x) ? mealNote(x) + ', ' : ''}${x.budget != null ? balance(x.budget, spentOn(t, x.id)) + (spentOn(t, x.id) > x.budget ? ' over' : ' left') : wasLogged(t, x.id) ? $c(spentOn(t, x.id)) + ' spent' : 'No budget'}</span>`
    : x.part ? `<span class="${x.ok ? 'dim' : 'warn'}">${x.ok ? '' : 'Not '}${PARTS[x.part].ok}${x.ok ? '' : ' yet'}</span>` : '';
  return `<li class="it ${x.done ? 'done' : ''}">${t.guestOf ? '' : `<button type="button" class="ck" data-a="done" data-v="${E(x.id)}" aria-pressed="${x.done}" aria-label="Done: ${E(x.x)}"><i>${x.done ? '✓' : ''}</i></button>`}<time>${clock(x.t)}</time><span class="f">${E(x.x)}${under ? '<br>' + under : ''}</span>${extra}</li>`;
}
function stillOpen(t) {
  const out = [];
  Object.keys(PARTS).forEach(k => {
    const l = t.parts[k]; if (!l || k === 'parks' || (TRAVEL.includes(k) && !l.length)) return;
    if (k === 'fish') { const g = t.fish.groups.flatMap(g => g.gifts).filter(x => !x.done).length; if (!t.fish.cabins.length) out.push(['tab', 'fish', 'Fish Extender: no cabins yet']); else if (g) out.push(['tab', 'fish', `Fish Extender: ${plural(g, 'gift')} to get ready`]); return; }
    const u = l.filter(x => !x.ok).length;
    if (!l.length && k === 'cruise' && cruiseSpan(t)) return;
    if (!l.length) out.push(['part', k, PARTS[k].name + ': nothing added yet']); else if (u) out.push([TRAVEL.includes(k) ? 'tab' : 'part', TRAVEL.includes(k) ? 'travel' : k, `${PARTS[k].name}: ${u} not ${PARTS[k].ok}`]);
  });
  if (t.parts.cruise && !cruiseSpan(t)) out.push(['sheet', 'cruiseCosts', 'Cruise dates not set']);
  const hrs = t.days.filter((d, i) => { const w = dayDiff(dateOf(t, i), today_()); return parksOf(d).length && w >= 0 && w <= 60 && [d, ...d.hops].some(p => p.park && !p.checked); }); if (hrs.length) out.push(['day', hrs[0].id, plural(hrs.length, 'park day') + ' with hours to confirm']);
  const empty = t.days.filter(d => !dayAll(t, d).length); if (empty.length) out.push(['day', empty[0].id, plural(empty.length, 'day') + ' wide open']);
  const blank = t.costs.filter(c => costPlan(t, c) == null).length; if (blank) out.push(['tab', 'money', plural(blank, 'cost') + ' still blank']);
  return out;
}
function vToday(t) {
  const live = liveDay(t), i = look != null ? Math.min(look, t.days.length - 1) : live;
  if (i < 0) {
    const w = dayDiff(t.start, today_());
    if (w < 0 && t.guestOf) return '<section><h2>Trip finished</h2><p style="margin-top:8px">The run of show is still here to look back on.</p></section>';
    if (w < 0) return `<section><h2>Trip finished</h2><p style="margin:8px 0 14px">You logged ${$c(sum(t.exps, e => e.amt))} on the trip. Your next trip can use these meal amounts as a starting point.</p><div class="g" style="display:grid;gap:10px"><button class="go" data-a="tab" data-v="money">See the money</button><button class="alt" data-a="look" data-v="0">Look back at day 1</button></div></section>`;
    const open = t.guestOf ? [] : stillOpen(t);
    return `<section class="nowb"><p>Until you leave</p><h2>${plural(w, 'day')}</h2><p>This turns into Now and Next once the trip starts.</p><button class="go look" data-a="look" data-v="0">Preview day 1</button></section>
    ${t.guestOf ? '' : '<section><div class="row"><h2>Still open</h2></div>'}<ul class="days">${t.guestOf ? '' : open.map(x => `<li><button class="day" data-a="${x[0]}" data-v="${E(x[1])}"><span class="f">${E(x[2])}</span><span class="txt">Open</span></button></li>`).join('') || '<li class="it">Everything is set.</li>'}</ul>${t.guestOf ? '' : '</section>'}`;
  }
  const d = t.days[i], all = dayAll(t, d), list = all.filter(x => x.meal !== 's' && x.ll !== 'missed'), open = list.filter(x => !x.done), done = list.length - open.length, ex = dayExps(t, d);
  const arrow = (to, sign, label, ok) => `<button class="alt" data-a="look" data-v="${to}" ${ok ? '' : 'disabled style="opacity:.35"'} aria-label="${label}">${sign}</button>`;
  const fish = t.parts.fish && t.fish.cabins.length;
  return `<section><div class="row">${arrow(i - 1, '‹', 'Previous day', i > 0)}<div class="f" style="text-align:center"><h3>${E(d.title)}</h3><span class="dim">${fmt(dateOf(t, i), { weekday: 'long', month: 'short', day: 'numeric' })}${i === live ? ', today' : ''}</span></div>${arrow(i + 1, '›', 'Next day', i < t.days.length - 1)}</div>
  <div class="nowb">${open[0] ? `<p>Now, ${open[0].t ? clock(open[0].t) : 'any time'}</p><h2>${E(open[0].x)}</h2><p>${open[1] ? 'Next: ' + E(open[1].x) + (open[1].t ? ', ' + clock(open[1].t) : '') : 'Last thing today'}</p><button class="go" data-a="done" data-v="${E(open[0].id)}">Done</button>`
    : list.length ? `<h2>All done</h2><p>That was everything on the list.</p><button class="go" data-a="endDay" data-v="${E(d.id)}">Wrap up the day</button>`
    : `<h2>Nothing planned</h2><p>Leave it open, or add something.</p><button class="go" data-a="day" data-v="${E(d.id)}">Add a plan</button>`}</div>
  ${list.length ? `<div class="bar" role="img" aria-label="${done} of ${list.length} done"><i style="width:${done / list.length * 100}%"></i></div>` : ''}</section>
  ${t.guestOf ? '' : `<section><div class="row"><h2 class="f">Log an expense</h2><b>${$c(sum(ex, e => e.amt))} today</b></div>${expenseForm(t, d)}</section>`}
  ${fish ? `<section><button class="day alt" style="padding:12px 14px;border-radius:14px" data-a="tab" data-v="fish"><span class="f"><h3>Fish Extender</h3><span class="dim">${partNote(t, 'fish')}</span></span><span class="txt">Open</span></button></section>` : ''}
  <section><div class="row"><h2 class="f">The day</h2><button class="txt" data-a="day" data-v="${E(d.id)}">Edit</button><button class="alt" data-a="endDay" data-v="${E(d.id)}">End day</button></div><ul>${all.map(x => itemRow(t, x)).join('') || '<li class="dim">Nothing on the list.</li>'}</ul></section>`;
}
function expenseForm(t, d) {
  const meals = d.items.filter(x => x.kind === 'meal').sort(byTime), next = meals.find(x => x.meal !== 's' && !wasLogged(t, x.id));
  const opts = [
    ...meals.map(x => ['i:' + x.id, E(x.x) + (x.budget != null ? ' ' + balance(x.budget, spentOn(t, x.id)) : '')]),
    ...t.costs.filter(c => c.onTrip && c.calc !== 'meals' && c.name !== 'Other').map(c => { const p = costPlan(t, c); return ['c:' + c.id, E(c.name) + (p != null ? ' ' + balance(p, costSpent(t, c)) : '')]; }),
    ['food', 'Other food'], ['other', 'Something else'],
  ];
  return `<form data-f="expense" data-v="${E(d.id)}" style="display:grid;gap:10px">${radios('what', opts, next ? 'i:' + next.id : opts[0][0], true)}<div class="sp"><input id="xa" name="amt" inputmode="decimal" placeholder="$" aria-label="Amount" autocomplete="off" required><input id="xn" name="note" placeholder="Note, optional" aria-label="Note" maxlength="60"><button class="go">Log it</button></div></form>`;
}

// ── Money ──
function vMoney(t, only) {   // the wide screen shows both halves side by side
  const rows = t.costs.map(c => ({ c, plan: costPlan(t, c), spent: costSpent(t, c) })), ahead = rows.filter(r => !r.c.onTrip), aside = rows.filter(r => r.c.onTrip);
  const blank = rows.filter(r => r.plan == null).length, setAside = sum(aside, r => r.plan), logged = sum(t.exps, e => e.amt);
  const view = only || moneyView, seg = only ? '' : `<div class="seg">${[['costs', 'Costs'], ['exps', 'Expenses']].map(([k, l]) => `<button class="${moneyView === k ? 'go' : 'alt'}" data-a="moneyView" data-v="${k}" aria-pressed="${moneyView === k}">${l}</button>`).join('')}</div>`;
  if (view === 'exps') {
    const head = n => `<thead><tr><th scope="col">${n}</th><th scope="col">Budgeted</th><th scope="col">Actual</th><th scope="col">Diff</th></tr></thead>`;
    const tr = (n, p, a, c) => `<tr class="${c || ''}"><th scope="row">${E(n)}</th><td>${p == null ? '' : $c(p)}</td><td>${$c(a)}</td><td>${p == null ? '' : balance(p, a)}</td></tr>`;
    return seg + `<section><table class="bt">${head('Whole trip')}<tbody>${tr('Total', setAside, logged, 'tot')}${aside.map(r => tr(r.c.name, r.plan ?? (r.spent ? 0 : null), r.spent)).join('')}</tbody></table><p class="dim" style="margin-top:10px"><span class="left">($20)</span> is money left. <span class="over">$10</span> is over budget.</p></section>
    <section><div class="row"><h2 class="f">Day by day</h2><button class="txt" data-a="tab" data-v="today">Log one</button></div>${t.days.map((d, i) => {
      const loose = dayExps(t, d).filter(e => !e.item), meals = d.items.filter(x => x.kind === 'meal' && (x.budget != null || wasLogged(t, x.id))).sort(byTime);
      return meals.length || loose.length ? `<table class="bt" style="margin-bottom:22px">${head(fmt(dateOf(t, i), { weekday: 'short', month: 'short', day: 'numeric' }))}<tbody>${meals.map(x => tr(x.x, x.budget, spentOn(t, x.id))).join('')}${loose.map(e => tr(expName(t, e), null, e.amt)).join('')}</tbody></table>` : '';
    }).join('') || '<p class="dim">Nothing budgeted or logged yet.</p>'}</section>`;
  }
  const line = ({ c, plan }) => `<button class="mo" data-a="cost" data-v="${E(c.id)}"><span class="row"><b class="f">${E(c.name)}</b>${plan == null ? `<span class="txt">${c.calc === 'meals' ? 'Plan meals' : c.calc ? 'Set dates' : 'Add cost'}</span>` : `<b>${$c(plan)}</b>`}</span><span class="dim">${plan == null ? 'Blank until you know it' : c.calc === 'meals' ? 'Added up from the meals on each day' : isLane(c) && laneBudget(t) != null ? 'Added up from your park days' : isExc(c) && excBudget(t) != null ? 'Added up from your cruise days' : TRAVEL_COST[c.name] && travelSum(t, c) != null ? 'Added up from Travel' + (c.onTrip ? '' : c.paid ? ', paid' : ', not paid yet') : c.calc ? `Worked out from ${plural(t.nights, 'night')}` : c.onTrip ? 'Your budget' : (c.guess ? 'Your guess' : 'Booked price') + (c.paid ? ', paid' : ', not paid yet')}</span></button>`;
  return seg + `<section><div class="sum">${[[sum(ahead, r => r.c.paid ? r.plan : 0), 'Paid'], [sum(ahead, r => r.c.paid ? 0 : r.plan), 'Still to pay'], [setAside, 'Set aside']].map(([n, l]) => `<div><b>${$0(n)}</b><span class="dim">${l}</span></div>`).join('')}</div>
    ${blank ? `<p class="warn" style="margin-top:10px">${plural(blank, 'cost')} ${blank === 1 ? 'is' : 'are'} blank and not in these totals.</p>` : ''}</section>
  <section><div class="row"><h2 class="f">Pay ahead</h2><button class="txt" data-a="sheet" data-v="addCosts">Add costs</button></div>${ahead.map(line).join('') || '<p class="dim">Nothing yet.</p>'}</section>
  <section><div class="row"><h2>Set aside for the trip</h2></div><p class="dim">Expenses you log count against these.</p>${aside.map(line).join('')}</section>`;
}

// ── Packing, for guests: their own things plus anything shared ──
function vPack(t) {
  const l = t.parts.pack || [], own = t.me ? l.filter(x => x.who === t.me || !x.who) : l;
  return `<section><div class="row"><h2 class="f">${t.me ? E(t.me) + "'s packing" : 'Packing'}</h2>${t.names.length ? '<button class="txt" data-a="whoAmI">Not you?</button>' : ''}</div><p class="dim">${own.filter(x => x.ok).length} of ${own.length} packed</p><ul>${own.map(x => `<li class="it"><button class="ck" data-a="lineOk" data-v="${E(x.id)}" aria-pressed="${x.ok}" aria-label="Packed: ${E(x.x)}"><i>${x.ok ? '✓' : ''}</i></button><span class="f">${E(x.x)}${x.who ? '' : '<br><span class="dim">Shared</span>'}</span></li>`).join('') || '<li class="dim">Nothing to pack yet.</li>'}</ul></section>`;
}

// ── Travel: flights, rentals and rides, in the order they happen ──
function vTravel(t) {
  const all = TRAVEL.flatMap(k => (t.parts[k] || []).map(x => ({ x, k, i: t.days.findIndex(d => d.id === x.day) }))).sort((a, b) => (a.i < 0 ? 99 : a.i) - (b.i < 0 ? 99 : b.i) || byTime(a.x, b.x));
  const total = sum(all, a => a.x.fee), booked = all.filter(a => a.x.ok).length; let day = null;
  return `<section><div class="row"><h2 class="f">Transportation</h2></div>${all.length ? `<div class="sum counts"><div><b>${booked} of ${all.length}</b><span class="dim">Booked</span></div><div><b>${$c(total)}</b><span class="dim">Added so far</span></div></div>` : '<p>Add each flight, rental and ride once. They show on their travel day, in the run of show, and in Money if you add a price.</p>'}
  ${all.map(({ x, k, i }) => { const h = i !== day ? `<h3 class="zone">${i < 0 ? 'No day yet' : dayLabel(t, i) + (/^Day \d+$/.test(t.days[i].title) ? '' : ', ' + E(t.days[i].title))}</h3>` : ''; day = i; return h + `<div class="tcard">${k === 'flight' ? flightCard(t, x) : rideCard(t, x)}</div>`; }).join('')}</section>
  <section><div class="row"><h2>Add</h2></div><div class="adds">${[['flight', 'new', 'Flight'], ['ground', 'new:arrive', 'Airport to hotel'], ['ground', 'new:depart', 'Hotel to airport'], ['ground', 'new:rental', 'Rental car'], ...(t.parts.cruise ? [['ground', 'new:port', 'Ride to the port']] : []), ['ground', 'new:own', 'Drive or train'], ['ground', 'new:other', 'Something else']].map(([k, v, l]) => `<button class="alt" data-a="${k}" data-v="${v}">${l}</button>`).join('')}</div></section>`;
}
