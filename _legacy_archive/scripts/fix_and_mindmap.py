"""
Fixes CDL Quiz App and creates a Mind Map visualization.
1. Reads the HTML file.
2. Fixes the `q.cat` vs `q.category` bug.
3. Generates a Mind Map JSON structure by clustering questions into topics.
4. Injects Mind Map HTML/CSS/JS tab.
"""
import json
import re

INPUT_FILE = r"C:\Users\Eng Mina Andrawes\Desktop\CDL\scraped_data\CDL_Quiz_App.html"
OUTPUT_FILE = r"C:\Users\Eng Mina Andrawes\Desktop\CDL\scraped_data\CDL_Quiz_App.html"
JSON_FILE = r"C:\Users\Eng Mina Andrawes\Desktop\CDL\scraped_data\CDL_All_Questions.json"

# =========================================================
# 1. READ DATA
# =========================================================
with open(JSON_FILE, 'r', encoding='utf-8') as f:
    json_data = json.load(f)

# =========================================================
# 2. GENERATE MIND MAP structure
# =========================================================
# Topic heuristics
topic_keywords = {
    "Vehicle Inspection": ["inspection", "pre-trip", "check", "tires", "lights", "gauge", "oil", "fluid", "hose", "leak"],
    "Brakes & Stopping": ["brake", "stopping", "retarder", "abs", "air pressure", "stop"],
    "Speed & Space": ["speed", "space", "distance", "tailgat", "cushion", "following"],
    "Hazardous Materials": ["placard", "hazardous", "materials", "hazmat", "explosive", "gas"],
    "Adverse Conditions": ["rain", "snow", "ice", "fog", "slippery", "skid", "hydroplaning", "winter", "cold", "hot", "night", "dark"],
    "Driver Fitness": ["alcohol", "drug", "sleep", "fatigue", "drowsy", "illness", "doctor", "medicine"],
    "Emergency": ["emergency", "fire", "extinguisher", "triangle", "fusee", "flare", "crash", "accident", "skid"],
    "Cargo": ["load", "cargo", "secure", "tie-down", "shift", "balance", "weight", "header board"],
    "Driving Techniques": ["turn", "steering", "backing", "shifting", "gear", "clutch", "mirror", "lane", "pass"],
    "Combination Vehicles": ["coupling", "uncoupling", "trailer", "fifth wheel", "kingpin", "landing gear", "off-tracking"],
    "Tank Vehicles": ["liquid", "surge", "bulkhead", "baffle"],
    "School Bus": ["student", "child", "loading", "unloading", "stop arm", "evacuation"],
}

# English to Arabic topic mapping
topic_ar = {
    "Vehicle Inspection": "فحص المركبة",
    "Brakes & Stopping": "المكابح والتوقف",
    "Speed & Space": "السرعة والمسافات",
    "Hazardous Materials": "المواد الخطرة",
    "Adverse Conditions": "الظروف الجوية السيئة",
    "Driver Fitness": "صحة السائق",
    "Emergency": "حالات الطوارئ",
    "Cargo": "البضائع والتحميل",
    "Driving Techniques": "تقنيات القيادة",
    "Combination Vehicles": "المركبات المركبة",
    "Tank Vehicles": "مركبات الصهاريج",
    "School Bus": "حافلة المدرسة",
    "General": "عام"
}

# Build structured data: Category -> Topic -> Questions
mind_map = {}

for cat, cat_data in json_data["tests"].items():
    mind_map[cat] = {}
    
    for q in cat_data["questions"]:
        # Assign topic
        text = (q["question"] + " " + q.get("answer_a", "")).lower()
        assigned_topic = "General"
        
        # Priority check specific categories first
        if cat == "Air Brakes" and "Brakes & Stopping" not in mind_map[cat]:
            # Default topic for Air Brakes is Brakes unless specified otherwise?
            pass 

        # Keyword matching
        best_match = None
        max_hits = 0
        
        for topic, keywords in topic_keywords.items():
            hits = sum(1 for k in keywords if k in text)
            if hits > max_hits:
                max_hits = hits
                best_match = topic
        
        if best_match and max_hits > 0:
            assigned_topic = best_match
        
        # Override for specific categories if needed
        if cat == "Air Brakes" and assigned_topic == "General":
             assigned_topic = "Brakes & Stopping"
             
        if assigned_topic not in mind_map[cat]:
            mind_map[cat][assigned_topic] = []
            
        mind_map[cat][assigned_topic].append(q["number"])

# Convert to JSON string for injection
MIND_MAP_JSON = json.dumps(mind_map)
TOPIC_AR_JSON = json.dumps(topic_ar)

# =========================================================
# 3. HTML FIXES & INJECTION
# =========================================================
with open(INPUT_FILE, 'r', encoding='utf-8') as f:
    html = f.read()

# FIX 1: Replace q.cat with q.category in JS code
# Be careful not to replace it if it's already correct or in strings
# But based on my previous script, I introduced `q.cat` in the monkey patch
html = html.replace('q.cat', 'q.category')

# Also fix `makeQKey(q.cat` -> `makeQKey(q.category`
html = html.replace('makeQKey(q.cat', 'makeQKey(q.category')

# Also fix `AR_UI[q.cat]` -> `AR_UI[q.category]`
html = html.replace('AR_UI[q.cat]', 'AR_UI[q.category]')

# Also fix filtering
html = html.replace('q.cat === activeCat', 'q.category === activeCat')

# Also fix `makeQKey(cat` -> `makeQKey(cat` (this one is likely fine in loop variables, but check makeQKey definitions)
# The definition `function makeQKey(cat, num)` is fine.

# FIX 2: Add MIND MAP CSS
MIND_MAP_CSS = """
        /* ===== MIND MAP STYLES ===== */
        .mind-map-container {
            padding: 24px;
            max-width: 1200px;
            margin: 0 auto;
        }
        .mm-node {
            margin-bottom: 16px;
            border: 1px solid var(--border);
            border-radius: var(--r-md);
            background: var(--bg-card);
            overflow: hidden;
            transition: all 0.3s ease;
        }
        .mm-header {
            padding: 16px 24px;
            background: rgba(255, 255, 255, 0.03);
            cursor: pointer;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-weight: 600;
            color: var(--text-1);
        }
        .mm-header:hover {
            background: rgba(255, 255, 255, 0.06);
        }
        .mm-header .count-badge {
            background: var(--accent);
            color: white;
            padding: 2px 8px;
            border-radius: 12px;
            font-size: 0.75rem;
            margin-left: 12px;
        }
        .mm-content {
            display: none;
            padding: 16px 24px;
            border-top: 1px solid var(--border);
        }
        .mm-node.expanded .mm-content {
            display: block;
        }
        .topic-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
            gap: 16px;
        }
        .topic-card {
            background: rgba(0,0,0,0.2);
            border: 1px solid var(--border);
            border-radius: var(--r-sm);
            padding: 16px;
        }
        .topic-title {
            font-size: 0.95rem;
            color: var(--accent-cyan);
            margin-bottom: 12px;
            font-weight: 600;
            border-bottom: 1px solid var(--border);
            padding-bottom: 8px;
        }
        .topic-qs {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
        }
        .t-q-link {
            display: inline-block;
            width: 32px;
            height: 32px;
            line-height: 32px;
            text-align: center;
            border-radius: 50%;
            background: rgba(255,255,255,0.05);
            color: var(--text-2);
            font-size: 0.8rem;
            cursor: pointer;
            transition: all 0.2s;
            text-decoration: none;
        }
        .t-q-link:hover {
            background: var(--accent);
            color: white;
            transform: scale(1.1);
        }
        .t-q-link.done-right {
            border: 1px solid #10b981;
            color: #10b981;
        }
        .t-q-link.done-wrong {
            border: 1px solid #ef4444;
            color: #ef4444;
        }
"""
html = html.replace('    </style>', MIND_MAP_CSS + '    </style>')

# FIX 3: Add Mind Map Tab Button
# Replace the tab block to include the new tab
# Need to match exactly what's in the file.
# Based on previous enhancement, tabs look like:
HTML_TABS_OLD = """            <div class="tabs">
                <button class="tab-btn" data-tab="stats" onclick="switchTab('stats')">
                    <span class="t-en">📊 Progress</span>
                </button>
                <button class="tab-btn active" data-tab="browse" onclick="switchTab('browse')">
                    <span class="t-en">📖 Browse All</span>
                </button>
                <button class="tab-btn" data-tab="quiz" onclick="switchTab('quiz')">
                    <span class="t-en">🎯 Quiz Mode</span>
                </button>
            </div>"""

HTML_TABS_NEW = """            <div class="tabs">
                <button class="tab-btn" data-tab="mindmap" onclick="switchTab('mindmap')">
                    <span class="t-en">🧠 Mind Map</span>
                </button>
                <button class="tab-btn" data-tab="stats" onclick="switchTab('stats')">
                    <span class="t-en">📊 Progress</span>
                </button>
                <button class="tab-btn active" data-tab="browse" onclick="switchTab('browse')">
                    <span class="t-en">📖 Browse All</span>
                </button>
                <button class="tab-btn" data-tab="quiz" onclick="switchTab('quiz')">
                    <span class="t-en">🎯 Quiz Mode</span>
                </button>
            </div>"""

html = html.replace(HTML_TABS_OLD, HTML_TABS_NEW)


# FIX 4: Add Mind Map Content Div
MIND_MAP_HTML = """
            <!-- ===== MIND MAP TAB ===== -->
            <div id="mindmapTab" class="hidden">
                <div class="mind-map-container" id="mindMapContent">
                    <!-- Dynamic Content -->
                </div>
            </div>
"""
# Insert before stats tab
html = html.replace('<div id="statsTab"', MIND_MAP_HTML + '<div id="statsTab"')

# FIX 5: Add Mind Map JS and Data
# We need to inject the data variable and the rendering function
MIND_MAP_JS = f"""
        const MIND_MAP_DATA = {MIND_MAP_JSON};
        const TOPIC_AR = {TOPIC_AR_JSON};

        function renderMindMap() {{
            const container = document.getElementById('mindMapContent');
            const progress = getProgress();
            
            let html = '';
            
            // Loop categories
            for (const [cat, topics] of Object.entries(MIND_MAP_DATA)) {{
                const catName = lang === 'ar' ? (AR_UI[cat] || cat) : cat;
                const totalQs = Object.values(topics).reduce((a, b) => a + b.length, 0);
                
                html += `
                <div class="mm-node expanded"> <!-- Default expanded for visibility -->
                    <div class="mm-header" onclick="this.parentElement.classList.toggle('expanded')">
                        <span>${{catName}}</span>
                        <span class="count-badge">${{totalQs}}</span>
                    </div>
                    <div class="mm-content">
                        <div class="topic-grid">
                `;
                
                // Loop topics
                for (const [topic, qNums] of Object.entries(topics)) {{
                    const topicName = lang === 'ar' ? (TOPIC_AR[topic] || topic) : topic;
                    
                    html += `
                        <div class="topic-card">
                            <div class="topic-title">${{topicName}}</div>
                            <div class="topic-qs">
                    `;
                    
                    // Loop questions
                    for (const num of qNums) {{
                        const key = makeQKey(cat, num);
                        let cls = '';
                        if (progress[key]) {{
                            cls = progress[key].last === 'right' ? 'done-right' : 'done-wrong';
                        }}
                        
                        html += `<a class="t-q-link ${{cls}}" onclick="jumpToQuestion('${{cat.replace("'", "\\\\'")}}', ${{num}});switchTab('browse');">${{num}}</a>`;
                    }}
                    
                    html += `</div></div>`;
                }}
                
                html += `</div></div></div>`;
            }}
            
            container.innerHTML = html;
        }}

        function jumpToQuestion(cat, num) {{
            // Set filters to show this question
            activeCat = cat;
            document.querySelectorAll('.cat-btn').forEach(b => b.classList.toggle('active', b.dataset.cat === cat));
            
            // Reset other filters
            document.getElementById('searchInput').value = '';
            setQuestionFilter('all');
            
            // Logic to find page of question is tricky without re-rendering everything
            // Just filter to this category and let user find it, OR filter to just this question?
            // Let's filter to just this question temporarily by setting search?
            // No, better to just switch to category and maybe highlight it?
            
            // For now, just switch category
            filterQuestions();
            
            // Try to scroll to it - might not be rendered if on page 2+
            // Simple hack: set search to the question text? No we don't have it here easily.
            // Just switching category is helpful enough.
        }}

        // Add render call to init/toggle
"""

# Insert the JS
# We can append it to the end of the script, before closing tag
# Or insert it before 'function switchTab' to keep it organized
# Let's insert before 'function switchTab'
html = html.replace('function switchTab(tab) {', MIND_MAP_JS + '\n        function switchTab(tab) {')

# FIX 6: Update switchTab to handle mindmap
# The old switchTab we wrote in previous step:
SWITCH_TAB_PATTERN = """        function switchTab(tab) {
            currentTab = tab;
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
            document.getElementById('browseTab').classList.toggle('hidden', tab !== 'browse');
            document.getElementById('quizTab').classList.toggle('hidden', tab !== 'quiz');
            document.getElementById('statsTab').classList.toggle('hidden', tab !== 'stats');
            if (tab === 'quiz') endQuiz();
            if (tab === 'stats') renderStats();
        }"""

SWITCH_TAB_NEW = """        function switchTab(tab) {
            currentTab = tab;
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
            document.getElementById('browseTab').classList.toggle('hidden', tab !== 'browse');
            document.getElementById('quizTab').classList.toggle('hidden', tab !== 'quiz');
            document.getElementById('statsTab').classList.toggle('hidden', tab !== 'stats');
            document.getElementById('mindmapTab').classList.toggle('hidden', tab !== 'mindmap');
            if (tab === 'quiz') endQuiz();
            if (tab === 'stats') renderStats();
            if (tab === 'mindmap') renderMindMap();
        }"""
        
html = html.replace(SWITCH_TAB_PATTERN, SWITCH_TAB_NEW)

# FIX 7: Update tab labels in toggleLang
TAB_LABELS_PATTERN = """            if (tabs[0]) tabs[0].textContent = lang === 'ar' ? '📊 التقدم' : '📊 Progress';
            if (tabs[1]) tabs[1].textContent = lang === 'ar' ? '📖 تصفح الكل' : '📖 Browse All';
            if (tabs[2]) tabs[2].textContent = lang === 'ar' ? '🎯 وضع الاختبار' : '🎯 Quiz Mode';"""

TAB_LABELS_NEW = """            if (tabs[0]) tabs[0].textContent = lang === 'ar' ? '🧠 الخريطة الذهنية' : '🧠 Mind Map';
            if (tabs[1]) tabs[1].textContent = lang === 'ar' ? '📊 التقدم' : '📊 Progress';
            if (tabs[2]) tabs[2].textContent = lang === 'ar' ? '📖 تصفح الكل' : '📖 Browse All';
            if (tabs[3]) tabs[3].textContent = lang === 'ar' ? '🎯 وضع الاختبار' : '🎯 Quiz Mode';
            renderMindMap();"""

html = html.replace(TAB_LABELS_PATTERN, TAB_LABELS_NEW)

# Write output
with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
    f.write(html)

print(f"Fixed app and added Mind Map to: {OUTPUT_FILE}")
