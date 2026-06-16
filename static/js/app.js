// State Management
let releaseNotes = [];
let selectedUpdates = []; // stores objects {date, type, description, link}
let currentFilter = 'all';
let searchQuery = '';

// DOM Elements
const themeToggle = document.getElementById('theme-toggle');
const refreshBtn = document.getElementById('refresh-btn');
const refreshBtnIcon = refreshBtn.querySelector('.refresh-icon');
const refreshBtnSpinner = refreshBtn.querySelector('.spinner');
const searchInput = document.getElementById('search-input');
const searchClearBtn = document.getElementById('search-clear-btn');
const filterChips = document.querySelectorAll('.filter-chip');
const totalUpdatesCount = document.getElementById('total-updates-count');
const lastUpdatedTime = document.getElementById('last-updated-time');

const feedLoading = document.getElementById('feed-loading');
const feedError = document.getElementById('feed-error');
const errorMessage = document.getElementById('error-message');
const feedEmpty = document.getElementById('feed-empty');
const feedContent = document.getElementById('feed-content');
const retryBtn = document.getElementById('retry-btn');
const resetSearchBtn = document.getElementById('reset-search-btn');

const selectionToolbar = document.getElementById('selection-toolbar');
const selectionCountText = selectionToolbar.querySelector('.selection-count');
const clearSelectionBtn = document.getElementById('clear-selection-btn');
const tweetSelectionBtn = document.getElementById('tweet-selection-btn');

// Theme System Initialization
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    if (themeToggle) {
        themeToggle.checked = savedTheme === 'dark';
    }
    const label = document.querySelector('.theme-switch-label');
    if (label) {
        label.textContent = savedTheme === 'dark' ? 'Dark Mode' : 'Light Mode';
    }
}

if (themeToggle) {
    themeToggle.addEventListener('change', () => {
        const newTheme = themeToggle.checked ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        
        const label = document.querySelector('.theme-switch-label');
        if (label) {
            label.textContent = themeToggle.checked ? 'Dark Mode' : 'Light Mode';
        }
    });
}

// Load Release Notes
async function fetchReleaseNotes(isRefresh = false) {
    showState('loading');
    if (isRefresh) {
        setRefreshLoading(true);
    }

    try {
        const response = await fetch('/api/release-notes');
        if (!response.ok) {
            throw new Error(`Server returned HTTP ${response.status}`);
        }
        const result = await response.json();
        if (result.success) {
            releaseNotes = result.data;
            updateStats();
            renderFeed();
        } else {
            throw new Error(result.error || "Unknown error parsing release notes.");
        }
    } catch (error) {
        console.error("Fetch error:", error);
        errorMessage.textContent = error.message;
        showState('error');
    } finally {
        setRefreshLoading(false);
    }
}

function setRefreshLoading(isLoading) {
    if (isLoading) {
        refreshBtnIcon.classList.add('hidden');
        refreshBtnSpinner.classList.remove('hidden');
        refreshBtn.disabled = true;
    } else {
        refreshBtnIcon.classList.remove('hidden');
        refreshBtnSpinner.classList.add('hidden');
        refreshBtn.disabled = false;
    }
}

function updateStats() {
    // Count total individual updates
    let count = 0;
    releaseNotes.forEach(entry => {
        count += entry.updates.length;
    });
    totalUpdatesCount.textContent = count;
    
    // Set last updated time stamp
    const now = new Date();
    lastUpdatedTime.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function showState(state) {
    feedLoading.classList.add('hidden');
    feedError.classList.add('hidden');
    feedEmpty.classList.add('hidden');
    feedContent.classList.add('hidden');

    if (state === 'loading') {
        feedLoading.classList.remove('hidden');
    } else if (state === 'error') {
        feedError.classList.remove('hidden');
    } else if (state === 'empty') {
        feedEmpty.classList.remove('hidden');
    } else if (state === 'content') {
        feedContent.classList.remove('hidden');
    }
}

// Render Engine
function renderFeed() {
    feedContent.innerHTML = '';
    
    const filteredEntries = [];
    let matchCount = 0;

    releaseNotes.forEach(entry => {
        const matchingUpdates = entry.updates.filter(update => {
            // Check type filter
            if (currentFilter !== 'all') {
                // Exact type match or mapping
                if (currentFilter === 'General' && !['Feature', 'Issue', 'Deprecation'].includes(update.type)) {
                    // fallthrough for miscellaneous types
                } else if (update.type.toLowerCase() !== currentFilter.toLowerCase()) {
                    return false;
                }
            }

            // Check search text query
            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                const typeMatches = update.type.toLowerCase().includes(query);
                const descMatches = update.description.toLowerCase().includes(query);
                const dateMatches = entry.date.toLowerCase().includes(query);
                if (!typeMatches && !descMatches && !dateMatches) {
                    return false;
                }
            }

            return true;
        });

        if (matchingUpdates.length > 0) {
            filteredEntries.push({
                ...entry,
                updates: matchingUpdates
            });
            matchCount += matchingUpdates.length;
        }
    });

    if (matchCount === 0) {
        showState('empty');
        return;
    }

    // Generate HTML Nodes
    filteredEntries.forEach(entry => {
        const dateGroup = document.createElement('div');
        dateGroup.className = 'date-group';

        const dateHeader = document.createElement('div');
        dateHeader.className = 'date-header';
        
        let dateTitle = document.createElement('h3');
        dateTitle.className = 'date-title';
        dateTitle.textContent = entry.date;
        
        let dateLink = document.createElement('a');
        dateLink.className = 'date-link';
        dateLink.href = entry.link;
        dateLink.target = '_blank';
        dateLink.innerHTML = `
            <span>Full Notes</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
        `;

        dateHeader.appendChild(dateTitle);
        dateHeader.appendChild(dateLink);
        dateGroup.appendChild(dateHeader);

        const updatesList = document.createElement('div');
        updatesList.className = 'updates-list';

        entry.updates.forEach((update, index) => {
            const isSelected = isUpdateSelected(entry.date, update);
            
            const updateItem = document.createElement('div');
            updateItem.className = `update-item ${isSelected ? 'selected' : ''}`;
            
            // Generate unique data properties
            updateItem.dataset.date = entry.date;
            updateItem.dataset.type = update.type;
            updateItem.dataset.link = entry.link;
            
            // Description HTML needs parsing, let's keep original HTML tags
            const updateHtml = `
                <div class="update-selector">
                    <div class="custom-checkbox"></div>
                </div>
                <div class="update-body">
                    <div class="update-meta-header">
                        <span class="type-badge ${getBadgeClass(update.type)}">${update.type}</span>
                        <div class="update-item-actions">
                            <button class="copy-action-btn" title="Copy to clipboard">
                                <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                            </button>
                            <button class="tweet-action-btn" title="Tweet this update">
                                <svg viewBox="0 0 24 24" class="x-icon" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                            </button>
                        </div>
                    </div>
                    <div class="update-desc">${update.description}</div>
                </div>
            `;
            
            updateItem.innerHTML = updateHtml;

            // Handle selection when clicking the item
            updateItem.addEventListener('click', (e) => {
                // Prevent selection triggers when clicking links, code tags or the action buttons
                if (e.target.closest('a') || e.target.closest('code') || e.target.closest('.copy-action-btn') || e.target.closest('.tweet-action-btn')) {
                    return;
                }
                toggleUpdateSelection(entry.date, update, entry.link, updateItem);
            });

            // Handle individual tweet button click
            const tweetBtn = updateItem.querySelector('.tweet-action-btn');
            tweetBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                tweetSingleUpdate(entry.date, update, entry.link);
            });

            // Handle copy button click
            const copyBtn = updateItem.querySelector('.copy-action-btn');
            copyBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const cleanText = cleanTextContent(update.description);
                const fullCopyText = `BigQuery Update (${entry.date}) [${update.type}]: ${cleanText}\n\nRead more: ${entry.link}`;
                
                navigator.clipboard.writeText(fullCopyText).then(() => {
                    const originalIcon = copyBtn.innerHTML;
                    copyBtn.innerHTML = `<svg width="18" height="18" fill="none" stroke="#10b981" stroke-width="2.5" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>`;
                    copyBtn.style.pointerEvents = 'none';
                    setTimeout(() => {
                        copyBtn.innerHTML = originalIcon;
                        copyBtn.style.pointerEvents = 'auto';
                    }, 2000);
                }).catch(err => {
                    console.error("Could not copy text: ", err);
                });
            });

            updatesList.appendChild(updateItem);
        });

        dateGroup.appendChild(updatesList);
        feedContent.appendChild(dateGroup);
    });

    showState('content');
}

function getBadgeClass(type) {
    const t = type.toLowerCase();
    if (t === 'feature') return 'feature';
    if (t === 'issue') return 'issue';
    if (t === 'deprecation') return 'deprecation';
    return 'general';
}

// Helper: Strip HTML tags
function cleanTextContent(html) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || "";
}

// Modal DOM elements
const composerModal = document.getElementById('composer-modal');
const composerTextarea = document.getElementById('composer-textarea');
const charCountText = document.getElementById('char-count-text');
const previewTextContent = document.getElementById('preview-text-content');
const closeComposerBtn = document.getElementById('close-composer-btn');
const cancelComposerBtn = document.getElementById('cancel-composer-btn');
const submitTweetBtn = document.getElementById('submit-tweet-btn');
const progressCircle = document.querySelector('.progress-ring__circle');

// Progress Circle Config
const circleRadius = 14;
const circleCircumference = 2 * Math.PI * circleRadius;
if (progressCircle) {
    progressCircle.style.strokeDasharray = `${circleCircumference} ${circleCircumference}`;
    progressCircle.style.strokeDashoffset = circleCircumference;
}

function updateProgressRing(length) {
    if (!progressCircle) return;
    
    // Clamp length
    const percent = Math.min(length / 280, 1);
    const offset = circleCircumference - (percent * circleCircumference);
    progressCircle.style.strokeDashoffset = offset;

    // Color code based on limit
    if (length >= 280) {
        progressCircle.style.stroke = '#ef4444'; // Red
        charCountText.style.color = '#ef4444';
        submitTweetBtn.disabled = true;
    } else if (length >= 240) {
        progressCircle.style.stroke = '#fbbf24'; // Yellow/Amber
        charCountText.style.color = '#fbbf24';
        submitTweetBtn.disabled = false;
    } else {
        progressCircle.style.stroke = '#38bdf8'; // Blue
        charCountText.style.color = 'var(--text-secondary)';
        submitTweetBtn.disabled = length === 0;
    }
}

// Modal functions
function openComposer(initialText) {
    composerTextarea.value = initialText;
    previewTextContent.textContent = initialText;
    
    const len = initialText.length;
    charCountText.textContent = `${len} / 280`;
    updateProgressRing(len);
    
    composerModal.classList.remove('hidden');
    
    // Adjust height and focus
    setTimeout(() => {
        composerTextarea.focus();
        composerTextarea.setSelectionRange(len, len);
    }, 50);
}

function closeComposer() {
    composerModal.classList.add('hidden');
}

// Modal event listeners
if (composerTextarea) {
    composerTextarea.addEventListener('input', (e) => {
        const text = e.target.value;
        previewTextContent.textContent = text;
        const len = text.length;
        charCountText.textContent = `${len} / 280`;
        updateProgressRing(len);
    });
}

if (closeComposerBtn) closeComposerBtn.addEventListener('click', closeComposer);
if (cancelComposerBtn) cancelComposerBtn.addEventListener('click', closeComposer);
if (submitTweetBtn) {
    submitTweetBtn.addEventListener('click', () => {
        const text = composerTextarea.value;
        if (text.length > 0 && text.length <= 280) {
            const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
            window.open(twitterUrl, '_blank');
            closeComposer();
            clearSelection();
        }
    });
}

// Tweet Mechanics
function tweetSingleUpdate(date, update, link) {
    const cleanDesc = cleanTextContent(update.description);
    
    // Construct Tweet text
    let tweetText = `Google BigQuery [${update.type}] (${date}): ${cleanDesc}`;
    
    // Reserve characters for spacing and link
    const maxDescLength = 280 - (link.length + 20); // roughly 20 chars for formatting
    
    if (tweetText.length > maxDescLength) {
        tweetText = tweetText.substring(0, maxDescLength - 3) + "...";
    }
    
    tweetText += `\n\nRead more: ${link} #GoogleCloud #BigQuery`;
    
    openComposer(tweetText);
}

function tweetSelectedUpdates() {
    if (selectedUpdates.length === 0) return;
    
    if (selectedUpdates.length === 1) {
        const item = selectedUpdates[0];
        tweetSingleUpdate(item.date, { type: item.type, description: item.description }, item.link);
        return;
    }

    // Tweet about multiple updates
    let tweetText = `BigQuery Updates Summary (${selectedUpdates.length} items):\n`;
    
    selectedUpdates.forEach((item, index) => {
        const cleanDesc = cleanTextContent(item.description);
        const snippet = cleanDesc.length > 50 ? cleanDesc.substring(0, 47) + "..." : cleanDesc;
        const line = `• [${item.type}] ${snippet}\n`;
        
        // Only append if it fits within reasonable limit
        if ((tweetText + line).length < 230) {
            tweetText += line;
        }
    });

    const primaryLink = selectedUpdates[0].link;
    tweetText += `\nDetails: ${primaryLink} #BigQuery`;
    
    openComposer(tweetText);
}

// Selection Logic
function isUpdateSelected(date, update) {
    return selectedUpdates.some(item => 
        item.date === date && 
        item.type === update.type && 
        item.description === update.description
    );
}

function toggleUpdateSelection(date, update, link, element) {
    const index = selectedUpdates.findIndex(item => 
        item.date === date && 
        item.type === update.type && 
        item.description === update.description
    );

    if (index > -1) {
        selectedUpdates.splice(index, 1);
        element.classList.remove('selected');
    } else {
        selectedUpdates.push({
            date,
            type: update.type,
            description: update.description,
            link
        });
        element.classList.add('selected');
    }

    updateSelectionToolbar();
}

function updateSelectionToolbar() {
    const count = selectedUpdates.length;
    if (count > 0) {
        selectionCountText.textContent = `${count} update${count > 1 ? 's' : ''} selected`;
        selectionToolbar.classList.add('visible');
    } else {
        selectionToolbar.classList.remove('visible');
    }
}

function clearSelection() {
    selectedUpdates = [];
    document.querySelectorAll('.update-item.selected').forEach(el => {
        el.classList.remove('selected');
    });
    updateSelectionToolbar();
}

// Filtering & Event Listeners
filterChips.forEach(chip => {
    chip.addEventListener('click', () => {
        filterChips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        currentFilter = chip.dataset.type;
        renderFeed();
    });
});

searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    if (searchQuery) {
        searchClearBtn.classList.remove('hidden');
    } else {
        searchClearBtn.classList.add('hidden');
    }
    renderFeed();
});

searchClearBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    searchClearBtn.classList.add('hidden');
    renderFeed();
    searchInput.focus();
});

refreshBtn.addEventListener('click', () => {
    fetchReleaseNotes(true);
});

retryBtn.addEventListener('click', () => {
    fetchReleaseNotes();
});

resetSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    searchClearBtn.classList.add('hidden');
    filterChips.forEach(c => c.classList.remove('active'));
    filterChips[0].classList.add('active');
    currentFilter = 'all';
    renderFeed();
});

const exportCsvBtn = document.getElementById('export-csv-btn');

function exportToCSV() {
    const rows = [["Date", "Type", "Description", "Link"]];
    
    releaseNotes.forEach(entry => {
        entry.updates.forEach(update => {
            // Check type filter
            if (currentFilter !== 'all') {
                if (currentFilter === 'General' && ['Feature', 'Issue', 'Deprecation'].includes(update.type)) {
                    return;
                } else if (currentFilter !== 'General' && update.type.toLowerCase() !== currentFilter.toLowerCase()) {
                    return;
                }
            }
            // Check search query
            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                const typeMatches = update.type.toLowerCase().includes(query);
                const descMatches = update.description.toLowerCase().includes(query);
                const dateMatches = entry.date.toLowerCase().includes(query);
                if (!typeMatches && !descMatches && !dateMatches) {
                    return;
                }
            }
            
            const cleanDesc = cleanTextContent(update.description).replace(/\r?\n|\r/g, ' ').replace(/"/g, '""');
            rows.push([
                `"${entry.date}"`,
                `"${update.type}"`,
                `"${cleanDesc}"`,
                `"${entry.link}"`
            ]);
        });
    });
    
    const csvContent = rows.map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `bigquery_release_notes_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', exportToCSV);
}

clearSelectionBtn.addEventListener('click', clearSelection);
tweetSelectionBtn.addEventListener('click', tweetSelectedUpdates);

// Initialize Page
initTheme();
fetchReleaseNotes();
