import { useEffect, useState } from 'react'
import { Facts, Head, HoldRewind, Label, Law, Stage, World } from '../parts/parts'
import { useSim } from '../lib/sim'
import { useStore } from '../lib/store'
import type { ArgusView } from './argus.sim'

const DRAFTS = ['The library now closes at 6 PM, two hours earlier than before.', 'Your train has moved from platform 4 to platform 9.', 'An advert on the news page changed.', 'The exam has moved one week, to 19 January.']
const FROM = ['Library hours', 'Train board', 'News page', 'Exam notice']

export default function Argus() {
  const on = useStore((s) => s.laws.argus)
  const { box, canvas, view, send, hold } = useSim<ArgusView>('argus', () => import('./argus.sim'), { status: 'Watching four made-up pages.', page: -1, waiting: 0, yes: 0, unasked: 0 })
  const [pile, setPile] = useState<number[]>([])
  useEffect(() => { if (!on && view.unasked) setPile((p) => [(view.unasked - 1) % 4, ...p].slice(0, 3)) }, [view.unasked])
  useEffect(() => { if (on) setPile([]) }, [on])
  const has = on && view.page >= 0
  return (
    <World id="argus">
      <div className="split">
        <div className="say"><Head id="argus" /><Law id="argus" /></div>
        <div className="play">
          <Stage box={box} canvas={canvas} className="s-argus" />
          <div className="draft">
            <p className="small">{on ? (has ? `Draft message, from: ${FROM[view.page]}` : 'No draft yet') : `Sent without asking: ${view.unasked}`}</p>
            {on ? <p className="draft-text">{has ? DRAFTS[view.page] : 'The marbles are still rolling.'}</p>
              : <ul className="pile">{pile.map((p, i) => <li key={view.unasked - i}>{DRAFTS[p]}</li>)}</ul>}
            <div className="row">
              <button className="btn solid" disabled={!has} onClick={() => send('yes')}>Approve</button>
              <button className="btn" disabled={!has} onClick={() => send('no')}>Reject</button>
              {!on && <span className="small">There is no gate to hold.</span>}
            </div>
          </div>
          <p className="status" aria-live="polite">{view.status}{view.waiting > 1 ? ` ${view.waiting} are waiting at the gate.` : ''}</p>
          <div className="row"><button className="btn" onClick={() => send('cut')}>Cut the power</button><HoldRewind hold={hold} /></div>
          <Label id="argus" />
        </div>
        <Facts id="argus" />
      </div>
    </World>
  )
}
