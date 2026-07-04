// Minimal service worker — keeps the extension alive and relays messages
// between the popup and content scripts if they're on different frames.
// Most logic lives in popup.ts and content/index.ts directly.

chrome.runtime.onInstalled.addListener(() => {
  console.log('[Myobu] Extension installed.')
})
