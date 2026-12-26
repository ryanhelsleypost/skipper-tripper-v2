// Quick Serve or Sit-down, and how the trip's food splits between them.
// A meal's own `serve` ('q' or 's') is saved only when somebody picks it by hand. Otherwise it's worked out from the place each time,
// so meals from before this existed sort themselves without anything being written. Nothing here ever changes a price.
const flatName = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’ʻ`]/g, "'").toLowerCase();
const COUNTER = /quick serv|starbucks|mcdonald|airport|food court|snack|kiosk|coffee|bakery|boulangerie|cafe rix|cosmic ray|pecos bill|columbia harbo|casey's corner|pinocchio|sleepy hollow|gaston's|friar's nook|lunching pad|sunshine seasons|connections|regal eagle|katsura|la cantina|tangierine|lotus blossom|sommerfest|crepes a emporter|woody's lunch|pizzerizzo|baseline tap|docking bay|ronto|milk stand|abc commissary|backlot express|smokehouse|satu'li|pongu|flame tree|harambe market|restaurantosaurus|yak & yeti local|pizzafari|leaning palms|lottawatta|typhoon tilly|earl of sandwich|blaze|chicken guy|d-luxe|polite pig|capt(ain|\.)? cook|gasparilla|contempo|roaring fork|artist's palette|room service|cabanas|flo's|eye scream|drive.?thr|grocer|mercantile/;
const TABLE = /roundup rodeo|^woody'?s$|'?ohana|via napoli|rose (&|and) crown|yak (&|and) yeti|chef mickey|california grill|topolino|sanaa|\bboma\b|\bjiko\b|cape may|beaches (&|and) cream|trattoria|flying fish|yachtsman|citricos|narcoossee|1900 park|kona cafe|whispering canyon|story ?book|olivia|sebastian|three bridges|toledo|hoop.?dee|garden grove|akershus|chefs de france|monsieur paul|san angel|creperie de paris|shiki|enzo|homecomin|jaleo|victoria (&|and) albert|steakhouse|table service|sit.?down|dine.?in|\bpalo\b|\bremy\b/;
const LISTED = new Set(Object.values(RESTAURANTS).flatMap(x => Object.values(x).flat()).map(flatName));
const isPlaced = x => x.x !== MEALS[x.meal][0];
const serveAuto = x => { const n = flatName(x.x); return x.res || n === flatName(SITDOWN) ? 's' : COUNTER.test(n) || FAST.some(f => flatName(f) === n) ? 'q' : TABLE.test(n) || LISTED.has(n) ? 's' : 'q'; };
// '' for snacks, and for a meal with nowhere picked that nobody has sorted.
const serveOf = x => x.meal === 's' ? '' : x.serve || (isPlaced(x) || x.res ? serveAuto(x) : '');
const servePick = (x, name) => `<div class="segc srv" role="group" aria-label="${MEALS[x.meal][0]} type">${[['q', 'Quick Serve'], ['s', 'Sit-down']].map(([v, l]) => `<label class="ch"><input type="radio" name="${name}" value="${v}" ${serveOf(x) === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
// Only a real tap counts: the form sends back whatever it was showing, so compare with that first.
const setServe = (x, was, now) => { if (now && now !== was) x.serve = now === serveAuto(x) && (isPlaced(x) || x.res) ? '' : now; };

// Every priced meal lands in exactly one pile, so the piles add up to Meals and snacks. Unpriced food on a cruise day is in the fare.
function diningOf(t) {
  const out = { s: [], q: [], snack: [], open: [], days: 0, single: 0 };
  t.days.forEach((d, i) => {
    const l = d.items.filter(x => x.kind === 'meal' && MEALS[x.meal] && (x.budget != null || buysMeal(t, d))), main = l.filter(x => x.meal !== 's');
    const blank = main.length > 0 && main.every(x => !serveOf(x)) && !l.some(x => x.meal === 's' && isPlaced(x)); if (blank) out.days++;
    l.forEach(x => { const r = { x, d, i }, k = serveOf(x); if (blank) out.open.push(r); else if (x.meal === 's') out.snack.push(r); else if (k) out[k].push(r); else { out.open.push(r); out.single++; } });
  });
  [out.s, out.q].forEach(l => l.sort((a, b) => a.i - b.i || byTime(a.x, b.x)));
  return out;
}
const costOf = l => sum(l, r => r.x.budget || 0);
const toReserve = (t, l) => l.filter(r => !r.x.res && dateOf(t, r.i) >= today_());
function diningLine(t) {   // on Plan
  if (t.guestOf) return ''; const m = diningOf(t), n = toReserve(t, m.s).length; if (!m.s.length && !m.q.length) return '';
  return `<button class="ptl" data-a="sheet" data-v="dining"><b>Dining</b><span>${m.s.length} sit-down · ${m.q.length} quick${n ? ` · ${n} to reserve` : ''}</span></button>`;
}
const pileOpen = {};
SHEETS.dining = id => {
  const t = trip(), m = diningOf(t), c = t.costs.find(c => c.calc === 'meals'), all = [...m.s, ...m.q, ...m.snack, ...m.open], need = toReserve(t, m.s).length, when = need && ahead(t).find(a => a.id === 'dining');
  const row = r => { const { x, i } = r, own = x.t && (x.res || x.t !== MEALS[x.meal][1]), badge = x.meal && serveOf(x) === 's' ? x.res ? tag('Booked', 'yes') : dateOf(t, i) >= today_() ? tag('Needs reservation', 'gs') : '' : '';
    return `<li><button type="button" class="dnr" data-a="day" data-v="${E(r.d.id)}"><span class="f"><b>${E(isPlaced(x) && !NOWHERE.includes(x.x) ? x.x : mealName(x))}</b><small>${[dayLabel(t, i), MEALS[x.meal][0], own && clock(x.t)].filter((v, n) => v && !(n === 1 && (!isPlaced(x) || NOWHERE.includes(x.x)))).join(', ')}</small>${badge}</span><b>${x.budget == null ? '<span class="dim">No price</span>' : $c(x.budget)}</b></button></li>`; };
  const pile = (k, name, l, count) => `<details class="dy dnp" data-pile="${k}" ${pileOpen[k] ? 'open' : ''}><summary><span class="f"><b>${name}</b><small>${count}</small></span><span class="amt">${$c(costOf(l))}</span></summary>${k === 's' && when && when.date >= today_() ? `<p class="dim">Booking opens ${fmt(when.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}.</p>` : ''}<ul>${l.map(row).join('')}</ul></details>`;
  const flat = (name, n, l) => `<div class="dnf"><span class="f"><b>${name}</b><small>${n}</small></span><span class="amt">${$c(costOf(l))}</span></div>`;
  return head('Dining breakdown', `<div class="g">${all.length ? `<div class="grp dn">${m.s.length ? pile('s', 'Sit-down', m.s, plural(m.s.length, 'meal') + (need ? `, ${need} to reserve` : ', all booked')) : ''}${m.q.length ? pile('q', 'Quick Serve', m.q, plural(m.q.length, 'meal')) : ''}
    ${m.snack.length ? flat('Snacks', plural(m.snack.length, 'day'), m.snack) : ''}${m.open.length ? flat('Not planned yet', [m.days && plural(m.days, 'day'), m.single && plural(m.single, 'other meal')].filter(Boolean).join(' and '), m.open) : ''}
    <div class="dnf tot"><b class="f">Meals and snacks</b><b>${$c(mealBudget(t) || 0)}</b></div></div><p class="dim">Tap a meal to open its day.${t.parts.cruise ? ' Meals in your cruise fare are left out.' : ''}</p>` : '<p class="dim">No meals planned yet.</p>'}
    <button type="button" class="alt" data-a="sheet" data-v="meals">${t.rates ? 'Usual meal amounts' : 'Set usual meal amounts'}</button></div>${c ? costNote(c.id) : ''}`);
};
document.addEventListener('toggle', e => { const x = e.target; if (x.matches && x.matches('.dnp') && x.isConnected) pileOpen[x.dataset.pile] = x.open; }, true);
