const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {runInNewContext} = require("node:vm");

const auth0 = "nl.tpp.mobile.android://login.postnl.nl/android/nl.tpp.mobile.android/callback";
const destination = "https://my.home-assistant.io/redirect/oauth";

function load(browser) {
    let listener, filter, options;
    const updates = [];
    const api = {
        webRequest: {
            [browser === "chrome" ? "onBeforeRedirect" : "onHeadersReceived"]: {
                addListener(fn, urls, extra) {
                    listener = fn;
                    filter = urls;
                    options = extra;
                }
            }
        },
        tabs: {update(...args) { updates.push(args); }}
    };
    const file = browser === "chrome" ? "service_worker.js" : "background.js";
    runInNewContext(readFileSync(join(__dirname, "..", browser, file), "utf8"), {
        URL, [browser === "chrome" ? "chrome" : "browser"]: api
    });
    return {listener, updates, filter, options};
}

for (const browser of ["chrome", "firefox"]) {
    for (const callback of ["postnl://login", auth0]) {
        test(`${browser}: forwards ${callback} with unchanged OAuth parameters`, () => {
            const {listener, updates} = load(browser);
            const query = "?code=a%2Bb%2Fc&state=state%3Dvalue&extra=1#fragment";
            if (browser === "chrome") {
                listener({redirectUrl: callback + query, tabId: 42});
                assert.equal(updates.length, 1);
                assert.equal(updates[0][0], 42);
                assert.equal(updates[0][1].url, destination + query);
            } else {
                const headers = [{name: "Content-Type", value: "text/html"},
                    {name: "Location", value: callback + query}];
                assert.equal(listener({responseHeaders: headers}).responseHeaders, headers);
                assert.equal(headers[1].value, destination + query);
                assert.equal(headers[0].value, "text/html");
            }
        });
    }

    test(`${browser}: forwards authorization errors`, () => {
        const {listener, updates} = load(browser);
        const query = "?error=access_denied&state=original";
        if (browser === "chrome") {
            listener({redirectUrl: auth0 + query, tabId: 9});
            assert.equal(updates[0][1].url, destination + query);
        } else {
            const headers = [{name: "LOCATION", value: auth0 + query}];
            listener({responseHeaders: headers});
            assert.equal(headers[0].value, destination + query);
        }
    });

    for (const url of [
        "invalid", "https://example.com/?next=" + auth0,
        auth0 + "/extra?code=x", auth0.replace("login.postnl.nl", "login.postnl.nl.evil.example"),
        auth0.replace("login.postnl.nl", "user@login.postnl.nl"),
        auth0.replace("login.postnl.nl", "login.postnl.nl:123"),
        "postnl://login/extra", "https://postnl.nl/"
    ]) {
        test(`${browser}: ignores unrelated or malformed redirect ${url}`, () => {
            const {listener, updates} = load(browser);
            if (browser === "chrome") {
                listener({redirectUrl: url, tabId: 42});
                assert.equal(updates.length, 0);
            } else {
                const headers = [{name: "location", value: url}];
                assert.equal(listener({responseHeaders: headers}), undefined);
                assert.equal(headers[0].value, url);
            }
        });
    }

    test(`${browser}: limits interception to PostNL main-frame requests`, () => {
        const {filter} = load(browser);
        assert.deepEqual(Array.from(filter.urls), ["*://*.postnl.nl/*"]);
        assert.deepEqual(Array.from(filter.types), ["main_frame"]);
    });
}

test("Chrome ignores requests without a browser tab", () => {
    const {listener, updates} = load("chrome");
    listener({redirectUrl: auth0 + "?code=x", tabId: -1});
    assert.equal(updates.length, 0);
});

test("Firefox tolerates responses without headers", () => {
    const {listener} = load("firefox");
    assert.equal(listener({}), undefined);
});
