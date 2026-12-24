// The payment plan: when each part of the trip gets paid, and whether it's covered in the household budget.
// It's a timeline only. It never adds to or changes Paid, Still to pay or Set aside, and it isn't connected to any budget app.
// Each row is t.sched, synced as its own record. Editors only: never in guestView, the printout or the calendar.
let moneyBy = 'cat';
const EVERY = { w1: 'Every week', w2: 'Every 2 weeks', w4: 'Every 4 weeks', m1: 'Every month' };
const isoDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) ? s : '';
// The nth date in a run. Months keep the first date's day, or use the month's last day when it's too short.
function stepDate(s, every, i) {
  if (every !== 'm1') return addDays(s, { w1: 7, w2: 14, w4: 28 }[every] * i);
  const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1 + i, Math.min(d, new Date(y, m + i, 0).getDate())));
}
const cleanSched = l => (Array.isArray(l) ? l : []).filter(p => p && p.id).map(p => ({ id: String(p.id).replace(/[^\w-]/g, ''), name: typeof p.name === 'string' ? p.name : '', amt: +p.amt >= 0 && isFinite(+p.amt) ? +p.amt : 0, on: isoDay(p.on), until: isoDay(p.until), cost: typeof p.cost === 'string' ? p.cost : '', cov: !!p.cov, paid: !!p.paid, note: typeof p.note === 'string' ? p.note : '', set: typeof p.set === 'string' ? p.set : '', n: +p.n || 0 })).filter(p => p.id);
const schedList = t => [...t.sched].sort((a, b) => (a.on || '9').localeCompare(b.on || '9') || inOrder(a, b));
const setOf = (t, p) => p.set ? schedList(t).filter(x => x.set === p.set) : [];

// Compares the plan with Costs one category at a time, so a big plan for one thing can't hide a gap in another.
// "lag" is money ticked paid here that Costs doesn't show yet; it counts as planned either way.
function planSums(t) {
  const l = t.sched, add = f => sum(l.filter(f), p => p.amt), costs = t.costs.filter(c => !c.onTrip), has = p => costs.some(c => c.id === p.cost);
  const by = costs.map(c => { const paid = add(p => p.cost === c.id && p.paid), seen = paidSoFar(t, c), lag = Math.max(0, paid - seen); return { c, lag, spare: Math.max(0, seen - paid), gap: Math.max(0, owed(t, c) - add(p => p.cost === c.id && !p.paid) - lag) }; });
  const loose = add(p => !has(p) && !p.paid) + Math.max(0, add(p => !has(p) && p.paid) - sum(by, b => b.spare)), done = p => p.cov || p.paid;
  return { count: l.length, coveredN: l.filter(done).length, covered: add(done), open: add(p => !done(p)), paid: add(p => p.paid), gap: Math.max(0, sum(by, b => b.gap) - loose), gaps: loose ? [] : by.filter(b => b.gap > 0), lag: by.filter(b => b.lag > 0) };
}
const planWhen = p => { if (!p.on) return 'No date yet'; const y = s => s.slice(0, 4) !== today_().slice(0, 4), f = (s, yr) => fmt(s, { month: 'short', day: 'numeric', ...(yr && { year: 'numeric' }) }); return p.until ? `${f(p.on, y(p.on) && p.on.slice(0, 4) !== p.until.slice(0, 4))} to ${f(p.until, y(p.until))}` : f(p.on, y(p.on)); };

function vPlanPay(t) {
  const s = planSums(t), l = schedList(t), months = []; l.forEach(p => { const k = p.on ? fmt(p.on, { month: 'long', year: 'numeric' }) : 'No date yet'; if (!months.length || months.at(-1)[0] !== k) months.push([k, []]); months.at(-1)[1].push(p); });
  const row = p => { const c = t.costs.find(c => c.id === p.cost), late = !p.paid && p.on && (p.until || p.on) < today_(), name = E(p.name);
    return `<li class="${p.paid ? 'done' : ''}"><button class="ck" data-a="schedPaid" data-v="${E(p.id)}" aria-pressed="${p.paid}" aria-label="Paid: ${name}"><i>${p.paid ? '✓' : ''}</i></button>
      <span class="f"><span class="top"><button class="nm" data-a="sched" data-v="${E(p.id)}">${name}</button><b>${$c(p.amt)}</b></span>
      <span class="low"><span><span class="${late ? 'warn' : ''} when">${planWhen(p)}${p.paid ? ', paid' : late ? ', past its date' : ''}</span>${c && c.name !== p.name ? `<small>${E(c.name)}</small>` : ''}${p.note ? `<small>${E(p.note)}</small>` : ''}</span><button class="pill ${p.cov ? 'yes' : ''}" data-a="schedCov" data-v="${E(p.id)}" aria-pressed="${p.cov}" aria-label="In budget: ${name}">${p.cov ? '✓ In budget' : 'Not budgeted'}</button></span></span></li>`; };
  return `<section class="plan">${s.count ? `<div class="cover ${s.coveredN === s.count ? 'all' : ''}" role="status"><b>${s.coveredN === s.count ? '✓ ' : ''}${s.coveredN} of ${plural(s.count, 'payment')} covered</b><span>${$c(s.covered)} covered in budget</span></div>
    <div class="sum">${[[s.open, 'Not covered yet'], [s.paid, 'Paid so far'], [s.gap, 'Not scheduled']].map(([n, l]) => `<div><b>${$0(n)}</b><span class="dim">${l}</span></div>`).join('')}</div>
    ${s.gaps.length ? `<p class="dim">Not scheduled: ${s.gaps.slice(0, 4).map(b => `${E(b.c.name)} ${$c(b.gap)}`).join(', ')}${s.gaps.length > 4 ? ` and ${s.gaps.length - 4} more` : ''}.</p>` : ''}
    ${s.lag.map(b => `<button class="lag" data-a="cost" data-v="${E(b.c.id)}"><span class="f">${E(b.c.name)}: ${$c(b.lag)} is paid here but not in Costs.</span><span class="txt">Open</span></button>`).join('')}` : '<p>Line up what gets paid and when, then mark each one once your budget covers it. This doesn\'t change your totals in Costs.</p>'}
    <button class="${s.count ? 'alt' : 'go'} wide1" data-a="sched" data-v="new">Add a payment</button>
    ${months.map(([k, a]) => `<div class="row mhead"><h3 class="f">${k}</h3><span class="dim">${$c(sum(a, p => p.amt))}</span></div><ul class="ahead sched">${a.map(row).join('')}</ul>`).join('')}</section>`;
}

SHEETS.sched = id => {
  const t = trip(), p = t.sched.find(p => p.id === id), fresh = !p, x = p || { name: '', amt: '', on: '', until: '', cost: '', cov: false, paid: false, note: '' }, others = p ? setOf(t, p).filter(q => q.id !== p.id && !q.paid) : [];
  return head(fresh ? 'Add a payment' : 'Payment', `<form data-f="sched" data-v="${E(fresh ? 'new' : id)}"><div class="grp"><label>For<select name="cost"><option value="">Something else</option>${t.costs.filter(c => !c.onTrip).map(c => `<option value="${E(c.id)}" ${c.id === x.cost ? 'selected' : ''}>${E(c.name)}</option>`).join('')}</select></label><label>Name<input name="name" value="${E(x.name)}" placeholder="e.g. Deposit" maxlength="60" autocomplete="off"></label>
    ${stepper(`<span id="samtl">Amount</span>`, 'samt', 'amt', x.amt, { max: 99999, step: 25, money: true, blank: true })}<label><span id="sonl">Date</span><input type="date" name="on" id="son" value="${x.on}"></label><label id="sunl">Pay by, if it's a window<input type="date" name="until" id="sun" value="${x.until}"></label></div>
    ${fresh ? `${tick('split', 'Split into several payments', false, 'id="sspl"')}<div class="grp" id="ssplit" hidden>${stepper('How many', 'scnt', 'count', 2, { min: 2, max: 52 })}<label>How often<select name="every" id="sev">${Object.entries(EVERY).map(([k, l]) => `<option value="${k}" ${k === 'w2' ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div><p class="dim" id="stot" role="status"></p>` : ''}
    ${tick('cov', 'Covered in budget', x.cov)}${fresh ? '' : tick('paid', 'Paid', x.paid)}<div class="grp"><label>Note<input name="note" value="${E(x.note)}" placeholder="Optional" maxlength="200" autocomplete="off"></label></div>
    ${others.length ? `${tick('all', `Change the other ${others.length} unpaid ones too`, false)}<p class="dim">Copies the amount, what it's for, budget and note. Names and dates stay.</p>` : ''}
    <button class="go">${fresh ? 'Add' : 'Save'}</button>${fresh ? '' : `<button type="button" class="txt" data-a="delSched" data-v="${E(id)}">Remove this payment</button>${others.length ? `<button type="button" class="txt" data-a="delSet" data-v="${E(id)}">Remove all ${others.length + (x.paid ? 0 : 1)} unpaid in this set</button>` : ''}`}</form>`);
};
// The split in words, before it's saved, so a wrong count or cadence shows up as a wrong last date.
function splitTotal() {
  const on = $('#sspl') && $('#sspl').checked; if (!$('#sspl')) return;
  $('#ssplit').hidden = !on; $('#sunl').hidden = on; $('#samtl').textContent = on ? 'Amount each' : 'Amount'; $('#sonl').textContent = on ? 'First date' : 'Date';
  const n = parseInt($('#scnt').value) || 0, a = num($('#samt').value) || 0, s = isoDay($('#son').value), f = d => fmt(d, { month: 'short', day: 'numeric', year: 'numeric' });
  $('#stot').textContent = on && n && a ? `${n} payments of ${$c(a)}, ${$c(n * a)} in all.${s ? ` ${f(s)} to ${f(stepDate(s, $('#sev').value, n - 1))}.` : ' Pick the first date.'}` : '';
}
function saveSched(o, b) {
  const t0 = trip(), amt = num(o.amt), c = t0.costs.find(c => c.id === o.cost), name = o.name.trim() || (c ? c.name : ''), until = o.split ? '' : o.until;
  if (!amt) { toast('Enter an amount above $0.'); return; } if (!name) { toast('Give it a name, or pick what it\'s for.'); return; }
  if (until && (!o.on || until < o.on)) { toast(o.on ? 'The window needs to end on or after its first day.' : 'Pick the first day of the window.'); return; }
  if (o.split && !o.on) { toast('Pick the first date.'); return; }
  const base = { amt, cost: o.cost, cov: !!o.cov, note: o.note.trim() };
  if (b.v === 'new') {
    const n = o.split ? Math.min(52, Math.max(2, parseInt(o.count) || 2)) : 1, set = n > 1 ? newId() : '';
    change(n > 1 ? n + ' payments added' : 'Payment added', t => { for (let i = 0; i < n; i++) t.sched.push({ id: newId(), name: n > 1 ? `${name} ${i + 1} of ${n}` : name, on: n > 1 ? stepDate(o.on, o.every, i) : o.on, until, paid: false, set, ...base }); });
  } else change('Payment saved', t => { const p = t.sched.find(p => p.id === b.v); if (!p) return; if (o.all) setOf(t, p).filter(q => q.id !== p.id && !q.paid).forEach(q => Object.assign(q, base)); Object.assign(p, base, { name, on: o.on, until, paid: !!o.paid }); });
  close_();
}
