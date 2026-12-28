// The Money tab: where things stand, then Overview, Payment plan or Day by day. Editors only, like everything about prices.
let moneyView = 'over'; const dayShut = {};   // days opened or closed by hand, kept while the page redraws
const leftOver = (p, a) => { const g = Math.round((p - a) * 100) / 100; return `<b class="${g >= 0 ? 'left' : 'over'}">${$c(Math.abs(g))} ${g >= 0 ? 'left' : 'over'}</b>`; };
const tag = (x, c = '') => `<span class="tag ${c}">${x}</span>`;

function vMoney(t) {
  const rows = t.costs.map(c => ({ c, plan: costPlan(t, c), spent: costSpent(t, c) })), ahead = rows.filter(r => !r.c.onTrip), aside = rows.filter(r => r.c.onTrip && !(r.c.calc === 'meals' && quietMeals(t)));   // no meals line when the ship feeds you
  const blank = rows.filter(r => r.plan == null && !notMissing(t, r.c)), set = sum(aside, r => r.plan), paid = sum(ahead, r => paidSoFar(t, r.c)), owe = sum(ahead, r => owed(t, r.c)), logged = sum(t.exps, e => e.amt), pc = paid + owe ? paid / (paid + owe) * 100 : 0;
  const top = `<section class="tot0"><div class="sum">${[[paid + owe + set, 'Total trip', 'tt'], [paid, 'Paid'], [owe, 'Still to pay'], [set, 'Set aside' + (logged ? `, ${$c(logged)} spent` : '')]].map(([n, l, c]) => `<div class="${c || ''}"><b>${$0(n)}</b><span class="dim">${l}</span></div>`).join('')}</div>
    <div class="prog" role="img" aria-label="${$0(paid)} paid of ${$0(paid + owe)} due ahead"><i style="width:${pc}%"></i></div>
    ${blank.length ? `<div class="blk"><span class="dim">Not in these totals yet</span>${blank.map(r => `<button data-a="cost" data-v="${E(r.c.id)}">Add ${E(r.c.name)}</button>`).join('')}</div>` : ''}${liveDay(t) >= 0 ? '<button class="go wide1" style="margin-top:14px" data-a="tab" data-v="today">Log an expense</button>' : ''}</section>`;
  const seg = `<div class="segc by" role="group" aria-label="Show">${[['over', 'Overview'], ['plan', 'Payment plan'], ['days', 'Day by day']].map(([k, l]) => `<button class="${moneyView === k ? 'on' : ''}" data-a="moneyView" data-v="${k}" aria-pressed="${moneyView === k}">${l}</button>`).join('')}</div>`;
  return top + seg + (moneyView === 'plan' ? vPlanPay(t) : moneyView === 'days' ? moneyDays(t) : moneyOver(t, ahead, aside, set, logged) + vCards(t));
}

function moneyOver(t, ahead, aside, set, logged) {
  // Where a number came from, in a word or two. The rest of the story is one tap away.
  const from = c => TRAVEL_COST[c.name] && travelSum(t, c) != null ? tag(c.name === 'Hotel' ? 'From your hotels' : 'From Travel') : isEvent(c) && eventBudget(t) != null ? tag('From your park days') : isLane(c) && laneBudget(t) != null ? tag('From your park days') : isExc(c) && excBudget(t) != null && excBudget(t) >= (c.plan ?? 0) ? tag('From your cruise days') : '';
  const missing = c => (n => n && from(c) ? `<span>${n} without a price</span>` : '')(unpriced(t, c));
  const due = c => c.due && !c.onTrip && !isPaid(t, c) ? `<span class="${dayDiff(c.due, today_()) < 0 ? 'warn' : ''}">${dueText(c)}</span>` : '';
  const state = c => isPaid(t, c) ? tag('Paid', 'yes') : paidSoFar(t, c) ? tag($c(paidSoFar(t, c)) + ' paid') + `<span>${$c(owed(t, c))} left</span>` : '';
  const add = c => c.calc === 'meals' ? 'Plan meals' : c.calc === 'palo' ? 'Add a price' : c.calc ? 'Set dates' : 'Add cost', note = c => c.memo ? `<span class="cn">${E(c.memo)}</span>` : '', tags = s => s ? `<span class="tg">${s}</span>` : '';
  const pre = ({ c, plan }) => `<button class="mo" data-a="cost" data-v="${E(c.id)}"><span class="row"><b class="f">${E(c.name)}</b>${onPoints(t, c) ? `<b>${(p => p.n && !p.part ? plural(p.n, 'point') : 'Points')(tripPoints(t))}</b>` : plan == null ? `<span class="txt">${add(c)}</span>` : `<b>${$c(plan)}</b>`}</span>${tags(onPoints(t, c) ? tag('DVC points') : plan == null ? due(c) : (isPaid(t, c) ? '' : from(c) || (c.calc ? tag(plural(t.nights, 'night')) : c.guess ? tag('Guess', 'gs') : tag('Booked price'))) + state(c) + missing(c) + due(c))}${note(c)}</button>`;
  // On the trip: just the budget until something's logged, then spent and what's left beside it.
  const how = c => c.calc === 'meals' ? tag('From your days') + (m => m.s.length + m.q.length ? `<span>${m.s.length} sit-down, ${m.q.length} quick</span>` : '')(diningOf(t)) : from(c) + missing(c) || (isExc(c) ? '<span>Excursions & onboard extras</span>' : c.calc === 'palo' ? `<span>${plural(paloFor(t), 'person', 'people')} at ${$c(t.palo)}</span>` : c.calc === 'drinks' ? `<span>${plural(t.nights, 'night')}: ${[t.drink && t.adults && `${plural(t.adults, 'adult')} at ${$c(t.drink)}`, t.drinkKid && t.kids && `${plural(t.kids, 'kid')} at ${$c(t.drinkKid)}`].filter(Boolean).join(', ') || 'nothing set'}</span>` : '');
  const on = ({ c, plan, spent }) => `<button class="mo" data-a="cost" data-v="${E(c.id)}">${logged ? `<span class="g4"><b>${E(c.name)}</b><span>${plan == null ? 'Add' : $c(plan)}</span><span>${spent ? $c(spent) : '–'}</span><span>${plan == null ? '' : leftOver(plan, spent)}</span></span>` : `<span class="row"><b class="f">${E(c.name)}</b>${plan == null ? `<span class="txt">${add(c)}</span>` : `<b>${$c(plan)}</b>`}</span>`}${tags(plan == null || logged ? '' : how(c))}${note(c)}</button>`;
  // Unpaid costs with a date come first, soonest at the top.
  const rank = r => r.c.due && !isPaid(t, r.c) ? r.c.due : '9'; ahead.sort((a, b) => rank(a).localeCompare(rank(b)));
  const swap = t.costs.filter(c => c.plan != null && takesOver(t, c)).map(c => E(c.name));
  return `<section class="half"><div class="row"><h2 class="f">Pay ahead</h2><button class="txt" data-a="sheet" data-v="addCosts">Add costs</button></div>${ahead.map(pre).join('') || '<p class="dim">Nothing yet.</p>'}${swap.length ? `<p class="dim" style="margin-top:10px">${swap.length > 1 ? swap.slice(0, -1).join(', ') + ' and ' + swap.at(-1) : swap[0]} ${swap.length > 1 || /s$/.test(swap[0]) ? 'use' : 'uses'} the amount you typed until a booking has a price. Then the bookings take over, so price every one.</p>` : ''}</section>
  <section class="half"><div class="row"><h2 class="f">Set aside for the trip</h2></div>${logged ? '<div class="g4 hd"><span></span><span>Budgeted</span><span>Spent</span><span></span></div>' : ''}${aside.map(on).join('')}${askPalo(t) ? '<button class="mo" data-a="sheet" data-v="palo"><span class="row"><b class="f">Palo?</b><span class="txt">Add a price</span></span><span class="tg">The one meal that isn\'t in your fare</span></button>' : ''}${logged ? `<div class="g4 tot"><b>Total</b><span>${$c(set)}</span><span>${$c(logged)}</span><span>${leftOver(set, logged)}</span></div>` : ''}</section>`;
}

// One line a day; open one for its meals and whatever was logged.
function moneyDays(t) {
  const now = liveDay(t), list = t.days.map((d, i) => {
    const loose = dayExps(t, d).filter(e => !e.item), meals = d.items.filter(x => x.kind === 'meal' && (x.budget != null || wasLogged(t, x.id))).sort(byTime); if (!meals.length && !loose.length) return '';
    const plan = sum(meals, x => x.budget), spent = sum(meals, x => spentOn(t, x.id)) + sum(loose, e => e.amt), any = spent > 0, open = d.id in dayShut ? !dayShut[d.id] : i === now;
    const tr = (n, p, a) => `<tr><th scope="row">${E(n)}</th><td>${p == null ? '' : $c(p)}</td>${any ? `<td>${a ? $c(a) : '–'}</td><td>${p == null ? '' : leftOver(p, a)}</td>` : ''}</tr>`;
    return `<details class="dy" data-day="${E(d.id)}" ${open ? 'open' : ''}><summary><span class="f"><b>${dayLabel(t, i)}</b>${i === now ? ' <span class="tag">Today</span>' : ''}<small>${E(d.title)}</small></span><span class="amt">${any ? `${$c(spent)} spent<small>of ${$c(plan)} budgeted</small>` : `${$c(plan)} budgeted`}</span></summary>
      <table class="bt"><thead><tr><th scope="col"><span class="sr0">What</span></th><th scope="col">Budgeted</th>${any ? '<th scope="col">Spent</th><th scope="col"><span class="sr0">Left or over</span></th>' : ''}</tr></thead><tbody>${meals.map(x => tr(mealName(x), x.budget, spentOn(t, x.id))).join('')}${loose.map(e => tr(expName(t, e), null, e.amt)).join('')}</tbody></table></details>`;
  }).join('');
  return `<section class="dbd"><div class="row"><h2 class="f">Day by day</h2><button class="txt" data-a="tab" data-v="today">Log one</button></div>${list || '<p class="dim">Nothing budgeted or logged yet.</p>'}</section>`;
}
document.addEventListener('toggle', e => { const x = e.target; if (x.matches && x.matches('.dy') && x.isConnected) dayShut[x.dataset.day] = !x.open; }, true);
