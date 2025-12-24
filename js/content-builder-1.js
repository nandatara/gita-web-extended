function populateChapterSelect() {
    if (typeof CHAPTER_DATA_DB === 'undefined' || Object.keys(CHAPTER_DATA_DB).length === 0) {
        console.error("Data not loaded when populateChapterSelect was called.");
        return;
    }
    
    const chapterCount = Object.keys(CHAPTER_DATA_DB).length;
    
    for (let i = 1; i <= chapterCount; i++) {
        if (CHAPTER_DATA_DB[i]) {
            const option = document.createElement('option');
            option.value = i;
            option.textContent = `Chapter ${i}`;
            chapterSelect.appendChild(option);
        }
    }
}

function populateVerseSelect(chapterNum) {
    const verses = CHAPTER_DATA_DB[chapterNum];
    if (!verses) return;
    
    verseSelect.innerHTML = ''; 
    
    verses.forEach((verse, index) => {
        const simpleVerseNum = verse.verse_num.split(':')[1]; 
        const option = document.createElement('option');
        option.value = verse.verse_num; 
        option.textContent = simpleVerseNum;
        verseSelect.appendChild(option);
    });
}

// --- MAIN CARD BUILDER ---

function createVerseCard(verse, index) {
    const card = document.createElement('div');
    card.id = `verse-${verse.verse_num.replace(':', '-')}`;
    card.setAttribute('data-verse-num', verse.verse_num); 
    card.className = "verse-card rounded-xl shadow-lg p-6 mb-6 transition-all duration-500";
    card.style.backgroundColor = "var(--color-bg-card)";
    
    // Sanitized data for AI Context
    const aiContext = `IAST: ${verse.iast}\nWord Meanings: ${verse.word_meanings}`.trim();
    const sanitizedAiContext = aiContext.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/'/g, "\\'");
    const sanitizedIast = verse.iast.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/'/g, "\\'");
    
    // 1. Header
// 1. Header with Grammar Dropdown
    const header = document.createElement('div');
    header.className = "flex justify-between items-center mb-4";
    
    // --- GRAMMAR MENU HTML ---
    const grammarMenuHTML = `
    <div class="grammar-dropdown">
        <button class="p-2 rounded-full hover:bg-purple-500 transition-all" style="background-color: var(--color-bg-main); color: var(--color-text-main);" title="Grammar Lab">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
        </button>
        
        <div class="grammar-menu">
            <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'padaccheda')">1. Padaccheda</div>
            
            <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'definitions')">2. Definitions (संज्ञा)</div>
            
            <div class="grammar-item has-submenu">
                3. Sandhi
                <div class="grammar-submenu">
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'sandhi', 'visarga')">Visarga</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'sandhi', 'ac')">Ac (Vowel)</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'sandhi', 'vyanjan')">Vyanjan (Consonant)</div>
                </div>
            </div>

            <div class="grammar-item has-submenu">
                4. Karak (Vibhakti)
                <div class="grammar-submenu">
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'karak', 'prathama')">Prathama (Nom)</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'karak', 'dvitiya')">Dvitiya (Acc)</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'karak', 'tritiya')">Tritiya (Instr)</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'karak', 'chaturthi')">Chaturthi (Dat)</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'karak', 'panchami')">Panchami (Abl)</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'karak', 'shasthi')">Shasthi (Gen)</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'karak', 'saptami')">Saptami (Loc)</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'karak', 'sambodhana')">Sambodhana (Voc)</div>
                </div>
            </div>

            <div class="grammar-item has-submenu">
                5. Declension
                <div class="grammar-submenu">
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'declension', 'vowel')">Vowel Ending (Ajanta)</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'declension', 'consonant')">Consonant Ending (Halanta)</div>
                </div>
            </div>

            <div class="grammar-item has-submenu">
                6. Conjugation (Ganas)
                <div class="grammar-submenu">
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'conjugation', '1-bhvadi')">1. Bhvādi</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'conjugation', '2-adadi')">2. Adādi</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'conjugation', '3-juhotyadi')">3. Juhotyādi</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'conjugation', '4-divadi')">4. Divādi</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'conjugation', '5-svadi')">5. Svādi</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'conjugation', '6-tudadi')">6. Tudādi</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'conjugation', '7-rudhadi')">7. Rudhādi</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'conjugation', '8-tanadi')">8. Tanādi</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'conjugation', '9-kryadi')">9. Kryādi</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'conjugation', '10-curadi')">10. Curādi</div>
                </div>
            </div>

            <div class="grammar-item has-submenu">
                7. Pratyayas
                <div class="grammar-submenu">
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'pratyaya', 'stree')">Strī (Feminine)</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'pratyaya', 'kridant')">Kṛdanta (Verbal)</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'pratyaya', 'taddhita')">Taddhita (Nominal)</div>
                </div>
            </div>

            <div class="grammar-item has-submenu">
                8. Samas
                <div class="grammar-submenu">
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'samas', 'avyayibhava')">Avyayībhāva</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'samas', 'tatpurusha')">Tatpuruṣa</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'samas', 'karmadharaya')">Karmadhāraya</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'samas', 'dvigu')">Dvigu</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'samas', 'bahuvrihi')">Bahuvrīhi</div>
                    <div class="grammar-item" onclick="openGrammarModule('${verse.verse_num}', 'samas', 'dvandva')">Dvandva</div>
                </div>
            </div>
        </div>
    </div>
    `;

    header.innerHTML = `
        <h2 class="text-2xl font-bold" style="color: var(--color-text-header);">${verse.verse_num}</h2>
        <div class="flex space-x-2 items-center">
            <button onclick="openAiChat('${verse.verse_num}', '${sanitizedIast}', '${sanitizedAiContext}')" class="p-2 rounded-full hover:bg-blue-500 transition-all" style="background-color: var(--color-bg-main); color: var(--color-text-main);" title="Ask Gita Guide">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
            </button>
            <button onclick="playSanskritAudio(this, '${verse.verse_num}')" class="p-2 rounded-full hover:bg-orange-500 transition-all" style="background-color: var(--color-bg-main); color: var(--color-text-main);" title="Play Sanskrit">
                <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clip-rule="evenodd"></path></svg>
            </button>
            
            ${grammarMenuHTML}

        </div>
    `;    
    // 2. Interactive Sanskrit Text
    const sanskritEl = document.createElement('p');
    sanskritEl.className = "devanagari mb-4 leading-loose";
    sanskritEl.innerHTML = wrapWords(verse.sanskrit, 'sa'); 

    // 3. Interactive IAST Text
    const iastEl = document.createElement('p');
    iastEl.className = "iast mb-4 leading-loose";
    const iastWithEpithets = highlightEpithets(verse.iast); 
    iastEl.innerHTML = wrapWords(iastWithEpithets, 'en'); 

    // 4. Meanings & Tabs
    const meaningsEl = document.createElement('div');
    meaningsEl.className = "mb-6";
    meaningsEl.innerHTML = `
        <h4 class="font-semibold text-sm uppercase mb-2" style="color: var(--color-text-dim);">Word-by-Word</h4>
        <p class="text-xl" style="color: var(--color-text-main); line-height: 1.875rem;">${verse.word_meanings}</p>
    `;

    const tabsEl = createTabsInterface(verse.translations, verse.commentaries, index);

    card.appendChild(header);
    card.appendChild(sanskritEl);
    card.appendChild(iastEl);
    card.appendChild(meaningsEl);
    card.appendChild(tabsEl);
    
    return card;
}

// --- HELPER: WRAP WORDS FOR INTERACTION ---
function wrapWords(text, lang) {
    if (!text) return '';
    
    // Split by spaces but preserve HTML tags (<br>, <span...>) and punctuation
    return text.split(/(\s+|&nbsp;|<[^>]+>|[।॥,\|])/).map(chunk => {
        // Skip spaces, tags, or punctuation
        if (chunk.match(/^\s*$/) || chunk.startsWith('<') || chunk.match(/^[।॥,\|]+$/)) return chunk; 
        
        const rawWord = chunk.trim();
        if (!rawWord) return chunk;

        // Return interactive span
        return `<span class="interactive-word" 
                      onmouseenter="showGlossaryTooltip(event, '${rawWord}')" 
                      onmouseleave="hideEpithet()">${chunk}</span>`;
    }).join('');
}

// --- SMART TOOLTIP LOGIC (BILINGUAL) ---
function showGlossaryTooltip(event, word) {
    const tooltip = document.getElementById('epithet-tooltip');
    const title = document.getElementById('epithet-tooltip-title');
    const text = document.getElementById('epithet-tooltip-text');
    
    if (!tooltip) return;

    let enMeaning = "";
    let hiMeaning = "";
    
    const isDevanagari = /[अ-ह]/.test(word);
    const cleanWord = word.replace(/[।,\|]/g, '').trim();

    if (isDevanagari) {
        // --- 1. DEVANAGARI INPUT ---
        
        // A. Hindi Lookup
        if (typeof GLOSSARY_HI !== 'undefined') {
            const term = cleanWord;
            if (GLOSSARY_HI[term]) hiMeaning = GLOSSARY_HI[term];
            // Restoration (Fix for Dhritarashtra in Sanskrit)
            else if (GLOSSARY_HI[term + 'ः']) hiMeaning = GLOSSARY_HI[term + 'ः']; 
            else if (GLOSSARY_HI[term + 'म्']) hiMeaning = GLOSSARY_HI[term + 'म्'];
            // Trimming
            else if (term.endsWith('ः') && GLOSSARY_HI[term.slice(0, -1)]) hiMeaning = GLOSSARY_HI[term.slice(0, -1)];
            else if (term.endsWith('म्') && GLOSSARY_HI[term.slice(0, -1)]) hiMeaning = GLOSSARY_HI[term.slice(0, -1)];
            else if (term.endsWith('े') && GLOSSARY_HI[term.slice(0, -1)]) hiMeaning = GLOSSARY_HI[term.slice(0, -1)]; 
            else if (term.endsWith('ाः') && GLOSSARY_HI[term.slice(0, -2)]) hiMeaning = GLOSSARY_HI[term.slice(0, -2)]; 
        }

        // B. English Lookup (via Bridge)
        if (typeof devanagariToIastMap !== 'undefined') {
            let iastRef = "";
            if (devanagariToIastMap[cleanWord]) iastRef = devanagariToIastMap[cleanWord];
            // Restoration for Bridge
            else if (devanagariToIastMap[cleanWord + 'ः']) iastRef = devanagariToIastMap[cleanWord + 'ः'];
            else if (devanagariToIastMap[cleanWord + 'म्']) iastRef = devanagariToIastMap[cleanWord + 'म्'];

            if (iastRef && typeof GLOSSARY_EN !== 'undefined') {
                enMeaning = findDefinitionIAST(GLOSSARY_EN, iastRef);
            }
        }

    } else {
        // --- 2. IAST INPUT (English) ---
        
        // A. English Lookup (Direct)
        if (typeof GLOSSARY_EN !== 'undefined') {
            enMeaning = findDefinitionIAST(GLOSSARY_EN, cleanWord);
        }
    }

    // If no definition found, don't show tooltip
    if (!enMeaning && !hiMeaning) return;

    // Build Content
    title.textContent = cleanWord;
    text.innerHTML = `
        ${enMeaning ? `<div class="mb-2 pb-2 border-b border-gray-500/30"><strong class="text-blue-400">🇬🇧</strong> <span class="text-gray-200">${enMeaning}</span></div>` : ''}
        ${hiMeaning ? `<div><strong class="text-orange-400">🇮🇳</strong> <span class="devanagari text-lg text-gray-200">${hiMeaning}</span></div>` : ''}
    `;
    
    const rect = event.target.getBoundingClientRect();
    let top = window.scrollY + rect.top - tooltip.offsetHeight - 10;
    let left = window.scrollX + rect.left;
    
    if (left + 300 > window.innerWidth) left = window.innerWidth - 310;
    if (top < window.scrollY) top = window.scrollY + rect.bottom + 10;

    tooltip.style.top = `${top}px`;
    tooltip.style.left = `${left}px`;
    tooltip.classList.add('visible');
}

// --- HELPER: IAST LOOKUP (Updated with Restoration) ---
// --- HELPER: Normalize IAST (Matches the Ingest Script logic) ---
// --- HELPER: Normalize IAST (Matches Ingest Logic) ---
function normalizeIAST(word) {
    if (!word) return "";
    let norm = word.toLowerCase().trim();
    
    // 1. Remove Hyphens
    norm = norm.replace(/-/g, '');

    // 2. Standardize Variants
    norm = norm.replace(/kṣh/g, 'kṣ'); 
    norm = norm.replace(/ṛi/g, 'ṛ');   
    norm = norm.replace(/ch/g, 'c');   
    
    // 3. THE FIX: Map 'śh'/'sh' to 'ṣ'
    norm = norm.replace(/śh/g, 'ṣ');   
    norm = norm.replace(/sh/g, 'ṣ');   
    
    return norm;
}

// --- HELPER: IAST LOOKUP (Updated with Normalization) ---
function findDefinitionIAST(db, rawTerm) {
    if (!db || !rawTerm) return null;
    
    // 1. Try Raw Term first (Exact match)
    let term = rawTerm.toLowerCase().trim();
    if (db[term]) return db[term];

    // 2. Try Normalized Term (Cleaned up)
    // This fixes "dhṛitarāśhtra" -> "dhṛtarāṣṭra" to match the Glossary
    let normTerm = normalizeIAST(term);
    if (db[normTerm]) return db[normTerm];

    // 3. Try Variations on Normalized Term (Restoration & Stemming)
    // Restore Visarga (arjuna -> arjunaḥ)
    if (db[normTerm + 'ḥ']) return db[normTerm + 'ḥ'];
    if (db[normTerm + 'h']) return db[normTerm + 'h']; 
    
    // Restore Anusvara (phala -> phalam)
    if (db[normTerm + 'm']) return db[normTerm + 'm'];
    if (db[normTerm + 'ṃ']) return db[normTerm + 'ṃ'];

    // Remove Case Endings (Stemming)
    // Locative 'e' -> 'a' (kshetre -> kshetra)
    if (normTerm.endsWith('e') && db[normTerm.slice(0, -1) + 'a']) return db[normTerm.slice(0, -1) + 'a'];
    // Plural 'ah' -> 'a' (narah -> nara)
    if (normTerm.endsWith('āḥ') && db[normTerm.slice(0, -2) + 'a']) return db[normTerm.slice(0, -2) + 'a'];
    // Sandhi 'o' -> 'a' (arjuno -> arjuna)
    if (normTerm.endsWith('o') && db[normTerm.slice(0, -1) + 'a']) return db[normTerm.slice(0, -1) + 'a'];

    return null;
}
// --- TABS INTERFACE (Unchanged) ---
function createTabsInterface(translations, commentaries, verseIndex) {
    const container = document.createElement('div');
    
    const content = {
        en: {
            translations: (translations || []).filter(t => t.lang === 'english'),
            commentaries: (commentaries || []).filter(c => c.lang === 'english')
        },
        hi: {
            translations: (translations || []).filter(t => t.lang === 'hindi'),
            commentaries: (commentaries || []).filter(c => c.lang === 'hindi')
        },
        sa: {
            translations: (translations || []).filter(t => t.lang === 'sanskrit'),
            commentaries: (commentaries || []).filter(c => c.lang === 'sanskrit')
        }
    };

    const tabButtons = document.createElement('div');
    tabButtons.className = "lang-tab-bar";
    const tabContents = document.createElement('div');
    tabContents.className = "mt-4";

    let isFirstLangTab = true;

    const createContentGroup = (items, title, uniqueIdPrefix) => {
        if (!items || items.length === 0) return ''; 

        const textId = `${uniqueIdPrefix}-text`;
        
        let options = '';
        items.forEach((item, index) => {
            const escapedText = item.text.replace(/"/g, '&quot;').replace(/\n/g, '<br>'); 
            options += `<option value="${escapedText}" data-lang="${item.lang}">${item.author}</option>`;
        });
        
         const selectElForRender = `
            <select class="content-select" onchange="
                (function() {
                    const textEl = document.getElementById('${textId}');
                    textEl.innerHTML = highlightEpithets(event.target.value); 
                    const selectedLang = event.target.options[event.target.selectedIndex].getAttribute('data-lang');
                    if (selectedLang === 'sanskrit') {
                        textEl.classList.add('sanskrit-commentary');
                    } else {
                        textEl.classList.remove('sanskrit-commentary');
                    }
                })()
            ">
                ${options}
            </select>
        `;

        const initialText = highlightEpithets(items[0].text.replace(/\n/g, '<br>'));
        const initialLangClass = items[0].lang === 'sanskrit' ? 'sanskrit-commentary' : '';

        return `
            <div class="mb-4">
                <h4 class="font-semibold text-sm uppercase mb-2" style="color: var(--color-text-dim);">${title} (${items.length})</h4>
                ${selectElForRender}
                <div id="${textId}" class="content-text ${initialLangClass}">${initialText}</div>
            </div>
        `;
    };

    const languages = [
        { key: 'en', name: 'English' },
        { key: 'hi', name: 'हिन्दी (Hindi)' },
        { key: 'sa', name: 'संस्कृत (Sanskrit)' }
    ];

    languages.forEach(lang => {
        const langContent = content[lang.key];
        const hasTranslations = langContent.translations.length > 0;
        const hasCommentaries = langContent.commentaries.length > 0;

        if (hasTranslations || hasCommentaries) {
            const langTabId = `v${verseIndex}-lang-${lang.key}`;
            const isActive = isFirstLangTab;
            isFirstLangTab = false;

            const button = document.createElement('button');
            button.className = `lang-tab-button ${isActive ? 'active' : ''}`;
            button.textContent = lang.name;
            button.setAttribute('onclick', `showLangTab(event, '${langTabId}')`);
            tabButtons.appendChild(button);

            const panel = document.createElement('div');
            panel.id = langTabId;
            panel.className = `lang-tab-content ${isActive ? 'active' : ''}`;
            
            let panelHTML = '';
            if (hasTranslations) {
                panelHTML += createContentGroup(langContent.translations, 'Translations', `${langTabId}-tr`);
            }
            if (hasCommentaries) {
                panelHTML += createContentGroup(langContent.commentaries, 'Commentaries', `${langTabId}-co`);
            }
            
            panel.innerHTML = panelHTML;
            tabContents.appendChild(panel);
        }
    });

    container.appendChild(tabButtons);
    container.appendChild(tabContents);
    return container;
}

function showLangTab(event, tabId) {
    const button = event.currentTarget;
    const card = button.closest('.verse-card'); 
    if (!card) return;
    
    const tabContainer = card.querySelector('.lang-tab-bar');
    const contentContainer = tabContainer.nextElementSibling;

    contentContainer.querySelectorAll('.lang-tab-content').forEach(panel => {
        panel.classList.remove('active');
    });
    tabContainer.querySelectorAll('.lang-tab-button').forEach(btn => {
        btn.classList.remove('active');
    });

    const activePanel = contentContainer.querySelector(`#${tabId}`);
    if (activePanel) {
        activePanel.classList.add('active');
    }
    button.classList.add('active');
}