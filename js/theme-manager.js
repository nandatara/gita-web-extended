function updateActiveTheme() {
    const theme = THEMES[currentThemeIndex];
    if (!theme) return; // Safety check
    
    if (!theme[currentMode] || !theme[currentMode].c) {
        console.error(`Theme data missing for index ${currentThemeIndex}, mode ${currentMode}.`);
        return;
    }
    
    const modeColors = theme[currentMode].c;
    
    // 1. Apply all colors from the correct mode (dark or light)
    for (const [key, value] of Object.entries(modeColors)) {
        document.documentElement.style.setProperty(key, value);
    }
    
    // 2. Set the text/accent colors based on the mode
    if (currentMode === 'dark') {
        document.documentElement.classList.add('dark');
        // Gold text theme
        document.documentElement.style.setProperty('--color-text-main', '#ffffad');
        document.documentElement.style.setProperty('--color-text-dim', '#9ca3af');
        document.documentElement.style.setProperty('--color-text-header', '#fb923c');
        document.documentElement.style.setProperty('--color-text-accent', '#fb923c');
        document.documentElement.style.setProperty('--color-text-link', '#60a5fa');
        document.documentElement.style.setProperty('--color-border-main', '#4a5568');
        document.documentElement.style.setProperty('--color-border-accent', '#ffffad');
    } else {
        document.documentElement.classList.remove('dark');
        // Black text theme
        document.documentElement.style.setProperty('--color-text-main', '#111827');
        document.documentElement.style.setProperty('--color-text-dim', '#4b5563');
        document.documentElement.style.setProperty('--color-text-header', '#d97706');
        document.documentElement.style.setProperty('--color-text-accent', '#ea580c');
        document.documentElement.style.setProperty('--color-text-link', '#2563eb');
        document.documentElement.style.setProperty('--color-border-main', '#d1d5db');
        document.documentElement.style.setProperty('--color-border-accent', '#ea580c');
    }
    
    // 3. Update the toggle's checked state
    themeToggle.checked = (currentMode === 'dark');
    
    // 4. Update the active state in the theme picker
    document.querySelectorAll('.theme-swatch').forEach((swatch, index) => {
        swatch.classList.toggle('active', index === currentThemeIndex);
    });
}

function toggleThemeMode(event) {
    if (event) event.stopPropagation();
    
    // Flip the mode
    currentMode = (currentMode === 'dark') ? 'light' : 'dark';
    
    // Save mode
    try {
        localStorage.setItem('gitaAppMode', currentMode);
    } catch (e) {
        console.error("Error saving theme mode to localStorage:", e);
    }
    
    // Re-apply the theme with the new mode
    updateActiveTheme();
    
    // Re-populate the swatches in the settings modal
    populateThemePicker();
}

function applyTheme(themeIndex) {
    currentThemeIndex = themeIndex;
    
    // Save choice
    try {
        localStorage.setItem('gitaAppThemeIndex', currentThemeIndex);
    } catch (e) {
        console.error("Error saving theme index to localStorage:", e);
    }
    
    // Re-apply the full theme
    updateActiveTheme();
}

function populateThemePicker() {
    const themePickerGrid = document.getElementById('theme-picker-grid');
    if (!themePickerGrid) return; // Safety check
    themePickerGrid.innerHTML = ''; // Clear old swatches
    
    // Get the list of themes for the CURRENT mode
    const themesToShow = THEMES.map(theme => ({
        name: theme.name.split(' / ')[currentMode === 'dark' ? 0 : 1],
        color: theme[currentMode].c['--color-bg-main']
    }));

    themesToShow.forEach((theme, index) => {
        const swatch = document.createElement('div');
        swatch.className = 'theme-swatch';
        if (index === currentThemeIndex) {
            swatch.classList.add('active');
        }
        swatch.style.backgroundColor = theme.color;
        swatch.title = theme.name;
        swatch.setAttribute('onclick', `applyTheme(${index})`);
        themePickerGrid.appendChild(swatch);
    });
}

function getSavedThemeIndex() {
    try {
        const savedIndex = localStorage.getItem('gitaAppThemeIndex');
        if (savedIndex !== null && THEMES[savedIndex]) {
            return parseInt(savedIndex, 10);
        }
    } catch (e) {
        console.error("Error reading theme index from localStorage:", e);
    }
    return 0; // Default to first theme index
}

function getSavedMode() {
    try {
        const savedMode = localStorage.getItem('gitaAppMode');
        if (savedMode === 'light') {
            return 'light';
        }
    } catch (e) {
        console.error("Error reading theme mode from localStorage:", e);
    }
    return 'dark'; // Default to dark mode
}

// --- SETTINGS MODAL FUNCTIONS (Updated) ---
function openSettingsModal() {
    apiKeyInput.value = API_KEY;
    updateApiKeyStatus();
    
    // Re-populate the theme picker to show the correct mode/active state
    populateThemePicker();
    themeToggle.checked = (currentMode === 'dark');
    
    settingsModal.classList.remove('hidden');
    settingsModal.classList.add('flex');
    setTimeout(() => {
        settingsModal.classList.add('opacity-100');
        settingsModalBox.classList.add('opacity-100', 'scale-100');
    }, 10);
}

function closeSettingsModal() {
    settingsModal.classList.remove('opacity-100');
    settingsModalBox.classList.remove('opacity-100', 'scale-100');
    settingsModalBox.classList.add('opacity-0', 'scale-95');
    setTimeout(() => {
        settingsModal.classList.add('hidden');
        settingsModal.classList.remove('flex');
    }, 300);
}

function saveSettings() {
    API_KEY = apiKeyInput.value.trim();
    try {
        localStorage.setItem('gitaAppApiKey', API_KEY);
        apiKeyStatus.textContent = "API Key saved successfully!";
        apiKeyStatus.style.color = '#4ade80'; // green-400
        
        setTimeout(() => {
            closeSettingsModal();
        }, 1000);
        
    } catch (e) {
        console.error("Error saving to localStorage:", e);
        apiKeyStatus.textContent = "Error saving key. Your browser might be in private mode or storage is full.";
        apiKeyStatus.style.color = '#f87171'; // red-4400
    }
}


function loadSettings() {
    try {
        // Load API Key (still needed for AI Guide)
        const savedKey = localStorage.getItem('gitaAppApiKey');
        if (savedKey) {
            API_KEY = savedKey;
            console.log("Loaded API Key from storage.");
        }
        
        // Load Theme Mode and Index
        currentMode = getSavedMode();
        currentThemeIndex = getSavedThemeIndex();
        
        // Apply the loaded theme
        updateActiveTheme(); 
        
    } catch (e) {
        console.error("Error reading from localStorage:", e);
    }
}

function updateApiKeyStatus() {
    if (API_KEY && API_KEY.length > 10) {
        apiKeyStatus.textContent = "An API Key is currently saved.";
        apiKeyStatus.style.color = '#4ade80'; // green-400
    } else {
        apiKeyStatus.textContent = "No API Key found. AI features are disabled.";
        apiKeyStatus.style.color = 'var(--color-text-dim)';
    }
}