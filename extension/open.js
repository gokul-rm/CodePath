// Keep a single workspace when the toolbar icon is clicked repeatedly.
chrome.action.onClicked.addListener(async () => {
  const url = chrome.runtime.getURL('dashboard.html')
  const contexts = chrome.runtime.getContexts
    ? await chrome.runtime.getContexts({ contextTypes: ['TAB'] })
    : []
  const current = contexts.find((c) => c.documentUrl?.split('#')[0] === url && c.tabId >= 0)
  if (current) {
    await chrome.windows.update(current.windowId, { focused: true })
    await chrome.tabs.update(current.tabId, { active: true })
  } else await chrome.tabs.create({ url })
})
