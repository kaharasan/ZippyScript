import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createEngine, format, splitSlides, slideText} from '../src/engine.js';

const bible = JSON.parse(readFileSync(new URL('../data/kjv.json', import.meta.url)));
const E = createEngine(bible);
const one = (ref, mode = 'universal', o = {}) => format(E.parse(ref), mode, o).plain.replace(/ /g, ' ');
// Rough Arial widths (font size 1) so slide splitting can run without a browser.
const measure = s => [...s].reduce((w, c) => w + (/[il.,;:'’ ]/.test(c) ? 0.25 : /[mwMW]/.test(c) ? 0.85 : /[A-Z]/.test(c) ? 0.68 : 0.53), 0);

test('acceptance: John 3:16-18 universal', () => {
  assert.equal(one('jn 3:16-18'), '“For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life. For God sent not his Son into the world to condemn the world; but that the world through him might be saved. He that believeth on him is not condemned: but he that believeth not is condemned already, because he hath not believed in the name of the only begotten Son of God.” - John 3:16-18');
});
test('reference at top', () => assert.match(one('jn 3:16', 'universal', {refPos: 'top'}), /^John 3:16 - “For God/));
test('dash is glued to the reference', () => assert.ok(format(E.parse('jn 3:16'), 'universal').plain.endsWith('” - John 3:16')));
test('abbreviations', () => {
  for (const [i, r] of [['1co13:4-7', '1 Corinthians 13:4-7'], ['ii tim 3:16', '2 Timothy 3:16'], ['1 jn 4:8', '1 John 4:8'], ['ps 23', 'Psalm 23'], ['jude 3', 'Jude 1:3'], ['phm 4-6', 'Philemon 1:4-6'], ['Isa 9:6', 'Isaiah 9:6']])
    assert.equal(E.parse(i)[0].ref, r, i);
});
test('cross-chapter reintroduces the chapter', () => {
  const p = E.parse('John 3:36-4:2')[0];
  assert.equal(p.ref, 'John 3:36-4:2'); assert.match(p.text, / \(4:1\) When therefore/);
});
test('verse gaps and lists', () => {
  assert.match(E.parse('John 3:16, 18')[0].text, /life\. … He that/);
  assert.equal(E.parse('John 3:16; 4:2')[0].ref, 'John 3:16; 4:2');
  assert.equal(E.parse('John 3:16; Rom 5:8').length, 2);
});
test('LORD capitals and no Psalm superscription', () => assert.equal(E.parse('Ps 23:1')[0].text, 'The LORD is my shepherd; I shall not want.'));
test('errors', () => { assert.throws(() => E.parse('gen 99'), /50 chapters/); assert.throws(() => E.parse('xyz 1:1'), /Unknown book/); });
test('no hidden unicode in any output', () => {
  for (const m of ['universal', 'inline', 'block', 'web', 'email']) {
    const o = format(E.parse('jn 3:16-18; ps 23'), m, {});
    assert.ok(!/[​-‏‪-‮⁦-⁩]/.test(o.plain + (o.html || '')), m);
  }
});
test('slides: never under 18pt, split keeps every word', () => {
  for (const r of ['Ps 119:1-24', 'Isa 53', '1 cor 13', 'jn 3:16']) {
    const p = E.parse(r)[0], s = splitSlides(p, measure);
    assert.ok(s && s.f >= 18, r);
    const joined = s.chunks.map((_, i) => slideText(p, s, i)).join(' ');
    assert.equal(joined, '“' + p.text + '”', r);
  }
});
test('slides: preferred floor forces more slides', () => {
  const p = E.parse('1 cor 13')[0];
  const a = splitSlides(p, measure), b = splitSlides(p, measure, {minPt: 24});
  assert.ok(b.f >= 24 && b.chunks.length >= a.chunks.length);
});
