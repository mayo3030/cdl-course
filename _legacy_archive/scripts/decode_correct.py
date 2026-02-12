"""
CDL Study - CORRECT decoder using the actual dc() function from root script.js
"""

import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

import os
import json
import re

# From the root script.js - the ACTUAL decoding logic:
# 
# function dc(s){
#   var sTmp, strOut="", k, L=sKays.length, d=L-1;
#   for(var i=0; i<s.length; i++){
#     sTmp = s.substr(i,1);
#     for(var n=0; n<L; n++){
#       if(sTmp == aA2[n]){
#         k = (n - (i+d)%d + d) % d;
#         if(aA1[d-k] == "`"){ strOut = strOut + '"'; }
#         else { strOut = strOut + "" + aA1[d-k]; }
#         break;
#       }
#     }
#     // if char not found in aA2, it's skipped (not appended)
#   }
#   return strOut;
# }
#
# Key setup:
# aA1 = sKays.split("")  where sKays = original key
# sKays = "@JxK,3qHw(y_u5TmYh;UI60-]io)}pOPa*s!dj4LZkl%zcAer+vNb{#nQWE?RtSDF:fC89V[BM.g$1GX27"
# aA2 = sKays.split("")  (the SECOND sKays)

# Original sKays (becomes aA1)
original_sKays = "@qwertyuiopasdfghjklzxcvbnmQWERTYUIOPASDFGHJKLZXCVBNM.,?:;'( )/+!#$%1234567890-`*_"
aA1 = list(original_sKays)

# Second sKays (becomes aA2)
second_sKays = "@JxK,3qHw(y_u5TmYh;UI60-]io)}pOPa*s!dj4LZkl%zcAer+vNb{#nQWE?RtSDF:fC89V[BM.g$1GX27"
aA2 = list(second_sKays)

L = len(original_sKays)  # should be 82
d = L - 1  # 81

print(f"aA1 length: {len(aA1)}")
print(f"aA2 length: {len(aA2)}")
print(f"L: {L}, d: {d}")

def dc(s):
    """Python implementation of the JavaScript dc() function"""
    strOut = ""
    for i in range(len(s)):
        sTmp = s[i]
        found = False
        for n in range(L):
            if sTmp == aA2[n]:
                k = (n - (i + d) % d + d) % d
                idx = d - k
                if aA1[idx] == '`':
                    strOut += '"'
                else:
                    strOut += aA1[idx]
                found = True
                break
        if not found:
            # Character not in aA2, skip it (per the JS logic)
            # Actually, in JS if not found it just doesn't add anything
            # But for safety, let's keep the original char
            strOut += sTmp
    return strOut

# Test with a small sample
print("\n=== Testing decoder ===")

# Read gk_.js
with open('scraped_data/js/gk_.js', 'r', encoding='utf-8') as f:
    content = f.read()

match = re.search(r"var\s+strData\s*=\s*'([^']+)'", content)
encoded_data = match.group(1)

# Parse the delimiters
dl1 = '~'
dl2 = '|'

# Split by record delimiter
records = encoded_data.split(dl1)
print(f"Total records: {len(records)}")

# Try first record
if records:
    first_record = records[0]
    fields = first_record.split(dl2)
    print(f"\nFirst record has {len(fields)} fields:")
    
    for j, field in enumerate(fields):
        decoded = dc(field)
        print(f"  Field {j}: {decoded[:200]}")

# Now decode ALL test data files
print(f"\n\n{'='*60}")
print("DECODING ALL TESTS")
print(f"{'='*60}")

test_files = {
    'gk_.js': 'General Knowledge',
    'ab_.js': 'Air Brakes',
    'cv_.js': 'Combination Vehicles',
    'tp_.js': 'Transporting Passengers',
    'hm_.js': 'Hazardous Materials',
    'tv_.js': 'Tank Vehicles',
    'db_.js': 'Double Triple',
    'sb_.js': 'School Bus',
}

OUTPUT_DIR = 'scraped_data/decoded'
os.makedirs(OUTPUT_DIR, exist_ok=True)

all_tests = {}

for js_file, test_name in test_files.items():
    filepath = os.path.join('scraped_data/js', js_file)
    if not os.path.exists(filepath):
        continue
    
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    if content.strip().startswith('<HTML') or content.strip().startswith('<!'):
        print(f"\n{test_name}: SKIP (HTML redirect)")
        continue
    
    match = re.search(r"var\s+strData\s*=\s*'([^']+)'", content)
    if not match:
        continue
    
    encoded_data = match.group(1)
    records = encoded_data.split(dl1)
    
    questions = []
    for record in records:
        if not record.strip():
            continue
        fields = record.split(dl2)
        if len(fields) >= 5:
            correct_map = {'1': 'A', '2': 'B', '3': 'C'}
            q = {
                'number': len(questions) + 1,
                'question': dc(fields[0]),
                'answer_a': dc(fields[1]),
                'answer_b': dc(fields[2]),
                'answer_c': dc(fields[3]),
                'correct_answer_num': fields[4].strip(),
                'correct_answer_letter': correct_map.get(fields[4].strip(), fields[4].strip()),
            }
            questions.append(q)
    
    print(f"\n{'='*60}")
    print(f"{test_name}: {len(questions)} questions")
    print(f"{'='*60}")
    
    # Show first 3 questions
    for q in questions[:3]:
        print(f"\n  Q{q['number']}: {q['question']}")
        print(f"    A) {q['answer_a']}")
        print(f"    B) {q['answer_b']}")
        print(f"    C) {q['answer_c']}")
        print(f"    Correct: {q['correct_answer_letter']}")
    
    # Save JSON
    json_path = os.path.join(OUTPUT_DIR, f'{js_file.replace(".js", ".json")}')
    with open(json_path, 'w', encoding='utf-8') as f:
        json.dump({
            'test_name': test_name,
            'total_questions': len(questions),
            'questions': questions,
        }, f, indent=2, ensure_ascii=False)
    print(f"  Saved: {json_path}")
    
    all_tests[test_name] = {
        'file': js_file,
        'total_questions': len(questions),
    }

# Summary
summary_path = os.path.join(OUTPUT_DIR, 'all_tests_summary.json')
with open(summary_path, 'w', encoding='utf-8') as f:
    json.dump(all_tests, f, indent=2, ensure_ascii=False)

print(f"\n\n{'='*60}")
print("FINAL SUMMARY")
print(f"{'='*60}")
total = 0
for name, data in all_tests.items():
    total += data['total_questions']
    print(f"  {name}: {data['total_questions']} questions")
print(f"\n  TOTAL: {total} questions")
print(f"  Output: {OUTPUT_DIR}/")
