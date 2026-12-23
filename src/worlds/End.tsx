import { useEffect, useRef, useState } from 'react'
import { constants, ending, GITHUB, LINKEDIN, WORLD_IDS } from '../data/content'
import { BackIcon, LawSign } from '../parts/parts'
import { rewindVisit, setLaw, useStore, visitStats } from '../lib/store'

export const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`

export default function End() {
  const laws = useStore((s) => s.laws), quiet = useStore((s) => s.reduced || !s.physics)
  const on = WORLD_IDS.filter((w) => laws[w]).length
  const box = useRef<HTMLElement>(null)
  const [v, setV] = useState<{ ms: number; metres: number } | null>(null)
  useEffect(() => {
    let t = 0
    const io = new IntersectionObserver((e) => { clearInterval(t); if (e[0].isIntersecting) { setV(visitStats()); t = window.setInterval(() => setV(visitStats()), 1000) } })
    io.observe(box.current!)
    return () => { clearInterval(t); io.disconnect() }
  }, [])
  return (
    <section className="world w-end" id="end" ref={box} aria-label="Constants and contact">
      <table className="constants"><caption>Constants</caption><tbody>{constants.map(([k, x]) => <tr key={k}><th scope="row">{k}</th><td>{x}</td></tr>)}</tbody></table>
      <div className="finish">
        <p className="ending">{ending}</p>
        <p className="big-links"><a href={LINKEDIN} target="_blank" rel="noreferrer">Write to me on LinkedIn</a><a href={GITHUB} target="_blank" rel="noreferrer">See my code on GitHub</a></p>
        <div className="time"><LawSign on>Time only runs forward.</LawSign><button className="rewind-all" onClick={rewindVisit}><BackIcon />{quiet ? 'Back to the start' : 'Rewind my visit'}</button></div>
        <p className="small">{v ? `You were here for ${Math.floor(v.ms / 60000)} min ${Math.floor(v.ms / 1000) % 60} s and scrolled about ${Math.max(1, Math.round(v.metres))} metres. ` : ''}{on} of 6 laws are on.{on === 0 && ' Everything is ordinary here.'}</p>
        {on < 6 && <button className="btn" onClick={() => WORLD_IDS.forEach((w) => setLaw(w, true))}>Turn my laws back on</button>}
        <footer><p className="small">Built with React, three.js and planck. No tracking, no cookies.</p></footer>
      </div>
    </section>
  )
}
