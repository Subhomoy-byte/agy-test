// State management
let releaseData = [];
let activeFilter = 'all';
let searchQuery = '';
let selectedUpdateId = null;

// DOM Elements
const notesFeed = document.getElementById('notesFeed');
const loader = document.getElementById('loader');
const errorContainer = document.getElementById('errorContainer');
const errorMessage = document.getElementById('errorMessage');
const refreshBtn = document.getElementById('refreshBtn');
const refreshIcon = document.getElementById('refreshIcon');
const searchInput = document.getElementById('searchInput');
const typeFilters = document.getElementById('typeFilters');
const retryBtn = document.getElementById('retryBtn');

// Sidebar stats
const countAll = document.getElementById('count-all');
const countFeature = document.getElementById('count-feature');
const countAnnouncement = document.getElementById('count-announcement');
const countIssue = document.getElementById('count-issue');
const countDeprecation = document.getElementById('count-deprecation');
const statTotalDays = document.getElementById('stat-total-days');
const statTotalItems = document.getElementById('stat-total-items');

// Tweet Composer DOM Elements
const tweetComposer = document.getElementById('tweetComposer');
const composerOverlay = document.getElementById('composerOverlay');
const closeComposer = document.getElementById('closeComposer');
const previewDate = document.getElementById('previewDate');
const previewBadge = document.getElementById('previewBadge');
const previewText = document.getElementById('previewText');
const tweetTextarea = document.getElementById('tweetText');
const charCount = document.getElementById('charCount');
const copyTweetBtn = document.getElementById('copyTweetBtn');
const tweetSubmitBtn = document.getElementById('tweetSubmitBtn');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    fetchReleases(false);
    
    // Event Listeners
    refreshBtn.addEventListener('click', () => fetchReleases(true));
    retryBtn.addEventListener('click', () => fetchReleases(true));
    
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        renderFeed();
    });
    
    // Filters Event Delegation
    typeFilters.addEventListener('click', (e) => {
        const btn = e.target.closest('.filter-btn');
        if (!btn) return;
        
        // Update active class
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        activeFilter = btn.dataset.type;
        renderFeed();
    });
    
    // Composer Close Elements
    closeComposer.addEventListener('click', closeTweetComposer);
    composerOverlay.addEventListener('click', closeTweetComposer);
    
    // Live Character Counter
    tweetTextarea.addEventListener('input', updateCharCount);
    
    // Action Buttons
    copyTweetBtn.addEventListener('click', copyTweetContent);
    tweetSubmitBtn.addEventListener('click', submitTweet);
});

// Fetch release notes from API
async function fetchReleases(forceRefresh = false) {
    showLoader();
    hideError();
    
    // Spin the refresh icon
    refreshIcon.classList.add('spinning');
    refreshBtn.disabled = true;
    
    try {
        const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`Server returned status ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error);
        }
        
        releaseData = data;
        updateCountsAndStats();
        renderFeed();
        
    } catch (err) {
        console.error('Error fetching release notes:', err);
        showError(err.message || 'Failed to fetch release notes from BigQuery Feed.');
    } finally {
        hideLoader();
        refreshIcon.classList.remove('spinning');
        refreshBtn.disabled = false;
    }
}

// Loader Controls
function showLoader() {
    loader.classList.remove('hidden');
    notesFeed.classList.add('hidden');
}

function hideLoader() {
    loader.classList.add('hidden');
    notesFeed.classList.remove('hidden');
}

// Error UI Controls
function showError(msg) {
    errorMessage.textContent = msg;
    errorContainer.classList.remove('hidden');
    loader.classList.add('hidden');
    notesFeed.classList.add('hidden');
}

function hideError() {
    errorContainer.classList.add('hidden');
}

// Parse counts and statistical data
function updateCountsAndStats() {
    let counts = {
        all: 0,
        feature: 0,
        announcement: 0,
        issue: 0,
        deprecation: 0
    };
    
    releaseData.forEach(entry => {
        entry.updates.forEach(update => {
            counts.all++;
            const typeKey = update.type.toLowerCase();
            if (counts.hasOwnProperty(typeKey)) {
                counts[typeKey]++;
            }
        });
    });
    
    // Update Badge UI Counts
    countAll.textContent = counts.all;
    countFeature.textContent = counts.feature;
    countAnnouncement.textContent = counts.announcement;
    countIssue.textContent = counts.issue;
    countDeprecation.textContent = counts.deprecation;
    
    // Update Feed Insight Cards
    statTotalDays.textContent = releaseData.length;
    statTotalItems.textContent = counts.all;
}

// Renders the feed based on active filters and search queries
function renderFeed() {
    notesFeed.innerHTML = '';
    
    // Filter and Search the data
    const filteredData = releaseData.map(entry => {
        const matchingUpdates = entry.updates.filter(update => {
            const matchesType = (activeFilter === 'all') || (update.type.toLowerCase() === activeFilter);
            const matchesSearch = (searchQuery === '') || 
                                  update.type.toLowerCase().includes(searchQuery) ||
                                  update.text.toLowerCase().includes(searchQuery) ||
                                  entry.title.toLowerCase().includes(searchQuery);
            return matchesType && matchesSearch;
        });
        
        return {
            ...entry,
            updates: matchingUpdates
        };
    }).filter(entry => entry.updates.length > 0); // Keep only days that have matching updates
    
    if (filteredData.length === 0) {
        notesFeed.innerHTML = `
            <div class="error-container">
                <i class="fa-solid fa-folder-open error-icon" style="color: var(--text-muted)"></i>
                <h3>No release notes match your query</h3>
                <p>Try clearing your search query or selecting a different filter.</p>
            </div>
        `;
        return;
    }
    
    // Build the feed markup
    filteredData.forEach(entry => {
        const dayBlock = document.createElement('div');
        dayBlock.className = 'day-block';
        
        // Day Header
        const dayHeader = document.createElement('div');
        dayHeader.className = 'day-header';
        
        const dayTitle = document.createElement('h2');
        dayTitle.className = 'day-title';
        dayTitle.textContent = entry.title;
        
        const line = document.createElement('div');
        line.className = 'day-line';
        
        const feedLink = document.createElement('a');
        feedLink.className = 'day-link';
        feedLink.href = entry.link;
        feedLink.target = '_blank';
        feedLink.innerHTML = '<i class="fa-solid fa-arrow-up-right-from-square"></i> Source';
        
        dayHeader.appendChild(dayTitle);
        dayHeader.appendChild(line);
        dayHeader.appendChild(feedLink);
        dayBlock.appendChild(dayHeader);
        
        // Updates for that Day
        entry.updates.forEach(update => {
            const card = document.createElement('div');
            card.className = `update-card ${selectedUpdateId === update.id ? 'selected' : ''}`;
            
            // Set CSS Variable dynamically for the border/glow accent color
            let accentColor = 'var(--primary)';
            const typeLower = update.type.toLowerCase();
            if (typeLower === 'feature') accentColor = 'var(--color-feature)';
            else if (typeLower === 'announcement') accentColor = 'var(--color-announcement)';
            else if (typeLower === 'issue') accentColor = 'var(--color-issue)';
            else if (typeLower === 'deprecation') accentColor = 'var(--color-deprecation)';
            card.style.setProperty('--accent-color', accentColor);
            
            // Card Header
            const cardHeader = document.createElement('div');
            cardHeader.className = 'card-header';
            
            const badge = document.createElement('span');
            badge.className = `card-badge badge-${typeLower === 'feature' || typeLower === 'announcement' || typeLower === 'issue' || typeLower === 'deprecation' ? typeLower : 'update'}`;
            
            // Add icon to badge
            let iconMarkup = '<i class="fa-solid fa-pen-fancy"></i>';
            if (typeLower === 'feature') iconMarkup = '<i class="fa-solid fa-wand-magic-sparkles"></i>';
            else if (typeLower === 'announcement') iconMarkup = '<i class="fa-solid fa-bullhorn"></i>';
            else if (typeLower === 'issue') iconMarkup = '<i class="fa-solid fa-circle-exclamation"></i>';
            else if (typeLower === 'deprecation') iconMarkup = '<i class="fa-solid fa-trash-can"></i>';
            badge.innerHTML = `${iconMarkup} ${update.type}`;
            
            const tweetShortcut = document.createElement('span');
            tweetShortcut.className = 'tweet-shortcut';
            tweetShortcut.innerHTML = '<i class="fa-brands fa-x-twitter"></i> Tweet';
            
            cardHeader.appendChild(badge);
            cardHeader.appendChild(tweetShortcut);
            card.appendChild(cardHeader);
            
            // Card Body
            const cardBody = document.createElement('div');
            cardBody.className = 'card-body';
            cardBody.innerHTML = update.html;
            card.appendChild(cardBody);
            
            // Card Click Event (Opens Tweet Drawer)
            card.addEventListener('click', (e) => {
                // Prevent trigger if they click an anchor tag inside card
                if (e.target.tagName === 'A') return;
                
                selectUpdateForTweet(entry, update);
            });
            
            dayBlock.appendChild(card);
        });
        
        notesFeed.appendChild(dayBlock);
    });
}

// Selects a release note card and populates the tweet composer
function selectUpdateForTweet(entry, update) {
    selectedUpdateId = update.id;
    
    // Highlight active card
    document.querySelectorAll('.update-card').forEach(c => c.classList.remove('selected'));
    
    // Re-render feed to preserve styling or let querySelector find it
    const activeCards = document.querySelectorAll('.update-card');
    renderFeed(); // Re-renders the list and tags active card as selected
    
    // Populate Composer Details
    previewDate.textContent = entry.title;
    previewBadge.textContent = update.type;
    previewBadge.className = `badge badge-${update.type.toLowerCase() === 'feature' || update.type.toLowerCase() === 'announcement' || update.type.toLowerCase() === 'issue' || update.type.toLowerCase() === 'deprecation' ? update.type.toLowerCase() : 'update'}`;
    
    previewText.textContent = update.text;
    
    // Generate Pre-populated Tweet Text
    const initialTweet = buildInitialTweet(entry.title, update.type, update.text, entry.link);
    tweetTextarea.value = initialTweet;
    
    // Update Character Counter
    updateCharCount();
    
    // Open Composer Sidebar
    tweetComposer.classList.add('open');
    composerOverlay.classList.add('open');
}

// Close Tweet Composer Sidebar
function closeTweetComposer() {
    tweetComposer.classList.remove('open');
    composerOverlay.classList.remove('open');
    selectedUpdateId = null;
    
    // Remove selected state from cards
    document.querySelectorAll('.update-card').forEach(c => c.classList.remove('selected'));
}

// Build pre-populated Twitter content
function buildInitialTweet(date, type, text, link) {
    // Standard Twitter link character cost is 23 characters (auto-shortened via t.co)
    const prefix = `Google #BigQuery [${type}] (${date}): `;
    const suffix = `\n\nDetails: ${link}`;
    
    // Calculate safe bounds
    // Total space: 280
    // Less prefix length, less static parts of suffix and link cost
    const linkPlaceholderLen = 23;
    const suffixLenForTwitter = suffix.length - link.length + linkPlaceholderLen;
    const prefixLenForTwitter = prefix.length;
    
    const maxDescLen = 280 - prefixLenForTwitter - suffixLenForTwitter - 4; // -4 for "..."
    
    let trimmedDesc = text;
    if (text.length > maxDescLen) {
        trimmedDesc = text.substring(0, maxDescLen).trim() + '...';
    }
    
    return `${prefix}${trimmedDesc}${suffix}`;
}

// Dynamic Tweet character counting mimicking X/Twitter link shortening behavior
function updateCharCount() {
    const text = tweetTextarea.value;
    
    // Regex to locate URLs in tweet
    const urlPattern = /https?:\/\/[^\s]+/g;
    const urls = text.match(urlPattern) || [];
    
    let twitterLength = text.length;
    
    // In Twitter, all URLs count as exactly 23 characters regardless of actual length
    urls.forEach(url => {
        twitterLength = twitterLength - url.length + 23;
    });
    
    charCount.textContent = twitterLength;
    
    if (twitterLength > 280) {
        charCount.classList.add('warning');
        tweetSubmitBtn.disabled = true;
    } else {
        charCount.classList.remove('warning');
        tweetSubmitBtn.disabled = false;
    }
}

// Copy Tweet content to Clipboard
function copyTweetContent() {
    const text = tweetTextarea.value;
    navigator.clipboard.writeText(text).then(() => {
        const originalText = copyTweetBtn.innerHTML;
        copyTweetBtn.innerHTML = '<i class="fa-solid fa-circle-check"></i> Copied!';
        copyTweetBtn.disabled = true;
        
        setTimeout(() => {
            copyTweetBtn.innerHTML = originalText;
            copyTweetBtn.disabled = false;
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy text: ', err);
        alert('Failed to copy to clipboard.');
    });
}

// Submit tweet - open Twitter web intent in a new tab
function submitTweet() {
    const tweetText = tweetTextarea.value;
    const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    window.open(shareUrl, '_blank');
}
