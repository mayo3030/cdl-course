import { useState, useEffect, useCallback } from 'react'

const STORAGE_KEYS = {
  progress: 'cdl_progress',
  bookmarks: 'cdl_bookmarks',
}

function makeKey(category, number) {
  return `${category}|${number}`
}

export function useProgress() {
  const [progress, setProgressState] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.progress) || '{}')
    } catch {
      return {}
    }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(progress))
  }, [progress])

  const recordAnswer = useCallback((category, number, isCorrect) => {
    const key = makeKey(category, number)
    setProgressState((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        last: isCorrect ? 'right' : 'wrong',
        attempted: (prev[key]?.attempted || 0) + 1,
        right: (prev[key]?.right || 0) + (isCorrect ? 1 : 0),
      },
    }))
  }, [])

  const getProgress = useCallback(() => progress, [progress])

  return { progress, recordAnswer, getProgress }
}

export function useBookmarks() {
  const [bookmarks, setBookmarks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.bookmarks) || '{}')
    } catch {
      return {}
    }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks))
  }, [bookmarks])

  const toggleBookmark = useCallback((category, number) => {
    const key = makeKey(category, number)
    setBookmarks((prev) => {
      const next = { ...prev }
      if (next[key]) delete next[key]
      else next[key] = true
      return next
    })
  }, [])

  const isBookmarked = useCallback(
    (category, number) => !!bookmarks[makeKey(category, number)],
    [bookmarks]
  )

  const getBookmarks = useCallback(() => bookmarks, [bookmarks])

  return { bookmarks, toggleBookmark, isBookmarked, getBookmarks }
}
