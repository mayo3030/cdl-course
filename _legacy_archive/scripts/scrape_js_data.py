"""
CDL Study - Scrape JavaScript Test Data Files
The test questions are stored in JS files loaded by the test page.
"""

import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

import requests
from bs4 import BeautifulSoup
import re
import os
import json
import time

# Session setup
session = requests.Session()
session.headers.update({
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Accept': '*/*',
    'Accept-Language': 'en-US,en;q=0.5',
    'Accept-Encoding': 'gzip, deflate, br',
    'Connection': 'keep-alive',
    'Referer': 'https://cdlstudy.com/',
})

BASE_URL = 'https://cdlstudy.com'
OUTPUT_DIR = 'scraped_data'
JS_DIR = os.path.join(OUTPUT_DIR, 'js')
os.makedirs(JS_DIR, exist_ok=True)

# Login first for test 1
print("Step 1: Logging in...")
login_page = session.get(f'{BASE_URL}/LogIn.php?testid=1', timeout=15)
soup = BeautifulSoup(login_page.text, 'lxml')
form = soup.find('form', {'name': 'frm1'})
tt = form.find('input', {'name': 'tt'}).get('value', '')

session.headers['Referer'] = f'{BASE_URL}/LogIn.php?testid=1'
resp = session.post(f'{BASE_URL}/mm_acnt.php', data={
    'mm_name': 'MINA',
    'mm_pw': 'H782726',
    'TestNmbr': '1',
    'tt': tt,
}, timeout=15)

if 'Log Off' in resp.text or 'logoff' in resp.text.lower():
    print("  Login successful!")
else:
    print("  Login may have failed")

# Extract the test page URL
soup2 = BeautifulSoup(resp.text, 'lxml')
online_link = soup2.find('a', id='online')
test_url = online_link.get('href', '') if online_link else ''
print(f"  Online test URL: {test_url}")

# Step 2: Access the test page to get JS file references
if test_url:
    full_test_url = f'{BASE_URL}/{test_url.lstrip("/")}'
    session.headers['Referer'] = f'{BASE_URL}/mm_acnt.php'
    test_page = session.get(full_test_url, timeout=15)
    
    # Find all JS script sources
    soup3 = BeautifulSoup(test_page.text, 'lxml')
    scripts = soup3.find_all('script', src=True)
    
    print(f"\nStep 2: JS files referenced in test page:")
    js_files = []
    for script in scripts:
        src = script.get('src', '')
        print(f"  {src}")
        js_files.append(src)

# Step 3: Download all JS files
print(f"\nStep 3: Downloading JS files...")
for js_file in js_files:
    if not js_file.startswith('http'):
        js_url = f'{BASE_URL}/{js_file.lstrip("/")}'
    else:
        js_url = js_file
    
    print(f"\n  Fetching: {js_url}")
    session.headers['Referer'] = full_test_url
    js_resp = session.get(js_url, timeout=15)
    print(f"  Status: {js_resp.status_code}, Length: {len(js_resp.text)}")
    
    # Save
    js_filename = js_file.split('/')[-1]
    js_path = os.path.join(JS_DIR, js_filename)
    with open(js_path, 'w', encoding='utf-8') as f:
        f.write(js_resp.text)
    print(f"  Saved: {js_path}")
    
    # Show first 500 chars
    print(f"  Preview: {js_resp.text[:500]}")

# Step 4: Try to also get other test JS files (they might follow a naming pattern)
# gk_ = General Knowledge, ab_ = Air Brakes, cv_ = Combination Vehicles, etc.
# Based on the abbreviations from buy_test.php: gk, ab, cv, tp, hm, tv, db, sb
print(f"\nStep 4: Trying to fetch ALL test data JS files...")
js_prefixes = {
    'gk': 'General Knowledge',
    'ab': 'Air Brakes', 
    'cv': 'Combination Vehicles',
    'tp': 'Transporting Passengers',
    'hm': 'Hazardous Materials',
    'tv': 'Tank Vehicles',
    'db': 'Double Triple',
    'sb': 'School Bus',
    'tt': 'Tractor Trailer Pre-Trip',
    'st': 'Straight Truck Pre-Trip',
    'bp': 'School Bus Pre-Trip',
}

for prefix, name in js_prefixes.items():
    js_url = f'{BASE_URL}/js1/{prefix}_.js'
    session.headers['Referer'] = full_test_url
    
    try:
        js_resp = session.get(js_url, timeout=10)
        print(f"\n  {prefix}_.js ({name}): status={js_resp.status_code}, length={len(js_resp.text)}")
        
        if js_resp.status_code == 200 and len(js_resp.text) > 100:
            js_path = os.path.join(JS_DIR, f'{prefix}_.js')
            with open(js_path, 'w', encoding='utf-8') as f:
                f.write(js_resp.text)
            print(f"  Saved: {js_path}")
            print(f"  Preview: {js_resp.text[:300]}")
        else:
            print(f"  Not available or empty")
    except Exception as e:
        print(f"  Error: {e}")
    
    time.sleep(0.3)

# Step 5: Also download the main script.js
print(f"\nStep 5: Downloading script.js (test engine)...")
script_resp = session.get(f'{BASE_URL}/js1/script.js', timeout=15)
if script_resp.status_code == 200:
    script_path = os.path.join(JS_DIR, 'script.js')
    with open(script_path, 'w', encoding='utf-8') as f:
        f.write(script_resp.text)
    print(f"  Saved: {script_path} ({len(script_resp.text)} bytes)")
    
# Also check the download page
print(f"\nStep 6: Checking download page...")
download_url = f'{BASE_URL}/download.php?id={test_url.split("id=")[1]}'
dl_resp = session.get(download_url, timeout=15)
print(f"  Status: {dl_resp.status_code}, Length: {len(dl_resp.text)}")
print(f"  Content-Type: {dl_resp.headers.get('Content-Type', 'unknown')}")

if 'text/html' in dl_resp.headers.get('Content-Type', ''):
    dl_path = os.path.join(OUTPUT_DIR, 'tests', 'download_page.html')
    with open(dl_path, 'w', encoding='utf-8') as f:
        f.write(dl_resp.text)
    print(f"  Saved: {dl_path}")
    print(f"  Content: {dl_resp.text[:500]}")
    
    # Look for actual download links
    soup_dl = BeautifulSoup(dl_resp.text, 'lxml')
    for a in soup_dl.find_all('a'):
        href = a.get('href', '')
        text = a.get_text(strip=True)
        if href:
            print(f"    [{text}] -> {href}")
else:
    # Binary download
    dl_path = os.path.join(OUTPUT_DIR, 'tests', 'General_Knowledge_test.zip')
    with open(dl_path, 'wb') as f:
        f.write(dl_resp.content)
    print(f"  Saved binary: {dl_path} ({len(dl_resp.content)} bytes)")

print("\nDone!")
