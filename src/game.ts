// Game layer. Everything here is worked out from logged data; none of it changes scores.
import {
  ROUNDS, ROUND_DAYS, WATER_TARGET_ML, addDays, roundEnd, roundStart, scoreRound, waterOn,
  type Player, type WaterLog, type WeighIn, type Workout,
} from './scoring'
import { currentRound } from './tasks'

type Data = { players: Player[]; weigh_ins: WeighIn[]; workouts: Workout[]; water_logs: WaterLog[] }

function roundProgress(player: Player, data: Data, round: number) {
  const from = roundStart(round)
  const to = roundEnd(round)
  const mine = (x: { player_id: string; date: string }) =>
    x.player_id === player.id && x.date >= from && x.date <= to
  return {
    // Capped at the target, so extra sessions earn nothing.
    workouts: Math.min(data.workouts.filter(mine).length, player.workout_target),
    waterDays: Array.from({ length: ROUND_DAYS }, (_, i) => addDays(from, i))
      .filter((d) => waterOn(data.water_logs, player.id, d) >= WATER_TARGET_ML).length,
    weighIns: Math.min(data.weigh_ins.filter(mine).length, 1),
  }
}

const roundsSoFar = (now: string) => Array.from({ length: currentRound(now) + 1 }, (_, i) => i)

export function xpFor(player: Player, data: Data, now: string) {
  return roundsSoFar(now).reduce((sum, round) => {
    const p = roundProgress(player, data, round)
    return sum + p.workouts * 20 + p.waterDays * 15 + p.weighIns * 50
  }, 0)
}
export const levelFor = (xp: number) => Math.floor(xp / 100) + 1

export const REWARDS = [
  { level: 2, item: 'collar' },
  { level: 4, item: 'glasses' },
  { level: 6, item: 'cap' },
  { level: 10, item: 'crown' },
] as const
export type Item = (typeof REWARDS)[number]['item']
export const itemsFor = (level: number): Item[] => REWARDS.filter((r) => level >= r.level).map((r) => r.item)

export function badgesFor(player: Player, data: Data, now: string) {
  const days = [...new Set(data.water_logs.filter((w) => w.player_id === player.id).map((w) => w.date))]
    .filter((d) => waterOn(data.water_logs, player.id, d) >= WATER_TARGET_ML)
  const streak = days.some((d) => Array.from({ length: 7 }, (_, i) => addDays(d, i)).every((x) => days.includes(x)))
  const badges: string[] = []
  if (data.weigh_ins.some((w) => w.player_id === player.id)) badges.push('First weigh-in')
  if (streak) badges.push('7-day water streak')
  if (roundsSoFar(now).some((r) => roundProgress(player, data, r).workouts >= player.workout_target))
    badges.push('Workout target smashed')
  return badges
}

/** Shared enemy for the round: falls when the team completes 70% of all tasks. */
export function boss(data: Data, now: string) {
  const round = currentRound(now)
  let possible = 0
  let done = 0
  for (const player of data.players) {
    const p = roundProgress(player, data, round)
    possible += player.workout_target + ROUND_DAYS + 1
    done += p.workouts + p.waterDays + p.weighIns
  }
  const max = Math.ceil(possible * 0.7)
  return { max, hp: Math.max(max - done, 0) }
}

export type Mood = 'pumped' | 'happy' | 'sleepy'
export function moodFor(player: Player, data: Data, now: string): Mood {
  if (data.workouts.some((w) => w.player_id === player.id && w.date === now)) return 'pumped'
  return waterOn(data.water_logs, player.id, now) >= WATER_TARGET_ML ? 'happy' : 'sleepy'
}

/** Winner and most improved of the latest finished round. */
export function finale(data: Data, now: string) {
  const finished = Array.from({ length: ROUNDS }, (_, i) => i).filter((i) => now > roundEnd(i))
  const round = finished.at(-1)
  if (round === undefined) return null
  const total = (p: Player, r: number) =>
    scoreRound(p, data.weigh_ins, data.workouts, data.water_logs, r, now).total
  const best = (value: (p: Player) => number) => {
    const top = Math.max(...data.players.map(value))
    return top > 0 ? data.players.filter((p) => value(p) === top).map((p) => p.name).join(' & ') : null
  }
  return {
    round,
    winner: best((p) => total(p, round)),
    improved: round > 0 ? best((p) => total(p, round) - total(p, round - 1)) : null,
  }
}
