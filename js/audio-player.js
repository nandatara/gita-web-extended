// --- AUDIO PLAYER LOGIC (With Smart Scrolling) ---
// const AUDIO_BASE_URL = "https://cozy-sorbet-09ae9e.netlify.app";
// Added the AUDIO_BASE_URL when audio was separated to a new project in line 2 above on Netlify at 12 pm on Dec 21, 2025
const AUDIO_BASE_URL = window.RUNTIME_CONFIG?.AUDIO_BASE_URL ?? "";
// Changed on Dec 21, 2025 at 2:05 pm. If need to revert Uncomment Line 2
let isAutoPlay = false;
let currentVerseForAudio = null; 
let currentButton = null;

document.addEventListener('DOMContentLoaded', () => {
    // 1. Get reference to the player directly
    const playerEl = document.getElementById('global-audio-player');
    const autoPlayToggle = document.getElementById('autoplay-toggle');

    // 2. Setup Toggle Listener
    if (autoPlayToggle) {
        autoPlayToggle.addEventListener('change', (e) => {
            isAutoPlay = e.target.checked;
            console.log("Auto-Play is now:", isAutoPlay); 
        });
    }

    // 3. Setup Audio Events
    if (playerEl) {
        playerEl.onended = () => {
            if (isAutoPlay && currentVerseForAudio) {
                // Determine duration of pause between verses (optional, currently instant)
                playNextVerse();
            } else {
                resetCurrentButton();
            }
        };

        playerEl.onerror = () => {
            console.error(`Error playing audio source: ${playerEl.src}`);
            resetCurrentButton();
        };
    }
});

function getPlayer() {
    return document.getElementById('global-audio-player');
}

function showLoader(isLoading) {
    const loader = document.getElementById('loader');
    if (loader) {
        if (isLoading) loader.classList.remove('hidden');
        else loader.classList.add('hidden');
    }
}

function playSanskritAudio(button, verseNum) {
    const player = getPlayer();
    if (!player) return;

    // Toggle logic: If clicking the same playing button, pause it.
    if (button === currentButton && !player.paused) {
        stopCurrentAudio();
        return;
    }

    // Stop previous
    stopCurrentAudio();
    
    currentButton = button;
    currentVerseForAudio = verseNum; 
    
    setButtonState(button, 'loading');

    try {
        const [chapter, verse] = verseNum.split(':');
        const recitationSet = 'meenu'; 
        const chapterFolder = `c${chapter}`;
        const verseFile = `${chapter}_${verse}.m4a`;
        
//        const audioUrl = `./audio/${recitationSet}/${chapterFolder}/${verseFile}`;
//          const audioUrl = `${AUDIO_BASE_URL}/audio/${recitationSet}/${chapterFolder}/${verseFile}`;
// Changed url on Dec 21, 2025 for separating audio to a new project in netlify at 12 pm
          const audioUrl = AUDIO_BASE_URL
  ? `${AUDIO_BASE_URL}/audio/${recitationSet}/${chapterFolder}/${verseFile}`
  : `./audio/${recitationSet}/${chapterFolder}/${verseFile}`;
// Modified on Dec 21, 2025 for toggle beween local and Network at 2:09 pm
        
        player.src = audioUrl;
        player.load();
        
        const playPromise = player.play();
        
        if (playPromise !== undefined) {
            playPromise.then(() => {
                setButtonState(button, 'playing');
                showAudioIndicator(true);
                highlightPlayingVerse(verseNum);
            }).catch(e => {
                console.error("Playback failed:", e);
                resetCurrentButton();
            });
        }

    } catch (error) {
        console.error("Error setting up audio:", error);
        resetCurrentButton();
    }
}

function playNextVerse() {
    if (!currentVerseForAudio) return;

    const [chapter, verse] = currentVerseForAudio.split(':');
    const nextVerseNum = parseInt(verse) + 1;
    const nextVerseString = `${chapter}:${nextVerseNum}`;

    // Find the card for the next verse
    const nextCardId = `verse-${chapter}-${nextVerseNum}`;
    const nextCard = document.getElementById(nextCardId);

    if (nextCard) {
        // Find the play button inside that card
        const playBtn = nextCard.querySelector('button[onclick^="playSanskritAudio"]');
        if (playBtn) {
            
            // --- NEW: SMART SCROLL LOGIC ---
            // Instead of scrollIntoView, we calculate the offset manually
            smartScrollTo(nextCard);
            
            // Wait a tiny bit for scroll to start, then play
            setTimeout(() => {
                playSanskritAudio(playBtn, nextVerseString);
            }, 600);
        }
    } else {
        console.log("End of chapter reached or next verse not found.");
        resetCurrentButton();
    }
}

/**
 * Scrolls to an element accounting for the Sticky Header height.
 */
function smartScrollTo(element) {
    if (!element) return;

    const header = document.querySelector('header');
    // Get header height (default to 80 if null)
    const headerHeight = header ? header.offsetHeight : 80;
    
    // Get element's absolute position relative to the document
    const elementPosition = element.getBoundingClientRect().top + window.scrollY;
    
    // Calculate position: Element Top - Header Height - 20px Buffer
    const offsetPosition = elementPosition - headerHeight - 20;

    window.scrollTo({
        top: offsetPosition,
        behavior: "smooth"
    });
}

function stopCurrentAudio() {
    const player = getPlayer();
    showAudioIndicator(false);
    
    if (player) {
        player.pause();
        player.currentTime = 0;
    }
    
    // Remove visual border from all cards
    document.querySelectorAll('.verse-card').forEach(c => c.classList.remove('border-orange-500', 'border-2'));

    if (currentButton) {
        setButtonState(currentButton, 'play');
    }
    currentButton = null;
}

function highlightPlayingVerse(verseNum) {
    // Remove old highlights
    document.querySelectorAll('.verse-card').forEach(c => c.classList.remove('border-orange-500', 'border-2'));
    
    const cardId = `verse-${verseNum.replace(':', '-')}`;
    const card = document.getElementById(cardId);
    if (card) {
        card.classList.add('border-orange-500', 'border-2');
    }
}

function showAudioIndicator(visible) {
    const indicator = document.getElementById('audio-indicator');
    if (indicator) {
        if (visible) indicator.classList.remove('hidden');
        else indicator.classList.add('hidden');
    }
}

function setButtonState(button, state) {
    if (!button) return;
    const svgIcon = button.querySelector('svg');
    if (!svgIcon) return; 

    // Simple Icons
    const playIcon = `<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clip-rule="evenodd"></path>`;
    const stopIcon = `<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clip-rule="evenodd"></path>`;
    const loadingIcon = `<path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>`;

    if (state === 'loading') {
        svgIcon.innerHTML = loadingIcon;
        svgIcon.classList.add('animate-spin');
    } else if (state === 'playing') {
        svgIcon.innerHTML = stopIcon;
        svgIcon.classList.remove('animate-spin');
    } else { 
        svgIcon.innerHTML = playIcon;
        svgIcon.classList.remove('animate-spin');
    }
}

function resetCurrentButton() {
    showAudioIndicator(false);
    if (currentButton) {
        setButtonState(currentButton, 'play');
    }
    currentButton = null;
    currentVerseForAudio = null;
}