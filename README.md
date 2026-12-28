# PostNL browser extensions

This repository contains the browser extension which is needed to install [the PostNL Home Assistant integration](https://github.com/arjenbos/ha-postnl).


## How to install the extension
### Chrome
Follow this guide to install the extension: https://developer.chrome.com/docs/extensions/mv3/getstarted/development-basics/#load-unpacked

### Edge
You need to use the **Chrome extension**. According to [Microsoft](https://support.microsoft.com/en-us/microsoft-edge/add-turn-off-or-remove-extensions-in-microsoft-edge-9c0ec68c-2fbc-2f2c-9ff0-bdc76f46b026) this should work.

Follow this guide to install the extension: https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/getting-started/extension-sideloading

### Opera
You need to use the **Chrome extension**. According to [Opera](https://blogs.opera.com/tips-and-tricks/2021/10/using-addons-from-chrome-in-opera/) this should work.

Follow this guide to install the extension: https://dev.opera.com/extensions/testing/

### Firefox
1. Follow this guide to install the extension: https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Your_first_WebExtension#installing
2. Firefox disables required permissions by default. After installing the extension you need to follow these steps:
   1. Go to `about:addons` (copy and paste this address in the address bar).
   2. Click on `PostNL oAuth rewriter`.
   3. Go to the `Permissions` tab.
   4. Toggle `Access your data for sites in the *://postnl.nl domain`.


## Auth0 login compatibility

Version 1.1.0 supports both the original `postnl://login` callback and the new
`nl.tpp.mobile.android://login.postnl.nl/android/nl.tpp.mobile.android/callback`.
Reload or reinstall the extension after updating its files.

The extension is still required for setup and reauthentication when using the
PostNL mobile public client: its registered redirect points to the Android app,
so the extension forwards the response to Home Assistant. The OAuth `code`,
`state`, and error parameters are preserved. Normal polling and token refresh
happen directly in Home Assistant and do not require the extension.

Changing the authorization redirect to a Home Assistant URL would require a
client registration that permits that URL. Keep the mobile redirect URI in both
the authorization request and the token exchange.

Run the callback tests with Node.js:

```sh
node --test tests/callback.test.cjs
```
