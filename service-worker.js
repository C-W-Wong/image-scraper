// Service worker for Chrome Image Scraper Extension
// Handles communication coordination and side panel management

// Enable side panel on extension icon click
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error('Error setting panel behavior:', error));

// Listen for messages from side panel or content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'openSidePanel') {
    chrome.sidePanel.open({ windowId: sender.tab.windowId })
      .then(() => sendResponse({ success: true }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  }

  // Log any other messages for debugging
  console.log('Service worker received message:', message);
  return false;
});

// Handle extension installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('Image Scraper Extension installed successfully');
});
