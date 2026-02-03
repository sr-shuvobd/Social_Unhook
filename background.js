// Background Script for Should Unhook

chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === "enableExtension") {
        // Time is up! Re-enable the extension.
        chrome.storage.local.set({ isEnabled: true }, () => {
            console.log("Social Unhook: Timer finished. Extension re-enabled.");
            // Storage change will automatically trigger content scripts via onChanged listener
        });
    }
});
