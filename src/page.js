// Connects the forecast, the rules and the saved data to the page.
import { BEACHES, getBeach } from './beaches.js'
import { loadForecast, saoPauloNow } from './forecast.js'
import { BOARD_TYPES, formatSize, sizeOptions } from './boards.js'
import { LEVELS, judgeHour } from './score.js'
import { tideAt } from './sea.js'
import { judgeDay, betterBeach } from './day.js'
import { loadSettings, saveSettings, addFeedback, similarSessions, applyFeedback } from './memory.js'
import { describeSurfer, pickDay, renderDay, renderTabs } from './view.js'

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

// Sessions are stored and compared by forecast size, so ones saved before the size correction still match.
const sessionConditions = ({ forecastM, windKind }) => ({ surfM: forecastM, windKind })

function judgeBeach(beach, index, settings, now) {
  const result = judgeDay(state.forecast.get(beach.id)[index], beach, settings, now, index)
  const history = result.best ? similarSessions(storage, beach.id, sessionConditions(result.best)) : { good: 0, bad: 0 }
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
  $('day').innerHTML = renderDay({ beach, day: days[i], ...judged[i], level: settings.level, better: betterBeach(beach.id, everyBeach, BEACHES, settings.level) })
  renderFeedback(beach, days[0], settings, now)
}

const showSurfer = () => { $('surfer-text').textContent = describeSurfer(loadSettings(storage)) }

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

const LEVEL_NOTE = {
  beginner: 'The most careful rules. Dangerous beaches never get a go.',
  intermediate: 'Allows bigger waves. Dangerous beaches still get no more than a maybe.',
  experienced: 'Only for surfers who can judge a beach alone. Dangerous beaches can get a go and be suggested.',
}
const form = $('settings-form'), field = name => form.elements[name]

function fillSizes(sizes) {
  for (const name of ['funMin', 'funMax', 'tooBig']) field(name).value = sizes[name]
}

function fillSettings() {
  const settings = loadSettings(storage)
  field('level').innerHTML = Object.entries(LEVELS).map(([id, l]) => `<option value="${id}">${l.name}</option>`).join('')
  field('level').value = settings.level
  $('level-note').textContent = LEVEL_NOTE[settings.level]
  $('boards').querySelectorAll('.board').forEach(row => row.remove())
  $('boards').insertAdjacentHTML('beforeend', Object.entries(BOARD_TYPES).map(([type, { name, inches }]) => {
    const own = Object.hasOwn(settings.boards, type), size = own ? settings.boards[type] : inches
    return `<div class="board"><label><input type="checkbox" name="has-${type}"${own ? ' checked' : ''}> ${name}</label>`
      + `<select name="size-${type}" aria-label="${name} size"${own ? '' : ' disabled'}>`
      + sizeOptions(type).map(n => `<option value="${n}"${n === size ? ' selected' : ''}>${formatSize(n)}</option>`).join('')
      + '</select></div>'
  }).join(''))
  fillSizes(settings)
}

function readSettings() {
  const owned = Object.keys(BOARD_TYPES).filter(type => field(`has-${type}`).checked)
  return {
    level: field('level').value,
    ...Object.fromEntries(['funMin', 'funMax', 'tooBig'].map(name => [name, Number(field(name).value)])),
    boards: Object.fromEntries(owned.map(type => [type, Number(field(`size-${type}`).value)])),
  }
}

$('beach').innerHTML = BEACHES.map(b => `<option value="${b.id}">${b.name}</option>`).join('')
$('beach').value = state.beachId
fillSettings()
showSurfer()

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
  const conditions = sessionConditions(judgeHour(hour, beach, loadSettings(storage), tideAt(today.hours, hour.time)))
  try {
    addFeedback(storage, { beachId: beach.id, time: hour.time, ...conditions, result })
    render()
    $('feedback-message').textContent = `Saved: ${beach.name} at ${hour.time.slice(11, 16)} was ${result}.`
  } catch {
    $('feedback-message').textContent = 'Your browser is blocking saved data, so this was not saved.'
  }
})
form.addEventListener('change', e => {
  $('settings-message').textContent = ''
  if (e.target.name === 'level') {
    fillSizes(LEVELS[e.target.value].sizes)
    $('level-note').textContent = LEVEL_NOTE[e.target.value]
  } else if (e.target.type === 'checkbox') {
    field(e.target.name.replace('has-', 'size-')).disabled = !e.target.checked
  }
})
form.addEventListener('submit', e => {
  e.preventDefault()
  try {
    saveSettings(storage, readSettings())
    showSurfer()
    render()
    $('settings-message').textContent = 'Saved.'
  } catch (error) {
    $('settings-message').textContent = error instanceof RangeError
      ? error.message
      : 'Your browser is blocking saved data, so this was not saved.'
  }
})
$('change-surfer').addEventListener('click', () => {
  $('settings').open = true
  $('settings').scrollIntoView()
  field('level').focus({ preventScroll: true })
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
