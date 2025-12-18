// background.js - Background service worker for the extension

console.log('Job Assistant background script loaded');

// Listen for extension installation
chrome.runtime.onInstalled.addListener(() => {
    console.log('Job Assistant Extension installed');
});

// Listen for messages from content scripts or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'processJob') {
        handleJobProcessing(request.data)
            .then(result => sendResponse({ success: true, result }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true;
    }
});

// Handle job processing
async function handleJobProcessing(data) {
    return data;
}
