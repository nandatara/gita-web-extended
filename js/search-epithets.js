// =============================================================
// PART 1: ROBUST TOOLTIP SYSTEM (Generic)
// =============================================================

let internalTooltip = null;
// Use global timeout from globals.js if available, else null
if (typeof window.epithetHideTimeout === 'undefined') {
    window.epithetHideTimeout = null;
}

/**
 * Creates the tooltip element if it doesn't exist.
 */
function ensureTooltip() {
    internalTooltip = document.getElementById('epithet-tooltip');

    if (!internalTooltip) {
        internalTooltip = document.createElement('div');
        internalTooltip.id = 'epithet-tooltip';
        // Tailwind styling for dark mode tooltip
        internalTooltip.className = 'fixed z-[100] p-2 bg-gray-900 text-white text-xs md:text-sm rounded shadow-lg pointer-events-none opacity-0 transition-opacity duration-200 hidden max-w-xs border border-gray-700 font-sans';
        document.body.appendChild(internalTooltip);
        
        // Update global var if it exists
        if (typeof epithetTooltip !== 'undefined') epithetTooltip = internalTooltip;
    }
}

/**
 * Generic function to show a tooltip for ANY element
 * @param {Event} event - Mouse event
 * @param {String} title - Main bold text
 * @param {String} subtitle - Optional smaller text
 */
function showTooltip(event, title, subtitle = '') {
    if (window.epithetHideTimeout) clearTimeout(window.epithetHideTimeout);
    
    ensureTooltip();

    let htmlContent = `<div class="font-bold text-orange-400">${title}</div>`;
    if (subtitle) {
        htmlContent += `<div class="text-gray-300 mt-1 leading-relaxed border-t border-gray-700 pt-1">${subtitle}</div>`;
    }
    internalTooltip.innerHTML = htmlContent;
    
    internalTooltip.classList.remove('hidden');
    requestAnimationFrame(() => {
        internalTooltip.classList.remove('opacity-0');
    });

    positionTooltip(event);
}

/**
 * Hides the tooltip
 */
function hideEpithet() { 
    window.epithetHideTimeout = setTimeout(() => {
        if (internalTooltip) {
            internalTooltip.classList.add('opacity-0');
            setTimeout(() => {
                internalTooltip.classList.add('hidden');
            }, 200);
        }
    }, 100);
}

/**
 * Positions tooltip intelligently within viewport
 */
function positionTooltip(event) {
    if (!internalTooltip) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const tooltipRect = internalTooltip.getBoundingClientRect();
    
    // Default: Below the element
    let top = rect.bottom + 10; 
    let left = rect.left + (rect.width / 2) - (tooltipRect.width / 2);
    
    // Flip to top if close to bottom edge
    if (top + tooltipRect.height > window.innerHeight) {
        top = rect.top - tooltipRect.height - 10;
    }
    
    // Keep horizontally on screen
    if (left < 10) left = 10;
    if (left + tooltipRect.width > window.innerWidth - 10) {
        left = window.innerWidth - tooltipRect.width - 10;
    }

    internalTooltip.style.top = `${top}px`;
    internalTooltip.style.left = `${left}px`;
}

// =============================================================
// PART 2: HEADER TOOLTIP BINDER (The Missing Piece)
// =============================================================

function setupHeaderTooltips() {
    // Find all buttons in header that have a 'title' attribute
    const targets = document.querySelectorAll('header button[title], header a[title], #nav-group button[title], #tools-group button[title]');
    
    targets.forEach(el => {
        const titleText = el.getAttribute('title');
        if (titleText) {
            // Remove native title (prevents double tooltip)
            el.removeAttribute('title');
            
            // Attach our custom listeners
            el.addEventListener('mouseenter', (e) => {
                showTooltip(e, titleText);
            });
            el.addEventListener('mouseleave', hideEpithet);
        }
    });
}

// Run setup immediately if DOM is ready, otherwise wait
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupHeaderTooltips);
} else {
    setupHeaderTooltips();
}

// =============================================================
// PART 3: EPITHET SEARCH LOGIC
// =============================================================

function buildEpithetRegex() {
    if (typeof EPITHET_DB === 'undefined') {
        console.warn("Epithet database not loaded.");
        return;
    }
    const keys = Object.keys(EPITHET_DB).sort((a, b) => b.length - a.length);
    if (keys.length === 0) return;
    
    const escapedKeys = keys.map(key => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regexPattern = `\\b(${escapedKeys.join('|')})\\b`;
    window.epithetRegex = new RegExp(regexPattern, 'gi');
}

function highlightEpithets(text) {
    if (!window.epithetRegex || !text) return text;
    
    return text.replace(window.epithetRegex, (match) => {
        const key = Object.keys(EPITHET_DB).find(k => k.toLowerCase() === match.toLowerCase());
        if (key) {
            const escapedKey = key.replace(/'/g, "\\'");
            return `<span class="epithet cursor-help border-b border-dotted border-orange-500 hover:text-orange-500 transition-colors" 
                        onmouseenter="showEpithet(event, '${escapedKey}')" 
                        onmouseleave="hideEpithet()">${match}</span>`;
        }
        return match; 
    });
}

// Wrapper for Epithet DB lookups
function showEpithet(event, epithetKey) {
    const data = EPITHET_DB[epithetKey];
    if (data) {
        showTooltip(event, data.title, data.explanation);
    }
}

// =============================================================
// PART 4: GLOSSARY MODAL LOGIC
// =============================================================

function openGlossaryModal() {
    const modal = document.getElementById('glossary-modal');
    const modalBox = document.getElementById('glossary-modal-box');
    const container = document.getElementById('epithet-grid-container');
    const input = document.getElementById('epithet-search-input');

    if (container && container.children.length === 0) {
        renderGlossaryGrid(container);
    }
    if (input) {
        input.value = '';
        filterGlossary('');
    }
    
    if (modal && modalBox) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        setTimeout(() => {
            modal.classList.add('opacity-100');
            modalBox.classList.add('opacity-100', 'scale-100');
        }, 10);
    }
}

function closeGlossaryModal() {
    const modal = document.getElementById('glossary-modal');
    const modalBox = document.getElementById('glossary-modal-box');
    
    if (modal && modalBox) {
        modal.classList.remove('opacity-100');
        modalBox.classList.remove('opacity-100', 'scale-100');
        modalBox.classList.add('opacity-0', 'scale-95');
        setTimeout(() => {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }, 300);
    }
}

function renderGlossaryGrid(container) {
    if (typeof EPITHET_DB === 'undefined') return;
    const entries = Object.values(EPITHET_DB).sort((a, b) => a.title.localeCompare(b.title));

    entries.forEach(data => {
        const card = document.createElement('div');
        card.className = 'bg-gray-100 dark:bg-gray-800 p-4 rounded-lg shadow-sm hover:shadow-md transition-all border border-gray-200 dark:border-gray-700 epithet-card flex flex-col gap-2';
        const explanationText = data.explanation.replace('Lit.', '<span class="text-xs font-bold text-gray-500 uppercase tracking-wide">Lit.</span>');

        card.innerHTML = `
            <div class="border-b border-gray-300 dark:border-gray-600 pb-2 mb-1">
                <h2 class="text-lg font-bold text-orange-600 dark:text-orange-400 font-serif">${data.title}</h2>
            </div>
            <div class="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">${explanationText}</div>
        `;
        container.appendChild(card);
    });
}

function filterGlossary(query) {
    const lowerQuery = (query || '').toLowerCase();
    document.querySelectorAll('.epithet-card').forEach(card => {
        card.style.display = card.innerText.toLowerCase().includes(lowerQuery) ? 'flex' : 'none';
    });
}

// =============================================================
// PART 5: GENERAL SEARCH
// =============================================================

function performSearch(query) {
    if (typeof showLoader === 'function') showLoader(true);
    if (typeof verseObserver !== 'undefined' && verseObserver) verseObserver.disconnect();
    
    let results = [];
    
    for (const chapterNum in CHAPTER_DATA_DB) {
        const chapterVerses = CHAPTER_DATA_DB[chapterNum];
        if (!chapterVerses) continue;

        for (const verse of chapterVerses) {
            if (!verse) continue; 
            let matchFound = false;
            let matchContext = '';

            const check = (text, type) => {
                if (!matchFound && text && text.toLowerCase().includes(query)) {
                    matchFound = true;
                    let snippet = text.replace(/<[^>]*>/g, ' '); 
                    matchContext = type ? `<b>${type}:</b> ${highlightMatch(snippet, query)}` : highlightMatch(snippet, query);
                }
            };

            if (verse.sanskrit && verse.sanskrit.includes(query)) {
                matchFound = true;
                matchContext = highlightMatch(verse.sanskrit.replace(/<[^>]*>/g, ' '), query);
            }
            check(verse.iast);
            check(verse.word_meanings);

            if (!matchFound && verse.translations) {
                verse.translations.forEach(t => { if(t.lang === 'english') check(t.text, `Tr ${t.author}`); });
            }
            if (!matchFound && verse.commentaries) {
                verse.commentaries.forEach(c => { if(c.lang === 'english') check(c.text, `Com ${c.author}`); });
            }

            if (matchFound) {
                results.push({ verseNum: verse.verse_num, chapterNum: chapterNum, context: matchContext });
            }
        }
    }
    
    displaySearchResults(results, query);
    if (typeof showLoader === 'function') showLoader(false);
}

function displaySearchResults(results, query) {
    const vContainer = document.getElementById('verse-container');
    const srContainer = document.getElementById('search-results-container');
    const srList = document.getElementById('search-results-list');
    const srTitle = document.getElementById('search-results-title');

    if (vContainer) vContainer.classList.add('hidden');
    if (srContainer) srContainer.classList.remove('hidden');
    if (srList) srList.innerHTML = ''; 
    if (srTitle) srTitle.textContent = `${results.length} results for "${query}"`;

    if (results.length === 0) {
        if (srList) srList.innerHTML = `<p class="text-gray-500">No results found.</p>`;
        return;
    }

    results.forEach(result => {
        const resultEl = document.createElement('a');
        resultEl.href = '#';
        resultEl.className = 'block p-4 rounded-lg transition border border-transparent hover:border-orange-300 bg-white dark:bg-gray-800';
        resultEl.onclick = (e) => {
            e.preventDefault();
            if (typeof jumpToVerse === 'function') jumpToVerse(result.chapterNum, result.verseNum);
        };
        
        resultEl.innerHTML = `
            <h3 class="font-bold text-lg text-orange-600">${result.verseNum}</h3>
            <p class="mt-2 text-sm text-gray-700 dark:text-gray-300 font-serif">...${result.context}...</p>
        `;
        srList.appendChild(resultEl);
    });
}

function highlightMatch(text, query) {
    try {
        const regex = new RegExp(`(${query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
        return text.replace(regex, `<span class="bg-yellow-200 dark:bg-yellow-900 text-black dark:text-white px-1 rounded">$1</span>`);
    } catch (e) { return text; }
}

function clearSearch() {
    const searchInput = document.getElementById('search-input');
    const searchClearBtn = document.getElementById('search-clear-btn');
    const searchResultsContainer = document.getElementById('search-results-container');
    const verseContainer = document.getElementById('verse-container');

    if (searchInput) searchInput.value = '';
    if (searchClearBtn) searchClearBtn.classList.add('hidden');
    if (searchResultsContainer) searchResultsContainer.classList.add('hidden');
    if (verseContainer) verseContainer.classList.remove('hidden');
    
    if (typeof verseObserver !== 'undefined' && verseObserver && verseContainer) {
        verseContainer.querySelectorAll('.verse-card').forEach(card => verseObserver.observe(card));
    }
}