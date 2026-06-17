// Global state variables
let releaseNotes = [];
let activeFilter = 'all';
let searchQuery = '';
let selectedUpdateId = null;

// Element Selectors
const cardsGrid = document.getElementById('cardsGrid');
const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const emptyState = document.getElementById('emptyState');
const errorMessage = document.getElementById('errorMessage');

const refreshBtn = document.getElementById('refreshBtn');
const refreshSpinner = document.getElementById('refreshSpinner');
const lastUpdatedText = document.getElementById('lastUpdatedText');
const statusDot = document.getElementById('statusDot');

const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const filterBadges = document.querySelectorAll('.filter-badge');
const resetFiltersBtn = document.getElementById('resetFiltersBtn');

const composerDrawer = document.getElementById('composerDrawer');
const closeDrawerBtn = document.getElementById('closeDrawerBtn');
const tweetTextarea = document.getElementById('tweetTextarea');
const charCount = document.getElementById('charCount');
const charWarning = document.getElementById('charWarning');
const publishTweetBtn = document.getElementById('publishTweetBtn');

const previewBadge = document.getElementById('previewBadge');
const previewDate = document.getElementById('previewDate');
const previewSnippet = document.getElementById('previewSnippet');

const toast = document.getElementById('toast');
const toastIcon = document.getElementById('toastIcon');
const toastMessage = document.getElementById('toastMessage');

// Init application on load
document.addEventListener('DOMContentLoaded', () => {
    fetchReleaseNotes();
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    // Refresh button
    refreshBtn.addEventListener('click', () => {
        fetchReleaseNotes(true);
    });

    // Search query input (with debounce-like behavior)
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        if (searchQuery.length > 0) {
            clearSearchBtn.style.display = 'block';
        } else {
            clearSearchBtn.style.display = 'none';
        }
        filterAndRenderCards();
    });

    // Clear search button
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        filterAndRenderCards();
        searchInput.focus();
    });

    // Category filter badges
    filterBadges.forEach(badge => {
        badge.addEventListener('click', () => {
            filterBadges.forEach(b => b.classList.remove('active'));
            badge.classList.add('active');
            activeFilter = badge.getAttribute('data-type');
            filterAndRenderCards();
        });
    });

    // Reset filters button (from empty state)
    resetFiltersBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        
        filterBadges.forEach(b => b.classList.remove('active'));
        document.querySelector('.filter-badge[data-type="all"]').classList.add('active');
        activeFilter = 'all';
        
        filterAndRenderCards();
    });

    // Close Tweet Composer drawer
    closeDrawerBtn.addEventListener('click', closeComposer);

    // Textarea input character count tracking
    tweetTextarea.addEventListener('input', () => {
        updateCharacterCount();
    });

    // Publish tweet web intent
    publishTweetBtn.addEventListener('click', publishTweet);

    // Retry connection button
    document.getElementById('retryBtn').addEventListener('click', () => {
        fetchReleaseNotes(true);
    });
}

// Fetch Release Notes from API
async function fetchReleaseNotes(forceRefresh = false) {
    showLoading();
    
    // Set UI states
    refreshSpinner.classList.add('spinning');
    refreshBtn.disabled = true;
    statusDot.className = 'dot loading';
    lastUpdatedText.textContent = 'Updating...';

    const url = `/api/feed${forceRefresh ? '?refresh=true' : ''}`;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.status === 'success') {
            releaseNotes = result.data;
            lastUpdatedText.textContent = `Last updated: ${result.last_updated} ${result.cached ? '(Cached)' : ''}`;
            statusDot.className = 'dot';
            
            filterAndRenderCards();
            
            if (forceRefresh) {
                showToast('Release notes successfully refreshed!', 'success');
            }
        } else {
            throw new Error(result.message || 'Unknown server error');
        }
    } catch (error) {
        console.error('Error fetching release notes:', error);
        showError(error.message);
        showToast('Failed to retrieve release notes.', 'error');
    } finally {
        refreshSpinner.classList.remove('spinning');
        refreshBtn.disabled = false;
        if (statusDot.className === 'dot loading') {
            statusDot.className = 'dot';
            statusDot.style.backgroundColor = 'var(--color-issue)';
            statusDot.style.boxShadow = '0 0 8px var(--color-issue)';
            lastUpdatedText.textContent = 'Offline / Load error';
        }
    }
}

// Filter and Render cards
function filterAndRenderCards() {
    cardsGrid.innerHTML = '';
    
    // Apply filters
    const filteredNotes = releaseNotes.filter(item => {
        const matchesCategory = activeFilter === 'all' || item.type.toLowerCase() === activeFilter.toLowerCase();
        
        const matchesSearch = searchQuery === '' || 
            item.text.toLowerCase().includes(searchQuery) || 
            item.type.toLowerCase().includes(searchQuery) ||
            item.date.toLowerCase().includes(searchQuery);
            
        return matchesCategory && matchesSearch;
    });

    // Check empty state
    if (filteredNotes.length === 0) {
        if (releaseNotes.length === 0) {
            // Feed load was empty
            showEmpty("No release notes found in feed.");
        } else {
            // Filter search results was empty
            showEmpty("Try adjusting search keywords or changing category filters.");
        }
        return;
    }

    hideStates();

    // Render each note
    filteredNotes.forEach(item => {
        const card = document.createElement('article');
        card.className = 'update-card';
        
        // Setup theme colors dynamically based on tag
        const themeColor = getThemeColorForType(item.type);
        card.style.setProperty('--theme-color', themeColor);
        
        // Parse date for clean representation
        const displayDate = item.date;
        const typeBadgeClass = `badge-${item.type.toLowerCase().replace(/\s+/g, '-')}`;

        card.innerHTML = `
            <div>
                <div class="card-header">
                    <div class="card-meta">
                        <span class="badge ${typeBadgeClass}">${item.type}</span>
                        <span class="card-date">${displayDate}</span>
                    </div>
                    <a href="${item.link}" target="_blank" class="card-link" title="Open official release notes anchor" aria-label="Open original release notes">
                        <i class="fa-solid fa-arrow-up-right-from-square"></i>
                    </a>
                </div>
                <div class="card-content">
                    ${item.html}
                </div>
            </div>
            <div class="card-actions">
                <button class="btn btn-secondary btn-card-tweet" data-id="${item.id}">
                    <i class="fa-brands fa-x-twitter"></i> Tweet
                </button>
            </div>
        `;
        
        cardsGrid.appendChild(card);
    });

    // Re-bind click events for card-level Tweet buttons
    document.querySelectorAll('.btn-card-tweet').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const updateId = e.currentTarget.getAttribute('data-id');
            openComposer(updateId);
        });
    });
}

// Return color code matching style.css variables
function getThemeColorForType(type) {
    switch(type.toLowerCase()) {
        case 'feature': return 'var(--color-feature)';
        case 'issue': return 'var(--color-issue)';
        case 'change': return 'var(--color-change)';
        case 'deprecated': return 'var(--color-deprecated)';
        case 'announcement': return 'var(--color-announcement)';
        default: return 'var(--color-default)';
    }
}

// Open Tweet Composer
function openComposer(updateId) {
    const update = releaseNotes.find(item => item.id === updateId);
    if (!update) return;

    selectedUpdateId = updateId;
    
    // Set Preview UI details
    previewBadge.className = `badge badge-${update.type.toLowerCase().replace(/\s+/g, '-')}`;
    previewBadge.textContent = update.type;
    previewDate.textContent = update.date;
    previewSnippet.textContent = update.text;

    // Generate Draft
    const draftText = generateDraftText(update);
    tweetTextarea.value = draftText;
    
    // Show drawer
    composerDrawer.classList.add('open');
    document.body.classList.add('composer-open');
    
    // Focus and select count
    tweetTextarea.focus();
    updateCharacterCount();
}

// Close Tweet Composer
function closeComposer() {
    composerDrawer.classList.remove('open');
    document.body.classList.remove('composer-open');
    selectedUpdateId = null;
}

// Generate draft text tailored for X/Twitter character limits (280 max)
function generateDraftText(update) {
    const link = update.link || 'https://cloud.google.com/bigquery/docs/release-notes';
    let text = update.text || '';
    
    // Normalize date (strip year if we want to save space)
    const shortDate = update.date.replace(', 2026', '');
    const prefix = `BigQuery [${update.type}] (${shortDate}): `;
    const hashTags = `\n\n#BigQuery #GCP ${link}`;
    
    // Twitter handles URLs as 23 characters
    const staticUrlLength = 23;
    const spacingAndNewlines = 2; // For '\n\n'
    const staticTagsLength = 15; // '#BigQuery #GCP '
    
    const maxSnippetLength = 280 - prefix.length - staticUrlLength - spacingAndNewlines - staticTagsLength - 4; // 4 extra buffer
    
    let snippet = text;
    if (snippet.length > maxSnippetLength) {
        snippet = snippet.substring(0, maxSnippetLength) + '...';
    }
    
    return `${prefix}${snippet}${hashTags}`;
}

// Update Character counts and UI warning states
function updateCharacterCount() {
    const content = tweetTextarea.value;
    
    // Calculate length, handling Twitter URL length logic (23 chars for URLs)
    const tweetLength = calculateTweetLength(content);
    charCount.textContent = tweetLength;

    if (tweetLength > 280) {
        charCount.style.color = 'var(--color-issue)';
        charWarning.classList.add('visible');
        publishTweetBtn.disabled = true;
        publishTweetBtn.style.opacity = '0.5';
    } else {
        charCount.style.color = tweetLength > 250 ? 'var(--color-deprecated)' : 'var(--text-secondary)';
        charWarning.classList.remove('visible');
        publishTweetBtn.disabled = false;
        publishTweetBtn.style.opacity = '1';
    }
}

// Accurate Twitter/X length calculator
// X/Twitter counts any URL (starting with http:// or https://) as 23 characters
function calculateTweetLength(text) {
    const urlRegex = /https?:\/\/[^\s]+/g;
    let length = text.length;
    let match;
    
    // Find all links and adjust count
    while ((match = urlRegex.exec(text)) !== null) {
        length = length - match[0].length + 23;
    }
    return length;
}

// Publish tweet using Web Intent
function publishTweet() {
    const text = tweetTextarea.value;
    const tweetLength = calculateTweetLength(text);
    
    if (tweetLength > 280) {
        showToast('Draft exceeds character limit of 280!', 'error');
        return;
    }
    
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(intentUrl, '_blank');
    
    showToast('Sent to Twitter/X!', 'success');
    closeComposer();
}

// Show/Hide page loading, errors, empty states
function showLoading() {
    loadingState.classList.remove('hidden');
    cardsGrid.classList.add('hidden');
    errorState.classList.add('hidden');
    emptyState.classList.add('hidden');
}

function showError(msg) {
    loadingState.classList.add('hidden');
    cardsGrid.classList.add('hidden');
    errorState.classList.remove('hidden');
    emptyState.classList.add('hidden');
    errorMessage.textContent = msg;
}

function showEmpty(msg) {
    loadingState.classList.add('hidden');
    cardsGrid.classList.add('hidden');
    errorState.classList.add('hidden');
    emptyState.classList.remove('hidden');
}

function hideStates() {
    loadingState.classList.add('hidden');
    cardsGrid.classList.remove('hidden');
    errorState.classList.add('hidden');
    emptyState.classList.add('hidden');
}

// Toast alerts helper
function showToast(message, type = 'success') {
    toastMessage.textContent = message;
    
    if (type === 'error') {
        toast.classList.add('error');
        toastIcon.className = 'fa-solid fa-circle-exclamation';
    } else {
        toast.classList.remove('error');
        toastIcon.className = 'fa-solid fa-check';
    }
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}
