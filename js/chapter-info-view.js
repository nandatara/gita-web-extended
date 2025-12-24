// --- CHAPTER INFO MANAGER ---

let chapterInfoModal, chapterInfoBox;

function openChapterInfo() {
    // 1. Get current chapter from the dropdown
    const chapterSelect = document.getElementById('chapter-select');
    const currentChapter = chapterSelect ? chapterSelect.value : 1;

    // 2. Verify Data exists
    if (typeof CHAPTER_INFO === 'undefined' || !CHAPTER_INFO[currentChapter]) {
        console.warn("Chapter info data not found.");
        alert("Summary not available for this chapter yet.");
        return;
    }

    const data = CHAPTER_INFO[currentChapter];

    // 3. Populate UI
    // Bind elements
    chapterInfoModal = document.getElementById('chapter-info-modal');
    chapterInfoBox = document.getElementById('chapter-info-box');
    
    document.getElementById('ci-number').textContent = currentChapter;
    
    // Title: "Arjuna Visada Yoga (अर्जुनविषादयोग)"
    document.getElementById('ci-title').innerHTML = `${data.name_translation} <span class="text-lg font-normal text-gray-500 dark:text-gray-400 ml-2 devanagari">${data.name_hindi}</span>`;
    
    // Transliterated Name
    document.getElementById('ci-translation').textContent = data.name_transliterated;

    // Meaning
    document.getElementById('ci-meaning').textContent = data.name_meaning;

    // Summaries
    document.getElementById('ci-summary-en').textContent = data.summary_en;
    document.getElementById('ci-summary-hi').textContent = data.summary_hi;

    // 4. Show Modal (Animation Logic)
    chapterInfoModal.classList.remove('hidden');
    chapterInfoModal.classList.add('flex');
    
    // Small timeout to allow display:flex to apply before opacity transition
    setTimeout(() => {
        chapterInfoModal.classList.remove('opacity-0');
        chapterInfoBox.classList.remove('scale-95');
        chapterInfoBox.classList.add('scale-100');
    }, 10);
}

function closeChapterInfo() {
    if (!chapterInfoModal) return;

    chapterInfoModal.classList.add('opacity-0');
    chapterInfoBox.classList.remove('scale-100');
    chapterInfoBox.classList.add('scale-95');
    
    setTimeout(() => {
        chapterInfoModal.classList.remove('flex');
        chapterInfoModal.classList.add('hidden');
    }, 300);
}

// Close on Escape key (Optional: Add to your global key listener in app.js if preferred)
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && chapterInfoModal && !chapterInfoModal.classList.contains('hidden')) {
        closeChapterInfo();
    }
});