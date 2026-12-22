// Judges one hour at one beach for this surfer. Rules only ever lower the rating.
import { mostlyChop, openSeaHeight, surfHeight, windKind } from './sea.js'

export const DEFAULT_SETTINGS = { funMin: 0.5, funMax: 1.0, tooBig: 1.2 } // metres

const RATINGS = ['no', 'maybe', 'go']
const WIND_LIMITS = { offshore: [20, 30], cross: [20, 25], onshore: [15, 25] } // km/h: [poor, very poor]
const OPPOSITE_TIDE = { low: 'high', high: 'low' }
const DANGER_BEACH_MAX_M = 0.6
const CARE_BEACH_MAX_M = 0.7
const BIG_SEA = 1.5 // times the surfer's limit: too risky even where the beach looks sheltered

export const ratingRank = rating => RATINGS.indexOf(rating)

export const effectiveWind = hour => Math.max(hour.windKmh, 0.6 * hour.gustKmh)

export function judgeHour(hour, beach, settings, tide) {
  const { funMin, funMax, tooBig } = settings
  const surfM = surfHeight(hour, beach)
  const kind = windKind(hour.windDir, beach.facing)
  const wind = effectiveWind(hour)
  const [poor, veryPoor] = WIND_LIMITS[kind]

  let rating = 'go'
  const reasons = []
  const limit = (highest, reason) => {
    if (ratingRank(highest) < ratingRank(rating)) rating = highest
    reasons.push(reason)
  }

  if (surfM > tooBig) limit('no', 'too-big')
  else if (surfM > funMax) limit('maybe', 'big')
  else if (surfM < 0.7 * funMin) limit('no', 'flat')
  else if (surfM < funMin) limit('maybe', 'small')

  const openSeaM = openSeaHeight(hour)
  if (surfM <= tooBig && openSeaM > tooBig) limit(openSeaM > BIG_SEA * tooBig ? 'no' : 'maybe', 'big-sea')

  // Strong wind from the land carries a beginner away from the beach.
  if (wind > veryPoor) limit('no', kind === 'offshore' ? 'wind-out' : 'wind-bad')
  else if (wind > poor) limit('maybe', kind === 'offshore' ? 'wind-out' : 'wind-poor')

  if (hour.swellS < 7 || mostlyChop(hour, beach)) limit('maybe', 'weak')
  if (tide.level === OPPOSITE_TIDE[beach.bestTide]) limit('maybe', 'tide')
  if (beach.beginnerDanger === 'high') limit(surfM > DANGER_BEACH_MAX_M ? 'no' : 'maybe', 'danger')
  if (beach.beginnerDanger === 'medium' && surfM > CARE_BEACH_MAX_M) limit('maybe', 'care')

  return { ...hour, rating, surfM, windKind: kind, tide, reasons, board: chooseBoard(rating, surfM, hour.swellS) }
}

// The 6'4" needs waves with push. When in doubt, the softboard.
function chooseBoard(rating, surfM, swellS) {
  if (rating === 'no') return null
  return rating === 'go' && surfM >= 0.8 && swellS >= 9 ? `6'4"` : 'softboard'
}
