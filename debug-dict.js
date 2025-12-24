const fs = require('fs');

// Path to your big dictionary file
// const INPUT_FILE = './data/dict/mw.json'; 
// const INPUT_FILE = './data/dict/ap90.json'; 
// const INPUT_FILE = './data/dict/mwe.json'; 
const INPUT_FILE = './data/dict/aptehindi.json'; 
try {
    console.log(`Reading ${INPUT_FILE}...`);
    const rawData = fs.readFileSync(INPUT_FILE, 'utf8');
    const db = JSON.parse(rawData);

    console.log("\n--- DEBUG INFO ---");
    
    // 1. Check Top-Level Keys inside 'data'
    if (db.data) {
        const keys = Object.keys(db.data);
        console.log("Keys found inside 'data':", keys);
        
        // 2. Check the first few items of the SECOND key (usually the definitions)
        // We assume 'words' is the first key. Let's look at the other one.
        const definitionKey = keys.find(k => k !== 'words');
        
        if (definitionKey) {
            console.log(`\nInspecting key: '${definitionKey}'...`);
            const defs = db.data[definitionKey];
            const sampleIDs = Object.keys(defs).slice(0, 3);
            
            sampleIDs.forEach(id => {
                console.log(`ID [${id}]:`, JSON.stringify(defs[id]).substring(0, 100) + "...");
            });
        } else {
            console.error("ERROR: Could not find a definitions section in 'data'.");
        }
    } else {
        console.error("ERROR: JSON does not have a 'data' property at the root.");
        console.log("Root keys:", Object.keys(db));
    }

} catch (err) {
    console.error("Error:", err.message);
}