/**
 * Social Unhook - Popup Controller
 * Version: 2.0 (Refactored)
 */

class PopupController {
    constructor() {
        this.keys = [
            'adBlock',
            'yt_shorts', 'yt_long', 'yt_suggested',
            'fb_reels', 'fb_videos', 'fb_suggested', 'fb_stories', 'fb_marketplace',
            'ig_reels', 'ig_videos', 'ig_suggested'
        ];

        this.defaults = { isEnabled: true };
        this.keys.forEach(k => this.defaults[k] = true);

        this.settings = { ...this.defaults };
        this.countdownInterval = null;

        this.init();
    }

    init() {
        document.addEventListener('DOMContentLoaded', async () => {
            // Mock storage for local dev
            if (typeof chrome === 'undefined' || !chrome.storage) {
                console.warn("Running in preview mode (No Chrome Storage)");
                return;
            }

            // Load Settings
            const stored = await chrome.storage.local.get([...this.keys, 'isEnabled', 'pauseUntil', 'blockPolitics', 'customKeywords', 'stats_blocked', 'strictMode']);
            this.settings = { ...this.defaults, ...stored };

            this.render();
            this.bindEvents();
            this.checkTimer();
        });
    }

    render() {
        // 1. Stats
        if (this.settings.stats_blocked) {
            const el = document.getElementById('stats-blocked');
            if (el) el.textContent = this.settings.stats_blocked.toLocaleString();
        }

        // 2. Platform Toggles (Generic Binding)
        this.keys.forEach(key => {
            const el = document.getElementById(key);
            if (el) el.checked = !!this.settings[key];
        });

        // 3. Special Toggles
        const politicsParam = document.getElementById('blockPolitics');
        if (politicsParam) politicsParam.checked = !!this.settings.blockPolitics;

        const strictParam = document.getElementById('strictMode');
        if (strictParam) strictParam.checked = !!this.settings.strictMode;

        const adParam = document.getElementById('adBlock');
        if (adParam) adParam.checked = !!this.settings.adBlock;

        const masterParam = document.getElementById('isEnabled');
        if (masterParam) masterParam.checked = !!this.settings.isEnabled;

        // 4. Keywords
        const kwInput = document.getElementById('customKeywords');
        if (kwInput) kwInput.value = this.settings.customKeywords || '';
    }

    bindEvents() {
        // Generic Platform Toggles
        this.keys.forEach(key => {
            const el = document.getElementById(key);
            if (el) el.addEventListener('change', () => this.save(key, el.checked));
        });

        // Special Toggles
        document.getElementById('blockPolitics').addEventListener('change', (e) => this.save('blockPolitics', e.target.checked));
        document.getElementById('adBlock').addEventListener('change', (e) => this.save('adBlock', e.target.checked));
        document.getElementById('strictMode').addEventListener('change', (e) => this.save('strictMode', e.target.checked));

        // Master Switch (with Strict Mode check)
        const masterSwitch = document.getElementById('isEnabled');
        masterSwitch.onclick = (e) => {
            const isTurningOff = !masterSwitch.checked;

            if (isTurningOff && this.settings.strictMode) {
                e.preventDefault();
                this.showStrictChallenge(() => {
                    masterSwitch.checked = false;
                    this.handleMasterSwitchChange(false);
                });
                return;
            }
            this.handleMasterSwitchChange(masterSwitch.checked);
        };

        // Keywords Save
        document.getElementById('saveKeywords').addEventListener('click', () => {
            const val = document.getElementById('customKeywords').value;
            this.save('customKeywords', val);
            const btn = document.getElementById('saveKeywords');
            btn.textContent = "Saved!";
            setTimeout(() => btn.textContent = "Save Keywords", 1500);
        });

        // Timer Buttons
        document.querySelectorAll('.timer-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const minutes = parseInt(btn.getAttribute('data-time'));
                this.startTimer(minutes);
            });
        });

        // Cancel Timer
        const cancelBtn = document.getElementById('cancel-timer');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                this.handleMasterSwitchChange(true);
                document.getElementById('isEnabled').checked = true;
            });
        }
    }

    handleMasterSwitchChange(isEnabled) {
        this.save('isEnabled', isEnabled);
        if (isEnabled) {
            chrome.alarms.clear("enableExtension");
            chrome.storage.local.remove("pauseUntil");
            this.updateTimerUI(null);
        }
    }

    save(key, value) {
        this.settings[key] = value;
        chrome.storage.local.set({ [key]: value });
    }

    // --- Strict Mode Logic ---

    showStrictChallenge(callback) {
        const modal = document.getElementById('strict-modal');
        const codeDisplay = document.getElementById('challenge-code');
        const input = document.getElementById('challenge-input');
        const confirmBtn = document.getElementById('challenge-confirm');

        modal.style.display = 'flex';
        const code = Math.random().toString(36).substring(2, 7).toUpperCase();
        codeDisplay.textContent = code;
        input.value = '';
        input.focus();

        // Simple one-off handler assignment (could be improved to addEventListener)
        confirmBtn.onclick = () => {
            if (input.value.toUpperCase() === code) {
                modal.style.display = 'none';
                callback();
            } else {
                input.style.border = '2px solid red';
                setTimeout(() => input.style.border = '', 500);
            }
        };

        document.getElementById('challenge-cancel').onclick = () => {
            modal.style.display = 'none';
        };
    }

    // --- Timer Logic ---

    startTimer(minutes) {
        // Disable Extension
        this.handleMasterSwitchChange(false);
        document.getElementById('isEnabled').checked = false;

        // Set Alarm
        chrome.alarms.create("enableExtension", { delayInMinutes: minutes });

        // Save State
        const resumeTime = Date.now() + (minutes * 60 * 1000);
        chrome.storage.local.set({ pauseUntil: resumeTime });

        this.updateTimerUI(resumeTime);
        this.runCountdown(resumeTime);
    }

    checkTimer() {
        if (this.settings.pauseUntil && this.settings.pauseUntil > Date.now()) {
            this.updateTimerUI(this.settings.pauseUntil);
            this.runCountdown(this.settings.pauseUntil);
        } else if (this.settings.pauseUntil) {
            chrome.storage.local.remove("pauseUntil");
            this.updateTimerUI(null);
        }
    }

    updateTimerUI(timestamp) {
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
            if (this.countdownInterval) clearInterval(this.countdownInterval);
        }
    }

    runCountdown(endTime) {
        if (this.countdownInterval) clearInterval(this.countdownInterval);

        const display = document.getElementById('countdown-display');

        const update = () => {
            const start = Date.now();
            const diff = endTime - start;

            if (diff <= 0) {
                clearInterval(this.countdownInterval);
                this.updateTimerUI(null);
                // Re-enable visually/logically handled by background alarm mainly, 
                // but if popup is open we refresh switch
                document.getElementById('isEnabled').checked = true;
                return;
            }

            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);
            if (display) display.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        };

        update();
        this.countdownInterval = setInterval(update, 1000);
    }
}

new PopupController();
