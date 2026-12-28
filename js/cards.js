// Disney gift cards, kept handy in Money with a Copy button for each number.
// A card number and its security code spend like cash, so they stay on this device: in their own saved slot, never in S. That keeps them
// out of sync, backup files, guest copies, printouts and Undo without anyone having to remember to leave them out.
const GC_KEY = KEY + '-giftcards', GC_NAMES = ['Mickey', 'Minnie', 'Stitch', 'Moana', 'Elsa', 'Tinker Bell', 'Woody', 'Castle', 'Cruise ship', 'Holiday', 'eGift card'];
let gcShow = false, gcOpen = false;   // numbers are hidden again whenever the app reopens or goes to the background
const gcDigits = v => String(v || '').replace(/\D/g, '');
const gcLoad = () => { try { const l = JSON.parse(localStorage.getItem(GC_KEY) || '[]'); return (Array.isArray(l) ? l : []).filter(c => c && typeof c === 'object').map(c => ({ id: String(c.id || ''), name: String(c.name || ''), bal: num(c.bal), num: gcDigits(c.num), ean: gcDigits(c.ean) })); } catch (e) { return []; } };
function gcSave(l) { try { localStorage.setItem(GC_KEY, JSON.stringify(l)); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); return true; } catch (e) { return false; } }
const gcFour = s => s.replace(/(.{4})(?=.)/g, '$1 ');
const gcMask = s => gcShow || s.length < 5 ? (gcShow ? gcFour(s) : '••••') : gcFour('•'.repeat(s.length - 4) + s.slice(-4));
// Disney's numbers are 16 digits. The code is 8 on newer cards and 4 on older ones.
const gcOdd = c => [c.num && c.num.length !== 16 && `This card number has ${plural(c.num.length, 'digit')}. Disney's have 16.`, c.ean && ![4, 8].includes(c.ean.length) && `This EAN has ${plural(c.ean.length, 'digit')}. They're usually 8, or 4 on older cards.`].filter(Boolean);

function gcRow(c) {
  const line = (k, label, v) => v ? `<div class="gcn"><span class="f"><small>${label}</small><b>${k === 'ean' && !gcShow ? '•'.repeat(v.length) : gcMask(v)}</b></span><button class="alt" data-a="gcCopy" data-v="${E(c.id)}:${k}" aria-label="Copy ${label}, ${E(c.name)}">Copy</button></div>` : `<div class="gcn"><span class="f"><small>${label}</small>Not added</span></div>`;
  return `<div class="gc"><div class="row"><b class="f">${E(c.name)}</b><b>${c.bal == null ? '' : $c(c.bal)}</b>${c.num ? `<button class="txt" data-a="gcShare" data-v="${E(c.id)}" aria-label="Share ${E(c.name)}">Share</button>` : ''}<button class="txt" data-a="gcEdit" data-v="${E(c.id)}" aria-label="Edit ${E(c.name)}">Edit</button></div>${line('num', 'Card number', c.num)}${line('ean', 'EAN', c.ean)}${gcOdd(c).map(x => `<p class="warn">${x}</p>`).join('')}</div>`;
}
function vCards(t) {
  const all = gcLoad(); if (t.guestOf || (!all.length && !places(t).some(p => ['wdw', 'dlr', 'dcl'].includes(p)))) return '';
  const live = all.filter(c => c.bal !== 0).sort((a, b) => (b.bal ?? -1) - (a.bal ?? -1)), used = all.filter(c => c.bal === 0), known = live.filter(c => c.bal != null);
  return `<section class="gcs"><details id="gcs" ${gcOpen ? 'open' : ''}><summary><h2 class="f">Gift cards</h2><span>${all.length ? (known.length ? $c(sum(known, c => c.bal)) + ' · ' : '') + plural(live.length, 'card') : 'None yet'}</span></summary>
    <div class="row">${live.length ? `<button class="txt" data-a="gcShow" aria-pressed="${gcShow}">${gcShow ? 'Hide numbers' : 'Show numbers'}</button>` : ''}<span class="f"></span><button class="txt" data-a="gcEdit" data-v="">Add a card</button></div>
    ${live.map(gcRow).join('')}
    ${used.length ? `<details class="gcu"><summary>Used up, ${plural(used.length, 'card')}</summary>${used.map(c => `<div class="row"><span class="f">${E(c.name)}${c.num ? ' •••• ' + E(c.num.slice(-4)) : ''}</span><button class="txt" data-a="gcEdit" data-v="${E(c.id)}" aria-label="Edit ${E(c.name)}">Edit</button></div>`).join('')}</details>` : ''}
    <p class="dim">Saved on this device only, never synced or backed up, so keep the real cards. These balances aren't part of your trip totals.</p></details></section>`;
}

SHEETS.giftCard = id => {
  const c = gcLoad().find(c => c.id === id) || { name: '', bal: null, num: '', ean: '' };
  return head(id ? c.name : 'Add a gift card', `<form data-f="giftCard" data-v="${E(id || '')}" autocomplete="off"><div class="grp"><label>Card${pickOrType('name', c.name, [['Card', GC_NAMES.map(x => [x, x])]], { blank: 'Gift card', ph: 'Nickname' })}</label>${stepper('Balance', 'gcb', 'bal', c.bal, { max: 9999, step: 5, money: true, blank: true })}</div>
    <div class="grp"><label>Card number<input name="num" id="gcnum" inputmode="numeric" autocomplete="off" maxlength="24" placeholder="16 digits" value="${E(gcFour(c.num))}"></label><label>EAN<input name="ean" id="gcean" inputmode="numeric" autocomplete="off" maxlength="16" placeholder="Security code" value="${E(c.ean)}"></label></div>
    <p class="dim">Part of the card number and the EAN can be under the scratch-off strip. Older cards call the EAN "SEC". Set the balance to $0 when it's used up.</p>
    <button class="go">Save</button>${id ? `<button type="button" class="txt" data-a="gcDel" data-v="${E(id)}">Remove this card</button>` : ''}</form>`);
};
const gcRedraw = () => { if (S.tab === 'money' && trip()) draw(); };
FORM.giftCard = (o, b) => {
  const l = gcLoad(), old = l.find(c => c.id === b.v), c = { id: old ? old.id : newId(), name: (o.name || '').trim() || 'Gift card', bal: num(o.bal), num: gcDigits(o.num), ean: gcDigits(o.ean) };
  if (!old && !c.num && !c.ean && c.bal == null) return toast('Add the card number or the balance first.');
  const twin = c.num && l.find(x => x.num === c.num && x.id !== c.id); if (twin) return toast(`You already have this card, as ${twin.name}.`);
  if (old) Object.assign(old, c); else l.push(c);
  if (!gcSave(l)) return toast("This device couldn't save the card. Its storage may be full.");
  gcOpen = true; close_(); gcRedraw(); toast('Gift card saved on this device');
};
ACT.gcEdit = b => open_('giftCard', b.v);
ACT.gcShow = () => { gcShow = !gcShow; gcRedraw(); };
ACT.gcDel = (b, el) => twice(b, el, 'Tap again to remove it. This can\'t be undone', () => { const ok = gcSave(gcLoad().filter(c => c.id !== b.v)); close_(); gcRedraw(); toast(ok ? 'Gift card removed' : "This device couldn't save that change."); });
// Digits only, so it pastes straight into Disney's boxes.
ACT.gcCopy = async b => {
  const [id, k] = b.v.split(':'), c = gcLoad().find(c => c.id === id); if (!c || !c[k]) return; const what = k === 'ean' ? 'EAN' : 'Card number';
  try { await navigator.clipboard.writeText(c[k]); toast(`${what} copied, ${c.name}`); } catch (e) { gcShow = true; gcRedraw(); toast("Couldn't copy, so the numbers are showing. Press and hold to copy."); }
};
// Both numbers as a message. Each sits on its own line, digits only, so whoever gets it can copy one at a time.
const gcText = c => [`${c.name === 'Gift card' ? 'Disney gift card' : c.name + ' Disney gift card'}`, `Card number:\n${c.num}`, c.ean && `EAN:\n${c.ean}`].filter(Boolean).join('\n');
ACT.gcShare = async b => {
  const c = gcLoad().find(c => c.id === b.v); if (!c || !c.num) return; const text = gcText(c);
  if (navigator.share) try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; }   // closed without sending
  try { await navigator.clipboard.writeText(text); toast(`${c.ean ? 'Both numbers' : 'Card number'} copied. Paste into a message.`); } catch (e) { gcShow = true; gcRedraw(); toast("Couldn't share, so the numbers are showing. Press and hold to copy."); }
};
document.addEventListener('toggle', e => { if (e.target.id === 'gcs' && e.target.isConnected) { gcOpen = e.target.open; if (!gcOpen && gcShow) { gcShow = false; gcRedraw(); } } }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden && gcShow) { gcShow = false; gcRedraw(); } });
addEventListener('storage', e => { if (e.key === GC_KEY) gcRedraw(); });
