"""Rebuild the Grammar Lab data of the Interactive Bhagavad Gita.

    python tools/build_grammar.py --skd ../skd-data

Reads raw-grammar-data/ (padaccheda and anvaya, IAST and Devanagari), the chapters' word-by-word meanings
(data/chapter-N.js) and the Sanskrit Dictionary's data (skd-data: v2/index, v2/text, v2/forms and
tools/verb_forms.jsonl, the forms made by Calculator+'s Sanskrit engine), and writes

  data/grammar-db.js      GRAMMAR_DB["2:47"] = { padaccheda, padaccheda_sa, anvaya, anvaya_sa, anvaya_verses, analysis }
                          with the verse numbers taken out of the words, the anvaya of grouped verses (1.20-22 …) given
                          to each verse of the group, chapter 13 numbered as in the app (13.1 = Arjuna's question), and
                          an analysis of every word:
                            analysis[iast] = { sanskrit, slp, meaning (this verse's word-by-word), parses: [...] }
                          a parse is one reading: { k: noun|verb|avyaya|compound, stem, deva, labels, gloss, dicts,
                          members (compounds), ref/lak/pada/cell (verbs) }

tools/derive_grammar.mjs then adds each parse's derivation from Calculator+'s engine (sūtra by sūtra).
"""
import json, os, re, sys, unicodedata, glob, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'raw-grammar-data')

# ------------------------------------------------------------------ transliteration
V = {'अ': 'a', 'आ': 'A', 'इ': 'i', 'ई': 'I', 'उ': 'u', 'ऊ': 'U', 'ऋ': 'f', 'ॠ': 'F', 'ऌ': 'x', 'ॡ': 'X', 'ए': 'e', 'ऐ': 'E', 'ओ': 'o', 'औ': 'O'}
M = {'ा': 'A', 'ि': 'i', 'ी': 'I', 'ु': 'u', 'ू': 'U', 'ृ': 'f', 'ॄ': 'F', 'ॢ': 'x', 'ॣ': 'X', 'े': 'e', 'ै': 'E', 'ो': 'o', 'ौ': 'O'}
C = {'क': 'k', 'ख': 'K', 'ग': 'g', 'घ': 'G', 'ङ': 'N', 'च': 'c', 'छ': 'C', 'ज': 'j', 'झ': 'J', 'ञ': 'Y', 'ट': 'w', 'ठ': 'W', 'ड': 'q', 'ढ': 'Q', 'ण': 'R',
     'त': 't', 'थ': 'T', 'द': 'd', 'ध': 'D', 'न': 'n', 'प': 'p', 'फ': 'P', 'ब': 'b', 'भ': 'B', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v',
     'श': 'S', 'ष': 'z', 'स': 's', 'ह': 'h', 'ळ': 'L'}
O = {'ं': 'M', 'ः': 'H', 'ँ': '~', 'ऽ': "'"}
def dev2slp(w):
    o, i = '', 0
    while i < len(w):
        ch = w[i]
        if ch in V: o += V[ch]
        elif ch in C:
            o += C[ch]
            j = i + 1
            while j < len(w) and w[j] in '़॒॑': j += 1
            nx = w[j] if j < len(w) else ''
            if nx == '्': i = j
            elif nx in M: o += M[nx]; i = j
            else: o += 'a'
        elif ch in M: o += M[ch]
        elif ch in O: o += O[ch]
        i += 1
    return o
NASAL = {**dict.fromkeys('kKgG', 'N'), **dict.fromkeys('cCjJ', 'Y'), **dict.fromkeys('wWqQ', 'R'), **dict.fromkeys('tTdD', 'n'), **dict.fromkeys('pPbB', 'm')}
def norm(s):
    """anusvāra as the class nasal inside the word, as m at its end; avagraha restored as a"""
    s = s.replace("'", 'a').replace('~', '')
    s = re.sub(r'M(?=[kKgGcCjJwWqQtTdDpPbB])', lambda m: NASAL[s[m.end()]], s)
    return re.sub(r'M$', 'm', s)
IAST = {'A': 'ā', 'I': 'ī', 'U': 'ū', 'f': 'ṛ', 'F': 'ṝ', 'x': 'ḷ', 'X': 'ḹ', 'E': 'ai', 'O': 'au', 'K': 'kh', 'G': 'gh', 'N': 'ṅ', 'C': 'ch', 'J': 'jh', 'Y': 'ñ',
        'w': 'ṭ', 'W': 'ṭh', 'q': 'ḍ', 'Q': 'ḍh', 'R': 'ṇ', 'T': 'th', 'D': 'dh', 'P': 'ph', 'B': 'bh', 'S': 'ś', 'z': 'ṣ', 'M': 'ṃ', 'H': 'ḥ'}
def slp2iast(s): return ''.join(IAST.get(c, c) for c in s)
SV = {v: k for k, v in V.items()}; SM = {v: k for k, v in M.items()}; SC = {v: k for k, v in C.items()}; SO = {v: k for k, v in O.items()}
def slp2dev(s):
    out = ''
    for i, ch in enumerate(s):
        if ch in SC:
            out += SC[ch]
            nx = s[i + 1] if i + 1 < len(s) else ''
            if nx not in SM and nx != 'a': out += '्'
        elif ch == 'a':
            if not (i and s[i - 1] in SC): out += 'अ'
        elif ch in SM and i and s[i - 1] in SC: out += SM[ch]
        elif ch in SV: out += SV[ch]
        elif ch in SO: out += SO[ch]
        else: out += ch
    return out
LOOSE = {'A': 'a', 'I': 'i', 'U': 'u', 'F': 'f', 'X': 'x', 'w': 't', 'W': 'T', 'q': 'd', 'Q': 'D', 'R': 'n', 'N': 'n', 'Y': 'n', 'M': 'm', 'S': 's', 'z': 's', 'H': 'h', 'L': 'l'}
def loose(s): return ''.join(LOOSE.get(c, c) for c in s).replace('f', 'ri').replace('x', 'lri')
def latin_key(w):
    """a loose key for matching the word-by-word meanings (kṛipayā, āviṣhṭam) to the padaccheda (kṛpayā, āviṣṭam)"""
    w = unicodedata.normalize('NFD', w.lower())
    w = ''.join(c for c in w if unicodedata.category(c) != 'Mn')
    w = w.replace('ri', 'r').replace('h', '').replace('-', '').replace('’', '').replace("'", '')
    return re.sub(r'[mn](?=[^aeiou]|$)', 'm', re.sub(r'[^a-z]', '', w))

# ------------------------------------------------------------------ the raw padaccheda / anvaya files
DIG = str.maketrans('०१२३४५६७८९', '0123456789')
def parse_lines(fname):
    """chapters → {verse: (words, first, last)}; unnumbered lines join the next numbered one (grouped verses)"""
    chapters, cur, prev, pend = [], None, 0, []
    for line in open(os.path.join(RAW, fname), encoding='utf-8'):
        t = re.sub(r'<[^>]+>', '', line).translate(DIG).replace('॥', '||').strip()
        if not t or 'Data not available' in t: continue
        m = re.search(r'\|\|\s*(\d+)\s*\|\|\s*$', t)
        if not m: pend.append(t); continue
        n = int(m.group(1)); body = t[:m.start()].strip()
        if cur is None or (n == 1 and prev > 1):
            cur = {}; chapters.append(cur); prev = 0
        if n <= prev: n = prev + 1                       # a repeated number in the source (1.75, 18.39)
        text = ' '.join(pend + [body]); pend = []
        words = [w.strip() for w in re.split(r'[,|\s]+', text) if w.strip()]
        for v in range(prev + 1, n + 1): cur[v] = (words, prev + 1, n)
        prev = n
    return chapters


# ------------------------------------------------------------------ the dictionary data
class Skd:
    def __init__(self, path):
        v2 = os.path.join(path, 'v2')
        self.v2 = v2
        self.cat = json.load(open(f'{v2}/catalog.json', encoding='utf-8'))
        self.dicts = {d['code']: d for d in self.cat['dicts']}
        I = json.load(open(f'{v2}/index/sa.json', encoding='utf-8'))
        self.heads = {}                                  # slp → refs (code → ids)
        self.byloose = {}
        for k in range(I['shards']):
            for s, d, refs in json.load(open(f'{v2}/index/sa-{k}.json', encoding='utf-8')):
                self.heads[s] = refs
                self.byloose.setdefault(loose(s), []).append(s)
        self.rules = json.load(open(f'{v2}/forms/nouns.json', encoding='utf-8'))
        self.verbs = {}                                  # form → [(ref, root, lak, pada, cell)]
        self.present = {}                                # Dhātupāṭha reference → 3rd sg. present (to pick the right homonym)
        for line in open(os.path.join(path, 'tools/verb_forms.jsonl'), encoding='utf-8'):
            p = json.loads(line)
            if p['lak'] == 'law' and p['cells'] and p['cells'][0]: self.present.setdefault(p['ref'], p['cells'][0][0])
            for ci, forms in enumerate(p['cells'] or []):
                for f in forms: self.verbs.setdefault(norm(f), []).append((p['ref'], p['root'], p['lak'], p['pada'], ci))
        Iv = json.load(open(f'{v2}/forms/v.json', encoding='utf-8'))
        self.vparts = {}                                 # Apte's principal parts: form → [(root, kind)]
        for k in range(Iv['shards']):
            for form, root, labels in json.load(open(f'{v2}/forms/v-{k}.json', encoding='utf-8')):
                for lab in labels:
                    if '.' not in lab: self.vparts.setdefault(norm(form), []).append((root, lab))
        self.chunks = {}

    def ndicts(self, s): return len(self.heads[s].split('|')) if s in self.heads else 0

    def entry(self, code, eid):
        d = self.dicts[code]; n = int(eid); k = 0
        for i, st in enumerate(d['starts']):
            if st <= n: k = i
        key = (code, k)
        if key not in self.chunks: self.chunks[key] = json.load(open(f'{self.v2}/text/{code}/{k}.json', encoding='utf-8'))
        return self.chunks[key].get(eid)

    def text(self, s, code, prefer=None):
        refs = dict(p.split(':') for p in self.heads.get(s, '').split('|') if ':' in p)
        if code not in refs: return None
        ids = refs[code].split(',')
        eid = ids[0]
        if prefer:                                       # the homonym whose entry shows this form (करोति for √kṛ 8)
            for i in ids:
                e = self.entry(code, i); t = e[0] if isinstance(e, list) else (e if isinstance(e, str) else '')
                if prefer in t: eid = i; break
        e = self.entry(code, eid)
        t = e[0] if isinstance(e, list) else (e if isinstance(e, str) else '')
        if prefer and prefer in t:                       # Apte puts homonyms in one entry: {vI.v} … {vII.v} …
            i = t.rfind('{v', 0, t.find(prefer))
            if i > 0: t = t[i:]
        return re.sub(r'<[^>]+>', ' ', t)

    def gloss(self, s, prefer=None):
        """a short English gloss: Apte's first sense, else Macdonell's, else Monier-Williams'"""
        for code in ('ap90', 'md', 'mw', 'cae'):
            t = self.text(s, code, prefer if code == 'ap90' else None)
            if not t: continue
            t = re.sub(r'\{[^}]*\}', ' ', t)
            t = re.sub(r'\[[^\]]*\]', ' ', t)
            t = re.sub(r'^[^A-Za-zāīūṛṝḷṅñṭḍṇśṣṃḥĀĪŪṚŚṢ(‘]*', '', t)                    # the headword and its marks
            t = re.sub(r'^\s*(\d+\.\s*)?((a|m|f|n|ind|mfn|adj|pron|num|P|A|U|Ā|cl\. \d+)\.\s*)+', '', t.strip())
            t = re.sub(r'^\([^)]*\)\s*', '', t)                                           # the principal parts
            t = re.sub(r'--\d+|\s--\S*|^\d+\s', ' ', t)
            t = re.sub(r'\s+', ' ', t).strip(' ,;.-—')
            t = re.split(r'(?<=[a-z\)]);\s|\s—\s|\s\d\s', t)[0]
            if re.search(r'[A-Za-z]{3}', t):
                return t[:110].rsplit(' ', 1)[0] + ' …' if len(t) > 110 else t
        return ''

    def indeclinable(self, s):
        for code in ('mw', 'ap90', 'md'):
            t = self.text(s, code)
            if t and re.search(r'^\D{0,40}\bind\.', t.strip()): return True
        return False


UPASARGA = ['pra', 'parA', 'apa', 'sam', 'anu', 'ava', 'nis', 'nir', 'dus', 'dur', 'vi', 'A', 'ni', 'aDi', 'api', 'ati', 'su', 'ut', 'ud',
            'aBi', 'prati', 'pari', 'upa', 'saM', 'pratyA', 'samA', 'upA']
AVYAYA = set('ca eva hi na tu api iti mA tadA yadA kadA yatra tatra atra kva katham tathA yaTA iva vA ca kim nu khalu punaH punar atha '
             'ataH tatas yatas sadA sarvadA kadAcana kadAcit kvacit kvacana ozam alam saha vinA prati anu adhas upari antar bahiH '
             'idAnIm adya Svas hyas purA nUnam svayam sahasA eva cEva naiva tasmAt yasmAt yataH tataH sarvaTA'.split())

CASE = ['nominative', 'accusative', 'instrumental', 'dative', 'ablative', 'genitive', 'locative', 'vocative']
CASE_SA = ['प्रथमा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पञ्चमी', 'षष्ठी', 'सप्तमी', 'सम्बोधनम्']
NUM = ['singular', 'dual', 'plural']; NUM_SA = ['एकवचनम्', 'द्विवचनम्', 'बहुवचनम्']
SANDHI_BACK = [('', ''), ('A', 'a|a'), ('A', 'a|A'), ('A', 'A|a'), ('A', 'A|A'), ('e', 'a|i'), ('e', 'a|I'), ('o', 'a|u'), ('o', 'a|U'),
               ('E', 'a|e'), ('O', 'a|o'), ('I', 'i|i'), ('U', 'u|u'), ('ar', 'a|f')]


CLOSED = {'sarva', 'sarvA', 'anya', 'pUrva', 'viSva', 'tad', 'yad', 'etad', 'idam', 'kim', 'adas', 'asmad', 'yuzmad', 'eka', 'dvi', 'tri',
          'catur', 'paYcan', 'azwan', 'zaz', 'Bavat'}
SHOWN = {'sarvA': 'sarva'}
G1 = {'P': 'm', 'S': 'f', 'N': 'n'}
TWO = ('an', 'in', 'at', 'as', 'is', 'us', 'tf', 'vas')


def noun_models(path):
    """from Calculator+'s paradigms (tools/noun_paradigms.json): exact forms of the pronouns and numerals, and ending rules
    (form ending f ↔ stem ending s, with the model it came from) for every other kind of stem"""
    P = json.load(open(os.path.join(path, 'tools/noun_paradigms.json'), encoding='utf-8'))
    closed, rules = {}, {}
    for p in P:
        S, g = p['s'], G1[p['g'][0]]
        for ci, forms in enumerate(p['cells']):
            lab = f'{ci // 3}.{ci % 3}.{g}'
            for F in forms:
                F = norm(F)
                if S in CLOSED:
                    closed.setdefault(F, set()).add((SHOWN.get(S, S), lab)); continue
                L = 0
                while L < min(len(S), len(F)) and S[L] == F[L]: L += 1
                cls = next((e for e in TWO if S.endswith(e)), S[-1])
                L = min(L, len(S) - len(cls))                  # the rule changes at most the stem's own ending
                f, s = F[L:], S[L:]
                rules.setdefault((f, s, cls), set()).add(lab)
    # the enclitic pronouns (not in the paradigms)
    for F, stem, labs in (('mA', 'asmad', ['1.0.m']), ('me', 'asmad', ['3.0.m', '5.0.m']), ('nO', 'asmad', ['1.1.m', '3.1.m', '5.1.m']),
                          ('naH', 'asmad', ['1.2.m', '3.2.m', '5.2.m']), ('tvA', 'yuzmad', ['1.0.m']), ('te', 'yuzmad', ['3.0.m', '5.0.m']),
                          ('vAm', 'yuzmad', ['1.1.m', '3.1.m', '5.1.m']), ('vaH', 'yuzmad', ['1.2.m', '3.2.m', '5.2.m'])):
        for l in labs: closed.setdefault(F, set()).add((stem, l))
    return closed, [(f, s, cls, labs) for (f, s, cls), labs in rules.items()]


def genders_of(skd, s):
    """the genders the dictionaries give a stem (Apte's or MW's head: m., f., n., a., mfn.; else Apte's nominative
    headword: शरणं → n., रथः → m.); empty = any"""
    t = skd.text(s, 'ap90')
    if t:
        head = re.sub(r'[\u0900-\u097F]+', ' ', t)[:40]
        if re.search(r'\b(a|adj)\.', head): return set()
        g = {x for x, pat in (('m', r'\bm\.'), ('f', r'\bf\.'), ('n', r'\bn\.')) if re.search(pat, head)}
        if g: return g
        m = re.match(r'\s*([\u0900-\u097F]+)', t)
        if m:
            w = m.group(1)
            if w.endswith('ं') or w.endswith('म्'): return {'n'}
            if w.endswith('ः') and s[-1] == 'a': return {'m'}
    for code in ('mw', 'md'):
        t = skd.text(s, code)
        if not t: continue
        head = re.sub(r'[\u0900-\u097F]+', ' ', t)[:60]
        if re.search(r'\b(a|mfn|mf|adj)\.', head): return set()
        g = {x for x, pat in (('m', r'\bm\.'), ('f', r'\bf\.'), ('n', r'\bn\.')) if re.search(pat, head)}
        if g: return g
    return set()


class Analyzer:
    def __init__(self, skd, path):
        self.k = skd
        self.memo = {}
        self.closed, self.nrules = noun_models(path)

    def stem_ok(self, s): return s in self.k.heads and len(s) > 1

    def compound(self, s, depth=0):
        """split a stem into dictionary words (karmaPalahetu → karma+Pala+hetu), undoing the common vowel sandhis"""
        if s in self.memo: return self.memo[s]
        best = None
        if self.stem_ok(s) and depth and len(s) >= 3: best = [s]
        if depth < 5:
            for i in range(len(s) - 2, 1, -1):
                for joined, split in SANDHI_BACK:
                    if joined and not s[i:].startswith(joined): continue
                    a, b = split.split('|') if split else ('', '')
                    left = s[:i] + a; right = b + s[i + len(joined):]
                    if len(right) < 3 or len(left) < 3 or not self.stem_ok(left): continue
                    rest = [right] if self.stem_ok(right) else self.compound(right, depth + 1)
                    if rest and rest != [right] and len(rest) == 1: rest = None
                    if rest:
                        cand = [left] + rest
                        score = (len(cand), -sum(self.k.ndicts(m) for m in cand))
                        if best is None or score < (len(best), -sum(self.k.ndicts(m) for m in best)): best = cand
        self.memo[s] = best
        return best

    def nouns_of(self, s):
        out = {}
        for f, st, cls, labs in self.nrules:
            if not s.endswith(f) or len(s) <= len(f): continue
            stem = s[:len(s) - len(f)] + st
            if not stem.endswith(cls if len(cls) > 1 else stem[-1:]) or (len(cls) == 1 and stem[-1] != cls): continue
            if len(cls) == 1 and any(stem.endswith(e) for e in TWO if e[-1] == cls): continue
            out.setdefault(stem, set()).update(labs)
        return out

    def parses(self, slp):
        k, out = self.k, []
        s = norm(slp)
        if s in self.closed:                                   # pronouns and numerals: the engine's own forms
            by = {}
            for stem, lab in self.closed[s]: by.setdefault(stem, set()).add(lab)
            for stem, labs in sorted(by.items(), key=lambda x: -len(x[1])):
                out.append({'k': 'pronoun', 'stem': stem, 'labels': sorted(labs)})
        if s in AVYAYA: out.append({'k': 'avyaya', 'stem': s})
        for ref, root, lak, pada, cell in k.verbs.get(s, [])[:4]:
            out.append({'k': 'verb', 'stem': root, 'ref': ref, 'lak': lak, 'pada': pada, 'cell': cell})
        if not any(p['k'] == 'verb' for p in out):                # a verb with a prefix: prAhuH = pra + AhuH
            for u in UPASARGA:
                for pre, rest0 in ((u, None), *(((u[:-1] + 'A', 'A'), (u[:-1] + 'A', 'a')) if u.endswith('a') else ())):
                    if not pre or not s.startswith(pre) or len(s) - len(pre) < 3: continue
                    rest = (rest0 or '') + s[len(pre):]
                    for ref, root, lak, pada, cell in k.verbs.get(rest, [])[:2]:
                        out.append({'k': 'verb', 'stem': root, 'pre': u, 'rest': rest, 'ref': ref, 'lak': lak, 'pada': pada, 'cell': cell})
                if any(p['k'] == 'verb' for p in out): break
        if s not in AVYAYA and s in k.heads and k.indeclinable(s) and not any(p['k'] == 'verb' for p in out):
            out.append({'k': 'avyaya', 'stem': s})
        if out and out[0]['k'] in ('pronoun', 'avyaya'): return self.finish(out)
        nouns, comps = {}, {}
        for stem, labels in self.nouns_of(s).items():
            if self.stem_ok(stem):
                g = genders_of(k, stem)
                keep = {l for l in labels if not g or l[-1] in g}
                if keep: nouns[stem] = keep
            elif len(stem) > 6 and not re.search(r'(yat|yati|ant|us|in)$', stem) and not re.search(r'(te|ti|nti|nte|si|se|mi|mahe|uH|yate|yante|tum|tvA)$', s):
                parts = self.compound(stem)
                if parts and len(parts) >= 2 and all(len(m) >= 4 or k.ndicts(m) >= 20 for m in parts) and k.ndicts(parts[-1]) >= 8:
                    g = genders_of(k, parts[-1])
                    keep = {l for l in labels if not g or l[-1] in g} or labels
                    comps.setdefault(stem, (parts, set()))[1].update(keep)
        hasverb = any(p['k'] == 'verb' for p in out)
        ranked = sorted(((st, l) for st, l in nouns.items() if not hasverb or k.ndicts(st) >= 5), key=lambda x: -k.ndicts(x[0]))
        for stem, labels in ranked[:3]:
            if ranked and k.ndicts(stem) * 4 < k.ndicts(ranked[0][0]): continue      # a far rarer word: leave it out
            out.append({'k': 'noun', 'stem': stem, 'labels': sorted(labels)})
        if not nouns and not any(p['k'] == 'verb' for p in out):
            for stem, (parts, labels) in sorted(comps.items(), key=lambda x: len(x[1][0]))[:1]:
                out.append({'k': 'compound', 'stem': stem, 'members': parts, 'labels': sorted(labels)})
        if not out and s.endswith('ya') and self.stem_ok(s[:-2]) and len(s) > 5 and re.search(r'\bcl\.|^\D{0,30}\b[PAU]\.', (k.text(s[:-2], 'mw') or '') + ' ' + (k.text(s[:-2], 'ap90') or '')):
            out.append({'k': 'krt', 'stem': s[:-2], 'kind': 'lyap'})                  # parityajya ← pari-tyaj
        if not out:
            for root, kind in k.vparts.get(s, [])[:2]:
                if self.stem_ok(root) and len(s) > 4: out.append({'k': 'verbpart', 'stem': root, 'kind': kind})
        return self.finish(out)

    def finish(self, out):
        k = self.k
        for p in out:
            p['deva'] = slp2dev(p['stem'])
            pres = slp2dev(k.present[p['ref']]) if p['k'] == 'verb' and p.get('ref') in k.present else None
            p['gloss'] = k.gloss(p['stem'], pres) if p['stem'] in k.heads and p['k'] not in ('avyaya', 'pronoun') else ''
            p['dicts'] = k.ndicts(p['stem'])
            if p['k'] == 'compound':
                p['members'] = [{'stem': m, 'deva': slp2dev(m), 'gloss': k.gloss(m)} for m in p['members']]
        return out[:4]


def label_text(p):
    if p['k'] in ('noun', 'compound', 'pronoun'):
        by = {}
        for l in p['labels']:
            c, n, g = l.split('.')
            by.setdefault((int(c), int(n)), []).append(g)
        anyg = p['stem'] in ('asmad', 'yuzmad')
        return [f"{CASE_SA[c]} {NUM_SA[n]} · {CASE[c]} {NUM[n]}" + ('' if anyg else f" ({', '.join({'m': 'masc.', 'f': 'fem.', 'n': 'neut.'}[g] for g in sorted(set(gs), key='mfn'.index))})")
                for (c, n), gs in sorted(by.items())]
    if p['k'] == 'verb':
        L = {'law': 'लट् present', 'laN': 'लङ् imperfect', 'low': 'लोट् imperative', 'viDiliN': 'विधिलिङ् optative', 'lfw': 'लृट् future',
             'luw': 'लुट् periphrastic future', 'liw': 'लिट् perfect', 'luN': 'लुङ् aorist', 'ASIrliN': 'आशीर्लिङ् benedictive', 'lfN': 'लृङ् conditional'}
        P = ['प्रथमपुरुषः 3rd', 'मध्यमपुरुषः 2nd', 'उत्तमपुरुषः 1st']
        pre = f" (with the prefix {slp2iast(p['pre'])}-)" if p.get('pre') else ''
        return [f"{L.get(p['lak'], p['lak'])}, {P[p['cell'] // 3]} {['sg.', 'du.', 'pl.'][p['cell'] % 3]}, {'परस्मैपदम्' if p['pada'] == 'P' else 'आत्मनेपदम्'}{pre}"]
    if p.get('lab'): return [p['lab']]
    if p['k'] == 'verbpart':
        return [{'ppp': 'past participle (क्त)', 'inf': 'infinitive (तुमुन्)', 'aor': 'aorist', 'pres': 'present', 'fut': 'future', 'caus': 'causative',
                 'desid': 'desiderative', 'pass': 'passive', 'freq': 'intensive', 'part': 'principal part'}.get(p['kind'], p['kind']) + ' (from Apte)']
    if p['k'] == 'avyaya': return ['अव्ययम् · indeclinable']
    if p['k'] == 'krt' and p.get('kind') == 'tumun': return ['तुमुन् · infinitive: “to …”']
    if p['k'] == 'krt' and p.get('kind') == 'ktvA': return ['क्त्वा · gerund (absolutive): “having …-ed”']
    if p['k'] == 'krt': return ['ल्यप् · gerund (absolutive) of a verb with a prefix: “having …-ed”']
    return []


PRON_EN = {'asmad': r'\b(i|me|my|mine|we|us|our|ours)\b', 'yuzmad': r'\b(you|your|yours|thee|thou|thy|thine)\b',
           'tad': r'\b(he|him|his|she|her|it|its|they|them|their|that|those|these)\b'}
def fit(p, meaning):
    """how well a reading agrees with the verse's word-by-word meaning (to put the right one first)"""
    m = meaning.lower()
    if not m: return 0
    if p['k'] == 'pronoun' and p['stem'] in PRON_EN: return 2 if re.search(PRON_EN[p['stem']], m) else 0
    if p['k'] == 'avyaya' and p['stem'] == 'mA': return 2 if re.search(r'\b(not|never|no|do not|don.t)\b', m) else -1
    if p['k'] == 'verb': return 1 if re.search(r'\b(is|are|was|were|be|do|does|did|will|shall|let|may|said|says)\b|ed\b|ing\b', m) else 0.5
    return 0


def word_meanings(chap_js):
    """chapter-N.js → { "2:47": [(key, text)] } from the word-by-word lines"""
    s = open(chap_js, encoding='utf-8').read()
    arr = json.loads(s[s.index('= [') + 2:s.rindex(']') + 1])
    out = {}
    for v in arr:
        wm = v.get('word_meanings') or ''
        pairs = []
        for part in re.split(r';\s*', wm):
            if '—' not in part: continue
            w, m = part.split('—', 1)
            for piece in re.split(r'\s+', w.strip()):
                pairs.append((latin_key(piece), m.strip()))
            pairs.append((latin_key(w), m.strip()))
        out[v['verse_num']] = pairs
    return out


def write_concordance(db, out):
    """stem (SLP1) → [[verse, word as it stands], …]: where each dictionary word occurs in the Gita (for Calculator+)"""
    conc = {}
    for key, d in db.items():
        for w in d.get('padaccheda', []):
            a = d['analysis'].get(w)
            if not a or not a.get('parses'): continue
            p = a['parses'][0]
            stems = [p['stem']] + [m['stem'] for m in p.get('members', [])]
            for st in dict.fromkeys(stems):
                lst = conc.setdefault(st, [])
                if [key, w] not in lst: lst.append([key, w])
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f: json.dump(conc, f, ensure_ascii=False, separators=(',', ':'))
    print(f'Concordance: {len(conc):,} stems → {out} ({os.path.getsize(out) // 1024} kB)')


def main():
    skd_path = sys.argv[sys.argv.index('--skd') + 1] if '--skd' in sys.argv else os.path.join(ROOT, '..', 'skd-data')
    t0 = time.time()
    k = Skd(skd_path); A = Analyzer(k, skd_path)
    print(f'Dictionary data: {len(k.heads):,} headwords, {len(k.verbs):,} verb forms ({time.time() - t0:.0f} s)')
    pi, ps, ai, asa = (parse_lines(f) for f in ('pada_iast.txt', 'pada_sa.txt', 'anvaya_iast.txt', 'anvaya_sa.txt'))
    old = open(os.path.join(ROOT, 'data/grammar-db.js'), encoding='utf-8').read()
    old = json.loads(old[old.index('{'):old.rindex('}') + 1])
    meanings = {}
    for f in glob.glob(os.path.join(ROOT, 'data/chapter-*.js')):
        if re.search(r'chapter-\d+\.js$', f): meanings.update(word_meanings(f))
    from dcs_readings import Dcs, key as dcs_key
    dcs = Dcs(ROOT, k, k.gloss); order = []
    for key in sorted(old, key=lambda x: tuple(map(int, x.split(':')))):
        c, v = map(int, key.split(':')); fv = v - 1 if c == 13 else v
        P = ps[c - 1].get(fv) if c - 1 < len(ps) else None
        if P: order += [(key, norm(dev2slp(w))) for w in P[0]]
    cache = {}
    def known(s):
        if s not in cache: cache[s] = A.parses(s)
        return bool(cache[s])
    dcs.align(order, known)
    print(f"Digital Corpus of Sanskrit: {dcs.stats['aligned']:,} of {len(order):,} words of the padaccheda aligned")
    db, nwords, nparsed, nmeant = {}, 0, 0, 0
    for key in old:
        c, v = map(int, key.split(':'))
        fv = v - 1 if c == 13 else v                     # the raw files number chapter 13 from Arjuna's 2nd verse
        get = lambda chs: chs[c - 1].get(fv) if c - 1 < len(chs) else None
        P, Ps, Av, As = get(pi), get(ps), get(ai), get(asa)
        if not P:                                        # 13.1: no padaccheda in the source
            db[key] = {k2: old[key][k2] for k2 in old[key] if k2 != 'analysis'}; db[key]['analysis'] = {}; continue
        d = {'padaccheda': P[0], 'padaccheda_sa': Ps[0] if Ps else [],
             'anvaya': Av[0] if Av else [], 'anvaya_sa': As[0] if As else []}
        if Av and Av[1] != Av[2]:
            d['anvaya_verses'] = f"{c}.{Av[1] + (1 if c == 13 else 0)}–{Av[2] + (1 if c == 13 else 0)}"
        for k2 in ('reference_image', 'reference_video'):
            if old[key].get(k2): d[k2] = old[key][k2]
        mm = list(meanings.get(key, []))
        lo, hi = (Av[1], Av[2]) if Av else (fv, fv)
        for vv in list(range(lo, hi + 1)) + [fv - 1, fv + 1]:
            kk = f'{c}:{vv + (1 if c == 13 else 0)}'
            if kk != key: mm += meanings.get(kk, [])
        an = {}
        sa_of = dict(zip(d['padaccheda'], d['padaccheda_sa']))
        sa_of.update(zip(d['anvaya'], d['anvaya_sa']))
        for w in list(dict.fromkeys(d['padaccheda'] + d['anvaya'])):
            nwords += 1
            sa = sa_of.get(w, '')
            slp = norm(dev2slp(sa)) if sa else ''
            if slp not in cache: cache[slp] = A.parses(slp) if slp else []
            parses = list(cache[slp])
            lk = latin_key(w)
            meaning = next((m for kk, m in mm if kk == lk), '') or next((m for kk, m in mm if kk and (kk.startswith(lk) or lk.startswith(kk)) and min(len(kk), len(lk)) > 3), '')
            parses.sort(key=lambda p: -fit(p, meaning))
            if slp: parses = dcs.choose(key, slp, parses)
            nparsed += bool(parses); nmeant += bool(meaning)
            an[w] = {'sanskrit': sa, 'slp': slp, 'meaning': meaning,
                     'parses': [{**{x: y for x, y in p.items() if x != 'lab'}, 'text': p.get('text') or label_text(p)} for p in parses]}
            # the fields the app used before
            if parses:
                p = parses[0]; an[w].update({'root': p['deva'], 'grammar': '; '.join((p.get('text') or label_text(p))[:2]), 'type': p['k']})
        d['analysis'] = an
        db[key] = d
    with open(os.path.join(ROOT, 'data/grammar-db.js'), 'w', encoding='utf-8') as f:
        f.write('// Built by tools/build_grammar.py (and tools/derive_grammar.mjs) — do not edit by hand.\nconst GRAMMAR_DB = ')
        json.dump(db, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print(', '.join(f'{a}: {b:,}' for a, b in sorted(dcs.stats.items())))
    if '--spelling' in sys.argv:                             # words of the padaccheda that the corpus spells differently
        with open(sys.argv[sys.argv.index('--spelling') + 1], 'w', encoding='utf-8-sig') as f:
            f.write('verse,kind,padaccheda,DCS,padaccheda (Devanagari),DCS (Devanagari)\n'); rows = []
            for (v, kk), (good, slip, cpd) in dcs.fixed.items():
                w = next((x for x in db[v]['padaccheda'] if dcs_key(norm(dev2slp(db[v]['analysis'][x]['sanskrit']))) == kk), None)
                if w and not (cpd and not slip): rows.append((not slip, v, w, good))
            for ns, v, w, good in sorted(rows, key=lambda r: (r[0], [int(x) for x in r[1].split(':')])):
                f.write(f"{v.replace(':', '.')},{'different reading or word split' if ns else 'probable misspelling'},{w},{slp2iast(good)},{db[v]['analysis'][w]['sanskrit']},{slp2dev(good)}\n")
    if '--concordance' in sys.argv: write_concordance(db, sys.argv[sys.argv.index('--concordance') + 1])
    print(f'{len(db)} verses, {nwords:,} words: {nparsed:,} analysed ({100 * nparsed / max(nwords, 1):.0f}%), '
          f'{nmeant:,} with this verse\'s meaning; {len(cache):,} distinct forms ({time.time() - t0:.0f} s)')


if __name__ == '__main__':
    main()
