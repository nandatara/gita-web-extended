// Remote data base (your Netlify data site)
// const DATA_BASE_URL = "https://idyllic-monstera-f8004a.netlify.app";
// Added on Dec 21, 2025 at 6:00 am
//const DATA_BASE_URL = window.RUNTIME_CONFIG?.DATA_BASE_URL || "./data";
// Ensure runtime config exists (it should, but this keeps things safe)
window.RUNTIME_CONFIG = window.RUNTIME_CONFIG || {};

// Set a global you can inspect in DevTools
window.DATA_BASE_URL = window.RUNTIME_CONFIG.DATA_BASE_URL || "./data";

// Changed on Dec 21, 2025 at 2:01 pm Revert to previous line if need arises

const DATA_FILES = [
  // Foundation
  "gita-db.js",
  "epithets.js",
  "chapter-info.js",

  // Verse sources
  "verse-text.js",
  "verse-translations.js",
  "verse-commentaries.js",

  // Glossary
  "glossary-db.js",
  "glossary-en.js",
  "glossary-hi.js",

  // Grammar base
  "grammar-db.js",

  // The grammar tables (data/grammar/*.js, about 160 MB) are loaded by js/grammar-lab.js when a module needs them.

  // Chapters last
  "chapter-1.js",
  "chapter-2.js",
  "chapter-3.js",
  "chapter-4.js",
  "chapter-5.js",
  "chapter-6.js",
  "chapter-7.js",
  "chapter-8.js",
  "chapter-9.js",
  "chapter-10.js",
  "chapter-11.js",
  "chapter-12.js",
  "chapter-13.js",
  "chapter-14.js",
  "chapter-15.js",
  "chapter-16.js",
  "chapter-17.js",
  "chapter-18.js",
];


function loadScript(url) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = url;
    s.defer = true;
    s.async = false; // preserve execution order
    s.onload = () => resolve(url);
    s.onerror = () => reject(new Error(`Failed to load: ${url}`));
    document.head.appendChild(s);
  });
}

// Global promise: other code can wait on this.
window.DATA_READY = (async function () {
  for (const file of DATA_FILES) {
//    await loadScript(`${DATA_BASE_URL}/${file}`);
    // grammar-db.js is built into this repository (tools/build_grammar.py) and deployed with the app,
    // so it is read from here, not from the separate data site
    if (file === "grammar-db.js") {
      try { await loadScript(`./data/${file}`); }
      catch (e) { console.warn("grammar-db.js not deployed with the app; using the data site's copy"); await loadScript(`${window.DATA_BASE_URL}/${file}`); }
    } else {
      await loadScript(`${window.DATA_BASE_URL}/${file}`);
    }

  }
})();
