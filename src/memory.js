// Remembers the surfer's settings and past sessions in the browser. Unreadable data counts as none.
import { DEFAULT_SETTINGS } from './score.js'

const SETTINGS_KEY = 'surf-rio.settings'
const SESSIONS_KEY = 'surf-rio.sessions'
const SIMILAR_M = 0.25

function read(storage, key) {
  try { return JSON.parse(storage.getItem(key)) } catch { return null }
}

const validSettings = s => s !== null && typeof s === 'object'
  && [s.funMin, s.funMax, s.tooBig].every(Number.isFinite)
  && s.funMin > 0 && s.funMin < s.funMax && s.funMax <= s.tooBig

export function loadSettings(storage) {
  const saved = read(storage, SETTINGS_KEY)
  return validSettings(saved) ? saved : { ...DEFAULT_SETTINGS }
}

export function saveSettings(storage, settings) {
  if (!validSettings(settings)) throw new Error('The sizes must go up: fun from, fun up to, too big')
  storage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

function loadSessions(storage) {
  const saved = read(storage, SESSIONS_KEY)
  return Array.isArray(saved) ? saved.filter(s => s !== null && typeof s === 'object') : []
}

export function addFeedback(storage, session) {
  const others = loadSessions(storage).filter(s => s.beachId !== session.beachId || s.time !== session.time)
  storage.setItem(SESSIONS_KEY, JSON.stringify([...others, session]))
}

export function similarSessions(storage, beachId, { surfM, windKind }) {
  const similar = loadSessions(storage).filter(s =>
    s.beachId === beachId && s.windKind === windKind && Math.abs(s.surfM - surfM) <= SIMILAR_M)
  const count = result => similar.filter(s => s.result === result).length
  return { good: count('good'), bad: count('bad') }
}

// Bad history can make a "go" more careful. Good history never overrides the safety limits.
export function applyFeedback(dayResult, { good, bad }) {
  if (dayResult.rating !== 'go' || bad < 2 || good > 0) return dayResult
  const best = { ...dayResult.best, rating: 'maybe', board: 'softboard', reasons: [...dayResult.best.reasons, 'your-history'] }
  return { ...dayResult, rating: 'maybe', best }
}
