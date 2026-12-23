import { domAnimation, LazyMotion } from 'motion/react'
import { useEffect } from 'react'
import { GITHUB, LINKEDIN, WORLD_IDS } from './data/content'
import { Hero } from './hero/Hero'
import { rewindVisit, set, startVisit, useStore } from './lib/store'
import { BackIcon } from './parts/parts'
import Argus from './worlds/Argus'
import Caveman from './worlds/Caveman'
import End, { mmss } from './worlds/End'
import OpenSource from './worlds/OpenSource'
import Sunday from './worlds/Sunday'
import Twine from './worlds/Twine'
import Work from './worlds/Work'

function Bar() {
  const physics = useStore((s) => s.physics), seen = useStore((s) => s.seenWorld), ordinary = useStore((s) => WORLD_IDS.every((w) => !s.laws[w]))
  const flip = () => { set({ physics: !physics }); try { localStorage.setItem('physics', physics ? 'off' : 'on') } catch { /* private window */ } }
  return (
    <header className="bar-top">
      <a className="me" href="#top">{ordinary ? 'Ordinary world' : 'Arya Patel'}</a>
      {seen && <button className="mini" aria-label="Rewind my visit" title="Rewind my visit" onClick={rewindVisit}><BackIcon /></button>}
      <nav aria-label="Profiles"><a href={GITHUB} target="_blank" rel="noreferrer">GitHub</a><a href={LINKEDIN} target="_blank" rel="noreferrer">LinkedIn</a></nav>
      <button className="phys" role="switch" aria-checked={physics} onClick={flip}><i />Physics</button>
    </header>
  )
}
function Clock() {
  const on = useStore((s) => s.rewinding), ms = useStore((s) => s.clock)
  return on ? <p className="clock" aria-hidden="true">{mmss(ms)}</p> : null
}

export default function App() {
  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion: reduce)')
    const f = () => set({ reduced: q.matches })
    q.addEventListener('change', f)
    const stop = startVisit()
    // The bar takes the colour of the world behind it.
    const paint = () => {
      const at = [...document.querySelectorAll<HTMLElement>('.hero, .world')].filter((w) => w.getBoundingClientRect().top < 60).pop()
      if (at) { document.documentElement.dataset.in = at.id }
    }
    paint(); addEventListener('scroll', paint, { passive: true })
    return () => { stop(); q.removeEventListener('change', f); removeEventListener('scroll', paint) }
  }, [])
  return (
    <LazyMotion features={domAnimation} strict>
      <a className="skip" href="#argus">Skip to projects</a>
      <Bar />
      <main><Hero /><Argus /><Caveman /><Sunday /><Twine /><Work /><OpenSource /><End /></main>
      <Clock />
    </LazyMotion>
  )
}
