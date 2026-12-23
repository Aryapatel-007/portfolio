import { BOTTLE, CHALK, FONT, INK, KILN, RANI, ULTRA, clamp, rnd, type Sim } from '../lib/sim'
import { box } from './argus.sim'

export interface WireView { inside: number; waiting: number; cut: boolean; joining: boolean; blocked: number }
// 0 law, 1 cut link (0 whole), 2 join clock, 3 spawn, 4 in, 5 waiting, 6 synced, 7 tray clock, 8 colour, 9 random. People 10.. (x, phase, t, colour), dots, rope
const N = 28, P0 = 10, PN = 14, PF = 5, D0 = P0 + PN * PF, DN = 12, R0 = D0 + DN
const COL = [BOTTLE, ULTRA, RANI, INK]

export function create(): Sim<WireView> {
  const s = new Float32Array(R0 + N * 4)
  let W = 1000, H = 320, phone = false, seg = 10
  const A = () => [W * 0.07 + (phone ? 46 : 22), phone ? 40 : 52], B = () => [gate() + (phone ? 8 : 14), floor() - (phone ? 66 : 92)]
  const gate = () => W * (phone ? 0.68 : 0.7), floor = () => H - (phone ? 24 : 30)
  const rope = () => {
    const [ax, ay] = A(), [bx, by] = B()
    seg = (Math.hypot(bx - ax, by - ay) * (phone ? 1.05 : 1.025)) / (N - 1)
    for (let i = 0; i < N; i++) { const u = i / (N - 1), o = R0 + i * 4; s[o] = s[o + 2] = ax + (bx - ax) * u; s[o + 1] = s[o + 3] = ay + (by - ay) * u + Math.sin(Math.PI * u) * 40 }
    const c = s[1]; for (let i = 0; i < 160; i++) verlet(1 / 60); s[1] = c
  }
  const verlet = (dt: number) => {
    for (let i = 0; i < N; i++) { const o = R0 + i * 4, x = s[o], y = s[o + 1]; s[o] += (x - s[o + 2]) * 0.99; s[o + 1] += (y - s[o + 3]) * 0.99 + 1400 * dt * dt; s[o + 2] = x; s[o + 3] = y }
    const [ax, ay] = A(), [bx, by] = B()
    for (let k = 0; k < 14; k++) {
      s[R0] = ax; s[R0 + 1] = ay; const e = R0 + (N - 1) * 4; s[e] = bx; s[e + 1] = by
      for (let i = 0; i < N - 1; i++) {
        if (s[1] === i + 1 && !s[2]) continue
        const o = R0 + i * 4, p = o + 4, dx = s[p] - s[o], dy = s[p + 1] - s[o + 1], d = Math.hypot(dx, dy) || 1
        const want = s[1] === i + 1 ? Math.max(seg, d * 0.93) : seg, f = ((d - want) / d) * 0.5
        s[o] += dx * f; s[o + 1] += dy * f; s[p] -= dx * f; s[p + 1] -= dy * f
      }
    }
    for (let i = 0; i < N; i++) { const o = R0 + i * 4; if (s[o + 1] > floor()) { s[o + 1] = floor(); s[o + 2] = s[o] - (s[o] - s[o + 2]) * 0.5 } }
  }
  const api: Sim<WireView> = {
    state: s,
    resize(w, h, p) { const first = !s[4] && !s[9]; W = w; H = h; phone = p; if (first) { const l = s[0]; api.reset(); s[0] = l } else rope() },
    reset() {
      s.fill(0); s[0] = 1; rope()
      for (let i = 0; i < 7; i++) s.set([gate() - (phone ? 24 : 30) - i * (phone ? 34 : 76), 1, 0, i % 4, i], P0 + i * PF)
      s[8] = 7; s[3] = 1.05
    },
    input(kind, a = 0, b = 0) {
      if (kind === 'law') s[0] = a
      if (kind === 'tap') { if (s[1]) return; let m = 1e9, at = 0; for (let i = 1; i < N - 2; i++) { const d = Math.hypot(s[R0 + i * 4] - a, s[R0 + i * 4 + 1] - b); if (d < m) { m = d; at = i } } if (m < 34) s[1] = at + 1 }
      if (kind === 'cut' && !s[1]) s[1] = 9 + Math.floor(rnd(s[9]++) * 9)
      if (kind === 'join' && s[1] && !s[2]) s[2] = 1
    },
    step(dt) {
      verlet(dt)
      if (s[2] > 0) { s[2] -= dt; const o = R0 + (s[1] - 1) * 4; if (Math.hypot(s[o + 4] - s[o], s[o + 5] - s[o + 1]) < seg * 1.6 || s[2] <= 0) { s[1] = 0; s[2] = 0 } }
      const down = s[1] > 0, stuck = down && !s[0], gx = gate(), gap = phone ? 28 : 36
      let n = 0, last = 1e9
      for (let i = 0; i < PN; i++) { const o = P0 + i * PF; if (s[o + 1]) { n++; if (s[o + 1] === 1) last = Math.min(last, s[o]) } }
      s[3] -= dt
      if (s[3] <= 0 && n < PN && last > gap - 10) { for (let i = 0; i < PN; i++) { const o = P0 + i * PF; if (!s[o + 1]) { s[o] = -20; s[o + 1] = 1; s[o + 2] = 0; s[o + 3] = s[8]++ % 4; s[o + 4] = rnd(s[9]++) * 6; break } } s[3] = 1.05 }
      // walk, keep the queue, scan, go in
      for (let i = 0; i < PN; i++) {
        const o = P0 + i * PF
        if (s[o + 1] === 1) {
          let ahead = gx - (phone ? 20 : 26)
          for (let j = 0; j < PN; j++) { const q = P0 + j * PF; if (j !== i && (s[q + 1] === 1 || s[q + 1] === 2) && s[q] > s[o]) ahead = Math.min(ahead, s[q] - gap) }
          s[o] = Math.min(ahead, s[o] + (phone ? 70 : 95) * dt); s[o + 4] += dt * (s[o] < ahead - 1 ? 9 : 0)
          if (s[o] >= gx - (phone ? 21 : 27)) { s[o + 1] = 2; s[o + 2] = 0 }
        } else if (s[o + 1] === 2) {
          if (!stuck) s[o + 2] += dt
          if (s[o + 2] > 0.45) { s[o + 1] = 3; s[o + 2] = 0; s[4]++; if (down) s[5]++; else { for (let j = 0; j < DN; j++) if (!s[D0 + j]) { s[D0 + j] = 0.001; break } s[6]++ } }
        } else if (s[o + 1] === 3) { s[o + 2] += dt; s[o] += 120 * dt; s[o + 4] += dt * 12; if (s[o] > W + 30) s[o + 1] = 0 }
      }
      s[7] -= dt
      if (!down && s[5] > 0 && s[7] <= 0) { s[5]--; s[6]++; s[7] = 0.12; for (let j = 0; j < DN; j++) if (!s[D0 + j]) { s[D0 + j] = 0.001; break } }
      for (let j = 0; j < DN; j++) if (s[D0 + j]) { s[D0 + j] += dt / 0.9; if (s[D0 + j] >= 1) s[D0 + j] = 0 }
    },
    draw(c) {
      c.lineCap = 'round'; c.lineJoin = 'round'
      const fl = floor(), gx = gate()
      c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(0, fl); c.lineTo(W, fl); c.stroke()
      // the outside world
      const [ax, ay] = A(); c.fillStyle = INK; box(c, ax - (phone ? 72 : 84), ay - 17, phone ? 72 : 84, 34, 4); c.fill(); c.fillStyle = CHALK; c.font = `600 ${phone ? 14 : 16}px ${FONT}`; c.textAlign = 'center'; c.fillText('Internet', ax - (phone ? 36 : 42), ay + 6)
      // people
      for (let i = 0; i < PN; i++) {
        const o = P0 + i * PF
        if (!s[o + 1]) continue
        const x = s[o], z = phone ? 0.82 : 1, hop = s[o + 1] === 3 && s[o + 2] < 0.35 ? Math.sin((s[o + 2] / 0.35) * Math.PI) * 14 : Math.abs(Math.sin(s[o + 4])) * 2.5
        c.save(); c.translate(x, fl - 3 - hop); c.scale(z, z); c.fillStyle = COL[s[o + 3]]
        box(c, -10, -34, 20, 32, 9); c.fill(); c.beginPath(); c.arc(0, -45, 10, 0, 7); c.fill()
        if (s[o + 1] < 3) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 1.5; box(c, 7, -31, 13, 13, 2); c.fill(); c.stroke(); c.fillStyle = INK; for (let q = 0; q < 9; q++) if (rnd(s[o + 3] * 9 + q + i) > 0.42) c.fillRect(8.8 + (q % 3) * 3.4, -29.2 + Math.floor(q / 3) * 3.4, 3, 3) }
        c.restore()
      }
      // gate post and laptop
      const lw = phone ? 58 : 84, lh = phone ? 38 : 54, lx = gx + 8, ly = fl - (phone ? 66 : 92)
      c.fillStyle = INK; box(c, gx + 8 + lw / 2 - 4, ly + lh, 8, fl - ly - lh, 0); c.fill(); box(c, lx, ly, lw, lh, 5); c.fill()
      const ok = !(s[1] && !s[0]); c.fillStyle = ok ? '#FFC21F' : CHALK; box(c, lx + 5, ly + 5, lw - 10, lh - 10, 2); c.fill()
      c.fillStyle = INK; c.font = `800 ${phone ? 13 : 17}px ${FONT}`; c.fillText(ok ? 'Scan' : 'No line', lx + lw / 2, ly + lh / 2 + 6)
      for (let i = 0; i < Math.min(16, s[5]); i++) { c.fillStyle = KILN; c.strokeStyle = INK; c.lineWidth = 1.5; box(c, lx + lw + 8, ly + lh - 6 - i * 5, 26, 6, 1); c.fill(); c.stroke() }
      // the wire
      c.strokeStyle = INK; c.lineWidth = phone ? 4 : 5; c.beginPath()
      for (let i = 0; i < N; i++) { const o = R0 + i * 4; if (!i || s[1] === i) c.moveTo(s[o], s[o + 1]); else c.lineTo(s[o], s[o + 1]) }
      c.stroke()
      if (s[1]) for (const i of [s[1] - 1, s[1]]) { c.fillStyle = KILN; c.beginPath(); c.arc(s[R0 + i * 4], s[R0 + i * 4 + 1], 5, 0, 7); c.fill(); c.lineWidth = 2; c.stroke() }
      for (let j = 0; j < DN; j++) { const t = s[D0 + j]; if (!t || s[1]) continue; const f = (1 - t) * (N - 1), i = Math.floor(clamp(f, 0, N - 2)), u = f - i, o = R0 + i * 4; c.fillStyle = KILN; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(s[o] + (s[o + 4] - s[o]) * u, s[o + 1] + (s[o + 5] - s[o + 1]) * u, 7, 0, 7); c.fill(); c.stroke() }
    },
    view() { let q = 0; for (let i = 0; i < PN; i++) if (s[P0 + i * PF + 1] === 1 || s[P0 + i * PF + 1] === 2) q++; return { inside: s[4], waiting: s[5], cut: s[1] > 0, joining: s[2] > 0, blocked: s[1] && !s[0] ? q : 0 } },
    key() { const v = api.view(); return v.inside + v.waiting * 5000 + (v.cut ? 1e7 : 0) + (v.joining ? 2e7 : 0) + v.blocked * 1e8 },
  }
  api.reset()
  return api
}
