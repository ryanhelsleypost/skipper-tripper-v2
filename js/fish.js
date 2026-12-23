// Fish Extender: only reachable while a cruise is on the trip.
// Deliver = one walking list in ship order. Gifts = what to get ready, per group.
let fishView = 'deliver', fishGroup = '';

// Disney ship rooms: the last three digits are the room, the digits before are the deck.
const roomDigits = r => String(r || '').replace(/\D/g, '');
const deckOf = r => { const d = roomDigits(r); return d.length > 3 ? d.slice(0, -3) : ''; };
const SPOTS = ['Forward', 'Midship', 'Aft'];
const spotOf = c => { if (c.spot) return c.spot; const d = roomDigits(c.room); if (d.length < 4) return ''; const n = +d.slice(-3); return n < 300 ? 'Forward' : n < 600 ? 'Midship' : 'Aft'; };
const ageYears = a => { const m = /\d+/.exec(a || ''); return m ? +m[0] : null; };
const guestLine = p => p.name + (p.age ? ' ' + p.age : '');
const walkOrder = (a, b) => (+deckOf(a.room) || 99) - (+deckOf(b.room) || 99) || (SPOTS.indexOf(spotOf(a)) + 9) % 9 - (SPOTS.indexOf(spotOf(b)) + 9) % 9 || roomDigits(a.room).localeCompare(roomDigits(b.room), undefined, { numeric: true });
const groupName = (t, id) => (t.fish.groups.find(g => g.id === id) || {}).name || '';
const placeOf = c => [deckOf(c.room) ? 'Deck ' + deckOf(c.room) : '', spotOf(c)].filter(Boolean).join(', ') || 'Room not set';

function vFish(t) {
  // Guests see the groups they deliver for, plus any without a name on them.
  const ok = g => !t.guestOf || !t.me || !g.who || g.who === t.me, mineG = t.fish.groups.filter(ok);
  const F = { groups: mineG, cabins: t.fish.cabins.filter(c => mineG.some(g => g.id === c.group)) }; if (!F.groups.some(g => g.id === fishGroup)) fishGroup = '';
  const cabins = F.cabins.filter(c => !fishGroup || c.group === fishGroup).sort(walkOrder), done = cabins.filter(c => c.done).length;
  const seg = t.guestOf ? '' : `<div class="seg">${[['deliver', 'Deliver'], ['gifts', 'Gifts']].map(([k, l]) => `<button class="${fishView === k ? 'go' : 'alt'}" data-a="fishView" data-v="${k}" aria-pressed="${fishView === k}">${l}</button>`).join('')}</div>`;
  const chips = F.groups.length > 1 ? `<div class="wrap" style="margin-bottom:14px">${[['', 'All groups'], ...F.groups.map(g => [g.id, g.name])].map(([k, l]) => `<button class="${fishGroup === k ? 'go' : 'alt'}" style="font-size:15px" data-a="fishGroup" data-v="${E(k)}" aria-pressed="${fishGroup === k}">${E(l)}</button>`).join('')}</div>` : '';
  const top = `<section><div class="row"><h2 class="f">Fish Extender</h2>${t.guestOf ? '' : '<button class="txt" data-a="tab" data-v="plan">Back to Plan</button>'}</div>`;
  const add = t.guestOf ? '' : `<div class="two"><button class="${F.cabins.length ? 'alt' : 'go'}" data-a="sheet" data-v="paste">Paste a sheet</button><button class="alt" data-a="cabin" data-v="">Add a cabin</button></div>`;
  if (t.guestOf && !F.cabins.length) return top + '<p>No cabins to deliver to yet.</p></section>';
  if (!F.cabins.length && !F.groups.length) return top + `<p style="margin-bottom:14px">Bring in the cabins you're gifting to. Copy the rows from your group's sign-up sheet and paste them, or add cabins one at a time.</p>${add}</section>`;
  if (fishView === 'gifts' && !t.guestOf) return top + seg + chips + '</section>' + F.groups.filter(g => !fishGroup || g.id === fishGroup).map(g => {
    const cs = F.cabins.filter(c => c.group === g.id), ps = cs.flatMap(c => c.people), little = ps.filter(p => { const y = ageYears(p.age); return y != null && y < 5; }).length;
    const each = ps.filter(p => p.gift);
    return `<section><div class="row"><h2 class="f">${E(g.name)}</h2><button class="txt" data-a="group" data-v="${E(g.id)}">Edit</button></div><p class="dim">${plural(cs.length, 'cabin')}, ${plural(ps.length, 'person', 'people')}${little ? `, ${little} under 5` : ''}</p>
    <ul>${g.gifts.map(x => `<li class="it ${x.done ? 'done' : ''}"><button class="ck" data-a="giftDone" data-v="${E(x.id)}" aria-pressed="${x.done}" aria-label="Ready: ${E(x.x)}"><i>${x.done ? '✓' : ''}</i></button><span class="f">${E(x.x)}</span><b>× ${x.qty}</b><button class="txt" data-a="giftDel" data-v="${E(x.id)}" aria-label="Remove ${E(x.x)}">Remove</button></li>`).join('')}</ul>
    <form data-f="gift" data-v="${E(g.id)}" style="display:grid;gap:10px;margin-top:12px"><input id="g-${E(g.id)}" name="x" placeholder="Gift to get ready" aria-label="Gift" maxlength="60" required><div class="grp">${stepper('How many', 'q-' + g.id, 'qty', Math.max(1, cs.length), { min: 1, max: 500 })}</div><button class="alt" style="grid-column:1/-1">Add gift</button></form>
    ${each.length ? `<h3 style="margin-top:18px">For one person</h3><ul>${each.map(p => { const c = cs.find(c => c.people.includes(p)); return `<li class="it"><span class="f">${E(p.gift)}<br><span class="dim">${E(p.name)}, room ${E(c.room || 'not set')}</span></span></li>`; }).join('')}</ul>` : ''}</section>`;
  }).join('');
  let zone = null;
  return top + seg + chips + `<div class="row"><h3 class="f">${done} of ${cabins.length} delivered</h3>${cabins.length ? '<button class="txt" data-a="printFish">Print the list</button>' : ''}</div><div class="bar"><i style="width:${cabins.length ? done / cabins.length * 100 : 0}%"></i></div>
  ${cabins.map(c => {
    const z = placeOf(c), head = z !== zone ? `<h3 class="zone">${E(z)}</h3>` : ''; zone = z;
    const al = [...c.people.filter(p => p.allergy).map(p => p.name + ', ' + p.allergy), ...(/Allergy: (.+)/.exec(c.notes) || []).slice(1)];
    return head + `<div class="fx ${c.done ? 'done' : ''}"><button class="ck" data-a="cabinDone" data-v="${E(c.id)}" aria-pressed="${c.done}" aria-label="Delivered: room ${E(c.room)}"><i>${c.done ? '✓' : ''}</i></button><button class="open" data-a="cabin" data-v="${E(c.id)}"><span class="room">${E(c.room || 'No room yet')}</span> <b>${E(c.family)}</b><br><span class="dim">${E(c.people.map(guestLine).join(', ') || 'No names yet')}${!fishGroup && F.groups.length > 1 && groupName(t, c.group) ? '<br>' + E(groupName(t, c.group)) : ''}</span>${al.length ? `<br><span class="warn">Allergy: ${E(al.join('; '))}</span>` : ''}</button></div>`;
  }).join('') || '<p class="dim" style="padding:14px 0">No cabins in this group yet.</p>'}<div style="margin-top:18px">${add}</div></section>`;
}

const guestFields = (p, i) => `<details ${p.name ? '' : 'open'}><summary>${E(guestLine(p)) || 'New person'}${p.allergy ? '&nbsp;<span class="warn">allergy</span>' : ''}</summary><div class="g"><input type="hidden" name="pid" value="${E(p.id)}"><div class="two"><label>Name<input id="pn${i}" name="pname" value="${E(p.name)}" maxlength="60"></label><label>Age<select id="pa${i}" name="page">${['', 'Adult', 'Under 1', ...Array.from({ length: 17 }, (_, n) => String(n + 1))].concat(p.age).filter((x, n, l) => l.indexOf(x) === n).map(x => `<option value="${E(x)}" ${x === p.age ? 'selected' : ''}>${E(x) || 'Not set'}</option>`).join('')}</select></label></div><label>Favorites<input id="pf${i}" name="plikes" value="${E(p.likes)}"></label><label>Allergy, if any<input id="pl${i}" name="pallergy" value="${E(p.allergy)}"></label><label>Gift just for them<input id="pg${i}" name="pgift" value="${E(p.gift)}"></label><p class="dim">Clear the name to remove this person.</p></div></details>`;

const fishTable = (t, list) => { list = [...list].sort(walkOrder); return `<table><tr><th></th><th>Room</th><th>Where</th><th>Who</th><th>Favorites, gifts</th><th>Allergies, notes</th></tr>${list.map(c => `<tr><td><span class="box"></span></td><td><b>${E(c.room)}</b><br>${E(c.family)}</td><td>${E(placeOf(c))}<br>${E(groupName(t, c.group))}</td><td>${c.people.map(p => E(guestLine(p))).join('<br>')}</td><td>${c.people.filter(p => p.likes || p.gift).map(p => `<b>${E(p.name)}</b>: ${E([p.likes, p.gift && 'gift: ' + p.gift].filter(Boolean).join('; '))}`).join('<br>')}</td><td>${c.people.filter(p => p.allergy).map(p => `<b>${E(p.name)}: ${E(p.allergy)}</b>`).join('<br>')}${c.celebrating ? '<br>Celebrating: ' + E(c.celebrating) : ''}${c.notes ? '<br>' + E(c.notes) : ''}</td></tr>`).join('')}</table>`; };
function printFish(t) {
  $('#print').innerHTML = `<h1>${E(t.name)}: Fish Extender deliveries</h1>${fishTable(t, t.fish.cabins.filter(c => !fishGroup || c.group === fishGroup))}`;
  window.print();
}

// ── Reading a pasted sign-up sheet ──
const FIELDS = [['', 'Skip'], ['room', 'Room'], ['family', 'Family name'], ['name', 'First names'], ['age', 'Ages'], ['sex', 'M or F'], ['likes', 'Favorites'], ['allergy', 'Allergies'], ['celebrating', 'Celebrating'], ['group', 'Group'], ['notes', 'Notes']];
function guessField(h) {
  const s = String(h || '').toLowerCase().trim();
  return /last\s*name|surname|family/.test(s) ? 'family' : /first\s*name|name\(s\)|^names?$|guest|person/.test(s) ? 'name' : /state\s*room|cabin|room/.test(s) ? 'room'
    : /gender|\bsex\b/.test(s) ? 'sex' : /\bages?\b/.test(s) ? 'age' : /charac|favou?rite/.test(s) ? 'likes' : /celebrat|occasion/.test(s) ? 'celebrating'
    : /allerg|food\s*pref/.test(s) ? 'allergy' : /note/.test(s) ? 'notes' : /\bgroup\b|exchange/.test(s) ? 'group' : '';
}
// Tab-separated text, including quoted cells that contain line breaks (how Google Sheets copies them).
function parseTsv(raw) {
  const rows = [[]]; let cell = '', q = false; const s = raw.replace(/\r\n?/g, '\n');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"' && cell === '' && /"[\t\n]|"$/.test(s.slice(i + 1))) q = true;
    else if (ch === '\t') { rows.at(-1).push(cell.trim()); cell = ''; }
    else if (ch === '\n') { rows.at(-1).push(cell.trim()); cell = ''; rows.push([]); }
    else cell += ch;
  }
  rows.at(-1).push(cell.trim());
  return rows.filter(r => r.some(Boolean));
}
const bannerOf = r => { const v = r.filter(Boolean); return v.length === 1 && /\bgroup\b/i.test(v[0]) ? (v[0] === v[0].toUpperCase() ? v[0].toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()) : v[0]) : ''; };
const isHeader = r => r.map(guessField).filter(Boolean).length >= 3;
function guessColumns(rows, n) {   // no header row: go by what the cells look like
  const map = Array(n).fill(''), vals = [...Array(n).keys()].map(c => rows.map(r => r[c] || '').filter(Boolean)), used = new Set();
  const share = (v, fn) => v.length ? v.filter(fn).length / v.length : 0;
  const pick = (field, fn) => { let b = -1, bs = .4; vals.forEach((v, c) => { const s = used.has(c) ? 0 : share(v, fn); if (s > bs) { bs = s; b = c; } }); if (b >= 0) { map[b] = field; used.add(b); } };
  pick('room', x => /^\d{4,5}$/.test(x)); pick('age', x => /\d/.test(x) && /^[\d\s,/.\-MF]+$/i.test(x)); pick('allergy', x => /allerg|^none$|n\/a|nope|peanut|\bnuts?\b|gluten|dairy/i.test(x)); pick('name', x => x.includes(',') && x.length < 60 && /^[^\d]*[A-Za-z]{2,}/.test(x));
  const avg = c => sum(vals[c], x => x.length) / (vals[c].length || 1);
  for (let c = 0; c < n; c++) if (!used.has(c) && vals[c].length && avg(c) < 16 && share(vals[c], x => !x.includes(',') && /[A-Za-z]/.test(x)) > .5) { const f = map.includes('name') ? 'family' : 'name'; if (map.includes(f)) break; map[c] = f; used.add(c); }
  [...Array(n).keys()].filter(c => !used.has(c) && vals[c].length).sort((a, b) => avg(b) - avg(a)).slice(0, 2).forEach((c, i) => { map[c] = i ? 'notes' : 'likes'; });
  return map;
}
const noAllergy = v => /^(no|none|n\/?a|nope|-+|no\s+(known\s+)?(food\s+)?allerg\w*)\.?$/i.test(v.trim());
// "Ann - Stitch; Bo - Elsa" goes to each person; anything that names nobody is returned as left over.
function perPerson(text, ppl, field) {
  const rest = [];
  text.split(/;|\n/).map(s => s.trim()).filter(Boolean).forEach(seg => {
    const m = /^([A-Za-z][A-Za-z .'’]{0,24}?)\s*[-:–]\s*(.+)$/.exec(seg), who = m && m[1].trim().toLowerCase();
    const p = m && ppl.find(p => { const n = p.name.toLowerCase(); return n && (n === who || n.split(/\s+/)[0] === who.split(/\s+/)[0]); });
    if (p) p[field] = [p[field], m[2].trim()].filter(Boolean).join('; '); else rest.push(seg);
  });
  if (rest.length && ppl.length === 1) { ppl[0][field] = [ppl[0][field], ...rest].filter(Boolean).join('; '); return ''; }
  return rest.join('; ');
}
function readSheet(raw, forced) {
  const grid = parseTsv(raw); if (!grid.length) return null;
  const n = Math.max(...grid.map(r => r.length)), hi = grid.findIndex(isHeader), data = hi < 0 ? grid.filter(r => !bannerOf(r)) : grid.slice(hi + 1);
  const map = forced || (hi < 0 ? guessColumns(data, n) : [...Array(n).keys()].map(i => guessField(grid[hi][i])));
  const heads = hi < 0 ? [...Array(n).keys()].map(i => 'Column ' + (i + 1)) : [...Array(n).keys()].map(i => grid[hi][i] || 'Column ' + (i + 1));
  const get = (r, f) => { const i = map.indexOf(f); return i < 0 ? '' : r[i] || ''; };
  let group = grid.slice(0, hi < 0 ? 0 : hi).map(bannerOf).filter(Boolean).at(-1) || '', cur = null; const out = [];
  const perFamily = data.some(r => /,|\n/.test(get(r, 'name'))) || (map.includes('family') && data.filter(r => get(r, 'room')).length >= data.filter(r => !bannerOf(r) && !isHeader(r)).length);
  (hi < 0 ? grid : data).forEach(r => {
    if (bannerOf(r)) { group = bannerOf(r); cur = null; return; }
    if (isHeader(r)) return;
    const room = get(r, 'room'), ages = get(r, 'age').split(/,|\n/).map(s => s.trim()), sex = (/[mf]/i.exec(get(r, 'sex')) || [''])[0].toUpperCase();
    const names = (perFamily ? get(r, 'name').split(/,|\n|\s&\s|\sand\s/) : [get(r, 'name')]).map(s => s.trim()).filter(Boolean);
    const ppl = names.map((raw, i) => { const g = /\(([MF])\)/i.exec(raw), a = ages[i] || ''; return { ...mkGuest(), name: raw.replace(/\([^)]*\)/g, '').trim(), age: a + (/^\d+$/.test(a) ? (g ? g[1].toUpperCase() : names.length === 1 ? sex : '') : '') }; });
    if (perFamily || room || !cur) {
      if (!room && !get(r, 'family') && !ppl.length) return;
      cur = { ...mkCabin(''), room, family: get(r, 'family'), celebrating: get(r, 'celebrating') }; out.push({ group: get(r, 'group') || group || 'My group', cabin: cur });
    }
    cur.people.push(...ppl);
    const al = get(r, 'allergy'), likes = perPerson(get(r, 'likes'), ppl, 'likes'), left = al && !noAllergy(al) ? perPerson(al, ppl, 'allergy') : '';
    ppl.forEach(p => { if (noAllergy(p.allergy)) p.allergy = ''; });
    cur.notes = [cur.notes, get(r, 'notes'), likes && 'Favorites: ' + likes, left && 'Allergy: ' + left].filter(Boolean).join('. ');
  });
  return { rows: out, map, heads, guessed: hi < 0 };
}
// Same room in the same group is updated, not added twice; delivered ticks and personal gifts stay.
function addSheet(t, rows) {
  let added = 0, updated = 0;
  rows.forEach(({ group, cabin }) => {
    let g = t.fish.groups.find(g => g.name.trim().toLowerCase() === group.trim().toLowerCase());
    if (!g) t.fish.groups.push(g = { id: newId(), name: group.trim(), gifts: [] });
    const old = cabin.room && t.fish.cabins.find(c => c.group === g.id && roomDigits(c.room) === roomDigits(cabin.room));
    if (old) {
      updated++;
      const ppl = cabin.people.map(p => { const o = old.people.find(o => o.name.toLowerCase() === p.name.toLowerCase()); return o ? { ...o, age: p.age || o.age, likes: p.likes || o.likes, allergy: p.allergy || o.allergy } : p; });
      Object.assign(old, { family: cabin.family || old.family, celebrating: cabin.celebrating || old.celebrating, notes: cabin.notes || old.notes, people: ppl.length ? ppl : old.people });
    } else { added++; t.fish.cabins.push({ ...cabin, group: g.id }); }
  });
  return { added, updated };
}
