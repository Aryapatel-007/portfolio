import { CHALK, FONT, INK, KILN, TUR, clamp, type Sim } from '../lib/sim'

export const STEPS = ['plan', 'fetch', 'extract', 'critique', 'diff', 'remember', 'propose', 'gate', 'execute']
export const PAGES = [
  { page: 'Library hours', was: 'Open until 8 PM', now: 'Open until 6 PM', draft: 'The library now closes at 6 PM, two hours earlier than before.' },
  { page: 'Train board', was: 'Platform 4', now: 'Platform 9', draft: 'Your train has moved from platform 4 to platform 9.' },
  { page: 'News page', was: 'Advert A', now: 'Advert B', draft: 'An advert on the news page changed.' },
  { page: 'Exam notice', was: '12 January', now: '19 January', draft: 'The exam has moved one week, to 19 January.' },
]
const STATUS = [
  'Watching four made-up pages.', 'A draft is ready. It waits for you.', 'Sent, because you said yes.', 'Thrown away. Nothing was sent.',
  'Only an advert changed. Dropped.', 'Power cut.', 'Back on. The finished steps were already saved, so it carried on.', 'No gate. Everything goes out.',
  'The gate is back.', 'Nine steps, nine letters.',
]
export interface ArgusView { status: string; page: number; waiting: number; yes: number; unasked: number }
// state: 0 law, 1 gate, 2 gate speed, 3 gate open timer, 4 spawn timer, 5 next kind, 6 crash, 7 yes, 8 unasked, 9 status,
// 10 rattle clock, 11 letters clock, 12 letters used, 13 slab fall, 14 slab speed, 16..24 cap glow, then marbles
const M0 = 26, MAX = 10, F = 7 // active, kind, i, phase, t, rank, spin
const ROLL = 0, DWELL = 1, WAIT = 2, FALL = 3, EXIT = 4

export function create(): Sim<ArgusView> {
  const s = new Float32Array(M0 + MAX * F)
  let W = 640, H = 520, phone = false
  const R = () => (phone ? 10 : 13)
  const cap = () => (phone ? 38 : 52)
  const row = (i: number) => Math.floor(i / 3)
  const sx = (i: number) => { const r = row(i), k = i % 3; return (r === 1 ? 0.8 - 0.3 * k : 0.2 + 0.3 * k) * W }
  const baseY = [0.13, 0.45, 0.77]
  const ends = [[0.03, 0.9], [0.985, 0.1], [0.015, 0.985]]
  const ry = (r: number, x: number) => { const [a, b] = ends[r]; return baseY[r] * H + 14 * clamp((x / W - a) / (b - a), 0, 1) }
  const m = (k: number) => M0 + k * F
  const gateX = () => sx(7) + (phone ? 4 : 8)
  const waitX = (rank: number) => gateX() - 9 - R() - rank * R() * 2.15
  const pos = (k: number): [number, number] => {
    const o = m(k), i = s[o + 2], ph = s[o + 3], t = s[o + 4], r = row(i), up = R()
    let x = sx(i)
    if (ph === ROLL) {
      const from = i === 7 ? waitX(0) : i < 0 ? -30 : sx(i), to = i + 1 === 7 ? waitX(s[o + 5]) : sx(i + 1)
      if (i < 0) { const u = clamp(t / 0.7, 0, 1); x = -30 + (sx(0) + 30) * u * u; return [x, ry(0, x) - up] }
      if (row(i + 1) === r) { const u = clamp(t / 0.55, 0, 1); x = from + (to - from) * u * u; return [x, ry(r, x) - up] }
      const e = ends[r][1] * W + (r === 0 ? up : -up), y0 = ry(r, e) - up, y1 = ry(r + 1, e) - up
      if (t < 0.3) { const u = t / 0.3; x = from + (e - from) * u * u; return [x, ry(r, x) - up] }
      if (t < 0.62) return [e, y0 + (y1 - y0) * ((t - 0.3) / 0.32) ** 2]
      if (t < 0.8) return [e, y1 - 11 * Math.sin((Math.PI * (t - 0.62)) / 0.18)]
      const u = clamp((t - 0.8) / 0.3, 0, 1); x = e + (to - e) * (1 - (1 - u) ** 2); return [x, ry(r + 1, x) - up]
    }
    if (ph === WAIT) { x = waitX(s[o + 5]); return [x, ry(2, x) - up] }
    if (ph === FALL) { if (i === 7) x = waitX(0); return [x, ry(r, x) - up + 900 * t * t] }
    if (ph === EXIT) { x = sx(8) + (W + 40 - sx(8)) * clamp(t / 0.5, 0, 1) ** 1.4; return [x, ry(2, x) - up] }
    return [x, ry(r, x) - up]
  }
  const waiting = () => { let n = 0; for (let k = 0; k < MAX; k++) if (s[m(k)] && s[m(k) + 2] === 7 && s[m(k) + 3] === WAIT) n++; return n }
  const front = () => { for (let k = 0; k < MAX; k++) { const o = m(k); if (s[o] && s[o + 2] === 7 && s[o + 3] === WAIT && s[o + 5] < 0.5) return k } return -1 }
  const shift = () => { for (let k = 0; k < MAX; k++) { const o = m(k); if (s[o] && ((s[o + 2] === 7 && s[o + 3] === WAIT) || (s[o + 2] === 6 && s[o + 3] === ROLL))) s[o + 5] = Math.max(0, s[o + 5] - 1) } }
  const spawn = () => { for (let k = 0; k < MAX; k++) { const o = m(k); if (!s[o]) { s.fill(0, o, o + F); s[o] = 1; s[o + 1] = s[5]; s[o + 2] = -1; s[5] = (s[5] + 1) % 4; return } } }
  const api: Sim<ArgusView> = {
    state: s,
    resize(w, h, p) { W = w; H = h; phone = p },
    reset() { s.fill(0); s[0] = 1; s[4] = 0.1 },
    input(kind, a) {
      if (kind === 'law') {
        s[0] = a!
        if (a) { s[13] = -H; s[14] = 0; s[9] = 8 } else { s[14] = 60; s[9] = 7 }
      }
      if (s[6] > 0) return
      if (kind === 'cut') { s[6] = 1.2; s[9] = 5 }
      const f = front()
      if (f < 0 || !s[0]) return
      const o = m(f)
      if (kind === 'yes') {
        s[o + 3] = ROLL; s[o + 4] = 0; s[3] = 0.62; s[7]++; s[9] = 2; shift()
        if (!s[12]) { s[12] = 1; s[11] = 4.6; s[9] = 9 }
      }
      if (kind === 'no') { s[o + 3] = FALL; s[o + 4] = 0; s[9] = 3; shift() }
    },
    step(dt) {
      if (s[6] > 0) {
        s[6] -= dt
        if (s[6] <= 0) { s[6] = 0; s[9] = 6 } else {
          for (let k = 0; k < MAX; k++) { const o = m(k); if (s[o] && s[o + 3] === ROLL && s[o + 2] >= 0 && s[o + 2] < 7) { s[o + 3] = DWELL; s[o + 4] = 0.35 } }
          return
        }
      }
      if (s[11] > 0) s[11] = Math.max(0, s[11] - dt)
      s[10] += dt
      // gate
      const target = s[3] > 0 ? 1 : 0
      s[3] = Math.max(0, s[3] - dt)
      s[2] += (-324 * (s[1] - target) - 18 * s[2]) * dt; s[1] += s[2] * dt
      if (s[0]) { if (s[13] < 0) { s[14] += 2600 * dt; s[13] += s[14] * dt; if (s[13] >= 0) { s[13] = 0; if (s[14] > 200) { s[14] *= -0.28; s[13] = -0.01 } else s[14] = 0 } } } else if (s[13] < H) { s[14] += 1800 * dt; s[13] += s[14] * dt }
      for (let i = 0; i < 9; i++) s[16 + i] = Math.max(0, s[16 + i] - dt * 0.45)
      // new marbles
      s[4] -= dt
      let busy = 0, n = 0
      for (let k = 0; k < MAX; k++) { const o = m(k); if (s[o]) { n++; if (s[o + 2] < 4 && s[o + 3] !== FALL) busy++ } }
      if (s[4] <= 0 && n < MAX - 1 && (s[0] ? !busy && waiting() < 3 : true)) { spawn(); s[4] = s[0] ? 0.5 : 0.85 }
      for (let k = 0; k < MAX; k++) {
        const o = m(k)
        if (!s[o]) continue
        s[o + 4] += dt
        const i = s[o + 2], ph = s[o + 3], t = s[o + 4]
        if (ph !== WAIT && ph !== DWELL) s[o + 6] += dt * 9 * (row(i) === 1 ? -1 : 1)
        if (ph === ROLL) {
          const dur = i < 0 ? 0.7 : row(i + 1) === row(i) ? 0.55 : 1.1
          if (t >= dur) {
            s[o + 2] = i + 1; s[o + 4] = 0
            if (i + 1 === 7) { if (s[0]) { s[o + 3] = WAIT; s[9] = 1; s[10] = 0 } else s[o + 3] = DWELL } else s[o + 3] = DWELL
          } else if (i === 6 && t < 0.05) s[o + 5] = s[0] ? waiting() : 0
        } else if (ph === DWELL) {
          s[16 + i] = 1
          if (t >= (s[0] ? 0.35 : 0.12)) {
            s[o + 4] = 0
            if (i === 4 && s[o + 1] === 2 && s[0]) { s[o + 3] = FALL; s[9] = 4 }
            else if (i === 8) { s[o + 3] = EXIT; if (!s[0]) s[8]++ }
            else s[o + 3] = ROLL
          }
        } else if (ph === WAIT) {
          if (!s[0]) { if (t > 0.25 * (s[o + 5] + 1)) { s[o + 3] = ROLL; s[o + 4] = 0; s[o + 5] = 0 } }
        } else if (ph === FALL) { if (t > 1) s[o] = 0 } else if (ph === EXIT && t > 0.5) s[o] = 0
      }
    },
    draw(c) {
      c.lineCap = 'round'; c.lineJoin = 'round'
      const C = cap(), up = R()
      // bumpers and ramps
      c.strokeStyle = CHALK; c.lineWidth = phone ? 4 : 5
      for (let r = 0; r < 3; r++) { const [a, b] = ends[r]; c.beginPath(); c.moveTo(a * W, ry(r, a * W)); c.lineTo(b * W, ry(r, b * W)); c.stroke() }
      c.lineWidth = 2; c.globalAlpha = 0.45
      c.beginPath(); c.moveTo(0.965 * W, ry(0, 0.9 * W) - 20); c.quadraticCurveTo(0.999 * W, 0.35 * H, 0.985 * W, ry(1, 0.985 * W) - 4); c.stroke()
      c.beginPath(); c.moveTo(0.035 * W, ry(1, 0.1 * W) - 20); c.quadraticCurveTo(0.001 * W, 0.65 * H, 0.015 * W, ry(2, 0.015 * W) - 4); c.stroke()
      c.globalAlpha = 1
      const word = 'ARYAPATEL'
      for (let i = 0; i < 9; i++) {
        if (i === 7 && !(s[11] > 0)) { label(c, 'approval gate', sx(7), ry(2, sx(7)) + 24); continue }
        const x = sx(i), y = ry(row(i), x), g = s[16 + i]
        const turn = s[11] > 0 ? clamp((4.6 - s[11] - i * 0.06) / 0.35, 0, 1) * clamp((s[11] - (8 - i) * 0.05) / 0.35, 0, 1) : 0
        const sq = Math.abs(Math.cos(turn * Math.PI)), face = turn > 0.5
        c.save(); c.translate(x, y + C * 0.5 + 3); c.scale(sq || 0.01, 1)
        c.fillStyle = face ? TUR : INK; box(c, -C / 2, -C / 2, C, C, 5); c.fill()
        if (!face && g > 0) { c.globalAlpha = g; c.fillStyle = TUR; c.fill(); c.globalAlpha = 1 }
        c.fillStyle = face ? INK : g > 0.4 ? INK : CHALK
        if (face) { c.font = `800 ${C * 0.72}px ${FONT}`; c.textAlign = 'center'; c.fillText(word[i], 0, C * 0.24) } else icon(c, i, C * 0.24, g > 0.4 ? INK : CHALK)
        c.restore()
        label(c, i === 7 ? 'approval gate' : STEPS[i], x, y + C + (phone ? 18 : 22))
      }
      for (let k = 0; k < MAX; k++) {
        const o = m(k)
        if (!s[o]) continue
        const [x, y] = pos(k)
        c.save(); c.translate(x, y); c.rotate(s[o + 6])
        c.fillStyle = KILN; c.beginPath(); c.arc(0, 0, up, 0, 7); c.fill(); c.lineWidth = 2; c.strokeStyle = CHALK; c.stroke()
        c.beginPath(); c.arc(0, 0, up * 0.5, 0.2, 2.2); c.stroke(); c.restore()
      }
      // the slab
      if (s[13] < H * 0.9) {
        const lean = waiting() && s[10] % 5 < 0.35 && s[10] > 4 ? Math.sin(s[10] * 60) * 3 : 0
        const h = phone ? 60 : 84, y = ry(2, gateX()) - h - s[1] * h * 0.86 + s[13]
        c.fillStyle = KILN; c.strokeStyle = CHALK; c.lineWidth = 3
        box(c, gateX() - 8 + lean, y, 16, h, 3); c.fill(); c.stroke()
      }
      if (s[6] > 0) { c.globalAlpha = 0.8; c.fillStyle = INK; c.fillRect(0, 0, W, H); c.globalAlpha = 1 }
    },
    view() {
      const f = front()
      return { status: STATUS[s[9]], page: f < 0 ? -1 : s[m(f) + 1], waiting: waiting(), yes: s[7], unasked: s[8] }
    },
    key() { const f = front(); return s[9] + (f < 0 ? 9 : s[m(f) + 1]) * 16 + waiting() * 200 + s[7] * 3000 + s[8] * 300000 },
  }
  api.reset()
  return api
}
function label(c: CanvasRenderingContext2D, t: string, x: number, y: number) { c.fillStyle = CHALK; c.font = `600 13px ${FONT}`; c.textAlign = 'center'; c.fillText(t, x, y) }
export function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r) }
/** Nine tiny line drawings, one for each step. */
function icon(c: CanvasRenderingContext2D, i: number, r: number, col: string) {
  c.strokeStyle = col; c.lineWidth = Math.max(2, r * 0.2); c.beginPath()
  if (i === 0) { c.moveTo(-r, r); c.lineTo(0, 0); c.lineTo(r, r); c.moveTo(0, 0); c.lineTo(0, -r) }
  if (i === 1) { c.moveTo(0, -r); c.lineTo(0, r * 0.5); c.moveTo(-r * 0.6, 0); c.lineTo(0, r * 0.6); c.lineTo(r * 0.6, 0); c.moveTo(-r, r); c.lineTo(r, r) }
  if (i === 2) { c.rect(-r, -r, r * 2, r * 2); c.moveTo(-r * 0.4, 0); c.lineTo(r * 0.4, 0) }
  if (i === 3) { c.arc(-r * 0.2, -r * 0.2, r * 0.75, 0, 7); c.moveTo(r * 0.4, r * 0.4); c.lineTo(r, r) }
  if (i === 4) { c.moveTo(-r, -r * 0.45); c.lineTo(r, -r * 0.45); c.moveTo(-r, r * 0.45); c.lineTo(r, r * 0.45); c.moveTo(r * 0.5, -r); c.lineTo(-r * 0.5, r) }
  if (i === 5) { c.ellipse(0, -r * 0.6, r, r * 0.4, 0, 0, 7); c.moveTo(-r, -r * 0.6); c.lineTo(-r, r * 0.6); c.ellipse(0, r * 0.6, r, r * 0.4, 0, Math.PI, 0, true); c.lineTo(r, -r * 0.6) }
  if (i === 6) { c.moveTo(-r, r); c.lineTo(-r * 0.5, 0); c.lineTo(r * 0.5, -r); c.lineTo(r, -r * 0.5); c.lineTo(0, r * 0.5); c.closePath() }
  if (i === 8) { c.moveTo(-r, -r * 0.8); c.lineTo(r, 0); c.lineTo(-r, r * 0.8); c.lineTo(-r * 0.4, 0); c.closePath() }
  c.stroke()
}
