// The big-screen day planner: a whole day at once, in cards, with every day of the trip across the top.
// Phones never use this file's layout; both build from the same pieces in SHEETS.day, so saving works the same.
let lastDay = '';
const deskMode = name => !isWide() ? '' : name === 'day' ? 'dayw' : behind && behind[0] === 'day' ? 'dayw sub' : '';
const dayFood = d => $c(sum(d.items.filter(x => x.meal), x => x.budget));
function showFood() { const el = $('#dfood'), d = el && sheet && trip().days.find(d => d.id === sheet[1]); if (d) el.textContent = dayFood(d); }
const wcard = (title, body, cls = '') => body.trim() ? `<section class="wc ${cls}">${title ? `<b class="cap">${title}</b>` : ''}${body}</section>` : '';
const backBar = () => { const t = trip(), i = t.days.findIndex(d => d.id === behind[1]); return `<div class="subbar"><button type="button" class="alt" data-a="close">← Back to ${i < 0 ? 'the day' : dayLabel(t, i)}</button></div>`; };
function backToTile() {
  document.querySelectorAll('.cal li.sel').forEach(x => x.classList.remove('sel'));
  const b = [...document.querySelectorAll('.cal .day')].find(x => x.dataset.v === lastDay); if (!b) return;
  b.closest('li').classList.add('sel'); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' });
}
function dayDesk(t, d, i, h) {
  const tones = (d, i) => dayParts(t, d, i).map(p => p.tone), parts = dayParts(t, d, i), tone = (parts.find(p => p.main) || parts[0]).tone, prev = t.days[i - 1], next = t.days[i + 1], at = 'form="fi"', ty = typeOf(t, d);
  const plans = wcard('Plans and travel', `${h.goH}${h.listH}${h.addH}<details class="more" ${ty === 'misc' ? 'open' : ''}><summary>Add something else</summary><div class="g">${h.what(at)}</div></details>`);
  const right = [wcard('', h.laneH), wcard('', h.excH), wcard('', h.mealH, 'food_')].join(''), note = wcard('', h.noteH);
  const step = (x, l, c) => x ? `<button type="button" class="alt" data-a="day" data-v="${E(x.id)}">${l}</button>` : `<button type="button" class="alt" disabled>${l}</button>`;
  return `<div class="dtop tone-${tone}"><div class="drow"><button type="button" class="alt" data-a="close">Back to trip</button><h2 id="dh">${fmt(dateOf(t, i), { weekday: 'long', month: 'long', day: 'numeric' })}<small>Day ${i + 1} of ${t.days.length}${/^Day \d+$/.test(d.title) ? '' : ', ' + E(d.title)}</small></h2><span class="dstep">${step(prev, '← Prev day')}${step(next, 'Next day →')}</span></div>
    <div class="strip" role="group" aria-label="Days of the trip">${t.days.map((x, n) => `<button type="button" data-a="day" data-v="${E(x.id)}" ${x === d ? 'aria-current="date"' : ''} title="${E(x.title)}"><span>${fmt(dateOf(t, n), { weekday: 'short' })} <b>${toDate(dateOf(t, n)).getDate()}</b></span><span class="dots" aria-hidden="true">${tones(x, n).map(c => `<i class="tone-${c}"></i>`).join('')}</span></button>`).join('')}</div></div>
  <form data-f="day" data-v="${E(d.id)}" class="desk"><div class="dcol">${wcard(['park', 'water'].includes(ty) || parksOf(d).length ? 'Park and hours' : 'The day', h.kindH + h.hoursH)}${wcard('On the ship', h.shipH)}${wcard('Events and extras', h.eveH + h.evH)}${right ? plans : ''}</div>
    <div class="dcol">${right || plans}${note}</div></form><form id="fi" data-f="item" data-v="${E(d.id)}" hidden></form>`;
}
