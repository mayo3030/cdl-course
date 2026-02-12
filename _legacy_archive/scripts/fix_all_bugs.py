"""
Fix all bugs in CDL_Quiz_App.html:
1. Add missing "Review Wrong" and "Bookmarked" pill buttons to quiz setup HTML
2. Replace the broken monkey-patched renderQuestions with a working version
3. Fix the broken selectQuizMode/launchQuiz patches (use correct function names)
4. Fix the jumpToQuestion function (use correct variable names)
"""

FILE = r"C:\Users\Eng Mina Andrawes\Desktop\CDL\scraped_data\CDL_Quiz_App.html"

with open(FILE, 'r', encoding='utf-8') as f:
    html = f.read()

print(f"Original file size: {len(html):,} bytes")

# ============================================================
# FIX 1: Add missing Review Wrong / Bookmarked pill buttons
# ============================================================
old_pills = '''<button class="pill" data-m="exam" onclick="setQuizMode('exam')">Exam (50Q)</button>
                    </div>'''

new_pills = '''<button class="pill" data-m="exam" onclick="setQuizMode('exam')">Exam (50Q)</button>
                        <button class="pill review-wrong" data-m="wrong" onclick="setQuizMode('wrong')">❌ Review Wrong</button>
                        <button class="pill review-bookmarks" data-m="bookmarked" onclick="setQuizMode('bookmarked')">⭐ Bookmarked</button>
                    </div>'''

if old_pills in html:
    html = html.replace(old_pills, new_pills)
    print("FIX 1: Added Review Wrong / Bookmarked pill buttons")
else:
    print("FIX 1: SKIP - pill buttons pattern not found (may already be fixed)")

# ============================================================
# FIX 2: Replace the entire broken monkey-patch section
# ============================================================
# The section from "Override filterQuestions" to the end of the launchQuiz patch
old_section = """        // Override filterQuestions to support bookmarked/wrong/unanswered
        const _origFilterQuestions = filterQuestions;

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
                    filtered = filtered.filter(q => q.category === activeCat);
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
                    filtered = filtered.filter(q => bookmarks[makeQKey(q.category, q.number)]);
                } else if (questionFilter === 'wrong') {
                    filtered = filtered.filter(q => {
                        const p = progress[makeQKey(q.category, q.number)];
                        return p && p.last === 'wrong';
                    });
                } else if (questionFilter === 'unanswered') {
                    filtered = filtered.filter(q => !progress[makeQKey(q.category, q.number)]);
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
                    const qKey = makeQKey(q.category, q.number);
                    const bm = bookmarks[qKey];
                    const prog = progress[qKey];
                    let statusIcon = '';
                    if (prog) {
                        statusIcon = prog.last === 'right' ? '<span style="color:#10b981;font-size:0.85rem">\\u2713</span>' : '<span style="color:#ef4444;font-size:0.85rem">\\u2717</span>';
                    }
                    const catName = lang === 'ar' ? (AR_UI[q.category] || q.category) : q.category;

                    html += '<div class="q-card" onclick="this.classList.toggle('expanded')">';
                    html += '<div class="q-header">';
                    html += '<div style="display:flex;align-items:center;gap:8px;flex:1;min-width:0">';
                    html += '<span class="q-num">#' + q.number + '</span>';
                    html += statusIcon;
                    html += '<span class="q-text" style="flex:1">' + q.question + '</span>';
                    html += '</div>';
                    html += '<div style="display:flex;align-items:center;gap:4px">';
                    html += '<button class="bookmark-btn ' + (bm ? 'active' : '') + '" onclick="event.stopPropagation();toggleBookmark('' + q.category.replace(/'/g, "\\'") + '',' + q.number + ')" title="Bookmark">\\u2b50</button>';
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
                            html += '<div class="explanation"><strong>' + (lang === 'ar' ? '\\u0627\\u0644\\u0634\\u0631\\u062d: ' : 'Explanation: ') + '</strong>' + exp + '</div>';
                        }
                    }

                    html += '</div></div>';
                });

                container.innerHTML = html;

                // Update count
                const countEl = document.getElementById('qCount');
                if (countEl) {
                    const label = lang === 'ar' ? '\\u0623\\u0633\\u0626\\u0644\\u0629' : 'questions';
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
                    recordAnswer(q.category, q.number, isCorrect);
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
                    if (!quizCat) { alert(lang === 'ar' ? '\\u0627\\u062e\\u062a\\u0631 \\u0641\\u0626\\u0629 \\u0623\\u0648\\u0644\\u0627\\u064b' : 'Select a category first'); return; }
                    const catQs = quizCat === 'all' ? allQuestions : allQuestions.filter(q => q.category === quizCat);
                    const progress = getProgress();
                    const bookmarks = getBookmarks();

                    let selected;
                    if (quizMode === 'wrong') {
                        selected = catQs.filter(q => {
                            const p = progress[makeQKey(q.category, q.number)];
                            return p && p.last === 'wrong';
                        });
                    } else {
                        selected = catQs.filter(q => bookmarks[makeQKey(q.category, q.number)]);
                    }

                    if (selected.length === 0) {
                        const msg = quizMode === 'wrong'
                            ? (lang === 'ar' ? '\\u0644\\u0627 \\u062a\\u0648\\u062c\\u062f \\u0625\\u062c\\u0627\\u0628\\u0627\\u062a \\u062e\\u0627\\u0637\\u0626\\u0629 \\u0644\\u0645\\u0631\\u0627\\u062c\\u0639\\u062a\\u0647\\u0627!' : 'No wrong answers to review!')
                            : (lang === 'ar' ? '\\u0644\\u0627 \\u062a\\u0648\\u062c\\u062f \\u0623\\u0633\\u0626\\u0644\\u0629 \\u0645\\u0631\\u062c\\u0639\\u064a\\u0629!' : 'No bookmarked questions!');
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

        // Start
        init();
        renderStats();"""

# Since the text has unicode chars that got mangled by the Python scripts,
# let's try a more robust approach: find the section by unique markers
import re

# Find from "// Override filterQuestions" to "// Start\n        init();\n        renderStats();"
pattern = r'        // Override filterQuestions to support bookmarked/wrong/unanswered.*?        // Start\n        init\(\);\n        renderStats\(\);'
match = re.search(pattern, html, re.DOTALL)

if match:
    old_text = match.group(0)
    print(f"\nFound monkey-patch section: {len(old_text)} chars (lines)")

    new_section = r"""        // ========================================
        // ENHANCED: Override filterQuestions + renderQuestions for bookmarks/progress
        // ========================================
        (function() {
            const origFilter = filterQuestions;
            const origRender = renderQuestions;

            // Override filterQuestions to also apply bookmark/wrong/unanswered filters
            filterQuestions = function() {
                const search = document.getElementById('searchInput').value.toLowerCase().trim();
                const cat = document.getElementById('catFilter').value;
                const progress = getProgress();
                const bookmarks = getBookmarks();

                filteredQuestions = allQuestions.filter(function(q) {
                    // Category filter
                    if (cat !== 'all' && q.category !== cat) return false;
                    // Text search
                    if (search) {
                        var text = (q.question + ' ' + q.answer_a + ' ' + q.answer_b + ' ' + q.answer_c).toLowerCase();
                        if (!text.includes(search)) return false;
                    }
                    // Progress-based filter
                    var qKey = makeQKey(q.category, q.number);
                    if (questionFilter === 'bookmarked') {
                        if (!bookmarks[qKey]) return false;
                    } else if (questionFilter === 'wrong') {
                        var p = progress[qKey];
                        if (!p || p.last !== 'wrong') return false;
                    } else if (questionFilter === 'unanswered') {
                        if (progress[qKey]) return false;
                    }
                    return true;
                });

                browsePage = 0;
                renderQuestions();
            };

            // Override renderQuestions to add bookmark buttons and progress icons
            renderQuestions = function() {
                var list = document.getElementById('questionList');
                var start = browsePage * PAGE_SIZE;
                var pageQs = filteredQuestions.slice(start, start + PAGE_SIZE);
                var progress = getProgress();
                var bookmarks = getBookmarks();

                if (filteredQuestions.length === 0) {
                    list.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-3)">No questions found</div>';
                    document.getElementById('pagination').innerHTML = '';
                    return;
                }

                list.innerHTML = pageQs.map(function(q, i) {
                    var globalIdx = start + i + 1;
                    var catLabel = lang === 'ar' ? (AR_CATS[q.category] || q.category) : q.category;
                    var correct = q.correct_answer_letter;
                    var qKey = makeQKey(q.category, q.number);
                    var bm = bookmarks[qKey];
                    var prog = progress[qKey];
                    var statusIcon = '';
                    if (prog) {
                        statusIcon = prog.last === 'right'
                            ? ' <span style="color:#10b981;font-size:0.85rem">\u2713</span>'
                            : ' <span style="color:#ef4444;font-size:0.85rem">\u2717</span>';
                    }

                    var options = [
                        { l: 'A', t: q.answer_a },
                        { l: 'B', t: q.answer_b },
                        { l: 'C', t: q.answer_c },
                    ].filter(function(o) { return o.t; });

                    var explain = generateExplanation(q);
                    var escapedCat = q.category.replace(/'/g, "\\'");

                    return '<div class="q-card" onclick="this.classList.toggle(\'expanded\')">' +
                        '<div class="q-card-header">' +
                            '<div><span class="q-badge">Q' + globalIdx + '</span>' + statusIcon + '</div>' +
                            '<div style="flex:1">' +
                                '<div class="q-question">' + q.question + '</div>' +
                                '<span class="cat-tag">' + catLabel + '</span>' +
                                ' <button class="bookmark-btn ' + (bm ? 'active' : '') + '" onclick="event.stopPropagation();toggleBookmark(\'' + escapedCat + '\',' + q.number + ')" title="Bookmark">\u2b50</button>' +
                            '</div>' +
                        '</div>' +
                        '<div class="q-body">' +
                            options.map(function(o) {
                                return '<div class="q-option ' + (o.l === correct ? 'correct-opt' : '') + '">' +
                                    '<span class="opt-letter">' + o.l + '</span>' +
                                    '<span class="opt-text">' + o.t + '</span>' +
                                '</div>';
                            }).join('') +
                            '<div class="q-explain">' +
                                '<strong>\ud83d\udca1 ' + (lang === 'ar' ? AR_UI['Explanation'] : 'Explanation') + ':</strong><br>' +
                                explain.en +
                                '<div class="ar-explain"><strong>\ud83d\udca1 \u0627\u0644\u0634\u0631\u062d:</strong><br>' + explain.ar + '</div>' +
                            '</div>' +
                        '</div>' +
                    '</div>';
                }).join('');

                // Pagination
                var totalPages = Math.ceil(filteredQuestions.length / PAGE_SIZE);
                var pag = document.getElementById('pagination');
                if (totalPages <= 1) { pag.innerHTML = ''; return; }

                var pagHtml = '<button class="page-btn" onclick="goPage(' + (browsePage - 1) + ')" ' + (browsePage === 0 ? 'disabled' : '') + '>\u2190</button>';
                pagHtml += '<span class="page-info">' + (browsePage + 1) + ' / ' + totalPages + ' (' + filteredQuestions.length + ' ' + (lang === 'ar' ? AR_UI.questions : 'questions') + ')</span>';
                pagHtml += '<button class="page-btn" onclick="goPage(' + (browsePage + 1) + ')" ' + (browsePage >= totalPages - 1 ? 'disabled' : '') + '>\u2192</button>';
                pag.innerHTML = pagHtml;
            };
        })();

        // ========================================
        // PATCH: Record answers during quiz
        // ========================================
        (function(){
            var origQuizAnswer = quizAnswer;
            quizAnswer = function(letter) {
                var q = quizQs[quizIdx];
                if (q && quizAnswers[quizIdx] === undefined) {
                    var isCorrect = letter === q.correct_answer_letter;
                    recordAnswer(q.category, q.number, isCorrect);
                }
                origQuizAnswer(letter);
            };
        })();

        // ========================================
        // PATCH: setQuizMode to handle wrong/bookmarked modes
        // ========================================
        (function(){
            var origSetMode = setQuizMode;
            setQuizMode = function(mode) {
                if (mode === 'wrong' || mode === 'bookmarked') {
                    quizMode = mode;
                    document.querySelectorAll('.pill').forEach(function(p) {
                        p.classList.toggle('active', p.dataset.m === mode);
                    });
                } else {
                    origSetMode(mode);
                }
            };
        })();

        // ========================================
        // PATCH: startQuiz to handle wrong/bookmarked modes
        // ========================================
        (function(){
            var origStart = startQuiz;
            startQuiz = function() {
                if (quizMode === 'wrong' || quizMode === 'bookmarked') {
                    if (!quizCat) {
                        alert(lang === 'ar' ? '\u0627\u062e\u062a\u0631 \u0641\u0626\u0629 \u0623\u0648\u0644\u0627\u064b' : 'Select a category first');
                        return;
                    }
                    var catQs = quizCat === 'all' ? allQuestions : allQuestions.filter(function(q) { return q.category === quizCat; });
                    var progress = getProgress();
                    var bookmarks = getBookmarks();

                    var selected;
                    if (quizMode === 'wrong') {
                        selected = catQs.filter(function(q) {
                            var p = progress[makeQKey(q.category, q.number)];
                            return p && p.last === 'wrong';
                        });
                    } else {
                        selected = catQs.filter(function(q) {
                            return bookmarks[makeQKey(q.category, q.number)];
                        });
                    }

                    if (selected.length === 0) {
                        var msg = quizMode === 'wrong'
                            ? (lang === 'ar' ? '\u0644\u0627 \u062a\u0648\u062c\u062f \u0625\u062c\u0627\u0628\u0627\u062a \u062e\u0627\u0637\u0626\u0629 \u0644\u0645\u0631\u0627\u062c\u0639\u062a\u0647\u0627!' : 'No wrong answers to review!')
                            : (lang === 'ar' ? '\u0644\u0627 \u062a\u0648\u062c\u062f \u0623\u0633\u0626\u0644\u0629 \u0645\u0631\u062c\u0639\u064a\u0629!' : 'No bookmarked questions!');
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
                    origStart();
                }
            };
        })();

        // Start
        init();
        renderStats();"""

    html = html.replace(old_text, new_section)
    print("FIX 2: Replaced broken monkey-patch section with working version")
else:
    print("FIX 2: FAILED - Could not find monkey-patch section!")
    # Try manual search
    idx1 = html.find('// Override filterQuestions to support')
    idx2 = html.find('renderStats();\n    </script>')
    if idx1 > 0 and idx2 > 0:
        print(f"  Found markers at positions {idx1} and {idx2}")

# ============================================================
# FIX 3: Fix jumpToQuestion - use catFilter + filterQuestions
# ============================================================
old_jump = """        function jumpToQuestion(cat, num) {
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
        }"""

new_jump = """        function jumpToQuestion(cat, num) {
            // Set category filter dropdown
            document.getElementById('catFilter').value = cat;
            // Reset search and question filter
            document.getElementById('searchInput').value = '';
            questionFilter = 'all';
            document.querySelectorAll('.filter-pill').forEach(function(p) {
                p.classList.toggle('active', p.dataset.filter === 'all');
            });
            // Re-filter to show just this category
            filterQuestions();
        }"""

if old_jump in html:
    html = html.replace(old_jump, new_jump)
    print("FIX 3: Fixed jumpToQuestion function")
else:
    print("FIX 3: SKIP - jumpToQuestion pattern not found")

# ============================================================
# Write the fixed file
# ============================================================
with open(FILE, 'w', encoding='utf-8') as f:
    f.write(html)

print(f"\nFixed file size: {len(html):,} bytes")
print("All fixes applied!")
