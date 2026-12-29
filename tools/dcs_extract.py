"""Take the Bhagavad Gītā out of the Digital Corpus of Sanskrit (only needed to refresh raw-grammar-data/dcs_gita.json).

    python tools/dcs_extract.py <folder with the corpus's 18 files "…MBh, 6, BhaGī N….conllu">

The corpus: Oliver Hellwig, The Digital Corpus of Sanskrit (DCS), 2010–2024, CC BY 4.0,
https://github.com/OliverHellwig/sanskrit (dcs/data/conllu). Every analysis in it was checked by an annotator.
Written: chapter → [[word (SLP1), lemma (SLP1), part of speech, features, compound members before the last], …], unsandhied.
"""
import json, os, re, sys, glob, unicodedata
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = {'ai': 'E', 'au': 'O', 'kh': 'K', 'gh': 'G', 'ch': 'C', 'jh': 'J', 'ṭh': 'W', 'ḍh': 'Q', 'th': 'T', 'dh': 'D', 'ph': 'P', 'bh': 'B', 'ā': 'A', 'ī': 'I', 'ū': 'U', 'ṛ': 'f',
     'ṝ': 'F', 'ḷ': 'x', 'ṅ': 'N', 'ñ': 'Y', 'ṭ': 'w', 'ḍ': 'q', 'ṇ': 'R', 'ś': 'S', 'ṣ': 'z', 'ṃ': 'M', 'ḥ': 'H'}
RX = re.compile('|'.join(sorted(T, key=len, reverse=True)))
def slp(w): return RX.sub(lambda m: T[m[0]], unicodedata.normalize('NFC', w.lower()))
KEEP = ('Case', 'Number', 'Gender', 'Mood', 'Tense', 'Person', 'VerbForm')

def main(folder):
    out = {}
    for f in glob.glob(os.path.join(folder, '*.conllu')):
        c = int(re.search(r'Gī\s?(\d+)', unicodedata.normalize('NFC', f)).group(1)); rows, pre = [], []
        for line in open(f, encoding='utf-8'):
            if not re.match(r'\d+\t', line): continue
            t = line.rstrip('\n').split('\t')
            F = dict(x.split('=', 1) for x in t[5].split('|') if '=' in x); M = dict(x.split('=', 1) for x in t[9].split('|') if '=' in x)
            u = M.get('Unsandhied', '_'); u = slp(t[1] if u == '_' else u)
            if F.get('Case') == 'Cpd' or (t[3] == 'PART' and t[2] in ('a', 'an', 'su', 'dus')): pre.append([u, slp(t[2])]); continue
            rows.append([u, slp(t[2]), t[3], {k: F[k] for k in KEEP if k in F}, pre]); pre = []
        out[c] = rows
    res = {'source': 'Digital Corpus of Sanskrit (DCS), Oliver Hellwig, 2010-2024, CC BY 4.0, https://github.com/OliverHellwig/sanskrit ; Mahabharata 6, BhaGi 1-18, reduced to form, lemma and grammar',
           'chapters': {str(c): out[c] for c in sorted(out)}}
    p = os.path.join(ROOT, 'raw-grammar-data/dcs_gita.json')
    json.dump(res, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print(sum(map(len, out.values())), 'words →', p)

if __name__ == '__main__': main(sys.argv[1])
