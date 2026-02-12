"""
CDL Study - Create comprehensive study documents
Generates a formatted text file and a master JSON with all questions
"""

import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

import os
import json

DECODED_DIR = 'scraped_data/decoded'
OUTPUT_DIR = 'scraped_data'

# Test files in order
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

all_questions = {}
total_count = 0

# ============================================================
# 1. Create formatted study text file
# ============================================================
study_path = os.path.join(OUTPUT_DIR, 'CDL_Study_Guide_Complete.txt')
with open(study_path, 'w', encoding='utf-8') as out:
    out.write("=" * 80 + "\n")
    out.write("       CDL (Commercial Driver's License) - COMPLETE STUDY GUIDE\n")
    out.write("       All Test Questions with Answers\n")
    out.write("=" * 80 + "\n\n")
    out.write("This document contains ALL 766 practice test questions from all 8 CDL\n")
    out.write("test categories with correct answers marked.\n\n")
    out.write("Contents:\n")
    out.write("-" * 40 + "\n")
    
    # Table of contents
    for jfile, name in test_files:
        filepath = os.path.join(DECODED_DIR, jfile)
        if os.path.exists(filepath):
            with open(filepath, 'r', encoding='utf-8') as f:
                data = json.load(f)
            out.write(f"  {name}: {data['total_questions']} questions\n")
    
    out.write("-" * 40 + "\n\n\n")
    
    # Each test section
    for jfile, name in test_files:
        filepath = os.path.join(DECODED_DIR, jfile)
        if not os.path.exists(filepath):
            continue
        
        with open(filepath, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        questions = data['questions']
        total_count += len(questions)
        all_questions[name] = questions
        
        out.write("=" * 80 + "\n")
        out.write(f"  {name.upper()}\n")
        out.write(f"  ({len(questions)} Questions)\n")
        out.write("=" * 80 + "\n\n")
        
        for q in questions:
            num = q['number']
            out.write(f"Q{num}. {q['question']}\n")
            out.write(f"    A) {q['answer_a']}\n")
            out.write(f"    B) {q['answer_b']}\n")
            if q['answer_c']:
                out.write(f"    C) {q['answer_c']}\n")
            out.write(f"    >>> Correct Answer: {q['correct_answer_letter']}\n")
            out.write("\n")
        
        out.write("\n\n")
    
    out.write("=" * 80 + "\n")
    out.write(f"  END OF STUDY GUIDE - Total: {total_count} Questions\n")
    out.write("=" * 80 + "\n")

print(f"Created: {study_path}")

# ============================================================
# 2. Create Answer Key (quick reference)
# ============================================================
key_path = os.path.join(OUTPUT_DIR, 'CDL_Answer_Key.txt')
with open(key_path, 'w', encoding='utf-8') as out:
    out.write("=" * 60 + "\n")
    out.write("  CDL TEST - ANSWER KEY (Quick Reference)\n")
    out.write("=" * 60 + "\n\n")
    
    for name, questions in all_questions.items():
        out.write(f"\n{name} ({len(questions)} questions)\n")
        out.write("-" * 50 + "\n")
        
        # Print in rows of 10
        for i in range(0, len(questions), 10):
            row = questions[i:i+10]
            nums = "  ".join(f"Q{q['number']:>3}" for q in row)
            ans = "    ".join(f"{q['correct_answer_letter']}" for q in row)
            out.write(f"  {nums}\n")
            out.write(f"  {ans}\n\n")

print(f"Created: {key_path}")

# ============================================================
# 3. Create master JSON with all tests
# ============================================================
master_json = {
    'title': 'CDL Complete Study Guide',
    'total_questions': total_count,
    'tests': {}
}

for name, questions in all_questions.items():
    master_json['tests'][name] = {
        'total_questions': len(questions),
        'questions': questions,
    }

master_path = os.path.join(OUTPUT_DIR, 'CDL_All_Questions.json')
with open(master_path, 'w', encoding='utf-8') as f:
    json.dump(master_json, f, indent=2, ensure_ascii=False)

print(f"Created: {master_path}")

# ============================================================
# 4. Print final summary
# ============================================================
print(f"\n{'='*60}")
print("CDL STUDY MATERIALS - COMPLETE")
print(f"{'='*60}")
print(f"\nTotal questions decoded: {total_count}")
print(f"\nFiles created:")
print(f"  1. {study_path}")
print(f"     - Formatted study guide with all questions and answers")
print(f"  2. {key_path}")
print(f"     - Quick reference answer key")
print(f"  3. {master_path}")
print(f"     - Master JSON with all test data")
print(f"\nExisting files:")
print(f"  4. scraped_data/pdfs/Driving_Safely.pdf (336 KB)")
print(f"  5. scraped_data/pdfs/Transporting_Cargo_Safely.pdf (30 KB)")
print(f"  6. scraped_data/decoded/*.json (individual test JSONs)")
print(f"\nBreakdown:")
for name, questions in all_questions.items():
    print(f"  - {name}: {len(questions)} questions")
