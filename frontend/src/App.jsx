import { useState, useEffect } from 'react'
import { fetchQuestions } from './api'
import { AR_CATS, AR_UI } from './translations'
import { useProgress, useBookmarks } from './hooks/useStorage'
import './App.css'

const PAGE_SIZE = 20
const EXAM_TIME_MINS = 60

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function makeKey(cat, num) {
  return `${cat}|${num}`
}

function getExplanation(q, lang, AR_CATS) {
  if (q.explanation_ar) {
    return lang === 'ar' ? q.explanation_ar : `The correct answer is ${q.correct_answer_letter}) ${(q.correct_answer_letter === 'A' ? q.answer_a : q.correct_answer_letter === 'B' ? q.answer_b : q.answer_c)}. Key concept for CDL ${q.category || ''} test.`
  }
  const correct = q.correct_answer_letter
  const correctText = correct === 'A' ? q.answer_a : correct === 'B' ? q.answer_b : q.answer_c
  const en = `The correct answer is ${correct}) ${correctText}. Key concept for CDL ${q.category || ''} test.`
  const ar = `الإجابة الصحيحة هي ${correct}) ${correctText}. هذا مفهوم أساسي في اختبار ${AR_CATS[q.category] || q.category}.`
  return lang === 'ar' ? ar : en
}

function App() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lang, setLang] = useState('en')
  const [tab, setTab] = useState('browse')

  const { recordAnswer, getProgress } = useProgress()
  const { toggleBookmark, isBookmarked, getBookmarks } = useBookmarks()

  const [allQuestions, setAllQuestions] = useState([])
  const [filteredQuestions, setFilteredQuestions] = useState([])
  const [browsePage, setBrowsePage] = useState(0)
  const [search, setSearch] = useState('')
  const [activeCat, setActiveCat] = useState('all')
  const [expandedId, setExpandedId] = useState(null)
  const [qFilter, setQFilter] = useState('all') // all | bookmarked | wrong

  const [quizCat, setQuizCat] = useState(null)
  const [quizMode, setQuizMode] = useState('random')
  const [quizQs, setQuizQs] = useState([])
  const [quizIdx, setQuizIdx] = useState(0)
  const [quizAnswers, setQuizAnswers] = useState({})
  const [quizScore, setQuizScore] = useState({ ok: 0, no: 0 })
  const [quizPhase, setQuizPhase] = useState('setup')
  const [examTimeLeft, setExamTimeLeft] = useState(null)
  const [examTimerId, setExamTimerId] = useState(null)

  const [flashcardIdx, setFlashcardIdx] = useState(0)
  const [flashcardFlipped, setFlashcardFlipped] = useState(false)
  const [flashcardQs, setFlashcardQs] = useState([])

  useEffect(() => {
    fetchQuestions()
      .then((res) => {
        setData(res)
        const flat = []
        for (const [cat, d] of Object.entries(res.tests || {})) {
          for (const q of d.questions || []) {
            flat.push({ ...q, category: cat })
          }
        }
        setAllQuestions(flat)
        setFilteredQuestions(flat)
        setError(null)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!data) return
    let filtered = allQuestions
    if (activeCat !== 'all') filtered = filtered.filter((q) => q.category === activeCat)
    if (search.trim()) {
      const s = search.toLowerCase()
      filtered = filtered.filter(
        (q) =>
          q.question?.toLowerCase().includes(s) ||
          q.answer_a?.toLowerCase().includes(s) ||
          q.answer_b?.toLowerCase().includes(s) ||
          q.answer_c?.toLowerCase().includes(s)
      )
    }
    if (qFilter === 'bookmarked') {
      const bm = getBookmarks()
      filtered = filtered.filter((q) => bm[makeKey(q.category, q.number)])
    } else if (qFilter === 'wrong') {
      const prog = getProgress()
      filtered = filtered.filter((q) => {
        const p = prog[makeKey(q.category, q.number)]
        return p && p.last === 'wrong'
      })
    }
    setFilteredQuestions(filtered)
    setBrowsePage(0)
  }, [activeCat, search, data, allQuestions, qFilter, getProgress, getBookmarks])

  const totalPages = Math.ceil(filteredQuestions.length / PAGE_SIZE)
  const pageQs = filteredQuestions.slice(browsePage * PAGE_SIZE, (browsePage + 1) * PAGE_SIZE)

  const t = (en, ar) => (lang === 'ar' ? ar : en)
  const catName = (c) => (lang === 'ar' ? (AR_CATS[c] || c) : c)

  // Exam timer
  useEffect(() => {
    if (examTimeLeft === null) return
    if (examTimeLeft <= 0) {
      if (examTimerId) clearInterval(examTimerId)
      setQuizPhase('results')
      setExamTimeLeft(null)
    }
  }, [examTimeLeft])

  useEffect(() => {
    return () => {
      if (examTimerId) clearInterval(examTimerId)
    }
  }, [examTimerId])

  const startQuiz = (opts = {}) => {
    const mode = opts.mode ?? quizMode
    if (!quizCat) return
    let qs = []
    if (quizCat === 'all') {
      qs = [...allQuestions]
    } else {
      qs = allQuestions.filter((q) => q.category === quizCat)
    }
    if (mode === 'wrong') {
      const prog = getProgress()
      qs = qs.filter((q) => prog[makeKey(q.category, q.number)]?.last === 'wrong')
    } else     if (mode === 'bookmarked') {
      const bm = getBookmarks()
      qs = qs.filter((q) => bm[makeKey(q.category, q.number)])
    }
    if (qs.length === 0 && (mode === 'wrong' || mode === 'bookmarked')) {
      alert(lang === 'ar' ? 'لا توجد أسئلة للمراجعة' : 'No questions to review')
      return
    }
    if (mode === 'random' || mode === 'exam') qs = shuffle(qs)
    if (mode === 'exam') qs = qs.slice(0, 50)
    setQuizQs(qs)
    setQuizIdx(0)
    setQuizAnswers({})
    setQuizScore({ ok: 0, no: 0 })
    setQuizPhase('active')
    if (mode === 'exam') {
      setExamTimeLeft(EXAM_TIME_MINS * 60)
      const id = setInterval(() => {
        setExamTimeLeft((prev) => (prev != null ? Math.max(0, prev - 1) : null))
      }, 1000)
      setExamTimerId(id)
    }
  }

  const quizAnswer = (letter) => {
    if (quizAnswers[quizIdx] !== undefined) return
    const q = quizQs[quizIdx]
    const isCorrect = letter === q.correct_answer_letter
    recordAnswer(q.category, q.number, isCorrect)
    setQuizAnswers((prev) => ({ ...prev, [quizIdx]: letter }))
    setQuizScore((prev) => ({
      ok: prev.ok + (isCorrect ? 1 : 0),
      no: prev.no + (isCorrect ? 0 : 1),
    }))
  }

  const quizNext = () => {
    if (quizIdx < quizQs.length - 1) setQuizIdx((i) => i + 1)
    else {
      if (examTimerId) clearInterval(examTimerId)
      setExamTimeLeft(null)
      setQuizPhase('results')
    }
  }

  const quizPrev = () => {
    if (quizIdx > 0) setQuizIdx((i) => i - 1)
  }

  const endQuiz = () => {
    if (examTimerId) clearInterval(examTimerId)
    setExamTimeLeft(null)
    setQuizPhase('setup')
    setTab('quiz')
  }

  const startFlashcards = () => {
    let qs = []
    if (quizCat === 'all') qs = shuffle([...allQuestions])
    else qs = shuffle(allQuestions.filter((q) => q.category === quizCat))
    setFlashcardQs(qs)
    setFlashcardIdx(0)
    setFlashcardFlipped(false)
  }

  const progress = getProgress()
  const totalAttempted = Object.keys(progress).length
  const totalRight = Object.values(progress).reduce((a, p) => a + (p?.right || 0), 0)
  const accuracy = totalAttempted > 0 ? Math.round((totalRight / totalAttempted) * 100) : 0
  const byCategory = {}
  for (const q of allQuestions) {
    const key = makeKey(q.category, q.number)
    const p = progress[key]
    if (!byCategory[q.category]) byCategory[q.category] = { total: 0, attempted: 0, right: 0 }
    byCategory[q.category].total++
    if (p) {
      byCategory[q.category].attempted++
      byCategory[q.category].right += p.right || 0
    }
  }

  if (loading) return <div className="loading">{t('Loading questions...', 'جاري تحميل الأسئلة...')}</div>
  if (error) return <div className="error-msg">{t('Error', 'خطأ')}: {error}. {t('Make sure backend is running on port 3001.', 'تأكد من تشغيل الخادم على المنفذ 3001')}</div>

  const categories = Object.keys(data.tests || {})

  return (
    <div className={`app-wrap premium ${lang === 'ar' ? 'rtl' : ''}`}>
      <div className="container">
        <nav className="navbar">
          <div className="logo">CDL Study Pro <span className="badge">PRO</span></div>
          <div className="nav-actions">
            <span className="stat-badge">{data.total_questions} {t('questions', AR_UI.questions)}</span>
            <button className="lang-btn" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}>
              {lang === 'en' ? 'عربي' : 'English'}
            </button>
          </div>
        </nav>

        <div className="hero">
          <h1><span>{t('CDL Practice Test', 'اختبار رخصة القيادة التجارية')}</span></h1>
          <p>{t('Master all 766 questions in English & Arabic with detailed explanations', 'أتقن جميع الأسئلة بالإنجليزية والعربية مع شرح مفصل')}</p>
        </div>

        <div className="overview-grid">
          <div className="ov-card accent">
            <span className="num">{data.total_questions || 766}</span>
            <span className="lbl">{t('Total', 'المجموع')}</span>
          </div>
          {categories.slice(0, 4).map((c) => (
            <div key={c} className="ov-card">
              <span className="num">{data.tests[c].total_questions}</span>
              <span className="lbl">{catName(c)}</span>
            </div>
          ))}
          {(totalAttempted > 0 || accuracy > 0) && (
            <div className="ov-card stat">
              <span className="num">{accuracy}%</span>
              <span className="lbl">{t('Accuracy', AR_UI.Accuracy)}</span>
            </div>
          )}
        </div>

        <div className="tabs">
          <button className={`tab-btn ${tab === 'stats' ? 'active' : ''}`} onClick={() => setTab('stats')}>📊</button>
          <button className={`tab-btn ${tab === 'browse' ? 'active' : ''}`} onClick={() => setTab('browse')}>📖</button>
          <button className={`tab-btn ${tab === 'quiz' ? 'active' : ''}`} onClick={() => setTab('quiz')}>🎯</button>
          <button className={`tab-btn ${tab === 'flashcards' ? 'active' : ''}`} onClick={() => setTab('flashcards')}>🃏</button>
        </div>

        {tab === 'browse' && (
          <>
            <div className="view-controls">
              <input
                type="text"
                className="search-box"
                placeholder={t('Search questions...', AR_UI['Search questions...'])}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select className="cat-select" value={activeCat} onChange={(e) => setActiveCat(e.target.value)}>
                <option value="all">{t('All Categories', AR_UI['All Categories'])}</option>
                {categories.map((c) => <option key={c} value={c}>{catName(c)}</option>)}
              </select>
              <div className="filter-pills">
                {['all', 'bookmarked', 'wrong'].map((f) => (
                  <button key={f} className={`filter-pill ${qFilter === f ? 'active' : ''}`} onClick={() => setQFilter(f)}>
                    {f === 'all' ? t('All', 'الكل') : f === 'bookmarked' ? t('Bookmarked', AR_UI.Bookmarked) : t('Wrong', AR_UI.Wrong)}
                  </button>
                ))}
              </div>
            </div>
            <div className="question-list">
              {pageQs.map((q, i) => {
                const globalIdx = browsePage * PAGE_SIZE + i + 1
                const qid = `${q.category}-${q.number}`
                const expanded = expandedId === qid
                return (
                  <div key={qid} className={`q-card ${expanded ? 'expanded' : ''}`} onClick={() => setExpandedId(expanded ? null : qid)}>
                    <div className="q-header">
                      <span className="q-num">Q{globalIdx}</span>
                      <span className="q-text">{q.question}</span>
                      <div className="q-meta">
                        <button className={`bookmark-btn ${isBookmarked(q.category, q.number) ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); toggleBookmark(q.category, q.number) }} title={t('Bookmark', AR_UI.Bookmark)}>⭐</button>
                        <span className="cat-badge">{catName(q.category)}</span>
                      </div>
                    </div>
                    <div className="q-details">
                      {[{ l: 'A', t: q.answer_a }, { l: 'B', t: q.answer_b }, { l: 'C', t: q.answer_c }].filter((o) => o.t).map((o) => (
                        <div key={o.l} className={`q-option ${o.l === q.correct_answer_letter ? 'correct' : ''}`}><strong>{o.l}.</strong> {o.t}</div>
                      ))}
                      <div className="explanation-section">
                        <strong>{t('Explanation', AR_UI.Explanation)}:</strong>
                        <div className="explanation" dir={lang === 'ar' ? 'rtl' : 'ltr'}>{getExplanation(q, lang, AR_CATS)}</div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
            {totalPages > 1 && (
              <div className="pagination">
                <button className="page-btn" disabled={browsePage === 0} onClick={() => setBrowsePage((p) => Math.max(0, p - 1))}>←</button>
                <span>{browsePage + 1} / {totalPages} ({filteredQuestions.length} {t('questions', AR_UI.questions)})</span>
                <button className="page-btn" disabled={browsePage >= totalPages - 1} onClick={() => setBrowsePage((p) => Math.min(totalPages - 1, p + 1))}>→</button>
              </div>
            )}
          </>
        )}

        {tab === 'quiz' && (
          <>
            {quizPhase === 'setup' && (
              <div className="quiz-setup">
                <div className="cat-grid">
                  <div className={`cat-card ${quizCat === 'all' ? 'sel' : ''}`} onClick={() => setQuizCat('all')}>
                    <div className="cn">{catName('All Tests')}</div>
                    <div className="cc">{allQuestions.length} {t('questions', AR_UI.questions)}</div>
                  </div>
                  {categories.map((c) => (
                    <div key={c} className={`cat-card ${quizCat === c ? 'sel' : ''}`} onClick={() => setQuizCat(c)}>
                      <div className="cn">{catName(c)}</div>
                      <div className="cc">{data.tests[c].total_questions} {t('questions', AR_UI.questions)}</div>
                    </div>
                  ))}
                </div>
                <div className="mode-pills">
                  {['random', 'exam', 'inorder', 'wrong', 'bookmarked'].map((m) => (
                    <button key={m} className={`pill ${quizMode === m ? 'active' : ''}`} onClick={() => setQuizMode(m)}>
                      {m === 'inorder' ? t('In Order', AR_UI['In Order']) : m === 'random' ? t('Random', AR_UI.Random) : m === 'exam' ? t('Exam (50Q)', AR_UI['Exam (50Q)']) : m === 'wrong' ? t('Wrong Answers', AR_UI['Wrong Answers']) : t('Review Bookmarked', AR_UI['Review Bookmarked'])}
                    </button>
                  ))}
                </div>
                {quizMode === 'exam' && <p className="exam-note">{t('60 minutes, 50 questions. Pass with 80%', '60 دقيقة، 50 سؤال. النجاح 80%')}</p>}
                <button className="start-btn" disabled={!quizCat} onClick={startQuiz}>
                  {t('Start', AR_UI.Start)}: {quizCat ? catName(quizCat === 'all' ? 'All Tests' : quizCat) : t('Select a Category', AR_UI['Select a Category'])}
                </button>
              </div>
            )}

            {quizPhase === 'active' && quizQs.length > 0 && (
              <div className="quiz-card">
                <div className="quiz-header-row">
                  <div className="progress-bar-quiz">
                    <div className="progress-fill" style={{ width: `${((quizIdx + 1) / quizQs.length) * 100}%` }} />
                  </div>
                  {examTimeLeft != null && (
                    <div className="exam-timer">
                      ⏱ {Math.floor(examTimeLeft / 60)}:{String(examTimeLeft % 60).padStart(2, '0')} {t('mins', AR_UI.mins)}
                    </div>
                  )}
                </div>
                <div className="qq-text">{quizQs[quizIdx].question}</div>
                <div className="qq-answers">
                  {[{ l: 'A', t: quizQs[quizIdx].answer_a }, { l: 'B', t: quizQs[quizIdx].answer_b }, { l: 'C', t: quizQs[quizIdx].answer_c }].filter((o) => o.t).map((o) => {
                    const answered = quizAnswers[quizIdx] !== undefined
                    const isCorrect = o.l === quizQs[quizIdx].correct_answer_letter
                    const isWrong = answered && o.l === quizAnswers[quizIdx] && !isCorrect
                    return (
                      <button key={o.l} className={`quiz-ans-btn ${answered ? 'locked' : ''} ${isCorrect && answered ? 'is-correct' : ''} ${isWrong ? 'is-wrong' : ''}`} onClick={() => quizAnswer(o.l)} disabled={answered}>
                        <span className="a-letter">{o.l}</span>
                        <span>{o.t}</span>
                      </button>
                    )
                  })}
                </div>
                {quizAnswers[quizIdx] !== undefined && (
                  <div className="quiz-explanation">
                    <strong>{t('Explanation', AR_UI.Explanation)}:</strong>
                    <div dir={lang === 'ar' ? 'rtl' : 'ltr'}>{getExplanation(quizQs[quizIdx], lang, AR_CATS)}</div>
                  </div>
                )}
                <div className="quiz-footer">
                  <button className="nav-btn" disabled={quizIdx === 0} onClick={quizPrev}>← {t('Prev', AR_UI.Prev)}</button>
                  <span>{quizScore.ok} / {Object.keys(quizAnswers).length} {t('Correct', AR_UI.Correct)}</span>
                  <button className="nav-btn primary" onClick={quizNext}>{quizIdx === quizQs.length - 1 ? t('Finish', AR_UI.Finish) : t('Next', AR_UI.Next)}</button>
                </div>
              </div>
            )}

            {quizPhase === 'results' && (
              <div className="results-box">
                <h2>{Math.round((quizScore.ok / Math.max(1, Object.keys(quizAnswers).length)) * 100) >= 80 ? t('Congratulations!', AR_UI['Congratulations!']) : t('Keep Studying!', AR_UI['Keep Studying!'])}</h2>
                <p>{Math.round((quizScore.ok / Math.max(1, Object.keys(quizAnswers).length)) * 100) >= 80 ? t('You passed the practice test!', AR_UI['You passed!']) : t('You need 80% to pass. Review and try again.', AR_UI['You need 80% to pass.'])}</p>
                <div className={`big-score ${Math.round((quizScore.ok / Math.max(1, Object.keys(quizAnswers).length)) * 100) >= 80 ? 'pass' : 'fail'}`}>
                  {Math.round((quizScore.ok / Math.max(1, Object.keys(quizAnswers).length)) * 100)}%
                </div>
                <div className="res-grid">
                  <div><div style={{ color: 'var(--success)', fontWeight: 700 }}>{quizScore.ok}</div><div>{t('Correct', AR_UI.Correct)}</div></div>
                  <div><div style={{ color: 'var(--error)', fontWeight: 700 }}>{quizScore.no}</div><div>{t('Wrong', AR_UI.Wrong)}</div></div>
                </div>
                <button className="res-btn" onClick={() => startQuiz({ mode: 'wrong' })}>{t('Review Wrong', AR_UI['Review Wrong'])}</button>
                <button className="res-btn secondary" onClick={endQuiz}>{t('Back to Menu', AR_UI['Back to Menu'])}</button>
              </div>
            )}
          </>
        )}

        {tab === 'flashcards' && (
          <div className="flashcard-setup">
            <h3>{t('Flashcards', AR_UI.Flashcards)}</h3>
            <p>{t('Flip to see the answer and explanation', 'اقلب لرؤية الإجابة والشرح')}</p>
            <div className="cat-grid">
              <div className={`cat-card ${quizCat === 'all' ? 'sel' : ''}`} onClick={() => setQuizCat('all')}>
                <div className="cn">{catName('All Tests')}</div>
              </div>
              {categories.map((c) => (
                <div key={c} className={`cat-card ${quizCat === c ? 'sel' : ''}`} onClick={() => setQuizCat(c)}>
                  <div className="cn">{catName(c)}</div>
                </div>
              ))}
            </div>
            {flashcardQs.length === 0 ? (
              <button className="start-btn" disabled={!quizCat} onClick={startFlashcards}>
                {t('Start Flashcards', 'ابدأ البطاقات')}
              </button>
            ) : (
              <div className="flashcard-view">
                <button className="back-link" onClick={() => setFlashcardQs([])}>← {t('Change category', 'تغيير الفئة')}</button>
                <div className={`flashcard ${flashcardFlipped ? 'flipped' : ''}`} onClick={() => setFlashcardFlipped((f) => !f)}>
                  <div className="flashcard-front">
                    <span className="fc-num">{flashcardIdx + 1} / {flashcardQs.length}</span>
                    <div className="fc-question">{flashcardQs[flashcardIdx].question}</div>
                  </div>
                  <div className="flashcard-back">
                    <div className="fc-correct">✓ {flashcardQs[flashcardIdx].correct_answer_letter}) {(flashcardQs[flashcardIdx].correct_answer_letter === 'A' ? flashcardQs[flashcardIdx].answer_a : flashcardQs[flashcardIdx].correct_answer_letter === 'B' ? flashcardQs[flashcardIdx].answer_b : flashcardQs[flashcardIdx].answer_c)}</div>
                    <div className="fc-explanation" dir={lang === 'ar' ? 'rtl' : 'ltr'}>{getExplanation(flashcardQs[flashcardIdx], lang, AR_CATS)}</div>
                  </div>
                </div>
                <div className="flashcard-nav">
                  <button className="nav-btn" disabled={flashcardIdx === 0} onClick={() => { setFlashcardIdx((i) => i - 1); setFlashcardFlipped(false) }}>←</button>
                  <button className="nav-btn primary" onClick={() => { setFlashcardIdx((i) => (i + 1) % flashcardQs.length); setFlashcardFlipped(false) }}>→</button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'stats' && (
          <div className="stats-dashboard">
            <h3>{t('Your Study Progress', AR_UI['Your Study Progress'])}</h3>
            <div className="stat-cards">
              <div className="stat-card">
                <span className="stat-num">{totalAttempted}</span>
                <span className="stat-lbl">{t('Questions Answered', AR_UI['Questions Answered'])}</span>
              </div>
              <div className="stat-card">
                <span className="stat-num">{accuracy}%</span>
                <span className="stat-lbl">{t('Accuracy', AR_UI.Accuracy)}</span>
              </div>
              <div className="stat-card">
                <span className="stat-num">{Math.round((totalAttempted / allQuestions.length) * 100)}%</span>
                <span className="stat-lbl">{t('Coverage', 'التغطية')}</span>
              </div>
            </div>
            <h4>{t('By Category', AR_UI['By Category'])}</h4>
            <div className="cat-stats">
              {Object.entries(byCategory).map(([cat, s]) => (
                <div key={cat} className="cat-stat-row">
                  <span>{catName(cat)}</span>
                  <span>{s.right}/{s.attempted} ({s.total} {t('total', 'الإجمالي')})</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
