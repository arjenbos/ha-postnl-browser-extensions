// Only forward registered PostNL callbacks; preserve OAuth code, state and errors.
function homeAssistantCallback(redirectUrl) {
    let callback;
    try {
        callback = new URL(redirectUrl);
    } catch {
        return;
    }
    if (callback.username || callback.password || callback.port) {
        return;
    }
    const legacy = callback.protocol === "postnl:" &&
        callback.hostname === "login" && callback.pathname === "";
    const auth0 = callback.protocol === "nl.tpp.mobile.android:" &&
        callback.hostname === "login.postnl.nl" &&
        callback.pathname === "/android/nl.tpp.mobile.android/callback";
    if (!legacy && !auth0) {
        return;
    }
    const destination = new URL("https://my.home-assistant.io/redirect/oauth");
    destination.search = callback.search;
    destination.hash = callback.hash;
    return destination.href;
}

chrome.webRequest.onBeforeRedirect.addListener(
    function(details) {
        const url = homeAssistantCallback(details.redirectUrl);
        if (url && details.tabId >= 0) {
            chrome.tabs.update(details.tabId, {url});
        }
    },
    {urls: ["*://*.postnl.nl/*"], types: ["main_frame"]}
);
