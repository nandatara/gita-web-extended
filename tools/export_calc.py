"""Export the Gita's text and word analysis for Calculator+'s गीता tab (no translations or commentaries).

    python tools/export_calc.py ../mp15/data/gita

writes  index.json         chapters: number, names, number of verses
        chapter-N.json     verses: key, Devanagari lines, IAST, word-by-word, padaccheda and anvaya (IAST and
                           Devanagari), and each word's analysis (readings without the derivation steps, which
                           Calculator+ makes itself)
"""
import json, os, re, sys, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'mp15', 'data', 'gita')
os.makedirs(out, exist_ok=True)
g = open(os.path.join(ROOT, 'data/grammar-db.js'), encoding='utf-8').read()
G = json.loads(g[g.index('{'):g.rindex('}') + 1])
ci = open(os.path.join(ROOT, 'data/chapter-info.js'), encoding='utf-8').read()
CI = json.loads(re.sub(r',\s*([}\]])', r'\1', ci[ci.index('{'):ci.rindex('}') + 1]))
KEEP = ('k', 'stem', 'deva', 'labels', 'text', 'gloss', 'dicts', 'members', 'ref', 'lak', 'pada', 'cell', 'pre', 'kind', 'ok', 'G', 'ncell', 'src')
index, total = [], 0
for f in sorted((x for x in glob.glob(os.path.join(ROOT, 'data/chapter-*.js')) if re.search(r'chapter-\d+\.js$', x)), key=lambda x: int(re.search(r'chapter-(\d+)', x).group(1))):
    if not re.search(r'chapter-\d+\.js$', f): continue
    s = open(f, encoding='utf-8').read()
    verses = json.loads(s[s.index('= [') + 2:s.rindex(']') + 1])
    c = int(re.search(r'chapter-(\d+)', f).group(1))
    rows = []
    for v in verses:
        key = v['verse_num']; d = G.get(key, {})
        lines = [re.sub(r'[॥।]*\s*\d+\.\d+\s*[॥।]*', '', l).strip() for l in re.split(r'(?:<br>\s*)+', v.get('sanskrit', '')) if l.strip()]
        an = {}
        for w, a in (d.get('analysis') or {}).items():
            an[w] = {'slp': a.get('slp', ''), 'm': a.get('meaning', ''), 'p': [{k: p[k] for k in KEEP if k in p} for p in a.get('parses', [])]}
        rows.append({'v': key, 'sa': [l for l in lines if l], 'iast': v.get('iast', ''), 'wm': v.get('word_meanings', ''),
                     'pc': d.get('padaccheda', []), 'pcs': d.get('padaccheda_sa', []), 'an': d.get('anvaya', []), 'ans': d.get('anvaya_sa', []),
                     'av': d.get('anvaya_verses', ''), 'w': an})
    with open(os.path.join(out, f'chapter-{c}.json'), 'w', encoding='utf-8') as fo: json.dump(rows, fo, ensure_ascii=False, separators=(',', ':'))
    info = CI.get(str(c), {})
    index.append({'c': c, 'n': len(rows), 'hi': info.get('name_hindi', ''), 'tr': info.get('name_transliterated', ''), 'en': info.get('name_meaning', '')})
    total += len(rows)
with open(os.path.join(out, 'index.json'), 'w', encoding='utf-8') as fo: json.dump(index, fo, ensure_ascii=False, separators=(',', ':'))
print(f'{len(index)} chapters, {total} verses → {out}')
