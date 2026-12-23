import { expect, test } from 'vitest'
import { prs, worlds, short } from '../src/data/content'
import * as content from '../src/data/content'
import { create as argus } from '../src/worlds/argus.sim'
import { create as cave, scoreOf } from '../src/worlds/caveman.sim'
import { create as tracks } from '../src/worlds/tracks.sim'
import { create as twine } from '../src/worlds/twine.sim'
import { create as wire } from '../src/worlds/wire.sim'
import { isSunday, loss } from '../src/worlds/sunday'
import { Tower } from '../src/hero/tower'
import type { Sim } from '../src/lib/sim'

const run = (s: Sim<any>, sec: number) => { for (let i = 0; i < sec * 60; i++) s.step(1 / 60) }
const make = <V>(f: () => Sim<V>, w = 700, h = 500) => { const s = f(); s.resize(w, h, w < 720); return s }

test('Argus sends nothing without a yes, even through power cuts', () => {
  const s = make(argus)
  for (let i = 0; i < 40; i++) { run(s, 3); if (i % 3 === 0) s.input('cut') }
  expect(s.view()).toMatchObject({ yes: 0, unasked: 0 })
  expect(s.view().waiting).toBeGreaterThan(2); expect(s.view().waiting).toBeLessThan(5)
  run(s, 2); s.input('yes'); run(s, 2)
  expect(s.view()).toMatchObject({ yes: 1, unasked: 0 })
  s.input('no'); run(s, 1); expect(s.view().yes).toBe(1)
})
test('Argus without its law sends everything, and healing stops it', () => {
  const s = make(argus); s.input('law', 0); run(s, 25)
  const n = s.view().unasked; expect(n).toBeGreaterThan(5)
  s.input('law', 1); run(s, 4); const m = s.view().unasked; run(s, 20); expect(s.view().unasked).toBeLessThanOrEqual(m + 1)
})
test('Caveman scores', () => {
  expect([scoreOf(2, 1), scoreOf(1, 0), scoreOf(1, 3), scoreOf(0, 0, false), scoreOf(2, 0)]).toEqual([100, 150, -450, -5000, 700])
  const s = make(cave); s.input('compile'); run(s, 2); expect(s.view().lead).toBe(1)
  s.input('repair'); run(s, 3); expect(s.view().phase).toBe('clean'); expect(s.view().stones[1].score).toBe(700); expect(s.view().landed).toBe(false)
  s.input('accept'); run(s, 2); expect(s.view().landed).toBe(true)
})
test('Twine: one like moves nobody, two likes orbit', () => {
  const s = make(twine); run(s, 1); const x = s.state[7]; s.input('mira'); run(s, 6)
  expect(Math.abs(s.state[7] - x)).toBeLessThan(1)
  s.input('dev'); run(s, 5); const r = Math.hypot(s.state[7] - s.state[3], s.state[8] - s.state[4]); expect(r).toBeGreaterThan(120); expect(r).toBeLessThan(200)
  run(s, 14); expect(s.view().verdict).toBe(true)
})
test('Wire: the gate keeps working when cut, and nothing is lost', () => {
  for (const w of [390, 1440]) {
    const s = make(wire, w, 300); run(s, 8); expect(s.view().inside).toBeGreaterThan(3)
    s.input('cut'); const a = s.view().inside; run(s, 10); const v = s.view()
    expect(v.inside).toBeGreaterThan(a + 4); expect(v.waiting).toBe(v.inside - a); expect(s.state[6] + v.waiting).toBe(v.inside)
    s.input('join'); run(s, 6); expect(s.view().waiting).toBe(0); expect(s.view().cut).toBe(false); expect(s.state[6]).toBe(s.view().inside)
    s.input('law', 0); s.input('cut'); run(s, 1); const b = s.view().inside; run(s, 10); expect(s.view().inside).toBe(b)
  }
})
test('every world can be rewound', () => {
  for (const f of [argus, cave, twine, wire, tracks] as (() => Sim<any>)[]) {
    const s = make(f); s.input('compile'); s.input('mira'); s.input('dev'); run(s, 5)
    const at = s.state.slice(); run(s, 2); const end = s.state.slice(); s.state.set(at); run(s, 2); expect([...s.state]).toEqual([...end])
  }
})
test('Sunday', () => {
  expect(loss(0)).toBeCloseTo(4.14); expect(loss(530)).toBeCloseTo(0.18)
  expect(['Sunday', ' sunday! ', 'Monday', 'some day'].map(isSunday)).toEqual([true, true, false, false])
})
test('the name stands, falls, and always comes back', () => {
  for (const [vw, wide] of [[9.2, true], [4.35, false]] as [number, boolean][]) {
    const t = new Tower(vw, wide); t.solid = 1; for (let i = 0; i < 300; i++) t.update(1 / 60)
    t.home.forEach(([x, y], i) => expect(Math.hypot(t.at(i)[0] - x, t.at(i)[1] - y)).toBeLessThan(0.05))
    for (const p of ['up', 'left', 'none', 'finger'] as const) { t.setPull(p); for (let i = 0; i < 180; i++) t.update(1 / 60); for (let i = 0; i < 9; i++) { const [x, y] = t.at(i); expect(x > -0.2 && x < vw + 0.2 && y > -0.2 && y < 4.1).toBe(true) } }
    t.hold(); for (let i = 0; i < 1500; i++) t.update(1 / 60)
    t.home.forEach(([x, y], i) => expect(Math.hypot(t.at(i)[0] - x, t.at(i)[1] - y)).toBeLessThan(0.001))
    t.open(); let far = 0; for (let i = 0; i < 400; i++) { t.update(1 / 60); far = Math.max(far, Math.hypot(t.at(8)[0] - t.home[8][0], t.at(8)[1] - t.home[8][1])) }
    expect(far).toBeGreaterThan(0.3); expect(t.playing).toBe(false)
    t.home.forEach(([x], i) => expect(Math.abs(t.at(i)[0] - x)).toBeLessThan(0.001))
  }
})
test('the words', () => {
  const all = JSON.stringify(content)
  expect(all).not.toMatch(/[\u2013\u2014]|tel:|mailto:|@/)
  expect(prs).toHaveLength(12); expect(new Set(prs.map((p) => p.href)).size).toBe(12)
  expect(short.map((s) => s.name)).toEqual(['argus', 'caveman', 'sunday', 'twine'].map((k) => worlds[k as 'argus'].name))
})
