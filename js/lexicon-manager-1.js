// --- LEXICON MANAGER (js/lexicon-manager.js) ---
// Handles dynamic loading of Monier-Williams (mw) and Apte (apte) chunks

const lexiconCache = {
    mw: {},
    apte: {}
};

const LEXICON_PATHS = {
    mw: 'data/lexicon/mw/',
    apte: 'data/lexicon/apte/'
};

/**
 * Looks up a Sanskrit word in the specified dictionary.
 * Includes "Smart Search" (Virama toggle).
 * @param {string} word - The word to look up (Devanagari)
 * @param {string} dictType - 'mw' or 'apte' (Default: 'mw')
 * @returns {Promise<Array<string>|null>} - Array of definitions or null
 */
async function lookupDictionary(word, dictType = 'mw') {
    if (!word) return null;
    
    // Safety check: Default to MW if invalid type passed
    if (!LEXICON_PATHS[dictType]) dictType = 'mw';

    const cleanWord = word.trim();
    
    // 1. Determine Bucket (Hex filename from first char)
    const firstChar = cleanWord.charAt(0);
    const codePoint = firstChar.codePointAt(0).toString(16);
    const filename = `${dictType}_${codePoint}.json`; // e.g. apte_905.json

    // 2. Check Cache
    if (!lexiconCache[dictType][filename]) {
        try {
            const path = `${LEXICON_PATHS[dictType]}${filename}`;
            console.log(`Fetching lexicon chunk: ${path}`);
            
            const response = await fetch(path);
            if (!response.ok) {
                // 404 means no words start with this letter in this dictionary
                return null;
            }
            
            const data = await response.json();
            lexiconCache[dictType][filename] = data;
        } catch (e) {
            console.error(`Error loading dictionary chunk: ${filename}`, e);
            return null;
        }
    }

    // 3. Smart Lookup Logic
    const bucket = lexiconCache[dictType][filename];
    if (!bucket) return null;

    // A. Exact Match
    if (bucket[cleanWord]) return bucket[cleanWord];

    // B. Virama Toggle
    if (cleanWord.endsWith('्')) {
        const withoutVirama = cleanWord.slice(0, -1);
        if (bucket[withoutVirama]) return bucket[withoutVirama];
    } else {
        const withVirama = cleanWord + '्';
        if (bucket[withVirama]) return bucket[withVirama];
    }
    
    return null;
}