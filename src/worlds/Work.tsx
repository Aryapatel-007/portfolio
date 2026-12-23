import { useEffect, useRef, useState } from 'react'
import { aakar, intern } from '../data/content'
import { Head, HoldRewind, Label, Law, Links, Stage, World } from '../parts/parts'
import { useSim } from '../lib/sim'
import { useStore } from '../lib/store'
import type { WireView } from './wire.sim'

export default function Work() {
  const on = useStore((s) => s.laws.wire)
  const { box, canvas, view: v, send, hold } = useSim<WireView>('wire', () => import('./wire.sim'), { inside: 0, waiting: 0, cut: false, joining: false, blocked: 0 })
  const [said, say] = useState('')
  const was = useRef(false)
  useEffect(() => {
    if (v.cut) say(on ? 'The wire is cut. People are still walking in.' : 'The wire is cut. Nobody gets in.')
    else if (was.current) say('Back online. Everything that waited is being sent.')
    was.current = v.cut
  }, [v.cut, on])
  return (
    <World id="wire">
      <div className="wide-head"><Head id="wire" /><Law id="wire" /></div>
      <Stage box={box} canvas={canvas} className="s-wire" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); send('tap', e.clientX - r.left, e.clientY - r.top) }} />
      <div className="row wire-row">
        <button className="btn solid" onClick={() => send(v.cut ? 'join' : 'cut')}>{v.cut ? 'Join the wire' : 'Cut the wire'}</button>
        <HoldRewind hold={hold} />
        <p className="counts"><span>Let in <b>{v.inside}</b></span><span>{v.blocked ? <>Waiting outside <b>{v.blocked}</b></> : <>Waiting to sync <b>{v.waiting}</b></>}</span></p>
      </div>
      <p className="status" aria-live="polite">{said || 'Every entry is sent down the wire. Tap the wire to cut it.'}</p>
      <Label id="wire" />
      <div className="jobs">
        <div>
          <h3>{aakar.title}</h3><p className="lead">{aakar.text}</p>
          <dl>{aakar.products.map((p) => <div key={p.name}><dt>{p.name}</dt><dd>{p.text}{p.link && <Links items={[p.link]} />}</dd></div>)}</dl>
        </div>
        <div><h3>{intern.title}</h3><p>{intern.text}</p><Links items={[{ text: 'BugLens on GitHub', href: 'https://github.com/Aryapatel-007/BugLens' }]} /></div>
      </div>
    </World>
  )
}
