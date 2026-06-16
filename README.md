# BigQuery Release Notes Explorer & World News Summarizer

A lightweight, high-fidelity web application built using Python Flask, vanilla HTML5, CSS3, and ES6+ JavaScript. It connects to the official Google Cloud BigQuery RSS feed, parses individual updates, and lets you dynamically search, filter, and tweet updates using a custom-built Twitter Composer & Live Preview Card modal.

Additionally, this workspace contains a snapshot of world news headlines and summaries.

---

## 🌟 Features

### 1. Release Notes Feed Explorer
*   **Live XML Fetcher**: Fetches and parses the official BigQuery Atom release feed (`https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`).
*   **Granular Update Splitting**: Splits entry updates (e.g. separates a *Feature* from an *Issue* listed on the same day) to allow selecting individual, granular notes.
*   **Offline Fallback Cache**: Saves a local copy of the XML feed during startup. If the feed is unreachable, the system falls back to the cache to prevent downtime.
*   **Search & Tag Filters**: Instantly filters updates in real-time by search keywords or specific types (*Features*, *Issues*, *Deprecations*, *General*).

### 2. Custom Twitter / X Composer Modal
*   **Live Simulated Post**: Emulates the native Twitter/X card interface (complete with avatar, display name, handle, metadata, and link preview card) in real-time.
*   **Circular Character Budget Ring**: A responsive circular progress ring indicating character usage:
    *   **Blue**: Stable budget remaining.
    *   **Amber**: Warning zone (approaching `240` characters).
    *   **Red**: Limit exceeded (`>= 280` characters) - automatically disables the post button.
*   **Multi-Selection Support**: Toggling checkboxes on release note cards displays a floating contextual action bar at the bottom. Clicking "Tweet Selected" aggregates multiple updates into a formatted bulleted summary draft.

### 3. Aesthetics & Themes
*   **Google Cloud styling**: Tailored with a Google Cloud-inspired dark blue aesthetic.
*   **Light / Dark Theme Support**: Features full light and dark mode toggles utilizing CSS custom properties, saving user preference to local storage.
*   **Micro-interactions**: Smooth transitions, backdrop blurs (glassmorphism), pulsing logos, and custom hover states.

---

## 📂 Project Structure

```
├── app.py                     # Flask application server, XML parser, and REST endpoint
├── templates/
│   └── index.html             # Main HTML structure and Twitter Composer modal
├── static/
│   ├── css/
│   │   └── styles.css         # Responsive themes, layouts, animations, and elements styling
│   └── js/
│       └── app.js             # Client state controller, filters, selection, and composer logic
├── .gitignore                 # Version control exclusions
├── news.txt                   # Snapshot of world news headlines (May 24/June 17, 2026)
├── summary.txt                # Consolidated category summary of news.txt
└── README.md                  # Project documentation (This file)
```

---

## 🚀 Getting Started

### 📋 Prerequisites
*   Python 3.10 or higher.
*   Flask installed.

### 🔧 Installation
1. Clone or navigate to the project directory:
   ```bash
   cd agy-cli-projects
   ```
2. Install dependencies:
   ```bash
   pip install flask
   ```
3. Start the Flask server:
   ```bash
   python app.py
   ```
4. Access the web interface in your browser:
   *   👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 📝 News & Summaries
In addition to the Web App, this workspace hosts the following text snapshots:
*   **`news.txt`**: Detailed headlines from geopolitical shifts (G7 Summit, US-Iran diplomacy), infrastructure milestones (Mission 300 electrification), and sports highlights (FIFA World Cup 2026).
*   **`summary.txt`**: Structured, categorized summary of the major events in `news.txt`.
