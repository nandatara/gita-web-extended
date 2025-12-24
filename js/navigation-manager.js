function loadChapter(chapterNum, targetSimpleVerse = '1') {
    showLoader(true);
    stopCurrentAudio();
    verseContainer.innerHTML = ''; 
    verseObserver.disconnect();
    
    searchResultsContainer.classList.add('hidden');
    verseContainer.classList.remove('hidden');

    try {
        const verses = CHAPTER_DATA_DB[chapterNum];
        if (!verses || verses.length === 0) {
            throw new Error(`Chapter ${chapterNum} data not found. Please ensure 'data/chapter-${chapterNum}.js' exists and was loaded correctly.`);
        }
        
        populateVerseSelect(chapterNum);
        
        // --- NEW JUMP LOGIC ---
        const newVerseNumString = `${chapterNum}:${targetSimpleVerse}`;
        const targetOption = verseSelect.querySelector(`option[value="${newVerseNumString}"]`);
        
        let verseToJumpTo = `${chapterNum}:1`;
        
        if (targetOption) {
            verseSelect.value = newVerseNumString;
            verseToJumpTo = newVerseNumString;
        }
        
        updateVerseNavButtons(); // <-- THIS CALL REQUIRES THE NEW FUNCTION
        // --- END NEW JUMP LOGIC ---
        
        verses.forEach((verse, index) => {
            const verseCard = createVerseCard(verse, index);
            verseContainer.appendChild(verseCard);
            verseObserver.observe(verseCard);
        });
        
        updateNavButtons(parseInt(chapterNum));

        const verseId = `verse-${verseToJumpTo.replace(':', '-')}`;
        const element = document.getElementById(verseId);
        
        if (element) {
            isJumping = verseToJumpTo;
            customScrollToElement(element);
            highlightVerse(element);
        } else {
            window.scrollTo(0, 0);
        }

    } catch (error) {
        console.error("Error loading chapter:", error);
        verseContainer.innerHTML = `<div class="border p-6 rounded-lg shadow-lg" style="background-color: #5a0000; border-color: #ff4d4d; color: #ffffff;">${error.message}</div>`;
    } finally {
        showLoader(false);
    }
}

function setupVerseObserver() {
    const options = {
        root: null, // relative to the viewport
        rootMargin: '-40% 0px -60% 0px', // Trigger when verse is in the middle 20% of the screen
        threshold: 0
    };

    verseObserver = new IntersectionObserver(handleVerseIntersection, options);
}

function handleVerseIntersection(entries, observer) {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const intersectingVerseNum = entry.target.getAttribute('data-verse-num');
            if (!intersectingVerseNum) return;

            if (isJumping) {
                if (intersectingVerseNum === isJumping) {
                    if (verseSelect.value !== intersectingVerseNum) {
                        verseSelect.value = intersectingVerseNum;
                        updateVerseNavButtons(); // <-- THIS CALL REQUIRES THE NEW FUNCTION
                    }
                    isJumping = null;
                }
            } else {
                if (verseSelect.value !== intersectingVerseNum) {
                    verseSelect.value = intersectingVerseNum;
                    updateVerseNavButtons(); // <-- THIS CALL REQUIRES THE NEW FUNCTION
                }
            }
        }
    });
}

function jumpToVerseFromSelect(valueFromSelect) {
    // valueFromSelect is now usually "2" (verse only), but older code may pass "1:2"
    const chapterNum = parseInt(chapterSelect.value, 10);

    let targetSimpleVerse = String(valueFromSelect);

    // If an older caller passes "1:2", extract the verse part
    if (targetSimpleVerse.includes(':')) {
        targetSimpleVerse = targetSimpleVerse.split(':')[1];
    }

    // Sync dropdown (now expects just "2")
    verseSelect.value = targetSimpleVerse;

    // Use your existing jump-enabled chapter loader
    loadChapter(chapterNum, targetSimpleVerse);

    // Update button enable/disable
    updateVerseNavButtons();
}

function jumpToVerse(chapterNum, verseNum) {
    isJumping = verseNum;
    
    clearSearch();
    chapterSelect.value = chapterNum;
    // Note: loadChapter will be called, which handles its own updateVerseNavButtons()
    loadChapter(chapterNum); 
    
    setTimeout(() => {
        const verseId = `verse-${verseNum.replace(':', '-')}`;
        const element = document.getElementById(verseId);
        
        if (element) {
            verseSelect.value = verseNum;
            updateVerseNavButtons(); // <-- THIS CALL REQUIRES THE NEW FUNCTION
            customScrollToElement(element);
            highlightVerse(element);
        } else {
            console.warn(`Could not find element with ID: ${verseId}`);
            isJumping = null;
        }
    }, 100); 
}

// --- Chapter Navigation Functions ---
function goToNextChapter() {
    let currentChapter = parseInt(chapterSelect.value);
    const chapterCount = Object.keys(CHAPTER_DATA_DB).length;
    if (currentChapter < chapterCount) {
        currentChapter++;
        chapterSelect.value = currentChapter;
        loadChapter(currentChapter);
        
        // NEW: Scroll to the first verse of the new chapter
        const firstVerseNum = `${currentChapter}:1`;
        const firstVerseId = `verse-${firstVerseNum.replace(':', '-')}`;
        const firstVerseElement = document.getElementById(firstVerseId);
        
        if (firstVerseElement) {
            isJumping = firstVerseNum; // Set jump target
            customScrollToElement(firstVerseElement);
        } else {
            window.scrollTo(0, 0); // Fallback
        }
    }
}
// REPLACE the old function with this:
function goToPrevChapter() {
    let currentChapter = parseInt(chapterSelect.value);
    if (currentChapter > 1) {
        currentChapter--;
        chapterSelect.value = currentChapter;
        loadChapter(currentChapter);
        
        // NEW: Scroll to the first verse of the new chapter
        const firstVerseNum = `${currentChapter}:1`;
        const firstVerseId = `verse-${firstVerseNum.replace(':', '-')}`;
        const firstVerseElement = document.getElementById(firstVerseId);
        
        if (firstVerseElement) {
            isJumping = firstVerseNum; // Set jump target
            customScrollToElement(firstVerseElement);
        } else {
            window.scrollTo(0, 0); // Fallback
        }
    }
}

function highlightVerse(element) {
    element.classList.add('highlight-verse');
    setTimeout(() => {
        element.classList.remove('highlight-verse');
    }, 2500);
}

/**
 * Scrolls to a specific element, factoring in the sticky header's height.
 */
function customScrollToElement(element) {
    if (!element) return;

    const header = document.querySelector('header');
    // Get the exact height of the header
    const headerHeight = header ? header.offsetHeight : 0;
    
    // Get the element's position on the page
    const elementTop = element.getBoundingClientRect().top + window.scrollY;
    
    // Calculate the target scroll position:
    // (Element's Top) - (Header's Height) - (20px of padding)
    const targetScrollY = elementTop - headerHeight - 20; 

    window.scrollTo({
        top: targetScrollY,
        behavior: 'smooth'
    });
}

function updateNavButtons(chapterNum) {
    const prevBtn = document.getElementById('prev-chapter-btn');
    const nextBtn = document.getElementById('next-chapter-btn');
    // This safety check is critical
    if (!prevBtn || !nextBtn) {
        console.error("COULD NOT FIND VERSE BUTTONS. Check your HTML IDs.");
        return; 
    }
    const chapterCount = Object.keys(CHAPTER_DATA_DB).length;

    prevBtn.disabled = (chapterNum === 1);
    nextBtn.disabled = (chapterNum === chapterCount);
    
    prevBtn.classList.toggle('opacity-50', chapterNum === 1);
    nextBtn.classList.toggle('opacity-50', chapterNum === chapterCount);
    prevBtn.classList.toggle('cursor-not-allowed', chapterNum === 1);
    nextBtn.classList.toggle('cursor-not-allowed', chapterNum === chapterCount);
}


/**
 * Disables/Enables the new Prev/Next verse buttons based on position.
 */
function updateVerseNavButtons() {
    const prevBtn = document.getElementById('prev-verse-btn');
    const nextBtn = document.getElementById('next-verse-btn');
    
    if (!prevBtn || !nextBtn) return; // Safety check
    
    const currentIndex = verseSelect.selectedIndex;
    const totalVerses = verseSelect.options.length;
    
    const atStart = (currentIndex === 0);
    const atEnd = (currentIndex === totalVerses - 1);
    
    prevBtn.disabled = atStart;
    nextBtn.disabled = atEnd;
    
    prevBtn.classList.toggle('opacity-50', atStart);
    nextBtn.classList.toggle('opacity-50', atEnd);
    prevBtn.classList.toggle('cursor-not-allowed', atStart);
    nextBtn.classList.toggle('cursor-not-allowed', atEnd);
}

/**
 * Jumps to the next verse in the current chapter.
 */
function goToNextVerse() {
    const newIndex = verseSelect.selectedIndex + 1;
    if (newIndex < verseSelect.options.length) {
        jumpToVerseFromSelect(verseSelect.options[newIndex].value);
    }
}

/**
 * Jumps to the previous verse in the current chapter.
 */
function goToPrevVerse() {
    const newIndex = verseSelect.selectedIndex - 1;
    if (newIndex >= 0) {
        jumpToVerseFromSelect(verseSelect.options[newIndex].value);
    }
}
