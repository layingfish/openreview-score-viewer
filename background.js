// background.js — service worker
// Only fires TabUpdated when the URL *changes* (SPA navigation between papers).
// This avoids sending a redundant message on the initial page load,
// which would cause the content script to run main() twice.

const tabUrls = new Map();

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete') return;
  if (!tab.url?.includes('openreview.net/forum')) return;

  const prev = tabUrls.get(tabId);
  tabUrls.set(tabId, tab.url);

  // Only notify the content script when navigating to a *different* paper
  if (prev && prev !== tab.url) {
    chrome.tabs.sendMessage(tabId, { message: 'TabUpdated' }).catch(() => {});
  }
});

// Clean up when a tab is closed
chrome.tabs.onRemoved.addListener(tabId => tabUrls.delete(tabId));
