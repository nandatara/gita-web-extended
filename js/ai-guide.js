// --- AI CHAT LOGIC ---

async function handleAiChatSubmit() {
    const userQuestion = aiChatQuery.value.trim();
    const verseContext = aiChatVerseFullContext.value;
    
    if (!userQuestion) {
        displayAiResponse("Please enter a question.", true);
        return;
    }
    
    if (!checkApiKey("AI Gita Guide")) return;

    aiChatLoader.classList.remove('hidden');
    aiChatResponse.textContent = '';
    aiChatSubmitBtn.disabled = true;
    aiChatSubmitBtn.style.opacity = '0.5';

    try {
        if (!API_KEY) loadSettings(); 
        if (!API_KEY) throw new Error("API Key is not set.");
        
        // 1. Sanitize Key
        const cleanKey = API_KEY.trim();

        // 2. Attempt Chat with updated model list
        const aiText = await attemptChatWithFallbacks(verseContext, userQuestion, cleanKey);
        
        if (aiText) {
            displayAiResponse(aiText);
        } else {
            throw new Error("No response from AI.");
        }
    } catch (error) {
        console.error("Chat Failed.", error);
        displayAiResponse(`<b>Connection Failed.</b><br>Error: ${error.message}<br><br>Please check the console (F12) for details.`, true);
    } finally {
        aiChatLoader.classList.add('hidden');
        aiChatSubmitBtn.disabled = false;
        aiChatSubmitBtn.style.opacity = '1.0';
    }
}

async function attemptChatWithFallbacks(verseText, userQuestion, apiKey) {
    // UPDATED: Prioritizing the models your account actually has
    const MODELS_TO_TRY = [
        'gemini-2.5-flash',             // <--- Your primary model
        'gemini-2.5-pro-preview-03-25', // <--- Your backup high-IQ model
        'gemini-1.5-flash',             // Standard fallback
        'gemini-1.5-flash-latest',
        'gemini-1.5-pro',
        'gemini-1.0-pro'
    ];

    let lastError = null;

    for (const modelName of MODELS_TO_TRY) {
        try {
            // console.log(`Trying model: ${modelName}...`); // Optional debug
            const result = await callGeminiChatSingleModel(verseText, userQuestion, modelName, apiKey);
            console.log(`Success! Connected to ${modelName}`);
            return result; 
        } catch (error) {
            console.warn(`Failed with ${modelName}:`, error.message);
            lastError = error;
        }
    }

    throw new Error(`All models failed. (Last error: ${lastError.message})`);
}

async function callGeminiChatSingleModel(verseText, userQuestion, modelName, apiKey) {
    const systemPrompt = "You are a helpful, wise, and philosophical guide for the Bhagavad Gita. Keep answers concise (max 150 words) and relevant to the verse.";
    
    const userPrompt = `CONTEXT:\n${verseText}\n\nQUESTION:\n"${userQuestion}"`;

    // Using v1beta to ensure access to 2.5 models
    const CHAT_URL = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
    
    const payload = {
        contents: [{ "parts": [{ "text": userPrompt }] }],
        systemInstruction: { "parts": [{ "text": systemPrompt }] },
        generationConfig: { maxOutputTokens: 500 }
    };

    const response = await fetch(CHAT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        if (response.status === 404) throw new Error(`Model ${modelName} not found`);
        if (response.status === 400) throw new Error("Bad Request (Check API Key format)");
        if (response.status === 403) throw new Error("Permission Denied (Check API Key validity)");
        throw new Error(`API Error: ${response.status}`);
    }

    const result = await response.json();
    return result.candidates?.[0]?.content?.parts?.[0]?.text;
}

// --- AI CHAT UI FUNCTIONS ---

function checkApiKey(featureName = "This feature") {
    if (API_KEY && API_KEY.length > 10) {
        return true;
    }
    alert(`${featureName} requires a Google Gemini API key.\nPlease open Settings (gear icon) to add your key.`);
    openSettingsModal();
    return false;
}

function openAiChat(verseNum, iast, fullContext) {
    if (!checkApiKey("AI Gita Guide")) return;
    
    aiChatTitle.textContent = `Ask Guide About Verse ${verseNum}`;
    
    // Show a snippet of the context in the modal
    aiChatContext.innerHTML = `<span class="italic text-gray-600 dark:text-gray-400">${iast}</span>`; 
    
    // Store full context in hidden input
    aiChatVerseFullContext.value = fullContext; 
    
    // Reset UI
    aiChatQuery.value = '';
    aiChatResponse.textContent = 'Ask a question to receive an answer.';
    aiChatResponse.style.color = 'var(--color-text-dim)';
    
    aiChatLoader.classList.add('hidden');
    
    // Open Modal
    aiChatModal.classList.remove('hidden');
    aiChatModal.classList.add('flex');
    setTimeout(() => {
        aiChatModal.classList.add('opacity-100');
        aiChatModalBox.classList.add('opacity-100', 'scale-100');
    }, 10); 
    
    // Focus input for better UX
    setTimeout(() => aiChatQuery.focus(), 100);
}

function closeAiChat() {
    aiChatModal.classList.remove('opacity-100');
    aiChatModalBox.classList.remove('opacity-100', 'scale-100');
    aiChatModalBox.classList.add('opacity-0', 'scale-95'); 
    setTimeout(() => {
        aiChatModal.classList.add('hidden');
        aiChatModal.classList.remove('flex');
    }, 300); 
}

function displayAiResponse(text, isError = false) {
    aiChatLoader.classList.add('hidden');
    
    if (isError) {
        aiChatResponse.innerHTML = text;
        aiChatResponse.style.color = '#f87171'; // red-400
    } else {
        // Format the AI text (Basic Markdown support)
        const formattedText = parseBasicMarkdown(text);
        aiChatResponse.innerHTML = formattedText;
        aiChatResponse.style.color = 'var(--color-text-main)';
    }
}

/**
 * Simple parser to convert Gemini's Markdown bolding/lists to HTML
 */
function parseBasicMarkdown(text) {
    if (!text) return '';
    
    let html = text
        // Escape HTML to prevent injection (basic)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        
        // Bold: **text** -> <b>text</b>
        .replace(/\*\*(.*?)\*\*/g, '<b class="text-orange-600 dark:text-orange-400">$1</b>')
        
        // Bold: __text__ -> <b>text</b>
        .replace(/__(.*?)__/g, '<b>$1</b>')
        
        // Italic: *text* -> <i>text</i>
        .replace(/\*(.*?)\*/g, '<i>$1</i>')
        
        // Bullet points: * Item -> <li>Item</li> (Simple implementation)
        .replace(/^\* (.*$)/gm, '<li class="ml-4 list-disc">$1</li>')
        
        // Newlines -> <br>
        .replace(/\n/g, '<br>');

    return html;
}