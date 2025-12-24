// --- script.js (The Controller) ---

// 1. SLP1 Map (The Translator)
const SLP1_TO_DEV = {
    'a': 'अ', 'A': 'आ', 'i': 'इ', 'I': 'ई', 'u': 'उ', 'U': 'ऊ',
    'f': 'ऋ', 'F': 'ॠ', 'x': 'ऌ', 'X': 'ॡ', 'e': 'ए', 'E': 'ऐ',
    'o': 'ओ', 'O': 'औ',
    'k': 'क', 'K': 'ख', 'g': 'ग', 'G': 'घ', 'N': 'ङ',
    'c': 'च', 'C': 'छ', 'j': 'ज', 'J': 'झ', 'Y': 'ञ',
    'w': 'ट', 'W': 'ठ', 'q': 'ड', 'Q': 'ढ', 'R': 'ण',
    't': 'त', 'T': 'थ', 'd': 'द', 'D': 'ध', 'n': 'न',
    'p': 'प', 'P': 'फ', 'b': 'ब', 'B': 'भ', 'm': 'म',
    'y': 'य', 'r': 'र', 'l': 'ल', 'v': 'व',
    'S': 'श', 'z': 'ष', 's': 'स', 'h': 'ह', 'L': 'ळ'
};

function slp1ToDevanagari(text) {
    return text.split('').map(char => SLP1_TO_DEV[char] || char).join('');
}

// 2. UI Variables
let currentDict = 'mw'; // Default
const outputDiv = document.getElementById('output'); 
// NOTE: searchInput is already defined in globals.js

// 3. WAIT FOR DOM TO LOAD (Fixes the "null" error)
document.addEventListener('DOMContentLoaded', () => {
    
    // Wire up the Dropdown
    const dictSelect = document.getElementById('dict-source-select');
    if (dictSelect) {
        dictSelect.addEventListener('change', (e) => {
            currentDict = e.target.value;
            console.log("Dictionary switched to:", currentDict);
            if (outputDiv) outputDiv.innerHTML = "";
        });
    }

    // Wire up the Search Input (using the global variable)
    if (typeof searchInput !== 'undefined' && searchInput) {
        searchInput.addEventListener('keyup', (e) => {
            // Only trigger on Enter for dictionary lookup if that's the intention
            // Or if this searchInput is SHARED with the main app search, be careful not to double-bind.
            // Assuming this is for the dedicated dictionary search:
             if (e.key === 'Enter') handleSearch();
        });
    }
});

// 4. Handle Search Logic
async function handleSearch() {
    // Use the global searchInput variable
    const rawInput = searchInput ? searchInput.value : '';
    if (!rawInput) return;

    let lookupWord = rawInput;

    if (currentDict === 'mw' || currentDict === 'apte' || currentDict === 'aptehindi') {
        lookupWord = slp1ToDevanagari(rawInput);
        console.log(`Translating ${rawInput} -> ${lookupWord}`);
    } 
    else if (currentDict === 'mwe') {
        lookupWord = rawInput.toLowerCase();
    }

    const result = await lookupDictionary(lookupWord, currentDict);
    
    if (outputDiv) {
        if (result) {
            outputDiv.innerHTML = result; 
        } else {
            outputDiv.innerHTML = `<p>Word '${lookupWord}' not found.</p>`;
        }
    }
}