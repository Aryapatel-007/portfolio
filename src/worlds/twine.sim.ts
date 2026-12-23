import { CHALK, FONT, INK, RANI, TUR, ULTRA, clamp, type Sim } from '../lib/sim'

export interface TwineView { mira: boolean; dev: boolean; lines: number; stopped: boolean; verdict: boolean }
// 0 law, 1 mira likes, 2 dev likes, 3..6 mira x y vx vy, 7..10 dev, 11 lines said, 12 talk clock, 13 stopped, 14 thread reach, 15 thread fall, 16 time, 17 radius, 18 pulled thread
export function create(): Sim<TwineView> {
  const s = new Float32Array(20)
  let W = 900, H = 460, u = 1
  const api: Sim<TwineView> = {
    state: s,
    resize(w, h) { W = w; H = h; u = Math.min(W / 640, H / 430) },
    reset() { s.fill(0); s[0] = 1; s[3] = -200; s[7] = 200; s[17] = 150 },
    input(kind, a = 0) {
      if (kind === 'law') s[0] = a
      if (kind === 'mira' || kind === 'dev') { const i = kind === 'mira' ? 1 : 2; s[i] = s[i] ? 0 : 1; s[14] = 0; s[15] = 0; if (s[1] && s[2]) { s[13] = 0; if (s[11] >= 6) s[11] = 0; s[12] = 0 } else if (s[11] > 0) s[13] = 1 }
      if (kind === 'pull') s[18] = a
    },
    step(dt) {
      s[16] += dt
      const both = s[1] && s[2], one = !both && (s[1] || s[2])
      if (s[11] >= 6) s[17] += (104 - s[17]) * dt * 1.4; else s[17] = 150
      for (let k = 0; k < 2; k++) {
        const h = dt / 2, dx = s[7] - s[3], dy = s[8] - s[4], r = Math.hypot(dx, dy) || 1, ux = dx / r, uy = dy / r, vx = s[9] - s[5], vy = s[10] - s[6]
        const vr = vx * ux + vy * uy, vt = -vx * uy + vy * ux
        if (both) {
          const far = -Math.min(420, 9e6 / (r * r + 3600)), near = -14 * (r - s[17]) - 5.2 * vr - (vt * vt) / r * 0, m = clamp((330 - r) / 120, 0, 1)
          const ar = far * (1 - m) + near * m, at = 1.8 * (180 - vt) * Math.max(0.25, m), ax = (ar * ux - at * uy) / 2, ay = (ar * uy + at * ux) / 2
          s[9] += ax * h; s[10] += ay * h; s[5] -= ax * h; s[6] -= ay * h
        } else {
          const drag = one && !s[0]
          const home = (o: number, hx: number) => { s[o + 2] += (-6 * (s[o] - hx) - 4 * s[o + 2]) * h; s[o + 3] += (-6 * s[o + 1] - 4 * s[o + 3]) * h }
          if (drag) {
            const lover = s[1] ? 3 : 7, other = s[1] ? 7 : 3, sg = s[1] ? -1 : 1
            const a = 520 - (300 + 80 * Math.sin(9 * s[16]))
            s[other + 2] += sg * ux * a * h; s[other + 3] += (sg * uy * a + Math.cos(s[16] * 7) * 260) * h; s[other + 2] *= 0.985; s[other + 3] *= 0.985
            home(lover, s[1] ? -110 : 110)
            if (r < 92) { s[other] += -sg * ux * (92 - r); s[other + 1] += -sg * uy * (92 - r); const v = (s[other + 2] * ux + s[other + 3] * uy) * sg; if (v > 0) { s[other + 2] -= sg * ux * v * 1.5; s[other + 3] -= sg * uy * v * 1.5 } }
          } else { home(3, s[1] ? -182 : -200); home(7, s[2] ? 182 : 200) }
        }
        for (const o of [3, 7]) { s[o] += s[o + 2] * h; s[o + 1] += s[o + 3] * h }
        if (both) { const cx = (s[3] + s[7]) / 2, cy = (s[4] + s[8]) / 2; for (const o of [3, 7]) { s[o] -= cx * h * 2; s[o + 1] -= cy * h * 2 } }
      }
      // one-sided thread reaches out, then lets go
      if (one && s[0]) { if (s[15] === 0) { s[14] += dt * 0.55; if (s[14] > 0.62) s[15] = 0.01 } else { s[15] += dt; if (s[15] > 1.5) { s[15] = 0; s[14] = 0 } } }
      if (both && Math.hypot(s[7] - s[3], s[8] - s[4]) < 215 && s[11] < 6) { s[12] += dt; if (s[12] > (s[11] ? 1.7 : 0.3)) { s[12] = 0; s[11]++ } }
    },
    draw(c) {
      const X = (x: number) => W / 2 + x * u, Y = (y: number) => H / 2 + y * u
      const ax = X(s[3]), ay = Y(s[4]), bx = X(s[7]), by = Y(s[8]), both = s[1] && s[2], one = !both && (s[1] || s[2])
      c.lineCap = 'round'
      const strand = (sign: number, col: string, amp: number, to = 1, drop = 0, from = 0) => {
        const [px, py, qx, qy] = from ? [bx, by, ax, ay] : [ax, ay, bx, by], dx = qx - px, dy = qy - py, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l
        c.strokeStyle = col; c.lineWidth = 3.5; c.beginPath()
        for (let i = 0; i <= 60; i++) { const f = (i / 60) * to, o = sign * amp * Math.sin(Math.PI * Math.min(1, f)) * Math.sin(Math.PI * (Math.max(1, s[11]) * 1.3) * f + 3 * s[16]); const y = py + dy * f + ny * o + drop * 420 * f * f; i ? c.lineTo(px + dx * f + nx * o, y) : c.moveTo(px, py) }
        c.stroke()
      }
      if (both) { const amp = (s[18] ? 5 : 17) * u; strand(1, TUR, amp); strand(-1, RANI, amp) }
      if (one) { if (s[0]) { c.globalAlpha = 1 - clamp(s[15] - 0.7, 0, 1); strand(1, s[1] ? TUR : RANI, 7, s[14], s[15] * s[15], s[1] ? 0 : 1); c.globalAlpha = 1 } else strand(1, CHALK, 0) }
      const body = (x: number, y: number, col: string, name: string, turn: number, hot: number) => {
        const r = 46 * u, ring = 70 * u
        c.strokeStyle = CHALK; c.lineWidth = 1.5; c.globalAlpha = 0.7; c.beginPath()
        for (let i = 0; i <= 6; i++) { const a = turn + (i / 6) * Math.PI * 2; i ? c.lineTo(x + Math.cos(a) * ring, y + Math.sin(a) * ring) : c.moveTo(x + Math.cos(a) * ring, y + Math.sin(a) * ring) }
        c.stroke(); c.globalAlpha = 1
        for (let i = 0; i < 6; i++) { const a = turn + (i / 6) * Math.PI * 2; c.fillStyle = i === hot ? TUR : CHALK; c.beginPath(); c.arc(x + Math.cos(a) * ring, y + Math.sin(a) * ring, (i === hot ? 8 : 5) * u, 0, 7); c.fill() }
        c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill()
        c.fillStyle = INK; c.font = `800 ${Math.max(16, 25 * u)}px ${FONT}`; c.textAlign = 'center'; c.fillText(name, x, y + 8 * u)
      }
      c.fillStyle = ULTRA
      body(ax, ay, TUR, 'Mira', s[16] * 0.2, s[11] % 2 === 1 ? s[11] : -1)
      body(bx, by, RANI, 'Dev', -s[16] * 0.2, s[11] && s[11] % 2 === 0 ? s[11] - 1 : -1)
    },
    view: () => ({ mira: s[1] > 0, dev: s[2] > 0, lines: s[11], stopped: s[13] > 0, verdict: s[11] >= 6 && !s[13] }),
    key: () => s[1] + s[2] * 2 + s[11] * 4 + s[13] * 100,
  }
  api.reset()
  return api
}
