// Reading a pasted sign-up sheet, and what the Fish Extender buttons do.
const FIELDS = [['', 'Skip'], ['room', 'Cabin number'], ['family', 'Family name'], ['name', 'Guest names'], ['age', 'Age'], ['sex', 'Gender'], ['likes', 'Favorites'], ['allergy', 'Allergies'], ['celebrating', 'Celebrating'], ['info', 'Extra info'], ['group', 'Group'], ['notes', 'Notes']];
const MANY = ['likes', 'allergy', 'info', 'notes'];   // more than one column can feed these
function guessField(h) {
  const s = String(h || '').toLowerCase().trim(); if (s.length > 60) return '';
  return /last\s*name|surname|family/.test(s) ? 'family' : /first\s*name|full\s*name|name\(s\)|^names?$|guest|person|passenger/.test(s) ? 'name' : /state\s*room|cabin|room/.test(s) ? 'room'
    : /gender|\bsex\b|^m\s*\/\s*f$/.test(s) ? 'sex' : /\bages?\b/.test(s) ? 'age' : /charac|favou?rite|\blikes?\b/.test(s) ? 'likes' : /allerg|food\s*pref/.test(s) ? 'allergy' : /celebrat|occasion/.test(s) ? 'celebrating'
    : /note/.test(s) ? 'notes' : /\bgroup\b|exchange/.test(s) ? 'group' : /\binfo|comment|^other$|details/.test(s) ? 'info' : '';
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
// A header has at least three column names, one of them for the cabin or the guest. Someone whose row says "any character,
// no allergies, celebrating a birthday" is still a person, because their own name and cabin don't read like column names.
const isHeader = r => { const g = r.map(guessField); return g.filter(Boolean).length >= 3 && r.some((x, i) => (g[i] === 'room' && !/\d/.test(x)) || g[i] === 'name' || g[i] === 'family') && !r.some(x => /^#?\d{4,5}$/.test(x)); };
function guessColumns(rows, n) {   // no header row: go by what the cells look like
  const map = Array(n).fill(''), vals = [...Array(n).keys()].map(c => rows.map(r => r[c] || '').filter(Boolean)), used = new Set();
  const share = (v, fn) => v.length ? v.filter(fn).length / v.length : 0;
  const pick = (field, fn) => { let b = -1, bs = .4; vals.forEach((v, c) => { const s = used.has(c) ? 0 : share(v, fn); if (s > bs) { bs = s; b = c; } }); if (b >= 0) { map[b] = field; used.add(b); } };
  pick('room', x => /^\d{4,5}$/.test(x)); pick('sex', x => /^(m|f|male|female)$/i.test(x)); pick('age', x => /^(adult|under 1)$/i.test(x) || (/\d/.test(x) && /^[\d\s,/.\-+MF]+$/i.test(x))); pick('allergy', x => /allerg|^none$|n\/a|nope|peanut|\bnuts?\b|gluten|dairy/i.test(x)); pick('name', x => x.includes(',') && x.length < 60 && /^[^\d]*[A-Za-z]{2,}/.test(x));
  const avg = c => sum(vals[c], x => x.length) / (vals[c].length || 1);
  for (let c = 0; c < n; c++) if (!used.has(c) && vals[c].length && avg(c) < 16 && share(vals[c], x => !x.includes(',') && /[A-Za-z]/.test(x)) > .5) { const f = map.includes('name') ? 'family' : 'name'; if (map.includes(f)) break; map[c] = f; used.add(c); }
  [...Array(n).keys()].filter(c => !used.has(c) && vals[c].length).sort((a, b) => avg(b) - avg(a)).slice(0, 2).forEach((c, i) => { map[c] = i ? 'notes' : 'likes'; });
  return map;
}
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
const PARTY = /birthday|\bb-?day|anniv|celebrat|honeymoon|graduat|first (disney )?cruise|1st (disney )?cruise|wedding|engage|retire|turning \d|quince|sweet 16|reunion|vow renewal/i;
// One row per person or one per cabin, or a mix. A blank cabin number belongs to the cabin above it, except right after a repeated
// header, where it starts a new cabin with no number so nobody lands in the wrong room.
function readSheet(raw, forced, into = 'My group') {
  const grid = parseTsv(raw); if (!grid.length) return null;
  const n = Math.max(...grid.map(r => r.length)), hi = grid.findIndex(isHeader), data = hi < 0 ? grid.filter(r => !bannerOf(r)) : grid.slice(hi + 1), cols = [...Array(n).keys()];
  const map = forced || (hi < 0 ? guessColumns(data, n) : cols.map(i => guessField(grid[hi][i])).map((f, i, l) => f && l.indexOf(f) < i && !MANY.includes(f) ? '' : f));
  const heads = cols.map(i => hi < 0 ? 'Column ' + (i + 1) : grid[hi][i] || 'Column ' + (i + 1));
  const get = (r, f) => cols.filter(i => map[i] === f).map(i => orBlank(r[i] || '')).filter(Boolean).join('; ');
  const real = data.filter(r => !bannerOf(r) && !isHeader(r)), oneEach = v => v && !/[,;\n]/.test(v);
  // "Smith, Jon" with one age is a last name and a first name. "Ana, Leo" with two ages is two people.
  const commas = real.filter(r => get(r, 'name').includes(',')), flip = commas.length > 0 && commas.every(r => /^[^,\n]+,[^,\n]+$/.test(get(r, 'name')) && (oneEach(get(r, 'age')) || oneEach(get(r, 'sex'))));
  let group = grid.slice(0, Math.max(hi, 0)).map(bannerOf).filter(Boolean).at(-1) || '', cur = null, fresh = true; const out = [];
  const add = (r, room) => { cur = { ...mkCabin(''), room, family: get(r, 'family') }; out.push({ group: get(r, 'group') || group || into, cabin: cur }); return cur; };
  (hi < 0 ? grid : data).forEach(r => {
    if (bannerOf(r)) { group = bannerOf(r); cur = null; fresh = true; return; }
    if (isHeader(r)) { fresh = true; return; }
    const cell = get(r, 'room'), nums = cell.match(/\d{4,5}/g) || [], room = nums.length === 1 ? nums[0] : cell, last = get(r, 'family'), nameCell = get(r, 'name');
    const names = (flip && nameCell.includes(',') ? [nameCell.split(',').reverse().map(s => s.trim()).join(' ')] : nameCell.split(/,|;|\n|\s&\s|\sand\s/)).map(s => s.trim()).filter(Boolean), split = v => v.split(/[,;\n]/).map(s => s.trim()), ages = split(get(r, 'age')), sexes = split(get(r, 'sex'));
    if (!names.length && !room && !last) return;
    const ppl = names.map((raw, i) => { const p = [...raw.matchAll(/\(([^)]*)\)/g)].map(m => m[1]).join(' '), [a, s] = readAge(ages[i] || p); return cleanGuest({ ...mkGuest(), name: raw.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim(), age: a, sex: sexOf(sexes[i] || '') || s || sexOf(p) }); });
    // Which cabin: the same number again, or a blank one, carries on with the one above.
    const num = roomDigits(room), same = cur && (get(r, 'group') || group || into) === out.at(-1).group && (room ? (num ? num === roomDigits(cur.room) : room.toLowerCase() === cur.room.toLowerCase() && nameKey(last || surname(ppl)) === nameKey(familyOf(cur))) : !fresh && !(names.length > 1 && last && nameKey(last) !== nameKey(cur.family)));
    const again = num && !same && out.find(x => roomDigits(x.cabin.room) === num && nameKey(x.group) === nameKey(get(r, 'group') || group || into));
    if (again) cur = again.cabin; else if (room && cur && !cur.room && !fresh && !same && names.length < 2) cur.room = room; else if (!same) add(r, room);
    fresh = false;
    if (last && !cur.family) cur.family = last;
    else if (last && nameKey(last) !== nameKey(cur.family)) ppl.forEach(p => { if (!/\s/.test(p.name)) p.name += ' ' + last; });
    ppl.forEach(p => { if (!cur.people.some(q => nameKey(q.name) === nameKey(p.name) && q.age === p.age)) cur.people.push(p); });
    const info = get(r, 'info'), party = [get(r, 'celebrating'), PARTY.test(info) ? info : ''].filter(Boolean).join('; '), say = [get(r, 'notes'), PARTY.test(info) ? '' : info].filter(Boolean).join('. ');
    const al = get(r, 'allergy'), likes = perPerson(get(r, 'likes'), ppl, 'likes'), left = al && !noAllergy(al) ? perPerson(al, ppl, 'allergy') : '', fun = perPerson(party, ppl, 'fun');
    ppl.forEach(p => Object.assign(p, cleanGuest(p)));
    if (fun) cur.celebrating = [cur.celebrating, fun].filter(Boolean).join('; ');
    const who = ppl.length === 1 && say ? `${ppl[0].name}: ${say}` : say, old = cabinAllergy(cur), keep = cur.notes.replace(/\.?\s*Allergy: .+/s, ''), all = [old, left && !noAllergy(left) ? left : ''].filter(Boolean).join('; ');
    cur.notes = [keep, who, likes && 'Favorites: ' + likes, all && 'Allergy: ' + all].filter(Boolean).join('. ');
  });
  out.forEach(({ cabin: c }) => { if (!c.family) c.family = surname(c.people); });
  if (hi < 0 && !out.some(x => roomDigits(x.cabin.room).length > 3)) out.length = 0;   // just some text, not a sheet
  return { rows: out, map, heads, guessed: hi < 0, unnamed: out.some(x => x.group === into) };
}
// The cabin already here that a sheet's cabin means: the same number, or the same family and a shared name while one has no number.
function sameCabin(t, group, cabin) {
  const g = t.fish.groups.find(g => nameKey(g.name) === nameKey(group)), l = g ? t.fish.cabins.filter(c => c.group === g.id) : [], d = roomDigits(cabin.room);
  const hit = d ? l.filter(c => roomDigits(c.room) === d) : []; if (hit.length) return hit;
  const f = nameKey(familyOf(cabin)); return l.filter(c => (!d || !roomDigits(c.room)) && f && nameKey(familyOf(c)) === f && c.people.some(p => cabin.people.some(q => nameKey(q.name) === nameKey(p.name)))).slice(0, 1);
}
// Same room in the same group is updated, not added twice. Delivered ticks and personal gifts stay.
function addSheet(t, rows) {
  let added = 0, updated = 0;
  rows.forEach(({ group, cabin }) => {
    let g = t.fish.groups.find(g => nameKey(g.name) === nameKey(group)); if (!g) t.fish.groups.push(g = { id: newId(), name: group.trim(), gifts: [] });
    const [old, ...twins] = sameCabin(t, group, cabin); if (!old) { added++; t.fish.cabins.push({ ...cabin, group: g.id }); return; }
    updated++; const had = [old, ...twins].flatMap(c => c.people);   // an older import could make one cabin for each person: they join up here
    const used = new Set(), ppl = cabin.people.map(p => { const o = had.find(o => !used.has(o.id) && nameKey(o.name) === nameKey(p.name)); if (!o) return p; used.add(o.id); return { ...o, ...Object.fromEntries(['age', 'sex', 'likes', 'allergy', 'fun'].map(k => [k, p[k] || o[k]])) }; });
    const gifted = had.filter(o => o.gift && !used.has(o.id));   // someone you set a gift aside for isn't dropped
    Object.assign(old, { room: cabin.room || old.room, family: cabin.family || old.family, celebrating: cabin.celebrating || old.celebrating, notes: cabin.notes || old.notes, done: old.done || twins.some(c => c.done), people: ppl.length ? [...ppl, ...gifted] : had });
    old.celebrating = wholeFun(old);   // people carry their own now
    t.fish.cabins = t.fish.cabins.filter(c => !twins.includes(c));
  });
  return { added, updated };
}

// A sheet that doesn't name its group goes with the group that already has those rooms, else the one you're looking at, else a new one.
function groupFor(t, rows) {
  const n = g => rows.filter(x => sameCabin(t, g.name, x.cabin).length).length, best = [...t.fish.groups].sort((a, b) => n(b) - n(a))[0];
  return best && n(best) ? best.name : groupName(t, fishGroup) || newGroup(t);
}
const newGroup = t => { let n = 'My group', i = 2; while (t.fish.groups.some(g => nameKey(g.name) === nameKey(n))) n = 'My group ' + i++; return n; };
const readPasted = (raw, map, into) => { const t = trip(), key = '\u0001', a = readSheet(raw, map, key); return !a || !a.unnamed ? a && { ...a, into: '' } : ((g = into || groupFor(t, a.rows)) => ({ ...a, into: g, rows: a.rows.map(x => x.group === key ? { ...x, group: g } : x) }))(); };
ACT.readSheet = () => { const raw = $('#pst').value; pasted = { raw, result: raw.trim() ? readPasted(raw) : null }; again(); };
CHANGE.into = el => { pasted.result = readPasted(pasted.raw, pasted.result.map, el.value === '+' ? newGroup(trip()) : el.value); again(); };

SHEETS.paste = () => {
  const t = trip(), r = pasted && pasted.result, n = r ? r.rows.length : 0, ppl = n ? sum(r.rows, x => x.cabin.people.length) : 0, many = n && new Set(r.rows.map(x => nameKey(x.group))).size > 1, lost = n ? r.rows.filter(x => !roomDigits(x.cabin.room)).length : 0;
  const box = `<textarea id="pst" aria-label="Sheet rows">${E(pasted ? pasted.raw : '')}</textarea><button type="button" class="${n ? 'alt' : 'go'}" data-a="readSheet">${n ? 'Read it again' : 'Read it'}</button>`;
  if (!n) return head('Paste a sheet', `<div class="g"><p>Copy the rows from your group's Google Sheet, header row included, and paste them here. One row per person or per cabin both work.</p>${box}${pasted ? '<p class="warn">No cabins found in that. Try copying the header row too.</p>' : ''}</div>`);
  return head('Check it first', `<div class="g"><h3 class="found">${plural(n, 'cabin')} · ${plural(ppl, 'guest')} detected</h3>${r.guessed ? '<p class="warn">There was no header row, so the columns are a guess. Check them below.</p>' : ''}${lost ? `<p class="warn">${plural(lost, 'cabin')} ${lost === 1 ? 'has' : 'have'} no room number. You can add it after importing.</p>` : ''}
    ${r.into && t.fish.groups.length ? `<label>Goes in<select data-c="into">${t.fish.groups.map(g => `<option ${g.name === r.into ? 'selected' : ''}>${E(g.name)}</option>`).join('')}<option value="+" ${t.fish.groups.some(g => g.name === r.into) ? '' : 'selected'}>A new group</option></select></label>` : ''}
    <button class="go" data-a="addSheet">Import ${plural(n, 'cabin')}</button>
    <div class="prev">${r.rows.map(({ group, cabin: c }) => `<div class="fx"><div class="open">${sameCabin(t, group, c).length ? tag('Updates one you have', 'yes') : ''}${cabinCard(c, many ? group : '')}</div></div>`).join('')}</div>
    <p class="dim">A room you already have in that group is updated, not added twice. Delivered ticks stay.</p>
    <details ${r.guessed ? 'open' : ''} id="pmap"><summary>Something in the wrong place?</summary><div class="g">${r.heads.map((h, i) => `<label>${E(h)}<select id="mp${i}" data-c="map" data-i="${i}">${FIELDS.map(([v, l]) => `<option value="${v}" ${r.map[i] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}</div></details>
    <details><summary>Change what you pasted</summary><div class="g">${box}</div></details></div>`);
};
CHANGE.map = el => { const m = [...pasted.result.map]; if (el.value && !MANY.includes(el.value)) m.forEach((v, i) => { if (v === el.value) m[i] = ''; }); m[el.dataset.i] = el.value; const result = readPasted(pasted.raw, m, pasted.result.into); pasted.result = result.rows.length ? result : { ...result, rows: pasted.result.rows }; again(); $('#pmap').open = true; };
ACT.fishDir = b => { fishDown = !!b.v; try { localStorage.setItem(KEY + '-fishdir', fishDown ? 'down' : ''); } catch (e) {} draw(); };
GUEST_OK.push('fishDir');
SHEETS.fishPrint = () => head(onIos() ? 'Save as PDF' : 'Save as PDF or print', `<div class="g">${bigPick('printFish', 'walk', '🚪', 'Delivery walking sheet', 'By deck, with boxes to tick')}${bigPick('printFish', 'prep', '🎁', 'Gift prep sheet', 'Everyone, with ages and favorites')}<p class="dim">${onTouch() ? 'Makes a PDF, then you pick where it goes: Files, Messages or a printer.' : 'Saves a PDF to your downloads.'} ${fishGroup ? 'Only the group you have picked is on it.' : 'The walking sheet follows the order you picked on Deliver.'}</p>${onIos() ? '' : '<div class="two"><button class="alt" data-a="printFish" data-v="walk:print">Print walking sheet</button><button class="alt" data-a="printFish" data-v="prep:print">Print prep sheet</button></div>'}</div>`);
ACT.printFish = b => { const [kind, print] = b.v.split(':'); close_(); paper(fishPage(trip(), kind), print); };
