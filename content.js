// Should Unhook - Hardened Content Script

let settings = {
    isEnabled: true, // Master Switch
    blockPolitics: false,
    customKeywords: '',
    yt_shorts: true, yt_long: true, yt_suggested: true,
    fb_reels: true, fb_videos: true, fb_suggested: true,
    ig_reels: true, ig_videos: true, ig_suggested: true
};

// Political Keywords List (Bengali & English)
const POLITICAL_KEYWORDS = [
    // --- English Keywords ---
    // General
    'election', 'vote', 'politics', 'political', 'government', 'opposition', 'party', 'democracy', 'autocracy', 'dictatorship',
    'protest', 'rally', 'strike', 'hartal', 'blockade', 'demonstration', 'procession', 'human chain',
    'cabinet', 'parliament', 'minister', 'mp', 'prime minister', 'president', 'chief advisor',
    'corruption', 'scandal', 'bribe', 'laundering', 'reserve', 'inflation', 'syndicate',
    'national election', 'interim government', 'caretaker government', 'constitution', 'oath taking', 'clash', 'mass uprising',
    'road blockade', 'vandalism', 'political party', 'opposition party', 'ruling party', 'alliance', 'resignation',
    'press conference', 'speech', 'reform', 'money laundering', 'arrest', 'remand', 'case', 'human rights', 'bail',
    'verdict', 'justice', 'diplomacy', 'foreign policy', 'un', 'sanction',

    // Parties & Organizations
    'bnp', 'awami league', 'bal', 'al', 'jamat', 'jamaat', 'shibir', 'chhatra league', 'bcl', 'jubo league', 'jubo dal', 'chhatra dal',
    'jatya party', 'hefazat', 'gonoforum', 'bsf', 'rab', 'police', 'army', 'military', 'bangladesh awami',

    // Figures (Contextual)
    'hasina', 'sheikh hasina', 'khaleda', 'khaleda zia', 'tareq', 'tarique rahman', 'yunus', 'dr yunus',
    'quader', 'fakhrul', 'rizvi', 'joy', 'putul',

    // --- Bengali Keywords ---
    // General
    'নির্বাচন', 'ভোট', 'রাজনীতি', 'রাজনৈতিক', 'সরকার', 'বিরোধী দল', 'গণতন্ত্র', 'স্বৈরাচার', 'একনায়কতন্ত্র', 'ফ্যাসিস্ট',
    'আন্দোলন', 'মিছিল', 'হরতাল', 'অবরোধ', 'বিক্ষোভ', 'সমাবেশ', 'মানববন্ধন', 'ঘেরাও', 'লগি বৈঠা', 'জ্বালাও পোড়াও', 'অগ্নিসন্ত্রাস',
    'সংসদ', 'মন্ত্রী', 'এমপি', 'প্রধানমন্ত্রী', 'রাষ্ট্রপতি', 'উপদেষ্টা', 'প্রধান উপদেষ্টা',
    'দুর্নীতি', 'কেলেন্তারি', 'ঘুষ', 'পাচার', 'রিজার্ভ', 'সিন্ডিকেট', 'দ্রব্যমূল্য', 'গুজব',
    'গুম', 'খুন', 'মামলা', 'হামলা', 'সংঘর্ষ', 'গুলি', 'টিয়ারশেল', 'রাবার বুলেট', 'রাজাকার', 'মুক্তিযুদ্ধ', 'চেতনা', 'জঙ্গিবাদ',
    'জাতীয় নির্বাচন', 'জাতীয় সংসদ', 'অন্তর্বর্তীকালীন সরকার', 'তত্ত্বাবধায়ক সরকার', 'সংবিধান', 'মন্ত্রিপরিষদ', 'শপথ গ্রহণ',
    'গণঅভ্যুত্থান', 'সড়ক অবরোধ', 'ভাঙচুর', 'রাজনৈতিক দল', 'ক্ষমতাসীন দল', 'জোট', 'পদত্যাগ', 'সংবাদ সম্মেলন', 'ভাষণ',
    'সংস্কার', 'অর্থ পাচার', 'গ্রেপ্তার', 'রিমান্ড', 'মানবাধিকার', 'জামিন', 'রায়', 'বিচার', 'কূটনীতি', 'পররাষ্ট্রনীতি', 'জাতিসংঘ', 'নিষেধাজ্ঞা',

    // Parties & Organizations
    'বিএনপি', 'আওয়ামী লীগ', 'আওয়ামী লীগ', 'জামায়াত', 'জামায়াত', 'শিবির', 'ছাত্রলীগ', 'যুবলীগ', 'ছাত্রদল', 'যুবদল',
    'জাতীয় পার্টি', 'হেফাজত', 'গণফোরাম', 'র‍্যাব', 'পুলিশ', 'সেনাবাহিনী', 'বিজিবি', 'আওয়ামী লীগের', 'বাংলাদেশ আওয়ামী যুবলীগ',

    // Figures
    'হাসিনা', 'শেখ হাসিনা', 'খালেদা', 'খালেদা জিয়া', 'তারেক', 'তারেক রহমান', 'ইউনূস', 'ডঃ ইউনূস',
    'কাদের', 'ফখরুল', 'রিজভী', 'জয়', 'পুতুল', 'শেখ হাসিনার',

    // Stylized / Special
    'ʙᴀɴɢʟᴀᴅᴇsʜ ᴀᴡᴀᴍɪ ᴢᴜʙᴏ ʟᴇᴀɢᴜᴇ', 'bangladesh awami league'
];

// Initialize
chrome.storage.local.get(Object.keys(settings), function (result) {
    settings = { ...settings, ...result };
    init();
});

init();

// Analytics
let blockedCount = 0;
let lastSyncTime = 0;

// Use storage listener instead of message passing for robust sync
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local') {
        for (let [key, { newValue }] of Object.entries(changes)) {
            settings[key] = newValue;
        }

        if (changes.isEnabled) {
            if (changes.isEnabled.newValue === false) {
                unhideAll();
            } else {
                runScanner();
                updateStyles();
            }
        } else {
            // If any other setting changed and we are enabled, re-scan
            if (settings.isEnabled) {
                runScanner();
                updateStyles();
            }
        }
    }
});

function init() {
    console.log("Social Unhook: Hardened Mode Active with Analytics & Optimization");

    // Initialize blocked count from storage to keep it cumulative across reloads if desired
    // For now we just track session/accumulation.
    chrome.storage.local.get(['stats_blocked'], (res) => {
        if (res.stats_blocked) blockedCount = res.stats_blocked;
    });

    // 1. CSS Injection (Safe)
    if (document.head) {
        injectDynamicStyles();
    } else {
        // Retry when head is ready
        const headObserver = new MutationObserver(() => {
            if (document.head) {
                injectDynamicStyles();
                headObserver.disconnect();
            }
        });
        headObserver.observe(document.documentElement, { childList: true });
    }

    // 2. Performance: MutationObserver (Smart Scanning)
    // We observe the body for changes and run the scanner.
    // We debounce it to avoid performance hits on rapid updates.
    let debounceTimer;
    const observer = new MutationObserver((mutations) => {
        if (!settings.isEnabled) return;

        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            runScanner();
        }, 100); // 100ms debounce
    });

    if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
    } else {
        window.addEventListener('DOMContentLoaded', () => {
            observer.observe(document.body, { childList: true, subtree: true });
        });
    }

    // 3. Scroll Listener (Still useful for lazy loading events that MO might miss or for redundancy)
    let scrollTimer;
    window.addEventListener('scroll', () => {
        if (!settings.isEnabled) return;
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(runScanner, 150);
    }, { passive: true });

    // Initial run
    runScanner();
}

function unhideAll() {
    console.log("Social Unhook: Disabled. Unhiding all content.");
    document.querySelectorAll('.should-unhook-hide').forEach(el => {
        el.classList.remove('should-unhook-hide');
        el.style.display = '';
        el.style.removeProperty('display');
    });

    // Remove dynamic styles
    const style = document.getElementById('should-unhook-dynamic');
    if (style) style.textContent = '';

    // Remove global class
    if (document.body) {
        document.body.classList.remove('fb-hide-videos');
    }
}

function injectDynamicStyles() {
    if (!document.head) return; // Safety check
    let style = document.getElementById('should-unhook-dynamic');
    if (!style) {
        style = document.createElement('style');
        style.id = 'should-unhook-dynamic';
        document.head.appendChild(style);
    }
    updateStyles();
}

function updateStyles() {
    if (!settings.isEnabled) return; // Don't apply styles if disabled

    const style = document.getElementById('should-unhook-dynamic');
    if (!style) return;

    let css = '';

    // YouTube
    if (settings.yt_shorts) {
        css += `
            ytd-rich-shelf-renderer[is-shorts], 
            ytd-reel-shelf-renderer, 
            a[title="Shorts"],
            ytd-mini-guide-entry-renderer[aria-label="Shorts"],
            ytd-grid-video-renderer:has(span[overlay-style="SHORTS"]) 
            { display: none !important; }
        `;
    }
    if (settings.yt_long && (window.location.pathname === '/' || window.location.pathname === '/index')) {
        css += `ytd-rich-item-renderer { display: none !important; }`;
    }
    if (settings.yt_suggested) {
        css += `#related, #secondary, .ytp-ce-element { display: none !important; }`;
    }

    // Facebook
    if (settings.fb_reels) {
        css += `[aria-label="Reels"], [aria-label="Reels and short videos"] { display: none !important; }`;
    }

    style.textContent = css;
}

function runScanner() {
    if (!settings.isEnabled) {
        // If disabled, ensure we unhide everything once
        // We can check a flag or just call unhideAll() safely (it's idempotent-ish)
        // But better to rely on the message listener for the toggle event.
        // However, if we are here via setInterval/MutationObserver and it's disabled, we just return.
        return;
    }

    const hostname = window.location.hostname;

    // Safety Check: Ensure we are on a supported domain
    // This prevents the scanner from running if the manifest pattern is too broad or if injected manually
    const supportedDomains = ['facebook.com', 'youtube.com', 'instagram.com', 'tiktok.com', 'twitter.com', 'x.com', 'linkedin.com'];
    if (!supportedDomains.some(d => hostname.includes(d))) {
        return;
    }

    if (hostname.includes('youtube.com')) scanYouTube();
    else if (hostname.includes('facebook.com')) scanFacebook();
    else if (hostname.includes('instagram.com')) scanInstagram();

    // Run Keyword Scanner if enabled
    if (settings.blockPolitics || settings.customKeywords) {
        scanForKeywords();
    }
}

function hide(element) {
    if (!element || !settings.isEnabled) return; // Double check

    // SAFETY CHECK: Never hide the main video player on YouTube Watch page
    if (window.location.hostname.includes('youtube.com') && window.location.pathname === '/watch') {
        // Check if this element IS the main video or CONTAINS it
        if (element.id === 'movie_player' ||
            element.classList.contains('html5-video-player') ||
            element.classList.contains('html5-main-video') ||
            element.querySelector('#movie_player') ||
            element.querySelector('.html5-video-player') ||
            element.querySelector('.html5-main-video')) {
            console.log("Social Unhook: Prevented hiding main YouTube player");
            return;
        }
    }

    element.style.display = 'none';
    element.style.setProperty('display', 'none', 'important');
    element.classList.add('should-unhook-hide');

    // Stop videos safely
    const videos = element.querySelectorAll('video');
    videos.forEach(v => { v.pause(); });

    // Analytics: Increment and Sync
    blockedCount++;
    const now = Date.now();
    // Sync every 5 seconds max to avoid write limits
    if (now - lastSyncTime > 5000) {
        lastSyncTime = now;
        chrome.storage.local.set({ stats_blocked: blockedCount });
    }
}

// --- Keyword Scanner (Hybrid Approach: Container + TreeWalker) ---
function scanForKeywords() {
    let keywords = [];
    if (settings.blockPolitics) {
        keywords = [...POLITICAL_KEYWORDS];
    }
    if (settings.customKeywords) {
        const custom = settings.customKeywords.split(',').map(k => k.trim().toLowerCase()).filter(k => k);
        keywords = [...keywords, ...custom];
    }

    if (keywords.length === 0) return;

    // 1. Container-First Scan (Efficient & Accurate for known structures)
    const selectors = [
        '[data-pagelet^="FeedUnit"]',
        '[role="article"]',
        '[aria-posinset]', // Generic Feed Item
        'div[role="feed"] > div', // Direct child of a feed (very broad but effective)
        'ytd-rich-item-renderer',
        'ytd-video-renderer',
        'ytd-grid-video-renderer',
        'article',
        'div[id^="job-invitation-card"]', // LinkedIn/Others
        'div[data-testid="tweet"]' // Twitter/X
    ];

    const containers = document.querySelectorAll(selectors.join(','));

    // Create a single Regex for all keywords for performance and accuracy (Whole Word Match)
    // We escape special chars and join with |
    // We use word boundaries \b for English, but for Bengali/Unicode we need to be careful.
    // A robust pattern is: (^|[\s\p{P}\p{S}])(keyword)($|[\s\p{P}\p{S}]) with 'u' flag.
    // But 'u' flag support in content scripts? Yes, modern Chrome supports it.

    const escapedKeywords = keywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    // Sort by length (descending) to match longer phrases first
    escapedKeywords.sort((a, b) => b.length - a.length);

    // Construct Regex: Look for keyword surrounded by non-word chars or start/end of string
    // Using a simplified boundary check that works well for mixed languages
    const pattern = `(?:^|\\s|[.,!?;:"'()[\\]{}|\\/<>@#$%^&*_+=~-])(${escapedKeywords.join('|')})(?=$|\\s|[.,!?;:"'()[\\]{}|\\/<>@#$%^&*_+=~-])`;
    const regex = new RegExp(pattern, 'i');

    containers.forEach(container => {
        if (isHidden(container)) return;

        // Use textContent instead of innerText to catch text hidden behind "See more"
        const text = normalizeText(container.textContent);

        if (regex.test(text)) {
            // Log which keyword matched for debugging (optional, can be removed for prod)
            // const match = text.match(regex);
            // console.log(`Social Unhook: Blocking container due to keyword: "${match[1]}"`);
            hide(container);
        }
    });

    // 2. TreeWalker Fallback (Deep Scan for missed content)
    if (!document.body) return; // Wait for body
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while (node = walker.nextNode()) {
        if (node.parentElement && isHidden(node.parentElement)) continue;

        const text = normalizeText(node.nodeValue);
        if (regex.test(text)) {
            const container = findBestContainer(node);
            if (container) {
                hide(container);
            }
        }
    }
}

function normalizeText(text) {
    if (!text) return "";
    return text.toLowerCase()
        .replace(/[\u200B-\u200D\uFEFF]/g, ' ') // Replace zero-width with space to prevent concatenation
        .replace(/\s+/g, ' ') // Collapse whitespace
        .trim();
}

// Removed containsKeyword as we use Regex now

function isHidden(element) {
    if (!element) return false;
    return element.classList.contains('should-unhook-hide') || element.style.display === 'none';
}

function findBestContainer(node) {
    let current = node.parentElement;

    // Traverse up to find a significant container
    // Increased depth to 25 to catch high-level wrappers in complex DOMs like FB
    for (let i = 0; i < 25; i++) {
        if (!current || current === document.body) break;

        // Facebook: The "FeedUnit" is the gold standard. 
        if (current.getAttribute('data-pagelet') && current.getAttribute('data-pagelet').startsWith('FeedUnit')) return current;
        if (current.getAttribute('role') === 'article') return current;
        if (current.hasAttribute('aria-posinset')) return current; // Strong signal for feed item

        // YouTube
        if (current.tagName === 'YTD-RICH-ITEM-RENDERER') return current;
        if (current.tagName === 'YTD-VIDEO-RENDERER') return current;
        if (current.tagName === 'YTD-GRID-VIDEO-RENDERER') return current;

        // Instagram
        if (current.tagName === 'ARTICLE') return current;

        // LinkedIn / Generic
        if (current.classList.contains('feed-shared-update-v2')) return current;

        current = current.parentElement;
    }

    // Fallback: If we didn't find a "Named" container, we use Visual Card Detection.
    // We look for the largest "Card-like" ancestor.
    let bestCandidate = null;
    current = node.parentElement;

    for (let i = 0; i < 15; i++) {
        if (!current || current === document.body) break;

        const style = window.getComputedStyle(current);

        // Check for "Card" visual traits:
        // 1. Has a background color (usually white or dark grey) different from body? (Hard to check diff, but existence is good)
        // 2. Has a box-shadow (very common for cards)
        // 3. Has a border
        // 4. Is block display

        if (style.display !== 'inline' && style.display !== 'inline-block') {
            if (style.boxShadow !== 'none' && style.boxShadow !== '') {
                bestCandidate = current; // Found a shadow, strong candidate
            }
            if (style.borderRadius !== '0px' && style.borderRadius !== '') {
                bestCandidate = current; // Rounded corners often mean card
            }
            if (current.getAttribute('role') === 'article') {
                return current; // Definitive
            }
            // New: Check for specific FB class patterns if possible, or just size?
            // If it has a white background in light mode or specific dark mode bg?
            // Too specific. Stick to shadow/border/radius.
        }
        current = current.parentElement;
    }

    if (bestCandidate) return bestCandidate;

    // Ultimate Fallback: Hide the block parent of the text
    current = node.parentElement;
    while (current && window.getComputedStyle(current).display === 'inline') {
        current = current.parentElement;
    }
    return current;
}

// --- Deep Scanning Logic ---

function scanYouTube() {
    // Shadow DOM Piercing not strictly needed for main layout, but good for inner elements

    if (settings.yt_shorts) {
        // Shorts Shelf
        document.querySelectorAll('ytd-rich-shelf-renderer[is-shorts], ytd-reel-shelf-renderer').forEach(hide);

        // Shorts in Grid (Harder via CSS)
        document.querySelectorAll('ytd-thumbnail-overlay-time-status-renderer[overlay-style="SHORTS"]').forEach(overlay => {
            const container = overlay.closest('ytd-rich-item-renderer');
            if (container) hide(container);
        });
    }
}

function scanFacebook() {
    // Facebook is extremely obfuscated. We use a multi-pronged approach.

    // 1. Hide "Reels" and "Short videos" sections by text
    // We scan ALL text nodes in the feed for keywords.
    const keywords = [];
    if (settings.fb_reels) keywords.push('Reels', 'Short videos', 'Reels and short videos');
    if (settings.fb_suggested) keywords.push('Suggested for you', 'Follow', 'Suggested');

    if (keywords.length > 0) {
        // TreeWalker is efficient for text nodes
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        while (node = walker.nextNode()) {
            const text = node.nodeValue;
            // Check if text matches any keyword
            if (keywords.some(k => text.includes(k))) {
                // Found a keyword. Now find the container to hide.
                // We traverse up until we find a likely "Feed Unit" or "Card".
                let current = node.parentElement;
                let found = false;
                for (let i = 0; i < 15; i++) { // Go up 15 levels max
                    if (!current) break;
                    // Check for common Facebook container markers
                    if (current.getAttribute('data-pagelet') && current.getAttribute('data-pagelet').startsWith('FeedUnit')) {
                        hide(current);
                        found = true;
                        break;
                    }
                    if (current.getAttribute('role') === 'article') {
                        hide(current);
                        found = true;
                        break;
                    }
                    if (current.getAttribute('aria-label') && (current.getAttribute('aria-label').includes('Reels') || current.getAttribute('aria-label').includes('Suggested'))) {
                        hide(current);
                        found = true;
                        break;
                    }
                    current = current.parentElement;
                }
                // If no specific container found, hide the direct parent of the text if it looks like a header
                if (!found && node.parentElement.tagName.match(/H[1-6]|SPAN|DIV/)) {
                    // Be careful not to hide too much, but for "Reels", the header is usually inside the container we want to hide.
                    // Let's try to hide the 4th parent, which is often the card wrapper.
                    if (node.parentElement.parentElement && node.parentElement.parentElement.parentElement && node.parentElement.parentElement.parentElement.parentElement) {
                        // This is a guess, but better than nothing for stubborn elements.
                        // Better: look for the nearest div with a border or shadow? Hard to detect via JS efficiently.
                    }
                }
            }
        }
    }

    // 2. Hide Videos (Feed Videos)
    if (settings.fb_videos) {
        // Method A: Aggressive CSS Injection for this specific page load
        // We add a specific class to the body to trigger global video hiding if not already there
        if (!document.body.classList.contains('fb-hide-videos')) {
            document.body.classList.add('fb-hide-videos');
            const style = document.createElement('style');
            style.textContent = `
                .fb-hide-videos [role="feed"] video, 
                .fb-hide-videos [role="main"] video,
                .fb-hide-videos [data-pagelet*="Feed"] video { 
                    display: none !important; 
                }
            `;
            document.head.appendChild(style);
        }

        // Hide Navigation Icons (Watch, Gaming, etc.)
        const navStyle = document.createElement('style');
        navStyle.textContent = `
            a[href*="/watch"],
            a[aria-label="Watch"],
            a[aria-label="Video"],
            a[href*="/gaming"],
            a[aria-label="Gaming"] {
                display: none !important;
            }
        `;
        document.head.appendChild(navStyle);

        // Method B: JavaScript Removal of Post Containers
        const videos = document.querySelectorAll('video');
        videos.forEach(video => {
            // Check if it's in a feed-like container
            if (video.closest('[role="feed"]') || video.closest('[data-pagelet*="Feed"]') || video.closest('[role="main"]')) {
                // Try to find the post container to hide the whole post
                // We look for the "FeedUnit" or "article"
                let post = video.closest('[data-pagelet^="FeedUnit"]');
                if (!post) post = video.closest('[role="article"]');
                if (!post) post = video.closest('[aria-posinset]'); // Feeds often have position indices

                if (post) {
                    hide(post);
                } else {
                    // Fallback: Hide the video wrapper (and maybe the media container)
                    // Go up 3-4 levels to hit the media wrapper usually
                    let wrapper = video.parentElement;
                    for (let i = 0; i < 4; i++) {
                        if (wrapper) wrapper = wrapper.parentElement;
                    }
                    if (wrapper) hide(wrapper);
                    hide(video); // Ensure video itself is gone
                }
            }
        });
    }

    // 3. Hide "Watch" tab or specific video views if user wants to be strict
}

function scanInstagram() {
    // Instagram uses <article> for posts
    const articles = document.querySelectorAll('article');

    articles.forEach(article => {
        // Check for "Suggested for you"
        if (settings.ig_suggested && article.innerText.includes('Suggested for you')) {
            hide(article);
        }

        // Check for Video
        if (settings.ig_videos && article.querySelector('video')) {
            hide(article);
        }
    });

    if (settings.ig_reels) {
        document.querySelectorAll('a[href*="/reels/"]').forEach(link => {
            // Hide the container of the link (usually a nav item or a feed item)
            const container = link.closest('div._aabd') || link.closest('li');
            if (container) hide(container);
        });
    }
}
