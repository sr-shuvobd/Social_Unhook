document.addEventListener('DOMContentLoaded', function () {

    const keys = [
        'yt_shorts', 'yt_long', 'yt_suggested',
        'fb_reels', 'fb_videos', 'fb_suggested',
        'ig_reels', 'ig_videos', 'ig_suggested'
    ];

    // Default settings (all enabled by default)
    const defaults = { isEnabled: true };
    keys.forEach(k => defaults[k] = true);

    // Mock chrome storage for local preview
    if (typeof chrome === 'undefined' || !chrome.storage) {
        console.log("Running in preview mode");
        return;
    }

    try {
        // Load saved state
        chrome.storage.local.get([...keys, 'isEnabled', 'pauseUntil', 'blockPolitics', 'customKeywords'], function (result) {
            if (chrome.runtime.lastError) {
                console.error("Storage Error:", chrome.runtime.lastError);
                return;
            }

            // Merge defaults with result
            const settings = { ...defaults, ...result };

            // Stats Display
            if (result.stats_blocked) {
                const statsEl = document.getElementById('stats-blocked');
                if (statsEl) statsEl.textContent = result.stats_blocked.toLocaleString();
            }

            // Strict Mode Toggle
            const strictSwitch = document.getElementById('strictMode');
            if (strictSwitch) {
                strictSwitch.checked = settings.strictMode || false;
                strictSwitch.addEventListener('change', function () {
                    saveSetting('strictMode', strictSwitch.checked);
                });
            }

            // Master Switch Logic with Strict Mode
            const masterSwitch = document.getElementById('isEnabled');
            if (masterSwitch) {
                masterSwitch.checked = settings.isEnabled;

                // Remove old listener to prevent duplicates if any (though this runs once on load)
                // We'll just define the handler logic here.
                masterSwitch.onclick = function (e) {
                    const isTurningOff = !masterSwitch.checked;

                    if (isTurningOff && settings.strictMode) {
                        e.preventDefault(); // Stop the switch from changing immediately
                        showStrictChallenge(() => {
                            masterSwitch.checked = false;
                            handleMasterSwitchChange(false);
                            saveSetting('isEnabled', false);
                        });
                        return;
                    }

                    handleMasterSwitchChange(masterSwitch.checked);
                    saveSetting('isEnabled', masterSwitch.checked);
                };
            }

            function handleMasterSwitchChange(isEnabled) {
                if (isEnabled) {
                    chrome.alarms.clear("enableExtension");
                    chrome.storage.local.remove("pauseUntil");
                    updateTimerUI(null);
                }
            }

            // Challenge Modal Logic
            const modal = document.getElementById('strict-modal');
            const codeDisplay = document.getElementById('challenge-code');
            const input = document.getElementById('challenge-input');
            const confirmBtn = document.getElementById('challenge-confirm');
            const strictCancelBtn = document.getElementById('challenge-cancel');
            let onChallengeSuccess = null;

            function showStrictChallenge(callback) {
                modal.style.display = 'flex';
                const code = Math.random().toString(36).substring(2, 7).toUpperCase();
                codeDisplay.textContent = code;
                input.value = '';
                input.focus();
                onChallengeSuccess = callback;

                // One-time listeners for this instance (simplified)
                confirmBtn.onclick = () => {
                    if (input.value.toUpperCase() === code) {
                        modal.style.display = 'none';
                        if (onChallengeSuccess) onChallengeSuccess();
                    } else {
                        input.style.border = '2px solid red';
                        setTimeout(() => input.style.border = '', 500);
                    }
                };

                strictCancelBtn.onclick = () => {
                    modal.style.display = 'none';
                };
            }


            // Timer Buttons
            document.querySelectorAll('.timer-btn').forEach(btn => {
                btn.addEventListener('click', function () {
                    const minutes = parseInt(this.getAttribute('data-time'));
                    setTimer(minutes);
                });
            });

            // Cancel Timer Button
            const cancelBtn = document.getElementById('cancel-timer');
            if (cancelBtn) {
                cancelBtn.addEventListener('click', function () {
                    // Re-enable
                    const masterSwitch = document.getElementById('isEnabled');
                    masterSwitch.checked = true;
                    masterSwitch.dispatchEvent(new Event('change'));
                });
            }

            // Check Timer Status
            if (settings.pauseUntil && settings.pauseUntil > Date.now()) {
                updateTimerUI(settings.pauseUntil);
                startCountdown(settings.pauseUntil);
            } else if (settings.pauseUntil) {
                chrome.storage.local.remove("pauseUntil");
                updateTimerUI(null);
            }

            // Platform Toggles
            keys.forEach(k => {
                const el = document.getElementById(k);
                if (el) {
                    el.checked = settings[k];

                    // Add listener
                    el.addEventListener('change', function () {
                        saveSetting(k, el.checked);
                    });
                }
            });

            // Political Toggle
            const politicsSwitch = document.getElementById('blockPolitics');
            if (politicsSwitch) {
                politicsSwitch.checked = settings.blockPolitics || false;
                politicsSwitch.addEventListener('change', function () {
                    saveSetting('blockPolitics', politicsSwitch.checked);
                });
            }

            // Custom Keywords
            const keywordsInput = document.getElementById('customKeywords');
            const saveKeywordsBtn = document.getElementById('saveKeywords');
            if (keywordsInput && saveKeywordsBtn) {
                keywordsInput.value = settings.customKeywords || '';
                saveKeywordsBtn.addEventListener('click', function () {
                    const val = keywordsInput.value;
                    saveSetting('customKeywords', val);
                    // Visual feedback
                    saveKeywordsBtn.textContent = "Saved!";
                    setTimeout(() => { saveKeywordsBtn.textContent = "Save Keywords"; }, 1500);
                });
            }
        });
    } catch (e) {
        console.error("Popup Initialization Error:", e);
    }

    let countdownInterval;

    function setTimer(minutes) {
        // 1. Disable Extension
        const masterSwitch = document.getElementById('isEnabled');
        masterSwitch.checked = false;
        saveSetting('isEnabled', false);

        // 2. Set Alarm
        chrome.alarms.create("enableExtension", { delayInMinutes: minutes });

        // 3. Save Timestamp
        const resumeTime = Date.now() + (minutes * 60 * 1000);
        chrome.storage.local.set({ pauseUntil: resumeTime });

        // 4. Update UI
        updateTimerUI(resumeTime);
        startCountdown(resumeTime);
    }

    function updateTimerUI(timestamp) {
        const controls = document.getElementById('timer-controls');
        const activeView = document.getElementById('timer-active');
        const timeSpan = document.getElementById('resume-time');

        if (timestamp && timestamp > Date.now()) {
            const date = new Date(timestamp);
            if (timeSpan) timeSpan.textContent = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            if (controls) controls.style.display = 'none';
            if (activeView) activeView.style.display = 'block';
        } else {
            if (controls) controls.style.display = 'block';
            if (activeView) activeView.style.display = 'none';
            if (countdownInterval) clearInterval(countdownInterval);
        }
    }

    function startCountdown(endTime) {
        if (countdownInterval) clearInterval(countdownInterval);

        const display = document.getElementById('countdown-display');

        const update = () => {
            const now = Date.now();
            const diff = endTime - now;

            if (diff <= 0) {
                clearInterval(countdownInterval);
                updateTimerUI(null);
                // Ensure switch is back on visually if it happened while popup was open
                const masterSwitch = document.getElementById('isEnabled');
                if (masterSwitch && !masterSwitch.checked) {
                    masterSwitch.checked = true;
                    // We don't saveSetting here because background script handles the actual re-enabling logic
                }
                return;
            }

            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);

            if (display) display.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        };

        update();
        countdownInterval = setInterval(update, 1000);
    }

    function saveSetting(key, value) {
        const setting = {};
        setting[key] = value;

        chrome.storage.local.set(setting, function () {
            if (chrome.runtime.lastError) {
                console.error("Save Error:", chrome.runtime.lastError);
                return;
            }
            // Storage listener in content script handles the update
        });
    }
});
