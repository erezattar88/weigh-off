import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { add, isDemo, load, remove, updatePlayer, type Db } from './data'
import {
  CONTEST_START, ROUNDS, WATER_TARGET_ML, addDays, daysBetween, waterOn, formatWeight, roundEnd, roundStart, scoreRound, today,
  type Player,
} from './scoring'
import { checkInWindow, currentRound, openTasks, type Task } from './tasks'
import { badgesFor, boss, finale, itemsFor, levelFor, moodFor, xpFor } from './game'
import { Couch, Dog } from './Pixel'

const TABS = ['Board', 'Tasks', 'Workouts', 'Water', 'Tips', 'Players'] as const
type Tab = (typeof TABS)[number]
type Run = (action: () => Promise<unknown>) => Promise<boolean>
type Props = { db: Db; run: Run }

const showDate = (date: string) =>
  new Date(date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

export default function App() {
  const [db, setDb] = useState<Db | null>(null)
  const [tab, setTab] = useState<Tab>('Board')
  const [error, setError] = useState('')
  const [taskPlayer, setTaskPlayer] = useState('t')

  const refresh = useCallback(async () => {
    const next = await load()
    next.players.sort((a, b) => 'tea'.indexOf(a.id) - 'tea'.indexOf(b.id))
    setDb(next)
  }, [])

  const run: Run = useCallback(async (action) => {
    try {
      setError('')
      await action()
      await refresh()
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return false
    }
  }, [refresh])

  // Reload when the app comes back into view, to pick up the others' entries.
  useEffect(() => {
    const reload = () => { if (!document.hidden) void run(async () => {}) }
    reload()
    document.addEventListener('visibilitychange', reload)
    return () => document.removeEventListener('visibilitychange', reload)
  }, [run])

  return (
    <main>
      <h1>Weigh-Off</h1>
      {isDemo && <p className="note">Demo mode: entries are saved on this device only.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!db ? <p>{error ? 'Could not load.' : 'Loading…'}</p> : (
        <>
          {tab === 'Board' && <Board db={db} run={run} openTasksFor={(id) => { setTaskPlayer(id); setTab('Tasks') }} />}
          {tab === 'Tasks' && (
            <Tasks db={db} run={run} player={taskPlayer} setPlayer={setTaskPlayer} go={setTab} />
          )}
          {tab === 'Workouts' && <Workouts db={db} run={run} />}
          {tab === 'Water' && <Water db={db} run={run} />}
          {tab === 'Tips' && <Tips db={db} run={run} />}
          {tab === 'Players' && <Players db={db} run={run} />}
        </>
      )}
      <nav>
        {TABS.map((t) => (
          <button key={t} className={t === tab ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>
        ))}
      </nav>
    </main>
  )
}

function Board({ db, run, openTasksFor }: Props & { openTasksFor: (id: string) => void }) {
  const now = today()
  const started = now >= CONTEST_START
  const current = currentRound(now)
  const over = now > roundEnd(ROUNDS - 1)

  const rows = db.players
    .map((player) => {
      const rounds = Array.from({ length: ROUNDS }, (_, i) =>
        scoreRound(player, db.weigh_ins, db.workouts, db.water_logs, i, now))
      return { player, round: rounds[current], total: rounds.reduce((sum, r) => sum + r.total, 0) }
    })
    .sort((a, b) => b.total - a.total)

  const enemy = boss(db, now)
  const last = finale(db, now)
  const recent = addDays(now, -1)
  const avatar = (player: Player, size: number) => (
    <Dog id={player.id} name={player.name} size={size} mood={moodFor(player, db, now)}
      items={itemsFor(levelFor(xpFor(player, db, now)))} />
  )

  return (
    <>
      <p className="status">
        {!started ? `Starts ${showDate(CONTEST_START)} (${daysBetween(now, CONTEST_START)} days to go)`
          : over ? 'Contest finished'
          : `Round ${current + 1} of ${ROUNDS} · ${showDate(roundStart(current))} to ${showDate(roundEnd(current))} · ${daysBetween(now, roundEnd(current)) + 1} days left`}
      </p>
      <section className="card" aria-label="Race">
        <strong>The race</strong>
        {db.players.map((player) => {
          const total = rows.find((r) => r.player.id === player.id)!.total
          const share = Math.min(total / (ROUNDS * 100), 1)
          return (
            <div className="lane" key={player.id}>
              <span style={{ position: 'absolute', left: `calc(${share} * (100% - 36px))`, bottom: 0, width: 36, height: 36 }}>
                {avatar(player, 36)}
              </span>
            </div>
          )
        })}
      </section>
      {started && !over && (
        <section className="card boss">
          <strong>{enemy.hp ? 'Couch monster' : 'Couch monster defeated!'}</strong>
          <div><Couch /></div>
          <progress value={enemy.hp} max={enemy.max} />
          <p className="note">{enemy.hp} of {enemy.max} HP. Every workout, 2 L day and weigh-in hits it.</p>
        </section>
      )}
      {last && last.winner && (
        <section className="card boss">
          <strong>Round {last.round + 1} results</strong>
          <p>🏆 {last.winner}</p>
          {last.improved && <p>📈 Most improved: {last.improved}</p>}
        </section>
      )}
      {rows.map(({ player, round, total }, i) => {
        const pending = openTasks(player, db, now).length
        const xp = xpFor(player, db, now)
        const badges = badgesFor(player, db, now)
        const workedOut = db.workouts.some((w) => w.player_id === player.id && w.date >= recent && w.date <= now)
        const cheers = db.cheers.filter((c) => c.to_id === player.id && c.date >= recent)
        return (
        <section className="card" key={player.id}>
          <div className="hero">
            {avatar(player, 64)}
            <div>
              <strong>{started ? `${i + 1}. ` : ''}{player.name}</strong>
              <span className="points">{Math.round(total)} pts</span>
              <span className="note">Level {levelFor(xp)} · {xp % 100}/100 XP</span>
            </div>
          </div>
          <Bar label="Weight" value={round.weight} max={50} />
          <Bar label="Workouts" value={round.workouts} max={35} />
          <div className="water"><Bar label="Water" value={round.water} max={15} /></div>
          {badges.length > 0 && <div className="chips">{badges.map((b) => <span key={b}>★ {b}</span>)}</div>}
          {cheers.length > 0 && (
            <p className="note">🦴 from {cheers.map((c) => db.players.find((p) => p.id === c.from_id)?.name).join(', ')}</p>
          )}
          {workedOut && (
            <div className="chips">
              {db.players.filter((p) => p.id !== player.id && !cheers.some((c) => c.from_id === p.id && c.date === now)).map((p) => (
                <button key={p.id} onClick={() => void run(() => add('cheers', { from_id: p.id, to_id: player.id, date: now }))}>
                  🦴 from {p.name}
                </button>
              ))}
            </div>
          )}
          {pending > 0 && (
            <button className="badge" onClick={() => openTasksFor(player.id)}>
              {pending} open {pending === 1 ? 'task' : 'tasks'}
            </button>
          )}
        </section>
        )
      })}
    </>
  )
}

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <label className="bar">
      <span>{label}</span>
      <progress value={value} max={max} />
      <span>{Math.round(value)}/{max}</span>
    </label>
  )
}

function PlayerSelect({ players, value, onChange }: {
  players: Player[]; value: string; onChange: (id: string) => void
}) {
  return (
    <div className="players" role="group" aria-label="Player">
      {players.map((p) => (
        <button type="button" key={p.id} className={p.id === value ? 'active' : ''}
          aria-pressed={p.id === value} onClick={() => onChange(p.id)}>{p.name}</button>
      ))}
    </div>
  )
}

function Entry({ text, onDelete }: { text: string; onDelete: () => void }) {
  return (
    <li>
      <span>{text}</span>
      <button className="delete" onClick={() => { if (confirm(`Delete "${text}"?`)) onDelete() }}>Delete</button>
    </li>
  )
}

function Tasks({ db, run, player, setPlayer, go }: Props & {
  player: string; setPlayer: (id: string) => void; go: (tab: Tab) => void
}) {
  const now = today()
  const current = db.players.find((p) => p.id === player) ?? db.players[0]
  const tasks = openTasks(current, db, now)
  const window = checkInWindow(currentRound(now))
  const mine = db.weigh_ins.filter((w) => w.player_id === current.id).sort((a, b) => b.date.localeCompare(a.date))

  return (
    <>
      <PlayerSelect players={db.players} value={current.id} onChange={setPlayer} />
      {tasks.length === 0 && <p>No open tasks.</p>}
      {tasks.map((task) => (
        <TaskCard key={`${current.id}-${task.kind}`} task={task} player={current} run={run} go={go} />
      ))}
      {now < window.from && (
        <p className="note">Next weigh-in: {showDate(window.from)} to {showDate(window.to)}</p>
      )}
      {mine.length > 0 && <h2>Weigh-ins</h2>}
      <ul>
        {mine.map((w) => (
          <Entry key={w.id} text={`${showDate(w.date)} · ${formatWeight(Number(w.weight_kg))}`}
            onDelete={() => void run(() => remove('weigh_ins', w.id))} />
        ))}
      </ul>
    </>
  )
}

function TaskCard({ task, player, run, go }: {
  task: Task; player: Player; run: Run; go: (tab: Tab) => void
}) {
  const [kg, setKg] = useState('')

  if (task.kind === 'water' || task.kind === 'workouts') {
    return (
      <section className="card">
        <strong>{task.kind === 'water' ? 'Water today' : 'Workouts this round'}</strong>
        <p>{task.kind === 'water'
          ? `${task.ml / 1000} of ${WATER_TARGET_ML / 1000} L logged`
          : `${task.left} left to reach your target`}</p>
        <button onClick={() => go(task.kind === 'water' ? 'Water' : 'Workouts')}>
          {task.kind === 'water' ? 'Log water' : 'Log workout'}
        </button>
      </section>
    )
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const weight = Number(kg)
    await run(() => task.kind === 'start-weight'
      ? updatePlayer(player.id, { start_weight_kg: weight })
      : add('weigh_ins', { player_id: player.id, date: today(), weight_kg: weight }))
  }

  return (
    <form className="card" onSubmit={submit}>
      <strong>{task.kind === 'start-weight' ? 'Set your starting weight' : 'Weigh-in'}</strong>
      {task.kind === 'weigh-in' && <span className="note">Due by {showDate(task.to)}</span>}
      <label>Weight (kg)<input type="number" inputMode="decimal" step="0.1" min="30" max="300" value={kg} required onChange={(e) => setKg(e.target.value)} /></label>
      {Number(kg) >= 30 && <span className="note">{formatWeight(Number(kg))}</span>}
      <button className="primary">Save</button>
    </form>
  )
}

function Workouts({ db, run }: Props) {
  const [player, setPlayer] = useState(db.players[0]?.id ?? '')
  const [date, setDate] = useState(today())
  const [type, setType] = useState('Walk')
  const [minutes, setMinutes] = useState('30')

  async function submit(e: FormEvent) {
    e.preventDefault()
    await run(() => add('workouts', { player_id: player, date, type, minutes: Number(minutes) }))
  }

  const mine = db.workouts.filter((w) => w.player_id === player).sort((a, b) => b.date.localeCompare(a.date))

  return (
    <>
      <PlayerSelect players={db.players} value={player} onChange={setPlayer} />
      <form onSubmit={submit}>
        <label>Date<input type="date" value={date} max={today()} required onChange={(e) => setDate(e.target.value)} /></label>
        <label>Type
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {['Walk', 'Run', 'Gym', 'Cycling', 'Swim', 'Sport', 'Other'].map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>Minutes<input type="number" inputMode="numeric" min="1" max="600" value={minutes} required onChange={(e) => setMinutes(e.target.value)} /></label>
        <button className="primary">Save workout</button>
      </form>
      <ul>
        {mine.map((w) => (
          <Entry key={w.id} text={`${showDate(w.date)} · ${w.type} · ${w.minutes} min`}
            onDelete={() => void run(() => remove('workouts', w.id))} />
        ))}
      </ul>
    </>
  )
}

function Water({ db, run }: Props) {
  const [player, setPlayer] = useState(db.players[0]?.id ?? '')
  const [date, setDate] = useState(today())
  const total = waterOn(db.water_logs, player, date)
  const mine = db.water_logs.filter((w) => w.player_id === player && w.date === date)

  return (
    <>
      <PlayerSelect players={db.players} value={player} onChange={setPlayer} />
      <form onSubmit={(e) => e.preventDefault()}>
        <label>Date<input type="date" value={date} max={today()} required onChange={(e) => setDate(e.target.value)} /></label>
      </form>
      <section className="card">
        <strong>{total / 1000} of {WATER_TARGET_ML / 1000} L{total >= WATER_TARGET_ML ? ' · target reached' : ''}</strong>
        <progress value={Math.min(total, WATER_TARGET_ML)} max={WATER_TARGET_ML} />
        <div className="players">
          {[250, 500].map((ml) => (
            <button key={ml} className="primary" disabled={!date}
              onClick={() => void run(() => add('water_logs', { player_id: player, date, ml }))}>+{ml} ml</button>
          ))}
        </div>
      </section>
      <ul>
        {mine.map((w, i) => (
          <Entry key={w.id} text={`Drink ${i + 1} · ${w.ml} ml`}
            onDelete={() => void run(() => remove('water_logs', w.id))} />
        ))}
      </ul>
    </>
  )
}

function Tips({ db, run }: Props) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (await run(() => add('tips', { title, body }))) { setTitle(''); setBody('') }
  }

  return (
    <>
      {db.tips.map((tip) => (
        <section className="card" key={tip.id}>
          <strong>{tip.title}</strong>
          <p>{tip.body}</p>
          <button className="delete" onClick={() => { if (confirm(`Delete "${tip.title}"?`)) void run(() => remove('tips', tip.id)) }}>Delete</button>
        </section>
      ))}
      <form onSubmit={submit}>
        <label>Title<input value={title} required maxLength={80} onChange={(e) => setTitle(e.target.value)} /></label>
        <label>Tip or recipe<textarea value={body} required rows={4} onChange={(e) => setBody(e.target.value)} /></label>
        <button className="primary">Add tip</button>
      </form>
    </>
  )
}

function Players({ db, run }: Props) {
  return <>{db.players.map((p) => <PlayerForm key={p.id} player={p} run={run} />)}</>
}

function PlayerForm({ player, run }: { player: Player; run: Run }) {
  const [start, setStart] = useState(player.start_weight_kg?.toString() ?? '')
  const [target, setTarget] = useState(player.workout_target.toString())
  const [saved, setSaved] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setSaved(await run(() => updatePlayer(player.id, {
      start_weight_kg: start ? Number(start) : null,
      workout_target: Number(target),
    })))
  }

  return (
    <form className="card" onSubmit={submit} onChange={() => setSaved(false)}>
      <strong>{player.name}</strong>
      <label>Starting weight (kg)<input type="number" inputMode="decimal" step="0.1" min="30" max="300" value={start} onChange={(e) => setStart(e.target.value)} /></label>
      <label>Workouts per 2 weeks<input type="number" inputMode="numeric" min="1" max="14" value={target} required onChange={(e) => setTarget(e.target.value)} /></label>
      <button className="primary">{saved ? 'Saved' : 'Save'}</button>
    </form>
  )
}
