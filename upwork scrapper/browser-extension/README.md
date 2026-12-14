# Profile Vault Local Connector

Install this folder in the browser where you already use Upwork or LinkedIn:

1. Open `chrome://extensions` or `edge://extensions`.
2. Enable Developer mode and click Load unpacked.
3. Select the project's `upwork scrapper\browser-extension` folder.
4. In Profile Vault at http://localhost:3000 click Copy pairing code.
5. Open the extension popup from the browser toolbar, paste the code, and click Connect.
6. Keep the browser open and signed in to the relevant site. Submit a profile link through Profile Vault or your FYP API.

The extension opens the requested Upwork or LinkedIn profile in an **inactive tab in the existing browser**, captures the loaded main content, and closes only the tab it created. Your regular tabs stay open. No cookie permission is requested. Forms, scripts, and embedded page state are excluded from captured HTML. Loaded main content may include more than the target profile's fields; protect stored HTML as personal data.

The extension pairs only with the local service on port 3000. The browser remembers the pairing and checks automatically on startup. When the browser is awake, a background alarm checks roughly every 30 seconds. Each analyzer wakes the connector while loading a URL. Keep the local analyzer on port 5173 for Fiverr browser captures. After a code update, reload the existing unpacked extension and refresh your analyzer tabs.

The pairing code controls access to pending profile jobs and results. Keep it local; do not commit `data/extension-key`. Disconnect in the extension popup to remove its copy. Browser installation and LinkedIn sign-in must be completed by the user; the application cannot silently install an extension into a personal browser.

This is a local, single-user integration. It does not bypass sign-in, verification, or access restrictions, load all paginated sections, or guarantee complete extraction. If the signed-in browser still cannot display a profile, the request fails explicitly. Only use profiles you have permission to process.
