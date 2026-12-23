# Grammar Lab: what changed (December 2026)

## What was broken

- **Every word said "Root ? / Grammar Unknown".** `data/grammar-db.js` held only placeholders for all
  8,966 words; the fallback (`DB_DERIVATION`, 115 MB) matched only exact forms and took the first hit
  (so *āviṣṭam* came out as an aorist of √av).
- **The anvaya belonged to other verses** in 663 of 701 verses (2.47 showed the anvaya of 2.51): the source
  file groups verses (1.20–22, 2.42–44 …) and the old ingest paired lines one by one.
- **Verse numbers inside the words** (*sañjaya || 1 ||*) and chapter 13 numbered one off.
- **The module buttons disappeared** after the first use: two copies of `openGrammarModal`,
  `setupStandardLayout` and others (in `js/grammar-manager.js` and `js/app.js`) overwrote each other, and the
  title line replaced the button bar. "View Full Table" always opened verse 1.1; "Watch Video" called a missing
  function.
- **Wrong sūtra lists**: Sambodhana showed 1.4.x, Karmadhāraya and Dvigu showed the general samāsa list, and
  several kāraka ranges ran on to the end of 2.3.
- **About 160 MB of grammar tables loaded at start-up**, though only the Grammar Lab uses them.

## What it does now

- `js/grammar-lab.js` replaces `js/grammar-manager.js` (and the grammar functions that were in `js/app.js`).
  The module bar stays; a line under it carries the title, the IAST/देवनागरी and padaccheda/anvaya switches,
  and "Back to Verse".
- **Every word has an analysis**: this verse's meaning (from the word-by-word), and each possible reading —
  noun, pronoun, compound (with its members), verb, indeclinable — with stem or root, a short dictionary gloss,
  case, number and gender (or lakāra, person, number, pada), the reading that fits the verse first.
  Readings checked by Calculator+'s Sanskrit engine show **✓ Derived by Calculator+**, with the derivation
  sūtra by sūtra (each sūtra links to its commentaries).
- **Links**: *Declension / Conjugation in Calculator+* opens the full table there with the word marked;
  *Sanskrit Dictionary* opens all 39 dictionaries for the stem.
- Grouped anvayas say which verses they cover (*verses 1.20–22*).
- The grammar tables load when a module first needs them; start-up no longer downloads them.
- **Links into the app**: `…/#2.47` opens verse 2.47, `…/#2.47/grammar` also opens its Grammar Lab.
  Calculator+'s Dictionary tab uses these to show where a word occurs in the Gita.

## Rebuilding the data

Needs Python 3 and Node, the Sanskrit Dictionary's data (`skd-data`) and Calculator+ (`mp15`):

```
python tools/build_grammar.py --skd ../skd-data --concordance ../mp15/data/gita/concordance.json
node tools/derive_grammar.mjs ../mp15
python tools/export_calc.py ../mp15/data/gita
```

The last line refreshes the text and analyses that Calculator+'s गीता tab reads (no translations or commentaries).

The first reads `raw-grammar-data/` and the chapters' word meanings and writes `data/grammar-db.js` (and the
concordance for Calculator+); the second adds the engine's derivations (about 30 minutes the first time,
seconds afterwards: `tools/derive-cache.json` keeps the tables).
