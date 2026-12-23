import { useSyncExternalStore } from 'react'
import { WORLD_IDS, type WorldId } from '../data/content'

export interface State {
  laws: Record<WorldId, boolean>
  physics: boolean
  reduced: boolean
  rewinding: boolean
  clock: number
  said: string
  seenWorld: boolean
}
const allOn = () => Object.fromEntries(WORLD_IDS.map((w) => [w, true])) as Record<WorldId, boolean>
const initial: State = { laws: allOn(), physics: true, reduced: false, rewinding: false, clock: 0, said: '', seenWorld: false }
let state = initial
const subs = new Set<() => void>()
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const get = () => state
export const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()) }
export const useStore = <T,>(pick: (s: State) => T): T => useSyncExternalStore(sub, () => pick(state), () => pick(initial))
/** True when things may move by themselves. */
export const useLive = () => useStore((s) => s.physics && !s.reduced)

/* What the visitor did, so it can be played backwards. */
interface Tape { tick(dt: number, rate: number): void; reset(): void; visible(): boolean }
const tapes = new Map<string, Tape>()
export const registerTape = (id: string, t: Tape) => { tapes.set(id, t); return () => { tapes.delete(id) } }
export interface HeroTape { replay(ms: number): void; arrive(): void }
let heroTape: HeroTape | null = null
export const setHeroTape = (h: HeroTape | null) => { heroTape = h }

const path: { t: number; y: number }[] = []
const flips: { t: number; id: WorldId; before: boolean }[] = []
let travelled = 0
let born = 0
export const visitStats = () => ({ ms: performance.now() - born, metres: (travelled / 96) * 0.0254 })

export function setLaw(id: WorldId, on: boolean, record = true) {
  if (state.laws[id] === on) return
  if (record) flips.push({ t: performance.now(), id, before: !on })
  set({ laws: { ...state.laws, [id]: on } })
}

export function startVisit() {
  born = performance.now()
  let last = scrollY
  let when = 0
  const onScroll = () => {
    if (state.rewinding) return
    const now = performance.now()
    travelled += Math.abs(scrollY - last)
    last = scrollY
    if (now - when < 90) return
    when = now
    path.push({ t: now, y: scrollY })
    if (path.length > 400) path.shift()
    if (!state.seenWorld && scrollY > innerHeight * 1.2) set({ seenWorld: true })
  }
  addEventListener('scroll', onScroll, { passive: true })
  return () => removeEventListener('scroll', onScroll)
}

const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2)

export function rewindVisit() {
  if (state.rewinding) return
  const home = () => {
    set({ laws: allOn(), rewinding: false, clock: 0, said: 'Nothing was lost.' })
    path.length = 0; flips.length = 0; travelled = 0
    document.getElementById('name')?.focus({ preventScroll: true })
  }
  if (!state.physics || state.reduced) {
    scrollTo({ top: 0, behavior: 'instant' }); tapes.forEach((t) => t.reset()); heroTape?.arrive(); home(); return
  }
  // Squeeze out the time spent reading, keep the shape of the journey.
  const raw = [...path, { t: performance.now(), y: scrollY }]
  const pts: { c: number; t: number; y: number }[] = [{ c: 0, t: raw[0].t, y: 0 }]
  if (raw.length > 8) {
    let c = 500
    raw.forEach((p, i) => { if (i) c += Math.min(80, p.t - raw[i - 1].t); pts.push({ c, t: p.t, y: p.y }) })
  } else pts.push({ c: 9000, t: performance.now(), y: scrollY })
  const C = pts[pts.length - 1].c
  const D = Math.min(6200, Math.max(3600, C * 0.35))
  const total = performance.now() - born
  const start = performance.now()
  let before = start
  let stop = false
  let called = false
  const left = [...flips]
  const halt = () => { stop = true }
  const evs = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
  document.documentElement.classList.add('rewinding')
  set({ rewinding: true, clock: total })
  setTimeout(() => evs.forEach((e) => addEventListener(e, halt, { once: true, passive: true })), 250)
  const done = () => { evs.forEach((e) => removeEventListener(e, halt)); document.documentElement.classList.remove('rewinding') }
  let i = pts.length - 1
  const frame = (now: number) => {
    if (stop) { done(); set({ rewinding: false }); return }
    const p = Math.min(1, (now - start) / D)
    const at = C * (1 - ease(p))
    while (i > 0 && pts[i - 1].c > at) i--
    const a = pts[Math.max(0, i - 1)], b = pts[i]
    const f = b.c === a.c ? 0 : Math.max(0, Math.min(1, (at - a.c) / (b.c - a.c)))
    scrollTo({ top: a.y + (b.y - a.y) * f, behavior: 'instant' })
    const t = a.t + (b.t - a.t) * f
    while (left.length && (left[left.length - 1].t > t || p > 0.97)) { const x = left.pop()!; setLaw(x.id, x.before, false) }
    const dt = Math.min(0.05, (now - before) / 1000)
    before = now
    tapes.forEach((x) => { if (x.visible()) x.tick(dt, 3) })
    if (!called && scrollY < innerHeight) { called = true; heroTape?.replay(1500) }
    set({ clock: total * (1 - ease(p)) })
    if (p < 1) requestAnimationFrame(frame)
    else { done(); if (!called) heroTape?.replay(1500); tapes.forEach((x) => x.reset()); home() }
  }
  requestAnimationFrame(frame)
}
