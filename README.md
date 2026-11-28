# One-Tab-Zone

One-Tab-Zone is a Manifest V3 browser extension that keeps top-level browsing on one exact page URL for 1–1440 minutes. The same plain JavaScript source is packaged with separate Chromium and Firefox manifests.

## Build

Requires Node.js 20 or newer. No runtime dependencies are required.

```sh
npm run icons
npm test
npm run build
```

Build output: `dist/chromium/`, `dist/firefox/`, `one-tab-zone-chromium.zip`, and `one-tab-zone-firefox.zip`. The icon generator makes the four PNG sizes. The build uses `archiver` if available, otherwise Python on macOS/Linux or PowerShell on Windows to create ZIPs.

## Load unpacked / temporarily

- **Chrome:** open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select `dist/chromium`.
- **Edge:** open `edge://extensions`, enable Developer mode, choose **Load unpacked**, and select `dist/chromium`.
- **Brave:** open `brave://extensions`, enable Developer mode, choose **Load unpacked**, and select `dist/chromium`.
- **Opera:** open `opera://extensions`, enable Developer mode, choose **Load unpacked**, and select `dist/chromium`.
- **Firefox:** open `about:debugging` → **This Firefox** → **Load Temporary Add-on…** and select `dist/firefox/manifest.json`. Temporary add-ons are removed when Firefox closes.

The first test should use a non-critical profile. Keep the browser's extension access permissions enabled for the websites you intend to lock.

## Store submission guide

1. Run the build and test each browser package, then upload the corresponding ZIP (Firefox's temporary add-on load is a directory operation; AMO accepts the Firefox ZIP).
2. **AMO:** sign in to addons.mozilla.org, submit a new add-on, upload `one-tab-zone-firefox.zip`, complete the listing, privacy, and source-code questions, and submit for review. Replace `one-tab-zone@CHANGE-ME.example` with a stable unique ID before release. The manifest declares no data collection.
3. **Opera Add-ons:** use the Opera developer dashboard, create a submission, upload `one-tab-zone-chromium.zip`, provide listing assets and disclosures, and submit for review.
4. **Microsoft Edge Add-ons:** use Partner Center → Edge program → Extensions, create a listing, upload `one-tab-zone-chromium.zip`, complete privacy and permission disclosures, then submit certification.
5. **Chrome Web Store:** use the developer dashboard, create a new item, upload `one-tab-zone-chromium.zip`, complete store listing, privacy practices, and permissions justification, then submit for review. Brave users can install from this listing.

### Suggested single-purpose description

“One-Tab-Zone temporarily restricts top-level browser navigation to one user-selected page URL, then automatically removes the restriction when the chosen focus timer expires.”

### Privacy policy text

“One-Tab-Zone does not collect, transmit, sell, or share personal data. The page URL and focus-session end time that the user chooses are stored locally in the browser using the extension storage API. This information is used only to enforce and display the active focus session and is removed when that session expires. The extension makes no analytics or advertising requests.”

Host permission disclosure: “Access to websites is used to block top-level navigation away from the exact URL selected for an active focus session. Browsing data is not read for analytics or transmitted.”

Permission justifications:

- `declarativeNetRequest`: redirects disallowed top-level website requests directly to the saved focus URL.
- `storage`: persists the selected page URL and end timestamp across popup closure and browser restart.
- `alarms`: schedules reliable lock expiry when the background context is suspended.
- `tabs`: checks already-open tabs and catches tab creation, URL changes, and replacements that network rules do not cover.
- `scripting`: installs the same-document route guard in the already-open focus tab when a session starts, so the user does not have to reload it.
- `<all_urls>` host access: lets the extension apply a restriction across destinations. Firefox requests this permission only when the user confirms starting focus; Chromium manifests request it at install because dynamic rules need access to destinations.

## How blocking works

The primary control is one dynamic Declarative Net Request rule limited to `main_frame`; it allows requests to the selected hostname so that page can load. Tab listeners and a top-level content script send disallowed same-host full-page or SPA route changes directly back to the saved URL, including YouTube video changes. The fallback also checks tabs at startup, creation, URL update, and replacement, handling existing tabs and browser-owned pages that DNR cannot redirect. The lock is persisted in `storage.local`; an alarm is restored from its end timestamp on startup and rechecked whenever the alarm wakes. Frames and embeds are unaffected because the DNR rule targets only `main_frame` and the content script runs only in the top frame.

## Known limits

- Browser-owned pages and special URLs are not uniformly interceptable across browsers. The tab fallback redirects URLs the browser exposes, but browsers reserve some pages and transitions from extensions.
- The person using the browser can disable or remove the extension from its management page. Browser policy or managed-device controls are needed to prevent this.
- Private/incognito windows require enabling **Allow in private/incognito** for the extension. Browser support and behavior differ by browser.
- Changing the system clock can affect alarm delivery and the displayed remaining time; the end timestamp is checked whenever the extension wakes, but the extension cannot control the OS clock.
- DNR host permission behavior and Firefox's newer Manifest V3 support can differ between browser releases. Validate each package against the current store validators and browser versions before publishing.
- A browser may refuse to redirect an internal page, new-tab page, or extension-management page; extension APIs cannot provide a tamper-proof kiosk lock.

## Files

`manifest.chromium.json` and `manifest.firefox.json` are copied to the generated package as `manifest.json`. All behavior and UI files are shared. See `tests/shared.test.js` for exact URL validation coverage.
