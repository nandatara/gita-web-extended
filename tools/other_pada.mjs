// The Gītā uses some roots in the pada the Dhātupāṭha does not list: by rule (uparamet 1.3.85) or as an
// ārṣa usage (ramanti, labhet). Calculator+'s engine makes those tables for build_grammar.py.
//   node tools/other_pada.mjs <path to Calculator+>      → raw-grammar-data/other_pada.json
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const CALC = (process.argv[2] || '../mp15').replace(/\\/g, '/'), HERE = path.dirname(fileURLToPath(import.meta.url));
const imp = f => import(pathToFileURL(`${CALC}/js/apl/${f}`).href);
const { Interp } = await imp('interp.js'), { loadScript } = await imp('workspace.js'), { sys } = await imp('fn.js'), { asArr, toStr } = await imp('array.js');
const I = new Interp(); sys.IO = 0;
for (const f of ['Varna', 'Rules', 'Sandhi', 'Hal', 'Subanta', 'Dhatu', 'Tinanta', 'Web']) loadScript(I, '', readFileSync(`${CALC}/apl/sanskrit/${f}.apln`, 'utf8'));
const call = e => { sys.IO = 0; sys.ML = 1; return JSON.parse(toStr(asArr(I.executeText(e, { frame: null, ns: I.root }).v.v))); };
const ROOTS = JSON.parse(readFileSync(path.join(HERE, 'other_pada_roots.json'), 'utf8')), out = [];
for (const [ref, root, pada] of ROOTS) for (const lak of ['law', 'laN', 'low', 'viDiliN', 'lfw']) {
  try { const T = call(`Web.Conj '${ref}' '${lak}' '${pada}'`); out.push({ ref, root, lak, pada, cells: T[1].flat().map(c => c.map(x => x[0])) }); } catch (e) { console.log(ref, root, lak, pada, String(e.message || e).slice(0, 80)); }
}
writeFileSync(path.join(HERE, '../raw-grammar-data/other_pada.json'), '[\n' + out.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
console.log(out.length, 'tables'); for (const x of out.filter(x => x.lak === 'law')) console.log(x.root, x.pada, x.cells.map(c => c.join('/')).join(' '));
