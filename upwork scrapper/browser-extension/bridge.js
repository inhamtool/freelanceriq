// This bridge only wakes the worker; pairing credentials never enter the page.
if (!globalThis.profileVaultBridgeInstalled) {
  globalThis.profileVaultBridgeInstalled = true;
  const wake = () => {
    if (!chrome.runtime?.id) return;
    chrome.runtime.sendMessage({
      type: 'poll',
      fiverr: /^\/fiverr\/?$/.test(location.pathname),
    }).catch(() => {});
  };
  window.addEventListener('profile-vault-poll', wake);
  window.addEventListener('pageshow', wake);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  wake();
}
