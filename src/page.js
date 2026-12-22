// Connects the forecast, the rules and the saved data to the page.
import { BEACHES, getBeach } from './beaches.js'
import { loadForecast, saoPauloNow } from './forecast.js'
import { judgeHour } from './score.js'
import { tideAt } from './sea.js'
import { judgeDay, betterBeach } from './day.js'
import { loadSettings, saveSettings, addFeedback, similarSessions, applyFeedback } from './memory.js'
import { pickDay, renderDay, renderTabs } from './view.js'

const BEACH_KEY = 'surf-rio.beach'
const MAX_AGE_MS = 60 * 60 * 1000
const $ = id => document.getElementById(id)

// Browsers can block saved data. Reading then gives nothing, and saving reports a problem.
const storage = {
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
}

const state = { beachId: savedBeach(), date: null, forecast: null, loadedAt: 0, loading: false }

function savedBeach() {
  try { return getBeach(storage.getItem(BEACH_KEY))?.id ?? BEACHES[0].id } catch { return BEACHES[0].id }
}

function judgeBeach(beach, index, settings, now) {
  const result = judgeDay(state.forecast.get(beach.id)[index], beach, settings, now, index)
  const history = result.best ? similarSessions(storage, beach.id, result.best) : { good: 0, bad: 0 }
  return { result: applyFeedback(result, history), history }
}

function render() {
  if (!state.forecast) return
  const settings = loadSettings(storage), now = saoPauloNow()
  const beach = getBeach(state.beachId), days = state.forecast.get(beach.id)
  const judged = days.map((_, i) => judgeBeach(beach, i, settings, now))
  const results = judged.map(j => j.result)
  const i = pickDay(days, results, state.date)
  state.date = days[i].date

  const everyBeach = new Map(BEACHES.map(b => [b.id, judgeBeach(b, i, settings, now).result]))
  $('beach').value = beach.id
  $('tabs').innerHTML = renderTabs(days, results, i)
  $('day').innerHTML = renderDay({ beach, day: days[i], ...judged[i], better: betterBeach(beach.id, everyBeach, BEACHES) })
  renderFeedback(beach, days[0], settings, now)
}

function pastHours(day, now) {
  return day.hours.filter(h => h.time >= day.sunrise.slice(0, 13) && h.time <= day.sunset && h.time <= now)
}

function renderFeedback(beach, today, settings, now) {
  const hours = pastHours(today, now), chosen = $('hour').value
  $('feedback').hidden = false
  $('feedback-form').hidden = !hours.length
  $('feedback-intro').textContent = hours.length
    ? `If you surfed at ${beach.name} today, your answer helps judge this beach next time.`
    : 'After you surf, come back the same day and say how it was.'
  $('hour').innerHTML = hours.map(h => `<option value="${h.time}">${h.time.slice(11, 16)}</option>`).join('')
  $('hour').value = hours.some(h => h.time === chosen) ? chosen : hours.at(-1)?.time ?? ''
}

function showError() {
  state.forecast = null
  $('tabs').innerHTML = ''
  $('feedback').hidden = true
  $('day').innerHTML = `<div class="message"><h2>Couldn't load the forecast</h2><p>Check your connection.</p><button type="button" id="retry">Try again</button></div>`
}

async function load() {
  if (state.loading) return
  state.loading = true
  try {
    state.forecast = await loadForecast(BEACHES)
    state.loadedAt = Date.now()
    render()
  } catch (error) {
    console.warn(error)
    showError()
  } finally {
    state.loading = false
  }
}

function selectBeach(id) {
  state.beachId = id
  $('feedback-message').textContent = ''
  try { storage.setItem(BEACH_KEY, id) } catch { /* the choice just isn't remembered */ }
  render()
}

function fillSettings() {
  for (const [name, value] of Object.entries(loadSettings(storage))) {
    if ($('settings-form').elements[name]) $('settings-form').elements[name].value = value
  }
}

$('beach').innerHTML = BEACHES.map(b => `<option value="${b.id}">${b.name}</option>`).join('')
$('beach').value = state.beachId
fillSettings()

$('beach').addEventListener('change', e => selectBeach(e.target.value))
$('tabs').addEventListener('click', e => {
  const tab = e.target.closest('[data-day]')
  if (!tab) return
  state.date = state.forecast.get(state.beachId)[Number(tab.dataset.day)].date
  render()
  $('tabs').querySelector('[aria-pressed="true"]').focus()
})
$('day').addEventListener('click', e => {
  const better = e.target.closest('[data-beach]')
  if (better) {
    selectBeach(better.dataset.beach)
    window.scrollTo(0, 0)
  } else if (e.target.id === 'retry') {
    $('day').innerHTML = '<p class="message">Loading the forecast</p>'
    load()
  }
})
$('feedback-form').addEventListener('click', e => {
  const { result } = e.target.dataset
  if (!result || !state.forecast) return
  const beach = getBeach(state.beachId), today = state.forecast.get(beach.id)[0]
  const hour = today.hours.find(h => h.time === $('hour').value)
  if (!hour) return
  const { surfM, windKind } = judgeHour(hour, beach, loadSettings(storage), tideAt(today.hours, hour.time))
  try {
    addFeedback(storage, { beachId: beach.id, time: hour.time, surfM, windKind, result })
    render()
    $('feedback-message').textContent = `Saved: ${beach.name} at ${hour.time.slice(11, 16)} was ${result}.`
  } catch {
    $('feedback-message').textContent = 'Your browser is blocking saved data, so this was not saved.'
  }
})
$('settings-form').addEventListener('submit', e => {
  e.preventDefault()
  const data = new FormData(e.target)
  const settings = Object.fromEntries(['funMin', 'funMax', 'tooBig'].map(k => [k, Number(data.get(k))]))
  const valid = settings.funMin > 0 && settings.funMin < settings.funMax && settings.funMax <= settings.tooBig
  try {
    saveSettings(storage, settings)
    render()
    $('settings-message').textContent = 'Saved sizes.'
  } catch {
    $('settings-message').textContent = valid
      ? 'Your browser is blocking saved data, so this was not saved.'
      : 'Each size must be bigger than the one before it.'
  }
})

// Phones keep pages open for days, so never leave an old verdict on screen.
function refresh() {
  if (document.visibilityState !== 'visible' || !state.forecast) return
  const firstDay = state.forecast.get(state.beachId)[0].date
  if (Date.now() - state.loadedAt > MAX_AGE_MS || !saoPauloNow().startsWith(firstDay)) load()
  else render()
}
document.addEventListener('visibilitychange', refresh)
setInterval(refresh, 10 * 60 * 1000)

load()
