// --- STATISTICS & CONCORDANCE MANAGER (Bilingual Support) ---

let isConcordanceMode = false;
let globalTokenMap = {}; 
let devanagariToIastMap = {}; 

// --- MODAL FUNCTIONS ---
function openStatsModal() {
    if (!statsModal) statsModal = document.getElementById('stats-modal');
    if (!statsModalBox) statsModalBox = document.getElementById('stats-modal-box');

    // 1. Ensure Stats are calculated
    if (typeof statsTotalChapters !== 'undefined' && statsTotalChapters && statsTotalChapters.textContent === '...') {
        calculateAndDisplayStats();
    }
    
    // 2. Build the Script Map (The Bridge) if missing
    if (Object.keys(devanagariToIastMap).length === 0 && typeof GRAMMAR_DB !== 'undefined') {
        buildScriptMap();
    }

    // 3. Reset View
    isConcordanceMode = false;
    updateStatsView();
    
    if (statsModal) {
        statsModal.classList.remove('hidden');
        statsModal.classList.add('flex');
        setTimeout(() => {
            if (statsModal) statsModal.classList.add('opacity-100');
            if (statsModalBox) statsModalBox.classList.add('opacity-100', 'scale-100');
        }, 10);
    }
}

function closeStatsModal() {
    if (!statsModal) statsModal = document.getElementById('stats-modal');
    if (!statsModalBox) statsModalBox = document.getElementById('stats-modal-box');

    if (statsModal) statsModal.classList.remove('opacity-100');
    if (statsModalBox) statsModalBox.classList.remove('opacity-100', 'scale-100');
    if (statsModalBox) statsModalBox.classList.add('opacity-0', 'scale-95');
    
    setTimeout(() => {
        if (statsModal) {
            statsModal.classList.add('hidden');
            statsModal.classList.remove('flex');
        }
    }, 300);
}

function buildScriptMap() {
    // Map Devanagari words to their IAST counterparts using the Grammar DB
    for (const verseKey in GRAMMAR_DB) {
        const data = GRAMMAR_DB[verseKey];
        if (data.padaccheda && data.padaccheda_sa) {
            data.padaccheda_sa.forEach((saWord, index) => {
                const iastWord = data.padaccheda[index];
                if (saWord && iastWord) {
                    devanagariToIastMap[saWord] = iastWord;
                }
            });
        }
    }
}

function toggleConcordanceMode() {
    isConcordanceMode = !isConcordanceMode;
    updateStatsView();
}

function updateStatsView() {
    // Re-bind in case of stale references
    if (!statsDashboardView) statsDashboardView = document.getElementById('stats-dashboard-view');
    if (!statsConcordanceView) statsConcordanceView = document.getElementById('stats-concordance-view');
    if (!statsToggleBtn) statsToggleBtn = document.getElementById('stats-toggle-btn');
    if (!concordanceList) concordanceList = document.getElementById('concordance-list');

    if (isConcordanceMode) {
        statsDashboardView.classList.add('hidden');
        statsConcordanceView.classList.remove('hidden');
        statsConcordanceView.classList.add('flex');
        statsToggleBtn.textContent = "Back to Dashboard";
        
        // Only build list if empty
        if (concordanceList.children.length === 0) {
            buildConcordanceList();
        }
    } else {
        statsConcordanceView.classList.add('hidden');
        statsConcordanceView.classList.remove('flex');
        statsDashboardView.classList.remove('hidden');
        statsToggleBtn.textContent = "View Word Index";
    }
}

// --- CONCORDANCE LOGIC ---

function buildConcordanceList() {
    if (Object.keys(globalTokenMap).length === 0) return;

    concordanceList.innerHTML = '<div class="col-span-full text-center p-4">Loading Index...</div>';

    // Sort alphabetically by Sanskrit
    const sortedWords = Object.keys(globalTokenMap).sort((a, b) => a.localeCompare(b, 'sa'));

    setTimeout(() => {
        concordanceList.innerHTML = '';
        const fragment = document.createDocumentFragment();
        
        sortedWords.forEach(word => {
            const count = globalTokenMap[word];
            const btn = document.createElement('button');
            
            let enMeaning = "";
            let hiMeaning = "";
            
            // 1. ENGLISH LOOKUP (Via IAST Bridge)
            let iastRef = devanagariToIastMap[word] || ""; 
            if (typeof GLOSSARY_EN !== 'undefined' && iastRef) {
                enMeaning = findDefinitionIAST(GLOSSARY_EN, iastRef);
            }

            // 2. HINDI LOOKUP (Direct Devanagari)
            if (typeof GLOSSARY_HI !== 'undefined') {
                hiMeaning = findDefinitionDevanagari(GLOSSARY_HI, word);
            }

            // 3. Determine Dot Color
            let dotColor = ""; 
            if (enMeaning && hiMeaning) dotColor = "bg-green-500";      // Both
            else if (enMeaning) dotColor = "bg-blue-400";              // English only
            else if (hiMeaning) dotColor = "bg-orange-400";            // Hindi only
            else dotColor = "bg-gray-200 opacity-20";                  // None
            
            const defIndicator = `<span class="w-2 h-2 rounded-full ${dotColor} inline-block ml-2 shadow-sm"></span>`;

            // 4. Build Tooltip
            let tooltipText = "";
            if (enMeaning) tooltipText += `🇬🇧 ${enMeaning}\n\n`;
            if (hiMeaning) tooltipText += `🇮🇳 ${hiMeaning}`;
            
            btn.className = "text-left p-2 rounded hover:bg-orange-100 dark:hover:bg-orange-900 transition-colors border border-transparent hover:border-orange-300 flex justify-between items-center group relative";
            
            if (tooltipText) {
                btn.setAttribute('title', tooltipText.trim());
            }

            // Click Action: Search for the word
            btn.onclick = () => {
                closeStatsModal();
                setTimeout(() => {
                    if (searchInput) searchInput.value = word;
                    if (searchClearBtn) searchClearBtn.classList.remove('hidden');
                    performSearch(word);
                }, 300);
            };

            btn.innerHTML = `
                <div class="flex items-center">
                    <span class="devanagari text-lg leading-none">${word}</span>
                    ${defIndicator}
                </div>
                <span class="text-xs text-gray-400 group-hover:text-orange-500 font-mono">${count}</span>
            `;
            
            fragment.appendChild(btn);
        });
        
        concordanceList.appendChild(fragment);
    }, 10);
}

// --- HELPER: IAST LOOKUP (English) ---
function findDefinitionIAST(db, rawTerm) {
    if (!db || !rawTerm) return null;
    const term = rawTerm.toLowerCase().trim();

    if (db[term]) return db[term]; // Exact
    if (term.endsWith('ḥ') && db[term.slice(0, -1)]) return db[term.slice(0, -1)]; // Visarga
    if (term.endsWith('m') && db[term.slice(0, -1)]) return db[term.slice(0, -1)]; // Anusvara
    if (term.endsWith('ṃ') && db[term.slice(0, -1)]) return db[term.slice(0, -1)]; // Anusvara (IAST)
    if (term.endsWith('e') && db[term.slice(0, -1) + 'a']) return db[term.slice(0, -1) + 'a']; // Locative

    return null;
}

// --- HELPER: DEVANAGARI LOOKUP (Hindi) ---
function findDefinitionDevanagari(db, rawTerm) {
    if (!db || !rawTerm) return null;
    const term = rawTerm.trim();

    // 1. Exact Match
    if (db[term]) return db[term];

    // 2. Simple Trims (Visarga/Anusvara)
    if (term.endsWith('ः') && db[term.slice(0, -1)]) return db[term.slice(0, -1)];
    if (term.endsWith('म्') && db[term.slice(0, -1)]) return db[term.slice(0, -1)];
    if (term.endsWith('ं') && db[term.slice(0, -1)]) return db[term.slice(0, -1)];

    // 3. Aggressive Matra Trimming (Handle Case Endings)
    // Removes final 'e', 'o', 'i', 'aa' to find the root
    const root = term.replace(/[ेोीा]$/, ''); // Regex removes last Matra
    if (root !== term && db[root]) return db[root];
    
    // 4. Try adding 'ः' (Dataset might have Visarga where verse doesn't)
    if (db[term + 'ः']) return db[term + 'ः'];

    return null;
}

function filterConcordance(query) {
    if (!concordanceList) return;
    const buttons = concordanceList.getElementsByTagName('button');
    const lowerQuery = query.toLowerCase();
    
    for (let btn of buttons) {
        const text = btn.innerText.toLowerCase(); 
        if (text.includes(lowerQuery)) {
            btn.classList.remove('hidden');
        } else {
            btn.classList.add('hidden');
        }
    }
}

function calculateAndDisplayStats() {
    if (typeof CHAPTER_DATA_DB === 'undefined') return;

    const totalChapters = Object.keys(CHAPTER_DATA_DB).length;
    let totalVerses = 0;
    let totalTokens = 0;
    globalTokenMap = {}; 
    
    const elTotalTokens = document.getElementById('stats-total-tokens');
    const elUniqueTokens = document.getElementById('stats-unique-tokens');
    const elAvgTokens = document.getElementById('stats-avg-tokens');
    const elTopWordsBody = document.getElementById('stats-top-words-body'); 
    const elRareWordsBody = document.getElementById('stats-rare-words-body');
    const elVerseGrid = document.getElementById('stats-verse-grid');
    
    if (elVerseGrid) elVerseGrid.innerHTML = ''; 

    for (let i = 1; i <= totalChapters; i++) {
        if (CHAPTER_DATA_DB[i]) {
            const chapterVerses = CHAPTER_DATA_DB[i];
            const verseCount = chapterVerses.length;
            totalVerses += verseCount;
            
            chapterVerses.forEach(verse => {
                if (verse.sanskrit) {
                    let text = verse.sanskrit;
                    text = text.replace(/<[^>]*>/g, ' ');
                    text = text.replace(/[।॥\|\-]/g, ' ');
                    text = text.replace(/[0-9\u0966-\u096F]/g, ' ');
                    text = text.replace(/[a-zA-Z\\\{\}]/g, ' '); 
                    text = text.replace(/[\.\,\?\!\:\;\"\'\(\)]/g, ' ');

                    let tokens = text.split(/\s+/).filter(t => t && t.trim().length > 0);
                    totalTokens += tokens.length;
                    tokens.forEach(token => {
                        const word = token.trim();
                        globalTokenMap[word] = (globalTokenMap[word] || 0) + 1;
                    });
                }
            });

            if (elVerseGrid) {
                const card = document.createElement('div');
                card.className = "p-3 rounded-lg border flex justify-between items-center";
                card.style.backgroundColor = "var(--color-bg-input)";
                card.style.borderColor = "var(--color-border-main)";
                card.innerHTML = `
                    <span class="text-sm uppercase font-semibold" style="color: var(--color-text-dim);">Ch ${i}</span>
                    <span class="text-lg font-bold" style="color: var(--color-text-main);">${verseCount}</span>
                `;
                elVerseGrid.appendChild(card);
            }
        }
    }
    
    if (statsTotalChapters) statsTotalChapters.textContent = totalChapters;
    if (statsTotalVerses) statsTotalVerses.textContent = totalVerses;

    if (elTotalTokens) {
        elTotalTokens.textContent = totalTokens.toLocaleString();
        elUniqueTokens.textContent = Object.keys(globalTokenMap).length.toLocaleString();
        const avg = totalVerses > 0 ? (totalTokens / totalVerses).toFixed(1) : "0";
        elAvgTokens.textContent = avg;
    }

    if (elTopWordsBody) {
        elTopWordsBody.innerHTML = '';
        const frequentWords = Object.entries(globalTokenMap)
            .map(([word, count]) => ({ word, count }))
            .sort((a, b) => b.count - a.count) 
            .slice(0, 25);

        frequentWords.forEach((item, index) => {
            const tr = document.createElement('tr');
            tr.className = "border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer";
            tr.onclick = () => { closeStatsModal(); performSearch(item.word); }; 
            tr.innerHTML = `
                <td class="p-2 pl-4 devanagari text-lg select-text"><span class="text-xs text-gray-400 font-sans mr-2 select-none">${index + 1}.</span>${item.word}</td>
                <td class="p-2 font-bold select-none">${item.count}</td>
                <td class="p-2 text-right"><button class="p-1.5 rounded-full hover:bg-orange-100 dark:hover:bg-orange-900 text-orange-600 transition-colors"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg></button></td>
            `;
            elTopWordsBody.appendChild(tr);
        });
    }

    if (elRareWordsBody) {
        elRareWordsBody.innerHTML = '';
        const rareWords = Object.entries(globalTokenMap)
            .map(([word, count]) => ({ word, count }))
            .sort((a, b) => {
                if (a.count !== b.count) return a.count - b.count; 
                return b.word.length - a.word.length; 
            })
            .slice(0, 25);

        rareWords.forEach((item, index) => {
            const tr = document.createElement('tr');
            tr.className = "border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer";
            tr.onclick = () => { closeStatsModal(); performSearch(item.word); }; 
            tr.innerHTML = `
                <td class="p-2 pl-4 devanagari text-lg break-all select-text"><span class="text-xs text-gray-400 font-sans mr-2 select-none">${index + 1}.</span>${item.word}</td>
                <td class="p-2 text-sm text-gray-500 font-mono select-none">${item.word.length}</td>
                <td class="p-2 text-right"><button class="p-1.5 rounded-full hover:bg-orange-100 dark:hover:bg-orange-900 text-orange-600 transition-colors"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg></button></td>
            `;
            elRareWordsBody.appendChild(tr);
        });
    }
}

// ... (end of calculateAndDisplayStats function)

// --- INITIALIZATION ---
// Build the bridge map immediately so other modules (like content-builder) can use it
document.addEventListener('DOMContentLoaded', () => {
    if (typeof GRAMMAR_DB !== 'undefined') {
        buildScriptMap();
    }
});