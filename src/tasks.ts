import {
  CHECK_IN_DAYS, CONTEST_START, ROUNDS, ROUND_DAYS, WATER_TARGET_ML, addDays, daysBetween, roundEnd, roundStart, waterOn,
  type Player, type WaterLog, type WeighIn, type Workout,
} from './scoring'

export type Task =
  | { kind: 'start-weight' }
  | { kind: 'weigh-in'; from: string; to: string }
  | { kind: 'water'; ml: number }
  | { kind: 'workouts'; left: number }

export const currentRound = (now: string) =>
  Math.min(Math.max(Math.floor(daysBetween(CONTEST_START, now) / ROUND_DAYS), 0), ROUNDS - 1)

/** The days at the end of a round in which its weigh-in counts. */
export const checkInWindow = (round: number) => ({
  from: addDays(roundEnd(round), 1 - CHECK_IN_DAYS),
  to: roundEnd(round),
})

/** What a player still has to do. Worked out from the data, nothing is stored. */
export function openTasks(
  player: Player,
  data: { weigh_ins: WeighIn[]; workouts: Workout[]; water_logs: WaterLog[] },
  now: string,
): Task[] {
  if (now < CONTEST_START || now > roundEnd(ROUNDS - 1)) return []
  const round = currentRound(now)
  const window = checkInWindow(round)
  const tasks: Task[] = []

  if (player.start_weight_kg == null) tasks.push({ kind: 'start-weight' })

  const weighed = data.weigh_ins.some(
    (w) => w.player_id === player.id && w.date >= window.from && w.date <= window.to)
  if (now >= window.from && !weighed) tasks.push({ kind: 'weigh-in', ...window })

  const ml = waterOn(data.water_logs, player.id, now)
  if (ml < WATER_TARGET_ML) tasks.push({ kind: 'water', ml })

  const done = data.workouts.filter(
    (w) => w.player_id === player.id && w.date >= roundStart(round) && w.date <= roundEnd(round)).length
  if (done < player.workout_target) tasks.push({ kind: 'workouts', left: player.workout_target - done })

  return tasks
}
