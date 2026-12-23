import { BOTTLE, CHALK, FONT, INK, KILN, RANI, ULTRA, clamp, type Sim } from '../lib/sim'
import { box } from './argus.sim'

export const scoreOf = (fixed: number, bad: number, proposed = true) => (proposed ? 150 * fixed - 200 * bad + (fixed === 2 && bad === 0 ? 400 : 0) : -5000)
const FIRST = [[2, 1, 1, 0.62], [1, 0, 1, 0.55], [1, 3, 1, 0.97], [0, 0, 0, 0.2]] // fixed, new errors, proposed, confidence
export interface Stone { fixed: number; bad: number; proposed: boolean; score: number }
export type Phase = 'hang' | 'weigh' | 'repair' | 'clean' | 'accepted' | 'thrown' | 'chaos'
const PH: Phase[] = ['hang', 'weigh', 'repair', 'clean', 'accepted', 'thrown', 'chaos']
export interface CaveView { phase: Phase; sel: number; lead: number; stones: Stone[]; landed: boolean }
// 0 law, 1 phase, 2 clock, 3 selected, 4 leader, 5 slab cracks, 6 landed. Stones from 8: fixed, bad, proposed, conf, x, v, cut, fall, fallv, swing
const S0 = 8, F = 10
const COL = [KILN, ULTRA, BOTTLE, RANI]
const SHAPE = [[-0.46, -0.3], [-0.12, -0.5], [0.3, -0.46], [0.5, -0.12], [0.44, 0.3], [0.2, 0.5], [-0.2, 0.47], [-0.48, 0.26], [-0.52, -0.02]]

export function create(): Sim<CaveView> {
  const s = new Float32Array(S0 + 4 * F)
  let W = 900, H = 420, phone = false
  const k = () => (phone ? 0.62 : 1)
  const size = () => (phone ? 54 : 92)
  const slabTop = () => H - (phone ? 30 : 40)
  const score = (i: number) => { const o = S0 + i * F; return scoreOf(s[o], s[o + 1], s[o + 2] > 0) }
  const lead = () => { let b = 0; for (let i = 1; i < 4; i++) if (score(i) > score(b)) b = i; return b }
  const X = (i: number) => {
    const o = S0 + i * F
    if (!s[0]) return k() * (90 + 0.2 * (s[o + 3] * 900 - 200))
    if (s[1] === 0 || (s[1] === 1 && s[2] < 0.26 * i)) return k() * 90
    const v = clamp(score(i), -450, 700); return k() * (90 + (v > 0 ? 0.3 : 0.2) * v)
  }
  const slot = (i: number) => (phone ? 0.14 + 0.24 * i : 0.14 + 0.24 * i) * W
  const fresh = () => { for (let i = 0; i < 4; i++) { const o = S0 + i * F; FIRST[i].forEach((v, j) => (s[o + j] = v)); s[o + 6] = s[o + 7] = s[o + 8] = 0 } }
  const api: Sim<CaveView> = {
    state: s,
    resize(w, h, p) { W = w; H = h; phone = p },
    reset() { s.fill(0); s[0] = 1; s[4] = -1; s[3] = 0; fresh(); for (let i = 0; i < 4; i++) s[S0 + i * F + 4] = k() * 90 },
    input(kind, a = 0, b = 0) {
      if (kind === 'law') { s[0] = a; s[2] = 0; s[5] = 0; s[6] = 0; s[1] = a ? 0 : 6; s[4] = -1; fresh() }
      if (!s[0]) return
      if (kind === 'compile' && s[1] === 0) { s[1] = 1; s[2] = 0; s[4] = lead(); s[3] = s[4] }
      if (kind === 'repair' && s[1] === 1) { s[1] = 2; s[2] = 0; s[4] = lead(); s[3] = s[4] }
      if (kind === 'accept' && s[1] === 3) { s[1] = 4; s[S0 + s[4] * F + 6] = 1; s[2] = 0 }
      if (kind === 'throw' && s[1] === 3) { s[1] = 5; s[S0 + s[4] * F] = 0; s[S0 + s[4] * F + 1] = 0 }
      if (kind === 'again') { const l = s[0]; const xs = [0, 1, 2, 3].map((i) => s[S0 + i * F + 4]); api.reset(); s[0] = l; xs.forEach((x, i) => (s[S0 + i * F + 4] = x)) }
      if (kind === 'select') s[3] = a
      if ((kind === 'fixed' || kind === 'bad') && s[1] === 1) { const o = S0 + s[3] * F + (kind === 'bad' ? 1 : 0); s[S0 + s[3] * F + 2] = 1; s[o] = clamp(s[o] + a, 0, kind === 'bad' ? 4 : 2); s[4] = lead() }
      if (kind === 'tap') for (let i = 0; i < 4; i++) { const o = S0 + i * F; if (Math.hypot(a - slot(i), b - (s[o + 4] + size() / 2 + 8)) < size() * 0.7) { s[3] = i; s[o + 5] += 260 } }
    },
    step(dt) {
      s[2] += dt
      if (s[1] === 2 && s[2] > 0.75) {
        s[2] = 0
        const o = S0 + s[4] * F
        if (s[o + 1] > 0) s[o + 1]--; else if (s[o] < 2) s[o]++; else s[1] = 3
      }
      if (!s[0] && s[2] > 1.9 && !s[S0 + 2 * F + 6]) s[S0 + 2 * F + 6] = 1
      const w = Math.PI * 2 * 1.3, z = phone ? 0.22 : 0.16
      for (let i = 0; i < 4; i++) {
        const o = S0 + i * F, gone = s[0] > 0 && s[1] > 0 && !s[o + 2] && !(s[1] === 1 && s[2] < 0.26 * i)
        if (gone) { s[o + 8] -= 900 * dt; s[o + 7] = Math.max(-H * 1.4, s[o + 7] + s[o + 8] * dt) } else if (!s[o + 6] && s[o + 7]) { s[o + 7] *= 0.9; s[o + 8] = 0; if (Math.abs(s[o + 7]) < 1) s[o + 7] = 0 }
        s[o + 5] += (-w * w * (s[o + 4] - (gone || s[o + 6] ? 40 * k() : X(i))) - 2 * z * w * s[o + 5]) * dt
        s[o + 4] += s[o + 5] * dt
        s[o + 9] += (0.012 * s[o + 5] * (i % 2 ? 1 : -1) * 0.02 - s[o + 9]) * dt * 4
        if (s[o + 6]) {
          const floor = slabTop() - size() * 0.92 - s[o + 4]
          s[o + 8] += 1800 * dt; s[o + 7] += s[o + 8] * dt
          if (s[o + 7] > floor) { s[o + 7] = floor; if (s[o + 8] > 160) { s[o + 8] *= -0.25; if (!s[0]) s[5] = 3; s[6] = 1 } else s[o + 8] = 0 }
        }
      }
    },
    draw(c) {
      c.lineJoin = 'round'; c.lineCap = 'round'
      const Z = size(), top = slabTop()
      c.fillStyle = INK; box(c, W * 0.02, top, W * 0.96, H - top + 10, 4); c.fill()
      c.fillStyle = CHALK; c.font = `600 ${phone ? 14 : 17}px ${FONT}`; c.textAlign = 'center'
      const slab = !s[0] ? (s[6] ? '3 new errors in your files. Nobody asked you.' : 'your project') : s[1] === 4 && s[6] ? '1 change, accepted by you.' : s[1] === 5 ? 'No files changed.' : 'your project'
      c.fillText(slab, W / 2, top + (H - top) / 2 + 5)
      if (s[5]) { c.strokeStyle = CHALK; c.lineWidth = 2.5; for (let i = 0; i < 3; i++) { const x = slot(2) + (i - 1) * 46; c.beginPath(); c.moveTo(x, top); c.lineTo(x + 9, top + 11); c.lineTo(x - 5, top + 20); c.lineTo(x + 6, H); c.stroke() } }
      for (let i = 0; i < 4; i++) {
        const o = S0 + i * F, x = slot(i), end = s[o + 4], loose = s[o + 7] !== 0 || s[o + 6]
        // spring
        const amp = (phone ? 9 : 14) * Math.sqrt(60 / (60 + Math.max(0, end)))
        c.strokeStyle = INK; c.lineWidth = phone ? 3.5 : 5; c.beginPath(); c.moveTo(x, -6)
        const n = 20
        for (let j = 1; j < n; j++) c.lineTo(x + (j % 2 ? amp : -amp), (end * j) / n)
        c.lineTo(x, end); c.stroke()
        c.beginPath(); c.arc(x, end + 4, 4, 0, 7); c.stroke()
        // stone
        c.save(); c.translate(x, end + 8 + s[o + 7]); c.rotate(s[o + 9] + (loose && s[o + 7] > 0 ? 0.05 : 0)); c.translate(0, Z / 2)
        c.beginPath(); SHAPE.forEach(([a, b], j) => (j ? c.lineTo(a * Z, b * Z) : c.moveTo(a * Z, b * Z))); c.closePath()
        c.fillStyle = COL[i]; c.fill(); c.lineWidth = s[3] === i && s[1] > 0 && s[0] ? 6 : 3; c.stroke()
        const light = i === 1 || i === 2
        c.fillStyle = light ? CHALK : INK; c.font = `800 ${Z * 0.5}px ${FONT}`; c.fillText('ABCD'[i], 0, Z * 0.17)
        c.strokeStyle = light ? CHALK : INK; c.lineWidth = 2.5
        if (s[1] > 0) for (let j = 0; j < s[o + 1]; j++) { const u = [-0.34, 0.3, -0.05, 0.12][j] * Z, v = [-0.1, -0.34, -0.46, 0.44][j] * Z; c.beginPath(); c.moveTo(u, v); c.lineTo(u + 6, v + 9); c.lineTo(u - 2, v + 15); c.lineTo(u + 5, v + 25); c.stroke() }
        c.restore()
      }
    },
    view() {
      return { phase: PH[s[1]], sel: s[3], lead: s[4], landed: s[6] > 0, stones: [0, 1, 2, 3].map((i) => { const o = S0 + i * F; return { fixed: s[o], bad: s[o + 1], proposed: s[o + 2] > 0, score: score(i) } }) }
    },
    key() { let q = s[1] + s[3] * 8 + (s[4] + 1) * 40 + s[6] * 300; for (let i = 0; i < 4; i++) q = q * 17 + s[S0 + i * F] * 5 + s[S0 + i * F + 1]; return q },
  }
  api.reset()
  return api
}
