import { createClient } from '@supabase/supabase-js'
import type { Cheer, Player, Tip, WaterLog, WeighIn, Workout } from './scoring'

export type Db = { players: Player[]; weigh_ins: WeighIn[]; workouts: Workout[]; water_logs: WaterLog[]; cheers: Cheer[]; tips: Tip[] }
export type Table = keyof Db

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
const supabase = url && key ? createClient(url, key) : null

/** Without Supabase settings, data stays on this device only. */
export const isDemo = !supabase

const DEMO_KEY = 'weigh-off-demo'
const emptyDemo = (): Db => ({
  players: ['T-Dog', 'E-Dog', 'A-Dog'].map((name) => ({
    id: name[0].toLowerCase(), name, start_weight_kg: null, workout_target: 6,
  })),
  weigh_ins: [],
  workouts: [],
  water_logs: [],
  cheers: [],
  tips: [{ id: 'demo', title: 'Protein at every meal', body: 'It keeps you full for longer.' }],
})

function readDemo(): Db {
  try {
    const raw = localStorage.getItem(DEMO_KEY)
    if (raw) return { ...emptyDemo(), ...JSON.parse(raw) }
  } catch { /* storage unavailable */ }
  return emptyDemo()
}

let demo = isDemo ? readDemo() : emptyDemo()
const writeDemo = () => {
  try { localStorage.setItem(DEMO_KEY, JSON.stringify(demo)) } catch { /* keep in memory */ }
}

export async function load(): Promise<Db> {
  if (!supabase) return structuredClone(demo)
  const tables: Table[] = ['players', 'weigh_ins', 'workouts', 'water_logs', 'cheers', 'tips']
  const results = await Promise.all(tables.map((t) => supabase.from(t).select('*')))
  const failed = results.find((r) => r.error)
  if (failed?.error) throw new Error(failed.error.message)
  const [players, weigh_ins, workouts, water_logs, cheers, tips] = results.map((r) => r.data ?? [])
  return { players, weigh_ins, workouts, water_logs, cheers, tips } as Db
}

/** Inserts a row. A second weigh-in on the same day replaces the first. */
export async function add(table: Exclude<Table, 'players'>, row: Record<string, unknown>) {
  if (supabase) {
    const query = table === 'weigh_ins'
      ? supabase.from(table).upsert(row, { onConflict: 'player_id,date' })
      : supabase.from(table).insert(row)
    const { error } = await query
    if (error) throw new Error(error.message)
    return
  }
  const list = demo[table] as unknown as Record<string, unknown>[]
  const same = table === 'weigh_ins'
    ? list.findIndex((w) => w.player_id === row.player_id && w.date === row.date)
    : -1
  const full = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, ...row }
  if (same >= 0) list[same] = full
  else list.push(full)
  writeDemo()
}

export async function remove(table: Exclude<Table, 'players'>, id: string) {
  if (supabase) {
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  demo = { ...demo, [table]: demo[table].filter((r) => r.id !== id) }
  writeDemo()
}

export async function updatePlayer(id: string, changes: Partial<Player>) {
  if (supabase) {
    const { error } = await supabase.from('players').update(changes).eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  demo.players = demo.players.map((p) => (p.id === id ? { ...p, ...changes } : p))
  writeDemo()
}
