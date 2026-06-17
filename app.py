import os
import xml.etree.ElementTree as ET
import requests
from bs4 import BeautifulSoup
from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

# Memory cache for parsed release notes
cached_notes = None

def parse_release_notes():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    
    # Using requests to fetch XML content safely
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
    }
    response = requests.get(url, headers=headers, timeout=15)
    if response.status_code != 200:
        raise Exception(f"Failed to fetch Google Cloud feed (HTTP {response.status_code})")
        
    xml_content = response.content
    
    # Parse Atom XML
    namespaces = {'atom': 'http://www.w3.org/2005/Atom'}
    root = ET.fromstring(xml_content)
    
    entries = []
    
    for entry_idx, entry in enumerate(root.findall('atom:entry', namespaces)):
        title = entry.find('atom:title', namespaces)
        title_text = title.text.strip() if title is not None else "Unknown Date"
        
        updated = entry.find('atom:updated', namespaces)
        updated_text = updated.text.strip() if updated is not None else ""
        
        link_elem = entry.find("atom:link[@rel='alternate']", namespaces)
        link = link_elem.attrib.get('href') if link_elem is not None else "https://docs.cloud.google.com/bigquery/docs/release-notes"
        
        content_elem = entry.find('atom:content', namespaces)
        if content_elem is None:
            continue
            
        content_html = content_elem.text or ""
        soup = BeautifulSoup(content_html, 'html.parser')
        
        updates = []
        h3s = soup.find_all('h3')
        
        if not h3s:
            # If there are no <h3> headings, treat the entire text block as a single generic update
            text_content = soup.get_text(separator=' ').strip()
            updates.append({
                "id": f"e{entry_idx}_u0",
                "type": "Update",
                "html": content_html,
                "text": text_content
            })
        else:
            # Parse multiple sub-updates divided by <h3> tags
            current_type = "Update"
            current_elements = []
            update_idx = 0
            
            for child in soup.contents:
                if child.name == 'h3':
                    # Save preceding update if it has valid text content
                    html_str = "".join([str(el) for el in current_elements])
                    temp_soup = BeautifulSoup(html_str, 'html.parser')
                    text_content = temp_soup.get_text(separator=' ').strip()
                    
                    if text_content:
                        updates.append({
                            "id": f"e{entry_idx}_u{update_idx}",
                            "type": current_type,
                            "html": html_str,
                            "text": text_content
                        })
                        update_idx += 1
                        
                    current_type = child.get_text().strip()
                    current_elements = []
                else:
                    current_elements.append(child)
            
            # Save the final update block
            html_str = "".join([str(el) for el in current_elements])
            temp_soup = BeautifulSoup(html_str, 'html.parser')
            text_content = temp_soup.get_text(separator=' ').strip()
            
            if text_content:
                updates.append({
                    "id": f"e{entry_idx}_u{update_idx}",
                    "type": current_type,
                    "html": html_str,
                    "text": text_content
                })
                
        entries.append({
            "id": f"e{entry_idx}",
            "title": title_text,
            "updated": updated_text,
            "link": link,
            "updates": updates
        })
        
    return entries

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    global cached_notes
    refresh = request.args.get('refresh', 'false').lower() == 'true'
    
    if cached_notes is None or refresh:
        try:
            cached_notes = parse_release_notes()
        except Exception as e:
            return jsonify({"error": str(e)}), 500
            
    return jsonify(cached_notes)

if __name__ == '__main__':
    # Running server locally on port 5000
    app.run(debug=True, port=5000)
