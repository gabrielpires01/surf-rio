// The kinds of board, their usual sizes in inches, and which one fits the waves.
export const BOARD_TYPES = {
  softboard: { name: 'Softboard', inches: 96, min: 72, max: 114 },
  longboard: { name: 'Longboard', inches: 108, min: 102, max: 126 },
  funboard: { name: 'Funboard', inches: 86, min: 78, max: 102 },
  small: { name: 'Small board', inches: 76, min: 60, max: 84 },
}
export const DEFAULT_BOARDS = { softboard: 96, small: 76 }

export const formatSize = inches => `${Math.floor(inches / 12)}'${inches % 12}"`

export const sizeOptions = type => {
  const { min, max } = BOARD_TYPES[type]
  return Array.from({ length: max - min + 1 }, (_, i) => min + i)
}

export const validBoards = boards => boards !== null && typeof boards === 'object' && Object.keys(boards).length > 0
  && Object.entries(boards).every(([type, inches]) => Object.hasOwn(BOARD_TYPES, type)
    && Number.isInteger(inches) && inches >= BOARD_TYPES[type].min && inches <= BOARD_TYPES[type].max)

const STRONG_M = 1.4

// Best board first. Bigger boards catch weak waves; smaller ones need push and experience.
function preference(level, surfM, push) {
  if (level === 'beginner') return push ? ['funboard', 'small', 'softboard', 'longboard'] : ['softboard', 'longboard', 'funboard', 'small']
  if (!push) return ['longboard', 'funboard', 'softboard', 'small']
  return level === 'experienced' || surfM >= STRONG_M
    ? ['small', 'funboard', 'longboard', 'softboard']
    : ['funboard', 'small', 'longboard', 'softboard']
}

export function pickBoard(boards, level, surfM, push, wavesHavePush = push) {
  const type = preference(level, surfM, push).find(t => Object.hasOwn(boards, t))
  return { type, inches: boards[type], note: type === 'small' ? (wavesHavePush ? 'push' : 'weak') : null }
}
