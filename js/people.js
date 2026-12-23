// Your people: everyone who usually travels, with their documents and emergency contacts, kept apart from any one trip.
// Each trip still holds its own copy (t.info), so older versions keep working. Saving someone here or on a trip updates
// both, and naming them on a trip fills theirs in. The list is S.folk: it syncs to people who edit, and is never in guestView.
const nameKey = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
// The id comes from the name, so two phones that add the same person end up with one record.
const folkId = name => { let a = 5381, b = 52711; for (const c of nameKey(name)) { const n = c.codePointAt(0); a = (a * 33 ^ n) >>> 0; b = (b * 33 ^ n) >>> 0; } return 'p' + a.toString(36) + b.toString(36); };
const folkFor = name => nameKey(name) ? S.folk.find(p => p.id === folkId(name)) : null;
const infoOnly = p => Object.fromEntries(Object.keys(INFO).map(k => [k, INFO[k] === 'date' ? (/^\d{4}-\d\d-\d\d$/.test(p[k]) ? p[k] : '') : typeof p[k] === 'string' ? p[k] : '']));
const hasInfo = p => !!p && Object.keys(INFO).some(k => p[k]);
const cleanFolk = l => (Array.isArray(l) ? l : []).filter(p => p && typeof p.name === 'string' && p.name.trim()).map(p => ({ id: folkId(p.name), name: p.name.trim(), kid: !!p.kid, ...infoOnly(p) })).filter((p, i, a) => a.findIndex(q => q.id === p.id) === i);

function flatFolk(l) { const out = {}; l.forEach(p => FIELDS_OF.H.forEach(f => { out[`folk~H~${p.id}/${f}`] = JSON.stringify(p[f] ?? null); })); return out; }
const flatAll = () => ({ ...flatten(S.trips), ...flatFolk(S.folk) });
function rebuildFolk(shadow) {
  const rec = {}; Object.entries(shadow).forEach(([p, [v]]) => { if (!p.startsWith('folk~H~')) return; const [k, f] = p.split('/'); try { (rec[k] = rec[k] || {})[f] = JSON.parse(v); } catch (e) {} });
  return cleanFolk(Object.values(rec).filter(o => !o._gone));
}
// What's shared, plus anyone only this phone knows about.
const mergeFolk = () => { const seen = keysOf(SY.shadow); return [...rebuildFolk(SY.shadow), ...S.folk.filter(p => !seen.has('folk~H~' + p.id))]; };

// Saves someone's info everywhere they appear. Nothing filled in means forget it everywhere.
function savePerson(name, kid, from) {
  const info = infoOnly(from), any = hasInfo(info), id = folkId(name);
  S.folk = [...S.folk.filter(p => p.id !== id), ...(any ? [{ id, name: name.trim(), kid: !!kid, ...info }] : [])];
  S.trips.filter(mine).forEach(t => infoPeople(t).filter(p => folkId(p.name) === id).forEach(p => {
    if (!t.people.length) savePeopleOnce(t);
    t.info = [...t.info.filter(x => x.id !== p.id), ...(any ? [{ id: p.id, ...info }] : [])];
  }));
}
// Fills in anyone on a trip who has nothing there yet. Returns how many.
function pullInfo(t) {
  if (!mine(t)) return 0; let n = 0;
  infoPeople(t).forEach(p => { const f = folkFor(p.name); if (!f || infoOf(t, p.id)) return; if (!t.people.length) savePeopleOnce(t); t.info.push({ id: p.id, ...infoOnly(f) }); n++; });
  return n;
}
// First run of this version: gathers people from the trips, newest trip first, older ones filling the gaps.
// When syncing, this waits for the shared copy, so a phone that's behind can't put old details over new ones.
function gatherFolk() {
  let hit = 0; const fresh = {};
  S.trips.filter(mine).sort((a, b) => b.start.localeCompare(a.start)).forEach(t => infoPeople(t).forEach(p => {
    const x = infoOf(t, p.id), id = folkId(p.name); if (!hasInfo(x) || folkFor(p.name)) return;
    const f = fresh[id] = fresh[id] || { id, name: p.name.trim(), kid: !!p.kid, ...infoOnly({}) }; Object.keys(INFO).forEach(k => { f[k] = f[k] || x[k] || ''; });
  }));
  Object.values(fresh).forEach(f => { S.folk.push(f); hit++; });
  S.trips.filter(t => mine(t) && endOf(t) >= today_()).forEach(t => { hit += pullInfo(t); });
  if (hit) { save(); gentleDraw(); }
}
// Names from your trips and the saved list, the ones who travel most first.
function usual() {
  const by = {}; const see = (p, w) => { const k = nameKey(p.name); if (!k) return; const u = by[k] = by[k] || { name: p.name.trim(), kid: !!p.kid, n: 0 }; u.n += w; };
  S.trips.filter(mine).sort((a, b) => b.start.localeCompare(a.start)).forEach(t => (t.people.length ? t.people : t.names.map((name, i) => ({ name, kid: i >= t.adults }))).forEach(p => see(p, 1))); S.folk.forEach(p => see(p, 0.5));
  return Object.values(by).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
}
const usualPick = () => { const l = usual().slice(0, 16); return l.length ? `<b class="cap">Tap to add your usual people</b><div class="wrap" id="usual">${l.map(p => `<button type="button" class="alt" data-a="addUsual" data-v="${E(p.name)}" data-kid="${p.kid ? 1 : ''}">${E(p.name)}${folkFor(p.name) ? '<small>info saved</small>' : ''}</button>`).join('')}</div>` : ''; };
function showUsual() { if (!$('#usual')) return; const on = personRows().map(r => nameKey(r.querySelector('input').value)); let left = 0; $('#usual').querySelectorAll('button').forEach(b => { b.hidden = on.includes(nameKey(b.dataset.v)); left += !b.hidden; }); $('#usual').hidden = !left; $('#usual').previousElementSibling.hidden = !left; }

const infoBits = x => hasInfo(x) ? [x.pass || x.passExp ? 'Passport' + (x.passExp ? ' to ' + fmt(x.passExp, { month: 'short', year: 'numeric' }) : '') : '', x.ktn && 'Known Traveler', x.dl && "Driver's license", x.ins && 'Insurance', (x.c1 || x.c1p) && 'Emergency contact'].filter(Boolean).join(', ') || 'Started' : 'Nothing added yet';
SHEETS.folk = () => { const l = usual(); return head('Your people', `<div class="g">${l.map(p => { const x = folkFor(p.name), old = x && x.passExp && x.passExp < today_(); return `<button class="day alt" style="padding:12px 14px;border-radius:14px" data-a="folkOne" data-v="${E(p.name)}"><span class="f"><h3>${E(p.name)}</h3><span class="dim">${E(infoBits(x))}</span>${old ? '<span class="warn" style="display:block;padding:0;margin:0">Passport has expired</span>' : ''}</span><span class="txt">Open</span></button>`; }).join('') || '<p>Name people on a trip and they\'ll show up here.</p>'}<p class="dim">Kept apart from your trips, so deleting a trip doesn't lose it. Add someone to a trip by name and their info comes along. ${SY.code ? 'It syncs with your trips, so anyone with your sync code can see it.' : "It's only on this phone until you turn on sync."} Guests never see it.</p></div>`); };
SHEETS.folkOne = name => { const p = usual().find(p => nameKey(p.name) === nameKey(name)); return p ? personForm(p.name, folkFor(p.name) || {}, 'folk', p.name, 'folk', '') : head('Your people', '<p>That person isn\'t on the list any more.</p>'); };
