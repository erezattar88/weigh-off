export type Player = { id: string; name: string; start_weight_kg: number | null; workout_target: number }
export type WeighIn = { id: string; player_id: string; date: string; weight_kg: number }
export type Workout = { id: string; player_id: string; date: string; type: string; minutes: number }
export type Tip = { id: string; title: string; body: string }

export const CONTEST_START = '2027-01-01'
export const ROUNDS = 6
export const ROUND_DAYS = 14
export const TARGET_LOSS = 0.015
export const WEIGH_INS_PER_WEEK = 3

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

const average = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const between = (list: WeighIn[], from: string, to: string) =>
  list.filter((w) => w.date >= from && w.date <= to)

export type Score = { weight: number; workouts: number; consistency: number; total: number }

export function scoreRound(
  player: Player,
  weighIns: WeighIn[],
  workouts: Workout[],
  round: number,
  now: string,
): Score {
  const from = roundStart(round)
  const to = roundEnd(round)
  const zero = { weight: 0, workouts: 0, consistency: 0, total: 0 }
  if (now < from) return zero

  const mine = weighIns
    .filter((w) => w.player_id === player.id)
    .sort((a, b) => a.date.localeCompare(b.date))
  const inRound = between(mine, from, to)

  // Starting point: average of the previous round's last week, then the
  // player's starting weight, then the first weigh-in of this round.
  const previous = between(mine, addDays(from, -7), addDays(from, -1))
  const baseline =
    round > 0 && previous.length
      ? average(previous.map((w) => w.weight_kg))
      : (player.start_weight_kg ?? inRound[0]?.weight_kg)

  // Finished rounds need a weigh-in in the final week. While a round is
  // running, use the week that ends at the latest weigh-in.
  const latest = inRound[inRound.length - 1]?.date
  const windowEnd = now > to ? to : latest
  const recent = windowEnd ? between(inRound, addDays(windowEnd, -6), windowEnd) : []

  let weight = 0
  if (baseline && recent.length) {
    const loss = (baseline - average(recent.map((w) => w.weight_kg))) / baseline
    weight = 50 * Math.min(Math.max(loss / TARGET_LOSS, 0), 1)
  }

  const done = workouts.filter((w) => w.player_id === player.id && w.date >= from && w.date <= to).length
  const workoutPoints = 35 * Math.min(done / player.workout_target, 1)

  const counted = [0, 7].reduce((sum, offset) => {
    const week = between(mine, addDays(from, offset), addDays(from, offset + 6))
    return sum + Math.min(week.length, WEIGH_INS_PER_WEEK)
  }, 0)
  const consistency = 15 * (counted / (2 * WEIGH_INS_PER_WEEK))

  return { weight, workouts: workoutPoints, consistency, total: weight + workoutPoints + consistency }
}

export const formatWeight = (kg: number) =>
  `${Number(kg.toFixed(1))} kg (${Number((kg * 2.20462).toFixed(1))} lb)`
