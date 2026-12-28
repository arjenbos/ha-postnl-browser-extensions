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

browser.webRequest.onHeadersReceived.addListener(
    function(details) {
        for (const header of details.responseHeaders || []) {
            if (header.name.toLowerCase() !== "location") {
                continue;
            }
            const url = homeAssistantCallback(header.value);
            if (url) {
                header.value = url;
                return {responseHeaders: details.responseHeaders};
            }
        }
    },
    {urls: ["*://*.postnl.nl/*"], types: ["main_frame"]},
    ["blocking", "responseHeaders"]
);
