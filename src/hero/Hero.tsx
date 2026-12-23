import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { hero, short } from '../data/content'
import { HoldRewind, Links } from '../parts/parts'
import { get, set, useStore } from '../lib/store'
import type { Pull, Tower } from './tower'

const Scene = lazy(() => import('./scene'))
const PULLS: { id: Pull; label: string; end: string; d: string }[] = [
  { id: 'down', label: 'Down', end: 'down', d: 'M12 4v15M5 12l7 7 7-7' },
  { id: 'up', label: 'Up', end: 'up', d: 'M12 20V5M5 12l7-7 7 7' },
  { id: 'left', label: 'Left', end: 'left', d: 'M20 12H5M12 5l-7 7 7 7' },
  { id: 'none', label: 'Nowhere', end: 'nowhere', d: 'M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14' },
  { id: 'finger', label: 'To your finger', end: 'to your finger', d: 'M12 12h.01M4 4l4 4M20 4l-4 4M4 20l4-4M20 20l-4-4' },
  { id: 'tilt', label: 'Where your phone points', end: 'where your phone points', d: 'M8 4h8v16H8zM3 8v8M21 8v8' },
]
class Safe extends Component<{ children: ReactNode; fail: () => void }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch() { this.props.fail() }
  render() { return this.state.bad ? null : this.props.children }
}

export function Hero() {
  const stage = useRef<HTMLDivElement>(null)
  const tower = useRef<Tower | null>(null)
  const [size, setSize] = useState<{ vw: number; wide: boolean } | null>(null)
  const [load, setLoad] = useState(false)
  const [bad, setBad] = useState(false)
  const [tiltable, setTiltable] = useState(false)
  const [pull, setPull] = useState<Pull>('down')
  const [first, setFirst] = useState(true)
  const [hint, setHint] = useState('')
  const physics = useStore((s) => s.physics), reduced = useStore((s) => s.reduced), said = useStore((s) => s.said), rewinding = useStore((s) => s.rewinding)
  const still = reduced || !physics

  useEffect(() => {
    const el = stage.current!
    const measure = () => { const r = el.getBoundingClientRect(); setSize((o) => { const n = { vw: +((r.width / r.height) * 3.9).toFixed(3), wide: matchMedia('(min-width:720px)').matches }; return o && Math.abs(o.vw - n.vw) < 0.02 && o.wide === n.wide ? o : n }) }
    measure()
    let t = 0
    const ro = new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(measure, 150) })
    ro.observe(el)
    try { if (sessionStorage.getItem('opened')) setFirst(false) } catch { /* private window */ }
    const c = document.createElement('canvas'), gl = c.getContext('webgl2'), nav = navigator as any
    if (!gl || nav.connection?.saveData || nav.deviceMemory <= 1) { setBad(true); return () => ro.disconnect() }
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    const touch = matchMedia('(pointer: coarse)').matches
    const real = (e: DeviceOrientationEvent) => { if (e.gamma != null) { setTiltable(true); removeEventListener('deviceorientation', real) } }
    if (touch) addEventListener('deviceorientation', real)
    if (touch && typeof (window as any).DeviceOrientationEvent?.requestPermission === 'function') setTiltable(true)
    return () => { ro.disconnect(); removeEventListener('deviceorientation', real) }
  }, [])
  useEffect(() => {
    if (bad || still || load) return
    const start = () => { if (get().physics && !get().reduced) setLoad(true) }
    const go = () => { if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 1200 }); else setTimeout(start, 300) }
    if (document.readyState === 'complete') go(); else { addEventListener('load', go, { once: true }); return () => removeEventListener('load', go) }
  }, [bad, still, load])
  useEffect(() => { if (rewinding) setPull('down') }, [rewinding])
  useEffect(() => { if (!hint) return; const t = setTimeout(() => setHint(''), 7000); return () => clearTimeout(t) }, [hint])

  const choose = async (p: Pull) => {
    if (p === 'tilt') { const D = (window as any).DeviceOrientationEvent; if (D?.requestPermission) { try { if ((await D.requestPermission()) !== 'granted') return } catch { return } } }
    set({ said: '' }); setHint(''); setLoad(true)
    if (p === pull && tower.current) { tower.current.setPull(p) }
    setPull(p)
  }
  const done = () => { try { sessionStorage.setItem('opened', '1') } catch { /* private window */ } setFirst(false); setHint('That was time running backwards. Hold the arrow to do it yourself.') }
  const line = said || hint || (bad ? 'Here, things stay where you put them.' : `Here, things fall ${PULLS.find((x) => x.id === pull)!.end}.`)
  const failed = () => { setBad(true); stage.current?.classList.remove('solid') }
  return (
    <section className="hero" id="top" aria-labelledby="name">
      <div className="intro">
        <div className="intro-say"><p className="statement">{hero.statement}</p><p className="state">{hero.status}</p></div>
      </div>
      <div className="tower" ref={stage}>
        <h1 id="name" tabIndex={-1}><span>Arya</span> <span>Patel</span></h1>
        {load && size && !bad && <Safe fail={failed}><Suspense fallback={null}><Scene stage={stage} vw={size.vw} wide={size.wide} pull={pull} still={still} opening={first && !still && pull === 'down'} ready={(t) => { tower.current = t; t.onHome = () => setPull('down'); if (pull !== 'down') t.setPull(pull) }} onDone={done} /></Suspense></Safe>}
      </div>
      <div className="lip">
        <p aria-live="polite">{line}</p>
        {!bad && <div className="lip-tools">
          <div className="pulls" role="radiogroup" aria-label="Which way things fall">
            {PULLS.filter((p) => p.id !== 'tilt' || tiltable).map((p) => (
              <button key={p.id} role="radio" aria-checked={pull === p.id} aria-label={p.label} title={p.label} onClick={() => choose(p.id)}>
                <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={p.id === 'finger' ? 3 : 2.6} strokeLinecap="round" strokeLinejoin="round"><path d={p.d} />{p.id === 'finger' && <circle cx="12" cy="12" r="1.6" fill="currentColor" />}</svg>
              </button>
            ))}
          </div>
          {still ? <button className="hold" onClick={() => { setPull('down'); tower.current?.setPull('down', false); tower.current?.settle(); setLoad(false); stage.current?.classList.remove('solid') }}>Put it back</button>
            : <HoldRewind hold={(on) => { const t = tower.current; if (!t) return; if (on) t.hold(); else t.stopHold(); (window as any).dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: innerWidth * 0.65, clientY: innerHeight / 2 })) }} />}
        </div>}
      </div>
      <div className="short">
        <ul>{short.map((s) => <li key={s.id}><a className="jump" href={`#${s.id}`}>{s.name}</a><p>{s.text}</p><Links items={s.links} /></li>)}</ul>
        <p className="also">Also: a <a href="#wire">five-person startup</a>, one AI internship, and <a href="#tracks">12 merged open source pull requests</a>.</p>
      </div>
      <p className="bridge">{hero.bridge}</p>
    </section>
  )
}
