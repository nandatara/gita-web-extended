const fs = require('fs');
const path = require('path');

// --- CONFIGURATION ---
const FILES = {
    nouns: './raw-data/grammar/noun_forms.json',
    verbs: './raw-data/grammar/verb_forms_active.json',
    roots: './raw-data/grammar/root_details.json'
};
const OUT_FILE = './data/grammar/db-derivation.js';

// Mapping Arrays for positioning
const VIBHAKTI = ["Prathama", "Dvitiya", "Tritiya", "Chaturthi", "Panchami", "Shasthi", "Saptami", "Sambodhana"];
const VACANA = ["Sg", "Du", "Pl"];
const LAKARA_MAP = {
    "plat": "Lat (Present)", "alit": "Lit (Perfect)", "plut": "Lut (Future)", 
    "plrut": "Lrt (Simple Future)", "plot": "Lot (Imperative)", "plang": "Lang (Imperfect)", 
    "pvidhiling": "Vidhi Ling", "pashirling": "Ashir Ling", "plung": "Lung (Aorist)", "plrung": "Lrung (Conditional)",
    "alat": "Lat (Present A)", "alit": "Lit (Perfect A)" // Add other Atmanepada keys if needed
};
const PURUSHA = ["Prathama", "Madhyama", "Uttama"];

function main() {
    console.log("🕉️  Building Derivation Database...");
    const derivationDB = {};

    // 1. PROCESS NOUNS
    if (fs.existsSync(FILES.nouns)) {
        const raw = fs.readFileSync(FILES.nouns, 'utf-8');
        const nouns = JSON.parse(raw).data || JSON.parse(raw); // Handle wrapper if present
        
        console.log(`   Processing ${nouns.length} Noun Tables...`);
        
        nouns.forEach(entry => {
            if (!entry.forms) return;
            const forms = entry.forms.split(';');
            
            forms.forEach((word, index) => {
                if (!word || word === '-') return;
                
                // Calculate Grammar State
                // 8 Vibhaktis * 3 Vacanas = 24 forms
                const vibhaktiIdx = Math.floor(index / 3);
                const vacanaIdx = index % 3;
                
                if (vibhaktiIdx >= 8) return; // Safety check

                // Clean word (remove Visarga variations if needed, but keep simple for now)
                const cleanWord = word.trim();
                
                // Add to DB
                if (!derivationDB[cleanWord]) derivationDB[cleanWord] = [];
                
                derivationDB[cleanWord].push({
                    type: "Subanta (Noun)",
                    stem: entry.word,
                    meaning: entry.artha || entry.artha_eng || "",
                    grammar: `${VIBHAKTI[vibhaktiIdx]} ${VACANA[vacanaIdx]}`,
                    link: entry.word // Link to open the table
                });
            });
        });
    }

    // 2. PROCESS VERBS
    if (fs.existsSync(FILES.verbs)) {
        const rawVerbs = fs.readFileSync(FILES.verbs, 'utf-8');
        const verbs = JSON.parse(rawVerbs);
        
        // We need root details to map Code -> Root Name
        let rootMap = {};
        if (fs.existsSync(FILES.roots)) {
             const rawRoots = fs.readFileSync(FILES.roots, 'utf-8');
             const rootData = JSON.parse(rawRoots).data || JSON.parse(rawRoots);
             rootData.forEach(r => rootMap[r.baseindex] = r.dhatu);
        }

        console.log(`   Processing Verb Forms...`);
        
        for (const [code, formsObj] of Object.entries(verbs)) {
            const rootName = rootMap[code] || code;
            
            for (const [tenseKey, formString] of Object.entries(formsObj)) {
                if (!formString) continue;
                
                const words = formString.split(';');
                const lakara = LAKARA_MAP[tenseKey] || tenseKey;
                
                words.forEach((word, index) => {
                    if (!word || word === '-') return;
                    
                    // 3 Purushas * 3 Vacanas = 9 forms
                    const purushaIdx = Math.floor(index / 3);
                    const vacanaIdx = index % 3;
                    
                    if (purushaIdx >= 3) return;

                    // Handle multiple forms (e.g. "bhavati,bhavatah")
                    const variants = word.split(',');
                    
                    variants.forEach(v => {
                        const cleanV = v.trim();
                        if (!derivationDB[cleanV]) derivationDB[cleanV] = [];
                        
                        derivationDB[cleanV].push({
                            type: "Tiṅanta (Verb)",
                            root: rootName,
                            code: code,
                            grammar: `${lakara}, ${PURUSHA[purushaIdx]} ${VACANA[vacanaIdx]}`,
                            link: code // Link to open the table
                        });
                    });
                });
            }
        }
    }

    // 3. WRITE OUTPUT
    const outputContent = `const DB_DERIVATION = ${JSON.stringify(derivationDB, null, 2)};`;
    fs.writeFileSync(OUT_FILE, outputContent, 'utf-8');
    console.log(`✅ Generated Derivation DB with ${Object.keys(derivationDB).length} unique words.`);
}

main();