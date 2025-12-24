const fs = require('fs');

const SOURCE_FILE = './raw-grammar-data/glossary_source.txt';
const OUTPUT_FILE = './data/glossary-db.js';

function main() {
    console.log("📖 Ingesting Glossary (Smart Split)...");

    if (!fs.existsSync(SOURCE_FILE)) {
        console.error(`Error: Source file not found at ${SOURCE_FILE}`);
        return;
    }

    const content = fs.readFileSync(SOURCE_FILE, 'utf-8');
    const lines = content.split(/\r?\n/);
    const glossary = {};
    let count = 0;

    lines.forEach(line => {
        if (!line.trim()) return;

        let separatorIndex = -1;
        
        // Priority 1: Look for En-Dash '–' (The standard in your sample)
        separatorIndex = line.indexOf('–');
        
        // Priority 2: If no En-Dash, look for " - " (Hyphen with spaces)
        // We DO NOT look for a simple "-" because that breaks words like "acintya-śakti"
        if (separatorIndex === -1) {
            separatorIndex = line.indexOf(' - ');
        }

        if (separatorIndex !== -1) {
            const word = line.substring(0, separatorIndex).trim();
            // Skip the separator char(s)
            // If it was ' - ', we skip 3 chars. If '–', we skip 1.
            const offset = line[separatorIndex] === ' ' ? 3 : 1;
            const definition = line.substring(separatorIndex + offset).trim();
            
            if (word && definition) {
                // Remove trailing Visarga/Anusvara from key for fuzzy matching flexibility?
                // For now, let's store exact keys in lowercase.
                glossary[word.toLowerCase()] = definition;
                count++;
            }
        }
    });

    const outputContent = `const GLOSSARY_DB = ${JSON.stringify(glossary, null, 4)};`;
    fs.writeFileSync(OUTPUT_FILE, outputContent, 'utf-8');
    
    console.log(`✅ Success! Created dictionary with ${count} terms.`);
}

main();