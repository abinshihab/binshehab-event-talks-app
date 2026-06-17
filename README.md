# BigQuery Release Monitor & Scaling Assistant

A modern, responsive web application built with **Python Flask** and **vanilla HTML, CSS, and JavaScript** that monitors and searches Google Cloud's BigQuery release notes feed in real-time. It includes a custom-crafted X (formerly Twitter) sharing tool that automatically formats and drafts updates under X's 280-character limit.

## Key Features

- **Live XML Feed Fetching**: Fetches and parses the official BigQuery release notes feed (`https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`) in real-time.
- **Granular Update Parsing**: Splits bulk feed entries (grouped by day) into individual, semantic update items (e.g. features, issues, announcements) for cleaner readability.
- **Intelligent Twitter/X Composer Drawer**:
  - Auto-drafts a formatted summary with correct hashtags and the original update link.
  - Accounts for Twitter's link shortener logic (where any URL counts as exactly 23 characters).
  - Includes a real-time character counter and validator with alerts when exceeding limits.
  - Dispatches drafts directly to Twitter's web intent interface.
- **Aesthetic UI/UX**:
  - Glassmorphic card layouts with custom border glows matching each update category.
  - Deep-space dark mode theme with sleek gradients and modern typography (Outfit Google Font).
  - Subtle interactive micro-animations (e.g. refresh button rotations, hover states, entry slide-ins).
- **Interactive Toolbar**:
  - Fuzzy-search input filtering instantly across titles, types, dates, and contents.
  - Direct category filters (Features, Issues, Changes, Deprecations, Announcements) to drill down fast.
- **Smart Performance Caching**: Implements a 10-minute in-memory cache to guarantee sub-millisecond load times. A manual bypass refresh button is provided to fetch live data instantly.

## Tech Stack

- **Backend**: Python 3.11+, Flask, `feedparser` (for XML/Atom parsing), `beautifulsoup4` (for HTML sanitization, link rewriting, and segmentation).
- **Frontend**: Vanilla HTML5, Vanilla CSS3 (Custom Variables, Flexbox, CSS Grid, Backdrop Filters), Vanilla ES6 JavaScript (Fetch API, DOM Manipulation, Web Intent).
- **Icons**: FontAwesome 6.

## Getting Started

### Prerequisites

Make sure you have Python 3.8+ installed on your system.

### Installation & Setup

1. **Clone or navigate** to the project directory:
   ```bash
   cd "/Users/administrator/Desktop/Google Course/agy-cli-projects"
   ```

2. **Create a virtual environment**:
   ```bash
   python3 -m venv venv
   ```

3. **Activate the virtual environment**:
   - On macOS/Linux:
     ```bash
     source venv/bin/activate
     ```
   - On Windows:
     ```cmd
     venv\Scripts\activate
     ```

4. **Install required packages**:
   ```bash
   pip install -r requirements.txt
   ```

### Running the Application

1. Start the Flask server:
   ```bash
   python app.py
   ```

2. Open your web browser and navigate to:
   ```
   http://127.0.0.1:5001
   ```

3. Enjoy exploring the BigQuery release notes, filtering by category, searching, and drafting tweets!
