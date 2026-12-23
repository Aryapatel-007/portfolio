import * as m from 'motion/react-m'
import { useRef, type ReactNode, type RefObject } from 'react'
import { worlds, type Link, type WorldId } from '../data/content'
import { setLaw, useLive, useStore } from '../lib/store'

export function Links({ items }: { items: Link[] }) {
  if (!items.length) return null
  return <p className="links">{items.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noreferrer">{l.text}</a>)}</p>
}

/** A heavy sign on two nails. When the law fails it drops off one of them. */
export function LawSign({ on, children }: { on: boolean; children: string }) {
  const live = useLive()
  const spring = live ? { type: 'spring' as const, stiffness: 90, damping: 5, mass: 1 } : { duration: 0 }
  return (
    <div className="sign-hang">
      <m.p className="sign" initial={false} animate={{ rotate: on ? 0 : 'var(--swing)' as any }} transition={spring}>
        <i className="nail" />
        <m.i className="nail right" initial={false} animate={on ? { y: 0, rotate: 0, opacity: 1 } : { y: 260, rotate: 200, opacity: 0 }}
          transition={{ duration: live && !on ? 0.7 : 0, ease: 'easeIn' }} />
        {children.split('|').map((l, i) => <span key={l}>{i ? ' ' : ''}{l}</span>)}
      </m.p>
    </div>
  )
}

export function Lever({ id }: { id: WorldId }) {
  const on = useStore((s) => s.laws[id])
  return (
    <button className="lever" role="switch" aria-checked={on} aria-label={`Law: ${worlds[id].law.replace('|', ' ')}`} onClick={() => setLaw(id, !on)}>
      <span className="slot"><span className="knob" /></span>
      <span className="lever-text">{on ? 'Law on' : 'Law off'}</span>
    </button>
  )
}

export function Law({ id }: { id: WorldId }) {
  const on = useStore((s) => s.laws[id])
  return (
    <div className="law">
      <LawSign on={on}>{worlds[id].law}</LawSign>
      <Lever id={id} />
      <p className="off-note" aria-live="polite">{on ? '' : worlds[id].off}</p>
    </div>
  )
}

export function HoldRewind({ hold, label = 'Hold to rewind' }: { hold: (on: boolean) => void; label?: string }) {
  const t = useRef(0)
  const up = () => hold(false)
  return (
    <button className="hold" onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* old browser */ } hold(true) }}
      onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onBlur={up}
      onKeyDown={(e) => {
        if (e.key === ' ') { e.preventDefault(); if (!e.repeat) hold(true) }
        if (e.key === 'Enter' && !e.repeat) { hold(true); clearTimeout(t.current); t.current = window.setTimeout(up, 2000) }
      }}
      onKeyUp={(e) => { if (e.key === ' ') up() }}>
      <BackIcon />{label}
    </button>
  )
}
export const BackIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 5v5h5" /><path d="M4.6 10A8 8 0 1 1 4 13.5" />
  </svg>
)

export function World({ id, className = '', children }: { id: WorldId; className?: string; children: ReactNode }) {
  const on = useStore((s) => s.laws[id])
  return <section id={id} className={`world w-${id} ${className}`} data-off={on ? undefined : ''} aria-labelledby={`${id}-h`}>{children}</section>
}
export function Head({ id }: { id: WorldId }) {
  const w = worlds[id]
  return <><h2 id={`${id}-h`}>{w.name}</h2>{w.lead && <p className="lead">{w.lead}</p>}</>
}
export function Facts({ id }: { id: WorldId }) {
  const w = worlds[id]
  return (
    <div className="facts">
      <ul>{w.facts.map((f) => <li key={f}>{f}</li>)}</ul>
      <p>Built with {w.stack}</p>
      <Links items={w.links} />
    </div>
  )
}
export function Stage({ box, canvas, className, children, ...rest }: { box: RefObject<HTMLDivElement | null>; canvas: RefObject<HTMLCanvasElement | null>; className: string; children?: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div ref={box} className={`stage ${className}`} {...rest}><canvas ref={canvas} aria-hidden="true" />{children}</div>
}
export const Label = ({ id }: { id: WorldId }) => <p className="sim-label">{worlds[id].label}</p>
