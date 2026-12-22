// Judges one hour at one beach for this surfer. Rules only ever lower the rating.
import { DEFAULT_BOARDS, pickBoard } from './boards.js'
import { forecastHeight, mostlyChop, openSeaHeight, orderSwells, secondSwellMatters, surfHeight, swellEnergy, windKind } from './sea.js'

// Sizes in metres, wind from the land in km/h: [poor, very poor].
// dangerMaxM / careMaxM: up to what forecast size, before the correction for what people see, dangerous beaches get a "maybe" and careful ones a "go". null means no limit.
export const LEVELS = {
  beginner: { name: 'Beginner', sizes: { funMin: 0.5, funMax: 1.0, tooBig: 1.2 }, dangerMaxM: 0.6, careMaxM: 0.7, offshore: [20, 30], pushS: 9 },
  intermediate: { name: 'Intermediate', sizes: { funMin: 0.7, funMax: 1.5, tooBig: 1.8 }, dangerMaxM: 1.2, careMaxM: 1.2, offshore: [30, 40], pushS: 8 },
  experienced: { name: 'Experienced', sizes: { funMin: 0.8, funMax: 2.2, tooBig: 3.0 }, dangerMaxM: null, careMaxM: null, offshore: [30, 40], pushS: 8 },
}

export const DEFAULT_SETTINGS = { level: 'beginner', ...LEVELS.beginner.sizes, boards: DEFAULT_BOARDS }

const RATINGS = ['no', 'maybe', 'go']
const WIND_LIMITS = { cross: [20, 25], onshore: [15, 25] } // km/h: [poor, very poor]
const OPPOSITE_TIDE = { low: 'high', high: 'low' }
const PUSH_MIN_M = 0.8
const MIN_ENERGY_KJ = 100 // below this, many beaches are barely surfable (surf-forecast.com)
const BIG_SEA = 1.5 // times the surfer's limit: too risky even where the beach looks sheltered

export const ratingRank = rating => RATINGS.indexOf(rating)

export const effectiveWind = hour => Math.max(hour.windKmh, 0.6 * hour.gustKmh)

export function judgeHour(forecastHour, beach, settings, tide) {
  const hour = orderSwells(forecastHour, beach)
  const { level, funMin, funMax, tooBig, boards } = settings
  const { dangerMaxM, careMaxM, offshore, pushS } = LEVELS[level]
  const surfM = surfHeight(hour, beach), forecastM = forecastHeight(hour, beach)
  const kind = windKind(hour.windDir, beach.facing)
  const wind = effectiveWind(hour)
  const [poor, veryPoor] = kind === 'offshore' ? offshore : WIND_LIMITS[kind]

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

  const chop = mostlyChop(hour, beach)
  if (hour.swellS < 7 || chop) limit('maybe', 'weak')
  else if (surfM >= funMin && swellEnergy(hour) < MIN_ENERGY_KJ) limit('maybe', 'low-energy')
  if (tide.level === OPPOSITE_TIDE[beach.bestTide]) limit('maybe', 'tide')
  if (beach.beginnerDanger === 'high' && dangerMaxM !== null) limit(forecastM > dangerMaxM ? 'no' : 'maybe', 'danger')
  if (beach.beginnerDanger === 'medium' && careMaxM !== null && forecastM > careMaxM) limit('maybe', 'care')

  // Beginners get the board for strong waves only on a clean "go". safeBoard is used if the verdict is lowered later.
  const push = forecastM >= PUSH_MIN_M && hour.swellS >= pushS && !chop
  const choose = ok => pickBoard(boards, level, forecastM, push && ok, push)
  const board = rating === 'no' ? null : choose(level !== 'beginner' || rating === 'go')
  return { ...hour, secondSwell: secondSwellMatters(hour, beach), rating, surfM, forecastM, windKind: kind, tide, reasons, board, safeBoard: choose(level !== 'beginner') }
}
