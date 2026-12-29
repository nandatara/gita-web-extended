"""Choose each word's reading in its verse from the Digital Corpus of Sanskrit's tagged Gītā (raw-grammar-data/dcs_gita.json).

The form alone cannot decide: asya is "of this" or an imperative of √as, loke "in the world" or a present of √lok. The
corpus's annotator decided for every verse. Here the tag puts the reading it names first (with its case, number and gender
first), and where the automatic analysis lacks that reading (passives, causatives, gerunds, infinitives, participles,
several prefixes) adds it. A reading so chosen or added carries src: 'dcs'.
"""
import difflib, json, os, re, collections
from build_grammar import norm, slp2dev, slp2iast, dev2slp, CASE, CASE_SA, NUM, NUM_SA, label_text

CI = dict(Nom=0, Acc=1, Ins=2, Dat=3, Abl=4, Gen=5, Loc=6, Voc=7); NI = dict(Sing=0, Dual=1, Plur=2); GI = dict(Masc='m', Fem='f', Neut='n')
LAK = {('Ind', 'Pres'): ('law',), ('Ind', 'Past'): ('liw', 'luN', 'laN'), ('Ind', 'Impf'): ('laN',), ('Ind', 'Fut'): ('lfw', 'luw'), ('Imp', 'Pres'): ('low',),
       ('Opt', 'Pres'): ('viDiliN', 'ASIrliN'), ('Jus', 'Past'): ('luN', 'laN'), ('Cond', 'Fut'): ('lfN',)}
LNAME = {'law': 'लट् present', 'laN': 'लङ् imperfect', 'low': 'लोट् imperative', 'viDiliN': 'विधिलिङ् optative', 'lfw': 'लृट् future', 'luw': 'लुट् periphrastic future',
         'liw': 'लिट् perfect', 'luN': 'लुङ् aorist', 'ASIrliN': 'आशीर्लिङ् benedictive', 'lfN': 'लृङ् conditional'}
PNAME = ['प्रथमपुरुषः 3rd', 'मध्यमपुरुषः 2nd', 'उत्तमपुरुषः 1st']
PASS = {'alat': 'law', 'alit': 'liw', 'alut': 'luw', 'alrut': 'lfw', 'alot': 'low', 'alang': 'laN', 'avidhiling': 'viDiliN', 'aashirling': 'ASIrliN', 'alung': 'luN', 'alrung': 'lfN'}
LEMMA = {'mad': 'asmad', 'tvad': 'yuzmad', 'mahant': 'mahat', 'ahar': 'ahan', 'kva': 'kva'}
# the few places where the form fits a root of another meaning: the sense of the verse decides
BY_HAND = {'nivasizyasi': {'k': 'verbpart', 'stem': 'vas', 'kind': 'finite', 'lab': 'लृट् future, मध्यमपुरुषः 2nd sg. (with the prefix ni-) — ārṣa; the grammar gives nivatsyasi (√vas 1.1160)'},
           'prayujyate': {'k': 'verbpart', 'stem': 'yuj', 'kind': 'passive', 'lab': 'लट् present, प्रथमपुरुषः 3rd sg., कर्मणि passive (with the prefix pra-)'},
           'dIyate': {'k': 'verbpart', 'stem': 'dA', 'kind': 'passive', 'lab': 'लट् present, प्रथमपुरुषः 3rd sg., कर्मणि passive'},
           # √ās: -āsate is plural (the singular is āste); the corpus has some of these as singular
           'paryupAsate': {'k': 'verb', 'stem': 'As', 'pre': 'pari-upa', 'rest': 'Asate', 'ref': '2.11', 'lak': 'law', 'pada': 'A', 'cell': 2},
           'upAsate': {'k': 'verb', 'stem': 'As', 'pre': 'upa', 'rest': 'Asate', 'ref': '2.11', 'lak': 'law', 'pada': 'A', 'cell': 2},
           'calati': {'k': 'verb', 'stem': 'cal', 'ref': '1.966', 'lak': 'law', 'pada': 'P', 'cell': 0},
           'gfhyate': {'k': 'verbpart', 'stem': 'grah', 'kind': 'passive', 'lab': 'लट् present, प्रथमपुरुषः 3rd sg., कर्मणि passive'},
           'aDyezyate': {'k': 'verb', 'stem': 'i', 'pre': 'aDi', 'rest': 'ezyate', 'ref': '2.41', 'lak': 'lfw', 'pada': 'A', 'cell': 0}}
NOT_VERBS = {'vettA': ('noun', 'vettf', '0.0.m'), 'guhyAt': ('noun', 'guhya', '4.0.n')}
PRAJAHI = {'k': 'verb', 'stem': 'han', 'pre': 'pra', 'rest': 'jahi', 'ref': '2.2', 'lak': 'low', 'pada': 'P', 'cell': 3}      # 3.41, read prajahi hi; the corpus has prajahihi (√hā)
# secondary stems that occur as finite verbs in the Gītā
SECOND = {'jijIviz': 'desiderative (सन्)', 'lelih': 'intensive (यङ्)', 'tapasy': 'denominative (क्यच्)', 'namasy': 'denominative (क्यच्)', 'aByasUy': 'denominative (यक्)'}
VERBAL = {'Conv', 'Inf'}
PRE = ['pra', 'parA', 'apa', 'sam', 'anu', 'ava', 'nis', 'dus', 'vi', 'A', 'ni', 'aDi', 'api', 'ati', 'su', 'ud', 'aBi', 'prati', 'pari', 'upa', 'namas']


def key(s):
    """one key for a final ḥ/s/r and for a final stop, as the two texts split and write them differently"""
    s = re.sub(r'M(?=[yrlvSzsh])', 'm', norm(s)); return re.sub(r'[Hsr]$', 'H', re.sub(r'[dtgkqwbp]$', 't', s))

def lemma(l):
    l = LEMMA.get(l, norm(l)); return re.sub(r'(?<=[vmnhytd])ant$|(?<=[a-zA-Z])ant$', 'at', l)

def join(parts):
    """members of a compound put together with the usual vowel and visarga sandhi (the engine then checks the word)"""
    o = ''
    for p in parts:
        if not o: o = p; continue
        if o == 'a' and p[0] in 'aAiIuUfFeEoO': o = 'an' + p; continue
        a, b = o[-1], p[0]; J = {'a': 'A', 'A': 'A', 'i': 'e', 'I': 'e', 'u': 'o', 'U': 'o', 'f': 'ar', 'e': 'E', 'E': 'E', 'o': 'O', 'O': 'O'}
        if a in 'aA' and b in J: o = o[:-1] + J[b] + p[1:]
        elif a in 'iI' and b in 'iI': o = o[:-1] + 'I' + p[1:]
        elif a in 'uU' and b in 'uU': o = o[:-1] + 'U' + p[1:]
        elif a in 'iI' and b in J: o = o[:-1] + 'y' + p
        elif a in 'uU' and b in J: o = o[:-1] + 'v' + p
        else: o += p
    return norm(o)

def unprefix(s, least=2):
    """every way to take one to three prefixes off a form: (prefixes, rest); the sandhi and the ṣ and ṇ they cause undone"""
    out, todo = [], [((), s)]
    while todo:
        ps, r = todo.pop()
        if len(ps) == 3: continue
        for u in PRE:
            vs = [(u, '')]
            e = u[-1]
            if e in 'aA': vs += [(u[:-1] + x, y) for x, y in (('A', 'a'), ('A', 'A'), ('e', 'i'), ('e', 'I'), ('o', 'u'), ('o', 'U'), ('ar', 'f'), ('Ar', 'f'), ('E', 'e'), ('E', 'E'), ('O', 'o'))]
            if e == 'i': vs += [(u[:-1] + 'y', ''), (u[:-1] + 'I', 'i'), (u[:-1] + 'I', 'I')]
            if e == 'u': vs += [(u[:-1] + 'v', ''), (u[:-1] + 'U', 'u')]
            if u == 'sam': vs += [('sa' + x, '') for x in 'MNYn']
            if u in ('nis', 'dus'): vs += [(u[:-1] + x, '') for x in 'rSzH'] + ([('nI', '')] if u == 'nis' else [])
            if u == 'ud': vs += [('u' + x, '') for x in 'tcjnl']
            for v, back in vs:
                if not r.startswith(v): continue
                q = back + r[len(v):]
                if len(q) < least: continue
                if v[-1] == 'y' and e == 'i' and q[0] not in 'aAuUeEoOf': continue
                if v[-1] == 'v' and e == 'u' and q[0] not in 'aAiIeEoOf': continue
                for q2 in {q, *({'s' + q[1:].replace('W', 'T', 1).replace('w', 't', 1)} if q[0] == 'z' else ()), *({'n' + q[1:]} if q[0] == 'R' else ()),
                           q.replace('R', 'n'), *({'S' + q[1:]} if q[0] == 'C' else ())}:
                    out.append((ps + (u,), q2)); todo.append((ps + (u,), q2))
    return out


class Dcs:
    def __init__(self, root, skd, gloss):
        self.C = {int(c): r for c, r in json.load(open(os.path.join(root, 'raw-grammar-data/dcs_gita.json'), encoding='utf-8'))['chapters'].items()}
        self.k, self.gloss, self.tag, self.fixed = skd, gloss, {}, {}
        self.common = {}
        rd = {d['baseindex']: norm(dev2slp(d['dhatu'])) for d in json.load(open(os.path.join(root, 'raw-data/grammar/root_details.json'), encoding='utf-8'))['data']}
        self.plain = {v[1] for vs in skd.verbs.values() for v in vs if not v[0].startswith('10.')}
        self.passive = {}
        for ref, L in json.load(open(os.path.join(root, 'raw-data/grammar/verb_forms_passive.json'), encoding='utf-8')).items():
            for l, forms in L.items():
                for ci, fs in enumerate(forms.split(';')):
                    if PASS[l] not in ('law', 'low', 'laN', 'viDiliN') and not (l == 'alung' and ci == 0): continue      # elsewhere the passive looks like the middle
                    for f in re.split(r'[-,/]', fs):
                        if f.strip(): self.passive.setdefault(norm(dev2slp(f.strip())), []).append((rd.get(ref, ''), PASS[l], ci))
        self.other = {}                                      # forms in the pada the Dhātupāṭha does not list (tools/other_pada.mjs)
        for t in json.load(open(os.path.join(root, 'raw-grammar-data/other_pada.json'), encoding='utf-8')):
            for ci, fs in enumerate(t['cells']):
                for f in fs: self.other.setdefault(norm(f), []).append((t['ref'], t['root'], t['lak'], t['pada'], ci))
        self.stats = collections.Counter()

    def align(self, words, known=lambda s: True):
        """words: [(verse key, slp)] in the order of the text → tags by (verse, slp)"""
        by = collections.defaultdict(list)
        for v, s in words: by[int(v.split(':')[0])].append((v, s))
        count = collections.defaultdict(collections.Counter); T = {}
        for c, W in by.items():
            R = self.C[c]; full = [key(join([m[0] for m in r[4]] + [r[0]])) if r[4] else key(r[0]) for r in R]
            SM = difflib.SequenceMatcher(None, [key(s) for _, s in W], full, autojunk=False)
            for op, i1, i2, j1, j2 in SM.get_opcodes():       # a misspelt word between two that agree: the corpus's word in its place
                if op != 'replace': continue
                near = lambda x, y: difflib.SequenceMatcher(None, x, y).ratio()
                for i in range(i1, i2):
                    k = key(W[i][1]); best = max(range(j1, j2), key=lambda j: near(k, full[j]))
                    if near(k, full[best]) >= .75 and max(range(i1, i2), key=lambda x: near(key(W[x][1]), full[best])) == i:
                        r = R[best]; f = join([m[0] for m in r[4]] + [r[0]]) if r[4] else norm(r[0])
                        same = lambda x: re.sub(r'(.)\1+', r'\1', re.sub('[FR]|N|M|Y', lambda m: {'F': 'f'}.get(m[0], 'n'), x).translate(str.maketrans('AIUKGCJWQTDPBSzRwq', 'aiukgcjtdtdpbssntd')))
                        if key(W[i][1]) == key(f) or W[i][1] in ('saH', 'ezaH', 'prajahi'): self.tag.setdefault((W[i][0], k), r); continue
                        slip = same(W[i][1].replace('h', '')) == same(f.replace('h', '')) or not known(W[i][1])
                        if slip and not (r[4] and known(W[i][1])): self.tag.setdefault((W[i][0], k), r); self.stats['misspelt'] += 1
                        else: slip = False
                        self.fixed[(W[i][0], k)] = (f, slip, bool(r[4]))
            for i, j, n in SM.get_matching_blocks():
                for q in range(n):
                    self.tag.setdefault((W[i + q][0], key(W[i + q][1])), R[j + q]); self.stats['aligned'] += 1
                    t = json.dumps(R[j + q][1:]); count[full[j + q]][t] += 1
        for k, cn in count.items(): self.common[k] = [None] + json.loads(cn.most_common(1)[0][0])

    # ---------------------------------------------------------------- one word
    def choose(self, verse, slp, parses):
        s0 = norm(slp)
        if s0 in NOT_VERBS or s0 == 'prajahi':
            if s0 == 'prajahi': r = self.fill(dict(PRAJAHI))
            else: k, st, lab = NOT_VERBS[s0]; r = self.fill({'k': k, 'stem': st, 'labels': [lab]})
            r['text'] = label_text(r); return [r] + [p for p in parses if p['k'] != 'verb' and p['stem'] != r['stem']]
        T = self.tag.get((verse, key(slp))); src = 'dcs'
        if not T:                                             # not aligned: the reading the form most often has in the Gītā
            T = self.common.get(key(slp)); src = None
            if not T: return parses
        _, lem, pos, F, pre = T; L = lemma(lem)
        fx = self.fixed.get((verse, key(slp)))
        if src and fx and fx[1]: slp = fx[0]
        P = [dict(p) for p in parses]
        if F.get('Person') and not F.get('VerbForm') and pos in ('VERB', 'AUX'): r = self.finite(slp, L, F, P)
        elif F.get('Case') and F.get('Number'): r = self.nominal(slp, L, pos, F, pre, P)
        else: r = self.indecl(slp, L, F, pre, P)
        if r is None: return parses
        if src: r['src'] = src; self.stats['tagged'] += 1
        rest = [p for p in P if p is not r and not (p['k'] == r['k'] and p['stem'] == r['stem'] and p.get('ref') == r.get('ref') and p.get('lak') == r.get('lak') and p.get('cell') == r.get('cell'))]
        plain = {p['stem'] for p in [r] + rest if p['k'] == 'verb' and not p['ref'].startswith('10.')}
        rest = [p for p in rest if not (p['k'] == 'verb' and p['ref'].startswith('10.') and p['stem'] in plain)]
        return [r] + rest[:3]

    def fill(self, p):
        p['deva'] = slp2dev(p['stem']); g = p['k'] not in ('avyaya', 'pronoun') and p['stem'] in self.k.heads
        p['gloss'] = self.gloss(p['stem']) if g else ''; p['dicts'] = self.k.ndicts(p['stem']); self.stats['added ' + p['k']] += 1
        return p

    def finite(self, slp, L, F, P):
        if norm(slp) in BY_HAND:
            p = self.fill(dict(BY_HAND[norm(slp)])); return {**p, 'text': label_text(p)} if p['k'] in ('verb', 'noun') else p
        cell = (3 - int(F['Person'])) * 3 + NI[F['Number']]; laks = LAK.get((F.get('Mood'), F.get('Tense')), ())
        fits = lambda l, c: c == cell and (not laks or l in laks)
        if F.get('Tense') == 'Past' and L.endswith(('vid', 'Ah', 'ah')): laks = laks + ('law',)      # veda, āha: present in sense and by 3.4.83-84
        ends = {L, re.sub('f$', 'F', L)} | {x for _, r in unprefix(L, 1) for x in (r, re.sub('f$', 'F', r))}      # the root under the prefixes
        ends |= {re.sub('N(?=[kg])', '', x) for x in ends}              # kāṅkṣ is √kākṣi, iṅg √igi in the Dhātupāṭha
        if L.endswith(('ah', 'Ah')) and len(L) < 5: ends = {'brU'}          # āha belongs to √brū (3.4.84)
        suits = lambda root: root in ends or root + 'ay' in ends or (root == 'brU' and 'vac' in ends) or (root == 'dfS' and 'paS' in ends)
        ok = [p for p in P if p['k'] == 'verb' and fits(p['lak'], p['cell'])]
        # gaṇa 10 roots that may drop ṇic (vartati as √vṛt 10) do not explain a form when the plain root exists
        spare = lambda ref, root: ref.startswith('10.') and root in self.plain
        ok = [p for p in ok if not spare(p['ref'], p['stem'])]
        exact = lambda root: root not in ends
        ok.sort(key=lambda p: (not suits(p['stem']), exact(p['stem'])))
        if ok and (suits(ok[0]['stem']) or not ok[0].get('pre')): return ok[0]
        s = norm(slp); found = []
        for ps, r in [((), s)] + unprefix(s):
            for ref, root, lak, pada, c in self.k.verbs.get(r, []):
                if fits(lak, c) and suits(root) and not spare(ref, root): found.append(((len(ps), exact(root)), {'k': 'verb', 'stem': root, **({'pre': '-'.join(ps), 'rest': r} if ps else {}), 'ref': ref, 'lak': lak, 'pada': pada, 'cell': c}))
            for ref, root, lak, pada, c in self.other.get(r, []):
                if fits(lak, c) and suits(root):
                    p = {'k': 'verb', 'stem': root, **({'pre': '-'.join(ps), 'rest': r} if ps else {}), 'ref': ref, 'lak': lak, 'pada': pada, 'cell': c, 'other': True}; found.append(((len(ps) + .4, 0), p))
            if F.get('Mood') == 'Jus':                        # after mā the aorist and imperfect lose their augment
                for ref, root, lak, pada, c in self.k.verbs.get('a' + r, []):
                    if c == cell and lak in laks and suits(root) and ref != '4.61': found.append(((len(ps) + (lak == 'laN') * .3, 0), {'k': 'verb', 'stem': root, 'pre': '', 'rest': 'a' + r, 'ref': ref, 'lak': lak, 'pada': pada, 'cell': c, 'noaug': True}))
            for root, lak, c in self.passive.get(r, []):
                if fits(lak, c) and suits(root): found.append(((len(ps) + .5, exact(root)), {'k': 'verbpart', 'stem': root, 'kind': 'passive', 'lab': f'{LNAME[lak]}, {PNAME[c // 3]} {["sg.", "du.", "pl."][c % 3]}, कर्मणि passive' + (f' (with the prefix {slp2iast("-".join(ps))}-)' if ps else '')}))
        if found: p = self.fill(min(found, key=lambda x: x[0])[1])
        elif ok: return ok[0]
        else:
            lak = {'Past': 'past', 'Impf': LNAME['laN']}.get(F.get('Tense')) if F.get('Mood') == 'Ind' and F.get('Tense') in ('Past', 'Impf') else LNAME[laks[0]] if laks else 'finite verb'
            sec = ', ' + SECOND[L] if L in SECOND else ', causative or class 10 (णिच्)' if L.endswith('ay') else ''
            if L.endswith('ay') and not re.search('ay', norm(slp)[-9:]) and re.search(r'yat[ei]$|yant[ei]$', norm(slp)): sec += ', कर्मणि passive'
            p = self.fill({'k': 'verbpart', 'stem': L, 'kind': 'finite', 'lab': f'{lak}, {PNAME[cell // 3]} {["sg.", "du.", "pl."][cell % 3]}{sec}'})
        if p['k'] == 'verb':
            p['text'] = label_text(p)
            if p.pop('other', None): p['text'] = [p['text'][0] + f" — the Dhātupāṭha lists √{slp2iast(p['stem'])} as {'परस्मैपदी' if p['pada'] == 'A' else 'आत्मनेपदी'}"]
            if p.pop('noaug', None): p['text'] = [p['text'][0] + ' — without its augment after मा (6.4.74)']; p.pop('pre')
        return p

    def nominal(self, slp, L, pos, F, pre, P):
        c, n = CI[F['Case']], NI[F['Number']]; g = GI.get(F.get('Gender'), 'm'); lab = f'{c}.{n}.{g}'; vf = F.get('VerbForm')
        N = [p for p in P if p['k'] in ('noun', 'pronoun', 'compound')]
        fits = lambda p: lab in p['labels'] or (p['stem'] in ('asmad', 'yuzmad') and any(l.startswith(f'{c}.{n}.') for l in p['labels']))
        stem = join([m[0] for m in pre] + [L]) if pre else L
        same = lambda p: p['stem'] == stem or (p['stem'][-1:] in 'AI' and p['stem'][:-1] == stem[:-1]) 
        r = next((p for p in N if fits(p) and same(p)), None) or next((p for p in N if fits(p) and p['k'] != 'pronoun'), None) or next((p for p in N if fits(p)), None)
        if vf or not pre:
            if r is None and not vf: r = next((p for p in N if p['stem'] == stem), None)
        elif r is None: r = next((p for p in N if p['stem'] == stem), None)
        if r is None and vf: r = next((p for p in N if any(l.startswith(f'{c}.{n}.') for l in p['labels'])), None)       # a participle: the stem the analysis found
        if r is None:
            if vf:                                            # participle without a dictionary stem: under its root
                kind = {'Part': {'Past': 'past participle (क्त)', 'Pres': 'present participle (शतृ/शानच्)', 'Fut': 'future participle'}.get(F.get('Tense', 'Past'), 'participle'), 'Gdv': 'gerundive (कृत्य)'}.get(vf, 'participle')
                if kind.startswith('past') and re.search(r'[tn]av', norm(slp)): kind = 'past active participle (क्तवतु)'
                return self.fill({'k': 'krt', 'stem': L, 'kind': 'part', 'lab': f'{kind}{" of a causative or class 10 verb" if L.endswith("ay") else ""}, {CASE_SA[c]} {NUM_SA[n]} · {CASE[c]} {NUM[n]}'})
            k = 'pronoun' if pos == 'PRON' else 'compound' if pre and len(pre) + 1 > 1 and pre[0][0] not in ('a', 'an', 'su', 'dus', 'dur') else 'noun'
            r = {'k': k, 'stem': stem, 'labels': [lab]}
            if k == 'compound': r['members'] = [{'stem': m, 'deva': slp2dev(m), 'gloss': self.gloss(m) if m in self.k.heads else ''} for m in [lemma(x[1]) for x in pre] + [L]]
            self.fill(r)
        # this verse's case first, then the others the form could be
        first = next((l for l in r['labels'] if l == lab), None) or next((l for l in r['labels'] if l.startswith(f'{c}.{n}.')), None) or lab
        if first != lab and r['stem'] not in ('asmad', 'yuzmad'): first = lab
        others = sorted(set(r['labels']) - {first}); r['labels'] = [first] + others
        t = label_text({**r, 'labels': [first]}); r['text'] = t + [x for x in label_text(r) if x.split(' (')[0] != t[0].split(' (')[0]]
        return r

    def indecl(self, slp, L, F, pre, P):
        vf = F.get('VerbForm')
        if vf in VERBAL:
            s = norm(slp); kind = 'tumun' if vf == 'Inf' else 'ktvA' if s.endswith('vA') else 'lyap'
            return next((p for p in P if p['k'] == 'krt'), None) or self.fill({'k': 'krt', 'stem': L, 'kind': kind})
        r = next((p for p in P if p['k'] == 'avyaya'), None)
        if r: return r
        return self.fill({'k': 'avyaya', 'stem': re.sub(r's$', 'H', norm(slp))})
