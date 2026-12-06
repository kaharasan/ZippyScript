// ZippyScript engine: parsing, text assembly, output formats, slide splitting.
// Pure logic, no DOM. The web app and a future desktop (Tauri) wrapper both import this file.

const AL = {gen:'Genesis',ge:'Genesis',gn:'Genesis',ex:'Exodus',exo:'Exodus',exod:'Exodus',lev:'Leviticus',lv:'Leviticus',le:'Leviticus',num:'Numbers',nu:'Numbers',nm:'Numbers',nb:'Numbers',deut:'Deuteronomy',dt:'Deuteronomy',de:'Deuteronomy',josh:'Joshua',jos:'Joshua',jsh:'Joshua',judg:'Judges',jdg:'Judges',jg:'Judges',jdgs:'Judges',ru:'Ruth',rth:'Ruth',ezr:'Ezra',neh:'Nehemiah',ne:'Nehemiah',est:'Esther',esth:'Esther',jb:'Job',ps:'Psalms',psa:'Psalms',psalm:'Psalms',pss:'Psalms',psm:'Psalms',pslm:'Psalms',pr:'Proverbs',prov:'Proverbs',prv:'Proverbs',pro:'Proverbs',ec:'Ecclesiastes',ecc:'Ecclesiastes',eccl:'Ecclesiastes',eccles:'Ecclesiastes',qoh:'Ecclesiastes',song:'Song of Solomon',sos:'Song of Solomon',ss:'Song of Solomon',sng:'Song of Solomon',songofsongs:'Song of Solomon',canticles:'Song of Solomon',is:'Isaiah',isa:'Isaiah',jer:'Jeremiah',je:'Jeremiah',jr:'Jeremiah',lam:'Lamentations',la:'Lamentations',ezek:'Ezekiel',eze:'Ezekiel',ezk:'Ezekiel',dan:'Daniel',da:'Daniel',dn:'Daniel',hos:'Hosea',ho:'Hosea',jl:'Joel',am:'Amos',ob:'Obadiah',obad:'Obadiah',jon:'Jonah',jnh:'Jonah',mic:'Micah',mi:'Micah',na:'Nahum',nah:'Nahum',hab:'Habakkuk',zep:'Zephaniah',zeph:'Zephaniah',zph:'Zephaniah',hag:'Haggai',hg:'Haggai',zec:'Zechariah',zech:'Zechariah',zch:'Zechariah',mal:'Malachi',ml:'Malachi',mt:'Matthew',mat:'Matthew',matt:'Matthew',mk:'Mark',mrk:'Mark',mr:'Mark',mar:'Mark',lk:'Luke',luk:'Luke',lu:'Luke',jn:'John',jhn:'John',joh:'John',jo:'John',ac:'Acts',act:'Acts',rom:'Romans',ro:'Romans',rm:'Romans',gal:'Galatians',ga:'Galatians',eph:'Ephesians',ephes:'Ephesians',phil:'Philippians',php:'Philippians',pp:'Philippians',col:'Colossians',tit:'Titus',phm:'Philemon',philem:'Philemon',pm:'Philemon',heb:'Hebrews',jas:'James',jm:'James',jud:'Jude',jd:'Jude',rev:'Revelation',re:'Revelation',rv:'Revelation',revelations:'Revelation'};
const NAL = {Samuel:['s','sa','sam','sm'],Kings:['k','ki','kg','kgs','kin'],Chronicles:['ch','chr','chron','chro'],Corinthians:['co','cor'],Thessalonians:['th','thes','thess','ths'],Timothy:['ti','tim','tm'],Peter:['p','pe','pet','pt'],John:['j','jn','jo','joh','jhn']};

export const MODES = [['universal','Universal'],['inline','Print · Inline'],['block','Print · Block'],['web','Web'],['email','Email'],['pptx','PowerPoint']];

export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export class FormatError extends Error {}
const fail = m => { throw new FormatError(m); };

/** bible: [{n: 'Genesis', c: [[verse1, verse2, ...], ...]}, ...] */
export function createEngine(bible) {
  const book = n => bible.find(b => b.n === n);

  function findBook(raw) {
    let s = raw.toLowerCase().replace(/\./g, ' ').replace(/\s+/g, ' ').trim(), num = '';
    const m = s.match(/^(1|2|3|iii|ii|i|first|second|third)(\s+|(?=[a-z]))/);
    if (m && (/\d/.test(m[1]) || m[2])) { num = {i:'1',ii:'2',iii:'3',first:'1',second:'2',third:'3'}[m[1]] || m[1]; s = s.slice(m[0].length); }
    const k = s.replace(/\s/g, ''); if (!k) return null;
    if (num) {
      for (const [base, al] of Object.entries(NAL)) if (al.includes(k) && book(num + ' ' + base)) return book(num + ' ' + base);
      return bible.find(b => b.n.startsWith(num + ' ') && b.n.slice(2).toLowerCase().replace(/\s/g, '').startsWith(k)) || null;
    }
    if (AL[k]) return book(AL[k]);
    return bible.find(b => !/^\d/.test(b.n) && b.n.toLowerCase().replace(/\s/g, '').startsWith(k)) || null;
  }

  function segs(b, spec) {
    const single = b.c.length === 1, res = [];
    if (!spec) { if (single) spec = '1'; else fail(`Add a chapter for ${b.n}.`); }
    let cur = null, vm = false;
    for (const grp of spec.split(';')) { vm = false;
      for (const t of grp.split(',').filter(Boolean)) {
        const m = t.match(/^(\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?$/); if (!m) fail(`Couldn't read “${t}”.`);
        const [a, v, c, d] = m.slice(1).map(x => x == null ? null : +x); let s, whole = false;
        if (v != null) { s = c == null ? [a, v, a, v] : d != null ? [a, v, c, d] : [a, v, a, c]; vm = true; }
        else if (vm || single) { const ch = single ? 1 : cur; s = d != null ? [ch, a, c, d] : [ch, a, ch, c ?? a]; vm = true; }
        else { s = [a, 1, c ?? a, -1]; whole = true; }
        const [c1, v1, c2] = s; let v2 = s[3];
        if (!b.c[c1 - 1] || !b.c[c2 - 1]) fail(`${b.n} has ${b.c.length} chapter${b.c.length > 1 ? 's' : ''}.`);
        if (v2 === -1) v2 = b.c[c2 - 1].length;
        if (!b.c[c1 - 1][v1 - 1]) fail(`${b.n} ${c1} has ${b.c[c1 - 1].length} verses.`);
        if (!b.c[c2 - 1][v2 - 1]) fail(`${b.n} ${c2} has ${b.c[c2 - 1].length} verses.`);
        if (c2 < c1 || (c2 === c1 && v2 < v1)) fail(`“${t}” runs backwards.`);
        res.push({c1, v1, c2, v2, whole}); cur = c2;
      }
    }
    return res;
  }

  // Break score after each word: 0 verse end, 1 sentence, 2 clause, 3 comma, 5 plain word.
  function build(p, {tag = false} = {}) {
    const toks = []; let prev = null;
    const push = (w, vEnd) => toks.push({w, after: vEnd ? 0 : /[.?!]["’)]*$/.test(w) ? 1 : /[;:]$/.test(w) ? 2 : /,$/.test(w) ? 3 : 5});
    for (const g of p.segs) {
      if (prev) push('…', false);
      let c = g.c1, v = g.v1;
      for (;;) {
        if (prev && prev.c !== c) push(`(${c}:${v})`, false);
        const ws = p.b.c[c - 1][v - 1].split(' '); ws.forEach((w, i) => push(w, i === ws.length - 1));
        prev = {c, v}; if (c === g.c2 && v === g.v2) break;
        v++; if (v > p.b.c[c - 1].length) { c++; v = 1; }
      }
    }
    const one = p.segs.every(g => g.c1 === p.segs[0].c1 && g.c2 === g.c1);
    const name = p.b.n === 'Psalms' && one ? 'Psalm' : p.b.n;
    let r = '', pe = null;
    for (const g of p.segs) {
      let piece;
      if (g.whole) piece = g.c1 === g.c2 ? `${g.c1}` : `${g.c1}-${g.c2}`;
      else if (g.c1 === g.c2) piece = `${g.c1}:${g.v1}${g.v2 !== g.v1 ? '-' + g.v2 : ''}`;
      else piece = `${g.c1}:${g.v1}-${g.c2}:${g.v2}`;
      if (pe && !pe.whole && !g.whole && pe.c2 === g.c1) r += ', ' + piece.replace(/^\d+:/, '');
      else r += (pe ? '; ' : '') + piece;
      pe = g;
    }
    return {toks, text: toks.map(t => t.w).join(' '), ref: name + ' ' + r + (tag ? ' KJV' : '')};
  }

  /** Parse "jn 3:16-18; rom 5:8" into passages [{toks, text, ref}]. Throws FormatError. */
  function parse(input, opts = {}) {
    const parts = input.replace(/[–—]/g, '-').split(';').map(s => s.trim()).filter(Boolean), out = [];
    for (const p of parts) {
      const cont = /^\d+([:.]\d+)?(-\d+([:.]\d+)?)?(\s*,\s*\d+([:.]\d+)?(-\d+([:.]\d+)?)?)*$/.test(p);
      if (cont && out.length) { out[out.length - 1].spec += ';' + p.replace(/\s/g, '').replace(/\./g, ':'); continue; }
      const m = p.match(/^((?:[123]\s*|(?:i{1,3}|first|second|third)\s+)?[a-z][a-z .]*?)\s*(\d[\d:.,\s-]*)?$/i);
      if (!m) fail(`Couldn't read “${p}”.`);
      const b = findBook(m[1]); if (!b) fail(`Unknown book: “${m[1].trim()}”.`);
      out.push({b, spec: (m[2] || '').replace(/\s/g, '').replace(/\./g, ':')});
    }
    return out.map(x => build({b: x.b, segs: segs(x.b, x.spec)}, opts));
  }

  return {parse, findBook};
}

/** Text output for one mode. refPos: 'end' | 'top'. Returns {plain, html?, code?}. */
export function format(ps, mode, {refPos = 'end'} = {}) {
  const q = t => `“${t}”`, top = refPos === 'top', NB = ' ', nb = r => r.replace(/ /g, NB);
  const pl = p => top ? `${nb(p.ref)}${NB}- ${q(p.text)}` : `${q(p.text)}${NB}-${NB}${nb(p.ref)}`;
  const two = p => top ? `${p.ref}\n${q(p.text)}` : `${q(p.text)}\n- ${p.ref}`;
  const keep = h => `<span style="white-space:nowrap">${h.replace(/ /g, '&nbsp;')}</span>`;
  const plain = ps.map(mode === 'universal' || mode === 'inline' ? pl : two).join('\n\n');
  switch (mode) {
    case 'universal': return {plain};
    case 'inline': return {plain, html: ps.map(p => top ? `<p>${keep(esc(p.ref) + ' -')} ${esc(q(p.text))}</p>` : `<p>${esc(q(p.text))}${keep(' - ' + esc(p.ref))}</p>`).join('')};
    case 'block': return {plain, html: ps.map(p => {
      const Q = `<p style="margin:0 0.5in ${top ? '12pt' : '0'} 0.5in">${esc(q(p.text))}</p>`;
      return top ? `<p style="margin:0 0.5in 2pt 0.5in">${keep(esc(p.ref))}</p>` + Q : Q + `<p style="margin:0 0.5in 12pt 0.5in;text-align:right">${keep('- ' + esc(p.ref))}</p>`;
    }).join('')};
    case 'web': return {plain, code: true, html: ps.map(p => top
      ? `<blockquote><p><cite>${esc(p.ref)}</cite></p><p>${esc(q(p.text))}</p></blockquote>`
      : `<blockquote><p>${esc(q(p.text))}</p><p><cite>- ${esc(p.ref)}</cite></p></blockquote>`).join('\n')};
    case 'email': return {plain, html: ps.map(p => {
      const R = `<p style="margin:${top ? '0 0 6px 0' : '0'};color:#5f5a52">${keep((top ? '' : '- ') + esc(p.ref))}</p>`;
      const Q = `<p style="margin:${top ? '0' : '0 0 6px 0'}">${esc(q(p.text))}</p>`;
      return `<blockquote style="margin:0 0 16px 0;padding:2px 0 2px 14px;border-left:3px solid #c9c4bb">${top ? R + Q : Q + R}</blockquote>`;
    }).join('')};
  }
  throw new Error('Unknown mode ' + mode);
}

/* ---------- PowerPoint slide splitting ----------
   Slide is 13.333 x 7.5 in (16:9). Body box 11.83 x 5.5 in; Arial; line height 1.2.
   measure(word) returns the word's width at font size 1 (same unit as points). */
export const SLIDE = {widthPt: 960, bodyW: (11.83 - 0.2) * 72 * 0.94, bodyH: 5.5 * 72 - 8, sizes: [32, 30, 28, 26, 24, 22, 20, 18]};

export function splitSlides(p, measure, {minPt = 18} = {}) {
  const T = p.toks, N = T.length, SW = measure(' '), QW = measure('“');
  const sizes = SLIDE.sizes.filter(f => f >= Math.max(18, minPt));
  T.forEach(t => t.wd = measure(t.w));
  const lines = (a, b, f, first, last) => {
    let n = 1, x = 0;
    for (let i = a; i < b; i++) {
      const w = (T[i].wd + (i === a && first ? QW : 0) + (i === b - 1 && last ? QW : 0)) * f;
      if (x === 0) x = w; else if (x + SW * f + w <= SLIDE.bodyW) x += SW * f + w; else { n++; x = w; }
    }
    return n;
  };
  const fits = (a, b, f, fi, la) => lines(a, b, f, fi, la) * f * 1.2 <= SLIDE.bodyH;
  for (const f of sizes) if (fits(0, N, f, true, true)) return {f, chunks: [[0, N]]};
  const low = sizes[sizes.length - 1];
  const est = Math.max(2, Math.ceil(lines(0, N, low, true, true) * low * 1.2 / SLIDE.bodyH));
  for (let n = est; n < est + 60; n++) for (const f of sizes) {
    const ch = []; let a = 0, ok = true;
    for (let i = 0; i < n - 1; i++) {
      const target = a + (N - a) / (n - i); let best = -1, bc = 1e9;
      for (let b = a + 1; b < N; b++) {
        if (!fits(a, b, f, i === 0, false)) break;
        const c = T[b - 1].after * 0.15 + Math.abs(b - target) / N * 3; if (c < bc) { bc = c; best = b; }
      }
      if (best < 0) { ok = false; break; }
      ch.push([a, best]); a = best;
    }
    if (ok && a < N && fits(a, N, f, n === 1, true)) { ch.push([a, N]); return {f, chunks: ch}; }
  }
  return null;
}

export function slideText(p, s, i) {
  const [a, b] = s.chunks[i];
  let t = p.toks.slice(a, b).map(x => x.w).join(' ');
  if (i === 0) t = '“' + t;
  if (i === s.chunks.length - 1) t += '”';
  return t;
}
