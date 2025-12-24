// --- GRAMMAR LAB MANAGER (Fixed & Complete) ---

let grammarModal;
let currentGrammarData = null;
let isAnvayaMode = false; 
let isSanskritMode = false; 

/**
 * MAIN ROUTER
 */
function openGrammarModule(verseNum, category, subCategory = null) {
    console.log(`Opening Module: ${category} > ${subCategory} (Verse ${verseNum})`);

    // 1. Open Modal
    openGrammarModal(verseNum);
    
    // 2. Set Module State (Prevents resetting to Padaccheda on re-renders)
    const modal = document.getElementById('grammar-modal');
    modal.classList.add('module-active');

    // 3. Route
    try {
        if (category === 'definitions') {
            renderDefinitions();
        } else if (category === 'conjugation') {
            renderConjugation(subCategory);
        } else if (category === 'declension') {
            renderDeclension(subCategory);
        } else if (category === 'sandhi') {
            renderSandhi(subCategory);
        } else if (category === 'karak') {
            renderKarak(subCategory);
        } else if (category === 'samas') {
            renderSamas(subCategory);
        } else if (category === 'pratyaya') {
            renderPratyaya(subCategory);
        } else if (category === 'padaccheda') {
            modal.classList.remove('module-active');
            resetToVerseView(verseNum);
        }
    } catch (e) {
        console.error("Error in Grammar Router:", e);
        // Fallback: Show error in the panel
        const chips = document.getElementById('grammar-chips');
        if(chips) chips.innerHTML = `<p class="text-red-500 p-4">Error loading module: ${e.message}</p>`;
    }
}

// --- VIEW 1: DEFINITIONS ---
function renderDefinitions() {
    setupFullWidthLayout();
    setHeader("PĀṆINIAN DEFINITIONS", "Back to Verse");

    const chipContainer = document.getElementById('grammar-chips');
    const detailsPanel = document.getElementById('grammar-details');

    if (typeof DB_SUTRAS === 'undefined') {
        chipContainer.innerHTML = '<p class="text-red-500 p-4">Sutra Database not loaded.</p>';
        return;
    }

    chipContainer.className = "grid grid-cols-1 md:grid-cols-3 gap-2 h-[200px] overflow-y-auto pr-2 mb-4 border-b border-gray-200 dark:border-gray-700 pb-4";
    chipContainer.innerHTML = '';
    
    const definitions = DB_SUTRAS.filter(s => s.type && s.type.includes('संज्ञा'));
    
    definitions.forEach(sutra => {
        const btn = createListButton(sutra.s, sutra.i, () => showSutraDetails(sutra));
        chipContainer.appendChild(btn);
    });

    detailsPanel.innerHTML = '<p class="text-gray-500 italic mt-10 text-center">Select a Definition from the list above.</p>';
}

// --- VIEW 2: CONJUGATION ---
function renderConjugation(subCategory) {
    setupFullWidthLayout();
    const ganaNum = subCategory ? subCategory.split('-')[0] : '1';
    setHeader(`CONJUGATION (GANA ${ganaNum})`, "Back to Verse");

    const chipContainer = document.getElementById('grammar-chips');
    const detailsPanel = document.getElementById('grammar-details');

    if (typeof DB_ROOTS === 'undefined' || typeof DB_VERB_ACTIVE === 'undefined') {
        chipContainer.innerHTML = '<p class="text-red-500 p-4">Grammar Databases not loaded.</p>';
        return;
    }

    const roots = DB_ROOTS.filter(r => r.gana == ganaNum); // Loose equality for string/num
    
    chipContainer.className = "flex flex-wrap gap-2 max-h-[150px] overflow-y-auto pr-2 mb-4 border-b border-gray-200 dark:border-gray-700 pb-4";
    chipContainer.innerHTML = '';
    
    roots.forEach(root => {
        const btn = document.createElement('button');
        btn.className = "px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded border border-green-300 dark:border-green-700 hover:bg-green-200 dark:hover:bg-green-800 transition flex items-center gap-2";
        btn.innerHTML = `<span class="devanagari font-bold">${root.dhatu}</span> <span class="text-xs opacity-75">${root.code || root.baseindex}</span>`;
        btn.onclick = () => showConjugationTable(root);
        chipContainer.appendChild(btn);
    });

    detailsPanel.innerHTML = '<p class="text-gray-500 italic mt-10 text-center">Select a Root to view conjugation tables.</p>';
}

function showConjugationTable(root) {
    const detailsPanel = document.getElementById('grammar-details');
    const key = root.code || root.baseindex;
    const activeForms = DB_VERB_ACTIVE ? DB_VERB_ACTIVE[key] : null;

    if (!activeForms) {
        detailsPanel.innerHTML = `<div class="text-center mt-10"><p class="text-red-500 font-bold">Data not found for ${key}</p></div>`;
        return;
    }

    const renderGrid = (title, dataString) => {
        if (!dataString) return '';
        const words = dataString.split(';'); 
        return `
            <div class="mb-6 bg-white dark:bg-gray-800 p-4 rounded shadow-sm border border-gray-200 dark:border-gray-700 break-inside-avoid">
                <h4 class="text-sm font-bold uppercase text-blue-600 dark:text-blue-400 mb-3 border-b border-gray-200 dark:border-gray-700 pb-1">${title}</h4>
                <div class="grid grid-cols-3 gap-px bg-gray-200 dark:bg-gray-700 rounded overflow-hidden">
                    ${['Sg', 'Du', 'Pl'].map(h => `<div class="bg-gray-50 dark:bg-gray-900 p-1 text-xs text-center text-gray-500">${h}</div>`).join('')}
                    ${words.map(w => `<div class="bg-white dark:bg-gray-800 p-2 text-center devanagari text-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 transition flex items-center justify-center min-h-[2.5rem]">${w}</div>`).join('')}
                </div>
            </div>
        `;
    };

    detailsPanel.innerHTML = `
        <div class="flex flex-col md:flex-row justify-between items-start md:items-end border-b-2 border-green-500 pb-4 mb-6">
            <div>
                <h3 class="text-5xl font-bold text-gray-800 dark:text-white devanagari">√${root.dhatu}</h3>
                <p class="text-lg text-gray-600 dark:text-gray-300 mt-1">${root.artha_english || root.artha}</p>
            </div>
            <div class="flex gap-3 text-sm font-bold uppercase text-gray-400">
                <span class="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">Gana: ${root.gana}</span>
                <span class="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">Pada: ${root.pada}</span>
            </div>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 overflow-y-auto max-h-[65vh] pr-2 pb-10">
            ${renderGrid("Lat (Present)", activeForms.plat || activeForms.alat)}
            ${renderGrid("Lang (Imperfect)", activeForms.plang || activeForms.alang)}
            ${renderGrid("Lrt (Future)", activeForms.plrut || activeForms.alrut)}
            ${renderGrid("Lot (Imperative)", activeForms.plot || activeForms.alot)}
            ${renderGrid("Vidhi Ling", activeForms.pvidhiling || activeForms.avidhiling)}
            ${renderGrid("Lit (Perfect)", activeForms.plit || activeForms.alit)}
            ${renderGrid("Lut (Periphrastic)", activeForms.plut || activeForms.alut)}
            ${renderGrid("Lung (Aorist)", activeForms.plung || activeForms.alung)}
            ${renderGrid("Ashir (Benedictive)", activeForms.pashirling || activeForms.aashirling)}
            ${renderGrid("Lrung (Conditional)", activeForms.plrung || activeForms.alrung)}
        </div>
    `;
}

// --- VIEW 3: DECLENSION ---
// --- VIEW 3: DECLENSION (Nouns) ---
function renderDeclension(subCategory) {
    const chipContainer = document.getElementById('grammar-chips');
    const detailsPanel = document.getElementById('grammar-details');
    const headerTitle = chipContainer.previousElementSibling;

    setupFullWidthLayout();
    
    // 1. Determine Title & Filter
    let title = "DECLENSION (SHABDRUP)";
    
    // Helper: Check if word ends in Virama (Halanta)
    const isHalanta = (word) => word.trim().endsWith('्');

    let filterFunc = null;
    
    if (subCategory === 'consonant') {
        title += " - CONSONANT ENDING (HALANTA)";
        filterFunc = n => isHalanta(n.word);
    } else if (subCategory === 'vowel') {
        title += " - VOWEL ENDING (AJANTA)";
        filterFunc = n => !isHalanta(n.word);
    } else {
        // Default: Show all if no specific category selected
        filterFunc = n => true; 
    }

    headerTitle.innerHTML = `
        <div class="flex justify-between items-center w-full">
            <span>${title}</span>
            <button onclick="resetToVerseView('${currentGrammarData ? getVerseKey(currentGrammarData) : '1:1'}')" class="text-xs bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded hover:bg-gray-300 transition">
                Back to Verse
            </button>
        </div>
    `;

    if (typeof DB_NOUNS === 'undefined') {
        chipContainer.innerHTML = '<p class="text-red-500 p-4">Noun Database not loaded.</p>';
        return;
    }

    // 2. Apply Filter & Sort
    const nouns = DB_NOUNS.filter(filterFunc).sort((a, b) => a.word.localeCompare(b.word, 'sa'));
    
    chipContainer.className = "flex flex-wrap gap-2 max-h-[150px] overflow-y-auto pr-2 mb-4 border-b border-gray-200 dark:border-gray-700 pb-4";
    chipContainer.innerHTML = '';
    
    if (nouns.length === 0) {
        chipContainer.innerHTML = '<p class="text-gray-500 italic p-2">No nouns found for this category.</p>';
    }
    
    // 3. Render Buttons
    nouns.forEach(noun => {
        const btn = document.createElement('button');
        
        // Color Coding (P=Blue, S=Pink, N=Orange)
        let colorClass = "bg-gray-100 text-gray-800";
        if (noun.linga === 'P') colorClass = "bg-blue-100 text-blue-900 border-blue-200 dark:bg-blue-900 dark:text-blue-100";
        if (noun.linga === 'S') colorClass = "bg-pink-100 text-pink-900 border-pink-200 dark:bg-pink-900 dark:text-pink-100";
        if (noun.linga === 'N') colorClass = "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-900 dark:text-amber-100";

        btn.className = `px-3 py-1 rounded border hover:opacity-80 transition flex items-center gap-2 ${colorClass}`;
        btn.innerHTML = `<span class="devanagari font-bold">${noun.word}</span> <span class="text-xs opacity-75">(${noun.linga})</span>`;
        
        btn.onclick = () => showDeclensionTable(noun);
        chipContainer.appendChild(btn);
    });

    detailsPanel.innerHTML = '<p class="text-gray-500 italic mt-10 text-center">Select a Noun from the list above.</p>';
}
function showDeclensionTable(noun) {
    const detailsPanel = document.getElementById('grammar-details');
    if (!noun.forms) {
        detailsPanel.innerHTML = `<p class="text-red-500 text-center">No forms available.</p>`;
        return;
    }
    const forms = noun.forms.split(';');
    const cases = ["Prathama", "Dvitiya", "Tritiya", "Chaturthi", "Panchami", "Shasthi", "Saptami", "Sambodhana"];
    let borderColor = noun.linga === 'P' ? "border-blue-500" : noun.linga === 'S' ? "border-pink-500" : "border-amber-500";

    let rowsHTML = '';
    for (let i = 0; i < 8; i++) {
        const start = i * 3;
        rowsHTML += `
            <div class="contents hover:bg-blue-50 dark:hover:bg-gray-800 transition">
                <div class="p-3 text-xs font-bold uppercase text-gray-500 border-b border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 flex items-center">${cases[i]}</div>
                <div class="p-3 border-b border-gray-200 dark:border-gray-700 devanagari text-lg text-center">${forms[start] || '-'}</div>
                <div class="p-3 border-b border-gray-200 dark:border-gray-700 devanagari text-lg text-center bg-gray-50/50 dark:bg-gray-800/50">${forms[start+1] || '-'}</div>
                <div class="p-3 border-b border-gray-200 dark:border-gray-700 devanagari text-lg text-center">${forms[start+2] || '-'}</div>
            </div>
        `;
    }

    detailsPanel.innerHTML = `
        <div class="flex justify-between items-end border-b-2 ${borderColor} pb-4 mb-6">
            <div class="flex items-baseline gap-3">
                <h3 class="text-5xl font-bold text-gray-800 dark:text-white devanagari">${noun.word}</h3>
                <span class="text-xl text-gray-500 font-mono">${noun.linga}</span>
            </div>
            <div class="text-sm text-gray-500 uppercase tracking-wider">${noun.artha || ''}</div>
        </div>
        <div class="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden shadow-sm grid grid-cols-[100px_1fr_1fr_1fr]">
            <div class="bg-gray-100 dark:bg-gray-800 p-2 text-xs font-bold text-gray-500 border-b border-r dark:border-gray-700">Vibhakti</div>
            <div class="bg-gray-100 dark:bg-gray-800 p-2 text-xs font-bold text-center text-gray-500 border-b dark:border-gray-700">Ekavacana</div>
            <div class="bg-gray-100 dark:bg-gray-800 p-2 text-xs font-bold text-center text-gray-500 border-b dark:border-gray-700">Dvivacana</div>
            <div class="bg-gray-100 dark:bg-gray-800 p-2 text-xs font-bold text-center text-gray-500 border-b dark:border-gray-700">Bahuvacana</div>
            ${rowsHTML}
        </div>
    `;
}

// --- VIEW 4: SANDHI ---
function renderSandhi(subCategory) {
    setupFullWidthLayout();
    let title = "SANDHI RULES";
    let filterFunc = s => s.a == '6' && s.p == '1';

    if (subCategory === 'ac') { title = "AC SANDHI (VOWELS)"; filterFunc = s => s.a == '6' && s.p == '1'; }
    else if (subCategory === 'vyanjan') { title = "HAL SANDHI"; filterFunc = s => s.a == '8' && ['2','3','4'].includes(String(s.p)); }
    else if (subCategory === 'visarga') { title = "VISARGA SANDHI"; filterFunc = s => s.a == '8' && s.p == '3'; }

    setHeader(title, "Back to Verse");
    renderSutraList(filterFunc);
}

// --- VIEW 5: KARAK (Syntax/Case) ---
function renderKarak(subCategory) {
    setupFullWidthLayout();
    let title = "KARAK & VIBHAKTI";
    let filterFunc = s => s.a == '1' && s.p == '4'; // Default to Karaka definitions

    if (subCategory === 'prathama') { title = "PRATHAMA (Nom)"; filterFunc = s => s.a == '2' && s.p == '3' && parseInt(s.n) >= 46; }
    else if (subCategory === 'dvitiya') { title = "DVITIYA (Acc)"; filterFunc = s => s.a == '2' && s.p == '3' && parseInt(s.n) >= 2 && parseInt(s.n) <= 17; }
    else if (subCategory === 'tritiya') { title = "TRITIYA (Instr)"; filterFunc = s => s.a == '2' && s.p == '3' && parseInt(s.n) >= 18 && parseInt(s.n) <= 35; }
    else if (subCategory === 'chaturthi') { title = "CHATURTHI (Dat)"; filterFunc = s => s.a == '2' && s.p == '3' && parseInt(s.n) >= 13; }
    
    // Fallback: if just 'karak' clicked or 'main'
    if (!subCategory || subCategory === 'main') {
        filterFunc = s => s.a == '1' && s.p == '4';
    }

    setHeader(title, "Back to Verse");
    renderSutraList(filterFunc);
}

// --- VIEW 6: SAMAS (Compounds) ---
function renderSamas(subCategory) {
    setupFullWidthLayout();
    let title = "SAMAS (COMPOUNDS)";
    let filterFunc = s => s.a == '2' && (s.p == '1' || s.p == '2');

    if (subCategory === 'avyayibhava') { title = "AVYAYIBHAVA"; filterFunc = s => s.a == '2' && s.p == '1' && parseInt(s.n) >= 5; }
    else if (subCategory === 'tatpurusha') { title = "TATPURUSHA"; filterFunc = s => (s.a == '2' && s.p == '1' && parseInt(s.n) >= 22) || (s.a == '2' && s.p == '2'); }
    else if (subCategory === 'bahuvrihi') { title = "BAHUVRIHI"; filterFunc = s => s.a == '2' && s.p == '2' && parseInt(s.n) >= 23; }
    else if (subCategory === 'dvandva') { title = "DVANDVA"; filterFunc = s => s.a == '2' && s.p == '2' && parseInt(s.n) >= 29; }

    setHeader(title, "Back to Verse");
    renderSutraList(filterFunc);
}

// --- VIEW 7: PRATYAYA (Affixes) ---
function renderPratyaya(subCategory) {
    setupFullWidthLayout();
    let title = "PRATYAYA (AFFIXES)";
    let filterFunc = s => s.a == '3' && s.p == '1';

    if (subCategory === 'stree') { 
        title = "STRI PRATYAYA"; 
        filterFunc = s => s.a == '4' && s.p == '1' && parseInt(s.n) >= 3 && parseInt(s.n) <= 81; 
    }
    else if (subCategory === 'kridant') { 
        title = "KRIDANTA"; 
        filterFunc = s => s.a == '3' && (s.p == '1' || s.p == '2' || s.p == '3' || s.p == '4'); 
    }
    else if (subCategory === 'taddhita') { 
        title = "TADDHITA"; 
        filterFunc = s => (s.a == '4' && s.p != '1') || s.a == '5'; 
    }

    setHeader(title, "Back to Verse");
    renderSutraList(filterFunc);
}

// --- HELPER: Generic Sutra List Renderer ---
function renderSutraList(filterFunc) {
    const chipContainer = document.getElementById('grammar-chips');
    const detailsPanel = document.getElementById('grammar-details');
    
    if (typeof DB_SUTRAS === 'undefined') {
        chipContainer.innerHTML = '<p class="text-red-500 p-4">Sutra Database not loaded.</p>';
        return;
    }

    chipContainer.className = "flex flex-col gap-2 h-[200px] overflow-y-auto pr-2 mb-4 border-b border-gray-200 dark:border-gray-700 pb-4";
    chipContainer.innerHTML = '';

    const sutras = DB_SUTRAS.filter(filterFunc);
    
    if (sutras.length === 0) {
        chipContainer.innerHTML = '<p class="text-gray-500 p-4 italic text-sm">No specific sutras found for this category in the current dataset.</p>';
        detailsPanel.innerHTML = '';
        return;
    }

    sutras.forEach(s => {
        const btn = createListButton(s.s, s.i, () => showSutraDetails(s));
        chipContainer.appendChild(btn);
    });

    detailsPanel.innerHTML = '<p class="text-gray-500 italic mt-10 text-center">Select a Rule from the list to view details.</p>';
}

// --- DETAILS & HELPERS ---
function showSutraDetails(sutra, backAction = null) {
    const detailsPanel = document.getElementById('grammar-details');
    let backBtnHTML = '';
    if (backAction) backBtnHTML = `<button onclick="${backAction}" class="mb-4 text-sm text-blue-600 hover:underline">← Back</button>`;

    detailsPanel.innerHTML = `
        ${backBtnHTML}
        <div class="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div class="border-b border-gray-200 dark:border-gray-700 pb-4 mb-4">
                <span class="text-sm font-mono text-gray-500 uppercase tracking-wider">Sutra ${sutra.i}</span>
                <h3 class="text-4xl font-bold text-orange-600 devanagari my-3">${sutra.s}</h3>
                <p class="text-xl text-gray-600 dark:text-gray-300 iast">${sutra.e || ''}</p>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                    <h4 class="text-sm font-bold uppercase text-gray-400 mb-2">Meaning</h4>
                    <p class="text-gray-900 dark:text-gray-100 leading-relaxed text-lg">${sutra.desc_en || 'Translation not available.'}</p>
                </div>
                <div class="space-y-4">
                    ${sutra.ss ? `<div><h4 class="text-sm font-bold uppercase text-gray-400 mb-1">Padaccheda</h4><p class="devanagari text-2xl text-gray-800 dark:text-gray-200">${sutra.ss}</p></div>` : ''}
                    ${sutra.an ? `<div><h4 class="text-sm font-bold uppercase text-gray-400 mb-1">Anuvritti</h4><p class="devanagari text-lg text-gray-600 dark:text-gray-400">${sutra.an}</p></div>` : ''}
                </div>
            </div>
        </div>
    `;
}

function showPratyaharaDetails(p, subContext) {
    const detailsPanel = document.getElementById('grammar-details');
    const isSimple = p.list.length < 60 && p.list.includes(',');
    let content = isSimple 
        ? `<div class="flex flex-wrap gap-3">${p.list.split(',').map(l => `<span class="w-10 h-10 flex items-center justify-center bg-white dark:bg-gray-800 rounded-full shadow-sm border border-gray-200 dark:border-gray-700 text-xl devanagari text-gray-800 dark:text-gray-200">${l.trim()}</span>`).join('')}</div>`
        : `<p class="text-lg text-gray-700 dark:text-gray-300 leading-relaxed border-l-4 border-purple-400 pl-4 italic">${p.list}</p>`;

    detailsPanel.innerHTML = `
        <button onclick="renderSandhi('${subContext}')" class="mb-4 text-sm text-blue-600 hover:underline">← Back to Rules</button>
        <div class="bg-purple-50 dark:bg-purple-900/20 p-6 rounded-lg border border-purple-200 dark:border-purple-800 mb-6">
            <div class="border-b border-purple-200 dark:border-purple-800 pb-4 mb-4 flex justify-between items-end">
                <div>
                    <span class="text-sm font-mono text-purple-500 uppercase tracking-wider">Pratyahara</span>
                    <h3 class="text-6xl font-bold text-purple-700 dark:text-purple-300 devanagari mt-2">${p.name}</h3>
                </div>
                <div class="text-right"><span class="text-xs text-gray-400 block">Formed by Sutra</span><span class="text-lg font-mono text-gray-600 dark:text-gray-300">${p.sutranum}</span></div>
            </div>
            <div class="mb-6"><h4 class="text-sm font-bold uppercase text-gray-400 mb-3">Content (Varṇāḥ)</h4>${content}</div>
            <div><h4 class="text-sm font-bold uppercase text-gray-400 mb-2">Sutra Source</h4><p class="text-gray-800 dark:text-gray-200 text-lg font-mono bg-white dark:bg-gray-800 p-3 rounded border border-purple-100 dark:border-purple-900/50">${p.sutra}</p></div>
        </div>
    `;
}

// --- UTILS ---
function setHeader(title, backText) {
    const headerTitle = document.getElementById('grammar-chips').previousElementSibling;
    headerTitle.innerHTML = `<div class="flex justify-between items-center w-full"><span>${title}</span><button onclick="resetToVerseView('${currentGrammarData ? getVerseKey(currentGrammarData) : '1:1'}')" class="text-xs bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded hover:bg-gray-300 transition">${backText}</button></div>`;
}
function createListButton(mainText, subText, onClick) {
    const btn = document.createElement('button');
    btn.className = "text-left p-2 rounded border border-gray-200 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-blue-900 transition group flex items-center justify-between";
    btn.innerHTML = `<span class="devanagari text-lg leading-none text-gray-800 dark:text-gray-200">${mainText}</span><span class="text-xs font-bold text-blue-600 dark:text-blue-300">${subText}</span>`;
    btn.onclick = onClick;
    return btn;
}
function setupFullWidthLayout() {
    const left = document.querySelector('#grammar-modal .md\\:w-2\\/5');
    const right = document.querySelector('#grammar-modal .md\\:w-3\\/5');
    if (left && right) { right.classList.add('hidden'); left.classList.remove('md:w-2/5', 'w-full'); left.classList.add('w-full'); }
}
function setupStandardLayout() {
    const left = document.querySelector('#grammar-modal .w-full.p-6.flex.flex-col');
    const right = document.getElementById('grammar-media-image')?.parentElement;
    if (left && right) { right.classList.remove('hidden'); left.classList.remove('w-full'); left.classList.add('md:w-2/5'); }
    document.getElementById('grammar-chips').className = "flex flex-wrap gap-2";
    document.getElementById('grammar-details').innerHTML = '<p class="text-gray-500 italic mt-10 text-center">Click a word above to see analysis.</p>';
}
function resetToVerseView(verseNum) {
    setupStandardLayout();
    document.getElementById('grammar-modal').classList.remove('module-active'); // Important!
    
    const chipContainer = document.getElementById('grammar-chips');
    chipContainer.previousElementSibling.innerHTML = `
        <div class="flex justify-between items-center w-full">
            <span>WORD ANALYSIS</span>
            <div class="flex gap-2">
                <button id="script-toggle-btn" class="text-xs bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded hover:bg-gray-300 transition">Show Sanskrit</button>
                <button id="anvaya-toggle-btn" class="text-xs bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded hover:bg-gray-300 transition">Show Anvaya</button>
            </div>
        </div>
    `;
    document.getElementById('anvaya-toggle-btn').onclick = toggleAnvayaMode;
    document.getElementById('script-toggle-btn').onclick = toggleScriptMode;
    updateChipView();
}
function getVerseKey(dataObj) { return Object.keys(GRAMMAR_DB).find(key => GRAMMAR_DB[key] === dataObj) || '1:1'; }

// --- STANDARD FUNCTIONS ---
function openGrammarModal(verseNum) {
    currentGrammarData = (typeof GRAMMAR_DB !== 'undefined') ? GRAMMAR_DB[verseNum] : null;
    const modal = document.getElementById('grammar-modal');
    const videoToggle = document.getElementById('grammar-video-toggle');
    const refImage = document.getElementById('grammar-ref-image');

    if (!modal.classList.contains('module-active')) {
        setupStandardLayout();
        updateChipView();
        if (currentGrammarData) {
            if (refImage) refImage.src = currentGrammarData.reference_image || '';
            if (videoToggle) {
                videoToggle.classList.toggle('hidden', !currentGrammarData.reference_video);
                videoToggle.onclick = () => window.open(`https://www.youtube.com/watch?v=${currentGrammarData.reference_video.trim()}`, '_blank');
            }
        }
    }
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}
function closeGrammarModal() {
    document.getElementById('grammar-modal').classList.add('hidden');
    document.getElementById('grammar-modal').classList.remove('flex');
}
function toggleAnvayaMode() { isAnvayaMode = !isAnvayaMode; updateChipView(); }
function toggleScriptMode() { isSanskritMode = !isSanskritMode; updateChipView(); }
function updateChipView() {
    const chipContainer = document.getElementById('grammar-chips');
    if (!chipContainer || !currentGrammarData) return;
    chipContainer.innerHTML = '';
    let wordList = [];
    if (isAnvayaMode) wordList = isSanskritMode ? (currentGrammarData.anvaya_sa || currentGrammarData.anvaya) : (currentGrammarData.anvaya || currentGrammarData.padaccheda);
    else wordList = isSanskritMode ? (currentGrammarData.padaccheda_sa || currentGrammarData.padaccheda) : currentGrammarData.padaccheda;
    if (wordList) {
        wordList.forEach((word, index) => {
            const chip = document.createElement('button');
            const colorClass = isAnvayaMode ? "bg-purple-100 text-purple-800 border-purple-300" : "bg-blue-100 text-blue-800 border-blue-300";
            const fontClass = isSanskritMode ? "devanagari text-lg leading-none" : "text-sm font-medium";
            chip.className = `px-3 py-1 rounded-full border transition ${colorClass} ${fontClass}`;
            chip.textContent = word;
            chip.onclick = () => {
                const iastKeyList = isAnvayaMode ? (currentGrammarData.anvaya || currentGrammarData.padaccheda) : currentGrammarData.padaccheda;
                showWordDetails(iastKeyList[index], currentGrammarData.analysis[iastKeyList[index]], chip);
            };
            chipContainer.appendChild(chip);
        });
    }
}
function showWordDetails(word, info, activeChip) {
    const detailsPanel = document.getElementById('grammar-details');
    const refImage = document.getElementById('grammar-ref-image');
    if (!detailsPanel) return;
    const chips = document.getElementById('grammar-chips').children;
    for (let c of chips) c.classList.remove('shadow-md', 'bg-purple-600', 'bg-blue-600', 'text-white');
    if (activeChip) activeChip.classList.add('shadow-md', isAnvayaMode ? 'bg-purple-600' : 'bg-blue-600', 'text-white');
    if (!info) {
        detailsPanel.innerHTML = `<h3 class="text-xl font-bold text-gray-700 dark:text-gray-300 mb-2">${word}</h3><p class="text-gray-500">No detailed analysis available.</p>`;
        if (currentGrammarData.reference_image && refImage) refImage.src = currentGrammarData.reference_image;
        return;
    }
    detailsPanel.innerHTML = `
        <h3 class="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2 devanagari">${info.sanskrit || word} <span class="text-sm font-normal text-gray-500 font-sans">(${word})</span></h3>
        <div class="grid grid-cols-1 gap-3 text-sm">
            <p class="border-b border-gray-200 dark:border-gray-700 pb-2"><span class="font-semibold text-gray-500 block mb-1">Root</span> <span class="font-mono text-base text-gray-800 dark:text-gray-200">${info.root}</span></p>
            <p><span class="font-semibold text-gray-500">Meaning:</span> ${info.meaning || '?'}</p>
            <p><span class="font-semibold text-gray-500">Grammar:</span> <span class="bg-amber-100 dark:bg-amber-900 text-amber-900 dark:text-amber-100 px-2 rounded">${info.grammar}</span></p>
        </div>`;
    if (info.image && refImage) refImage.src = info.image;
}