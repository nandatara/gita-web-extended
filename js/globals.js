// --- SHARED GLOBALS ---

// Data & State
var API_KEY = ""; 
var currentMode = 'dark'; 
var currentThemeIndex = 0; 
var epithetRegex = null; 
var epithetHideTimeout = null; 
var verseObserver = null; 
var isJumping = null; 

// DOM Elements - Main Layout
var verseContainer = document.getElementById('verse-container');
var chapterSelect = document.getElementById('chapter-select');
var verseSelect = document.getElementById('verse-select');
var loader = document.getElementById('loader');

// DOM Elements - Search
var searchInput = document.getElementById('search-input');
var searchClearBtn = document.getElementById('search-clear-btn');
var searchResultsContainer = document.getElementById('search-results-container');
var searchResultsList = document.getElementById('search-results-list');
var searchResultsTitle = document.getElementById('search-results-title');

// DOM Elements - AI Chat
var aiChatModal = document.getElementById('ai-chat-modal');
var aiChatModalBox = document.getElementById('ai-chat-modal-box');
var aiChatTitle = document.getElementById('ai-chat-title');
var aiChatContext = document.getElementById('ai-chat-context');
var aiChatVerseFullContext = document.getElementById('ai-chat-verse-full-context');
var aiChatQuery = document.getElementById('ai-chat-query');
var aiChatSubmitBtn = document.getElementById('ai-chat-submit-btn');
var aiChatLoader = document.getElementById('ai-chat-loader');
var aiChatResponse = document.getElementById('ai-chat-response');

// DOM Elements - Settings
var settingsModal = document.getElementById('settings-modal');
var settingsModalBox = document.getElementById('settings-modal-box');
var apiKeyInput = document.getElementById('api-key-input');
var apiKeyStatus = document.getElementById('api-key-status');
var themePickerGrid = document.getElementById('theme-picker-grid');
var themeToggle = document.getElementById('theme-toggle');

// DOM Elements - Epithets
var epithetTooltip = document.getElementById('epithet-tooltip'); 
var epithetTooltipTitle = document.getElementById('epithet-tooltip-title'); 
var epithetTooltipText = document.getElementById('epithet-tooltip-text'); 

// DOM Elements - Stats
var statsModal = document.getElementById('stats-modal');
var statsModalBox = document.getElementById('stats-modal-box');
var statsTotalChapters = document.getElementById('stats-total-chapters');
var statsTotalVerses = document.getElementById('stats-total-verses');
var statsVerseGrid = document.getElementById('stats-verse-grid');
// DOM Elements - Architecture & Lightbox. Added Nov 25, 2025
var archModal = document.getElementById('arch-modal');
var archModalBox = document.getElementById('arch-modal-box');
var lightboxModal = document.getElementById('lightbox-modal');
var lightboxImg = document.getElementById('lightbox-img');
var lightboxCaption = document.getElementById('lightbox-caption');

// DOM Elements - Concordance Added Nov 25, 2025
var statsDashboardView = document.getElementById('stats-dashboard-view');
var statsConcordanceView = document.getElementById('stats-concordance-view');
var statsToggleBtn = document.getElementById('stats-toggle-btn');
var concordanceList = document.getElementById('concordance-list');
var concordanceSearch = document.getElementById('concordance-search');

function getVerseKey() {
    const ch = document.getElementById('chapter-select').value;
    const v  = document.getElementById('verse-select').value;

    if (!ch || !v) return null;
    return `${ch}:${v}`;     // always correct now
}
