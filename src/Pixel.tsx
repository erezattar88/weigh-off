// Original pixel art, drawn as SVG squares. Each letter is a colour.
import type { Item, Mood } from './game'

const DOG = [
  '................',
  '..ee........ee..',
  '.eeeffffffffeee.',
  '.eeffffffffffee.',
  '.eeffffffffffee.',
  '..effffffffffe..',
  '...ffffffffff...',
  '...ffmmmmmmff...',
  '...fmmmkkmmmf...',
  '...fmmmmmmmmf...',
  '....mmmmmmmm....',
  '....ffffffff....',
  '...ffffffffff...',
  '...ff.ffff.ff...',
  '...mm.mmmm.mm...',
  '................',
]
const COUCH = [
  '................',
  '..pppppppppppp..',
  '.pppppppppppppp.',
  '.ppwkppppppkwpp.',
  '.pppppppppppppp.',
  'qqppkwkwkwkwppqq',
  'qqppkkkkkkkkppqq',
  'qqqqqqqqqqqqqqqq',
  'qqqqqqqqqqqqqqqq',
  '.kk..........kk.',
]

const COATS: Record<string, [string, string]> = {
  t: ['#c9772f', '#8a4b1c'],
  e: ['#9aa3ad', '#5b646e'],
  a: ['#e8c170', '#a67c32'],
}

type Dot = [x: number, y: number, w: number, color: string]
const EYES: Record<Mood, Dot[]> = {
  sleepy: [[5, 5, 2, '#222'], [9, 5, 2, '#222']],
  happy: [[5, 4, 1, '#222'], [10, 4, 1, '#222'], [7, 9, 2, '#e5566d']],
  pumped: [[5, 4, 2, '#222'], [9, 4, 2, '#222'], [5, 4, 1, '#fff'], [9, 4, 1, '#fff'], [7, 9, 2, '#e5566d'], [7, 10, 2, '#e5566d']],
}
const WEAR: Record<Item, Dot[]> = {
  collar: [[4, 11, 8, '#d62828'], [7, 12, 2, '#ffd60a']],
  glasses: [[4, 4, 3, '#111'], [9, 4, 3, '#111'], [7, 4, 2, '#111']],
  cap: [[4, 0, 8, '#1d4ed8'], [4, 1, 8, '#1d4ed8'], [2, 2, 6, '#1d4ed8']],
  crown: [[5, 0, 1, '#ffd60a'], [8, 0, 1, '#ffd60a'], [10, 0, 1, '#ffd60a'], [5, 1, 6, '#ffd60a']],
}

function grid(rows: string[], colors: Record<string, string>) {
  return rows.flatMap((row, y) => [...row].map((c, x) =>
    c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={colors[c]} />))
}

export function Dog({ id, name, mood, items, size = 64 }: {
  id: string; name: string; mood: Mood; items: Item[]; size?: number
}) {
  const [f, e] = COATS[id] ?? COATS.t
  // A crown replaces the cap.
  const worn = items.includes('crown') ? items.filter((i) => i !== 'cap') : items
  const dots = [...EYES[mood], ...worn.flatMap((i) => WEAR[i])]
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" role="img" aria-label={`${name}, ${mood}`}>
      {grid(DOG, { f, e, m: '#f6e7cb', k: '#222' })}
      {dots.map(([x, y, w, color], i) => <rect key={i} x={x} y={y} width={w} height="1.02" fill={color} />)}
    </svg>
  )
}

export function Couch({ size = 96 }: { size?: number }) {
  return (
    <svg viewBox="0 0 16 10" width={size} height={(size * 10) / 16} shapeRendering="crispEdges" role="img" aria-label="Couch monster">
      {grid(COUCH, { p: '#7c3aed', q: '#5b21b6', w: '#fff', k: '#17111f' })}
    </svg>
  )
}
