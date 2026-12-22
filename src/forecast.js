// Loads the open-sea forecast from Open-Meteo and joins sea and wind into one list of hours per day.
const SEA = {
  swellM: 'swell_wave_height', swellDir: 'swell_wave_direction', swellS: 'swell_wave_period',
  windWaveM: 'wind_wave_height', waveDir: 'wave_direction', seaLevelM: 'sea_level_height_msl',
}
const SWELL2 = { swell2M: 'secondary_swell_wave_height', swell2Dir: 'secondary_swell_wave_direction', swell2S: 'secondary_swell_wave_period' }
const WIND = { windKmh: 'wind_speed_10m', windDir: 'wind_direction_10m', gustKmh: 'wind_gusts_10m' }
const TIMEOUT_MS = 15000

// A second wave forecast, from the American weather service. It only tells us how sure to be, so the page works without it.
const SECOND = { model: 'ncep_gfswave025', timeoutMs: 6000 }
const { seaLevelM, ...SECOND_SEA } = SEA

const pick = (fields, hourly, i) =>
  Object.fromEntries(Object.entries(fields).map(([name, source]) => [name, hourly[source][i]]))

export function parseForecast(beaches, marine, wind, second = null) {
  for (const source of [marine, wind]) {
    if (!Array.isArray(source) || source.length !== beaches.length) throw new Error('Forecast has the wrong number of locations')
  }
  return new Map(beaches.map((beach, b) => [beach.id, parseDays(marine[b], wind[b], second?.[b])]))
}

const complete = hour => Object.values(hour).every(v => v !== null && v !== undefined)

// Many hours have no second swell, so a missing one counts as none instead of dropping the hour.
function secondSwell(hourly, i) {
  const swell = Object.fromEntries(Object.entries(SWELL2).map(([name, source]) => [name, hourly[source]?.[i]]))
  return complete(swell) ? swell : { swell2M: 0, swell2Dir: 0, swell2S: 0 }
}

function parseDays(sea, air, other) {
  const windIndex = new Map(air.hourly.time.map((time, i) => [time, i]))
  const hours = sea.hourly.time
    .map((time, i) => ({ time, ...pick(SEA, sea.hourly, i), ...secondSwell(sea.hourly, i), ...pick(WIND, air.hourly, windIndex.get(time)) }))
    .filter(complete)
  const otherIndex = new Map(other?.hourly?.time?.map((time, i) => [time, i]))
  const second = hours.filter(h => otherIndex.has(h.time))
    .map(h => ({ ...h, ...pick(SECOND_SEA, other.hourly, otherIndex.get(h.time)), ...secondSwell(other.hourly, otherIndex.get(h.time)) }))
    .filter(complete)
  return air.daily.time.map((date, i) => ({
    date, sunrise: air.daily.sunrise[i], sunset: air.daily.sunset[i],
    hours: hours.filter(h => h.time.startsWith(date)),
    second: second.filter(h => h.time.startsWith(date)),
  }))
}

export async function loadForecast(beaches, fetchFn = fetch) {
  const load = async (endpoint, params, timeoutMs = TIMEOUT_MS) => {
    const url = new URL(endpoint)
    url.search = new URLSearchParams({
      latitude: beaches.map(b => b.lat).join(), longitude: beaches.map(b => b.lon).join(),
      timezone: 'America/Sao_Paulo', forecast_days: '5', ...params,
    })
    const response = await fetchFn(url, { signal: AbortSignal.timeout(timeoutMs) })
    if (!response.ok) throw new Error(`Forecast request failed (${response.status})`)
    return response.json()
  }
  const SEA_URL = 'https://marine-api.open-meteo.com/v1/marine'
  const [marine, wind, second] = await Promise.all([
    load(SEA_URL, { hourly: Object.values({ ...SEA, ...SWELL2 }).join() }),
    load('https://api.open-meteo.com/v1/forecast', { hourly: Object.values(WIND).join(), daily: 'sunrise,sunset' }),
    load(SEA_URL, { hourly: Object.values({ ...SECOND_SEA, ...SWELL2 }).join(), models: SECOND.model }, SECOND.timeoutMs).catch(() => null),
  ])
  return parseForecast(beaches, marine, wind, Array.isArray(second) && second.length === beaches.length ? second : null)
}

const clock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo', hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
})

export function saoPauloNow(date = new Date()) {
  const p = Object.fromEntries(clock.formatToParts(date).map(x => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}
