// Fish Extender: only reachable while a cruise is on the trip.
// Deliver = one walking list in ship order. Gifts = who it's for and what to get ready, per group.
let fishView = 'deliver', fishGroup = '';
let fishDown = false; try { fishDown = localStorage.getItem(KEY + '-fishdir') === 'down'; } catch (e) {}   // this device's walking order

// Disney ship rooms: the last three digits are the room, the digits before are the deck.
const roomDigits = r => (/\d{4,5}/.exec(String(r || '')) || [String(r || '').replace(/\D/g, '')])[0];
const deckOf = r => { const d = roomDigits(r); return d.length > 3 ? d.slice(0, -3) : ''; };
const SPOTS = ['Forward', 'Midship', 'Aft'];
const spotOf = c => { if (c.spot) return c.spot; const d = roomDigits(c.room); if (d.length < 4) return ''; const n = +d.slice(-3); return n < 300 ? 'Forward' : n < 600 ? 'Midship' : 'Aft'; };
const walkOrder = (a, b) => { const x = +deckOf(a.room), y = +deckOf(b.room); return !x - !y || (fishDown ? y - x : x - y) || (SPOTS.indexOf(spotOf(a)) + 9) % 9 - (SPOTS.indexOf(spotOf(b)) + 9) % 9 || roomDigits(a.room).localeCompare(roomDigits(b.room), undefined, { numeric: true }); };
const groupName = (t, id) => (t.fish.groups.find(g => g.id === id) || {}).name || '';
const placeOf = c => [deckOf(c.room) ? 'Deck ' + deckOf(c.room) : '', spotOf(c)].filter(Boolean).join(', ') || 'Room not set';

// ── People in a cabin ──
// { id, name, age, sex: 'M' | 'F' | '', likes, allergy, gift, fun }, where fun is what they're celebrating.
// Synced, sex and fun travel in the cabin's own `more` field. Older versions rewrite `people` whole and would drop them.
const FUN = ['Birthday', 'First cruise', 'Anniversary', 'Honeymoon', 'Graduation', 'Engagement', 'Retirement', 'Family reunion'];
const nothing = v => /^(no|none|nope|nil|n\/?a|nka|nkda|not applicable|-+|–|—)\.?$/i.test(v.trim()), orBlank = v => nothing(v) ? '' : v.trim();
const noAllergy = v => nothing(v) || /^no(ne)?\s+(known\s+)?((food|drug)\s+)?(allerg\w*|known)\.?$/i.test(v.trim());
const sexOf = v => /^\W*(f|female|girl|woman|w)\b/i.test(v) ? 'F' : /^\W*(m|male|boy|man)\b/i.test(v) ? 'M' : '';
// "38F", "7 yrs", "18 months" and "21+" as an age and a sex. Reading its own answer again changes nothing.
function readAge(v) {
  const s = orBlank(String(v || '')), g = /(?:^|\d|[\s/,(-])(male|female|boy|girl|m|f)\b/i.exec(s), sex = g ? sexOf(g[1]) : '', n = /\d+/.exec(s), mo = /(\d+)\s*-?\s*(mos?|months?)\b/i.exec(s);
  if (/under\s*1\b|<\s*1\b|infant|newborn|\bbaby\b|\bweeks?\b|\bwks?\b/i.test(s) || (mo && +mo[1] < 12)) return ['Under 1', sex];
  if (mo) return [String(Math.floor(mo[1] / 12)), sex];
  if (n) return [/\d0'?s\b/i.test(s) || (+n[0] >= 18 && /\d\s*\+/.test(s)) ? 'Adult' : n[0] === '0' ? 'Under 1' : String(+n[0]), sex];
  if (/adult|^a$/i.test(s)) return ['Adult', sex];
  return [s.replace(/(^|[\s/,(-]+)(male|female|boy|girl|m|f)\)?$/i, '').trim(), sex];
}
// Makes a person tidy: no age stuck to the name, no sex stuck to the age, no "None" for an allergy. Every phone gets the same answer.
function cleanGuest(p) {
  let name = p.name.trim(), age = p.age; const m = /^(.*[^\s,(-])[\s,(-]+(adult|under 1|\d{1,3}\s*[mf]?)\)?$/i.exec(name);
  if (m && (!age || readAge(m[2])[0] === readAge(age)[0])) { name = m[1]; age = age || m[2]; }
  const [a, s] = readAge(age), sx = s || (m && age !== m[2] && name === m[1] ? readAge(m[2])[1] : '');
  return { ...p, name, age: a, sex: p.sex || sx, allergy: noAllergy(p.allergy) ? '' : p.allergy, likes: orBlank(p.likes), fun: orBlank(p.fun) };
}
// A cabin as it's synced, and back.
const cabinRec = c => { const more = {}; c.people.forEach(p => { if (p.sex || p.fun) more[p.id] = { ...(p.sex && { s: p.sex }), ...(p.fun && { c: p.fun }) }; }); return { ...c, people: c.people.map(({ id, name, age, likes, allergy, gift }) => ({ id, name, age, likes, allergy, gift })), more }; };
const cabinPeople = c => { const more = c.more && typeof c.more === 'object' ? c.more : {}, str = v => typeof v === 'string' ? v : ''; return (Array.isArray(c.people) ? c.people : []).filter(p => p && typeof p === 'object').map(p => { const m = more[p.id] || {}, sex = str(m.s) || str(p.sex); return cleanGuest({ ...mkGuest(), id: String(p.id || '').replace(/[^\w-]/g, '') || newId(), name: str(p.name), age: str(p.age), sex: ['M', 'F'].includes(sex) ? sex : '', likes: str(p.likes), allergy: str(p.allergy), gift: str(p.gift), fun: str(m.c) || str(p.fun) }); }); };

const ageNum = a => a === 'Under 1' ? 0 : /^\d+$/.test(a) ? +a : null;
const bandOf = p => { const n = ageNum(p.age); return n != null ? (n >= 18 ? 'adult' : n >= 13 ? 'teen' : n >= 5 ? 'kid' : 'little') : /adult/i.test(p.age) ? 'adult' : /teen/i.test(p.age) ? 'teen' : /toddler/i.test(p.age) ? 'little' : /kid|child/i.test(p.age) ? 'kid' : ''; };
// The surname the people in a cabin share. "Van Dyke" and "de la Cruz" stay whole when two people have it.
function surname(ppl) {
  const l = ppl.map(p => p.name.replace(/[,\s]+(jr|sr|ii|iii|iv)\.?$/i, '').trim().split(/\s+/)).filter(w => w.length > 1); if (!l.length) return '';
  const by = {}; l.forEach(w => { (by[w.at(-1).toLowerCase()] = by[w.at(-1).toLowerCase()] || []).push(w); }); const sets = Object.values(by).sort((a, b) => b.length - a.length), top = sets[0];
  if (top.length < 2) return sets.length > 1 && sets.length < 3 ? sets.map(s => s[0].at(-1)).join(' and ') : l[0].at(-1);
  let n = 1; while (top.every(w => w.length > n + 1 && w.at(-n - 1).toLowerCase() === top[0].at(-n - 1).toLowerCase())) n++; return top[0].slice(-n).join(' ');
}
const familyOf = c => c.family || surname(c.people);
const headCount = ppl => { const n = b => ppl.filter(p => bandOf(p) === b).length, k = n('kid') + n('little'), o = n(''); return [n('adult') && plural(n('adult'), 'adult'), n('teen') && plural(n('teen'), 'teen'), k && plural(k, 'kid'), o && (o === ppl.length ? plural(o, 'guest') : `${o} with no age`)].filter(Boolean).join(', '); };
const cabinAllergy = c => (/Allergy: (.+)/s.exec(c.notes) || ['', ''])[1];
// What's left of a cabin's own celebration once the ones its people already have are taken out. Older versions copied the first person's
// onto the cabin ("Donna's birthday"), so it would show twice. One that names someone else, or is a different occasion, stays.
const FUN_KINDS = [/birthday|\bb-?day|turning \d/i, /anniv/i, /honeymoon/i, /graduat/i, /(first|1st)( \w+)? (cruise|sailing)/i, /wedding|married/i, /engage/i, /retire/i, /reunion/i], funKinds = s => FUN_KINDS.filter(k => k.test(s));
function wholeFun(c) {
  const all = orBlank(c.celebrating), ps = c.people.filter(p => p.fun); if (!all || !ps.length) return all;
  const flat = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), words = p => flat(p.name).split(' '), known = new Set([...c.people.flatMap(words), ...flat(c.family).split(' '), 'it', 'let', 'he', 'she', 'today']);
  const covered = x => {
    const w = flat(x).split(' '), named = c.people.filter(p => w.some(y => y === words(p)[0] || y === words(p)[0] + 's')), who = named.length ? named : ps, kinds = funKinds(x);
    const other = [...x.matchAll(/([\p{L}]+)['’]s\b/gu)].map(m => m[1]).concat((/^\s*([\p{L}]+)\s*[-:–]\s/u.exec(x) || []).slice(1)).some(n => !known.has(n.toLowerCase()) && !funKinds(n).length); if (other) return false;
    if (kinds.length) return kinds.every(k => named.length ? named.every(p => k.test(p.fun)) : who.some(p => k.test(p.fun)));
    const rest = w.filter(y => !named.some(p => words(p).includes(y))).join(' '); return !rest || who.some(p => flat(p.fun).includes(rest));
  };
  if (ps.some(p => flat(p.fun) === flat(all))) return '';
  return all.split(/[;\n]|,(?=\s)/).map(s => s.trim()).filter(s => s && !covered(s)).join('; ');
}
const partyList = cs => cs.flatMap(c => [...c.people.filter(p => p.fun).map(p => [p.name, c.room, p.fun]), ...(wholeFun(c) ? [[familyOf(c) || 'Whole cabin', c.room, wholeFun(c)]] : [])]);
const partyLine = ([who, room, what]) => `<b>${E(who)}</b> · ${room ? 'Room ' + E(room) : 'No room yet'} · ${E(what)}`;

// One person on a line: name, then small labels, then favorites under it.
const guestTags = p => `${p.age ? tag(E(p.age)) : ''}${p.sex ? `<span class="tag" aria-label="${p.sex === 'F' ? 'Female' : 'Male'}">${p.sex}</span>` : ''}${p.fun ? tag('🎉 ' + E(p.fun), 'gs') : ''}${p.allergy ? tag('Allergy: ' + E(p.allergy), 'al') : ''}`;
const guestRow = p => `<span class="gst"><span class="gtop"><b>${E(p.name)}</b>${guestTags(p)}</span>${p.likes ? `<small>${E(p.likes)}</small>` : ''}${p.gift ? `<small>Gift: ${E(p.gift)}</small>` : ''}</span>`;
function cabinCard(c, group = '') {
  const al = cabinAllergy(c), note = c.notes.replace(/\.?\s*Allergy: .+/s, '').trim();
  return `<span class="ctop"><span class="room">${E(c.room || 'No room yet')}</span> <b>${E(familyOf(c))}</b>${wholeFun(c) ? tag('🎉 ' + E(wholeFun(c)), 'gs') : ''}${al ? tag('Allergy: ' + E(al), 'al') : ''}</span>${group ? `<small>${E(group)}</small>` : ''}${c.people.map(guestRow).join('') || '<small>No names yet</small>'}${note ? `<small>Note: ${E(note)}</small>` : ''}`;
}

// Counts for shopping. People whose age isn't on the sheet are said out loud, not guessed.
function shopRows(cs) {
  const ps = cs.flatMap(c => c.people), of = b => ps.filter(p => bandOf(p) === b), a = of('adult'), m = a.filter(p => p.sex === 'M').length, f = a.filter(p => p.sex === 'F').length, u = a.length - m - f, none = of('').length;
  return [[cs.length, cs.length === 1 ? 'Cabin' : 'Cabins'], [ps.length, ps.length === 1 ? 'Person' : 'People'], [a.length, a.length === 1 ? 'Adult' : 'Adults', a.length ? [m && m + ' M', f && f + ' F', u && u + ' not given'].filter(Boolean).join(', ') : ''], [of('teen').length, of('teen').length === 1 ? 'Teen' : 'Teens', '13 to 17'], [of('kid').length, of('kid').length === 1 ? 'Kid' : 'Kids', '5 to 12'], [of('little').length, 'Under 5', of('little').length ? 'No small parts' : ''], ...(none ? [[none, 'No age given']] : [])];
}

function vFish(t) {
  // Guests see the groups they deliver for, plus any without a name on them.
  const ok = g => !t.guestOf || !t.me || !g.who || g.who === t.me, mineG = t.fish.groups.filter(ok);
  const F = { groups: mineG, cabins: t.fish.cabins.filter(c => mineG.some(g => g.id === c.group)) }; if (!F.groups.some(g => g.id === fishGroup)) fishGroup = '';
  const cabins = F.cabins.filter(c => !fishGroup || c.group === fishGroup).sort(walkOrder), done = cabins.filter(c => c.done).length;
  const seg = t.guestOf ? '' : `<div class="seg">${[['deliver', 'Deliver'], ['gifts', 'Gifts']].map(([k, l]) => `<button class="${fishView === k ? 'go' : 'alt'}" data-a="fishView" data-v="${k}" aria-pressed="${fishView === k}">${l}</button>`).join('')}</div>`;
  const chips = F.groups.length > 1 ? `<div class="wrap" style="margin-bottom:14px">${[['', 'All groups'], ...F.groups.map(g => [g.id, g.name])].map(([k, l]) => `<button class="${fishGroup === k ? 'go' : 'alt'}" style="font-size:15px" data-a="fishGroup" data-v="${E(k)}" aria-pressed="${fishGroup === k}">${E(l)}</button>`).join('')}</div>` : '';
  const print = cabins.length ? `<button class="txt" data-a="${t.guestOf ? 'printFish' : 'sheet'}" data-v="${t.guestOf ? 'walk' : 'fishPrint'}">Save as PDF${onIos() ? '' : ' or print'}</button>` : '';
  const top = `<section><div class="row"><h2 class="f">Fish Extender</h2>${t.guestOf ? '' : '<button class="txt" data-a="tab" data-v="plan">Back to Plan</button>'}</div>`;
  const add = t.guestOf ? '' : `<div class="two"><button class="${F.cabins.length ? 'alt' : 'go'}" data-a="sheet" data-v="paste">Paste a sheet</button><button class="alt" data-a="cabin" data-v="">Add a cabin</button></div>`;
  if (t.guestOf && !F.cabins.length) return top + '<p>No cabins to deliver to yet.</p></section>';
  if (!F.cabins.length && !F.groups.length) return top + `<p style="margin-bottom:14px">Bring in the cabins you're gifting to. Copy the rows from your group's sign-up sheet and paste them, or add cabins one at a time.</p>${add}</section>`;
  if (fishView === 'gifts' && !t.guestOf) return top + seg + chips + (print ? `<div class="row"><span class="f"></span>${print}</div>` : '') + '</section>' + F.groups.filter(g => !fishGroup || g.id === fishGroup).map(g => {
    const cs = F.cabins.filter(c => c.group === g.id).sort(walkOrder), fun = partyList(cs), each = cs.flatMap(c => c.people.filter(p => p.gift).map(p => [p, c]));
    return `<section><div class="row"><h2 class="f">${E(g.name)}</h2><button class="txt" data-a="group" data-v="${E(g.id)}">Edit</button></div>
    ${cs.length ? `<div class="sum shop">${shopRows(cs).map(([n, l, x]) => `<div><b>${n}</b><span class="dim">${l}${x ? `<small>${x}</small>` : ''}</span></div>`).join('')}</div>` : '<p class="dim">No cabins in this group yet.</p>'}
    ${fun.length ? `<div class="party"><h3>🎉 Celebrations</h3><ul>${fun.map(x => `<li>${partyLine(x)}</li>`).join('')}</ul></div>` : ''}
    <h3 style="margin-top:18px">Gifts to get ready</h3>
    <ul>${g.gifts.map(x => `<li class="it ${x.done ? 'done' : ''}"><button class="ck" data-a="giftDone" data-v="${E(x.id)}" aria-pressed="${x.done}" aria-label="Ready: ${E(x.x)}"><i>${x.done ? '✓' : ''}</i></button><span class="f">${E(x.x)}</span><b>× ${x.qty}</b><button class="txt" data-a="giftDel" data-v="${E(x.id)}" aria-label="Remove ${E(x.x)}">Remove</button></li>`).join('')}</ul>
    <form data-f="gift" data-v="${E(g.id)}" style="display:grid;gap:10px;margin-top:12px"><input id="g-${E(g.id)}" name="x" placeholder="Gift to get ready" aria-label="Gift" maxlength="60" required><div class="grp">${stepper('How many', 'q-' + g.id, 'qty', Math.max(1, cs.length), { min: 1, max: 500 })}</div><button class="alt" style="grid-column:1/-1">Add gift</button></form>
    ${each.length ? `<h3 style="margin-top:18px">For one person</h3><ul>${each.map(([p, c]) => `<li class="it"><span class="f">${E(p.gift)}<br><span class="dim">${E(p.name)}, room ${E(c.room || 'not set')}</span></span></li>`).join('')}</ul>` : ''}</section>`;
  }).join('');
  const decks = [...new Set(cabins.map(c => +deckOf(c.room)).filter(Boolean))].sort((a, b) => a - b), lo = decks[0], hi = decks.at(-1);
  const way = decks.length > 1 ? `<div class="segc by" role="group" aria-label="Walking order">${[['', 'Going up', lo, hi], ['down', 'Going down', hi, lo]].map(([v, l, a, b]) => `<button class="${fishDown === !!v ? 'on' : ''}" data-a="fishDir" data-v="${v}" aria-pressed="${fishDown === !!v}">${l}<small>Deck ${a} → ${b}</small></button>`).join('')}</div>` : '';
  let zone = null;
  return top + seg + chips + `<div class="row"><h3 class="f">${done} of ${cabins.length} delivered</h3>${print}</div><div class="bar"><i style="width:${cabins.length ? done / cabins.length * 100 : 0}%"></i></div>${way}
  ${cabins.map(c => {
    const z = placeOf(c), head = z !== zone ? `<h3 class="zone">${E(z)}</h3>` : ''; zone = z;
    return head + `<div class="fx ${c.done ? 'done' : ''}"><button class="ck" data-a="cabinDone" data-v="${E(c.id)}" aria-pressed="${c.done}" aria-label="Delivered: room ${E(c.room)}"><i>${c.done ? '✓' : ''}</i></button><button class="open" data-a="cabin" data-v="${E(c.id)}">${cabinCard(c, !fishGroup && F.groups.length > 1 ? groupName(t, c.group) : '')}</button></div>`;
  }).join('') || '<p class="dim" style="padding:14px 0">No cabins in this group yet.</p>'}<div style="margin-top:18px">${add}</div></section>`;
}

const AGES = ['Adult', 'Under 1', ...Array.from({ length: 17 }, (_, n) => String(n + 1))];
const guestFields = (p, i) => `<details ${p.name ? '' : 'open'}><summary><span class="gtop"><b>${E(p.name) || 'New person'}</b>${guestTags(p)}</span></summary><div class="g"><input type="hidden" name="pid" value="${E(p.id)}"><label>Name<input id="pn${i}" name="pname" value="${E(p.name)}" maxlength="60"></label><label>Age<select id="pa${i}" name="page"><option value="">Not set</option>${[...AGES, ...(p.age && !AGES.includes(p.age) ? [p.age] : [])].map(x => `<option value="${E(x)}" ${x === p.age ? 'selected' : ''}>${E(x)}</option>`).join('')}</select></label><label>Gender<select id="ps${i}" name="psex">${[['', 'Not set'], ['F', 'Female'], ['M', 'Male']].map(([v, l]) => `<option value="${v}" ${v === p.sex ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label>Celebrating${pickOrType('pfun', p.fun, [['Celebrating', FUN.map(x => [x, x])]], { blank: 'Nothing set', ph: 'Celebrating' })}</label><label>Favorites<input id="pf${i}" name="plikes" value="${E(p.likes)}"></label><label>Allergy, if any<input id="pl${i}" name="pallergy" value="${E(p.allergy)}"></label><label>Gift just for them<input id="pg${i}" name="pgift" value="${E(p.gift)}"></label><p class="dim">Clear the name to remove this person.</p></div></details>`;

// ── On paper ──
// Everyone in a room, with ages. The family name has its own column, so it isn't repeated after each first name.
const roomNames = c => { const f = familyOf(c).toLowerCase(); return c.people.map(p => { const n = f && p.name.toLowerCase().endsWith(' ' + f) ? p.name.slice(0, -f.length - 1).trim() : p.name; return E(n) + (p.age ? ` (${E(p.age)})` : ''); }).join(', '); };
function walkSheet(t, list) {
  let zone = null; const many = new Set(list.map(c => c.group)).size > 1;
  return `<table class="walk"><thead><tr><th></th><th>Cabin</th><th>Family</th><th>Who's in the room</th><th>Allergies</th><th>Celebrating</th></tr></thead><tbody>${[...list].sort(walkOrder).map(c => {
    const z = placeOf(c), h = z !== zone ? `<tr class="sec"><td colspan="6">${E(z)}</td></tr>` : ''; zone = z; const al = [...c.people.filter(p => p.allergy).map(p => `<b>${E(p.name)}: ${E(p.allergy)}</b>`), ...(cabinAllergy(c) ? [`<b>${E(cabinAllergy(c))}</b>`] : [])];
    return h + `<tr><td><span class="box">${c.done ? '✓' : ''}</span></td><td class="rm">${E(c.room || 'Not set')}</td><td>${E(familyOf(c))}${many ? `<br><small>${E(groupName(t, c.group))}</small>` : ''}</td><td>${c.people.length ? `${roomNames(c)}<br><small>${headCount(c.people)}</small>` : 'No names yet'}</td><td>${al.join('<br>')}</td><td>${partyList([c]).map(([w, , x]) => `${E(w)}: ${E(x)}`).join('<br>')}</td></tr>`;
  }).join('')}</tbody></table>`;
}
function prepSheet(cs) {
  const fun = partyList(cs);
  return `<p class="pcnt">${shopRows(cs).map(([n, l, x]) => `<span><b>${n}</b> ${l}${x && l !== 'Under 5' ? ` (${x})` : ''}</span>`).join('')}</p>${fun.length ? `<p><b>Celebrations:</b> ${fun.map(([w, r, x]) => `${E(w)}${r ? ` (${E(r)})` : ''}, ${E(x)}`).join('; ')}</p>` : ''}
  <table><thead><tr>${['Cabin', 'Name', 'Age', 'M/F', 'Favorites', 'Allergies', 'Celebrating'].map(h => `<th>${h}</th>`).join('')}</tr></thead>${[...cs].sort(walkOrder).map(c => { const l = c.people.length ? c.people : [mkGuest()], extra = [wholeFun(c) && 'Whole cabin celebrating: ' + wholeFun(c), c.notes].filter(Boolean).join('. ');
    return `<tbody>${l.map((p, i) => `<tr class="${i ? '' : 'first'}"><td>${E(c.room || 'Not set')}</td><td>${E(p.name) || 'No names yet'}</td><td>${E(p.age)}</td><td>${p.sex}</td><td>${E(p.likes)}${p.gift ? `${p.likes ? '<br>' : ''}Gift: ${E(p.gift)}` : ''}</td><td><b>${E(p.allergy)}</b></td><td>${E(p.fun)}</td></tr>`).join('')}${extra ? `<tr><td></td><td colspan="6">${E(extra)}</td></tr>` : ''}</tbody>`; }).join('')}</table>`;
}
function fishPage(t, kind) {
  const ok = g => (!fishGroup || g.id === fishGroup) && (!t.guestOf || !t.me || !g.who || g.who === t.me), gs = t.fish.groups.filter(ok), cs = t.fish.cabins.filter(c => gs.some(g => g.id === c.group)), prep = kind === 'prep';
  return [`${t.name}, ${prep ? 'gift prep' : 'Fish Extender deliveries'}`, `<h1>${prep ? 'Gift prep' : 'Fish Extender deliveries'}</h1><p>${E(t.name)}${fishGroup ? ', ' + E(groupName(t, fishGroup)) : ''}. ${plural(cs.length, 'cabin')}, ${plural(sum(cs, c => c.people.length), 'guest')}.</p>${prep ? gs.map(g => [g, cs.filter(c => c.group === g.id)]).filter(x => x[1].length).map(([g, l]) => (gs.length > 1 ? `<h2>${E(g.name)}</h2>` : '') + prepSheet(l)).join('') : walkSheet(t, cs)}`];
}
