import { Edge, MouseJoint, Polygon, Vec2, World, type Body } from 'planck'
import letters from '../data/letters.json'

export type Pull = 'down' | 'up' | 'left' | 'none' | 'finger' | 'tilt'
export const VH = 3.9
const F = 6, RING = 1200, DT = 1 / 60
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2)
type Font = { glyphs: Record<string, { w: number; d: string; parts: number[][][] }>; layout: { c: string; x: number; y: number }[]; width: number }

/** Nine letters in a box. The physics is flat, so the name can always be rebuilt. */
export class Tower {
  font: Font
  world = new World({ gravity: Vec2(0, -9.8), allowSleep: true })
  ground: Body
  bodies: Body[] = []
  home: number[][] = []
  pull: Pull = 'down'
  finger: { x: number; y: number } | null = null
  tilt = { x: 0, y: -9.8 }
  holding = false
  touched = false
  solid = 0
  onHome?: () => void
  private joint: MouseJoint | null = null
  private ring = Array.from({ length: RING }, () => new Float32Array(9 * F))
  private head = 0
  private count = 0
  private acc = 0
  private back = 0
  private pose = new Float32Array(9 * F)
  private prev = new Float32Array(9 * F)
  private script: { kind: 'open' | 'play' | 'home' | 'still'; t: number; ms: number; tape: Float32Array[]; kicked?: boolean } | null = null

  constructor(public vw: number, wide: boolean) {
    this.font = (letters as unknown as Record<string, Font>)[wide ? '125' : '75']
    this.ground = this.world.createBody()
    const box: [number, number, number, number][] = [[0, 0, vw, 0], [0, VH, vw, VH], [0, 0, 0, VH], [vw, 0, vw, VH]]
    for (const [a, b, c, d] of box) this.ground.createFixture({ shape: new Edge(Vec2(a, b), Vec2(c, d)), friction: 0.7, restitution: 0.18 })
    for (const o of this.font.layout) {
      const G = this.font.glyphs[o.c]
      const b = this.world.createBody({ type: 'dynamic', position: Vec2(vw / 2 + o.x, o.y), angularDamping: 0.2, linearDamping: 0.02 })
      for (const p of G.parts) b.createFixture({ shape: new Polygon(p.map(([x, y]) => Vec2((x - G.w / 2) / 1000, (y - 639) / 1000))), density: 1, friction: 0.7, restitution: 0.18 })
      this.home.push([vw / 2 + o.x, o.y])
      this.bodies.push(b)
    }
    this.settle()
  }
  private read(to: Float32Array) { this.bodies.forEach((b, i) => { const p = b.getPosition(), v = b.getLinearVelocity(); to.set([p.x, p.y, b.getAngle(), v.x, v.y, b.getAngularVelocity()], i * F) }) }
  private write(s: Float32Array, live = false) {
    this.bodies.forEach((b, i) => { const o = i * F; b.setTransform(Vec2(s[o], s[o + 1]), s[o + 2]); b.setLinearVelocity(live ? Vec2(s[o + 3], s[o + 4]) : Vec2(0, 0)); b.setAngularVelocity(live ? s[o + 5] : 0) })
  }
  /** The name, standing and asleep. */
  settle() {
    this.bodies.forEach((b, i) => { b.setTransform(Vec2(...(this.home[i] as [number, number])), 0); b.setLinearVelocity(Vec2(0, 0)); b.setAngularVelocity(0); b.setAwake(false) })
    this.read(this.pose); this.prev.set(this.pose); this.count = 0; this.touched = false; this.acc = 0
  }
  at(i: number): [number, number, number] {
    const f = this.script || this.holding ? 1 : this.acc / DT, o = i * F, a = this.prev, b = this.pose
    return [a[o] + (b[o] - a[o]) * f, a[o + 1] + (b[o + 1] - a[o + 1]) * f, a[o + 2] + (b[o + 2] - a[o + 2]) * f]
  }
  get awake() { return !!this.script || this.holding || !!this.joint || this.solid < 1 || this.pull === 'finger' || this.pull === 'tilt' || this.bodies.some((b) => b.isAwake()) }
  get playing() { return !!this.script }
  private step() {
    if (this.pull === 'finger') {
      const p = this.finger ?? { x: this.vw / 2, y: VH / 2 }
      for (const b of this.bodies) { const c = b.getPosition(), dx = p.x - c.x, dy = p.y - c.y, r = Math.hypot(dx, dy) || 1, f = b.getMass() * 22 * Math.min(1, r / 0.6); b.applyForceToCenter(Vec2((dx / r) * f, (dy / r) * f), true) }
    }
    if (this.pull === 'tilt') this.world.setGravity(Vec2(this.tilt.x, this.tilt.y))
    this.prev.set(this.pose)
    this.world.step(DT, 8, 3)
    this.read(this.pose)
    this.ring[this.head].set(this.pose); this.head = (this.head + 1) % RING; this.count = Math.min(RING, this.count + 1)
  }
  private kick() {
    let k = 7
    const r = () => (k = (k * 16807) % 2147483647) / 2147483647
    for (const b of this.bodies) { b.setAwake(true); b.setLinearVelocity(Vec2((r() - 0.5) * 5, r() * 4.5)); b.setAngularVelocity((r() - 0.5) * 7) }
  }
  private tape() { const out: Float32Array[] = []; for (let i = 0; i < this.count; i++) out.push(this.ring[(this.head - 1 - i + RING * 2) % RING].slice()); return out }
  open() { this.script = { kind: 'open', t: 0, ms: 0, tape: [] } }
  /** Play everything backwards, ending with the name. */
  replay(ms: number) {
    this.stopHold(); this.drop()
    if (!this.touched) { this.settle(); this.kick(); for (let i = 0; i < 90; i++) this.step() }
    this.setPull('down', false)
    this.script = { kind: 'play', t: 0, ms, tape: this.tape() }
  }
  goHome(ms = 600) { this.script = { kind: 'home', t: 0, ms, tape: [this.pose.slice()] } }
  cancel() { if (this.script) { const s = this.script; this.script = null; this.solid = 1; if (s.kind === 'open' && !s.kicked) this.settle(); else { this.write(this.pose, true); this.bodies.forEach((b) => b.setAwake(true)) } this.prev.set(this.pose) } }
  update(dt: number) {
    if (this.script) {
      const s = this.script
      s.t += dt * 1000
      if (s.kind === 'open') {
        this.solid = Math.min(1, 0.02 + ease(Math.min(1, s.t / 500)))
        if (s.t > 900 && !s.kicked) { s.kicked = true; this.kick() }
        if (s.t > 900 && s.t < 2850) { this.acc += dt; while (this.acc >= DT) { this.step(); this.acc -= DT } }
        if (s.t >= 2850) this.script = { kind: 'play', t: 0, ms: 1400, tape: this.tape() }
      } else if (s.kind === 'play') {
        const p = Math.min(1, s.t / s.ms), n = s.tape.length
        if (n) { const at = ease(p) * (n - 1), i = Math.floor(at), a = s.tape[i], b = s.tape[Math.min(n - 1, i + 1)]; for (let j = 0; j < this.pose.length; j++) this.pose[j] = a[j] + (b[j] - a[j]) * (at - i); this.write(this.pose) }
        if (p >= 1) { this.solid = 1; this.goHome(this.touched ? 500 : 120) }
      } else {
        const p = Math.min(1, s.t / s.ms), e = ease(p), a = s.tape[0]
        this.home.forEach(([x, y], i) => { const o = i * F, turn = a[o + 2] - Math.round(a[o + 2] / (Math.PI * 2)) * Math.PI * 2; this.pose[o] = a[o] + (x - a[o]) * e; this.pose[o + 1] = a[o + 1] + (y - a[o + 1]) * e; this.pose[o + 2] = turn * (1 - e) })
        this.write(this.pose)
        if (p >= 1) { this.script = null; this.setPull('down', false); this.settle(); this.onHome?.() }
      }
      return
    }
    if (this.solid < 1) this.solid = Math.min(1, this.solid + dt * 2.5)
    if (this.holding) {
      this.back += dt * 90
      while (this.back >= 1) { this.back--; if (!this.count) { this.holding = false; this.goHome(); return } this.head = (this.head - 1 + RING) % RING; this.count--; this.pose.set(this.ring[this.head]) }
      this.prev.set(this.pose); this.write(this.pose)
      return
    }
    if (!this.awake) return
    this.acc += Math.min(dt, 0.05)
    while (this.acc >= DT) { this.step(); this.acc -= DT }
  }
  hold() { this.cancel(); this.drop(); this.holding = true }
  stopHold() { if (!this.holding) return; this.holding = false; this.write(this.pose, true); this.bodies.forEach((b) => b.setAwake(true)) }
  setPull(p: Pull, wake = true) {
    if (wake) { this.cancel(); this.touched = true }
    this.pull = p
    this.world.setGravity(p === 'down' ? Vec2(0, -9.8) : p === 'up' ? Vec2(0, 9.8) : p === 'left' ? Vec2(-9.8, 0) : Vec2(0, 0))
    this.bodies.forEach((b, i) => {
      b.setLinearDamping(p === 'none' ? 0 : p === 'finger' ? 0.8 : 0.02)
      b.setAngularDamping(p === 'none' ? 0 : 0.2)
      for (let f = b.getFixtureList(); f; f = f.getNext()) f.setRestitution(p === 'none' ? 0.85 : 0.18)
      if (wake) { b.setAwake(true); if (p === 'none') { const a = i * 2.4; b.setLinearVelocity(Vec2(Math.cos(a) * 0.8, Math.sin(a) * 0.8)); b.setAngularVelocity(i % 2 ? 0.6 : -0.6) } }
    })
  }
  hit(x: number, y: number) { return this.bodies.findIndex((b) => { for (let f = b.getFixtureList(); f; f = f.getNext()) if (f.testPoint(Vec2(x, y))) return true; return false }) }
  grab(i: number, x: number, y: number) {
    this.cancel(); this.drop(); this.touched = true
    const b = this.bodies[i]; b.setAwake(true)
    this.joint = this.world.createJoint(new MouseJoint({ maxForce: 1200 * b.getMass(), frequencyHz: 5, dampingRatio: 0.7 }, this.ground, b, Vec2(x, y))) as MouseJoint
  }
  drag(x: number, y: number) { this.joint?.setTarget(Vec2(Math.max(0.05, Math.min(this.vw - 0.05, x)), Math.max(0.05, Math.min(VH - 0.05, y)))) }
  drop() { if (this.joint) { this.world.destroyJoint(this.joint); this.joint = null } }
  poke(i: number, x: number) { this.cancel(); this.touched = true; const b = this.bodies[i], s = x < b.getPosition().x ? 1 : -1; b.setAwake(true); b.setLinearVelocity(Vec2(1.5 * s, 4)); b.setAngularVelocity(-3 * s) }
}
