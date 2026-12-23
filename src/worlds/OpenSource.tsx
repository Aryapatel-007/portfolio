import { prs } from '../data/content'
import { Head, HoldRewind, Label, Law, Stage, World } from '../parts/parts'
import { useSim } from '../lib/sim'
import { useStore } from '../lib/store'
import type { TrackView } from './tracks.sim'

export default function OpenSource() {
  const on = useStore((s) => s.laws.tracks)
  const { box, canvas, view: v, send, hold } = useSim<TrackView>('tracks', () => import('./tracks.sim'), { hot: -1, B: 0.6 })
  const group = (code: boolean) => (
    <ul className="prs">{prs.map((p, i) => p.code === code && (
      <li key={p.n}><a href={p.href} target="_blank" rel="noreferrer" data-hot={v.hot === i ? '' : undefined}
        onPointerEnter={() => send('hot', i)} onPointerLeave={() => send('hot', -1)} onFocus={() => send('hot', i)} onBlur={() => send('hot', -1)}>{p.text}</a></li>
    ))}</ul>
  )
  return (
    <World id="tracks">
      <div className="split flip">
        <div className="say"><Head id="tracks" /><Law id="tracks" /></div>
        <div className="play">
          <Stage box={box} canvas={canvas} className="s-tracks" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); send('tap', e.clientX - r.left, e.clientY - r.top) }} />
          <p className="status">{v.hot >= 0 ? prs[v.hot].text : 'Tap a track to see which pull request it is.'}</p>
          <div className="row">
            <label className="slide">Magnet strength<input type="range" min={-1} max={1} step={0.05} value={v.B} disabled={!on} onChange={(e) => send('field', +e.target.value)} /></label>
            <HoldRewind hold={hold} />
          </div>
          <Label id="tracks" />
        </div>
        <div className="facts prs-wrap"><h3>Code</h3>{group(true)}<h3>Docs</h3>{group(false)}</div>
      </div>
    </World>
  )
}
