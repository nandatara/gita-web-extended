const fs = require('fs');
const path = require('path');

// CONFIGURATION
const SOURCE_FILE = './data/dict/aptehindi.json'; 
const OUTPUT_DIR = path.join(__dirname, 'data', 'lexicon', 'aptehindi');

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)){
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

console.log(`Reading ${SOURCE_FILE}...`);

try {
    const rawData = fs.readFileSync(SOURCE_FILE, 'utf8');
    const db = JSON.parse(rawData);

    // 1. LOCATE THE DATA
    // Based on your debug output: keys are inside 'data' -> ['words', 'text']
    const wordIndex = db.data.words;
    const textIndex = db.data.text; // <--- The definitions are here!

    if (!wordIndex || !textIndex) {
        throw new Error("Structure mismatch: Could not find 'words' or 'text' inside 'data'.");
    }

    const buckets = {}; 
    console.log("Processing entries...");
    let count = 0;

    // 2. ITERATE AND LINK
    for (const [word, idString] of Object.entries(wordIndex)) {
        // IDs are comma-separated strings "1,2,3"
        const ids = idString.toString().split(',');
        
        // Resolve Definitions from textIndex
        const definitions = ids.map(id => {
            const def = textIndex[id];
            return def ? def : ''; 
        }).filter(d => d !== '');

        if (definitions.length === 0) continue;

        // Join multiple definitions with a separator
        const fullEntry = definitions.join('<br><hr class="my-2 border-gray-300 dark:border-gray-600"><br>');

        // 3. DETERMINE BUCKET (Hex Code of first char)
        const codePoint = word.codePointAt(0).toString(16);
        
        if (!buckets[codePoint]) {
            buckets[codePoint] = {};
        }

        buckets[codePoint][word] = fullEntry;
        count++;
    }

    console.log(`Processed ${count} words. Writing chunk files...`);

    // 4. WRITE FILES
    let fileCount = 0;
    for (const [hex, data] of Object.entries(buckets)) {
        const filename = `aptehindi_${hex}.json`;
        const filePath = path.join(OUTPUT_DIR, filename);
        
        fs.writeFileSync(filePath, JSON.stringify(data, null, 0)); 
        fileCount++;
    }

    console.log(`Success! Created ${fileCount} files in ${OUTPUT_DIR}`);

} catch (err) {
    console.error("Error:", err.message);
}