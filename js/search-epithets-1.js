// --- EPITHET FUNCTIONS ---

function buildEpithetRegex() {
    if (typeof EPITHET_DB === 'undefined') {
        console.warn("Epithet database (epithets.js) not loaded.");
        return;
    }
    const keys = Object.keys(EPITHET_DB);
    if (keys.length === 0) return;
    const regexPattern = `\\b(${keys.join('|')})\\b`;
    epithetRegex = new RegExp(regexPattern, 'gi');
}

function highlightEpithets(text) {
    if (!epithetRegex || !text) {
        return text;
    }
    
    return text.replace(epithetRegex, (match) => {
        const key = Object.keys(EPITHET_DB).find(k => k.toLowerCase() === match.toLowerCase());
        if (key) {
            const escapedKey = key.replace(/'/g, "\\'");
            return `<span class="epithet" 
                        onmouseenter="showEpithet(event, '${escapedKey}')" 
                        onmouseleave="hideEpithet()">${match}</span>`;
        }
        return match; 
    });
}

function showEpithet(event, epithetKey) {
    if (epithetHideTimeout) {
        clearTimeout(epithetHideTimeout);
    }
    
    const data = EPITHET_DB[epithetKey];
    if (!data) return;

    epithetTooltipTitle.textContent = data.title;
    epithetTooltipText.textContent = data.explanation;
    
    const span = event.currentTarget;
    const rect = span.getBoundingClientRect();
    
    epithetTooltip.classList.add('visible'); 
    
    const tooltipRect = epithetTooltip.getBoundingClientRect();

    let top = window.scrollY + rect.top - tooltipRect.height - 10; 
    let left = window.scrollX + rect.left + (rect.width / 2) - (tooltipRect.width / 2);
    
    if (top < window.scrollY) {
        top = window.scrollY + rect.bottom + 10; // Move below
    }
    if (left < 10) {
        left = 10;
    }
    if (left + tooltipRect.width > window.innerWidth - 10) {
        left = window.innerWidth - tooltipRect.width - 10;
    }

    epithetTooltip.style.top = `${top}px`;
    epithetTooltip.style.left = `${left}px`;
    
    epithetTooltip.onmouseenter = () => {
        if (epithetHideTimeout) clearTimeout(epithetHideTimeout);
    };
    epithetTooltip.onmouseleave = hideEpithet;
}

function hideEpithet() {
    epithetHideTimeout = setTimeout(() => {
        epithetTooltip.classList.remove('visible');
    }, 200);
}

// --- NEW: GLOSSARY MODAL LOGIC ---

function openGlossaryModal() {
    const modal = document.getElementById('glossary-modal');
    const modalBox = document.getElementById('glossary-modal-box');
    const container = document.getElementById('epithet-grid-container');
    const input = document.getElementById('epithet-search-input');

    // 1. Populate grid only if empty
    if (container.children.length === 0) {
        renderGlossaryGrid(container);
    }
    
    // 2. Reset the filter input every time we open the modal
    if (input) {
        input.value = '';
        filterGlossary('');
    }
    
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    setTimeout(() => {
        modal.classList.add('opacity-100');
        modalBox.classList.add('opacity-100', 'scale-100');
    }, 10);
}

function closeGlossaryModal() {
    const modal = document.getElementById('glossary-modal');
    const modalBox = document.getElementById('glossary-modal-box');
    
    modal.classList.remove('opacity-100');
    modalBox.classList.remove('opacity-100', 'scale-100');
    modalBox.classList.add('opacity-0', 'scale-95');
    
    setTimeout(() => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }, 300);
}

function renderGlossaryGrid(container) {
    if (typeof EPITHET_DB === 'undefined') return;

    // Sort alphabetically
    const entries = Object.values(EPITHET_DB).sort((a, b) => 
        a.title.localeCompare(b.title)
    );

    entries.forEach(data => {
        const card = document.createElement('div');
        card.className = 'epithet-card';

        const explanationText = data.explanation.replace('Lit.', '<span class="lit-marker">Lit.</span>');

        card.innerHTML = `
            <div class="epithet-card-header">
                <h2 class="epithet-sanskrit-title">${data.title}</h2>
            </div>
            <div class="epithet-explanation">
                ${explanationText}
            </div>
        `;
        container.appendChild(card);
    });
}

function filterGlossary(query) {
    const lowerQuery = query.toLowerCase();
    const cards = document.querySelectorAll('.epithet-card');
    
    cards.forEach(card => {
        const text = card.innerText.toLowerCase();
        if (text.includes(lowerQuery)) {
            card.style.display = 'flex';
        } else {
            card.style.display = 'none';
        }
    });
}

// --- SEARCH FUNCTIONS ---
function performSearch(query) {
    showLoader(true);
    verseObserver.disconnect(); // Stop observing while searching
    let results = [];
    
    for (const chapterNum in CHAPTER_DATA_DB) {
        const chapterVerses = CHAPTER_DATA_DB[chapterNum];
        if (!chapterVerses || chapterVerses.length === 0) continue;

        for (const verse of chapterVerses) {
            if (!verse) continue; 
            let matchFound = false;
            let matchContext = '';

            // 1. Check Devanagari Sanskrit (NEW FEATURE)
            // We use standard includes() because Devanagari doesn't have casing issues
            if (verse.sanskrit && verse.sanskrit.includes(query)) {
                matchFound = true;
                // Strip HTML tags from Sanskrit before displaying context to avoid mess
                const cleanSanskrit = verse.sanskrit.replace(/<[^>]*>/g, ' ');
                matchContext = highlightMatch(cleanSanskrit, query);
            }

            // 2. Check IAST
            if (!matchFound && verse.iast && verse.iast.toLowerCase().includes(query)) {
                matchFound = true;
                matchContext = highlightMatch(verse.iast, query);
            }
            
            // 3. Check Word Meanings
            if (!matchFound && verse.word_meanings && verse.word_meanings.toLowerCase().includes(query)) {
                matchFound = true;
                matchContext = highlightMatch(verse.word_meanings, query);
            }

            // 4. Check Translations
            if (!matchFound && verse.translations) {
                for (const trans of verse.translations) {
                    if (trans.lang === 'english' && trans.text && trans.text.toLowerCase().includes(query)) {
                        matchFound = true;
                        matchContext = `<b>Tr: ${trans.author}:</b> ${highlightMatch(trans.text, query)}`;
                        break; 
                    }
                }
            }
            
            // 5. Check Commentaries
            if (!matchFound && verse.commentaries) {
                for (const comm of verse.commentaries) {
                    if (comm.lang === 'english' && comm.text && comm.text.toLowerCase().includes(query)) {
                        matchFound = true;
                        matchContext = `<b>Com: ${comm.author}:</b> ${highlightMatch(highlightEpithets(comm.text), query)}`;
                        break; 
                    }
                }
            }

            if (matchFound) {
                results.push({
                    verseNum: verse.verse_num,
                    chapterNum: chapterNum,
                    context: matchContext
                });
            }
        }
    }
    
    displaySearchResults(results, query);
    showLoader(false);
}

function displaySearchResults(results, query) {
    verseContainer.classList.add('hidden');
    searchResultsContainer.classList.remove('hidden');
    searchResultsList.innerHTML = ''; 

    searchResultsTitle.textContent = `${results.length} results found for "${query}"`;

    if (results.length === 0) {
        searchResultsList.innerHTML = `<p style="color: var(--color-text-dim);">No results found. Try a different query.</p>`;
        return;
    }

    results.forEach(result => {
        const resultEl = document.createElement('a');
        resultEl.href = '#';
        resultEl.className = 'block p-4 rounded-lg transition';
        resultEl.style.backgroundColor = "var(--color-bg-card)";
        resultEl.onmouseenter = () => resultEl.style.backgroundColor = "var(--color-bg-hover)";
        resultEl.onmouseleave = () => resultEl.style.backgroundColor = "var(--color-bg-card)";
        resultEl.setAttribute('onclick', `event.preventDefault(); jumpToVerse('${result.chapterNum}', '${result.verseNum}');`);
        
        resultEl.innerHTML = `
            <h3 class="font-bold text-lg" style="color: var(--color-text-header);">${result.verseNum}</h3>
            <p class="mt-2 text-sm iast" style="color: var(--color-text-main);">...${result.context}...</p>
        `;
        searchResultsList.appendChild(resultEl);
    });
}

function highlightMatch(text, query) {
    if (!text) return '';
    const regex = new RegExp(`(${query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
    return text.replace(regex, `<span style="background-color: var(--color-text-accent); color: var(--color-bg-main); padding: 2px; border-radius: 3px;">$1</span>`);
}

function clearSearch() {
    searchInput.value = '';
    searchClearBtn.classList.add('hidden');
    searchResultsContainer.classList.add('hidden');
    verseContainer.classList.remove('hidden');
    searchResultsList.innerHTML = '';
    
    // Re-observe verses
    verseContainer.querySelectorAll('.verse-card').forEach(card => {
        verseObserver.observe(card);
    });
}