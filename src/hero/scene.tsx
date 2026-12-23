import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import * as T from 'three'
import { get, setHeroTape } from '../lib/store'
import { Tower, VH, type Pull } from './tower'

export const COLORS = ['#07564A', '#F7603B', '#2A2FC9', '#FF92BE', '#2A2FC9', '#07564A', '#F7603B', '#0E2A2B', '#2A2FC9']
const TUR = '#FFC21F', ZB = -1.5, D = 9

/** One shape for each contour. Overlapping contours are all solid, so there are never holes. */
function shapes(d: string, w: number) {
  const out: T.Shape[] = []
  let s!: T.Shape, x = 0, y = 0
  const X = (v: number) => (v - w / 2) / 1000, Y = (v: number) => (v - 639) / 1000
  for (const m of d.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const n = (m[2].match(/-?[\d.]+/g) ?? []).map(Number)
    if (m[1] === 'M') { s = new T.Shape(); out.push(s); [x, y] = n; s.moveTo(X(x), Y(y)); for (let i = 2; i < n.length; i += 2) { [x, y] = [n[i], n[i + 1]]; s.lineTo(X(x), Y(y)) } }
    if (m[1] === 'L') for (let i = 0; i < n.length; i += 2) { [x, y] = [n[i], n[i + 1]]; s.lineTo(X(x), Y(y)) }
    if (m[1] === 'H') for (const v of n) { x = v; s.lineTo(X(x), Y(y)) }
    if (m[1] === 'V') for (const v of n) { y = v; s.lineTo(X(x), Y(y)) }
    if (m[1] === 'Q') for (let i = 0; i < n.length; i += 4) { s.quadraticCurveTo(X(n[i]), Y(n[i + 1]), X(n[i + 2]), Y(n[i + 3])); [x, y] = [n[i + 2], n[i + 3]] }
  }
  return out
}

interface Props { stage: RefObject<HTMLDivElement | null>; vw: number; wide: boolean; pull: Pull; ready: (t: Tower) => void; opening: boolean; still: boolean; onDone: () => void }

function Room({ stage, vw, wide, pull, ready, opening, still, onDone }: Props) {
  const tower = useMemo(() => new Tower(vw, wide), [vw, wide])
  const meshes = useRef<(T.Mesh | null)[]>([])
  const group = useRef<T.Group>(null)
  const { camera, invalidate, gl, setDpr } = useThree()
  const slow = useRef({ n: 0, ms: 0, step: 0 })
  const look = useRef({ x: 0.6, y: 0.5, tx: 0.6, ty: 0.5 })
  const first = useRef(true), was = useRef(false), seen = useRef(true)
  const geo = useMemo(() => {
    const made: Record<string, T.ExtrudeGeometry> = {}
    for (const [c, g] of Object.entries(tower.font.glyphs)) {
      made[c] = new T.ExtrudeGeometry(shapes(g.d, g.w), { depth: 0.5, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 2, curveSegments: 6 })
      made[c].translate(0, 0, -0.56)
    }
    return made
  }, [tower])
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo])

  useEffect(() => {
    const el = stage.current!
    if (opening) tower.open(); else tower.solid = still ? 1 : 0.02
    was.current = opening
    ;(window as any).__tower = tower
    setHeroTape({ replay: (ms) => { tower.replay(ms); invalidate() }, arrive: () => { tower.setPull('down', false); tower.cancel(); tower.settle(); invalidate() } })
    const spot = (e: { clientX: number; clientY: number }) => { const r = el.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * vw, y: (1 - (e.clientY - r.top) / r.height) * VH } }
    let timer = 0, held = -1, down: { x: number; y: number; cx: number; cy: number; t: number; i: number } | null = null
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest('button')) return
      if (still) return
      const p = spot(e), i = tower.hit(p.x, p.y)
      tower.finger = p
      if (tower.playing) tower.cancel()
      down = { ...p, cx: e.clientX, cy: e.clientY, t: performance.now(), i }
      if (i < 0) { invalidate(); return }
      if (e.pointerType === 'mouse') { held = i; tower.grab(i, p.x, p.y); el.setPointerCapture(e.pointerId) }
      else timer = window.setTimeout(() => { if (down) { held = i; tower.grab(i, p.x, p.y); navigator.vibrate?.(8); invalidate() } }, 140)
      invalidate()
    }
    const onMove = (e: PointerEvent) => {
      const p = spot(e); tower.finger = p
      if (held >= 0) tower.drag(p.x, p.y)
      else if (down && Math.hypot(e.clientX - down.cx, e.clientY - down.cy) > 9) clearTimeout(timer)
      invalidate()
    }
    const onUp = (e: PointerEvent) => {
      clearTimeout(timer)
      if (down && held < 0 && down.i >= 0 && e.type === 'pointerup' && performance.now() - down.t < 300 && Math.hypot(e.clientX - down.cx, e.clientY - down.cy) < 9) tower.poke(down.i, down.x)
      if (held >= 0) { const d = down; tower.drop(); if (d && performance.now() - d.t < 220 && Math.hypot(e.clientX - d.cx, e.clientY - d.cy) < 6) tower.poke(held, d.x) }
      held = -1; down = null; if (e.pointerType !== 'mouse') tower.finger = null
      invalidate()
    }
    const block = (e: TouchEvent) => { if (held >= 0) e.preventDefault() }
    const mouse = (e: PointerEvent) => { if (e.pointerType === 'mouse') { look.current.tx = (e.clientX / innerWidth - 0.5) * 4; look.current.ty = 0.5 + (0.5 - e.clientY / innerHeight) * 1.2; invalidate() } }
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return
      const c = (v: number) => Math.max(-1, Math.min(1, v)), rad = Math.PI / 180
      look.current.tx = c(e.gamma / 30) * 1.2; look.current.ty = 0.5 + c((e.beta - 45) / 45) * 0.5
      tower.tilt = { x: 9.8 * Math.sin(e.gamma * rad), y: -9.8 * Math.sin(e.beta * rad) }
      if (seen.current) invalidate()
    }
    const io = new IntersectionObserver((e) => { seen.current = e[e.length - 1].isIntersecting; if (seen.current) invalidate(); else if (tower.playing && !get().rewinding) { tower.cancel(); tower.settle() } }, { threshold: 0.1 })
    io.observe(el)
    el.addEventListener('pointerdown', onDown); el.addEventListener('pointermove', onMove); el.addEventListener('pointerup', onUp); el.addEventListener('pointercancel', onUp); el.addEventListener('touchmove', block, { passive: false })
    if (!still) { addEventListener('pointermove', mouse, { passive: true }); addEventListener('deviceorientation', tilt) }
    ready(tower)
    invalidate()
    return () => {
      clearTimeout(timer); io.disconnect(); setHeroTape(null)
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerup', onUp); el.removeEventListener('pointercancel', onUp); el.removeEventListener('touchmove', block)
      removeEventListener('pointermove', mouse); removeEventListener('deviceorientation', tilt)
    }
  }, [tower])

  const sent = useRef(pull)
  useEffect(() => {
    if (tower.pull === pull && sent.current === pull) return
    sent.current = pull
    if (pull === 'down' && !tower.touched) return
    tower.setPull(pull)
    if (still) for (let i = 0; i < 240; i++) tower.update(1 / 60)
    invalidate()
  }, [pull, tower])

  useFrame((_, d) => {
    const dt = Math.min(d, 0.05), l = look.current, k = 1 - Math.exp(-6 * dt)
    // On a slow phone: fewer pixels first, then no shadows.
    const s = slow.current
    if (d < 0.25 && s.step < 2) { s.n++; s.ms += d; if (s.n === 60) { if (s.ms / 60 > 0.024) { if (s.step++ === 0) setDpr(1); else gl.shadowMap.enabled = false } s.n = s.ms = 0 } }
    tower.update(dt)
    l.x += (l.tx - l.x) * k; l.y += (l.ty - l.y) * k
    tower.bodies.forEach((_, i) => { const m = meshes.current[i], [x, y, a] = tower.at(i); if (m) { m.position.set(x - vw / 2, y, 0); m.rotation.z = a } })
    group.current!.scale.z = tower.solid
    const n = 0.5, f = 30, cam = camera as T.PerspectiveCamera
    cam.position.set(l.x, VH / 2 + l.y, D); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld()
    cam.projectionMatrix.makePerspective(((-vw / 2 - l.x) * n) / D, ((vw / 2 - l.x) * n) / D, ((VH / 2 - l.y) * n) / D, ((-VH / 2 - l.y) * n) / D, n, f)
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    if (first.current) { first.current = false; requestAnimationFrame(() => stage.current?.classList.add('solid')) }
    if (was.current && !tower.playing) { was.current = false; onDone() }
    if (seen.current && !document.hidden && (tower.awake || Math.abs(l.tx - l.x) + Math.abs(l.ty - l.y) > 0.002)) invalidate()
  })
  const wall = <meshLambertMaterial color={TUR} />
  const light = useRef<T.DirectionalLight>(null)
  useEffect(() => { const L = light.current!; L.target.position.set(0, VH / 2, ZB); L.target.updateMatrixWorld(); gl.shadowMap.needsUpdate = true }, [])
  return (
    <>
      <ambientLight intensity={1.75} />
      <directionalLight ref={light} intensity={1.75} position={[-3, VH + 4, 8]} castShadow shadow-mapSize={wide ? [1024, 1024] : [512, 512]} shadow-bias={-0.002} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-vw * 0.62, vw * 0.62, VH, -VH, 1, 22]} />
      </directionalLight>
      <mesh position={[0, VH / 2, ZB]} receiveShadow><planeGeometry args={[vw, VH]} />{wall}</mesh>
      <mesh position={[0, 0, ZB / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[vw, -ZB]} />{wall}</mesh>
      <mesh position={[-vw / 2, VH / 2, ZB / 2]} rotation={[0, Math.PI / 2, 0]} receiveShadow><planeGeometry args={[-ZB, VH]} />{wall}</mesh>
      <mesh position={[vw / 2, VH / 2, ZB / 2]} rotation={[0, -Math.PI / 2, 0]} receiveShadow><planeGeometry args={[-ZB, VH]} />{wall}</mesh>
      <group ref={group}>
        {tower.font.layout.map((o, i) => <mesh key={i} ref={(m) => { meshes.current[i] = m }} geometry={geo[o.c]} castShadow receiveShadow><meshLambertMaterial color={COLORS[i]} /></mesh>)}
      </group>
    </>
  )
}

export default function Scene(p: Props) {
  return (
    <Canvas flat shadows={{ type: T.PCFShadowMap }} frameloop="demand" dpr={[1, p.wide ? 2 : 1.6]} gl={{ antialias: true, alpha: true }} camera={{ manual: true } as any} style={{ position: 'absolute', inset: 0 }} aria-hidden="true">
      <Room key={`${p.vw.toFixed(2)}${p.wide}`} {...p} />
    </Canvas>
  )
}
