// --- GRAMMAR LAB (js/grammar-lab.js) ---
// One module for the Grammar Lab modal: the padaccheda / anvaya word view with a full analysis of every word
// (from data/grammar-db.js, built by tools/build_grammar.py and checked by Calculator+'s Sanskrit engine), and the
// reference modules (definitions, sandhi, kāraka, samāsa, pratyaya, declension and conjugation lists).
// Replaces js/grammar-manager.js. The large grammar tables are loaded only when a module needs them.

const CALC_URL = 'https://nandatara.github.io/mp15/';          // Calculator+
const SKD_URL = 'https://skd.gtnmtn.org/v2/';                   // the Sanskrit Dictionary
const COMMENTARY_URL = 'https://archive.gtnmtn.org/sutras/';    // the Aṣṭādhyāyī commentaries: 11001.html …

let currentGrammarData = null;
let grammarVerseKey = '1:1';
let isAnvayaMode = false;
let isSanskritMode = false;

const glEsc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $g = id => document.getElementById(id);

/* ---------------- loading the grammar tables when first needed ---------------- */
const GRAMMAR_FILES = {
    sutras: ['db-sutras.js'], nouns: ['db-noun-forms.js'], roots: ['db-roots.js', 'db-verb-forms-active.js'],
    reference: ['db-avyayas.js', 'db-sutras.js', 'db-prakriya.js', 'db-vocabulary.js', 'db-pratyahara.js', 'db-root-list.js'],
};
const loadedGrammarFiles = {};
function loadGrammarFiles(group) {
    const base = (window.DATA_BASE_URL || './data').replace(/\/$/, '');
    return (GRAMMAR_FILES[group] || []).reduce((p, f) => p.then(() => {
        if (!loadedGrammarFiles[f]) loadedGrammarFiles[f] = new Promise((res, rej) => {
            const s = document.createElement('script');
            s.src = `${base}/grammar/${f}`; s.onload = res; s.onerror = () => { delete loadedGrammarFiles[f]; rej(new Error(`Could not load ${f}`)); };
            document.head.appendChild(s);
        });
        return loadedGrammarFiles[f];
    }), Promise.resolve());
}
window.loadGrammarFiles = loadGrammarFiles;
function withLoading(group, fn) {
    const chips = $g('grammar-chips');
    if (chips) chips.innerHTML = '<p class="text-gray-500 italic p-4">Loading the grammar tables…</p>';
    return loadGrammarFiles(group).then(fn).catch(e => { if (chips) chips.innerHTML = `<p class="text-red-500 p-4">${glEsc(e.message)}</p>`; });
}

/* ---------------- opening and closing ---------------- */
function currentVerseKey() {
    const c = $g('chapter-select')?.value, v = $g('verse-select')?.value;
    if (v && String(v).includes(':')) return v;
    return c && v ? `${c}:${v}` : grammarVerseKey;
}
function normKey(k) { const p = String(k || '').split(':').filter(Boolean); return p.length >= 2 ? p.slice(-2).join(':') : currentVerseKey(); }

function openGrammarModal(verseKey) {
    grammarVerseKey = normKey(verseKey || currentVerseKey());
    currentGrammarData = (typeof GRAMMAR_DB !== 'undefined') ? GRAMMAR_DB[grammarVerseKey] : null;
    const modal = $g('grammar-modal');
    if (!modal) return;
    modal.classList.remove('hidden', 'opacity-0');
    modal.classList.add('flex');
    const box = modal.querySelector('div'); if (box) { box.classList.remove('scale-95'); box.classList.add('scale-100'); }
    const title = $g('grammar-lab-title'); if (title) title.textContent = grammarVerseKey.replace(':', '.');
}
function closeGrammarModal() {
    const modal = $g('grammar-modal');
    if (!modal) return;
    modal.classList.add('hidden'); modal.classList.remove('flex');
    const iframe = $g('grammar-ref-video'); if (iframe) iframe.src = '';
    showGrammarImage();
}
/** the Grammar menu of a verse card and the module buttons of the modal both come here */
function openGrammarModule(verseKey, category, subCategory = null) {
    openGrammarModal(verseKey);
    $g('grammar-details').innerHTML = '';
    try {
        if (category === 'padaccheda' || !category) return showPadaccheda();
        if (category === 'definitions') return withLoading('sutras', renderDefinitions);
        if (category === 'sandhi') return withLoading('sutras', () => renderSandhi(subCategory));
        if (category === 'karak') return withLoading('sutras', () => renderKarak(subCategory));
        if (category === 'samas') return withLoading('sutras', () => renderSamas(subCategory));
        if (category === 'pratyaya') return withLoading('sutras', () => renderPratyaya(subCategory));
        if (category === 'declension') return withLoading('nouns', () => renderDeclension(subCategory));
        if (category === 'conjugation') return withLoading('roots', () => renderConjugation(subCategory));
    } catch (e) {
        console.error('Grammar Lab:', e);
        $g('grammar-chips').innerHTML = `<p class="text-red-500 p-4">Error: ${glEsc(e.message)}</p>`;
    }
}
// the modal's module buttons and older callers
function setGrammarMode(category) { openGrammarModule(currentVerseKey(), category); }
function openPadacchedaView(verseKey) { openGrammarModule(verseKey || currentVerseKey(), 'padaccheda'); }
window.openPadacchedaForVerse = openPadacchedaView;
function resetToVerseView(verseKey) { openGrammarModule(verseKey || grammarVerseKey, 'padaccheda'); }

/* ---------------- layout ---------------- */
function setupStandardLayout() {
    const left = $g('grammar-left'), right = $g('grammar-right');
    if (left && right) { right.classList.remove('hidden'); left.classList.remove('md:w-full'); left.classList.add('md:w-2/5'); }
    $g('grammar-chips').className = 'flex flex-wrap gap-2 mb-4';
}
function setupFullWidthLayout() {
    const left = $g('grammar-left'), right = $g('grammar-right');
    if (left && right) { right.classList.add('hidden'); left.classList.remove('md:w-2/5'); left.classList.add('md:w-full'); }
}
/** the line between the module buttons and the list: a title, and a way back to the verse */
function setHeader(title, backText = 'Back to Verse', extra = '') {
    $g('grammar-subhead').innerHTML = `<div class="flex justify-between items-center w-full gap-2 flex-wrap"><span>${title}</span>
        <div class="flex gap-2">${extra}${backText ? `<button onclick="resetToVerseView()" class="text-xs normal-case bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded hover:bg-gray-300 transition">${backText}</button>` : ''}</div></div>`;
}
function showGrammarImage() {
    $g('grammar-media-image')?.classList.remove('hidden');
    const v = $g('grammar-media-video'); if (v) { v.classList.add('hidden'); v.classList.remove('flex'); }
}
function toggleGrammarVideo() {
    const id = currentGrammarData?.reference_video?.trim(); if (!id) return;
    const v = $g('grammar-media-video'), img = $g('grammar-media-image'), iframe = $g('grammar-ref-video');
    const showing = v && !v.classList.contains('hidden');
    if (showing) { iframe.src = ''; showGrammarImage(); return; }
    iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
    img?.classList.add('hidden'); v.classList.remove('hidden'); v.classList.add('flex');
}

/* ---------------- padaccheda and anvaya ---------------- */
function showPadaccheda() {
    setupStandardLayout();
    const d = currentGrammarData;
    const toggles = d ? `<button id="script-toggle-btn" onclick="toggleScriptMode()" class="text-xs normal-case bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded hover:bg-gray-300 transition">${isSanskritMode ? 'Show IAST' : 'Show देवनागरी'}</button>
        <button id="anvaya-toggle-btn" onclick="toggleAnvayaMode()" class="text-xs normal-case bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded hover:bg-gray-300 transition">${isAnvayaMode ? 'Show Padaccheda' : 'Show Anvaya'}</button>` : '';
    setHeader(isAnvayaMode ? `Anvaya (prose order)${d?.anvaya_verses ? ` · verses ${d.anvaya_verses}` : ''}` : 'Padaccheda (word split)', '', toggles);
    const img = $g('grammar-ref-image'); if (img) img.src = d?.reference_image || '';
    const vt = $g('grammar-video-toggle'); if (vt) vt.classList.toggle('hidden', !d?.reference_video);
    showGrammarImage();
    updateChipView();
    $g('grammar-details').innerHTML = d ? '<p class="text-gray-500 italic mt-10 text-center">Click a word above to see its analysis.</p>'
        : `<p class="text-gray-500 italic mt-10 text-center">No word analysis for verse ${glEsc(grammarVerseKey.replace(':', '.'))}.</p>`;
}
function toggleAnvayaMode() { isAnvayaMode = !isAnvayaMode; showPadaccheda(); }
function toggleScriptMode() { isSanskritMode = !isSanskritMode; showPadaccheda(); }

function updateChipView() {
    const box = $g('grammar-chips'), d = currentGrammarData;
    if (!box) return;
    box.innerHTML = '';
    if (!d) return;
    const iast = isAnvayaMode ? (d.anvaya || []) : (d.padaccheda || []);
    const deva = isAnvayaMode ? (d.anvaya_sa || []) : (d.padaccheda_sa || []);
    iast.forEach((w, i) => {
        const chip = document.createElement('button');
        const colour = isAnvayaMode ? 'bg-purple-100 text-purple-800 border-purple-300 hover:bg-purple-200 dark:bg-purple-900 dark:text-purple-200 dark:border-purple-700'
            : 'bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-200 dark:bg-blue-900 dark:text-blue-200 dark:border-blue-700';
        chip.className = `gl-chip px-3 py-1 rounded-full border transition ${colour} ${isSanskritMode ? 'devanagari text-lg leading-none' : 'text-sm font-medium'}`;
        chip.textContent = isSanskritMode ? (deva[i] || w) : w;
        chip.onclick = () => {
            box.querySelectorAll('.gl-chip').forEach(c => c.classList.remove('ring-2', 'ring-orange-500'));
            chip.classList.add('ring-2', 'ring-orange-500');
            showWordDetails(w, deva[i] || '', (d.analysis || {})[w]);
        };
        box.appendChild(chip);
    });
}

/* ---------------- one word ---------------- */
const KIND = { noun: ['Noun (सुबन्त)', 'green'], pronoun: ['Pronoun (सर्वनाम)', 'teal'], compound: ['Compound (समास)', 'amber'], verb: ['Verb (तिङन्त)', 'red'],
    avyaya: ['Indeclinable (अव्यय)', 'gray'], krt: ['Kṛdanta (कृदन्त)', 'orange'], verbpart: ['Verbal form', 'orange'] };
const sutraLink = id => /^\d+\.\d+\.\d+$/.test(id)
    ? `<a href="${COMMENTARY_URL}${id.split('.').map((n, k) => (k === 2 ? n.padStart(3, '0') : n)).join('')}.html" target="_blank" rel="noopener" class="text-blue-600 dark:text-blue-400 hover:underline">${id}</a>` : glEsc(id);
/** Devanagari → SLP1 (for links when a word has no stored SLP1) */
function devaToSlpGL(w) {
    const V = { 'अ': 'a', 'आ': 'A', 'इ': 'i', 'ई': 'I', 'उ': 'u', 'ऊ': 'U', 'ऋ': 'f', 'ॠ': 'F', 'ए': 'e', 'ऐ': 'E', 'ओ': 'o', 'औ': 'O' };
    const M = { 'ा': 'A', 'ि': 'i', 'ी': 'I', 'ु': 'u', 'ू': 'U', 'ृ': 'f', 'ॄ': 'F', 'े': 'e', 'ै': 'E', 'ो': 'o', 'ौ': 'O' };
    const C = 'कkखKगgघGङNचcछCजjझJञYटwठWडqढQणRतtथTदdधDनnपpफPबbभBमmयyरrलlवvशSषzसshh'.match(/../g).reduce((o, p) => (o[p[0]] = p[1], o), {});
    let o = '';
    for (let i = 0; i < w.length; i++) {
        const ch = w[i];
        if (V[ch]) o += V[ch];
        else if (C[ch]) { o += C[ch]; const nx = w[i + 1]; if (nx === '्') i++; else if (M[nx]) { o += M[nx]; i++; } else o += 'a'; }
        else if (ch === 'ं') o += 'M'; else if (ch === 'ः') o += 'H';
    }
    return o.replace(/M$/, 'm');
}
const slpToIastGL = s => [...s].map(c => ({ A: 'ā', I: 'ī', U: 'ū', f: 'ṛ', F: 'ṝ', x: 'ḷ', E: 'ai', O: 'au', K: 'kh', G: 'gh', N: 'ṅ', C: 'ch', J: 'jh', Y: 'ñ', w: 'ṭ', W: 'ṭh',
    q: 'ḍ', Q: 'ḍh', R: 'ṇ', T: 'th', D: 'dh', P: 'ph', B: 'bh', S: 'ś', z: 'ṣ', M: 'ṃ', H: 'ḥ' }[c] ?? c)).join('');

function parseCard(p, a) {
    const [label, colour] = KIND[p.k] || [p.k, 'gray'];
    const stemLine = p.k === 'avyaya' ? '' : `<p class="text-xs font-bold text-gray-400 uppercase mb-1">${['verb', 'verbpart', 'krt'].includes(p.k) ? 'Root (धातु)' : 'Stem (प्रातिपदिक)'}</p>
        <p class="text-2xl font-bold devanagari text-gray-800 dark:text-gray-100">${['verb', 'verbpart', 'krt'].includes(p.k) ? '√' : ''}${glEsc(p.deva)} <span class="text-sm font-normal text-gray-500 font-mono">${glEsc(slpToIastGL(p.stem))}</span></p>
        ${p.gloss ? `<p class="text-sm text-gray-600 dark:text-gray-300 italic">${glEsc(p.gloss)}</p>` : ''}`;
    const members = p.members ? `<div class="mt-2"><p class="text-xs font-bold text-gray-400 uppercase mb-1">Members</p><div class="flex flex-wrap gap-2">${p.members.map(m =>
        `<a href="${SKD_URL}#w=${encodeURIComponent(m.stem)}" target="_blank" rel="noopener" class="px-2 py-1 rounded bg-amber-50 dark:bg-amber-900/40 border border-amber-200 dark:border-amber-700 hover:border-amber-500" title="${glEsc(m.gloss)}"><span class="devanagari text-lg">${glEsc(m.deva)}</span> <span class="text-xs text-gray-500">${glEsc(m.gloss.slice(0, 40))}</span></a>`).join('')}</div></div>` : '';
    const here = p.src === 'dcs' && (p.text || []).length > 1;      // the corpus names the case in this verse; the form could also be the others
    const lines = (p.text || []).map((t, i) => `<li>${here && i === 0 ? `<b>${glEsc(t)}</b> <span class="text-xs text-green-700 dark:text-green-400">← in this verse</span>` : here ? `<span class="text-gray-500">${glEsc(t)}</span>` : glEsc(t)}</li>`).join('');
    const steps = p.steps && p.steps.length ? `<details class="mt-2"><summary class="cursor-pointer text-sm text-green-700 dark:text-green-400 font-semibold">✓ Derived by Calculator+, sūtra by sūtra (${p.steps.length} steps)</summary>
        <ol class="mt-2 ml-5 list-decimal text-sm space-y-1">${p.steps.map(([id, t]) => `<li><span class="font-mono">${glEsc(t)}</span>${id ? ` <span class="text-xs text-gray-500">— ${String(id).split(' ').map(sutraLink).join(' ')}</span>` : ''}</li>`).join('')}</ol></details>` : '';
    const form = encodeURIComponent((a.slp || '').replace(/M$/, 'm'));
    const table = p.ok && p.G ? `${CALC_URL}#skt/decl/${encodeURIComponent(p.stem)}/${p.G}/${form}`
        : p.k === 'verb' ? `${CALC_URL}#skt/conj/${p.ref}/${p.lak}/${p.pada}${p.pre ? '' : '/' + form}`
        : ['noun', 'compound', 'pronoun'].includes(p.k) ? `${CALC_URL}#skt/decl/${encodeURIComponent(p.stem)}/${({ m: 'PUMS', f: 'STRI', n: 'NAPUMSAKA' })[(p.labels?.[0] || '..m').split('.')[2]]}` : '';
    const btn = 'inline-flex items-center gap-1 px-3 py-1.5 rounded text-xs font-semibold shadow-sm transition';
    return `<div class="mb-4 p-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
        <div class="flex justify-between items-start mb-2"><span class="px-2 py-0.5 text-xs font-bold uppercase rounded bg-${colour}-100 text-${colour}-800 dark:bg-${colour}-900 dark:text-${colour}-100">${label}</span>
            ${p.dicts ? `<span class="text-xs text-gray-400">in ${p.dicts} dictionaries</span>` : ''}</div>
        ${stemLine}
        ${lines ? `<p class="text-xs font-bold text-gray-400 uppercase mt-3 mb-1">Grammar</p><ul class="text-sm text-gray-800 dark:text-gray-200 bg-yellow-50 dark:bg-yellow-900/30 p-2 rounded border border-yellow-100 dark:border-yellow-800 space-y-0.5">${lines}</ul>` : ''}
        ${members}${steps}
        <div class="flex flex-wrap gap-2 mt-3">
            ${table ? `<a href="${table}" target="_blank" rel="noopener" class="${btn} bg-indigo-600 hover:bg-indigo-700 text-white">${p.k === 'verb' ? 'Conjugation' : 'Declension'} in Calculator+ ↗</a>` : ''}
            ${p.k !== 'avyaya' || p.dicts ? `<a href="${SKD_URL}#w=${encodeURIComponent(p.stem)}" target="_blank" rel="noopener" class="${btn} bg-orange-600 hover:bg-orange-700 text-white">Sanskrit Dictionary ↗</a>` : ''}
        </div></div>`;
}

function showWordDetails(word, deva, a) {
    const panel = $g('grammar-details');
    if (!panel) return;
    const shown = deva || word;
    if (!a) { panel.innerHTML = `<div class="text-center mt-8"><h3 class="text-3xl font-bold devanagari text-gray-500">${glEsc(shown)}</h3><p class="text-gray-500 mt-2">No analysis for this word.</p></div>`; return; }
    const parses = a.parses || [];
    const more = parses.length > 1 ? `<p class="text-xs text-gray-500 mb-2">${parses.length} possible readings; the first ${parses[0].src === 'dcs' ? 'is the one in this verse' : 'fits this verse best'}.</p>` : '';
    const credit = parses[0]?.src === 'dcs' ? `<p class="text-xs text-gray-400 mt-2">Reading in this verse: <a class="hover:underline" href="https://github.com/OliverHellwig/sanskrit" target="_blank" rel="noopener">Digital Corpus of Sanskrit</a> (O. Hellwig), CC BY 4.0.</p>` : '';
    panel.innerHTML = `
        <div class="border-b border-gray-200 dark:border-gray-700 pb-3 mb-4">
            <h3 class="text-4xl font-bold text-gray-800 dark:text-white devanagari mb-1">${glEsc(shown)}</h3>
            <p class="text-sm text-gray-500 font-mono">${glEsc(word)}</p>
            ${a.meaning ? `<p class="mt-2 text-base text-gray-800 dark:text-gray-200"><span class="text-xs font-bold text-gray-400 uppercase mr-1">In this verse</span>${glEsc(a.meaning)}</p>` : ''}
        </div>
        ${more}
        ${parses.length ? parses.map(p => parseCard(p, a)).join('') : `<p class="text-gray-500 italic">The word could not be analysed automatically.
            <a class="text-orange-600 hover:underline" href="${SKD_URL}#w=${encodeURIComponent(a.slp || devaToSlpGL(deva || a.sanskrit || ''))}" target="_blank" rel="noopener">Try the Sanskrit Dictionary ↗</a></p>`}${credit}`;
}

/* ---------------- reference modules ---------------- */
const sutraIn = (s, a, p, lo, hi) => s.a == a && s.p == p && +s.n >= lo && +s.n <= hi;
function createListButton(mainText, subText, onClick) {
    const btn = document.createElement('button');
    btn.className = 'text-left p-2 rounded border border-gray-200 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-blue-900 transition flex items-center justify-between gap-2';
    btn.innerHTML = `<span class="devanagari text-lg leading-none text-gray-800 dark:text-gray-200">${mainText}</span><span class="text-xs font-bold text-blue-600 dark:text-blue-300">${subText}</span>`;
    btn.onclick = onClick;
    return btn;
}
const sutraNo = s => `${s.a}.${s.p}.${s.n}`;
function renderSutraList(title, filter) {
    setupFullWidthLayout(); setHeader(title);
    const box = $g('grammar-chips'), panel = $g('grammar-details');
    box.className = 'grid grid-cols-1 md:grid-cols-3 gap-2 max-h-[220px] overflow-y-auto pr-2 mb-4 border-b border-gray-200 dark:border-gray-700 pb-4';
    box.innerHTML = '';
    const list = DB_SUTRAS.filter(filter);
    if (!list.length) { box.innerHTML = '<p class="text-gray-500 p-4 italic text-sm">No sūtras found.</p>'; panel.innerHTML = ''; return; }
    list.forEach(s => box.appendChild(createListButton(s.s, sutraNo(s), () => showSutraDetails(s))));
    panel.innerHTML = `<p class="text-gray-500 italic mt-10 text-center">${list.length} sūtras. Select one above.</p>`;
}
function showSutraDetails(s) {
    $g('grammar-details').innerHTML = `<div class="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
        <div class="border-b border-gray-200 dark:border-gray-700 pb-4 mb-4">
            <span class="text-sm font-mono text-gray-500 uppercase tracking-wider">Sūtra ${sutraNo(s)}${s.type ? ' • ' + glEsc(String(s.type).replace(/\$/g, ' ')) : ''}</span>
            <h3 class="text-4xl font-bold text-orange-600 devanagari my-3">${s.s}</h3>
            <p class="text-xl text-gray-600 dark:text-gray-300">${s.e || ''}</p></div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div><h4 class="text-sm font-bold uppercase text-gray-400 mb-2">Meaning</h4><p class="text-gray-900 dark:text-gray-100 leading-relaxed text-lg">${s.desc_en || 'Translation not available.'}</p></div>
            <div class="space-y-4">${s.ss ? `<div><h4 class="text-sm font-bold uppercase text-gray-400 mb-1">Padaccheda</h4><p class="devanagari text-2xl">${s.ss}</p></div>` : ''}
                ${s.an ? `<div><h4 class="text-sm font-bold uppercase text-gray-400 mb-1">Anuvṛtti</h4><p class="devanagari text-lg text-gray-600 dark:text-gray-400">${s.an}</p></div>` : ''}
                <a class="inline-block text-sm text-blue-600 dark:text-blue-400 hover:underline" href="${COMMENTARY_URL}${s.a}${s.p}${String(s.n).padStart(3, '0')}.html" target="_blank" rel="noopener">Read the commentaries ↗</a></div>
        </div></div>`;
}
function renderDefinitions() { renderSutraList('Pāṇinian definitions (संज्ञा)', s => s.type && String(s.type).includes('संज्ञा')); }
function renderSandhi(sub) {
    const T = { ac: ['Ac sandhi (vowels) · 6.1.72–6.1.128', s => sutraIn(s, 6, 1, 72, 128)],
        vyanjan: ['Hal sandhi (consonants) · 8.2–8.4', s => s.a == 8 && [2, 3, 4].includes(+s.p) && !sutraIn(s, 8, 3, 15, 48)],
        visarga: ['Visarga sandhi · 8.3.15–8.3.48', s => sutraIn(s, 8, 3, 15, 48)] };
    const [t, f] = T[sub] || T.ac; renderSutraList(t, f);
}
function renderKarak(sub) {
    const T = { prathama: ['Prathamā (nominative) · 2.3.46', s => sutraIn(s, 2, 3, 46, 46)], dvitiya: ['Dvitīyā (accusative) · 2.3.2–12', s => sutraIn(s, 2, 3, 2, 12)],
        tritiya: ['Tṛtīyā (instrumental) · 2.3.18–27', s => sutraIn(s, 2, 3, 18, 27)], chaturthi: ['Caturthī (dative) · 2.3.13–17', s => sutraIn(s, 2, 3, 13, 17)],
        panchami: ['Pañcamī (ablative) · 2.3.28–35', s => sutraIn(s, 2, 3, 28, 35)], shasthi: ['Ṣaṣṭhī (genitive) · 2.3.50–73', s => sutraIn(s, 2, 3, 50, 73)],
        saptami: ['Saptamī (locative) · 2.3.36–45', s => sutraIn(s, 2, 3, 36, 45)], sambodhana: ['Sambodhana (vocative) · 2.3.47–49', s => sutraIn(s, 2, 3, 47, 49)] };
    const [t, f] = T[sub] || ['Kārakas · 1.4.23–55 and vibhaktis · 2.3', s => sutraIn(s, 1, 4, 23, 55) || (s.a == 2 && s.p == 3)];
    renderSutraList(t, f);
}
function renderSamas(sub) {
    const T = { avyayibhava: ['Avyayībhāva · 2.1.5–21', s => sutraIn(s, 2, 1, 5, 21)],
        tatpurusha: ['Tatpuruṣa · 2.1.22–2.2.22', s => sutraIn(s, 2, 1, 22, 72) || sutraIn(s, 2, 2, 1, 22)],
        karmadharaya: ['Karmadhāraya · 1.2.42, 2.1.57–72', s => sutraIn(s, 1, 2, 42, 42) || sutraIn(s, 2, 1, 57, 72)],
        dvigu: ['Dvigu · 2.1.23, 2.1.51–52, 2.4.1', s => sutraIn(s, 2, 1, 23, 23) || sutraIn(s, 2, 1, 51, 52) || sutraIn(s, 2, 4, 1, 1)],
        bahuvrihi: ['Bahuvrīhi · 2.2.23–28', s => sutraIn(s, 2, 2, 23, 28)], dvandva: ['Dvandva · 2.2.29–38', s => sutraIn(s, 2, 2, 29, 38)] };
    const [t, f] = T[sub] || ['Samāsa · 2.1–2.2', s => s.a == 2 && (s.p == 1 || s.p == 2)]; renderSutraList(t, f);
}
function renderPratyaya(sub) {
    const T = { stree: ['Strī pratyayas · 4.1.3–81', s => sutraIn(s, 4, 1, 3, 81)],
        kridant: ['Kṛt pratyayas · 3.1.91–3.4.117', s => sutraIn(s, 3, 1, 91, 150) || (s.a == 3 && [2, 3, 4].includes(+s.p))],
        taddhita: ['Taddhita pratyayas · 4.1.76–5.4', s => sutraIn(s, 4, 1, 76, 200) || (s.a == 4 && +s.p > 1) || s.a == 5] };
    const [t, f] = T[sub] || ['Pratyayas · 3.1.1–', s => sutraIn(s, 3, 1, 1, 90)]; renderSutraList(t, f);
}

function renderConjugation(sub) {
    setupFullWidthLayout();
    const box = $g('grammar-chips'), panel = $g('grammar-details');
    const gana = sub ? String(sub).split('-')[0] : '1';
    setHeader(`Conjugation · gaṇa ${gana}`);
    const roots = DB_ROOTS.filter(r => r.gana == gana);
    box.className = 'flex flex-wrap gap-2 max-h-[160px] overflow-y-auto pr-2 mb-4 border-b border-gray-200 dark:border-gray-700 pb-4';
    box.innerHTML = roots.length ? '' : `<p class="text-gray-500 p-4">No roots found for gaṇa ${glEsc(gana)}.</p>`;
    roots.forEach(root => {
        const b = document.createElement('button');
        b.className = 'px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded border border-green-300 dark:border-green-700 hover:bg-green-200 transition flex items-center gap-2';
        b.innerHTML = `<span class="devanagari font-bold">${root.dhatu}</span> <span class="text-xs opacity-75">${root.code || root.baseindex}</span>`;
        b.onclick = () => showConjugationTable(root);
        box.appendChild(b);
    });
    panel.innerHTML = '<p class="text-gray-500 italic mt-10 text-center">Select a root.</p>';
}
function showConjugationTable(root) {
    const panel = $g('grammar-details'), key = root.code || root.baseindex, F = DB_VERB_ACTIVE[key];
    if (!F) { panel.innerHTML = `<p class="text-red-500 text-center mt-10">No forms for ${glEsc(key)}.</p>`; return; }
    const grid = (title, str) => !str ? '' : `<div class="mb-4 bg-white dark:bg-gray-800 p-3 rounded shadow-sm border border-gray-200 dark:border-gray-700"><h4 class="text-sm font-bold uppercase text-blue-600 dark:text-blue-400 mb-2">${title}</h4>
        <div class="grid grid-cols-3 gap-px bg-gray-200 dark:bg-gray-700 rounded overflow-hidden">${['Sg', 'Du', 'Pl'].map(h => `<div class="bg-gray-50 dark:bg-gray-900 p-1 text-xs text-center text-gray-500">${h}</div>`).join('')}
        ${str.split(';').map(w => `<div class="bg-white dark:bg-gray-800 p-2 text-center devanagari text-lg">${w}</div>`).join('')}</div></div>`;
    panel.innerHTML = `<div class="flex flex-wrap justify-between items-end border-b-2 border-green-500 pb-3 mb-4 gap-2"><div><h3 class="text-5xl font-bold devanagari">√${root.dhatu}</h3><p class="text-lg text-gray-600 dark:text-gray-300">${root.artha_english || root.artha || ''}</p></div>
        <div class="flex gap-2 text-sm font-bold uppercase text-gray-400"><span class="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">Gaṇa ${root.gana}</span><span class="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">Pada ${root.pada}</span></div></div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 overflow-y-auto max-h-[60vh] pr-2">${grid('लट् · present', F.plat || F.alat)}${grid('लङ् · imperfect', F.plang || F.alang)}${grid('लृट् · future', F.plrut || F.alrut)}${grid('लोट् · imperative', F.plot || F.alot)}
        ${grid('विधिलिङ् · optative', F.pvidhiling || F.avidhiling)}${grid('लिट् · perfect', F.plit || F.alit)}${grid('लुट् · periphrastic future', F.plut || F.alut)}${grid('लुङ् · aorist', F.plung || F.alung)}${grid('आशीर्लिङ् · benedictive', F.pashirling || F.aashirling)}${grid('लृङ् · conditional', F.plrung || F.alrung)}</div>`;
}
function renderDeclension(sub) {
    setupFullWidthLayout();
    const box = $g('grammar-chips'), panel = $g('grammar-details');
    const halanta = sub === 'consonant';
    setHeader(halanta ? 'Declension · consonant stems (हलन्त)' : sub === 'vowel' ? 'Declension · vowel stems (अजन्त)' : 'Declension (शब्दरूप)');
    const nouns = DB_NOUNS.filter(n => !sub || (n.word.trim().endsWith('्') === halanta)).sort((a, b) => a.word.localeCompare(b.word, 'sa'));
    box.className = 'flex flex-wrap gap-2 max-h-[160px] overflow-y-auto pr-2 mb-4 border-b border-gray-200 dark:border-gray-700 pb-4';
    box.innerHTML = '';
    const frag = document.createDocumentFragment();
    nouns.forEach(n => {
        const b = document.createElement('button');
        const c = n.linga === 'P' ? 'bg-blue-100 text-blue-900 dark:bg-blue-900 dark:text-blue-100' : n.linga === 'S' ? 'bg-pink-100 text-pink-900 dark:bg-pink-900 dark:text-pink-100' : 'bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100';
        b.className = `px-3 py-1 rounded border hover:opacity-80 transition flex items-center gap-2 ${c}`;
        b.innerHTML = `<span class="devanagari font-bold">${n.word}</span> <span class="text-xs opacity-75">(${n.linga})</span>`;
        b.onclick = () => showDeclensionTable(n);
        frag.appendChild(b);
    });
    box.appendChild(frag);
    panel.innerHTML = `<p class="text-gray-500 italic mt-10 text-center">${nouns.length} stems. Select one above.</p>`;
}
function showDeclensionTable(n) {
    const panel = $g('grammar-details');
    if (!n.forms) { panel.innerHTML = '<p class="text-red-500 text-center">No forms available.</p>'; return; }
    const f = n.forms.split(';'), cases = ['प्रथमा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पञ्चमी', 'षष्ठी', 'सप्तमी', 'सम्बोधनम्'];
    const border = { P: 'border-blue-500', S: 'border-pink-500', N: 'border-amber-500' }[n.linga] || 'border-gray-500';
    panel.innerHTML = `<div class="flex justify-between items-end border-b-2 ${border} pb-3 mb-4"><div class="flex items-baseline gap-3"><h3 class="text-5xl font-bold devanagari">${n.word}</h3><span class="text-xl text-gray-500 font-mono">${n.linga}</span></div><div class="text-sm font-bold uppercase text-gray-500">${n.artha || ''}</div></div>
        <div class="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden grid grid-cols-[110px_1fr_1fr_1fr]">
        ${['विभक्तिः', 'एकवचनम्', 'द्विवचनम्', 'बहुवचनम्'].map(h => `<div class="bg-gray-100 dark:bg-gray-800 p-2 text-xs font-bold text-gray-500 text-center devanagari">${h}</div>`).join('')}
        ${cases.map((c, i) => `<div class="p-2 text-sm font-bold text-gray-500 bg-gray-50 dark:bg-gray-900 devanagari border-t border-gray-200 dark:border-gray-700">${c}</div>${[0, 1, 2].map(j => `<div class="p-2 text-center devanagari text-lg border-t border-gray-200 dark:border-gray-700">${f[i * 3 + j] || '-'}</div>`).join('')}`).join('')}</div>
        <p class="mt-3 text-sm"><a class="text-indigo-600 dark:text-indigo-400 hover:underline" target="_blank" rel="noopener" href="${CALC_URL}#dict/sa/${encodeURIComponent(n.word)}">Look it up in Calculator+ ↗</a></p>`;
}

// the Grammar Reference modal (js/app.js) uses the tables too: load them before it opens
document.addEventListener('DOMContentLoaded', () => {
    const orig = window.openReferenceModal;
    if (typeof orig === 'function') window.openReferenceModal = (...args) => loadGrammarFiles('reference').then(() => orig(...args)).catch(e => alert(e.message));
});

/* ---------------- links into the app: #2.47 opens verse 2.47, #2.47/grammar also opens its Grammar Lab ---------------- */
function openFromHash() {
    const m = /^#(\d{1,2})[.:](\d{1,3})(\/grammar)?$/.exec(location.hash || '');
    if (!m || typeof jumpToVerse !== 'function') return;
    const key = `${+m[1]}:${+m[2]}`;
    jumpToVerse(String(+m[1]), key);
    if (m[3]) setTimeout(() => openGrammarModule(key, 'padaccheda'), 400);
}
if (window.DATA_READY) window.DATA_READY.then(() => setTimeout(openFromHash, 300));
window.addEventListener('hashchange', openFromHash);
