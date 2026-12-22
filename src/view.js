// Turns results into HTML. No browser access here, so it can be tested alone.
import { BOARD_TYPES, formatSize } from './boards.js'
import { LEVELS } from './score.js'
import { moonPhase, swellEnergy } from './sea.js'

const VERDICT = { go: 'GO', maybe: 'MAYBE', no: "DON'T GO" }
const TAB_WORD = { go: 'Go', maybe: 'Maybe', no: "Don't go" }

const REASONS = {
  'too-big': 'The waves are bigger than your limit.',
  big: 'The waves are on the big side for you.',
  small: 'The waves are small, so expect short, slow rides.',
  flat: 'The waves are too small for you.',
  'wind-bad': 'Strong wind ruins the waves.',
  'wind-poor': 'The wind makes the waves messy.',
  weak: 'The waves come close together and have little push.',
  'low-energy': 'The swell has little energy (under 100 kJ), so expect weak waves.',
  tide: 'The tide is at the wrong end for this beach.',
  danger: 'This beach is dangerous at your level. It gets a maybe only when the waves are small.',
  short: 'The good spell lasts only about an hour.',
  'big-sea': "The swell out at sea is big, so the waves here may be bigger than this estimate.",
  'wind-out': 'Strong wind from the land can push you out to sea.',
  care: 'At this size, this beach is better for experienced surfers.',
  'too-big-other': 'At other hours that day the waves are too big for you.',
  'your-history': 'You had bad sessions here in conditions like these.',
}

const WIND = {
  offshore: 'from the land, which keeps the waves clean',
  onshore: 'from the sea, which breaks the waves up',
  cross: 'from the side',
}
const LIGHT_SEA_WIND = 'from the sea, but too light to matter much'
const BOARD_NOTE = {
  push: ', because the waves have enough push for it',
  weak: '. It will be hard work, because the waves have little push',
}
const MOON = {
  new: 'New moon: bigger tide changes than usual.',
  full: 'Full moon: bigger tide changes than usual.',
  waxing: 'The moon is growing and only matters through the tide.',
  waning: 'The moon is shrinking and only matters through the tide.',
}
const POINTS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest']
const BODY = [[0.3, 'ankle high'], [0.6, 'knee high'], [1.1, 'waist high'], [1.4, 'chest high'], [1.8, 'head high']]

function windText({ windKind, reasons }) {
  if (reasons.includes('wind-out')) return 'from the land out to sea'
  return windKind === 'onshore' && !reasons.some(r => r.startsWith('wind-')) ? LIGHT_SEA_WIND : WIND[windKind]
}
// Bands from surf-forecast.com: around 100 kJ is just about surfable at many beaches, 200 to 1000 is increasingly punchy.
const ENERGY = [[100, 'weak'], [200, 'just enough at many beaches'], [1000, 'punchy']]
function energyText(hour) {
  const kj = swellEnergy(hour)
  const word = ENERGY.find(([limit]) => kj < limit)?.[1] ?? 'heavy'
  const amount = kj < 10 ? 'under 10' : `about ${Math.round(kj / 10) * 10}`
  return `Swell energy: ${amount} kJ, which is ${word}.`
}
const compass = degrees => POINTS[Math.round(degrees / 45) % 8]
const clock = time => time.slice(11, 16)
const sentence = text => text[0].toUpperCase() + text.slice(1)
export const bodyHeight = metres => BODY.find(([limit]) => metres < limit)?.[1] ?? 'over your head'

export function dayName(date, index) {
  if (index === 0) return 'Today'
  const d = new Date(`${date}T12:00:00Z`)
  return `${d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })} ${d.getUTCDate()}`
}

const boardName = ({ type, inches }) => `${BOARD_TYPES[type].name} ${formatSize(inches)}`

export function describeSurfer({ level, boards }) {
  const names = Object.keys(BOARD_TYPES).filter(type => Object.hasOwn(boards, type))
    .map(type => `a ${boardName({ type, inches: boards[type] }).toLowerCase()}`)
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
  return `${LEVELS[level].name} with ${list}`
}

export const firstUsefulDay = results => (results[0].status === 'over' && results.length > 1 ? 1 : 0)

// Keeps the day the surfer was looking at, unless that day has passed.
export function pickDay(days, results, date) {
  const i = days.findIndex(d => d.date === date)
  return i >= 0 ? i : firstUsefulDay(results)
}

export function renderTabs(days, results, selected) {
  return days.map((day, i) => {
    const { status, rating } = results[i]
    const word = status === 'over' ? 'Over' : status === 'no-data' ? 'No data' : TAB_WORD[rating]
    return `<button type="button" class="tab" data-day="${i}" data-rating="${rating ?? 'none'}" aria-pressed="${i === selected}">`
      + `<span class="tab-day">${dayName(day.date, i)}</span><span class="tab-word">${word}</span></button>`
  }).join('')
}

export function renderDay({ beach, day, result, better, history, level = 'beginner' }) {
  if (result.status !== 'ok') return renderNoVerdict(result.status) + renderCaution(beach, level) + renderBeach(beach)
  const { rating, window, best, confidence, secondRating } = result
  return `
    <section class="flag" data-rating="${rating}">
      <p class="verdict">${VERDICT[rating]}</p>
      ${window ? `<p class="window">Best time: ${clock(window.from)} to ${clock(window.to)}</p>` : '<p class="window">No good time in the daylight left</p>'}
    </section>
    ${renderCaution(beach, level)}
    <section class="facts">
      <h2>Around ${clock(best.time)}</h2>
      <dl>
        <div><dt>Waves</dt><dd>About ${best.surfM.toFixed(1)} m, ${bodyHeight(best.surfM)} (estimate). One every ${Math.round(best.swellS)} seconds, from the ${compass(best.swellDir)}.${best.secondSwell ? ` A second swell comes from the ${compass(best.swell2Dir)}, one wave every ${Math.round(best.swell2S)} seconds.` : ''} ${energyText(best)}</dd></div>
        <div><dt>Wind</dt><dd>${Math.round(best.windKmh)} km/h, gusts to ${Math.round(best.gustKmh)}. It blows ${windText(best)}.</dd></div>
        <div><dt>Tide</dt><dd>${sentence(best.tide.level)} and ${best.tide.trend}. <small>${MOON[moonPhase(new Date(`${day.date}T15:00:00Z`))]}</small></dd></div>
        ${best.board ? `<div><dt>Board</dt><dd>${boardName(best.board)}${BOARD_NOTE[best.board.note] ?? ''}</dd></div>` : ''}
      </dl>
    </section>
    <section class="why">
      <h2>Why</h2>
      ${best.reasons.length
        ? `<ul>${best.reasons.map(code => `<li>${REASONS[code]}</li>`).join('')}</ul>`
        : '<p>The size suits you and the wind is friendly.</p>'}
      ${history.good + history.bad ? `<p>You surfed here in similar conditions before: ${history.good} good and ${history.bad} bad.</p>` : ''}
      <p class="sure">How sure: ${confidence}.${secondRating && secondRating !== rating ? ` A second forecast says ${TAB_WORD[secondRating].toLowerCase()}.` : ''} The forecast can't see sandbanks, so watch the sea for ten minutes before you paddle out.</p>
    </section>
    ${beach.reportUrl || beach.windUrl ? renderChecks(beach) : ''}
    ${better ? renderBetter(better, level) : ''}
    ${renderBeach(beach)}`
}

function renderNoVerdict(status) {
  const [title, text] = status === 'over'
    ? ['Over for today', 'There is no daylight left to surf. Check the next days.']
    : ['No forecast', 'The forecast has no data for this day. Try again later.']
  return `<section class="flag" data-rating="none"><p class="verdict">${title}</p><p class="window">${text}</p></section>`
}

const renderChecks = ({ reportUrl, windUrl }) => `
    <section class="report">
      <h2>Before you drive</h2>
      ${reportUrl ? `<p><a href="${reportUrl}" target="_blank" rel="noopener">RicoSurf's beach report</a> says what the waves look like, usually early each morning. It is in Portuguese. Check its date first.</p>` : ''}
      ${windUrl ? `<p><a href="${windUrl}" target="_blank" rel="noopener">Windguru</a> shows the wind measured near this beach now, under "Live Wind". It is in knots: 10 knots is about 19 km/h.</p>` : ''}
    </section>`

const renderBetter = ({ beach, result, far }, level) => `
    <section class="better">
      <h2>Better that day</h2>
      <button type="button" data-beach="${beach.id}">${beach.name}: ${TAB_WORD[result.rating].toLowerCase()}, ${clock(result.window.from)} to ${clock(result.window.to)}${far ? ', but a long drive' : ''}${level === 'beginner' && beach.beginnerDanger === 'medium' ? ', take extra care' : ''}</button>
    </section>`

const CAUTION = {
  beginner: {
    high: '<p class="danger">Dangerous for beginners</p>',
    medium: '<p class="care">Take extra care here as a beginner</p>',
  },
  intermediate: { high: '<p class="care">A beach for experienced surfers. Take extra care</p>' },
  experienced: {},
}
const renderCaution = (beach, level) => CAUTION[level][beach.beginnerDanger] ?? ''

const renderBeach = beach => `
    <section class="beach">
      <h2>About ${beach.name}</h2>
      <p>${beach.notes}</p>
    </section>`
