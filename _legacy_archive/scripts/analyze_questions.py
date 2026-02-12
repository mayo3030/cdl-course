"""
CDL - Analyze all questions: count, find duplicates, and prepare data for web app
"""
import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

import json, os
from collections import Counter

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

all_questions = []
by_category = {}

print("=" * 70)
print("CDL QUESTION ANALYSIS")
print("=" * 70)

# Load all questions
for jfile, name in test_files:
    filepath = os.path.join(DECODED_DIR, jfile)
    if not os.path.exists(filepath):
        continue
    with open(filepath, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    questions = data['questions']
    by_category[name] = questions
    for q in questions:
        q['category'] = name
        all_questions.append(q)
    
    print(f"  {name}: {len(questions)} questions")

print(f"\n  TOTAL: {len(all_questions)} questions")

# ===== DUPLICATE ANALYSIS =====
print(f"\n{'=' * 70}")
print("DUPLICATE ANALYSIS")
print("=" * 70)

# Method 1: Exact match on question text
question_texts = [q['question'].strip().lower() for q in all_questions]
text_counts = Counter(question_texts)
exact_dupes = {text: count for text, count in text_counts.items() if count > 1}

print(f"\nExact duplicates found: {len(exact_dupes)}")
for text, count in sorted(exact_dupes.items(), key=lambda x: -x[1]):
    # Find which categories they're in
    cats = []
    for q in all_questions:
        if q['question'].strip().lower() == text:
            cats.append(q['category'])
    print(f"\n  [{count}x] \"{text[:120]}...\"" if len(text) > 120 else f"\n  [{count}x] \"{text}\"")
    print(f"       Categories: {', '.join(cats)}")

# Method 2: Similar questions (first 50 chars match)
print(f"\n{'=' * 70}")
print("SIMILAR QUESTIONS (first 50 chars match)")
print("=" * 70)

short_texts = [q['question'].strip().lower()[:50] for q in all_questions]
short_counts = Counter(short_texts)
similar = {text: count for text, count in short_counts.items() if count > 1}

# Only show ones that aren't already exact dupes
new_similar = 0
for text, count in sorted(similar.items(), key=lambda x: -x[1]):
    # Check if all matching are exact dupes
    matching = [q for q in all_questions if q['question'].strip().lower()[:50] == text]
    full_texts = set(q['question'].strip().lower() for q in matching)
    if len(full_texts) > 1:  # Different full texts but similar start
        new_similar += 1
        print(f"\n  Similar group ({count} questions starting with \"{text}...\"):")
        for q in matching:
            print(f"    - [{q['category']}] {q['question'][:150]}")

if new_similar == 0:
    print("  No additional similar questions found beyond exact duplicates.")

# Unique question count
unique_texts = set(q['question'].strip().lower() for q in all_questions)
print(f"\n{'=' * 70}")
print("FINAL COUNTS")
print("=" * 70)
print(f"  Total questions: {len(all_questions)}")
print(f"  Unique questions: {len(unique_texts)}")
print(f"  Exact duplicates: {len(all_questions) - len(unique_texts)}")
print(f"  Duplicate groups: {len(exact_dupes)}")

# Save analysis
analysis = {
    'total_questions': len(all_questions),
    'unique_questions': len(unique_texts),
    'duplicate_count': len(all_questions) - len(unique_texts),
    'by_category': {name: len(qs) for name, qs in by_category.items()},
    'duplicates': []
}

for text, count in exact_dupes.items():
    matching = [q for q in all_questions if q['question'].strip().lower() == text]
    analysis['duplicates'].append({
        'question': matching[0]['question'],
        'count': count,
        'categories': [q['category'] for q in matching]
    })

with open('scraped_data/question_analysis.json', 'w', encoding='utf-8') as f:
    json.dump(analysis, f, indent=2, ensure_ascii=False)

print(f"\n  Analysis saved to: scraped_data/question_analysis.json")
