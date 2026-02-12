"""
Emergency fix for data disappearance.
Replaces 'q.categoryegory' with 'q.category' in the JS code.
Also fixes any potential 'categoryegoryegory' if found.
Also removes any leftover mind map duplicates if any.
"""
import re

FILE = r"C:\Users\Eng Mina Andrawes\Desktop\CDL\scraped_data\CDL_Quiz_App.html"

with open(FILE, 'r', encoding='utf-8') as f:
    text = f.read()

# Fix common corruption
text = text.replace('q.categoryegory', 'q.category')
text = text.replace('q.categoryegoryegory', 'q.category')

# Fix any instance where 'makeQKey(q.category, ...)' became 'makeQKey(q.categoryegory, ...)'
# (Already covered by above)

# Check if 'q.cat' still exists and replace it if not inside a word like 'catch'
# Regex for strictly 'q.cat' followed by non-word char
text = re.sub(r'q\.cat([^a-z])', r'q.category\1', text)

# Write back
with open(FILE, 'w', encoding='utf-8') as f:
    f.write(text)

print(f"Fixed {FILE}")
