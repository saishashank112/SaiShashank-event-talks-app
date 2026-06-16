import os
import re
import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def fetch_and_parse_feed():
    try:
        req = urllib.request.Request(
            FEED_URL, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AntigravityClient/1.0'}
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
    except Exception as e:
        print(f"Error fetching live feed: {e}. Falling back to cached copy if available.")
        # Fallback to local copy if live fetch fails
        local_fallback = os.path.join(os.path.dirname(__file__), 'bigquery-release-notes.xml')
        if os.path.exists(local_fallback):
            with open(local_fallback, 'rb') as f:
                xml_data = f.read()
        else:
            raise e

    # Parse XML
    root = ET.fromstring(xml_data)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    entries = []
    for entry in root.findall('atom:entry', ns):
        title = entry.find('atom:title', ns)
        date_str = title.text.strip() if title is not None else "Unknown Date"
        
        updated = entry.find('atom:updated', ns)
        updated_str = updated.text.strip() if updated is not None else ""
        
        link_elem = entry.find('atom:link[@rel="alternate"]', ns)
        link = link_elem.attrib.get('href', '') if link_elem is not None else ""
        
        content_elem = entry.find('atom:content', ns)
        content_html = content_elem.text if content_elem is not None else ""
        
        # Split content html by h3 tags to isolate individual updates under this date
        parts = re.split(r'<h3>(.*?)</h3>', content_html)
        individual_updates = []
        
        if len(parts) > 1:
            for i in range(1, len(parts), 2):
                update_type = parts[i].strip()
                update_desc = parts[i+1].strip()
                individual_updates.append({
                    'type': update_type,
                    'description': update_desc
                })
        else:
            individual_updates.append({
                'type': 'General',
                'description': content_html.strip()
            })
            
        entries.append({
            'date': date_str,
            'updated': updated_str,
            'link': link,
            'updates': individual_updates
        })
        
    return entries

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    try:
        notes = fetch_and_parse_feed()
        return jsonify({'success': True, 'data': notes})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    # Save a local cache of the feed on startup for offline/fallback stability
    try:
        print("Caching feed locally for resilience...")
        req = urllib.request.Request(
            FEED_URL, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AntigravityClient/1.0'}
        )
        with urllib.request.urlopen(req, timeout=5) as response:
            with open(os.path.join(os.path.dirname(__file__), 'bigquery-release-notes.xml'), 'wb') as f:
                f.write(response.read())
    except Exception as e:
        print(f"Could not cache feed on startup: {e}")
        
    app.run(debug=True, port=5000)
