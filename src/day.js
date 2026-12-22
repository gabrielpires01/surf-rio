// Turns a day of hours into one verdict with a best window, and compares beaches.
import { tideAt } from './sea.js'
import { effectiveWind, judgeHour, ratingRank } from './score.js'

const FAR_KM = 40
const LEVELS = ['low', 'medium', 'high']
const hourOf = time => Number(time.slice(11, 13))
const endOf = time => `${time.slice(0, 11)}${String(hourOf(time) + 1).padStart(2, '0')}:00`
const windowLength = ({ window }) => hourOf(window.to) - hourOf(window.from)

// The day's verdict from our forecast. A second forecast that says something else makes us less sure.
export function judgeDay(day, beach, settings, now, dayIndex) {
  const result = judgeForecast(day, beach, settings, now, dayIndex)
  const second = judgeForecast({ ...day, hours: day.second ?? [] }, beach, settings, now, dayIndex)
  const comparable = second.status === 'ok' && second.hours.length === result.hours.length
  if (!comparable || second.rating === result.rating) return { ...result, secondRating: null }
  return { ...result, secondRating: second.rating, confidence: LEVELS[Math.max(0, LEVELS.indexOf(result.confidence) - 1)] }
}

function judgeForecast(day, beach, settings, now, dayIndex) {
  const confidence = confidenceFor(dayIndex, beach)
  const nothing = status => ({ status, rating: null, window: null, best: null, hours: [], confidence })
  if (now >= `${day.sunset.slice(0, 13)}:00`) return nothing('over')

  const hours = day.hours
    .filter(h => h.time >= day.sunrise && endOf(h.time) <= day.sunset && endOf(h.time) > now)
    .map(h => judgeHour(h, beach, settings, tideAt(day.hours, h.time)))
  if (!hours.length) return nothing('no-data')

  const rating = hours.reduce((top, h) => (ratingRank(h.rating) > ratingRank(top) ? h.rating : top), 'no')
  if (rating === 'no') {
    const best = hours.reduce((calm, h) => (effectiveWind(h) < effectiveWind(calm) ? h : calm))
    return { status: 'ok', rating, window: null, best: noteBigHours(best, hours), hours, confidence }
  }

  // Among the hours with the day's rating, the best time is when the fewest things are wrong.
  const fewest = Math.min(...hours.filter(h => h.rating === rating).map(h => h.reasons.length))
  const run = longestRun(hours, h => h.rating === rating && h.reasons.length === fewest)
  const window = { from: run[0].time, to: endOf(run.at(-1).time) }
  const best = noteBigHours(run[Math.floor((run.length - 1) / 2)], hours)
  if (rating === 'go' && run.length === 1) {
    const short = { ...best, rating: 'maybe', board: best.safeBoard, reasons: ['short', ...best.reasons] }
    return { status: 'ok', rating: 'maybe', window, best: short, hours, confidence }
  }
  return { status: 'ok', rating, window, best, hours, confidence }
}

// A calm hour must not hide that the sea is too big at other hours.
function noteBigHours(best, hours) {
  const hidden = !best.reasons.includes('too-big') && hours.some(h => h.reasons.includes('too-big'))
  return hidden ? { ...best, reasons: [...best.reasons, 'too-big-other'] } : best
}

function longestRun(hours, fits) {
  let longest = [], current = []
  for (const h of hours) {
    if (!fits(h)) { current = []; continue }
    const follows = current.length && endOf(current.at(-1).time) === h.time
    current = follows ? [...current, h] : [h]
    if (current.length > longest.length) longest = current
  }
  return longest
}

function confidenceFor(dayIndex, beach) {
  const level = dayIndex <= 1 ? 2 : dayIndex <= 3 ? 1 : 0
  return LEVELS[Math.min(level, LEVELS.indexOf(beach.confidence))] // never surer than the beach profile
}

function distanceKm(a, b) {
  const north = (a.lat - b.lat) * 111, east = (a.lon - b.lon) * 111 * Math.cos(a.lat * Math.PI / 180)
  return Math.hypot(north, east)
}

// Same verdict: nearby beats a long drive and a shorter long drive beats a longer one, then no extra care needed, then the longer window.
export function betterBeach(beachId, results, beaches, level = 'beginner') {
  const needsCare = beach => level === 'beginner' && beach.beginnerDanger === 'medium'
  const chosen = ratingRank(results.get(beachId).rating)
  const home = beaches.find(b => b.id === beachId)
  const options = beaches
    .map(beach => ({ beach, result: results.get(beach.id), km: distanceKm(home, beach) }))
    .map(option => ({ ...option, far: option.km > FAR_KM }))
    .filter(({ beach, result }) => (level === 'experienced' || beach.beginnerDanger !== 'high')
      && ratingRank(result.rating) >= 1 && ratingRank(result.rating) > chosen)
    .sort((a, b) => ratingRank(b.result.rating) - ratingRank(a.result.rating)
      || a.far - b.far
      || (a.far ? a.km - b.km : 0)
      || needsCare(a.beach) - needsCare(b.beach)
      || windowLength(b.result) - windowLength(a.result)
      || LEVELS.indexOf(b.beach.confidence) - LEVELS.indexOf(a.beach.confidence))
  return options[0] ?? null
}
