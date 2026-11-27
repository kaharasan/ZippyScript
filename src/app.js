import {createEngine, format, splitSlides, slideText, MODES, SLIDE, esc, FormatError} from './engine.js';

const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('sf:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('sf:' + k, JSON.stringify(v)); } catch {} },
};

let engine = null, current = null;
let mode = store.get('mode', 'universal'), refPos = store.get('refpos', 'end');

// Word widths at font size 1, measured in Arial (the slide font).
const cx = document.createElement('canvas').getContext('2d'); cx.font = '100px Arial';
const measure = s => cx.measureText(s).width / 100;

function render() {
  const v = $('ref').value.trim();
  $('err').style.display = 'none'; $('alt').hidden = true; $('status').textContent = '';
  if (!v || !engine) { current = null; $('out').innerHTML = '<div class="proof"><span class="empty">Your formatted passage appears here.</span></div>'; $('go').disabled = true; return; }
  let ps;
  try { ps = engine.parse(v, {tag: $('tag').checked}); }
  catch (e) { current = null; $('err').textContent = e instanceof FormatError ? e.message : 'Something went wrong reading that reference.'; $('err').style.display = 'block'; $('go').disabled = true; return; }
  current = ps; $('go').disabled = false;

  if (mode === 'pptx') {
    let html = '', total = 0;
    for (const p of ps) {
      const s = p.split = splitSlides(p, measure); if (!s) continue;
      s.chunks.forEach((_, i) => { total++;
        html += `<div class="slide${refPos === 'top' ? ' top' : ''}"><span class="n">${total}</span><div class="body" style="font-size:calc(${s.f} * 100cqw / ${SLIDE.widthPt})">${esc(slideText(p, s, i))}</div><div class="rf" style="font-size:calc(20 * 100cqw / ${SLIDE.widthPt})">${esc(p.ref)}</div></div>`; });
    }
    const f = ps.map(p => p.split && p.split.f + 'pt').join(', ');
    $('out').innerHTML = `<p class="meta">${total} slide${total > 1 ? 's' : ''} · text at ${esc(f)} · 16:9</p><div class="slides">${html}</div>`;
    $('go').textContent = 'Download .pptx'; $('alt').hidden = false; $('alt').textContent = 'Copy slide text';
    return;
  }
  const o = format(ps, mode, {refPos}); $('go').textContent = 'Copy';
  if (o.html) $('out').innerHTML = `<div class="proof">${o.html}</div>`;
  else { const d = document.createElement('div'); d.className = 'proof plain'; d.textContent = o.plain; $('out').replaceChildren(d); }
  if (o.code) { $('alt').hidden = false; $('alt').textContent = 'Copy HTML code'; }
}

function legacyCopy(html, plain) {
  const h = e => { if (html) e.clipboardData.setData('text/html', html); e.clipboardData.setData('text/plain', plain); e.preventDefault(); };
  document.addEventListener('copy', h); let ok = false;
  try { ok = document.execCommand('copy'); } catch {}
  document.removeEventListener('copy', h); return ok;
}
async function copyPlain(t) { try { await navigator.clipboard.writeText(t); return true; } catch { return legacyCopy(null, t); } }
async function copyRich(html, plain) {
  try {
    if (window.ClipboardItem) {
      await navigator.clipboard.write([new ClipboardItem({'text/html': new Blob([html], {type: 'text/html'}), 'text/plain': new Blob([plain], {type: 'text/plain'})})]);
      return 'rich';
    }
  } catch {}
  if (legacyCopy(html, plain)) return 'rich';
  return (await copyPlain(plain)) ? 'plain' : null;
}

function remember() {
  const v = $('ref').value.trim(); if (!v || !current) return;
  let h = store.get('hist', []).filter(x => x.toLowerCase() !== v.toLowerCase());
  h.unshift(v); store.set('hist', h.slice(0, 10)); drawHist();
}

async function downloadPptx() {
  if (!window.PptxGenJS) { $('status').textContent = 'The PowerPoint builder didn’t load. Reload and try again.'; return; }
  $('status').textContent = 'Building…';
  const x = new PptxGenJS(); x.layout = 'LAYOUT_WIDE';
  const T = refPos === 'top';
  for (const p of current) {
    const s = p.split; if (!s) continue;
    s.chunks.forEach((_, i) => {
      const sl = x.addSlide(); sl.background = {color: 'FFFFFF'};
      sl.addText(slideText(p, s, i), {x: 0.75, y: T ? 1.2 : 0.55, w: 11.83, h: 5.5, fontFace: 'Arial', fontSize: s.f, color: '111111', valign: 'middle', align: 'left', margin: 7.2});
      sl.addText(p.ref, {x: 0.75, y: T ? 0.45 : 6.35, w: 11.83, h: 0.6, fontFace: 'Arial', fontSize: 20, color: '555555', align: T ? 'left' : 'right', valign: 'middle'});
    });
  }
  const blob = await x.write({outputType: 'blob'});
  const name = current.map(p => p.ref).join(' + ').replace(/:/g, '.').replace(/[^\w .+-]/g, '').slice(0, 90) + '.pptx';
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  $('status').textContent = 'Downloaded ' + name;
}

async function primary() {
  if (!current) return; remember();
  if (mode === 'pptx') { try { await downloadPptx(); } catch { $('status').textContent = 'Couldn’t build the file.'; } return; }
  const o = format(current, mode, {refPos});
  const r = o.html ? await copyRich(o.html, o.plain) : ((await copyPlain(o.plain)) ? 'plain' : null);
  $('status').textContent = r === 'rich' ? 'Copied with formatting.' : r === 'plain' ? (o.html ? 'Copied as plain text only.' : 'Copied.') : 'Copy was blocked. Select the text above and copy it by hand.';
}
async function secondary() {
  if (!current) return; remember();
  if (mode === 'pptx') {
    const t = current.map(p => p.split ? p.split.chunks.map((_, i) => slideText(p, p.split, i) + '\n' + p.ref).join('\n\n') : '').join('\n\n');
    $('status').textContent = (await copyPlain(t)) ? 'Slide text copied, one block per slide.' : 'Copy was blocked.'; return;
  }
  $('status').textContent = (await copyPlain(format(current, mode, {refPos}).html)) ? 'HTML code copied.' : 'Copy was blocked.';
}

function drawHist() {
  const h = store.get('hist', []);
  $('hist').innerHTML = h.length ? h.map(x => `<button type="button">${esc(x)}</button>`).join('') : '<span class="status">Nothing yet.</span>';
  [...$('hist').querySelectorAll('button')].forEach((b, i) => b.onclick = () => { $('ref').value = h[i]; render(); $('ref').focus(); });
}
function drawModes() {
  $('modes').innerHTML = MODES.map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === mode}">${l}</button>`).join('');
  [...$('modes').children].forEach(b => b.onclick = () => { mode = b.dataset.k; store.set('mode', mode); drawModes(); render(); });
}
function drawPos() {
  [...$('pos').children].forEach(b => { b.setAttribute('aria-pressed', b.dataset.p === refPos); b.onclick = () => { refPos = b.dataset.p; store.set('refpos', refPos); drawPos(); render(); }; });
}

let tmr;
$('ref').addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(render, 180); });
$('f').addEventListener('submit', e => { e.preventDefault(); clearTimeout(tmr); render(); primary(); });
$('go').onclick = primary; $('alt').onclick = secondary;
$('tag').checked = store.get('tag', false); $('tag').onchange = () => { store.set('tag', $('tag').checked); render(); };
drawModes(); drawPos(); drawHist();

fetch('data/kjv.json').then(r => { if (!r.ok) throw 0; return r.json(); })
  .then(d => { engine = createEngine(d); $('ref').disabled = false; $('ref').focus(); render(); })
  .catch(() => { $('loading').textContent = 'Couldn’t load the KJV text. Reload to try again.'; });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
