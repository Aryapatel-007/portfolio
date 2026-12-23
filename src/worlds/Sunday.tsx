import * as m from 'motion/react-m'
import { useEffect, useRef, useState } from 'react'
import { Facts, Head, HoldRewind, Label, Law, World } from '../parts/parts'
import { registerTape, useLive, useStore } from '../lib/store'
import { asleep, isSunday, loss, type App, type S } from './sunday'

type Step = { to?: [number, number]; app?: App; type?: string; wait?: number; save?: boolean }
// Targets are percentages of the phone screen, so they land on the drawn buttons.
const TASKS: { say: string; steps: Step[]; ask?: string; done: string }[] = [
  { say: 'Write “buy milk” in my notes', steps: [{ to: [24, 30], app: 'notes' }, { to: [82, 88], wait: 200 }, { to: [50, 34], type: 'buy milk' }, { to: [80, 12], save: true }], done: 'Done in 4 steps. It read the screen before each one.' },
  { say: 'Tell Rohan I am late', steps: [{ to: [50, 30], app: 'messages' }, { to: [50, 47], app: 'chat' }, { to: [40, 88], type: 'I am late' }], ask: 'This sends a message. Go ahead?', done: 'Sent, after you said yes.' },
]
const WRONG: App[] = ['calculator', 'camera', 'torch']
const MISS = [40, 200, 110, 300]
const W = 320, H = 110
const hx = (n: number) => 8 + (n / 530) * (W - 16), hy = (n: number) => H - 8 - ((loss(n) - 0.18) / 3.96) * (H - 26)
const HILL = Array.from({ length: 54 }, (_, i) => `${i ? 'L' : 'M'}${hx(i * 10).toFixed(1)} ${hy(i * 10).toFixed(1)}`).join('')

export default function Sunday() {
  const law = useStore((s) => s.laws.sunday)
  const live = useLive()
  const [s, set] = useState<S>(asleep)
  const [n, setN] = useState(530)
  const [word, setWord] = useState('')
  const [tiles, setTiles] = useState<{ id: number; w: string; hit: boolean; x: number }[]>([])
  const hist = useRef<S[]>([]), cur = useRef(s), run = useRef(0), id = useRef(0), wrong = useRef(0), timer = useRef(0), yes = useRef<HTMLButtonElement>(null), cmds = useRef<HTMLDivElement>(null), box = useRef<HTMLElement>(null)
  const put = (p: Partial<S>) => { hist.current.push(cur.current); if (hist.current.length > 200) hist.current.shift(); cur.current = { ...cur.current, ...p }; set(cur.current) }
  const nap = (ms: number) => new Promise<void>((r) => setTimeout(r, live ? ms : 0))
  const back = () => { run.current++; const p = hist.current.pop(); if (p) { cur.current = p; set(p) } else setTiles([]) }
  const hold = (on: boolean) => { clearInterval(timer.current); if (on) { back(); timer.current = window.setInterval(back, 110) } }
  useEffect(() => registerTape('sunday', { tick: () => { if (Math.random() < 0.4) back() }, visible: () => { const r = box.current?.getBoundingClientRect(); return !!r && r.top < innerHeight && r.bottom > 0 }, reset: () => { run.current++; hist.current = []; cur.current = asleep; set(asleep); setTiles([]) } }), [])
  useEffect(() => { if (s.phase === 'asking') yes.current?.focus({ preventScroll: true }) }, [s.phase])

  const say = async (raw: string) => {
    const w = raw.trim().slice(0, 14)
    if (!w) return
    const hit = isSunday(w), k = ++id.current, me = ++run.current
    setTiles((t) => [...t.slice(-4), { id: k, w, hit: hit || !law, x: (k * 37) % 60 }])
    await nap(430)
    if (run.current !== me) return
    if (hit) put({ ...asleep, phase: 'awake', app: 'home', status: 'Awake. What should it do?', shake: cur.current.shake + 1 })
    else if (law) put({ status: `Heard “${w}”. Nothing moved.` })
    else { const app = WRONG[wrong.current++ % 3]; put({ ...asleep, phase: 'awake', app, status: `Heard “${w}” and opened the ${app}.`, shake: cur.current.shake + 1 }) }
  }
  const act = async (i: number) => {
    const me = ++run.current, task = TASKS[i], off = (70 * (loss(n) - 0.18)) / 3.96
    put({ phase: 'acting', app: 'home', typed: '', saved: false, sent: false, status: 'Reading the screen.' })
    for (let j = 0; j < task.steps.length; j++) {
      const st = task.steps[j]
      put({ scan: true }); await nap(420); if (run.current !== me) return
      const a = (MISS[j % 4] * Math.PI) / 180, to = st.to!, dot: [number, number] = [to[0] + (Math.cos(a) * off) / 2.3, to[1] + (Math.sin(a) * off) / 4.2]
      put({ scan: false, dot, status: 'Tapping.' }); await nap(560); if (run.current !== me) return
      if (off > 22) { put({ phase: 'awake', dot, status: `Missed the button. Loss is ${loss(n).toFixed(2)}. Give it more examples.` }); return }
      if (st.app) put({ app: st.app })
      if (st.save) put({ saved: true })
      if (st.type) for (let c = 1; c <= st.type.length; c++) { put({ typed: st.type.slice(0, c), status: 'Typing.' }); await nap(70); if (run.current !== me) return }
      await nap(st.wait ?? 260); if (run.current !== me) return
    }
    if (task.ask) put({ phase: 'asking', dot: null, status: 'It stopped to ask.' })
    else put({ phase: 'awake', dot: null, status: task.done })
  }
  const answer = (ok: boolean) => { put({ phase: 'awake', sent: ok, status: ok ? TASKS[1].done : 'Not sent.' }); setTimeout(() => cmds.current?.querySelector('button')?.focus({ preventScroll: true }), 0) }
  const spring = live ? { type: 'spring' as const, stiffness: 260, damping: 26 } : { duration: 0 }
  const L = loss(n)
  return (
    <World id="sunday">
      <div className="split mid" ref={box as any}>
        <div className="say"><Head id="sunday" /><Law id="sunday" /></div>
        <div className="play sun">
          <div className="phone-room">
            {tiles.map((t) => (
              <m.span key={t.id} className="tile" aria-hidden="true" initial={{ left: '0%', top: '40%', rotate: -8, x: 0, opacity: 1 }}
                animate={t.hit ? { left: '42%', top: ['40%', '14%', '34%'], rotate: 0, opacity: [1, 1, 0] } : { left: ['0%', '24%', '26%', `${t.x * 0.28}%`], top: ['40%', '16%', '36%', '91%'], rotate: [-8, 10, 30, 20 + t.x * 4] }}
                transition={{ duration: live ? (t.hit ? 0.45 : 1) : 0, times: t.hit ? undefined : [0, 0.24, 0.44, 1], ease: t.hit ? 'linear' : ['linear', 'linear', 'easeIn'] }}>{t.w}</m.span>
            ))}
            <m.div className="phone" key={s.shake} initial={s.shake && live ? { rotate: law ? 1.5 : 7, x: 10 } : false} animate={{ rotate: 0, x: 0 }} transition={{ type: 'spring', stiffness: 420, damping: law ? 14 : 6 }}>
              <div className="screen" data-app={s.app} data-scan={s.scan ? '' : undefined}>
                {s.app === 'lock' && <p className="big">10:24<small>Say its name</small></p>}
                {s.app === 'home' && <div className="apps"><i className="t">Notes</i><i className="t wide">Messages</i><i className="t">Maps</i><i className="t">Music</i><i className="t">Clock</i></div>}
                {s.app === 'notes' && <div className="app"><div className="bar"><b>Note</b><i className="t">{s.saved ? 'Saved' : 'Save'}</i></div><p className="t field">{s.typed || ' '}</p><i className="t plus">+</i></div>}
                {s.app === 'messages' && <div className="app"><div className="bar"><b>Messages</b></div><i className="t line">Asha</i><i className="t line">Rohan</i><i className="t line">Library</i><i className="t line">Gym group</i></div>}
                {s.app === 'chat' && <div className="app"><div className="bar"><b>Rohan</b></div>{s.sent && <p className="bubble">I am late</p>}<p className="t field low">{s.sent ? ' ' : s.typed || ' '}</p></div>}
                {s.app === 'calculator' && <p className="big">0<small>Calculator</small></p>}
                {s.app === 'camera' && <p className="big">◉<small>Camera</small></p>}
                {s.app === 'torch' && <p className="big torch">☀<small>Torch on</small></p>}
                {s.phase === 'asking' && <div className="sheet" role="dialog" aria-label="Sunday asks"><p>{TASKS[1].ask}</p><button ref={yes} className="btn solid" onClick={() => answer(true)}>Yes, send it</button><button className="btn" onClick={() => answer(false)}>No</button></div>}
                {s.dot && <m.i className="finger" initial={false} animate={{ left: `${s.dot[0]}%`, top: `${s.dot[1]}%` }} transition={spring} />}
              </div>
            </m.div>
          </div>
          <p className="status" aria-live="polite">{s.status}</p>
          <div className="row">{['Monday', 'Some day', 'Sunday'].map((w) => <button key={w} className="btn" onClick={() => say(w)}>{w}</button>)}</div>
          <form className="row" onSubmit={(e) => { e.preventDefault(); say(word); setWord('') }}><input aria-label="Type any word" placeholder="Type any word" maxLength={14} value={word} onChange={(e) => setWord(e.target.value)} /><button className="btn">Say it</button></form>
          <div className="row cmds" ref={cmds}>{TASKS.map((t, i) => <button key={t.say} className="btn solid" disabled={s.phase !== 'awake'} onClick={() => act(i)}>{t.say}</button>)}<HoldRewind hold={hold} /></div>
          <div className="hill">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Loss falling as Sunday sees more examples"><path d={`${HILL}V${H}H8Z`} className="hill-fill" /><path d={HILL} className="hill-line" /><circle cx={hx(n)} cy={hy(n) - 9} r="9" /></svg>
            <label className="slide">{n} examples seen, loss {L.toFixed(2)}<input type="range" min={0} max={530} step={5} value={n} onChange={(e) => setN(+e.target.value)} /></label>
            <p className="small">The first and last numbers are real. The curve between them is drawn.</p>
          </div>
          <Label id="sunday" />
        </div>
        <Facts id="sunday" />
      </div>
    </World>
  )
}
