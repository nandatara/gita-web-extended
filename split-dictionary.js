const fs = require('fs');
const path = require('path');

// --- CONFIGURATION ---
// CHANGE THESE THREE LINES FOR EACH DICTIONARY
const INPUT_FILE  = './data/dict/mwe.json';
const OUTPUT_DIR  = './data/lexicon/mwe';
const FILE_PREFIX = 'mwe_';   // <--- Very Important
// Create output directory
if (!fs.existsSync(OUTPUT_DIR)){
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

console.log(`Loading ${INPUT_FILE}...`);

try {
    const rawData = fs.readFileSync(INPUT_FILE, 'utf8');
    const db = JSON.parse(rawData);

    const wordIndex = db.data.words || {};
    const definitions = db.data.text || {}; 

    console.log(`Loaded. Found ${Object.keys(wordIndex).length} words.`);

    const buckets = {};
    let wordsProcessed = 0;

    Object.entries(wordIndex).forEach(([word, idString]) => {
        // Get first char
        const firstChar = word.charAt(0);
        
        if (!buckets[firstChar]) {
            buckets[firstChar] = {};
        }

        const ids = idString.toString().split(',');
        const entryMeanings = [];

        ids.forEach(id => {
            const entry = definitions[id];
            if (entry) {
                // Take first item of array, or string
                const text = Array.isArray(entry) ? entry[0] : entry;
                entryMeanings.push(text);
            }
        });

        if (entryMeanings.length > 0) {
            buckets[firstChar][word] = entryMeanings;
            wordsProcessed++;
        }
    });

    console.log(`Processed ${wordsProcessed} words. Writing chunk files...`);
    let fileCount = 0;

    Object.keys(buckets).forEach(char => {
        const safeName = char.codePointAt(0).toString(16); 
        
        // FIX: Use the configured Prefix
        const filename = `${FILE_PREFIX}${safeName}.json`; 
        
        fs.writeFileSync(
            path.join(OUTPUT_DIR, filename), 
            JSON.stringify(buckets[char])
        );
        fileCount++;
    });

    console.log(`Success! Created ${fileCount} files in ${OUTPUT_DIR}`);

} catch (err) {
    console.error("Error:", err.message);
}