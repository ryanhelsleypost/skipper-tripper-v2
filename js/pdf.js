// Turns a page made for printing (headings, paragraphs, tables, the packing list) into a real PDF file, on the device and offline.
// iPhones can't save a PDF from a web app's print window, and the Home Screen app may not open one at all, so Save as PDF comes here.
// It reads the same HTML that Print uses, so the two never drift apart. Text is Helvetica, which every PDF reader already has.
const PDF_W = [
  '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584 0 556 0 222 556 333 1000 556 556 333 1000 667 333 1000 0 611 0 0 222 222 333 333 350 556 1000 333 1000 500 333 944 0 500 667 278 333 556 556 556 556 260 556 333 737 370 556 584 333 737 333 400 584 333 333 333 556 537 278 333 333 365 556 834 834 834 611 667 667 667 667 667 667 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 500 556 556 556 556 278 278 278 278 556 556 556 556 556 556 556 584 611 556 556 556 556 500 556 500',
  '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584 0 556 0 278 556 500 1000 556 556 333 1000 667 333 1000 0 611 0 0 278 278 500 500 350 556 1000 333 1000 556 333 944 0 500 667 278 333 556 556 556 556 280 556 333 737 370 556 584 333 737 333 400 584 333 333 333 611 556 278 333 333 365 556 834 834 834 611 722 722 722 722 722 722 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 556 556 556 556 556 278 278 278 278 611 611 611 611 611 611 611 584 611 611 611 611 611 556 611 556',
].map(s => s.split(' ').map(Number));
const PDF_HI = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ', PDF_SWAP = { '→': '>', '←': '<', '✓': 'x', '−': '-', 'ł': 'l', 'Ł': 'L', 'đ': 'd', 'Đ': 'D', 'ı': 'i', '\u202f': ' ', '\u2009': ' ', '\u2011': '-' };
// Characters the font has, one byte each. Accents it lacks fall back to the plain letter, and emoji are dropped.
function pdfText(s) {
  let o = ''; const one = ch => { const c = ch.codePointAt(0), i = PDF_HI.indexOf(ch); return (c >= 32 && c < 127) || (c >= 160 && c < 256) ? ch : i >= 0 ? String.fromCharCode(128 + i) : null; };
  for (const ch of s.normalize('NFC')) o += one(ch) ?? (PDF_SWAP[ch] || [...ch.normalize('NFKD')].map(one).filter(x => x != null).join('') || (/\p{L}|\p{N}/u.test(ch) ? '?' : ''));
  return o;
}
const pdfWide = (s, b, size) => { let n = 0; for (let i = 0; i < s.length; i++) n += PDF_W[b ? 1 : 0][s.charCodeAt(i) - 32] || 0; return n * size / 1000; };

function pdfBlob(html, title) {
  const W = 612, H = 792, M = 36, FULL = W - 2 * M, BOTTOM = H - M - 16, root = document.createElement('div'), pages = []; root.innerHTML = html;
  let out, y; const f2 = n => +n.toFixed(2), page = () => { pages.push(out = []); y = M; }; page();
  const line = (x1, y1, x2, y2, w = .5, g = .6) => out.push(`${g} G ${w} w ${f2(x1)} ${f2(H - y1)} m ${f2(x2)} ${f2(H - y2)} l S`);
  const text = (x, base, s, b, size) => { if (s.trim()) out.push(`BT /F${b ? 2 : 1} ${size} Tf ${f2(x)} ${f2(H - base)} Td (${s.replace(/[\\()]/g, '\\$&')}) Tj ET`); };
  const box = (x, top, d, on) => { out.push(`0 G 1 w ${f2(x)} ${f2(H - top - d)} ${d} ${d} re S`); if (on) out.push(`0 G 1.6 w ${f2(x + d * .2)} ${f2(H - top - d * .55)} m ${f2(x + d * .42)} ${f2(H - top - d * .78)} l ${f2(x + d * .82)} ${f2(H - top - d * .22)} l S`); };

  // What's inside a cell or paragraph: words, line breaks and tick boxes.
  function bits(el, size, bold, l = []) {
    el.childNodes.forEach(n => {
      if (n.nodeType === 3) pdfText(n.data).split(/([ \n\t]+)/).forEach(s => { if (s) l.push(/^[ \n\t]+$/.test(s) ? { s: ' ', b: bold, z: size, sp: 1 } : { s, b: bold, z: size }); });
      else if (n.nodeType !== 1) return;
      else if (n.tagName === 'BR') l.push({ br: 1 });
      else if (n.classList.contains('box')) l.push({ box: 1, on: !!n.textContent.trim() });
      else { bits(n, n.tagName === 'SMALL' ? size - 1.5 : size, bold || n.tagName === 'B', l); if (n.parentNode.classList.contains('pcnt')) l.push({ s: '    ', b: false, z: size, sp: 1 }); }
    }); return l;
  }
  const wide = t => t.box ? 13 : pdfWide(t.s, t.b, t.z);
  function wrap(l, width) {
    const rows = [[]]; let x = 0, sp = null; const put = t => { rows.at(-1).push({ ...t, x }); x += wide(t); }, next = () => { rows.push([]); x = 0; sp = null; };
    l.forEach(t => {
      if (t.br) return next(); if (t.sp) { if (x) sp = t; return; }
      const gap = sp ? wide(sp) : 0, w = wide(t);
      if (x && x + gap + w > width) next(); else x += gap; sp = null;
      if (t.box || w <= width) return put(t);
      let s = ''; for (const ch of t.s) { if (s && x + pdfWide(s + ch, t.b, t.z) > width) { put({ ...t, s }); next(); s = ''; } s += ch; } put({ ...t, s });   // one very long word
    }); return rows;
  }
  const draw = (rows, x, top, lead) => rows.forEach((r, i) => r.forEach(t => t.box ? box(x + t.x, top + i * lead + 1, 11, t.on) : text(x + t.x, top + i * lead + lead * .78, t.s, t.b, t.z)));
  const need = h => { if (y + h > BOTTOM && y > M) { page(); return true; } return false; };

  function para(el, size, bold, before, after, keep = 0) {
    const lead = size * 1.3, rows = wrap(bits(el, size, bold), FULL); if (!rows.some(r => r.length)) return;
    if (y > M) y += before; need(Math.min(rows.length, 3) * lead + keep); rows.forEach(r => { need(lead); draw([r], M, y, lead); y += lead; }); y += after;
  }
  function table(el) {
    const Z = 8.6, L = Z * 1.28, P = 4, trs = [...el.querySelectorAll('tr')], isHead = r => r.children.length > 0 && [...r.children].every(c => c.tagName === 'TH'), cols = Math.max(...trs.map(r => r.children.length));
    const cells = trs.map(r => { const sec = r.classList.contains('sec'); return { r, sec, head: isHead(r), first: r.classList.contains('first'), c: [...r.children].map(c => ({ span: c.colSpan || 1, l: bits(c, c.classList.contains('rm') ? 11 : sec ? 9.5 : isHead(r) ? 8 : Z, sec || isHead(r) || c.classList.contains('rm')) })) }; });
    // Columns share the page the way a browser would: everyone gets their longest word, then what's left goes to whoever has more to say.
    const lo = Array(cols).fill(0), hi = Array(cols).fill(0);
    cells.forEach(r => { let i = 0; r.c.forEach(c => { if (c.span === 1) { let run = 0; c.l.forEach(t => { if (t.br) { run = 0; return; } const w = wide(t); run += w; if (!t.sp) lo[i] = Math.max(lo[i], w); hi[i] = Math.max(hi[i], run); }); } i += c.span; }); });
    const pad = 2 * P + 1, a = lo.map(w => Math.min(w, 130) + pad), b = hi.map((w, i) => Math.max(w + pad, a[i])), A = sum(a, w => w), B = sum(b, w => w), cw = A >= FULL ? a.map(w => w * FULL / A) : B <= FULL ? b.map(w => w + (FULL - B) * w * w / sum(b, w => w * w)) : a.map((w, i) => w + (b[i] - w) * (FULL - A) / (B - A));
    const ready = cells.map(r => { let i = 0; const c = r.c.map(c => { const x = sum(cw.slice(0, i), w => w), w = sum(cw.slice(i, i + c.span), w => w); i += c.span; return { x, w, rows: wrap(c.l, w - 2 * P) }; }); return { ...r, c, h: Math.max(...c.map(c => c.rows.length)) * L + (r.sec ? 10 : 6) }; }).map((r, i, l) => i && l[i - 1].sec ? { ...r, first: true } : r), head = ready.find(r => r.head);
    const row = (r, rows = c => c.rows, h = r.h) => {
      r.c.forEach(c => { if (r.head) out.push(`.93 g ${f2(M + c.x)} ${f2(H - y - h)} ${f2(c.w)} ${f2(h)} re f 0 g`); draw(rows(c), M + c.x + P, y + (r.sec ? 7 : 3), L); });
      if (r.sec) line(M, y + h, M + FULL, y + h, 1.4, 0); else { r.c.forEach(c => { line(M + c.x, y, M + c.x, y + h); }); line(M + FULL, y, M + FULL, y + h); line(M, y, M + FULL, y, r.first ? 1.2 : .5, r.first ? 0 : .6); line(M, y + h, M + FULL, y + h); } y += h;
    };
    if (y > M) y += 3;
    ready.forEach((r, i) => {
      const more = (r.sec || r.head) && ready[i + 1] ? ready[i + 1].h : 0, room = BOTTOM - M - (head ? head.h : 0);
      if (r.h > room) {   // a note longer than a page carries on over the next one
        const each = Math.floor((room - 6) / L), n = Math.max(...r.c.map(c => c.rows.length)); for (let k = 0; k < n; k += each) { const m = Math.min(each, n - k); if (need(m * L + 6) && head) row(head); row(r, c => c.rows.slice(k, k + m), m * L + 6); } return;
      }
      if (need(r.h + Math.min(more, 200)) && head && r !== head) row(head); row(r);
    }); y += 4;
  }
  function list(el) {
    const Z = 10, L = 14, w = FULL / 2 - 10, li = [...el.children].map(x => wrap(bits(x, Z, false).flatMap(t => t.box ? [] : [t]), w - 20)), half = Math.ceil(li.length / 2);
    for (let i = 0; i < half; i++) { const two = [li[i], li[i + half]], h = Math.max(...two.map(r => r ? r.length : 0)) * L + 3; need(h); two.forEach((r, k) => { if (r) { const x = M + k * (w + 20); box(x, y + 1.5, 10, false); draw(r, x + 18, y, L); } }); y += h; }
  }
  [...root.children].forEach(el => { const k = el.tagName; if (k === 'H1') para(el, 18, true, 0, 3); else if (k === 'H2') para(el, 14, true, 12, 3, 60); else if (k === 'H3') para(el, 11, true, 9, 2, 45); else if (k === 'TABLE') table(el); else if (k === 'UL') list(el); else para(el, el.classList.contains('pcnt') ? 10.5 : 9.5, false, 0, 5); });

  const name = pdfText(title), n = pages.length; pages.forEach((p, i) => { out = p; out.push('.35 g'); text(M, H - M + 6, name, false, 8); const s = `Page ${i + 1} of ${n}`; text(W - M - pdfWide(s, false, 8), H - M + 6, s, false, 8); });
  // The file itself: a list of numbered objects, then where each one starts.
  const objs = ['<</Type/Catalog/Pages 2 0 R>>', `<</Type/Pages/Count ${n}/Kids[${pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}]>>`, ...['Helvetica', 'Helvetica-Bold'].map(f => `<</Type/Font/Subtype/Type1/BaseFont/${f}/Encoding/WinAnsiEncoding>>`), `<</Title<FEFF${[...Array(title.length).keys()].map(i => title.charCodeAt(i).toString(16).padStart(4, '0')).join('')}>/Producer(Skipper Tripper)>>`];
  pages.forEach((p, i) => { const s = p.join('\n'); objs.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${7 + i * 2} 0 R>>`, `<</Length ${s.length}>>\nstream\n${s}\nendstream`); });
  let file = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; const at = objs.map((o, i) => { const a = file.length; file += `${i + 1} 0 obj\n${o}\nendobj\n`; return a; }), x = file.length;
  file += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${objs.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${x}\n%%EOF\n`;
  return new Blob([Uint8Array.from(file, c => c.charCodeAt(0))], { type: 'application/pdf' });
}

// ── Save or print ──
// iPhone and iPad get only Save as PDF, since their share sheet has Print in it. Computers download the file and can also print.
const onIos = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const onTouch = () => matchMedia('(pointer: coarse)').matches || onIos();
async function paper([title, html], print) {
  if (!print) { const name = title.replace(/[^\p{L}\p{N} _-]+/gu, '').replace(/\s+/g, ' ').trim() + '.pdf', blob = pdfBlob(html, title); if (!onTouch()) toast('PDF saved to your downloads'); return saveFile(blob, name, onTouch()); }
  const was = document.title; $('#print').innerHTML = html; document.title = title; addEventListener('afterprint', () => { document.title = was; }, { once: true });   // the print window names its PDF from this
  window.print();
}
