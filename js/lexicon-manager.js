// --- LEXICON MANAGER (js/lexicon-manager.js) ---
// Handles dynamic loading of MW, Apte, and MWE

const lexiconCache = {
    mw: {},
    apte: {},
    mwe: {},
    aptehindi: {} // NEW
};

const DATA_BASE = (window.RUNTIME_CONFIG?.DATA_BASE_URL || './data').replace(/\/$/, '');


const LEXICON_PATHS = {
    mw: `${DATA_BASE}/lexicon/mw/`,
    apte: `${DATA_BASE}/lexicon/apte/`,
    mwe: `${DATA_BASE}/lexicon/mwe/`,
    aptehindi: `${DATA_BASE}/lexicon/aptehindi/`
};


/**
 * Looks up a word in the specified dictionary.
 * @param {string} word - The word to look up
 * @param {string} dictType - 'mw', 'apte', or 'mwe'
 */
async function lookupDictionary(word, dictType = 'mw') {
    if (!word) return null;
    
    // Safety check
    if (!LEXICON_PATHS[dictType]) dictType = 'mw';

    const cleanWord = word.trim();
    
    // 1. Determine Bucket
    // For English 'A' -> 41. For Sanskrit 'अ' -> 905.
    const firstChar = cleanWord.charAt(0);
    // Handle case where user types lowercase 'a' but dictionary stores 'A'
    // We use the code point of the input as is for now.
    const codePoint = firstChar.codePointAt(0).toString(16);
    const filename = `${dictType}_${codePoint}.json`;

    // 2. Check Cache
    if (!lexiconCache[dictType][filename]) {
        try {
            const path = `${LEXICON_PATHS[dictType]}${filename}`;
            console.log(`Fetching lexicon chunk: ${path}`);
            
            const response = await fetch(path);
            if (!response.ok) {
                // If 404, check if it was a case issue (e.g. user typed 'a', file is 'A')
                // For English MWE, we might need to try the Uppercase filename if lowercase fails
                if (dictType === 'mwe' && firstChar === firstChar.toLowerCase()) {
                    const upperCode = firstChar.toUpperCase().codePointAt(0).toString(16);
                    const upperFilename = `${dictType}_${upperCode}.json`;
                    return await loadAndLookup(upperFilename, dictType, cleanWord);
                }
                return null;
            }
            
            const data = await response.json();
            lexiconCache[dictType][filename] = data;
        } catch (e) {
            console.error(`Error loading dictionary chunk: ${filename}`, e);
            return null;
        }
    }

    return performLookup(filename, dictType, cleanWord);
}

// Helper to load and then lookup (handling the async nature for the fallback logic)
async function loadAndLookup(filename, dictType, word) {
    if (!lexiconCache[dictType][filename]) {
         try {
            const path = `${LEXICON_PATHS[dictType]}${filename}`;
            const response = await fetch(path);
            if (!response.ok) return null;
            lexiconCache[dictType][filename] = await response.json();
        } catch (e) { return null; }
    }
    return performLookup(filename, dictType, word);
}

function performLookup(filename, dictType, word) {
    const bucket = lexiconCache[dictType][filename];
    if (!bucket) return null;

    // A. Exact Match
    if (bucket[word]) return bucket[word];

    // B. Logic for SANSKRIT (MW, Apte) - Virama Toggle
    if (dictType === 'mw' || dictType === 'apte') {
        if (word.endsWith('्')) {
            const without = word.slice(0, -1);
            if (bucket[without]) return bucket[without];
        } else {
            const withVirama = word + '्';
            if (bucket[withVirama]) return bucket[withVirama];
        }
    }

    // C. Logic for ENGLISH (MWE) - Case Insensitivity
    if (dictType === 'mwe') {
        // Try Uppercase (e.g. user "abandon" -> dict "ABANDON")
        if (bucket[word.toUpperCase()]) return bucket[word.toUpperCase()];
        // Try Titlecase (e.g. user "abandon" -> dict "Abandon")
        const titleCase = word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
        if (bucket[titleCase]) return bucket[titleCase];
    }
    
    return null;
}