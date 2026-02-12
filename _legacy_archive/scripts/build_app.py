"""
Build the CDL Quiz web app - embeds question data into the HTML template
"""
import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
import json, os

DECODED_DIR = 'scraped_data/decoded'
test_files = [
    ('gk_.json', 'General Knowledge'),
    ('ab_.json', 'Air Brakes'),
    ('cv_.json', 'Combination Vehicles'),
    ('tp_.json', 'Transporting Passengers'),
    ('hm_.json', 'Hazardous Materials'),
    ('tv_.json', 'Tank Vehicles'),
    ('db_.json', 'Double Triple'),
    ('sb_.json', 'School Bus'),
]

# Load data
js_data = {}
total = 0
for jfile, name in test_files:
    filepath = os.path.join(DECODED_DIR, jfile)
    if not os.path.exists(filepath):
        continue
    with open(filepath, 'r', encoding='utf-8') as f:
        data = json.load(f)
    js_data[name] = {
        'total_questions': data['total_questions'],
        'questions': data['questions']
    }
    total += data['total_questions']
    print(f"  {name}: {data['total_questions']} questions")

print(f"  TOTAL: {total}")

# Embed into HTML
data_json = json.dumps(js_data, ensure_ascii=False)

with open('scraped_data/CDL_Quiz.html', 'r', encoding='utf-8') as f:
    html = f.read()

html = html.replace('QUIZ_DATA_PLACEHOLDER', data_json)

output_path = os.path.join('scraped_data', 'CDL_Quiz_App.html')
with open(output_path, 'w', encoding='utf-8') as f:
    f.write(html)

size_kb = os.path.getsize(output_path) / 1024
print(f"\n  Built: {output_path} ({size_kb:.0f} KB)")
print(f"  Open this file in your browser to use the app!")
