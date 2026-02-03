/**
 * Social Unhook - Advanced Content Blocker
 * Version: 2.0 (Refactored)
 * 
 * Architecture: Class-based "SocialUnhookEngine"
 * Features:
 * - Centralized Selectors (Easy to update)
 * - Intelligent DOM Observing (Performance optimized)
 * - Hardened CSS Injection
 * - Privacy-focused Analytics (Local only)
 */

const CONSTANTS = {
    // --- Configuration ---
    SUPPORTED_DOMAINS: ['facebook.com', 'youtube.com', 'instagram.com', 'tiktok.com', 'twitter.com', 'x.com', 'linkedin.com'],
    SYNC_INTERVAL_MS: 5000,
    DEBOUNCE_MS: 150,

    // --- Selectors ---
    YOUTUBE: {
        SHORTS: [
            'ytd-rich-shelf-renderer[is-shorts]',
            'ytd-reel-shelf-renderer',
            'a[title="Shorts"]',
            'ytd-mini-guide-entry-renderer[aria-label="Shorts"]',
            'ytd-grid-video-renderer:has(span[overlay-style="SHORTS"])',
            'ytd-thumbnail-overlay-time-status-renderer[overlay-style="SHORTS"]'
        ],
        LONG_VIDEO_FEED: 'ytd-rich-item-renderer', // On Home page only
        SUGGESTED: [
            '#related',
            '#secondary',
            '.ytp-ce-element'
        ],
        ADS: [
            '.video-ads',
            '.ytp-ad-overlay-container',
            'ytd-promoted-sparkles-web-renderer',
            'ytd-display-ad-renderer',
            'ytd-statement-banner-renderer',
            'ytd-in-feed-ad-layout-renderer',
            'ytd-banner-promo-renderer-background',
            '#masthead-ad'
        ],
        AD_SKIP_BTN: '.ytp-ad-skip-button, .ytp-ad-skip-button-modern'
    },

    FACEBOOK: {
        // Broad containers often used for Feed Units.
        // We target these when we find a keyword match inside them.
        FEED_UNIT_SELECTORS: [
            '[data-pagelet^="FeedUnit"]',
            '[role="article"]',
            '[aria-posinset]',
            'div[id*="feed"] > div'
        ],
        // Specific sections to hide by Attribute/Selector
        REELS: [
            '[aria-label="Reels"]',
            '[aria-label="Reels and short videos"]',
            'div[data-pagelet*="Reels"]'
        ],
        STORIES: [
            '[aria-label="Stories"]',
            '[data-pagelet="Stories"]',
            'div[aria-label*="Story"]'
        ],
        MARKETPLACE: [
            '[aria-label="Marketplace"]',
            'a[href*="/marketplace"]',
            'div[data-pagelet="Marketplace"]'
        ],
        VIDEO_CSS: `
            .fb-hide-videos [role="feed"] video, 
            .fb-hide-videos [role="main"] video,
            .fb-hide-videos [data-pagelet*="Feed"] video,
            .fb-hide-videos [role="article"] video,
            .fb-hide-videos div[id*="feed"] video,
            .fb-hide-videos div:has(> video),
            .fb-hide-videos .x1yztbdb video,
            .fb-hide-videos video { 
                display: none !important; 
                opacity: 0 !important;
                visibility: hidden !important;
                pointer-events: none !important;
            }
        `
    },

    INSTAGRAM: {
        SUGGESTED_TEXT: 'Suggested for you',
        REELS_LINK: 'a[href*="/reels/"]',
        POST_CONTAINER: 'article'
    },

    POLITICAL_KEYWORDS: [
        // English
        'election', 'vote', 'politics', 'political', 'government', 'opposition', 'party', 'democracy', 'autocracy', 'dictatorship',
        'protest', 'rally', 'strike', 'hartal', 'blockade', 'demonstration', 'procession', 'human chain',
        'cabinet', 'parliament', 'minister', 'mp', 'prime minister', 'president', 'chief advisor',
        'corruption', 'scandal', 'bribe', 'laundering', 'reserve', 'inflation', 'syndicate',
        'national election', 'interim government', 'caretaker government', 'constitution', 'oath taking', 'clash', 'mass uprising',
        'road blockade', 'vandalism', 'political party', 'opposition party', 'ruling party', 'alliance', 'resignation',
        'press conference', 'speech', 'reform', 'money laundering', 'arrest', 'remand', 'case', 'human rights', 'bail',
        'verdict', 'justice', 'diplomacy', 'foreign policy', 'un', 'sanction',
        'bnp', 'awami league', 'bal', 'al', 'jamat', 'jamaat', 'shibir', 'chhatra league', 'bcl', 'jubo league', 'jubo dal', 'chhatra dal',
        'jatya party', 'hefazat', 'gonoforum', 'bsf', 'rab', 'police', 'army', 'military',
        'hasina', 'sheikh hasina', 'khaleda', 'khaleda zia', 'tareq', 'tarique rahman', 'yunus', 'dr yunus',
        'quader', 'fakhrul', 'rizvi', 'joy', 'putul',

        // Bengali
        'নির্বাচন', 'ভোট', 'রাজনীতি', 'রাজনৈতিক', 'সরকার', 'বিরোধী দল', 'গণতন্ত্র', 'স্বৈরাচার', 'একনায়কতন্ত্র', 'ফ্যাসিস্ট',
        'আন্দোলন', 'মিছিল', 'হরতাল', 'অবরোধ', 'বিক্ষোভ', 'সমাবেশ', 'মানববন্ধন', 'ঘেরাও', 'লগি বৈঠা', 'জ্বালাও পোড়াও', 'অগ্নিসন্ত্রাস',
        'সংসদ', 'মন্ত্রী', 'এমপি', 'প্রধানমন্ত্রী', 'রাষ্ট্রপতি', 'উপদেষ্টা', 'প্রধান উপদেষ্টা',
        'দুর্নীতি', 'কেলেন্তারি', 'ঘুষ', 'পাচার', 'রিজার্ভ', 'সিন্ডিকেট', 'দ্রব্যমূল্য', 'গুজব',
        'গুম', 'খুন', 'মামলা', 'হামলা', 'সংঘর্ষ', 'গুলি', 'টিয়ারশেল', 'রাবার বুলেট', 'রাজাকার', 'মুক্তিযুদ্ধ', 'চেতনা', 'জঙ্গিবাদ',
        'জাতীয় নির্বাচন', 'জাতীয় সংসদ', 'অন্তর্বর্তীকালীন সরকার', 'তত্ত্বাবধায়ক সরকার', 'সংবিধান', 'মন্ত্রিপরিষদ', 'শপথ গ্রহণ',
        'গণঅভ্যুত্থান', 'সড়ক অবরোধ', 'ভাঙচুর', 'রাজনৈতিক দল', 'ক্ষমতাসীন দল', 'জোট', 'পদত্যাগ', 'সংবাদ সম্মেলন', 'ভাষণ',
        'সংস্কার', 'অর্থ পাচার', 'গ্রেপ্তার', 'রিমান্ড', 'মানবাধিকার', 'জামিন', 'রায়', 'বিচার', 'কূটনীতি', 'পররাষ্ট্রনীতি', 'জাতিসংঘ', 'নিষেধাজ্ঞা',
        'বিএনপি', 'আওয়ামী লীগ', 'আওয়ামী লীগ', 'জামায়াত', 'জামায়াত', 'শিবির', 'ছাত্রলীগ', 'যুবলীগ', 'ছাত্রদল', 'যুবদল',
        'জাতীয় পার্টি', 'হেফাজত', 'গণফোরাম', 'র‍্যাব', 'পুলিশ', 'সেনাবাহিনী', 'বিজিবি',
        'হাসিনা', 'শেখ হাসিনা', 'খালেদা', 'খালেদা জিয়া', 'তারেক', 'তারেক রহমান', 'ইউনূস', 'ডঃ ইউনূস',
        'কাদের', 'ফখরুল', 'রিজভী', 'জয়', 'পুতুল'
    ]
};

class SocialUnhookEngine {
    constructor() {
        this.settings = {
            isEnabled: true,
            adBlock: false,
            blockPolitics: false,
            customKeywords: '',
            yt_shorts: true, yt_long: true, yt_suggested: true,
            fb_reels: true, fb_videos: true, fb_suggested: true, fb_stories: true, fb_marketplace: true,
            ig_reels: true, ig_videos: true, ig_suggested: true
        };

        this.blockedCount = 0;
        this.lastSyncTime = 0;
        this.debounceTimer = null;
        this.debounceTimer = null;
        this.regex = null; // Compiled regex for keywords
        this.lastPath = window.location.pathname; // Track path for SPA

        // Bind methods
        this.init = this.init.bind(this);
        this.run = this.run.bind(this);
        this.handleStorageChange = this.handleStorageChange.bind(this);
    }

    async init() {
        // Check if domain is supported
        const hostname = window.location.hostname;
        if (!CONSTANTS.SUPPORTED_DOMAINS.some(d => hostname.includes(d))) return;

        console.log("Social Unhook: Engine Initializing...");

        // Load Settings
        const stored = await chrome.storage.local.get(null); // Get all
        this.settings = { ...this.settings, ...stored };
        if (stored.stats_blocked) this.blockedCount = stored.stats_blocked;

        this.buildRegex();

        // Listeners
        chrome.storage.onChanged.addListener(this.handleStorageChange);

        // Initial Run
        if (this.settings.isEnabled) {
            this.injectGlobalStyles();
            this.run();
            this.setupObservers();
        }
    }

    handleStorageChange(changes, namespace) {
        if (namespace !== 'local') return;

        let needsRebuild = false;
        let featuresChanged = false;

        for (let [key, { newValue }] of Object.entries(changes)) {
            this.settings[key] = newValue;
            if (key === 'blockPolitics' || key === 'customKeywords') needsRebuild = true;
            if (key !== 'stats_blocked') featuresChanged = true;
        }

        if (needsRebuild) this.buildRegex();

        if (this.settings.isEnabled) {
            this.unhideAll(); // Reset state first
            this.injectGlobalStyles();
            // run will be triggered by observer or we can force it, 
            // but unhideAll clears the "should-unhook-hide" class so run() will re-process valid targets.
            this.run();
        } else {
            this.unhideAll();
        }
    }

    setupObservers() {
        // Mutation Observer
        const observer = new MutationObserver((mutations) => {
            if (!this.settings.isEnabled) return;

            // Immediate URL Check for SPA Navigation
            const currentPath = window.location.pathname;
            if (this.lastPath !== currentPath) {
                console.log("Social Unhook: Navigation detected", this.lastPath, "->", currentPath);
                this.lastPath = currentPath;
                this.unhideAll(); // Force clean slate
                this.injectGlobalStyles(); // Update CSS rules
                this.run(); // Immediate scan
                return; // processing done for this tick
            }

            // Debounce the scan for regular mutations
            clearTimeout(this.debounceTimer);
            this.debounceTimer = setTimeout(this.run, CONSTANTS.DEBOUNCE_MS);
        });

        if (document.body) {
            observer.observe(document.body, { childList: true, subtree: true });
        } else {
            document.addEventListener('DOMContentLoaded', () => {
                observer.observe(document.body, { childList: true, subtree: true });
            });
        }

        // Scroll listener (backup)
        let scrollTimer;
        window.addEventListener('scroll', () => {
            if (!this.settings.isEnabled) return;
            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(this.run, CONSTANTS.DEBOUNCE_MS + 50);
        }, { passive: true });
    }

    buildRegex() {
        let keywords = [];
        if (this.settings.blockPolitics) keywords.push(...CONSTANTS.POLITICAL_KEYWORDS);
        if (this.settings.customKeywords) {
            keywords.push(...this.settings.customKeywords.split(',').map(k => k.trim().toLowerCase()).filter(k => k));
        }

        if (keywords.length === 0) {
            this.regex = null;
            return;
        }

        // Escape regex characters
        const escaped = keywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        // Sort by length desc
        escaped.sort((a, b) => b.length - a.length);

        // Word boundary simulation for mixed scripts
        const pattern = `(?:^|\\s|[.,!?;:"'()[\\]{}|\\/<>@#$%^&*_+=~-])(${escaped.join('|')})(?=$|\\s|[.,!?;:"'()[\\]{}|\\/<>@#$%^&*_+=~-])`;
        this.regex = new RegExp(pattern, 'i');
    }

    injectGlobalStyles() {
        if (!document.head) return;

        let style = document.getElementById('su-dynamic-styles');
        if (!style) {
            style = document.createElement('style');
            style.id = 'su-dynamic-styles';
            document.head.appendChild(style);
        }

        let css = '';

        // YouTube Styles
        if (this.settings.yt_shorts) {
            css += CONSTANTS.YOUTUBE.SHORTS.join(', ') + ' { display: none !important; } ';
        }
        if (this.settings.yt_long && (location.pathname === '/' || location.pathname === '/index')) {
            css += `${CONSTANTS.YOUTUBE.LONG_VIDEO_FEED} { display: none !important; } `;
        }
        if (this.settings.yt_suggested) {
            css += CONSTANTS.YOUTUBE.SUGGESTED.join(', ') + ' { display: none !important; } ';
        }

        // Facebook Styles
        if (this.settings.fb_reels) css += CONSTANTS.FACEBOOK.REELS.join(', ') + ' { display: none !important; } ';
        if (this.settings.fb_stories) css += CONSTANTS.FACEBOOK.STORIES.join(', ') + ' { display: none !important; } ';
        if (this.settings.fb_marketplace) css += CONSTANTS.FACEBOOK.MARKETPLACE.join(', ') + ' { display: none !important; } ';

        // Facebook Video Hardening
        if (this.settings.fb_videos && window.location.hostname.includes('facebook.com')) {
            // Add class to body to trigger complex CSS ONLY on Facebook
            if (document.body && !document.body.classList.contains('fb-hide-videos')) {
                document.body.classList.add('fb-hide-videos');
            }
            css += CONSTANTS.FACEBOOK.VIDEO_CSS;
        } else {
            if (document.body) document.body.classList.remove('fb-hide-videos');
        }

        style.textContent = css;
    }

    unhideAll() {
        console.log("Social Unhook: Disabling...");
        document.querySelectorAll('.should-unhook-hide').forEach(el => {
            el.classList.remove('should-unhook-hide');
            el.style.display = '';
            el.style.removeProperty('display');
        });
        const style = document.getElementById('su-dynamic-styles');
        if (style) style.textContent = '';
        if (document.body) document.body.classList.remove('fb-hide-videos');
    }

    // --- Main Logic ---

    run() {
        if (!this.settings.isEnabled) return;

        const hostname = window.location.hostname;

        if (hostname.includes('youtube.com')) this.scanYouTube();
        else if (hostname.includes('facebook.com')) this.scanFacebook();
        else if (hostname.includes('instagram.com')) this.scanInstagram();

        if (this.settings.adBlock) this.scanAds();
        if (this.regex) this.scanKeywords();
    }

    hide(element) {
        if (!element || !this.settings.isEnabled) return;
        if (this.isHidden(element)) return;

        // Safety: Don't hide main YT player
        if (location.hostname.includes('youtube.com') && location.pathname === '/watch') {
            if (element.id === 'movie_player' || element.querySelector('#movie_player')) return;
            if (element.classList.contains('html5-main-video') || element.tagName === 'VIDEO') return;
        }

        element.style.setProperty('display', 'none', 'important');
        element.classList.add('should-unhook-hide');

        // Stop videos
        const videos = element.querySelectorAll('video');
        videos.forEach(v => v.pause());

        // Stats
        this.blockedCount++;
        const now = Date.now();
        if (now - this.lastSyncTime > CONSTANTS.SYNC_INTERVAL_MS) {
            this.lastSyncTime = now;
            chrome.storage.local.set({ stats_blocked: this.blockedCount });
        }
    }

    isHidden(element) {
        return element.classList.contains('should-unhook-hide') || element.style.display === 'none';
    }

    // --- Platform Specific Scanners ---

    scanYouTube() {
        if (this.settings.yt_shorts) {
            // Grid overlays that CSS can't catch easily based on inner content
            document.querySelectorAll('ytd-thumbnail-overlay-time-status-renderer[overlay-style="SHORTS"]').forEach(overlay => {
                this.hide(overlay.closest('ytd-rich-item-renderer'));
            });
        }
    }

    scanFacebook() {
        // 1. Text-based scanning for Sections (Reels, Suggested, Stories, Marketplace)
        // We use keywords to find these headers or containers if CSS failed.
        const targetKeywords = [];
        if (this.settings.fb_reels) targetKeywords.push('Reels', 'Short videos');
        if (this.settings.fb_suggested) targetKeywords.push('Suggested for you', 'Follow', 'Suggested');
        if (this.settings.fb_stories) targetKeywords.push('Stories', 'Create Story');
        if (this.settings.fb_marketplace) targetKeywords.push('Marketplace', 'Buy and Sell');

        if (targetKeywords.length > 0 && document.body) {
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            let node;
            while (node = walker.nextNode()) {
                // Optimization: Ignore hidden subtrees
                if (node.parentElement && this.isHidden(node.parentElement)) continue;

                const text = node.nodeValue;
                if (targetKeywords.some(k => text.includes(k))) {
                    const container = this.findContainer(node, 'FACEBOOK');
                    if (container) this.hide(container);
                }
            }
        }

        // 2. JS Video Removal (Backup for CSS)
        if (this.settings.fb_videos) {
            document.querySelectorAll('video').forEach(video => {
                if (this.isHidden(video)) return;

                // Try to find the feed unit
                let container = video.closest('[data-pagelet^="FeedUnit"]');
                if (!container) container = video.closest('[role="article"]');
                if (!container) container = video.closest('.x1yztbdb'); // Common FB class
                if (!container) container = video.closest('[aria-posinset]');

                if (container) {
                    this.hide(container);
                } else {
                    // Fallback: Aggressively hide the media container
                    // Traversing up to find the "Media" box which usually has a specific structure
                    let wrapper = video.closest('div.x1ey2m1c'); // Often the media container
                    if (!wrapper) wrapper = video.parentElement.parentElement; // Blind guess 2 levels up

                    if (wrapper) this.hide(wrapper);
                    this.hide(video);
                }
            });
        }
    }

    scanInstagram() {
        document.querySelectorAll(CONSTANTS.INSTAGRAM.POST_CONTAINER).forEach(article => {
            if (this.isHidden(article)) return;

            if (this.settings.ig_suggested && article.innerText.includes(CONSTANTS.INSTAGRAM.SUGGESTED_TEXT)) {
                this.hide(article);
            }
            if (this.settings.ig_videos && article.querySelector('video')) {
                this.hide(article);
            }
        });
    }

    scanAds() {
        const hostname = window.location.hostname;

        if (hostname.includes('youtube.com')) {
            // Skip Button
            const skipBtn = document.querySelector(CONSTANTS.YOUTUBE.AD_SKIP_BTN);
            if (skipBtn) {
                skipBtn.click();
                console.log("Social Unhook: Auto-skipped ad");
            }
            // Hide Ad Containers
            CONSTANTS.YOUTUBE.ADS.forEach(sel => {
                document.querySelectorAll(sel).forEach(el => this.hide(el));
            });
        }
        else if (hostname.includes('facebook.com')) {
            // Sponsored Posts
            document.querySelectorAll('[role="article"], [data-pagelet^="FeedUnit"]').forEach(article => {
                if (this.isHidden(article)) return;

                // 1. Aria Label Check (Most reliable)
                if (article.querySelector('a[aria-label="Sponsored"], span[aria-label="Sponsored"]')) {
                    this.hide(article);
                    return;
                }

                // 2. SVG/Text Check
                const svgs = article.querySelectorAll('svg title, svg desc');
                for (let svg of svgs) {
                    if (svg.textContent === 'Sponsored') {
                        this.hide(article);
                        return;
                    }
                }

                // 3. Link Text Check
                const links = article.querySelectorAll('a');
                for (let link of links) {
                    if (link.innerText === 'Sponsored' || link.innerText === 'Bersponsor') {
                        this.hide(article);
                        return;
                    }
                }
            });
        }
    }

    scanKeywords() {
        if (!this.regex || !document.body) return;

        // Container-first approach for performance
        const containers = document.querySelectorAll(CONSTANTS.FACEBOOK.FEED_UNIT_SELECTORS.join(', ') + ', ytd-rich-item-renderer, article');

        containers.forEach(container => {
            if (this.isHidden(container)) return;

            // Normalize text to avoid "See more" issues or whitespace hacks
            const text = container.textContent.toLowerCase().replace(/\s+/g, ' ');
            if (this.regex.test(text)) {
                this.hide(container);
            }
        });
    }

    findContainer(node, platform) {
        let current = node.parentElement;
        for (let i = 0; i < 20; i++) {
            if (!current || current === document.body) return null;

            if (platform === 'FACEBOOK') {
                if (current.getAttribute('data-pagelet') && current.getAttribute('data-pagelet').startsWith('FeedUnit')) return current;
                if (current.getAttribute('role') === 'article') return current;
                if (current.hasAttribute('aria-posinset')) return current;
                // Stories Tray specific
                if (current.getAttribute('data-pagelet') === 'Stories') return current;
            }

            current = current.parentElement;
        }
        return null; // Fallback
    }
}

// Instantiate and Run
const engine = new SocialUnhookEngine();
engine.init();
