const fs = require('fs');
const path = require('path');

// --- CONFIGURATION ---
const SRC_DIR = './raw-data/grammar';
const OUT_DIR = './data/grammar'; // We'll put generated files here

// Ensure output dir exists
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

// MAP: Raw Filename -> Output Filename (and Variable Name)
const JOBS = [
    {
        file: 'root_details.json',
        out: 'db-roots.js',
        varName: 'DB_ROOTS',
        type: 'json-wrapper' // Unwrap { data: [...] }
    },
    {
        file: 'verb_forms_active.json',
        out: 'db-verb-forms-active.js',
        varName: 'DB_VERB_ACTIVE',
        type: 'json-raw' // Direct JSON object
    },
    {
        file: 'verb_forms_passive.json',
        out: 'db-verb-forms-passive.js',
        varName: 'DB_VERB_PASSIVE',
        type: 'json-raw'
    },
    {
        file: 'noun_forms.json',
        out: 'db-noun-forms.js',
        varName: 'DB_NOUNS',
        type: 'json-wrapper'
    },
    {
        file: 'pratyahara.json',
        out: 'db-pratyahara.js',
        varName: 'DB_PRATYAHARA',
        type: 'json-wrapper'
    },
    {
        file: 'sutras_sanskrit.json',
        out: 'db-sutras.js',
        varName: 'DB_SUTRAS',
        type: 'json-wrapper',
        mergeWith: 'sutras_english.json' // Special logic to merge English meanings
    },
    // TSV Handling
    {
        file: 'root_list.tsv',
        out: 'db-root-list.js',
        varName: 'DB_ROOT_LIST',
        type: 'tsv'
    }
];

function main() {
    console.log("🕉️  Starting Grammar Data Ingestion...");

    JOBS.forEach(job => {
        processJob(job);
    });
}

function processJob(job) {
    const srcPath = path.join(SRC_DIR, job.file);
    const outPath = path.join(OUT_DIR, job.out);

    if (!fs.existsSync(srcPath)) {
        console.warn(`⚠️ Skipped: ${job.file} not found.`);
        return;
    }

    console.log(`Processing ${job.file}...`);
    
    let rawContent = fs.readFileSync(srcPath, 'utf-8');
    let finalData;

    // TSV Parsing Logic
    if (job.type === 'tsv') {
        const lines = rawContent.split(/\r?\n/).filter(l => l.trim());
        const headers = lines[0].split('\t');
        finalData = lines.slice(1).map(line => {
            const values = line.split('\t');
            let obj = {};
            headers.forEach((h, i) => {
                obj[h] = values[i];
            });
            return obj;
        });
    } else {
        // JSON Parsing Logic
        try {
            // Fix potential trailing commas or formatting issues if needed
            // rawContent = rawContent.replace(/,\s*}/g, '}').replace(/,\s*]/g, ']');
            let data = JSON.parse(rawContent);
            
            // Unwrap Data if needed
            finalData = data;
            if (job.type === 'json-wrapper' && data.data) {
                finalData = data.data;
            }
        } catch (e) {
            console.error(`❌ Error parsing JSON for ${job.file}:`, e.message);
            return;
        }
    }

    // Special Merge Logic for Sutras (Sanskrit + English)
    if (job.mergeWith) {
        const engPath = path.join(SRC_DIR, job.mergeWith);
        if (fs.existsSync(engPath)) {
            console.log(`   + Merging with ${job.mergeWith}...`);
            try {
                const engRaw = fs.readFileSync(engPath, 'utf-8');
                const engData = JSON.parse(engRaw); // Assuming simple Key-Value object "11001": "Text"
                
                // Merge English into the main array
                if (Array.isArray(finalData)) {
                    finalData.forEach(item => {
                        if (item.i && engData[item.i]) {
                            item.desc_en = engData[item.i];
                        }
                    });
                }
            } catch (e) {
                console.error(`   ❌ Error merging English sutras:`, e.message);
            }
        }
    }

    // Write Output
    const jsContent = `const ${job.varName} = ${JSON.stringify(finalData, null, 2)};`;
    fs.writeFileSync(outPath, jsContent, 'utf-8');
    console.log(`   ✅ Saved to ${outPath}`);
}

main();