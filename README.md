# BigQuery Release Notes Dashboard & X/Twitter Share Tool

A premium, modern web dashboard built with **Python Flask** and **Vanilla HTML, CSS, and JavaScript**. It fetches the Google BigQuery Release Notes XML feed, parses individual updates, lets you search and filter them, and shares selected updates directly to X (formerly Twitter) with a custom composer.

## 🚀 Features
- **Feed Parsing**: Splits daily feed updates dynamically by heading (`<h3>` tags) to separate individual announcements, features, deprecations, and issues, allowing precise select-to-tweet functionality.
- **In-Memory Cache**: Caches the feed on the server to ensure high speed, with a force-refresh capability built directly into the UI refresh button.
- **Interactive Tweet Builder**: Custom slide-out panel that pre-populates a tweet template, tracks the character limit dynamically (accounting for Twitter's 23-character t.co URL shortening behavior), copy-to-clipboard functionality, and opens the official X Web Intent in a new tab.
- **Premium Design**: Dark slate mode design featuring customized color coding per category, smooth hover glow transitions, responsive grid, custom scrollbars, and drawer opening effects.

## 📂 Project Directory Structure
- `app.py` - Flask server and feed parser logic.
- `templates/index.html` - Dashboard HTML layout.
- `static/style.css` - Custom styles (variables, animations, glassmorphic layout).
- `static/app.js` - AJAX feed retrieval, search/filtering, and Twitter intent controls.
- `.gitignore` - Standard Python git ignore file.

## 💻 Quick Start

### 1. Install Dependencies
Ensure you have Python installed, then run:
```bash
pip install flask requests beautifulsoup4
```

### 2. Run the Server
Launch the Flask development server:
```bash
python app.py
```

### 3. Open the Dashboard
Open your web browser and navigate to:
```
http://127.0.0.1:5000
```
