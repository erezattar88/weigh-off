export type Player = { id: string; name: string; start_weight_kg: number | null; workout_target: number }
export type WeighIn = { id: string; player_id: string; date: string; weight_kg: number }
export type Workout = { id: string; player_id: string; date: string; type: string; minutes: number }
export type WaterLog = { id: string; player_id: string; date: string; ml: number }
export type Tip = { id: string; title: string; body: string }

export const CONTEST_START = '2027-01-01'
export const ROUNDS = 6
export const ROUND_DAYS = 14
export const TARGET_LOSS = 0.015
export const CHECK_IN_DAYS = 3
export const WATER_TARGET_ML = 2000

const DAY = 86_400_000
const toDays = (date: string) => Date.parse(date + 'T00:00:00Z') / DAY
export const addDays = (date: string, n: number) =>
  new Date((toDays(date) + n) * DAY).toISOString().slice(0, 10)

export const today = () => {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const roundStart = (round: number) => addDays(CONTEST_START, round * ROUND_DAYS)
export const roundEnd = (round: number) => addDays(roundStart(round), ROUND_DAYS - 1)
export const daysBetween = (from: string, to: string) => toDays(to) - toDays(from)

const between = (list: WeighIn[], from: string, to: string) =>
  list.filter((w) => w.date >= from && w.date <= to)

export type Score = { weight: number; workouts: number; water: number; total: number }

export function scoreRound(
  player: Player,
  weighIns: WeighIn[],
  workouts: Workout[],
  water: WaterLog[],
  round: number,
  now: string,
): Score {
  const from = roundStart(round)
  const to = roundEnd(round)
  const zero = { weight: 0, workouts: 0, water: 0, total: 0 }
  if (now < from) return zero

  const mine = weighIns
    .filter((w) => w.player_id === player.id)
    .sort((a, b) => a.date.localeCompare(b.date))

  // Compare the weigh-in from the round's last days with the latest one before
  // the round, or with the starting weight.
  const checkIn = between(mine, addDays(to, 1 - CHECK_IN_DAYS), to).at(-1)
  const baseline =
    between(mine, '', addDays(from, -1)).at(-1)?.weight_kg ?? player.start_weight_kg

  let weight = 0
  if (baseline && checkIn) {
    const loss = (baseline - checkIn.weight_kg) / baseline
    weight = 70 * Math.min(Math.max(loss / TARGET_LOSS, 0), 1)
  }

  const done = workouts.filter((w) => w.player_id === player.id && w.date >= from && w.date <= to).length
  const workoutPoints = 20 * Math.min(done / player.workout_target, 1)

  // Each day is worth an equal share, earned in proportion up to the target.
  const dayShares = Array.from({ length: ROUND_DAYS }, (_, i) => addDays(from, i))
    .reduce((sum, date) => sum + Math.min(waterOn(water, player.id, date) / WATER_TARGET_ML, 1), 0)
  const waterPoints = 10 * (dayShares / ROUND_DAYS)

  return { weight, workouts: workoutPoints, water: waterPoints, total: weight + workoutPoints + waterPoints }
}

export const waterOn = (water: WaterLog[], playerId: string, date: string) =>
  water.filter((w) => w.player_id === playerId && w.date === date).reduce((sum, w) => sum + w.ml, 0)

export const formatWeight = (kg: number) =>
  `${Number(kg.toFixed(1))} kg (${Number((kg * 2.20462).toFixed(1))} lb)`

export const formatPoints = (points: number) => String(Math.round(points * 10) / 10)
