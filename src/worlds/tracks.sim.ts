import { prs } from '../data/content'
import { INK, KILN, ULTRA, clamp, rnd, type Sim } from '../lib/sim'

export interface TrackView { hot: number; B: number }
// 0 law, 1 field, 2 speed, 3 wanted, 4 growth, 5 highlighted + 1
export function create(): Sim<TrackView> {
  const s = new Float32Array(6)
  let W = 720, H = 520, z = 1, paths: number[][] = [], at = NaN
  const vertex = () => [W * 0.09, H * 0.5]
  const build = () => {
    const B = s[1]; if (Math.abs(B - at) < 0.002) return
    at = B; let r = 0
    paths = prs.map((p) => {
      let [x, y] = vertex(), a = (p.angle * Math.PI) / 180
      const out: number[] = [], len = p.len
      for (let d = 0; d < len; d += 3) {
        const q = p.p0 * Math.max(0.045, Math.max(0, 1 - d / (0.86 * len)) ** 0.8)
        a += ((p.q * 0.0026 * B) / q) * 3; x += Math.cos(a) * 3 * z; y += Math.sin(a) * 3 * z
        const keep = rnd(r++) < 0.72 + 0.28 * (1 - q)
        if (keep) out.push(x + (rnd(r + 7) - 0.5) * 1.6, y + (rnd(r + 31) - 0.5) * 1.6, 1.1 + 1.1 * rnd(r + 63))
      }
      return out
    })
  }
  const api: Sim<TrackView> = {
    state: s,
    resize(w, h) { W = w; H = h; z = Math.min(w / 720, h / 520) * 1.12; at = NaN },
    reset() { s.fill(0); s[0] = 1; s[1] = s[3] = 0.6; at = NaN },
    input(kind, a = 0, b = 0) {
      if (kind === 'law') { s[0] = a; s[3] = a ? 0.6 : 0 }
      if (kind === 'field' && s[0]) s[3] = a
      if (kind === 'hot') s[5] = a + 1
      if (kind === 'tap') { let m = 22, hit = -1; paths.forEach((p, i) => { for (let j = 12; j < p.length; j += 3) { const d = Math.hypot(p[j] - a, p[j + 1] - b); if (d < m) { m = d; hit = i } } }); s[5] = hit + 1 }
    },
    step(dt) { const w = 6; s[2] += (-w * w * (s[1] - s[3]) - 2 * w * s[2]) * dt; s[1] += s[2] * dt; s[4] = Math.min(1, s[4] + dt / 1.1) },
    draw(c) {
      build()
      const [vx, vy] = vertex(), hot = s[5] - 1, grow = 1 - (1 - s[4]) ** 3
      c.strokeStyle = INK; c.lineWidth = 1.5; c.globalAlpha = 0.5
      for (const [a, b] of [[0.12, 0.1], [0.5, 0.1], [0.88, 0.1], [0.12, 0.9], [0.5, 0.9], [0.88, 0.9]]) { c.beginPath(); c.moveTo(a * W - 7, b * H); c.lineTo(a * W + 7, b * H); c.moveTo(a * W, b * H - 7); c.lineTo(a * W, b * H + 7); c.stroke() }
      paths.forEach((p, i) => {
        c.globalAlpha = hot >= 0 && hot !== i ? 0.3 : 1; c.fillStyle = hot === i ? KILN : i < 2 ? ULTRA : INK
        const k = (hot === i ? 1.9 : 1) * clamp(z, 0.72, 1.15); c.beginPath()
        for (let j = 0; j < p.length * grow; j += 3) { c.moveTo(p[j] + p[j + 2] * k, p[j + 1]); c.arc(p[j], p[j + 1], p[j + 2] * k, 0, 7) }
        c.fill()
      })
      c.globalAlpha = 1; c.strokeStyle = INK; c.lineWidth = 3
      c.beginPath(); c.moveTo(0, vy); c.lineTo(vx, vy); c.stroke()
      c.fillStyle = KILN; c.beginPath(); c.arc(vx, vy, 8, 0, 7); c.fill(); c.stroke()
    },
    view: () => ({ hot: s[5] - 1, B: s[3] }),
    key: () => s[5] + Math.round((s[3] + 1) * 100) * 20,
  }
  api.reset()
  return api
}
