from flask import Flask, jsonify, render_template, request
import feedparser
from bs4 import BeautifulSoup
import requests
import time

app = Flask(__name__)

# Simple in-memory cache
CACHE = {
    'data': None,
    'last_updated': 0
}
CACHE_DURATION = 600  # 10 minutes

def fetch_and_parse_feed(force_refresh=False):
    global CACHE
    now = time.time()
    
    if not force_refresh and CACHE['data'] and (now - CACHE['last_updated'] < CACHE_DURATION):
        return CACHE['data'], True  # True indicates cached data
        
    feed_url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    
    try:
        response = requests.get(feed_url, headers={'User-Agent': 'Mozilla/5.0'}, timeout=15)
        response.raise_for_status()
    except Exception as e:
        # If fetch fails but we have cached data, fall back to cache
        if CACHE['data']:
            return CACHE['data'], True
        raise e
        
    feed = feedparser.parse(response.content)
    parsed_items = []
    
    for entry_idx, entry in enumerate(feed.entries):
        date_str = entry.title  # The feed entries are titled by date (e.g. "June 16, 2026")
        entry_link = entry.link
        
        content_html = ""
        if hasattr(entry, 'content') and len(entry.content) > 0:
            content_html = entry.content[0].value
        elif hasattr(entry, 'summary'):
            content_html = entry.summary
            
        if not content_html:
            continue
            
        soup = BeautifulSoup(content_html, 'html.parser')
        
        # Fix any relative URLs to point to Google Cloud
        for a_tag in soup.find_all('a', href=True):
            href = a_tag['href']
            if href.startswith('/'):
                a_tag['href'] = 'https://cloud.google.com' + href
                
        # Split by h3 tags (which represent type of change like Feature, Issue, Deprecated)
        h3s = soup.find_all('h3')
        if not h3s:
            # Default fallback if there are no subheadings
            text_content = soup.get_text().strip()
            parsed_items.append({
                'id': f"update-{entry_idx}-0",
                'date': date_str,
                'link': entry_link,
                'type': 'Update',
                'html': str(soup),
                'text': text_content
            })
            continue
            
        for i, h3 in enumerate(h3s):
            update_type = h3.get_text().strip()
            
            # Find all content between this h3 and the next h3
            content_elements = []
            sibling = h3.next_sibling
            while sibling and sibling.name != 'h3':
                if sibling.name is not None or (isinstance(sibling, str) and sibling.strip()):
                    # Fix relative links inside sibling
                    if sibling.name is not None:
                        for a_tag in sibling.find_all('a', href=True):
                            href = a_tag['href']
                            if href.startswith('/'):
                                a_tag['href'] = 'https://cloud.google.com' + href
                    content_elements.append(sibling)
                sibling = sibling.next_sibling
                
            # Render elements to HTML
            item_soup = BeautifulSoup("", 'html.parser')
            for el in content_elements:
                item_soup.append(el)
                
            item_html = str(item_soup).strip()
            item_text = item_soup.get_text().strip()
            
            parsed_items.append({
                'id': f"update-{entry_idx}-{i}",
                'date': date_str,
                'link': entry_link,
                'type': update_type,
                'html': item_html,
                'text': item_text
            })
            
    CACHE['data'] = parsed_items
    CACHE['last_updated'] = now
    return parsed_items, False

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/feed')
def get_feed():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        data, cached = fetch_and_parse_feed(force_refresh=force_refresh)
        return jsonify({
            'status': 'success',
            'cached': cached,
            'count': len(data),
            'last_updated': time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(CACHE['last_updated'])),
            'data': data
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=5001)
