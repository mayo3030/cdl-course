"""
CDL Study Website - Full Content Scraper
Logs in and scrapes all available test content, questions, answers, and PDFs.
"""

import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

import requests
from bs4 import BeautifulSoup
import re
import os
import json
import time

# ---- Configuration ----
USERNAME = 'MINA'
PASSWORD = 'H782726'
BASE_URL = 'https://cdlstudy.com'

OUTPUT_DIR = 'scraped_data'
HTML_DIR = os.path.join(OUTPUT_DIR, 'html')
PDF_DIR = os.path.join(OUTPUT_DIR, 'pdfs')
TEST_DIR = os.path.join(OUTPUT_DIR, 'tests')
os.makedirs(HTML_DIR, exist_ok=True)
os.makedirs(PDF_DIR, exist_ok=True)
os.makedirs(TEST_DIR, exist_ok=True)

# Test categories
TEST_IDS = list(range(1, 9))
TEST_NAMES = {
    1: 'General Knowledge',
    2: 'Air Brakes', 
    3: 'Combination Vehicles',
    4: 'Transporting Passengers',
    5: 'Hazardous Materials',
    6: 'Tank Vehicles',
    7: 'Double Triple',
    8: 'School Bus',
}


def create_session():
    """Create a fresh session with browser headers"""
    s = requests.Session()
    s.headers.update({
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
    })
    return s


def login_for_test(session, test_id):
    """Login for a specific test. Returns the member page response if successful, None otherwise."""
    print(f"\n--- Logging in for Test {test_id}: {TEST_NAMES.get(test_id, 'Unknown')} ---")
    
    # Get login page for token
    login_page = session.get(f'{BASE_URL}/LogIn.php?testid={test_id}', timeout=15)
    soup = BeautifulSoup(login_page.text, 'lxml')
    form = soup.find('form', {'name': 'frm1'})
    
    if not form:
        print(f"  No login form found for test {test_id}")
        return None
    
    tt = form.find('input', {'name': 'tt'})
    tt_value = tt.get('value', '') if tt else ''
    
    # Submit login
    login_data = {
        'mm_name': USERNAME,
        'mm_pw': PASSWORD,
        'TestNmbr': str(test_id),
        'tt': tt_value,
    }
    
    session.headers['Referer'] = f'{BASE_URL}/LogIn.php?testid={test_id}'
    resp = session.post(f'{BASE_URL}/mm_acnt.php', data=login_data, timeout=15)
    
    # Check if login succeeded (member page has "Log Off" and test title)
    if 'logout' in resp.text.lower() and 'logoff' in resp.text.lower():
        print(f"  LOGIN SUCCESS for Test {test_id}")
        return resp
    
    # Check if redirected to login error
    if 'tm=1' in resp.text or len(resp.text) < 100:
        print(f"  LOGIN FAILED for Test {test_id} (no access or wrong credentials)")
        return None
    
    # Check the response
    if 'Log Off' in resp.text:
        print(f"  LOGIN SUCCESS for Test {test_id}")
        return resp
    
    print(f"  UNCLEAR login result for Test {test_id}, length={len(resp.text)}")
    return resp


def extract_member_page_links(html):
    """Extract useful links from the member/account page after login."""
    soup = BeautifulSoup(html, 'lxml')
    links = {}
    
    # Find Online Test link
    online = soup.find('a', id='online')
    if online:
        links['online_test'] = online.get('href', '')
    
    # Find Download Test link 
    for a in soup.find_all('a'):
        href = a.get('href', '')
        text = a.get_text(strip=True)
        if 'download.php' in href:
            links['download_test'] = href
        if href.endswith('.pdf'):
            if 'pdfs' not in links:
                links['pdfs'] = []
            links['pdfs'].append({
                'text': text,
                'href': href if href.startswith('http') else f'{BASE_URL}/{href.lstrip("/")}'
            })
    
    return links


def scrape_online_test(session, test_url, test_name, test_id):
    """Access the online test page and scrape questions."""
    print(f"\n  Scraping online test: {test_url}")
    
    if not test_url.startswith('http'):
        test_url = f'{BASE_URL}/{test_url.lstrip("/")}'
    
    resp = session.get(test_url, timeout=15)
    print(f"  Status: {resp.status_code}, Length: {len(resp.text)}")
    
    # Save raw HTML
    safe_name = test_name.replace(' ', '_').replace('/', '_')
    html_path = os.path.join(HTML_DIR, f'online_test_{safe_name}.html')
    with open(html_path, 'w', encoding='utf-8') as f:
        f.write(resp.text)
    print(f"  Saved: {html_path}")
    
    # Parse questions and answers
    soup = BeautifulSoup(resp.text, 'lxml')
    questions = extract_questions(soup, resp.text)
    
    # Also check for pagination or multiple pages
    # Look for "Next" or page number links
    next_links = []
    for a in soup.find_all('a'):
        href = a.get('href', '')
        text = a.get_text(strip=True).lower()
        if 'next' in text or 'page' in text or 'pg=' in href:
            next_links.append(href)
    
    if next_links:
        print(f"  Found {len(next_links)} pagination links")
        for nl in next_links:
            if not nl.startswith('http'):
                nl = f'{BASE_URL}/{nl.lstrip("/")}'
            try:
                resp_next = session.get(nl, timeout=15)
                soup_next = BeautifulSoup(resp_next.text, 'lxml')
                more_qs = extract_questions(soup_next, resp_next.text)
                questions.extend(more_qs)
                time.sleep(0.5)
            except Exception as e:
                print(f"  Error fetching pagination: {e}")
    
    # Check for JavaScript-embedded data
    scripts = soup.find_all('script')
    js_data = []
    for script in scripts:
        text = script.get_text()
        if text and ('question' in text.lower() or 'answer' in text.lower() or 'arr' in text.lower()):
            js_data.append(text)
    
    if js_data:
        print(f"  Found {len(js_data)} JS scripts with potential test data")
        js_path = os.path.join(TEST_DIR, f'js_data_{safe_name}.txt')
        with open(js_path, 'w', encoding='utf-8') as f:
            for i, js in enumerate(js_data):
                f.write(f"\n=== Script {i+1} ===\n")
                f.write(js)
        print(f"  Saved JS data: {js_path}")
    
    return questions


def extract_questions(soup, raw_html=''):
    """Extract questions and answers from an online test page."""
    questions = []
    
    # Method 1: Look for table-based question layout
    tables = soup.find_all('table')
    for table in tables:
        rows = table.find_all('tr')
        for row in rows:
            text = row.get_text(strip=True)
            if len(text) > 20 and '?' in text:
                questions.append({'text': text, 'source': 'table'})
    
    # Method 2: Look for divs/paragraphs with question text
    for elem in soup.find_all(['div', 'p', 'span', 'td']):
        text = elem.get_text(strip=True)
        if len(text) > 30 and '?' in text and text not in [q['text'] for q in questions]:
            questions.append({'text': text, 'source': 'element'})
    
    # Method 3: Extract from JavaScript arrays (common in old PHP sites)
    if raw_html:
        # Look for array patterns like arr[0]="question text"
        arr_pattern = re.findall(r'arr\w*\[(\d+)\]\s*=\s*["\']([^"\']+)["\']', raw_html)
        for idx, val in arr_pattern:
            questions.append({'text': val, 'index': idx, 'source': 'js_array'})
        
        # Look for var patterns
        var_pattern = re.findall(r'(?:question|answer|q_text|a_text)\s*[\[=].*?["\']([^"\']{20,})["\']', raw_html, re.IGNORECASE)
        for val in var_pattern:
            if val not in [q['text'] for q in questions]:
                questions.append({'text': val, 'source': 'js_var'})
    
    return questions


def download_pdf(session, url, filename):
    """Download a PDF file."""
    print(f"  Downloading PDF: {filename}")
    
    if not url.startswith('http'):
        url = f'{BASE_URL}/{url.lstrip("/")}'
    
    try:
        resp = session.get(url, timeout=30)
        if resp.status_code == 200:
            filepath = os.path.join(PDF_DIR, filename)
            with open(filepath, 'wb') as f:
                f.write(resp.content)
            print(f"  Saved: {filepath} ({len(resp.content)} bytes)")
            return True
        else:
            print(f"  Failed to download {url}: {resp.status_code}")
            return False
    except Exception as e:
        print(f"  Error downloading {url}: {e}")
        return False


def download_test(session, url, test_name):
    """Download the downloadable test file."""
    print(f"  Downloading test: {test_name}")
    
    if not url.startswith('http'):
        url = f'{BASE_URL}/{url.lstrip("/")}'
    
    try:
        resp = session.get(url, timeout=30)
        if resp.status_code == 200:
            # Determine file type from content-type or content
            content_type = resp.headers.get('Content-Type', '')
            ext = '.html'
            if 'pdf' in content_type:
                ext = '.pdf'
            elif 'zip' in content_type or 'octet' in content_type:
                ext = '.zip'
            elif 'javascript' in content_type:
                ext = '.js'
            
            safe_name = test_name.replace(' ', '_')
            
            # Check if it's HTML with a download link
            if 'text/html' in content_type:
                filepath = os.path.join(TEST_DIR, f'download_page_{safe_name}.html')
                with open(filepath, 'w', encoding='utf-8') as f:
                    f.write(resp.text)
                print(f"  Saved download page: {filepath} ({len(resp.text)} bytes)")
                
                # Parse for actual download links
                soup = BeautifulSoup(resp.text, 'lxml')
                for a in soup.find_all('a'):
                    href = a.get('href', '')
                    if href and (href.endswith('.exe') or href.endswith('.zip') or href.endswith('.pdf') or 'download' in href):
                        print(f"    Found download link: {href}")
            else:
                filepath = os.path.join(TEST_DIR, f'{safe_name}{ext}')
                with open(filepath, 'wb') as f:
                    f.write(resp.content)
                print(f"  Saved: {filepath} ({len(resp.content)} bytes)")
            
            return True
        else:
            print(f"  Failed: {resp.status_code}")
            return False
    except Exception as e:
        print(f"  Error: {e}")
        return False


# ============================================================
# MAIN EXECUTION
# ============================================================
print("=" * 60)
print("CDL Study Website - Full Content Scraper")
print("=" * 60)
print(f"Username: {USERNAME}")
print(f"Output: {OUTPUT_DIR}/")

all_results = {}

for test_id in TEST_IDS:
    test_name = TEST_NAMES.get(test_id, f'Test_{test_id}')
    
    # Create fresh session for each test
    session = create_session()
    
    # Login
    result = login_for_test(session, test_id)
    
    if result is None:
        all_results[test_name] = {'status': 'no_access', 'test_id': test_id}
        continue
    
    # Extract links from member page
    links = extract_member_page_links(result.text)
    print(f"  Links found: {json.dumps(links, indent=2)}")
    
    test_data = {
        'status': 'success',
        'test_id': test_id,
        'links': links,
        'questions': [],
        'pdfs_downloaded': [],
        'test_downloaded': False,
    }
    
    # Save member page
    safe_name = test_name.replace(' ', '_')
    with open(os.path.join(HTML_DIR, f'member_{safe_name}.html'), 'w', encoding='utf-8') as f:
        f.write(result.text)
    
    # Scrape online test
    if 'online_test' in links:
        questions = scrape_online_test(session, links['online_test'], test_name, test_id)
        test_data['questions'] = questions
        print(f"  Total questions found: {len(questions)}")
    
    # Download PDFs
    if 'pdfs' in links:
        for pdf_info in links['pdfs']:
            pdf_url = pdf_info['href']
            pdf_name = pdf_url.split('/')[-1]
            success = download_pdf(session, pdf_url, pdf_name)
            if success:
                test_data['pdfs_downloaded'].append(pdf_name)
    
    # Download test
    if 'download_test' in links:
        test_data['test_downloaded'] = download_test(session, links['download_test'], test_name)
    
    all_results[test_name] = test_data
    print(f"\n  Completed: {test_name}")
    time.sleep(1)

# Save summary
summary_path = os.path.join(OUTPUT_DIR, 'scrape_summary.json')
with open(summary_path, 'w', encoding='utf-8') as f:
    json.dump(all_results, f, indent=2, ensure_ascii=False, default=str)

# Print summary
print("\n\n" + "=" * 60)
print("SCRAPING COMPLETE - SUMMARY")
print("=" * 60)

for name, data in all_results.items():
    status = data.get('status', 'unknown')
    if status == 'success':
        q_count = len(data.get('questions', []))
        pdfs = data.get('pdfs_downloaded', [])
        print(f"  [OK] {name}: {q_count} questions, {len(pdfs)} PDFs")
    else:
        print(f"  [--] {name}: {status}")

print(f"\nAll data saved to: {OUTPUT_DIR}/")
print(f"  HTML pages: {HTML_DIR}/")
print(f"  PDFs: {PDF_DIR}/")
print(f"  Tests: {TEST_DIR}/")
print(f"  Summary: {summary_path}")
