let currentGrammarFilter = 'all';

// --- GLOBAL VARS FOR GRAMMAR ---
let SUTRA_LOOKUP = {}; 
let isSutraIndexBuilt = false;

// 1. BUILD THE SUTRA INDEX (Run this once when opening Grammar Modal)
function buildSutraIndex() {
    if (isSutraIndexBuilt) return; // Don't do it twice
    
    if (typeof DB_SUTRAS === 'undefined') {
        console.error("DB_SUTRAS not loaded.");
        return;
    }

    console.log("Indexing Sutras...");
    DB_SUTRAS.forEach(s => {
        // Create key "1.1.1" from a, p, n
        const key = `${s.a}.${s.p}.${s.n}`;
        SUTRA_LOOKUP[key] = {
            sanskrit: s.s,      // "वृद्धिरादैच्"
            english: s.desc_en, // "आ, ऐ and औ are called वृद्धि।"
            number: key
        };
    });
    isSutraIndexBuilt = true;
    console.log("Sutra Index Ready.");
}

// 2. RENDER THE PROOF (The Euclid Logic)
function renderDerivation(wordForm) {
    const container = document.getElementById('grammar-content');
    
    // Ensure index is ready
    buildSutraIndex();

    if (typeof PRAKRIYA_DB === 'undefined') return;

    const entry = PRAKRIYA_DB.data.find(x => x.form === wordForm);
    if (!entry) return;

    let html = `
        <div class="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg border border-purple-200 dark:border-purple-900 w-full mx-auto animate-fade-in">
            
            <button onclick="renderPrakriyaList()" class="mb-4 text-sm text-purple-600 hover:text-purple-800 font-medium flex items-center gap-1">
                ← Back to List
            </button>

            <div class="mb-6 border-b border-gray-200 dark:border-gray-700 pb-4 flex justify-between items-end">
                <div>
                    <h3 class="text-4xl font-bold devanagari mb-2" style="color: #FFFFAD;">${entry.form}</h3>
                    <div class="text-sm text-gray-500 dark:text-gray-400 font-mono">
                        Base: <span class="font-bold text-gray-800 dark:text-gray-200">${entry.word}</span>
                    </div>
                </div>
                <div class="text-right">
                    <span class="bg-purple-100 text-purple-800 text-xs font-bold px-2 py-1 rounded dark:bg-purple-900 dark:text-purple-200">
                        Vibhakti ${entry.vibhakti}
                    </span>
                    <span class="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded ml-2 dark:bg-blue-900 dark:text-blue-200">
                        Vachan ${entry.vachan}
                    </span>
                </div>
            </div>

            <div class="space-y-0 relative border-l-2 border-purple-200 dark:border-purple-800 ml-3">
    `;

    entry.steps.forEach((stepObj) => {
        // Resolve Sutras
        const sutraHtml = stepObj.sutras.map(sutraNum => {
            const rule = SUTRA_LOOKUP[sutraNum];
            const ruleText = rule ? rule.sanskrit : "Definition loading...";
            const ruleDesc = rule ? rule.english : "";

            return `
                <div class="mt-2 bg-purple-50 dark:bg-gray-700/50 rounded p-3 border border-purple-100 dark:border-gray-600">
                    <div class="flex items-center gap-3">
                        <span class="font-mono text-xs font-bold bg-white dark:bg-gray-800 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-700 px-2 py-1 rounded shadow-sm">
                            ${sutraNum}
                        </span>
                        <span class="text-sm font-semibold text-gray-800 dark:text-gray-200 devanagari">
                            ${ruleText}
                        </span>
                    </div>
                    ${ruleDesc ? `<div class="text-xs text-gray-600 dark:text-gray-400 mt-2 ml-1 italic pl-2 border-l-2 border-purple-300 dark:border-purple-600">${ruleDesc}</div>` : ''}
                </div>
            `;
        }).join('');

        html += `
            <div class="relative pl-8 pb-8">
                <div class="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-white dark:bg-gray-800 border-4 border-purple-500 shadow-sm"></div>
                
                <div class="text-xl font-bold devanagari mb-2 tracking-wide" style="color: #FFFFAD;">
                    ${stepObj.step}
                </div>
                
                <div>${sutraHtml}</div>
            </div>
        `;
    });

    html += `</div></div>`;
    container.innerHTML = html;
}
// --- GRAMMAR MODAL LOGIC ---


// --- GRAMMAR LAB LOGIC (Restores the Book Icon functionality) ---

// --- RESTORED GRAMMAR LAB LOGIC (Book Icon) ---

// --- NEW ROUTER FOR GRAMMAR MODULES ---

/**
 * Handles clicks from the new button menu to route to the correct module.
 * @param {string} category - e.g., 'conjugation', 'sandhi', 'definitions'
 */

function openPadacchedaView(verseNum) {
  const verseKey = verseNum || document.getElementById('verse-select')?.value;

  if (!verseKey) {
    console.error("Padaccheda: verseKey missing");
    return;
  }

  // This sets currentGrammarData = GRAMMAR_DB[verseKey]
  openGrammarModal(verseKey);

  // IMPORTANT: In module-active mode openGrammarModal won't call these,
  // so padaccheda must force the layout + chips render.
  if (typeof setupStandardLayout === "function") setupStandardLayout();
  if (typeof updateChipView === "function") updateChipView();
}


function setGrammarMode(category) {
    // 1. Get current verse from dropdowns
    const chapterVal = document.getElementById('chapter-select').value;
    const verseVal = document.getElementById('verse-select').value;
    const verseKey = `${chapterVal}:${verseVal}`;

    // 2. Call the manager's router function
    if (typeof openGrammarModule === 'function') {
        openGrammarModule(verseKey, category);
    } else {
        console.error("Grammar Manager not loaded. Cannot route module.");
    }
}

// --- RESTORED GRAMMAR LAB LOGIC (Fixes Infinite Loop) ---
// --- STABLE GRAMMAR LAB OPENER (Fixes Timing/State Conflict) ---
// --- STABLE GRAMMAR LAB OPENER (Final Fix for Padaccheda) ---
function openGrammarModal() {
    const modal = document.getElementById('grammar-modal');
    if (!modal) return;

    // 1. Get current verse state (e.g., "1:1")
    const verseKey = document.getElementById('chapter-select').value + ':' + document.getElementById('verse-select').value;
    
    // 2. Load the data for the current verse (CRUCIAL STEP)
    // This assumes GRAMMAR_DB is loaded and visible.
    currentGrammarData = (typeof GRAMMAR_DB !== 'undefined') ? GRAMMAR_DB[verseKey] : null;

    // 3. Show the Modal (UI)
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    setTimeout(() => {
        modal.classList.remove('opacity-0');
        const box = modal.querySelector('div'); 
        if (box) {
            box.classList.remove('scale-95');
            box.classList.add('scale-100');
        }
    }, 10);

    // 4. Force Reset to Padaccheda View
    // This is the core logic that was failing to run correctly.
    if (typeof resetToVerseView === 'function') {
        resetToVerseView(verseKey);
    }
    
    // 5. Final Display Draw (Ensures chips are visible)
    if (typeof updateChipView === 'function') {
        updateChipView(); 
    }
}
// Keep closeGrammarModal() and other helper functions as they were.
function closeGrammarModal() {
    const modal = document.getElementById('grammar-modal');
    if (!modal) return;

    modal.classList.add('opacity-0');
    const box = modal.querySelector('div');
    if (box) {
        box.classList.remove('scale-100');
        box.classList.add('scale-95');
    }
    
    setTimeout(() => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        
        // Stop video if playing
        const iframe = document.getElementById('grammar-ref-video');
        if(iframe) iframe.src = "";
    }, 300);
}// --- GRAMMAR & DERIVATION LOGIC ---

// 1. GLOBAL VARS

// 2. BUILD SUTRA INDEX (Maps 1.1.1 -> Meaning)
function buildSutraIndex() {
    if (isSutraIndexBuilt) return; 
    if (typeof DB_SUTRAS === 'undefined') return;

    console.log("Indexing Sutras...");
    DB_SUTRAS.forEach(s => {
        // Create key "1.1.1" from a, p, n
        const key = `${s.a}.${s.p}.${s.n}`;
        SUTRA_LOOKUP[key] = {
            sanskrit: s.s,
            english: s.desc_en,
            number: key
        };
    });
    isSutraIndexBuilt = true;
}

// 3. UPDATED FILTER FUNCTION (Handles the "Derivations" Tab)
// 1. UPDATE FILTER FUNCTION
function filterGrammar(type) {
    currentGrammarFilter = type;
    
    // Update Tab Styles (Add 'vocab' to list)
    ['all', 'upasarga', 'avyaya', 'prakriya', 'vocab'].forEach(t => {
        const btn = document.getElementById(`tab-${t}`);
        if (btn) {
            if (t === type) {
                btn.className = "px-4 py-2 rounded-lg text-sm font-bold bg-purple-600 text-white shadow";
            } else {
                btn.className = "px-4 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700";
            }
        }
    });

    if (type === 'prakriya') renderPrakriyaList();
    else if (type === 'vocab') renderVocabList(); // NEW
    else renderGrammarList();
}

// 2. RENDER VOCABULARY LIST
// 2. RENDER VOCABULARY LIST (First 50 items or Search)
function renderVocabList() {
    const container = document.getElementById('grammar-content');
    
    if (typeof VOCAB_DB === 'undefined') {
        container.innerHTML = '<p class="text-gray-500 p-4">Loading vocabulary database...</p>';
        return;
    }

    const query = document.getElementById('grammar-search').value.toLowerCase();
    
    // Performance: Only show top 50 matches
    const words = VOCAB_DB.data.filter(w => {
        if (!query) return true; 
        return w.word.includes(query) || 
               (w.artha_eng && w.artha_eng.toLowerCase().includes(query));
    }).slice(0, 50);

    container.innerHTML = `
        <div class="w-full">
            <h3 class="text-lg font-bold text-gray-700 dark:text-gray-300 mb-4 px-2">Vocabulary Browser</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
                ${words.map(w => `
                    <div class="bg-white dark:bg-gray-800 p-4 rounded-lg shadow border border-gray-200 dark:border-gray-700 hover:border-purple-500 transition-colors">
                        <div class="flex justify-between items-start mb-2">
                            <h3 class="text-3xl font-bold devanagari" style="color: #FFFFAD;">${w.word}</h3>
                            <span class="text-xs font-bold px-2 py-1 bg-gray-100 dark:bg-gray-900 rounded text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-600">
                                ${w.linga}
                            </span>
                        </div>
                        <p class="text-sm text-gray-600 dark:text-gray-300 mb-4 line-clamp-2" title="${w.artha_eng}">
                            ${w.artha_eng || 'No definition'}
                        </p>
                        <button onclick="renderDeclensionTable('${w.word}')" class="w-full py-2 bg-purple-50 dark:bg-gray-700 text-purple-700 dark:text-purple-300 rounded text-sm font-bold hover:bg-purple-100 dark:hover:bg-gray-600 transition border border-purple-200 dark:border-purple-800">
                            View Table
                        </button>
                    </div>
                `).join('')}
            </div>
            ${words.length === 0 ? '<p class="p-4 text-gray-500">No words found.</p>' : ''}
        </div>
    `;
}

// 3. RENDER DECLENSION TABLE (The 8x3 Grid)
function renderDeclensionTable(word) {
    const container = document.getElementById('grammar-content');
    const entry = VOCAB_DB.data.find(w => w.word === word);
    if (!entry) return;

    const forms = entry.forms ? entry.forms.split(';') : [];
    const cases = ["Prathama", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Sambodhana"];

    let tableRows = '';
    cases.forEach((c, index) => {
        const start = index * 3;
        const s1 = forms[start] || '-';
        const s2 = forms[start+1] || '-';
        const s3 = forms[start+2] || '-';

        tableRows += `
            <tr class="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <td class="p-3 text-xs font-bold text-gray-500 uppercase tracking-wide border-r border-gray-100 dark:border-gray-700">${c}</td>
                
                <td class="p-3 font-bold devanagari text-xl" style="color: #FFFFAD;">${s1}</td>
                <td class="p-3 font-bold devanagari text-xl" style="color: #FFFFAD;">${s2}</td>
                <td class="p-3 font-bold devanagari text-xl" style="color: #FFFFAD;">${s3}</td>
            </tr>
        `;
    });

    container.innerHTML = `
        <div class="w-full max-w-5xl mx-auto bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-purple-200 dark:border-purple-900 animate-fade-in p-6">
            
            <button onclick="renderVocabList()" class="mb-4 text-sm text-purple-600 hover:text-purple-800 font-medium flex items-center gap-1">
                ← Back to Vocabulary
            </button>
            
            <div class="flex justify-between items-end mb-6 border-b border-gray-200 dark:border-gray-700 pb-4">
                <div>
                    <h2 class="text-5xl font-bold devanagari mb-2" style="color: #FFFFAD;">${entry.word}</h2>
                    <p class="text-gray-500 dark:text-gray-400 text-lg">${entry.artha_eng}</p>
                    <p class="text-gray-400 dark:text-gray-500 text-sm">${entry.artha_hin || ''}</p>
                </div>
                <div class="text-right">
                    <span class="text-4xl font-bold text-gray-200 dark:text-gray-700 select-none">${entry.linga}</span>
                </div>
            </div>

            <div class="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                <table class="w-full text-left">
                    <thead>
                        <tr class="bg-purple-50 dark:bg-gray-900/50">
                            <th class="p-3 w-32"></th>
                            <th class="p-3 text-sm font-bold text-purple-800 dark:text-purple-300">Eka-vachana</th>
                            <th class="p-3 text-sm font-bold text-purple-800 dark:text-purple-300">Dvi-vachana</th>
                            <th class="p-3 text-sm font-bold text-purple-800 dark:text-purple-300">Bahu-vachana</th>
                        </tr>
                    </thead>
                    <tbody>${tableRows}</tbody>
                </table>
            </div>
        </div>
    `;
}// 4. RENDER LIST OF DERIVATIONS (The Buttons)
function renderPrakriyaList() {
    const container = document.getElementById('grammar-content');
    
    if (typeof PRAKRIYA_DB === 'undefined') {
        container.innerHTML = '<p class="text-red-500 p-4">Error: db-prakriya.js not loaded.</p>';
        return;
    }

    const words = PRAKRIYA_DB.data;
    
    container.innerHTML = `
        <div class="w-full">
            <h3 class="text-lg font-bold text-gray-700 dark:text-gray-300 mb-4 px-2">Available Derivations</h3>
            
            <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
                ${words.map(w => `
                    <button onclick="renderDerivation('${w.form}')" class="p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-purple-500 dark:hover:border-purple-500 shadow-sm hover:shadow-md transition text-center group flex flex-col items-center justify-center min-h-[100px]">
                        
                        <div class="text-2xl font-bold devanagari mb-2 group-hover:scale-110 transition-transform" style="color: #FFFFAD;">
                            ${w.form}
                        </div>
                        
                        <div class="text-[10px] text-gray-500 dark:text-gray-400 font-mono bg-gray-100 dark:bg-gray-900 rounded px-1.5 py-0.5 inline-block whitespace-nowrap">
                            ${w.vibhakti}-${w.vachan}
                        </div>
                    </button>
                `).join('')}
            </div>
        </div>
    `;
}

// 5. RENDER THE ACTUAL PROOF (Euclid Style)
function renderDerivation(wordForm) {
    const container = document.getElementById('grammar-content');
    
    buildSutraIndex();

    const entry = PRAKRIYA_DB.data.find(x => x.form === wordForm);
    if (!entry) return;

    let html = `
        <div class="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-lg border border-purple-200 dark:border-purple-900 w-full mx-auto animate-fade-in">
            
            <button onclick="renderPrakriyaList()" class="mb-6 text-base text-purple-600 hover:text-purple-800 font-medium flex items-center gap-2">
                ← Back to List
            </button>

            <div class="mb-8 border-b border-gray-200 dark:border-gray-700 pb-6 flex justify-between items-end">
                <div>
                    <h3 class="text-5xl font-bold devanagari mb-3" style="color: #FFFFAD;">${entry.form}</h3>
                    <div class="text-lg text-gray-500 dark:text-gray-400 font-mono">
                        Base: <span class="font-bold text-gray-800 dark:text-gray-200">${entry.word}</span>
                    </div>
                </div>
                <div class="text-right">
                    <span class="bg-purple-100 text-purple-800 text-sm font-bold px-3 py-1 rounded dark:bg-purple-900 dark:text-purple-200">
                        Vibhakti ${entry.vibhakti}
                    </span>
                    <span class="bg-blue-100 text-blue-800 text-sm font-bold px-3 py-1 rounded ml-2 dark:bg-blue-900 dark:text-blue-200">
                        Vachan ${entry.vachan}
                    </span>
                </div>
            </div>

            <div class="space-y-0 relative border-l-4 border-purple-200 dark:border-purple-800 ml-4">
    `;

    entry.steps.forEach((stepObj) => {
        const sutraHtml = stepObj.sutras.map(sutraNum => {
            const rule = SUTRA_LOOKUP[sutraNum];
            const ruleText = rule ? rule.sanskrit : "Definition loading...";
            const ruleDesc = rule ? rule.english : "";

            return `
                <div class="mt-3 bg-purple-50 dark:bg-gray-700/50 rounded p-4 border border-purple-100 dark:border-gray-600">
                    <div class="flex items-center gap-4">
                        <span class="font-mono text-sm font-bold bg-white dark:bg-gray-800 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-700 px-2 py-1 rounded shadow-sm">
                            ${sutraNum}
                        </span>
                        <span class="text-xl font-semibold text-gray-800 dark:text-gray-100 devanagari leading-normal">
                            ${ruleText}
                        </span>
                    </div>
                    ${ruleDesc ? `<div class="text-base text-gray-600 dark:text-gray-300 mt-2 ml-1 pl-3 border-l-4 border-purple-300 dark:border-purple-600">${ruleDesc}</div>` : ''}
                </div>
            `;
        }).join('');

        html += `
            <div class="relative pl-10 pb-10">
                <div class="absolute -left-[11px] top-2 w-5 h-5 rounded-full bg-white dark:bg-gray-800 border-4 border-purple-500 shadow-sm"></div>
                
                <div class="text-3xl font-bold devanagari mb-3 tracking-wide" style="color: #FFFFAD;">
                    ${stepObj.step}
                </div>
                
                <div>${sutraHtml}</div>
            </div>
        `;
    });

    html += `</div></div>`;
    container.innerHTML = html;
}// Show list of words we have proofs for
function renderPrakriyaList() {
    const container = document.getElementById('grammar-content');
    if (typeof PRAKRIYA_DB === 'undefined') {
        container.innerHTML = "Loading data...";
        return;
    }

    const words = PRAKRIYA_DB.data; // The array from your file
    
    container.innerHTML = `
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
            ${words.map(w => `
                <button onclick="renderDerivation('${w.form}')" class="p-4 bg-white dark:bg-gray-800 rounded border hover:border-purple-500 shadow hover:shadow-md transition text-center">
                    <div class="text-2xl font-bold devanagari mb-2">${w.form}</div>
                    <div class="text-xs text-gray-500">View Proof</div>
                </button>
            `).join('')}
        </div>
    `;
}
function renderGrammarList() {
    const container = document.getElementById('grammar-content');
    const query = document.getElementById('grammar-search').value.toLowerCase();
    
    if (typeof GRAMMAR_AVYAYAS === 'undefined') {
        container.innerHTML = '<p class="text-red-500">Error: db-avyayas.js not loaded.</p>';
        return;
    }

    // Filter Data
    const filtered = GRAMMAR_AVYAYAS.filter(item => {
        const matchesType = (currentGrammarFilter === 'all') || (item.type === currentGrammarFilter);
        const matchesSearch = item.term.toLowerCase().includes(query) || 
                              item.dev.includes(query) || 
                              item.meaning.toLowerCase().includes(query);
        return matchesType && matchesSearch;
    });

    // Generate HTML with a GRID WRAPPER
    const itemsHtml = filtered.map(item => `
        <div class="bg-white dark:bg-gray-800 p-4 rounded-lg shadow border-l-4 ${item.type === 'upasarga' ? 'border-blue-500' : 'border-green-500'} hover:shadow-md transition-shadow">
            <div class="flex justify-between items-start">
                <div>
                    <h3 class="text-xl font-bold text-gray-800 dark:text-white font-sans">${item.term}</h3>
                    <p class="text-2xl text-purple-600 dark:text-purple-400 devanagari mt-1">${item.dev}</p>
                </div>
                <span class="text-xs uppercase tracking-wider font-bold px-2 py-1 rounded ${item.type === 'upasarga' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}">
                    ${item.type}
                </span>
            </div>
            <p class="mt-3 text-gray-600 dark:text-gray-300 text-sm italic">"${item.meaning}"</p>
            <div class="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                <p class="text-xs text-gray-500 dark:text-gray-400 font-mono">Ex: ${item.example}</p>
            </div>
        </div>
    `).join('');

    // WRAPPER ADDED HERE
    container.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">${itemsHtml}</div>`;
}

// --- NEW REFERENCE LOGIC (Roots, Vocab, Derivations) ---
function openReferenceModal() {
    const modal = document.getElementById('reference-modal');
    const box = document.getElementById('reference-modal-box');
    
    // Reset view
    if(document.getElementById('grammar-search')) {
        document.getElementById('grammar-search').value = '';
    }
    filterGrammar('all'); 

    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.remove('opacity-0');
        box.classList.remove('scale-95');
        box.classList.add('scale-100');
    }, 10);
}

function closeReferenceModal() {
    const modal = document.getElementById('reference-modal');
    const box = document.getElementById('reference-modal-box');
    
    modal.classList.add('opacity-0');
    box.classList.remove('scale-100');
    box.classList.add('scale-95');
    setTimeout(() => {
        modal.classList.add('hidden');
    }, 300);
}

// Search Listener
document.addEventListener('DOMContentLoaded', () => {
    const gSearch = document.getElementById('grammar-search');
    if (gSearch) {
        gSearch.addEventListener('keyup', renderGrammarList);
    }
});

// --- Added Nov 25, 2025 ---
/**
 * Merges high-quality TeX data into the existing database.
 * Converts arrays of strings into HTML with <br> tags.
 */
function applyTextOverrides() {
        // 3. APPLY DATA OVERRIDES (Modular Architecture)
    console.log("Applying Data Modules...");

    // Helper to merge data safely
    const mergeData = (sourceDB, targetField) => {
        if (typeof sourceDB === 'undefined') return;
        for (const [key, data] of Object.entries(sourceDB)) {
            const [c, v] = key.split(':');
            const verses = CHAPTER_DATA_DB[c];
            if (verses) {
                const target = verses.find(x => x.verse_num === key);
                if (target) {
                    // Replace the specific field (e.g., target.translations = data)
                    target[targetField] = data;
                }
            }
        }
    };

    // A. Sanskrit & IAST (from verse-text.js)
    if (typeof VERSE_TEXT_OVERRIDES !== 'undefined') {
        for (const [key, data] of Object.entries(VERSE_TEXT_OVERRIDES)) {
            const [c, v] = key.split(':');
            const verses = CHAPTER_DATA_DB[c];
            if (verses) {
                const target = verses.find(x => x.verse_num === key);
                if (target) {
                    if (data.sa) target.sanskrit = data.sa.join('<br>'); // Join array lines
                    if (data.iast) target.iast = data.iast.join('<br>');
                }
            }
        }
    }

    // B. Translations (from verse-translations.js)
    mergeData((typeof VERSE_TRANSLATIONS !== 'undefined' ? VERSE_TRANSLATIONS : undefined), 'translations');

    // C. Commentaries (from verse-commentaries.js)
    mergeData((typeof VERSE_COMMENTARIES !== 'undefined' ? VERSE_COMMENTARIES : undefined), 'commentaries');
            }


// --- CORE LOGIC & EVENT LISTENERS ---

    document.addEventListener('DOMContentLoaded', () => { 
    // 1. Re-bind DOM elements (in case they were null when globals.js ran)
    // This ensures elements that might load slowly are caught

    verseContainer = document.getElementById('verse-container');
    chapterSelect = document.getElementById('chapter-select');
    verseSelect = document.getElementById('verse-select');
    themeToggle = document.getElementById('theme-toggle');
    searchResultsContainer = document.getElementById('search-results-container');
    searchInput = document.getElementById('search-input'); // Re-bind global
    // Add to Modal Containers
    chapterInfoModal = document.getElementById('chapter-info-modal'); // NEW

    // Add to Modal Boxes
    chapterInfoBox = document.getElementById('chapter-info-box'); // NEW
    // ... (other re-binds happen automatically via window object)

    loadSettings(); 
    
    // Safety check for all loaded data
    if (typeof CHAPTER_DATA_DB === 'undefined' || typeof EPITHET_DB === 'undefined' || typeof THEMES === 'undefined') {
        console.error("CRITICAL ERROR: Data files are not loaded.");
        alert("Error: Data files missing.");
        return;
    }
    // --- Added Nov 25, 2025 ---
    applyTextOverrides();
    // ---
    // Initialize Logic
    buildEpithetRegex(); 
    populateThemePicker(); 
    window.DATA_READY.then(() => {
    populateChapterSelect();
    setupVerseObserver(); 
    loadChapter(1); 
    });window.DATA_READY.then(() => {
  // Data-dependent initialization
  buildEpithetRegex();
  populateThemePicker();
  populateChapterSelect();

  // DOM / UI setup
  setupVerseObserver();

  // Initial content
  loadChapter(1);
}).catch((e) => {
  console.error("DATA_READY failed:", e);
  alert("Critical: data failed to load. See console.");
});


    // --- Event Listeners ---
    
    if (chapterSelect) {
        chapterSelect.addEventListener('change', (e) => {
            const currentSimpleVerse = verseSelect.value ? verseSelect.value.split(':')[1] : '1';
            loadChapter(e.target.value, currentSimpleVerse); 
        });
    }
    
    if (verseSelect) {
        verseSelect.addEventListener('change', (e) => {
            jumpToVerseFromSelect(e.target.value);
        });
    }
    
    if (searchInput) {
        searchInput.addEventListener('keyup', (e) => {
            const query = searchInput.value.trim();
            searchClearBtn.classList.toggle('hidden', query.length === 0);
            if (e.key === 'Enter' && query.length > 2) {
                performSearch(query.toLowerCase());
            } else if (query.length === 0) {
                clearSearch(); 
            }
        });
    }
    
    if (aiChatQuery) {
        aiChatQuery.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') handleAiChatSubmit();
        });
    }

    // Scroll Interruption Listeners
    window.addEventListener('wheel', () => { isJumping = null; }, { passive: true });
    window.addEventListener('touchstart', () => { isJumping = null; }, { passive: true });
    
    // Keyboard Navigation
    document.addEventListener('keydown', (e) => {
        const activeEl = document.activeElement.tagName;
        if (activeEl === 'INPUT' || activeEl === 'TEXTAREA') return;
        
        if (!aiChatModal.classList.contains('hidden') || !settingsModal.classList.contains('hidden')) return;

        switch (e.key) {
            case 'ArrowRight': e.preventDefault(); goToNextVerse(); break;
            case 'ArrowLeft': e.preventDefault(); goToPrevVerse(); break;
            case 'ArrowDown': e.preventDefault(); goToNextChapter(); break;
            case 'ArrowUp': e.preventDefault(); goToPrevChapter(); break;
        }
    });
});

// --- ARCHITECTURE MODAL FUNCTIONS ADDED NOV 25, 2025---

function openArchModal() {
    // Re-bind in case of lazy load
    archModal = document.getElementById('arch-modal');
    archModalBox = document.getElementById('arch-modal-box');

    archModal.classList.remove('hidden');
    archModal.classList.add('flex');
    setTimeout(() => {
        archModal.classList.add('opacity-100');
        archModalBox.classList.add('opacity-100', 'scale-100');
    }, 10);
}

function closeArchModal() {
    archModal.classList.remove('opacity-100');
    archModalBox.classList.remove('opacity-100', 'scale-100');
    archModalBox.classList.add('opacity-0', 'scale-95');
    setTimeout(() => {
        archModal.classList.add('hidden');
        archModal.classList.remove('flex');
    }, 300);
}

// --- DICTIONARY MODAL FUNCTIONS ---

function openDictionaryModal() {
    const modal = document.getElementById('dict-modal');
    const box = document.getElementById('dict-modal-box');
    
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    setTimeout(() => {
        modal.classList.add('opacity-100');
        box.classList.add('opacity-100', 'scale-100');
        // Auto-focus input
        document.getElementById('dict-search-input').focus();
    }, 10);
}

function closeDictionaryModal() {
    const modal = document.getElementById('dict-modal');
    const box = document.getElementById('dict-modal-box');
    
    modal.classList.remove('opacity-100');
    box.classList.remove('opacity-100', 'scale-100');
    box.classList.add('opacity-0', 'scale-95');
    setTimeout(() => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }, 300);
}

async function handleDictSearch() {
    const input = document.getElementById('dict-search-input');
    const resultsDiv = document.getElementById('dict-results');
    const sourceSelect = document.getElementById('dict-source-select'); // <-- NEW
    
    const query = input.value.trim();
    const source = sourceSelect ? sourceSelect.value : 'mw'; // <-- Default to MW

    if (!query) return;

    // Show loading state
    resultsDiv.innerHTML = `
        <div class="flex items-center justify-center h-40">
            <div class="loader w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
        </div>`;

try {
        // Pass the source ('mw' or 'apte' or 'aptehindi') to the manager
        let definitions = await lookupDictionary(query, source);

        if (definitions) {
            // --- FIX: Handle Apte Hindi (String) vs MW (Array) ---
            if (!Array.isArray(definitions)) {
                definitions = [definitions]; // Wrap string in an array
            }
            // -----------------------------------------------------

            if (definitions.length > 0) {
                resultsDiv.innerHTML = definitions.map(def => `
                    <div class="mb-4 pb-4 border-b border-gray-200 dark:border-gray-700 last:border-0">
                        <h4 class="text-xl font-bold text-teal-700 dark:text-teal-400 mb-2 devanagari">
                            ${query} <span class="text-xs text-gray-400 uppercase font-mono">(${source})</span>
                        </h4>
                        <p class="text-lg text-gray-800 dark:text-gray-200 leading-relaxed">${def}</p>
                    </div>
                `).join('');
            } else {
                // ... (Empty results logic) ...
                showNotFound();
            }
        } else {
            // Case: definitions is null/undefined
             showNotFound();
        }
    } catch (e) {
        console.error("Dictionary Error:", e); // Check Console for red text!
        resultsDiv.innerHTML = `<p class="text-red-500">Error loading data: ${e.message}</p>`;
    }

    function showNotFound() {
        const dictName = source === 'mw' ? 'Monier-Williams' : (source === 'aptehindi' ? 'Apte Hindi' : 'Apte');
        resultsDiv.innerHTML = `
            <div class="text-center mt-10">
                <p class="text-xl font-bold text-gray-400">Not Found</p>
                <p class="text-sm text-gray-500 mt-2">No entry found for "${query}" in ${dictName}.</p>
            </div>`;
    }}
// Optional: Search on "Enter" key
document.addEventListener('DOMContentLoaded', () => {
    // ... existing listeners ...

    // Add an event listener to the dropdown to change placeholder
document.getElementById('dict-source-select')?.addEventListener('change', (e) => {
    const input = document.getElementById('dict-search-input');
    if (e.target.value === 'mwe') {
        input.placeholder = "Enter English Word (e.g. Abandon)...";
        input.classList.remove('devanagari'); // Use standard font
    } else {
        input.placeholder = "Enter Sanskrit Word (e.g. धर्म)...";
        input.classList.add('devanagari');
    }
});
    
    const dictInput = document.getElementById('dict-search-input');
    if (dictInput) {
        dictInput.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') handleDictSearch();
        });
    }
});

// --- LIGHTBOX FUNCTIONS ---

function openLightbox(imageSrc, caption) {
    lightboxModal = document.getElementById('lightbox-modal');
    lightboxImg = document.getElementById('lightbox-img');
    lightboxCaption = document.getElementById('lightbox-caption');

    lightboxImg.src = imageSrc;
    lightboxCaption.textContent = caption;

    lightboxModal.classList.remove('hidden');
    lightboxModal.classList.add('flex');
    
    // Small delay to allow display:flex to apply before opacity transition
    setTimeout(() => {
        lightboxModal.classList.remove('opacity-0');
    }, 10);
}

function closeLightbox() {
    lightboxModal.classList.add('opacity-0');
    setTimeout(() => {
        lightboxModal.classList.add('hidden');
        lightboxModal.classList.remove('flex');
        lightboxImg.src = ''; // Clear source
    }, 300);
}