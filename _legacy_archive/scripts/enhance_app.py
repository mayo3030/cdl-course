"""
Enhance CDL Quiz App with:
1. localStorage progress tracking (saves right/wrong per question)
2. Stats Dashboard with per-category progress bars
3. Bookmark/Flag difficult questions
4. "Review Wrong" quiz mode
5. Reset progress button
"""
import re

INPUT_FILE = r"C:\Users\Eng Mina Andrawes\Desktop\CDL\scraped_data\CDL_Quiz_App.html"
OUTPUT_FILE = r"C:\Users\Eng Mina Andrawes\Desktop\CDL\scraped_data\CDL_Quiz_App.html"

with open(INPUT_FILE, 'r', encoding='utf-8') as f:
    html = f.read()

# ============================================================
# 1. Add new CSS for stats dashboard, bookmarks, progress bars
# ============================================================
NEW_CSS = """
        /* ===== STATS DASHBOARD ===== */
        .stats-dashboard {
            background: var(--bg-card);
            border: 1px solid var(--border);
            border-radius: var(--r-md);
            padding: 24px;
            margin-bottom: 24px;
        }
        .stats-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
        }
        .stats-header h3 {
            font-size: 1.2rem;
            color: var(--text-1);
            margin: 0;
        }
        .stats-overall {
            display: flex;
            gap: 24px;
            margin-bottom: 20px;
            flex-wrap: wrap;
        }
        .stat-card {
            background: rgba(99, 102, 241, 0.1);
            border: 1px solid rgba(99, 102, 241, 0.2);
            border-radius: var(--r-sm);
            padding: 16px 20px;
            text-align: center;
            flex: 1;
            min-width: 120px;
        }
        .stat-card .stat-num {
            font-size: 1.8rem;
            font-weight: 700;
            color: var(--accent);
            display: block;
        }
        .stat-card .stat-label {
            font-size: 0.8rem;
            color: var(--text-2);
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .cat-progress-list {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
            gap: 12px;
        }
        .cat-progress-item {
            background: rgba(255,255,255,0.03);
            border-radius: var(--r-xs);
            padding: 12px 16px;
        }
        .cat-progress-item .cp-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 8px;
        }
        .cat-progress-item .cp-name {
            font-size: 0.85rem;
            color: var(--text-1);
            font-weight: 500;
        }
        .cat-progress-item .cp-pct {
            font-size: 0.8rem;
            color: var(--accent);
            font-weight: 600;
        }
        .progress-bar {
            height: 6px;
            background: rgba(255,255,255,0.08);
            border-radius: 3px;
            overflow: hidden;
        }
        .progress-bar .fill {
            height: 100%;
            border-radius: 3px;
            transition: width 0.5s ease;
        }
        .progress-bar .fill.green { background: linear-gradient(90deg, #10b981, #34d399); }
        .progress-bar .fill.red { background: linear-gradient(90deg, #ef4444, #f87171); }

        /* ===== BOOKMARK BUTTON ===== */
        .bookmark-btn {
            background: none;
            border: none;
            font-size: 1.3rem;
            cursor: pointer;
            padding: 4px 8px;
            transition: transform 0.2s;
            filter: grayscale(1) opacity(0.4);
        }
        .bookmark-btn.active {
            filter: none;
            transform: scale(1.2);
        }
        .bookmark-btn:hover {
            transform: scale(1.15);
        }

        /* ===== RESET BUTTON ===== */
        .reset-btn {
            background: rgba(239, 68, 68, 0.15);
            border: 1px solid rgba(239, 68, 68, 0.3);
            color: #f87171;
            padding: 8px 16px;
            border-radius: var(--r-xs);
            cursor: pointer;
            font-size: 0.8rem;
            font-family: inherit;
            transition: all 0.25s;
        }
        .reset-btn:hover {
            background: rgba(239, 68, 68, 0.25);
        }

        /* ===== FILTER PILLS for bookmarked ===== */
        .filter-pills {
            display: flex;
            gap: 8px;
            margin-bottom: 12px;
            flex-wrap: wrap;
        }
        .filter-pill {
            background: var(--bg-card);
            border: 1px solid var(--border);
            border-radius: 20px;
            padding: 6px 14px;
            font-size: 0.8rem;
            color: var(--text-2);
            cursor: pointer;
            font-family: inherit;
            transition: all 0.25s;
        }
        .filter-pill.active {
            background: var(--accent);
            color: white;
            border-color: var(--accent);
        }
        .filter-pill:hover {
            border-color: var(--accent);
        }

        /* Quiz mode pill for review wrong */
        .pill.review-wrong {
            background: rgba(239, 68, 68, 0.15);
            border-color: rgba(239, 68, 68, 0.3);
            color: #f87171;
        }
        .pill.review-wrong.active {
            background: #ef4444;
            color: white;
        }
        .pill.review-bookmarks {
            background: rgba(251, 191, 36, 0.15);
            border-color: rgba(251, 191, 36, 0.3);
            color: #fbbf24;
        }
        .pill.review-bookmarks.active {
            background: #f59e0b;
            color: white;
        }
"""

# Insert before the closing </style> tag
html = html.replace('    </style>', NEW_CSS + '    </style>')

# ============================================================
# 2. Add Stats Dashboard tab + filter pills
# ============================================================

# Add a new tab button for "📊 Stats"
old_tabs = """            <div class="tabs">
                <button class="tab-btn active" data-tab="browse" onclick="switchTab('browse')">
                    <span class="t-en">📖 Browse All</span>
                </button>
                <button class="tab-btn" data-tab="quiz" onclick="switchTab('quiz')">
                    <span class="t-en">🎯 Quiz Mode</span>
                </button>
            </div>"""

new_tabs = """            <div class="tabs">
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

html = html.replace(old_tabs, new_tabs)

# Add stats dashboard div before the browse tab
stats_html = """
            <!-- ===== STATS TAB ===== -->
            <div id="statsTab" class="hidden">
                <div class="stats-dashboard">
                    <div class="stats-header">
                        <h3 id="statsTitle">📊 Your Study Progress</h3>
                        <button class="reset-btn" onclick="resetProgress()">🗑️ Reset All Progress</button>
                    </div>
                    <div class="stats-overall" id="statsOverall"></div>
                    <h4 style="color: var(--text-1); margin: 16px 0 12px; font-size: 0.95rem;" id="catProgressTitle">Progress by Category</h4>
                    <div class="cat-progress-list" id="catProgressList"></div>
                </div>
            </div>

"""
html = html.replace('            <!-- ===== BROWSE TAB ===== -->', stats_html + '            <!-- ===== BROWSE TAB ===== -->')

# Add filter pills in browse tab after search
old_browse_controls = """                <div class="view-controls">
                    <input type="text" class="search-box" id="searchInput" placeholder="Search questions..."
                        oninput="filterQuestions()">"""
new_browse_controls = """                <div class="view-controls">
                    <input type="text" class="search-box" id="searchInput" placeholder="Search questions..."
                        oninput="filterQuestions()">
                    <div class="filter-pills">
                        <button class="filter-pill active" onclick="setQuestionFilter('all')" data-filter="all">All</button>
                        <button class="filter-pill" onclick="setQuestionFilter('bookmarked')" data-filter="bookmarked">⭐ Bookmarked</button>
                        <button class="filter-pill" onclick="setQuestionFilter('wrong')" data-filter="wrong">❌ Got Wrong</button>
                        <button class="filter-pill" onclick="setQuestionFilter('unanswered')" data-filter="unanswered">❓ Not Attempted</button>
                    </div>"""
html = html.replace(old_browse_controls, new_browse_controls)

# Add extra quiz mode pills for "Review Wrong" and "Review Bookmarked"
old_quiz_pills = """data-m="exam">Exam (50Q)</button>"""
new_quiz_pills = """data-m="exam">Exam (50Q)</button>
                        <button class="pill review-wrong" data-m="wrong" onclick="selectQuizMode('wrong')">❌ Review Wrong</button>
                        <button class="pill review-bookmarks" data-m="bookmarked" onclick="selectQuizMode('bookmarked')">⭐ Bookmarked</button>"""
html = html.replace(old_quiz_pills, new_quiz_pills)


# ============================================================
# 3. Add JavaScript for localStorage, stats, bookmarks
# ============================================================

NEW_JS = """
        // ========================================
        // LOCALSTORAGE PROGRESS TRACKING
        // ========================================
        const STORAGE_KEY = 'cdl_quiz_progress';
        const BOOKMARK_KEY = 'cdl_bookmarks';
        let questionFilter = 'all';

        function getProgress() {
            try {
                return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
            } catch { return {}; }
        }

        function saveProgress(progress) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
        }

        function getBookmarks() {
            try {
                return JSON.parse(localStorage.getItem(BOOKMARK_KEY)) || {};
            } catch { return {}; }
        }

        function saveBookmarks(bm) {
            localStorage.setItem(BOOKMARK_KEY, JSON.stringify(bm));
        }

        function makeQKey(cat, num) {
            return cat + '::' + num;
        }

        function recordAnswer(cat, num, isCorrect) {
            const progress = getProgress();
            const key = makeQKey(cat, num);
            if (!progress[key]) progress[key] = { right: 0, wrong: 0, last: null };
            if (isCorrect) {
                progress[key].right++;
            } else {
                progress[key].wrong++;
            }
            progress[key].last = isCorrect ? 'right' : 'wrong';
            saveProgress(progress);
        }

        function toggleBookmark(cat, num) {
            const bm = getBookmarks();
            const key = makeQKey(cat, num);
            if (bm[key]) {
                delete bm[key];
            } else {
                bm[key] = true;
            }
            saveBookmarks(bm);
            renderQuestions();
            renderStats();
        }

        function isBookmarked(cat, num) {
            return !!getBookmarks()[makeQKey(cat, num)];
        }

        function resetProgress() {
            if (confirm(lang === 'ar' ? 'هل أنت متأكد؟ سيتم مسح جميع سجلات التقدم والإشارات المرجعية.' : 'Are you sure? This will erase all progress and bookmarks.')) {
                localStorage.removeItem(STORAGE_KEY);
                localStorage.removeItem(BOOKMARK_KEY);
                renderStats();
                renderQuestions();
                alert(lang === 'ar' ? 'تم إعادة التعيين!' : 'Progress reset!');
            }
        }

        // ========================================
        // STATS DASHBOARD
        // ========================================
        function renderStats() {
            const progress = getProgress();
            const bookmarks = getBookmarks();

            let totalRight = 0, totalWrong = 0, totalAttempted = 0, totalBookmarked = Object.keys(bookmarks).length;

            const catStats = {};
            for (const [cat, catData] of Object.entries(DATA)) {
                catStats[cat] = { total: catData.total_questions, right: 0, wrong: 0, attempted: 0 };
                for (const q of catData.questions) {
                    const key = makeQKey(cat, q.number);
                    if (progress[key]) {
                        catStats[cat].attempted++;
                        totalAttempted++;
                        if (progress[key].last === 'right') {
                            catStats[cat].right++;
                            totalRight++;
                        } else {
                            catStats[cat].wrong++;
                            totalWrong++;
                        }
                    }
                }
            }

            const totalQs = allQuestions.length;
            const pct = totalAttempted > 0 ? Math.round((totalRight / totalAttempted) * 100) : 0;
            const coveragePct = Math.round((totalAttempted / totalQs) * 100);

            document.getElementById('statsOverall').innerHTML = `
                <div class="stat-card">
                    <span class="stat-num">${coveragePct}%</span>
                    <span class="stat-label">${lang === 'ar' ? 'التغطية' : 'Coverage'}</span>
                </div>
                <div class="stat-card">
                    <span class="stat-num" style="color: #10b981">${totalRight}</span>
                    <span class="stat-label">${lang === 'ar' ? 'إجابات صحيحة' : 'Correct'}</span>
                </div>
                <div class="stat-card">
                    <span class="stat-num" style="color: #ef4444">${totalWrong}</span>
                    <span class="stat-label">${lang === 'ar' ? 'إجابات خاطئة' : 'Wrong'}</span>
                </div>
                <div class="stat-card">
                    <span class="stat-num" style="color: #fbbf24">${totalBookmarked}</span>
                    <span class="stat-label">${lang === 'ar' ? 'مرجعية' : 'Bookmarked'}</span>
                </div>
                <div class="stat-card">
                    <span class="stat-num">${pct}%</span>
                    <span class="stat-label">${lang === 'ar' ? 'دقة الإجابة' : 'Accuracy'}</span>
                </div>
            `;

            let catHtml = '';
            for (const [cat, s] of Object.entries(catStats)) {
                const catPct = s.attempted > 0 ? Math.round((s.right / s.attempted) * 100) : 0;
                const coverPct = Math.round((s.attempted / s.total) * 100);
                const catName = lang === 'ar' ? (AR_UI[cat] || cat) : cat;
                catHtml += `
                    <div class="cat-progress-item">
                        <div class="cp-header">
                            <span class="cp-name">${catName}</span>
                            <span class="cp-pct">${s.right}/${s.total} (${catPct}%)</span>
                        </div>
                        <div class="progress-bar" style="margin-bottom:4px">
                            <div class="fill green" style="width: ${coverPct}%"></div>
                        </div>
                        <div style="font-size:0.7rem;color:var(--text-3)">${lang === 'ar' ? 'تمت المحاولة' : 'Attempted'}: ${s.attempted}/${s.total} · ${lang === 'ar' ? 'خطأ' : 'Wrong'}: ${s.wrong}</div>
                    </div>
                `;
            }
            document.getElementById('catProgressList').innerHTML = catHtml;

            // Update titles
            document.getElementById('statsTitle').textContent = lang === 'ar' ? '📊 تقدمك الدراسي' : '📊 Your Study Progress';
            document.getElementById('catProgressTitle').textContent = lang === 'ar' ? 'التقدم حسب الفئة' : 'Progress by Category';
        }

        // ========================================
        // QUESTION FILTER (browse mode)
        // ========================================
        function setQuestionFilter(filter) {
            questionFilter = filter;
            document.querySelectorAll('.filter-pill').forEach(p => p.classList.toggle('active', p.dataset.filter === filter));
            currentPage = 1;
            filterQuestions();
        }

        // Override filterQuestions to support bookmarked/wrong/unanswered
        const _origFilterQuestions = filterQuestions;
"""

# Insert the new JS right after the <script> tag and DATA declaration
# We need to inject it after the init section but before the closing </script>
# The best place is right before "// Start" and "init();"
html = html.replace(
    '        // Start\n        init();',
    NEW_JS + '\n        // Start\n        init();\n        renderStats();'
)

# ============================================================
# 4. Patch the existing switchTab to handle stats tab
# ============================================================

old_switch_tab = """        function switchTab(tab) {
            currentTab = tab;
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
            document.getElementById('browseTab').classList.toggle('hidden', tab !== 'browse');
            document.getElementById('quizTab').classList.toggle('hidden', tab !== 'quiz');
            if (tab === 'quiz') endQuiz();
        }"""

new_switch_tab = """        function switchTab(tab) {
            currentTab = tab;
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
            document.getElementById('browseTab').classList.toggle('hidden', tab !== 'browse');
            document.getElementById('quizTab').classList.toggle('hidden', tab !== 'quiz');
            document.getElementById('statsTab').classList.toggle('hidden', tab !== 'stats');
            if (tab === 'quiz') endQuiz();
            if (tab === 'stats') renderStats();
        }"""

html = html.replace(old_switch_tab, new_switch_tab)

# ============================================================
# 5. Patch toggleLang to update stats tab label
# ============================================================
old_tab_labels = """            // Update tab labels
            const tabs = document.querySelectorAll('.tab-btn .t-en');
            if (tabs[0]) tabs[0].textContent = lang === 'ar' ? '📖 تصفح الكل' : '📖 Browse All';
            if (tabs[1]) tabs[1].textContent = lang === 'ar' ? '🎯 وضع الاختبار' : '🎯 Quiz Mode';"""

new_tab_labels = """            // Update tab labels
            const tabs = document.querySelectorAll('.tab-btn .t-en');
            if (tabs[0]) tabs[0].textContent = lang === 'ar' ? '📊 التقدم' : '📊 Progress';
            if (tabs[1]) tabs[1].textContent = lang === 'ar' ? '📖 تصفح الكل' : '📖 Browse All';
            if (tabs[2]) tabs[2].textContent = lang === 'ar' ? '🎯 وضع الاختبار' : '🎯 Quiz Mode';
            renderStats();"""

html = html.replace(old_tab_labels, new_tab_labels)

# ============================================================
# 6. Patch mode pills updater in toggleLang
# ============================================================
old_pills_update = """            // Update mode pills
            document.querySelectorAll('.pill').forEach(p => {
                const m = p.dataset.m;
                if (m === 'ordered') p.textContent = lang === 'ar' ? AR_UI['In Order'] : 'In Order';
                if (m === 'random') p.textContent = lang === 'ar' ? AR_UI.Random : 'Random';
                if (m === 'exam') p.textContent = lang === 'ar' ? AR_UI['Exam (50Q)'] : 'Exam (50Q)';
            });"""

new_pills_update = """            // Update mode pills
            document.querySelectorAll('.pill').forEach(p => {
                const m = p.dataset.m;
                if (m === 'ordered') p.textContent = lang === 'ar' ? AR_UI['In Order'] : 'In Order';
                if (m === 'random') p.textContent = lang === 'ar' ? AR_UI.Random : 'Random';
                if (m === 'exam') p.textContent = lang === 'ar' ? AR_UI['Exam (50Q)'] : 'Exam (50Q)';
                if (m === 'wrong') p.textContent = lang === 'ar' ? '❌ مراجعة الخطأ' : '❌ Review Wrong';
                if (m === 'bookmarked') p.textContent = lang === 'ar' ? '⭐ المرجعية' : '⭐ Bookmarked';
            });"""

html = html.replace(old_pills_update, new_pills_update)

# ============================================================
# 7. Patch renderQuestions to add bookmark buttons and filter
# ============================================================
# We need to find the renderQuestions function and add bookmark support
# The tricky part is line 1126 has the whole DATA + functions compressed
# Let's search for the card rendering pattern

# Add bookmark icon to question cards in browse mode
# We'll do this by patching the renderQuestions function
# Look for the expand card pattern

# Since the code is hard to patch directly due to being on one giant line,
# let's inject a monkey-patch override

MONKEY_PATCH_JS = """
        // ========================================
        // MONKEY-PATCH: Add bookmarks to browse cards
        // ========================================
        (function() {
            // After each render, add bookmark buttons
            const origRender = renderQuestions;
            renderQuestions = function() {
                // Apply question filter before rendering
                const searchVal = document.getElementById('searchInput').value.toLowerCase();
                const progress = getProgress();
                const bookmarks = getBookmarks();

                let filtered = allQuestions;

                // Category filter
                if (activeCat !== 'all') {
                    filtered = filtered.filter(q => q.cat === activeCat);
                }

                // Text search
                if (searchVal) {
                    filtered = filtered.filter(q =>
                        q.question.toLowerCase().includes(searchVal) ||
                        q.answer_a.toLowerCase().includes(searchVal) ||
                        q.answer_b.toLowerCase().includes(searchVal) ||
                        q.answer_c.toLowerCase().includes(searchVal)
                    );
                }

                // Progress-based filter
                if (questionFilter === 'bookmarked') {
                    filtered = filtered.filter(q => bookmarks[makeQKey(q.cat, q.number)]);
                } else if (questionFilter === 'wrong') {
                    filtered = filtered.filter(q => {
                        const p = progress[makeQKey(q.cat, q.number)];
                        return p && p.last === 'wrong';
                    });
                } else if (questionFilter === 'unanswered') {
                    filtered = filtered.filter(q => !progress[makeQKey(q.cat, q.number)]);
                }

                filteredQs = filtered;
                totalPages = Math.ceil(filteredQs.length / perPage);
                if (currentPage > totalPages) currentPage = totalPages || 1;

                const start = (currentPage - 1) * perPage;
                const pageQs = filteredQs.slice(start, start + perPage);

                const container = document.getElementById('questionList');

                // Build the question list HTML based on pageQs
                let html = '';
                pageQs.forEach((q, idx) => {
                    const globalIdx = start + idx;
                    const correct = q.correct_answer_letter;
                    const qKey = makeQKey(q.cat, q.number);
                    const bm = bookmarks[qKey];
                    const prog = progress[qKey];
                    let statusIcon = '';
                    if (prog) {
                        statusIcon = prog.last === 'right' ? '<span style="color:#10b981;font-size:0.85rem">✓</span>' : '<span style="color:#ef4444;font-size:0.85rem">✗</span>';
                    }
                    const catName = lang === 'ar' ? (AR_UI[q.cat] || q.cat) : q.cat;

                    html += '<div class="q-card" onclick="this.classList.toggle(\'expanded\')">';
                    html += '<div class="q-header">';
                    html += '<div style="display:flex;align-items:center;gap:8px;flex:1;min-width:0">';
                    html += '<span class="q-num">#' + q.number + '</span>';
                    html += statusIcon;
                    html += '<span class="q-text" style="flex:1">' + q.question + '</span>';
                    html += '</div>';
                    html += '<div style="display:flex;align-items:center;gap:4px">';
                    html += '<button class="bookmark-btn ' + (bm ? 'active' : '') + '" onclick="event.stopPropagation();toggleBookmark(\'' + q.cat.replace(/'/g, "\\'") + '\',' + q.number + ')" title="Bookmark">⭐</button>';
                    html += '<span class="cat-badge">' + catName + '</span>';
                    html += '</div>';
                    html += '</div>';
                    html += '<div class="q-details">';
                    html += '<div class="q-option ' + (correct === 'A' ? 'correct' : '') + '"><strong>A.</strong> ' + q.answer_a + '</div>';
                    html += '<div class="q-option ' + (correct === 'B' ? 'correct' : '') + '"><strong>B.</strong> ' + q.answer_b + '</div>';
                    html += '<div class="q-option ' + (correct === 'C' ? 'correct' : '') + '"><strong>C.</strong> ' + q.answer_c + '</div>';

                    // Explanation
                    if (q.explanation_en || q.explanation_ar) {
                        const exp = lang === 'ar' ? (q.explanation_ar || q.explanation_en || '') : (q.explanation_en || '');
                        if (exp) {
                            html += '<div class="explanation"><strong>' + (lang === 'ar' ? 'الشرح: ' : 'Explanation: ') + '</strong>' + exp + '</div>';
                        }
                    }

                    html += '</div></div>';
                });

                container.innerHTML = html;

                // Update count
                const countEl = document.getElementById('qCount');
                if (countEl) {
                    const label = lang === 'ar' ? 'أسئلة' : 'questions';
                    countEl.textContent = filteredQs.length + ' ' + label;
                }

                renderPagination();
            };
        })();

        // ========================================
        // PATCH: Record answers during quiz
        // ========================================
        (function(){
            const origQuizAnswer = quizAnswer;
            quizAnswer = function(letter) {
                const q = quizQs[quizIdx];
                if (q && !quizAnswers[quizIdx]) {
                    const isCorrect = letter === q.correct_answer_letter;
                    recordAnswer(q.cat, q.number, isCorrect);
                }
                origQuizAnswer(letter);
            };
        })();

        // ========================================
        // PATCH: selectQuizMode for wrong/bookmarked
        // ========================================
        (function(){
            const origSelectMode = selectQuizMode;
            selectQuizMode = function(mode) {
                if (mode === 'wrong' || mode === 'bookmarked') {
                    quizMode = mode;
                    document.querySelectorAll('.pill').forEach(p => p.classList.toggle('active', p.dataset.m === mode));
                } else {
                    origSelectMode(mode);
                }
            };
        })();

        // ========================================
        // PATCH: launchQuiz to handle wrong/bookmarked modes
        // ========================================
        (function(){
            const origLaunch = launchQuiz;
            launchQuiz = function() {
                if (quizMode === 'wrong' || quizMode === 'bookmarked') {
                    if (!quizCat) { alert(lang === 'ar' ? 'اختر فئة أولاً' : 'Select a category first'); return; }
                    const catQs = quizCat === 'all' ? allQuestions : allQuestions.filter(q => q.cat === quizCat);
                    const progress = getProgress();
                    const bookmarks = getBookmarks();

                    let selected;
                    if (quizMode === 'wrong') {
                        selected = catQs.filter(q => {
                            const p = progress[makeQKey(q.cat, q.number)];
                            return p && p.last === 'wrong';
                        });
                    } else {
                        selected = catQs.filter(q => bookmarks[makeQKey(q.cat, q.number)]);
                    }

                    if (selected.length === 0) {
                        const msg = quizMode === 'wrong'
                            ? (lang === 'ar' ? 'لا توجد إجابات خاطئة لمراجعتها!' : 'No wrong answers to review!')
                            : (lang === 'ar' ? 'لا توجد أسئلة مرجعية!' : 'No bookmarked questions!');
                        alert(msg);
                        return;
                    }

                    shuffle(selected);
                    quizQs = selected;
                    quizIdx = 0;
                    quizAnswers = {};
                    quizScore = { ok: 0, no: 0 };
                    document.getElementById('quizSetup').classList.add('hidden');
                    document.getElementById('quizActive').classList.remove('hidden');
                    document.getElementById('quizResults').classList.add('hidden');
                    renderQuizQ();
                } else {
                    origLaunch();
                }
            };
        })();
"""

# Insert the monkey-patch code right before "// Start" and "init();"
html = html.replace(
    NEW_JS + '\n        // Start\n        init();\n        renderStats();',
    NEW_JS + MONKEY_PATCH_JS + '\n        // Start\n        init();\n        renderStats();'
)

# ============================================================
# Write the enhanced file
# ============================================================
with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
    f.write(html)

print(f"Enhanced app written to: {OUTPUT_FILE}")
print(f"File size: {len(html):,} bytes")

# Count features
features = [
    "✅ localStorage progress tracking (saves right/wrong per question)",
    "✅ Stats Dashboard with per-category progress bars",
    "✅ Bookmark/Flag questions with ⭐ button",
    "✅ Browse filter: All / Bookmarked / Got Wrong / Not Attempted",
    "✅ Quiz mode: Review Wrong & Review Bookmarked",
    "✅ Reset progress button",
    "✅ Progress indicators (✓/✗) on browse cards",
    "✅ Bilingual stats (EN/AR)",
]
for f in features:
    print(f)
