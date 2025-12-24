const fs = require('fs');
const path = require('path');

// --- CONFIGURATION ---
const DIR = './raw-data';
const FILES = {
    chapters: path.join(DIR, 'chapters.json'),
    english: path.join(DIR, 'dataset_english.json'),
    hindi: path.join(DIR, 'dataset_hindi.json'),
    manual: path.join(DIR, 'manual_glossary.txt')
};

const OUT = {
    chapters: './data/chapter-info.js',
    glossaryEn: './data/glossary-en.js',
    glossaryHi: './data/glossary-hi.js'
};

// Global Glossary Objects
const glossaryEn = {};
const glossaryHi = {};

function main() {
    console.log("🕉️  Starting Smart Data Ingestion (Normalized)...");

    if (!fs.existsSync(DIR)) {
        console.error(`Error: Folder '${DIR}' not found.`);
        return;
    }

    processChapters();
    processEnglishGlossary();
    processHindiGlossary();
    processManualGlossary();
    
    // Write Files
    writeGlossary(OUT.glossaryEn, glossaryEn, "English");
    writeGlossary(OUT.glossaryHi, glossaryHi, "Hindi");
}

// --- HELPER: Normalize IAST Keys ---
// --- HELPER: Normalize IAST Keys ---
function normalizeIAST(word) {
    if (!word) return "";
    
    let norm = word.toLowerCase().trim();
    
    // 1. Remove Hyphens
    norm = norm.replace(/-/g, '');

    // 2. Fix Common Transliteration Variants
    norm = norm.replace(/kṣh/g, 'kṣ'); // kṣh -> kṣ
    norm = norm.replace(/ṛi/g, 'ṛ');   // ṛi -> ṛ
    norm = norm.replace(/ch/g, 'c');   // ch -> c
    
    // 3. THE FIX: Map 'śh' to 'ṣ' (Retroflex) for consistency
    // This fixes Dhritarashtra (dhṛitarāśhtra -> dhṛtarāṣṭra)
    norm = norm.replace(/śh/g, 'ṣ');   
    norm = norm.replace(/sh/g, 'ṣ');   // Map generic 'sh' to 'ṣ' too, just in case

    return norm;
}
// 1. Process Chapters
function processChapters() {
    if (!fs.existsSync(FILES.chapters)) return;
    const raw = fs.readFileSync(FILES.chapters, 'utf-8');
    const data = JSON.parse(raw);
    const outputDB = {};

    data.forEach(ch => {
        outputDB[ch.chapter_number] = {
            name_translation: ch.name_translation,
            name_transliterated: ch.name_transliterated,
            name_hindi: ch.name,
            name_meaning: ch.name_meaning,
            summary_en: ch.chapter_summary,
            summary_hi: ch.chapter_summary_hindi
        };
    });

    const fileContent = `const CHAPTER_INFO = ${JSON.stringify(outputDB, null, 4)};`;
    fs.writeFileSync(OUT.chapters, fileContent, 'utf-8');
    console.log(`✅ Generated Chapter Info`);
}

// 2. Process English Glossary
function processEnglishGlossary() {
    if (!fs.existsSync(FILES.english)) return;
    const raw = fs.readFileSync(FILES.english, 'utf-8');
    const data = JSON.parse(raw);

    for (const ch in data.verses) {
        for (const v in data.verses[ch]) {
            const verse = data.verses[ch][v];
            if (!verse.word_meanings) continue;

            const parts = verse.word_meanings.split(';');
            parts.forEach(part => {
                let splitArr = part.split('—'); 
                if (splitArr.length < 2) splitArr = part.split('-'); 

                if (splitArr.length >= 2) {
                    const rawWord = splitArr[0].trim().toLowerCase();
                    const meaning = splitArr.slice(1).join(' ').trim();
                    
                    if (rawWord && meaning) {
                        // 1. Save Original Key (Backup)
                        if (!glossaryEn[rawWord]) glossaryEn[rawWord] = meaning;
                        
                        // 2. Save Normalized Key (The Fix!)
                        const normWord = normalizeIAST(rawWord);
                        if (normWord !== rawWord && !glossaryEn[normWord]) {
                            glossaryEn[normWord] = meaning;
                        }
                    }
                }
            });
        }
    }
}

// 3. Process Hindi Glossary
function processHindiGlossary() {
    if (!fs.existsSync(FILES.hindi)) return;
    const raw = fs.readFileSync(FILES.hindi, 'utf-8');
    const data = JSON.parse(raw);
    const regex = /\(([^)]+)\)\s*([^(\r\n]+)/g;

    function traverse(obj) {
        for (const k in obj) {
            if (typeof obj[k] === 'object' && obj[k] !== null) {
                traverse(obj[k]);
            } else if (k === 'word_meanings') {
                let match;
                regex.lastIndex = 0;
                while ((match = regex.exec(obj[k])) !== null) {
                    const word = match[1].trim();
                    const meaning = match[2].trim();
                    
                    if (word && meaning) {
                        if (!glossaryHi[word]) glossaryHi[word] = meaning;
                        
                        // Stem version (Remove common Hindi/Sanskrit endings)
                        const stem = word.replace(/[ोेाःम्ं]$/, '');
                        if (stem !== word && stem.length > 1 && !glossaryHi[stem]) {
                            glossaryHi[stem] = meaning;
                        }
                        // Specific fix
                        if (word.includes('सज्य')) {
                             glossaryHi['सञ्जय'] = meaning;
                             glossaryHi['संजय'] = meaning;
                        }
                    }
                }
            }
        }
    }
    traverse(data);
}

// 4. Process Manual Glossary
function processManualGlossary() {
    if (!fs.existsSync(FILES.manual)) return;
    const content = fs.readFileSync(FILES.manual, 'utf-8');
    const lines = content.split(/\r?\n/);
    
    lines.forEach(line => {
        if (!line.trim() || line.startsWith('#')) return;
        const parts = line.split('=');
        if (parts.length < 2) return;
        
        const word = parts[0].trim();
        const meaning = parts.slice(1).join('=').trim();
        const isDevanagari = /[अ-ह]/.test(word);
        
        if (isDevanagari) {
            glossaryHi[word] = meaning;
        } else {
            glossaryEn[word.toLowerCase()] = meaning;
            // Also normalize manual entries just in case
            glossaryEn[normalizeIAST(word)] = meaning;
        }
    });
}

function writeGlossary(path, data, name) {
    const fileContent = `const GLOSSARY_${name === 'English' ? 'EN' : 'HI'} = ${JSON.stringify(data, null, 4)};`;
    fs.writeFileSync(path, fileContent, 'utf-8');
    console.log(`✅ Generated ${name} Glossary (${Object.keys(data).length} terms)`);
}

main();