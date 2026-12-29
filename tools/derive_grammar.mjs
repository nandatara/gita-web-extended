// Add Calculator+'s derivations to the Grammar Lab data: for every reading of every word in data/grammar-db.js,
// the Sanskrit engine of Calculator+ makes the declension or conjugation table, checks that the word is in it,
// and keeps the word's derivation, sūtra by sūtra.
//
//   node tools/derive_grammar.mjs <path to the Calculator+ repository>
//
// A reading the engine confirms gets  ok: true, G (gender of the table), cell, steps: [[sūtra, form], …].
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const CALC = (process.argv[2] || '../mp15').replace(/\\/g, '/');
const HERE = path.dirname(fileURLToPath(import.meta.url)), DB = path.join(HERE, '..', 'data', 'grammar-db.js');
const imp = f => import(pathToFileURL(`${CALC}/js/apl/${f}`).href);
const { Interp } = await imp('interp.js'), { loadScript } = await imp('workspace.js'), { sys } = await imp('fn.js'), { asArr, toStr } = await imp('array.js');
const I = new Interp(); sys.IO = 0;
for (const f of ['Varna', 'Rules', 'Sandhi', 'Hal', 'Subanta', 'Dhatu', 'Tinanta', 'Web']) loadScript(I, '', readFileSync(`${CALC}/apl/sanskrit/${f}.apln`, 'utf8'));
const call = e => { sys.IO = 0; sys.ML = 1; return JSON.parse(toStr(asArr(I.executeText(e, { frame: null, ns: I.root }).v.v))); };
const q = s => `'${String(s).replace(/'/g, "''")}'`;

const src = readFileSync(DB, 'utf8');
const head = src.slice(0, src.indexOf('{')), db = JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1));
const norm = s => s.replace(/M$/, 'm');
const GEN = { m: 'PUMS', f: 'STRI', n: 'NAPUMSAKA' };
const CACHE = path.join(HERE, 'derive-cache.json');
const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
let made = 0, ok = 0, tried = 0, failed = 0;
const t0 = Date.now();
function table(key, expr) {
  if (!(key in cache)) {
    try { cache[key] = call(expr); } catch (e) { cache[key] = null; failed++; }
    made++;
    if (made % 200 === 0) { writeFileSync(CACHE, JSON.stringify(cache)); console.log(`  ${made} tables, ${((Date.now() - t0) / 1000).toFixed(0)} s`); }
  }
  return cache[key];
}
for (const [vk, d] of Object.entries(db)) {
  for (const a of Object.values(d.analysis || {})) {
    const w = norm(a.slp || '');
    for (const p of a.parses || []) {
      delete p.ok; delete p.steps; delete p.G; delete p.ncell;
      if (['noun', 'pronoun', 'compound'].includes(p.k)) {
        tried++;
        // genders and cells to try, in the order of the labels
        for (const lab of p.labels) {
          const [c, n, g] = lab.split('.').map((x, i) => (i < 2 ? +x : x));
          const T = table(`d|${p.stem}|${g}`, `Web.Decl ${q(p.stem)} ${q(GEN[g])}`);
          const cell = T && T[1][c] && T[1][c][n];
          const f = cell && cell.find(x => norm(x[0]) === w);
          if (f) { Object.assign(p, { ok: true, G: GEN[g], ncell: c * 3 + n, steps: f[2] }); ok++; break; }
        }
      } else if (p.k === 'verb') {
        tried++;
        const T = table(`c|${p.ref}|${p.lak}|${p.pada}`, `Web.Conj ${q(p.ref)} ${q(p.lak)} ${q(p.pada)}`);
        const cell = T && T[1][Math.floor(p.cell / 3)][p.cell % 3];
        const rest = norm(p.rest || w);
        const f = cell && (cell.find(x => norm(x[0]) === rest) || (p.pre && !p.rest && cell[0]));
        if (f) { Object.assign(p, { ok: true, steps: f[2] }); ok++; }
      }
    }
  }
}
writeFileSync(CACHE, JSON.stringify(cache));
writeFileSync(DB, head + JSON.stringify(db) + ';\n');
console.log(`Derivations: ${ok} of ${tried} readings confirmed by the engine; ${made} tables made (${failed} failed) in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
