// Sea and sky facts: angles, wind type, estimated surf height, tide and moon.
const clamp = (x, min, max) => Math.min(max, Math.max(min, x))

export function angleBetween(a, b) {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

// windDir is where the wind comes from, so wind from behind the beach is offshore.
export function windKind(windDir, facing) {
  const angle = angleBetween(windDir, facing)
  if (angle <= 60) return 'onshore'
  return angle >= 120 ? 'offshore' : 'cross'
}

// Share of a wave that reaches the beach: all of it inside the swell window, fading to 20% at 40° outside.
function exposure(dir, { swellFrom, swellTo }) {
  const width = (swellTo - swellFrom + 360) % 360
  if ((dir - swellFrom + 360) % 360 <= width) return 1
  const outside = Math.min(angleBetween(dir, swellFrom), angleBetween(dir, swellTo))
  return 1 - 0.8 * clamp(outside / 40, 0, 1)
}

// Swell size as it stands up near the shore: longer periods carry more energy, so they get taller.
const standingSwell = hour => hour.swellM * clamp(hour.swellS / 9, 0.7, 1.3)

// Size from the forecast alone. It runs bigger than what people see, so safety limits and board choice use it.
export function forecastHeight(hour, beach) {
  const swell = standingSwell(hour) * exposure(hour.swellDir, beach)
  const chop = hour.windWaveM * exposure(hour.waveDir, beach)
  return beach.gain * Math.hypot(swell, chop)
}

// Reporters on the sand saw about 0.65 of the forecast size (18 dated RicoSurf reports from 2022 to 2026, 12 beaches).
const SEEN_SHARE = 0.65

// Rough size at the beach in metres, as a surfer would see it.
export const surfHeight = (hour, beach) => SEEN_SHARE * forecastHeight(hour, beach)

// Size without any shelter. Shelter is only a guess, so safety is judged on this too.
export const openSeaHeight = hour => Math.hypot(standingSwell(hour), hour.windWaveM)

export const mostlyChop = (hour, beach) =>
  hour.windWaveM * exposure(hour.waveDir, beach) >= standingSwell(hour) * exposure(hour.swellDir, beach)

// Swell energy out at sea in kJ per metre of crest over one deep-water wavelength:
// (1/8) x density x gravity x height² x wavelength, where wavelength = gravity x period² / 2π.
export const swellEnergy = ({ swellM, swellS }) => (1025 * 9.81 / 8) * (9.81 / (2 * Math.PI)) * (swellM * swellS) ** 2 / 1000

export function tideAt(hours, time) {
  const levels = hours.map(h => h.seaLevelM)
  const i = hours.findIndex(h => h.time === time)
  const min = Math.min(...levels), max = Math.max(...levels)
  const share = max > min ? (levels[i] - min) / (max - min) : 0.5
  const last = i === levels.length - 1
  const change = last ? levels[i] - (levels[i - 1] ?? levels[i]) : levels[i + 1] - levels[i]
  return {
    level: share < 1 / 3 ? 'low' : share > 2 / 3 ? 'high' : 'mid',
    trend: change >= 0 ? 'rising' : 'falling',
  }
}

const LUNAR_MONTH_DAYS = 29.530588853
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)

export function moonPhase(date) {
  const months = (date.getTime() - NEW_MOON) / 86400000 / LUNAR_MONTH_DAYS
  const age = months - Math.floor(months)
  if (age < 1 / 16 || age >= 15 / 16) return 'new'
  if (age < 7 / 16) return 'waxing'
  return age < 9 / 16 ? 'full' : 'waning'
}
