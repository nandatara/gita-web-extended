// TODO: Padaccheda wiring
// currentGrammarData must be set from GRAMMAR_DB[verseNum]
// before updateChipView()



// --- GRAMMAR LAB MANAGER (Final Clean Version) ---

let grammarModal;
let currentGrammarData = null;
let isAnvayaMode = false; 
let isSanskritMode = false; 

/**
 * MAIN ROUTER: Handles clicks from the Dropdown Menu
 */
function setGrammarLabTitle(verseNum, category = null) {
    const el = document.getElementById('grammar-lab-title');
    if (!el) return;

    // Only padaccheda shows verse number
    if (category === 'padaccheda') {
        let key = verseNum;

        // fallback: read from UI if missing
        if (!key) {
            const vs = document.getElementById('verse-select')?.value;
            key = vs ?? '';
        }

        el.textContent = key ? ` ${key}` : '';
    } else {
        // All non-padaccheda modules show nothing
        el.textContent = '';
    }
}


function openGrammarModule(verseNum, category, subCategory = null) {
    console.log(`Opening Module: ${category} > ${subCategory} (Verse ${verseNum})`);
    setGrammarLabTitle(verseNum, category);

    // --- FIX 1: CLEAR GRAMMAR DETAILS PANEL IMMEDIATELY ---
    const detailsPanel = document.getElementById('grammar-details');
    if (detailsPanel) detailsPanel.innerHTML = '';
    // --------------------------------------------------------
    openGrammarModal(verseNum);
    const modal = document.getElementById('grammar-modal');
    
    // Mark modal as being in "Module Mode" to prevent auto-reset
    modal.classList.add('module-active');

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
            setupStandardLayout();
            isAnvayaMode = false;
            updateChipView();
        }

    } catch (e) {
        console.error("Error in Grammar Router:", e);
        const chips = document.getElementById('grammar-chips');
        if(chips) chips.innerHTML = `<p class="text-red-500 p-4">Error loading module: ${e.message}</p>`;
    }
}

/**
 * WORD ANALYSIS & DERIVATION LOOKUP
 * @param {string} displayWord - The word shown on the chip (IAST or Sanskrit)
 * @param {string} sanskritWord - The Devanagari equivalent (used for DB lookup)
 * @param {object} info - Manual grammar info from grammar-db.js
 * @param {element} activeChip - The DOM element to highlight
 */
/**
 * WORD ANALYSIS & DERIVATION LOOKUP (Robust Version)
 */
function showWordDetails(displayWord, sanskritWord, info, activeChip) {
    const detailsPanel = document.getElementById('grammar-details');
    const refImage = document.getElementById('grammar-ref-image');
    if (!detailsPanel) return;

    // 1. Highlight Chip
    const chips = document.getElementById('grammar-chips').children;
    for (let c of chips) c.classList.remove('shadow-md', 'bg-purple-600', 'bg-blue-600', 'text-white');
    if (activeChip) activeChip.classList.add('shadow-md', isAnvayaMode ? 'bg-purple-600' : 'bg-blue-600', 'text-white');

    // 2. AUTO-DERIVATION LOOKUP
    // We try to find the word in DB_DERIVATION (usually keyed by Devanagari)
    const lookupKey = sanskritWord || displayWord;
    
    let derivationData = null;
    let debugMsg = `Lookup: "${lookupKey}"`;

    if (typeof DB_DERIVATION !== 'undefined' && lookupKey) {
        // Clean the key: remove dandas, commas, and spaces
        const cleanKey = lookupKey.replace(/[।॥,\s]/g, '').trim();
        
        // Helper: Case-insensitive search
        const findInDB = (k) => {
            if (DB_DERIVATION[k]) return DB_DERIVATION[k][0];
            // Try lowercase lookup if exact match fails (mostly for IAST keys)
            const lowerK = k.toLowerCase();
            const dbKey = Object.keys(DB_DERIVATION).find(key => key.toLowerCase() === lowerK);
            return dbKey ? DB_DERIVATION[dbKey][0] : null;
        };

        // Strategy A: Direct Lookup
        derivationData = findInDB(cleanKey);

        // Strategy B: Compound Split (if not found)
        if (!derivationData && (cleanKey.includes('-') || cleanKey.includes('–'))) {
            const parts = cleanKey.split(/[-–]/);
            const lastPart = parts[parts.length - 1];
            derivationData = findInDB(lastPart);
            debugMsg += ` -> Compound Split: "${lastPart}"`;
        }
        
        debugMsg += derivationData ? " (Found)" : " (Not Found)";
    } else {
        debugMsg = "DB_DERIVATION not loaded";
    }

    // 3. Check if we have any data (Manual or Auto)
    // We are more permissive here: as long as we have *some* grammar or root info, we show it.
    const hasManual = info && (info.root || info.grammar || info.meaning);
    const hasAuto = derivationData && (derivationData.stem || derivationData.root);

    if (!hasManual && !hasAuto) {
        detailsPanel.innerHTML = `
            <div class="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700 text-center">
                <h3 class="text-3xl font-bold text-gray-400 devanagari mb-2">${sanskritWord || displayWord}</h3>
                <p class="text-gray-500 mb-4">No detailed analysis available for this word.</p>
                <div class="inline-block text-left text-xs font-mono text-red-400 bg-gray-100 dark:bg-gray-900 p-2 rounded border border-gray-300 dark:border-gray-700">
                    <strong>DEBUG INFO:</strong><br>
                    Word: ${displayWord}<br>
                    Sanskrit: ${sanskritWord || 'N/A'}<br>
                    DB Status: ${debugMsg}
                </div>
            </div>
        `;
        // Clear reference image if no data
        if (refImage) refImage.src = '';
        return;
    }

    // 4. Merge Data (Prioritize Auto, fallback to Manual)
    const root = derivationData?.stem || derivationData?.root || info?.root || '?';
    const grammar = derivationData?.grammar || info?.grammar || 'Undeclared Grammar';
    const meaning = derivationData?.meaning || info?.meaning || '';
    const panini = info?.panini || '';
    const note = info?.note || '';
    const typeLabel = derivationData?.type || 'Analysis';

    // 5. Render
    detailsPanel.innerHTML = `
        <div class="flex justify-between items-start border-b border-gray-200 dark:border-gray-700 pb-3 mb-4">
            <div>
                <h3 class="text-4xl font-bold text-gray-800 dark:text-white devanagari mb-1">${sanskritWord || displayWord}</h3>
                <p class="text-sm text-gray-500 font-mono">${displayWord}</p>
            </div>
            <span class="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-100 text-xs font-bold uppercase rounded">${typeLabel}</span>
        </div>

        <div class="space-y-4">
            <div class="bg-gray-50 dark:bg-gray-800 p-3 rounded border-l-4 border-green-500">
                <p class="text-xs font-bold text-gray-400 uppercase mb-1">Root / Stem</p>
                <p class="text-xl font-bold text-green-700 dark:text-green-300 devanagari">${root}</p>
                ${meaning ? `<p class="text-sm text-gray-600 dark:text-gray-300 mt-1 italic">${meaning}</p>` : ''}
            </div>

            <div>
                <p class="text-xs font-bold text-gray-400 uppercase mb-1">Grammar</p>
                <p class="text-lg text-gray-800 dark:text-gray-200 bg-yellow-50 dark:bg-yellow-900/30 p-2 rounded border border-yellow-100 dark:border-yellow-800">
                    ${grammar}
                </p>
            </div>

            ${panini ? `<div><p class="text-xs font-bold text-gray-400 uppercase mb-1">Pāṇini Sutra</p><p class="text-md font-mono text-blue-600 dark:text-blue-400">${panini}</p></div>` : ''}
            
            ${note ? `<div class="text-sm text-gray-600 dark:text-gray-400 italic border-l-2 border-gray-300 pl-3">Note: ${note}</div>` : ''}
            
            ${(derivationData && derivationData.link) ? `
            <div class="pt-2">
                <button onclick="openGrammarModule('1:1', '${derivationData.type.includes('Verb') ? 'conjugation' : 'declension'}', '${derivationData.link}')" 
                        class="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-sm font-semibold shadow transition flex justify-center items-center gap-2">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    View Full Table for ${root}
                </button>
            </div>` : ''}
        </div>
    `;

    // Handle Image
    if (refImage) {
        if (info && info.image) refImage.src = info.image;
        else if (currentGrammarData && currentGrammarData.reference_image) refImage.src = currentGrammarData.reference_image;
        else refImage.src = ''; // Clear if none
    }
}
// --- UPDATE CHIP VIEW (Passes Parallel Sanskrit Word) ---
// --- UPDATE CHIP VIEW (Passes Parallel Sanskrit Word) ---
function updateChipView() {
    const chipContainer = document.getElementById('grammar-chips');
    if (!chipContainer || !currentGrammarData) return;
    chipContainer.innerHTML = '';

    let wordList = [];
    let sanskritList = []; // Parallel array for lookup

    // Determine lists based on mode
    if (isAnvayaMode) {
        wordList = isSanskritMode 
            ? (currentGrammarData.anvaya_sa || currentGrammarData.anvaya) 
            : (currentGrammarData.anvaya || currentGrammarData.padaccheda);
        sanskritList = currentGrammarData.anvaya_sa || currentGrammarData.padaccheda_sa;
    } else {
        wordList = isSanskritMode 
            ? (currentGrammarData.padaccheda_sa || currentGrammarData.padaccheda) 
            : currentGrammarData.padaccheda;
        sanskritList = currentGrammarData.padaccheda_sa;
    }

    if (wordList) {
        wordList.forEach((word, index) => {
            const chip = document.createElement('button');
            const colorClass = isAnvayaMode ? "bg-purple-100 text-purple-800 border-purple-300 hover:bg-purple-200 dark:bg-purple-900 dark:text-purple-200 dark:border-purple-700" : "bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-200 dark:bg-blue-900 dark:text-blue-200 dark:border-blue-700";
            const fontClass = isSanskritMode ? "devanagari text-lg leading-none" : "text-sm font-medium";
            
            chip.className = `px-3 py-1 rounded-full border transition ${colorClass} ${fontClass}`;
            chip.textContent = word;
            
            // Determine the "Key" word used for looking up analysis (usually IAST)
            const iastKeyList = isAnvayaMode ? (currentGrammarData.anvaya || currentGrammarData.padaccheda) : currentGrammarData.padaccheda;
            const lookupKey = iastKeyList[index];
            const saWord = (sanskritList && sanskritList[index]) ? sanskritList[index] : word;

            chip.onclick = () => {
                let info = null;
                if (currentGrammarData.analysis) {
                    // 1. Try Exact Match
                    info = currentGrammarData.analysis[lookupKey];
                    
                    // 2. Try Case-Insensitive Match
                    if (!info) {
                        const lowerKey = lookupKey.toLowerCase().trim();
                        const matchingKey = Object.keys(currentGrammarData.analysis).find(k => k.toLowerCase().trim() === lowerKey);
                        if (matchingKey) info = currentGrammarData.analysis[matchingKey];
                    }
                    
                    // 3. Try cleaning punctuation (e.g. "kṣetre," vs "kṣetre")
                    if (!info) {
                        const cleanKey = lookupKey.replace(/[,\.]/g, '');
                        info = currentGrammarData.analysis[cleanKey];
                    }
                }
                
                showWordDetails(word, saWord, info, chip);
            };
            chipContainer.appendChild(chip);
        });
    }
}
// --- MODULE RENDERERS ---

// 1. DEFINITIONS
function renderDefinitions() {
    setupFullWidthLayout();
    setHeader("PĀṆINIAN DEFINITIONS", "Back to Verse");
    const chipContainer = document.getElementById('grammar-chips');
    const detailsPanel = document.getElementById('grammar-details');
    if (typeof DB_SUTRAS === 'undefined') { chipContainer.innerHTML = '<p class="text-red-500 p-4">Sutra Database not loaded.</p>'; return; }
    chipContainer.className = "grid grid-cols-1 md:grid-cols-3 gap-2 h-[200px] overflow-y-auto pr-2 mb-4 border-b border-gray-200 dark:border-gray-700 pb-4";
    chipContainer.innerHTML = '';
    const definitions = DB_SUTRAS.filter(s => s.type && s.type.includes('संज्ञा'));
    definitions.forEach(sutra => {
        const btn = createListButton(sutra.s, sutra.i, () => showSutraDetails(sutra));
        chipContainer.appendChild(btn);
    });
    detailsPanel.innerHTML = '<p class="text-gray-500 italic mt-10 text-center">Select a Definition from the list above.</p>';
}

function showSutraDetails(sutra, backAction = null) {
    const detailsPanel = document.getElementById('grammar-details');
    let backBtnHTML = backAction ? `<button onclick="${backAction}" class="mb-4 text-sm text-blue-600 hover:underline">← Back</button>` : '';
    detailsPanel.innerHTML = `
        ${backBtnHTML}
        <div class="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div class="border-b border-gray-200 dark:border-gray-700 pb-4 mb-4">
                <span class="text-sm font-mono text-gray-500 uppercase tracking-wider">Sutra ${sutra.i} • ${sutra.type ? sutra.type.replace(/\$/g, ' ') : ''}</span>
                <h3 class="text-4xl font-bold text-orange-600 devanagari my-3">${sutra.s}</h3>
                <p class="text-xl text-gray-600 dark:text-gray-300 iast">${sutra.e || ''}</p>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div><h4 class="text-sm font-bold uppercase text-gray-400 mb-2">Meaning</h4><p class="text-gray-900 dark:text-gray-100 leading-relaxed text-lg">${sutra.desc_en || 'Translation not available.'}</p></div>
                <div class="space-y-4">
                    ${sutra.ss ? `<div><h4 class="text-sm font-bold uppercase text-gray-400 mb-1">Padaccheda</h4><p class="devanagari text-2xl text-gray-800 dark:text-gray-200">${sutra.ss}</p></div>` : ''}
                    ${sutra.an ? `<div><h4 class="text-sm font-bold uppercase text-gray-400 mb-1">Anuvritti</h4><p class="devanagari text-lg text-gray-600 dark:text-gray-400">${sutra.an}</p></div>` : ''}
                </div>
            </div>
        </div>
    `;
}

// 2. CONJUGATION
// 2. CONJUGATION (Updated with Direct Jump)
function renderConjugation(subCategory) {
    setupFullWidthLayout();
    const chipContainer = document.getElementById('grammar-chips');
    const detailsPanel = document.getElementById('grammar-details');
    
    if (typeof DB_ROOTS === 'undefined' || typeof DB_VERB_ACTIVE === 'undefined') { 
        chipContainer.innerHTML = '<p class="text-red-500 p-4">Databases not loaded.</p>'; 
        return; 
    }

    // --- NEW: DIRECT JUMP LOGIC ---
    // If subCategory looks like a specific code (contains a dot or is long), find that root.
    if (subCategory && (subCategory.includes('.') || subCategory.length > 3)) {
        // We use '==' to match "02.0039" (string) with 2.0039 (number) if needed
        const targetRoot = DB_ROOTS.find(r => r.code == subCategory || r.baseindex == subCategory);
        
        if (targetRoot) {
            chipContainer.innerHTML = ''; // Clear the list view
            showConjugationTable(targetRoot);
            
            // Update Header so user knows they are viewing a specific root
            setHeader(`ROOT: ${targetRoot.dhatu}`, "Back to Verse");
            return; // STOP here, don't render the list
        }
    }
    // --- END DIRECT JUMP ---

    // Standard List View (By Gana)
    const ganaNum = subCategory ? subCategory.split('-')[0] : '1';
    setHeader(`CONJUGATION (GANA ${ganaNum})`, "Back to Verse");
    
    // Filter roots by Gana
    const roots = DB_ROOTS.filter(r => r.gana == ganaNum);
    
    chipContainer.className = "flex flex-wrap gap-2 max-h-[150px] overflow-y-auto pr-2 mb-4 border-b border-gray-200 dark:border-gray-700 pb-4";
    chipContainer.innerHTML = '';
    
    if (roots.length === 0) {
        chipContainer.innerHTML = `<p class="text-gray-500 p-4">No roots found for Gana ${ganaNum}.</p>`;
    }

    roots.forEach(root => {
        const btn = document.createElement('button');
        btn.className = "px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded border border-green-300 dark:border-green-700 hover:bg-green-200 dark:hover:bg-green-800 transition flex items-center gap-2";
        btn.innerHTML = `<span class="devanagari font-bold">${root.dhatu}</span> <span class="text-xs opacity-75">${root.code || root.baseindex}</span>`;
        btn.onclick = () => showConjugationTable(root);
        chipContainer.appendChild(btn);
    });
    
    // Reset the details panel if we are showing the list
    detailsPanel.innerHTML = '<p class="text-gray-500 italic mt-10 text-center">Select a Root.</p>';
}
function showConjugationTable(root) {
    const detailsPanel = document.getElementById('grammar-details');
    const key = root.code || root.baseindex;
    const activeForms = DB_VERB_ACTIVE ? DB_VERB_ACTIVE[key] : null;
    if (!activeForms) { detailsPanel.innerHTML = `<div class="text-center mt-10"><p class="text-red-500 font-bold">Data not found for ${key}</p></div>`; return; }
    const renderGrid = (title, dataString) => {
        if (!dataString) return '';
        const words = dataString.split(';'); 
        return `<div class="mb-6 bg-white dark:bg-gray-800 p-4 rounded shadow-sm border border-gray-200 dark:border-gray-700 break-inside-avoid"><h4 class="text-sm font-bold uppercase text-blue-600 dark:text-blue-400 mb-3 border-b border-gray-200 dark:border-gray-700 pb-1">${title}</h4><div class="grid grid-cols-3 gap-px bg-gray-200 dark:bg-gray-700 rounded overflow-hidden">${['Sg','Du','Pl'].map(h => `<div class="bg-gray-50 dark:bg-gray-900 p-1 text-xs text-center text-gray-500">${h}</div>`).join('')}${words.map(w => `<div class="bg-white dark:bg-gray-800 p-2 text-center devanagari text-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 transition flex items-center justify-center min-h-[2.5rem]">${w}</div>`).join('')}</div></div>`;
    };
    detailsPanel.innerHTML = `<div class="flex flex-col md:flex-row justify-between items-start md:items-end border-b-2 border-green-500 pb-4 mb-6"><div><h3 class="text-5xl font-bold text-gray-800 dark:text-white devanagari">√${root.dhatu}</h3><p class="text-lg text-gray-600 dark:text-gray-300 mt-1">${root.artha_english || root.artha}</p></div><div class="flex gap-3 text-sm font-bold uppercase text-gray-400"><span class="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">Gana: ${root.gana}</span><span class="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">Pada: ${root.pada}</span></div></div><div class="grid grid-cols-1 lg:grid-cols-2 gap-6 overflow-y-auto max-h-[65vh] pr-2 pb-10">${renderGrid("Lat (Present)", activeForms.plat || activeForms.alat)}${renderGrid("Lang (Imperfect)", activeForms.plang || activeForms.alang)}${renderGrid("Lrt (Future)", activeForms.plrut || activeForms.alrut)}${renderGrid("Lot (Imperative)", activeForms.plot || activeForms.alot)}${renderGrid("Vidhi Ling", activeForms.pvidhiling || activeForms.avidhiling)}${renderGrid("Lit (Perfect)", activeForms.plit || activeForms.alit)}${renderGrid("Lut (Periphrastic)", activeForms.plut || activeForms.alut)}${renderGrid("Lung (Aorist)", activeForms.plung || activeForms.alung)}${renderGrid("Ashir (Benedictive)", activeForms.pashirling || activeForms.aashirling)}${renderGrid("Lrung (Conditional)", activeForms.plrung || activeForms.alrung)}</div>`;
}

// 3. DECLENSION
// 3. DECLENSION (Updated with Direct Jump)
function renderDeclension(subCategory) {
    setupFullWidthLayout();
    const chipContainer = document.getElementById('grammar-chips');
    const detailsPanel = document.getElementById('grammar-details');
    
    if (typeof DB_NOUNS === 'undefined') { 
        chipContainer.innerHTML = '<p class="text-red-500 p-4">Noun Database not loaded.</p>'; 
        return; 
    }

    // --- NEW: DIRECT JUMP LOGIC ---
    // If subCategory is NOT the standard 'vowel' or 'consonant' category, treat it as a Target ID/Word
    if (subCategory && subCategory !== 'vowel' && subCategory !== 'consonant') {
        const targetNoun = DB_NOUNS.find(n => n.code == subCategory || n.word == subCategory);
        
        if (targetNoun) {
            chipContainer.innerHTML = '';
            showDeclensionTable(targetNoun);
            setHeader(`DECLENSION: ${targetNoun.word}`, "Back to Verse");
            return; // STOP here
        }
    }
    // --- END DIRECT JUMP ---

    // Standard List View
    let title = "DECLENSION (SHABDRUP)";
    let filterFunc = n => true;
    
    if (subCategory === 'consonant') { 
        title += " - HALANTA"; 
        filterFunc = n => n.word.trim().endsWith('्'); 
    } else if (subCategory === 'vowel') { 
        title += " - AJANTA"; 
        filterFunc = n => !n.word.trim().endsWith('्'); 
    }
    
    setHeader(title, "Back to Verse");
    
    const nouns = DB_NOUNS.filter(filterFunc).sort((a, b) => a.word.localeCompare(b.word, 'sa'));
    chipContainer.className = "flex flex-wrap gap-2 max-h-[150px] overflow-y-auto pr-2 mb-4 border-b border-gray-200 dark:border-gray-700 pb-4";
    chipContainer.innerHTML = '';
    
    nouns.forEach(noun => {
        const btn = document.createElement('button');
        let colorClass = noun.linga === 'P' ? "bg-blue-100 text-blue-900 dark:bg-blue-900 dark:text-blue-100" : noun.linga === 'S' ? "bg-pink-100 text-pink-900 dark:bg-pink-900 dark:text-pink-100" : "bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100";
        btn.className = `px-3 py-1 rounded border hover:opacity-80 transition flex items-center gap-2 ${colorClass}`;
        btn.innerHTML = `<span class="devanagari font-bold">${noun.word}</span> <span class="text-xs opacity-75">(${noun.linga})</span>`;
        btn.onclick = () => showDeclensionTable(noun);
        chipContainer.appendChild(btn);
    });
    
    detailsPanel.innerHTML = '<p class="text-gray-500 italic mt-10 text-center">Select a Noun from the list above.</p>';
}

function showDeclensionTable(noun) {
    const detailsPanel = document.getElementById('grammar-details');
    if (!noun.forms) { detailsPanel.innerHTML = `<p class="text-red-500 text-center">No forms available.</p>`; return; }
    const forms = noun.forms.split(';');
    const cases = ["Prathama", "Dvitiya", "Tritiya", "Chaturthi", "Panchami", "Shasthi", "Saptami", "Sambodhana"];
    let borderColor = "border-gray-500";
    if (noun.linga === 'P') borderColor = "border-blue-500";
    if (noun.linga === 'S') borderColor = "border-pink-500";
    if (noun.linga === 'N') borderColor = "border-amber-500";
    let rowsHTML = '';
    for (let i = 0; i < 8; i++) {
        const start = i * 3;
        rowsHTML += `<div class="contents hover:bg-blue-50 dark:hover:bg-gray-800 transition group"><div class="p-3 text-xs font-bold uppercase text-gray-500 border-b border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 flex items-center">${cases[i]}</div><div class="p-3 border-b border-gray-200 dark:border-gray-700 devanagari text-lg text-center">${forms[start]||'-'}</div><div class="p-3 border-b border-gray-200 dark:border-gray-700 devanagari text-lg text-center bg-gray-50/50 dark:bg-gray-800/50">${forms[start+1]||'-'}</div><div class="p-3 border-b border-gray-200 dark:border-gray-700 devanagari text-lg text-center">${forms[start+2]||'-'}</div></div>`;
    }
    detailsPanel.innerHTML = `<div class="flex justify-between items-end border-b-2 ${borderColor} pb-4 mb-6"><div class="flex items-baseline gap-3"><h3 class="text-5xl font-bold text-gray-800 dark:text-white devanagari">${noun.word}</h3><span class="text-xl text-gray-500 font-mono">${noun.linga}</span></div><div class="text-sm font-bold uppercase tracking-wider text-gray-500">${noun.artha || ''}</div></div><div class="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden shadow-sm grid grid-cols-[100px_1fr_1fr_1fr]"><div class="bg-gray-100 dark:bg-gray-800 p-2 text-xs font-bold text-gray-500 border-b border-r dark:border-gray-700">Vibhakti</div><div class="bg-gray-100 dark:bg-gray-800 p-2 text-xs font-bold text-center text-gray-500 border-b dark:border-gray-700">Ekavacana</div><div class="bg-gray-100 dark:bg-gray-800 p-2 text-xs font-bold text-center text-gray-500 border-b dark:border-gray-700">Dvivacana</div><div class="bg-gray-100 dark:bg-gray-800 p-2 text-xs font-bold text-center text-gray-500 border-b dark:border-gray-700">Bahuvacana</div>${rowsHTML}</div>`;
}

// 4. SANDHI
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

// 5. KARAK
function renderKarak(subCategory) {
    setupFullWidthLayout();
    let title = "KARAK & VIBHAKTI";
    let filterFunc = s => s.a == '1' && s.p == '4'; 
    if (subCategory === 'prathama') { title = "PRATHAMA (Nom)"; filterFunc = s => s.a == '2' && s.p == '3' && parseInt(s.n) >= 46; }
    else if (subCategory === 'dvitiya') { title = "DVITIYA (Acc)"; filterFunc = s => s.a == '2' && s.p == '3' && parseInt(s.n) >= 2 && parseInt(s.n) <= 17; }
    else if (subCategory === 'tritiya') { title = "TRITIYA (Instr)"; filterFunc = s => s.a == '2' && s.p == '3' && parseInt(s.n) >= 18 && parseInt(s.n) <= 35; }
    else if (subCategory === 'chaturthi') { title = "CHATURTHI (Dat)"; filterFunc = s => s.a == '2' && s.p == '3' && parseInt(s.n) >= 13; }
    else if (subCategory === 'panchami') { title = "PANCHAMI (Abl)"; filterFunc = s => s.a == '2' && s.p == '3' && parseInt(s.n) >= 28; }
    else if (subCategory === 'shasthi') { title = "SHASTHI (Gen)"; filterFunc = s => s.a == '2' && s.p == '3' && parseInt(s.n) >= 50; }
    else if (subCategory === 'saptami') { title = "SAPTAMI (Loc)"; filterFunc = s => s.a == '2' && s.p == '3' && parseInt(s.n) >= 36; }
    setHeader(title, "Back to Verse");
    renderSutraList(filterFunc);
}

// 6. SAMAS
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

// 7. PRATYAYA
function renderPratyaya(subCategory) {
    setupFullWidthLayout();
    let title = "PRATYAYA (AFFIXES)";
    let filterFunc = s => s.a == '3' && s.p == '1';
    if (subCategory === 'stree') { title = "STRI PRATYAYA"; filterFunc = s => s.a == '4' && s.p == '1' && parseInt(s.n) >= 3 && parseInt(s.n) <= 81; }
    else if (subCategory === 'kridant') { title = "KRIDANTA"; filterFunc = s => s.a == '3' && (s.p == '1' || s.p == '2' || s.p == '3'); }
    else if (subCategory === 'taddhita') { title = "TADDHITA"; filterFunc = s => (s.a == '4' && s.p != '1') || s.a == '5'; }
    setHeader(title, "Back to Verse");
    renderSutraList(filterFunc);
}

// --- HELPER: Generic Sutra List ---
function renderSutraList(filterFunc) {
    const chipContainer = document.getElementById('grammar-chips');
    const detailsPanel = document.getElementById('grammar-details');
    if (typeof DB_SUTRAS === 'undefined') { chipContainer.innerHTML = '<p class="text-red-500 p-4">Database not loaded.</p>'; return; }
    chipContainer.className = "flex flex-col gap-2 h-[200px] overflow-y-auto pr-2 mb-4 border-b border-gray-200 dark:border-gray-700 pb-4";
    chipContainer.innerHTML = '';
    const sutras = DB_SUTRAS.filter(filterFunc);
    if (sutras.length === 0) { chipContainer.innerHTML = '<p class="text-gray-500 p-4 italic text-sm">No specific sutras found.</p>'; detailsPanel.innerHTML = ''; return; }
    sutras.forEach(s => {
        const btn = createListButton(s.s, s.i, () => showSutraDetails(s, 'back'));
        chipContainer.appendChild(btn);
    });
    detailsPanel.innerHTML = '<p class="text-gray-500 italic mt-10 text-center">Select a Rule from the list.</p>';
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
    const chipContainer = document.getElementById('grammar-chips');
    chipContainer.className = "flex flex-wrap gap-2";
    document.getElementById('grammar-details').innerHTML = '<p class="text-gray-500 italic mt-10 text-center">Click a word above to see analysis.</p>';
}
function resetToVerseView(verseNum) {
    // Normalize verse key:
    // If we get something like "1:1:1", keep only the last 2 parts -> "1:1"
    let key = String(verseNum);

    const parts = key.split(':').filter(Boolean);
    if (parts.length >= 2) {
        key = parts.slice(-2).join(':');   // take last two pieces
    }

    currentGrammarData = (typeof GRAMMAR_DB !== 'undefined') ? GRAMMAR_DB[key] : null;
    console.log("resetToVerseView:", verseNum, "->", key, "hasGrammarData:", !!currentGrammarData);

    setupStandardLayout();

    // ❌ IMPORTANT: comment out/remove this line if present
    // document.getElementById('grammar-modal').classList.remove('module-active');

    const headerTitle = document.getElementById('grammar-chips').previousElementSibling;
    headerTitle.innerHTML = `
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

window.openPadacchedaForVerse = function(verseKey) {
    // Ensure the modal is open (if your system needs it)
    if (typeof openGrammarModal === 'function') openGrammarModal(verseKey);

    // Clear stale UI so we never see another module’s content
    const detailsPanel = document.getElementById('grammar-details');
    const chips = document.getElementById('grammar-chips');
    if (detailsPanel) detailsPanel.innerHTML = '';
    if (chips) chips.innerHTML = '';

    // Force padaccheda mode flags (these are in grammar-manager scope)
    isAnvayaMode = false;
    isSanskritMode = false;

    // This MUST set currentGrammarData inside grammar-manager scope
    if (typeof resetToVerseView === 'function') {
        resetToVerseView(verseKey);
        console.log("Padaccheda debug — verseKey:", verseKey);
        console.log("Padaccheda debug — currentGrammarData:", currentGrammarData);

    }

    // Now render chips
    if (typeof updateChipView === 'function') {
        console.log("Padaccheda debug — keys:", currentGrammarData ? Object.keys(currentGrammarData) : null);
        console.log("Padaccheda debug — padaccheda:", currentGrammarData?.padaccheda);
        console.log("Padaccheda debug — padaccheda_sa:", currentGrammarData?.padaccheda_sa);
        console.log("Padaccheda debug — anvaya:", currentGrammarData?.anvaya);
        console.log("Padaccheda debug — anvaya_sa:", currentGrammarData?.anvaya_sa);

        updateChipView();
    }
};

function getVerseKey(dataObj) { return Object.keys(GRAMMAR_DB).find(key => GRAMMAR_DB[key] === dataObj) || '1:1'; }

// --- STANDARD FUNCTIONS ---
function openGrammarModal(verseNum) {
    setGrammarLabTitle(verseNum);
    currentGrammarData = (typeof GRAMMAR_DB !== 'undefined') ? GRAMMAR_DB[verseNum] : null;
      // NEW: Update title
    const titleSlot = document.getElementById('grammar-lab-title');
    if (titleSlot && verseNum) titleSlot.textContent = verseNum;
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