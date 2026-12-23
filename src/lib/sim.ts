import { useCallback, useEffect, useRef, useState } from 'react'
import type { WorldId } from '../data/content'
import { get, registerTape, setLaw, useStore } from './store'

/** Everything a world knows is in `state`, so it can be paused, rewound and tested. state[0] is the law, 1 or 0. */
export interface Sim<V> {
  state: Float32Array
  resize(w: number, h: number, phone: boolean): void
  reset(): void
  step(dt: number): void
  draw(c: CanvasRenderingContext2D): void
  input(kind: string, a?: number, b?: number): void
  view(): V
  key(): number
}
export const STEP = 1 / 60
const RING = 600

export const INK = '#0E2A2B', CHALK = '#EDF3EE', KILN = '#F7603B', TUR = '#FFC21F', BOTTLE = '#07564A', RANI = '#FF92BE', ULTRA = '#2A2FC9'
export const FONT = '"Anek Latin", system-ui, sans-serif'
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

const table = (() => { let a = 20; return Float32Array.from({ length: 256 }, () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }) })()
export const rnd = (i: number) => table[((i % 256) + 256) % 256]

export function useSim<V>(id: WorldId, load: () => Promise<{ create: () => Sim<V> }>, first: V) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const sim = useRef<Sim<V> | null>(null)
  const holding = useRef(false)
  const wake = useRef<() => void>(() => {})
  const [view, setView] = useState<V>(first)
  const law = useStore((s) => s.laws[id])
  const live = useStore((s) => s.physics && !s.reduced)
  const liveRef = useRef(live)
  liveRef.current = live

  useEffect(() => {
    const el = box.current!, cv = canvas.current!
    const ctx = cv.getContext('2d')!
    const test = new URLSearchParams(location.search).has('test')
    let s: Sim<V> | null = null, near = false, seen = false, raf = 0, last = 0, acc = 0, n = 0, key = NaN, dead = false
    let ring: Float32Array[] = [], head = 0, count = 0, back = 0
    let W = 0, H = 0
    const paint = () => {
      if (!s || !W) return
      const d = Math.min(devicePixelRatio || 1, W < 500 ? 1.75 : 2)
      const w = Math.round(W * d), h = Math.round(H * d)
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
      ctx.setTransform(d, 0, 0, d, 0, 0)
      ctx.clearRect(0, 0, W, H)
      s.draw(ctx)
      const k = s.key()
      if (k !== key) { key = k; setView(s.view()) }
      const on = s.state[0] > 0.5
      if (on !== get().laws[id] && (holding.current || get().rewinding)) setLaw(id, on, false)
    }
    const step = () => {
      s!.step(STEP)
      if (++n % 2 === 0) { (ring[head] ??= new Float32Array(s!.state.length)).set(s!.state); head = (head + 1) % RING; count = Math.min(RING, count + 1) }
    }
    const rewind = (dt: number, rate: number) => {
      if (!s) return
      back += dt * 30 * rate
      while (back >= 1) {
        back--
        if (!count) { s.reset(); break }
        head = (head - 1 + RING) % RING; count--
        s.state.set(ring[head])
      }
      paint()
    }
    const loop = (now: number) => {
      raf = 0
      if (!seen || document.hidden || !s || !liveRef.current) return
      const dt = Math.min(0.066, (now - last) / 1000)
      last = now
      if (get().rewinding) { /* the visit rewind drives this world */ }
      else if (holding.current) rewind(dt, 1.5)
      else { acc += dt; let k = 0; while (acc >= STEP && k++ < 4) { step(); acc -= STEP } if (acc > STEP) acc = 0; paint() }
      raf = requestAnimationFrame(loop)
    }
    const go = () => { if (!raf && !test) { last = performance.now(); raf = requestAnimationFrame(loop) } }
    wake.current = () => { if (!s) return; if (!liveRef.current) { for (let i = 0; i < 600; i++) s.step(STEP) } paint(); go() }
    const size = () => {
      const r = el.getBoundingClientRect()
      if (!s || !r.width || (r.width === W && r.height === H)) return
      W = r.width; H = r.height; s.resize(W, H, innerWidth < 720); paint()
    }
    const start = async () => {
      if (near) return
      near = true
      const mod = await load()
      if (dead) return
      s = sim.current = mod.create()
      if (!get().laws[id]) s.input('law', 0)
      size(); wake.current()
      if (test) ((window as any).__worlds ??= {})[id] = { sim: s, step: (k: number) => { for (let i = 0; i < k; i++) step(); paint() }, paint }
    }
    const a = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && start(), { rootMargin: '800px' })
    const b = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (seen) go() }, { threshold: 0.12 })
    const ro = new ResizeObserver(size)
    a.observe(el); b.observe(el); ro.observe(el)
    const vis = () => { if (!document.hidden && seen) go() }
    document.addEventListener('visibilitychange', vis)
    const off = registerTape(id, { tick: rewind, visible: () => seen, reset: () => { count = 0; if (s) { s.reset(); paint() } } })
    return () => { dead = true; cancelAnimationFrame(raf); a.disconnect(); b.disconnect(); ro.disconnect(); off(); document.removeEventListener('visibilitychange', vis) }
  }, [])

  const send = useCallback((kind: string, a?: number, b?: number) => { sim.current?.input(kind, a, b); wake.current() }, [])
  useEffect(() => { const s = sim.current; if (s && s.state[0] > 0.5 !== law) { s.input('law', law ? 1 : 0); wake.current() } }, [law])
  useEffect(() => { wake.current() }, [live])
  const hold = useCallback((on: boolean) => { holding.current = on; wake.current() }, [])
  return { box, canvas, view, send, hold }
}
