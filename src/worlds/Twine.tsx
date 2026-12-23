import { useEffect, useState } from 'react'
import { Facts, Head, HoldRewind, Label, Law, Stage, World } from '../parts/parts'
import { useSim } from '../lib/sim'
import { useStore } from '../lib/store'
import type { TwineView } from './twine.sim'

const CHAT = [
  ['Mira', 'I always take the train seat by the door. I like watching platforms go by.'],
  ['Dev', 'I plan trips around food. I once took a six hour bus for one plate of poha.'],
  ['Mira', 'Was it worth six hours?'],
  ['Dev', 'The poha was average. The bus was the good part.'],
  ['Mira', 'That is the right answer. I do not trust people who only like arriving.'],
  ['Dev', 'Then we should go somewhere slowly.'],
]
const VERDICT = {
  Mira: [['Enjoys the journey.', 3, 'The bus was the good part.'], ['Makes an effort for small things.', 1, 'I once took a six hour bus for one plate of poha.']],
  Dev: [['Notices things on the way.', 0, 'I like watching platforms go by.'], ['Has opinions and says them.', 4, 'I do not trust people who only like arriving.']],
} as Record<string, [string, number, string][]>

export default function Twine() {
  const on = useStore((s) => s.laws.twine)
  const { box, canvas, view: v, send, hold } = useSim<TwineView>('twine', () => import('./twine.sim'), { mira: false, dev: false, lines: 0, stopped: false, verdict: false })
  const [who, setWho] = useState('Mira')
  const [mark, setMark] = useState(-1)
  useEffect(() => { if (!v.verdict) setMark(-1) }, [v.verdict])
  useEffect(() => { send('pull', mark >= 0 ? 1 : 0) }, [mark])
  const [liker, other] = v.mira ? ['Mira', 'Dev'] : ['Dev', 'Mira']
  const status = v.mira && v.dev ? (v.verdict ? 'The agents are done. Each one wrote a private verdict.' : 'Both said yes, so their agents are talking.')
    : v.mira || v.dev ? (on ? `${liker} likes ${other}. Nothing pulls yet.` : `${other} never said yes.`) : 'Two strangers. Give each one a like.'
  return (
    <World id="twine">
      <div className="split">
        <div className="say"><Head id="twine" /><Law id="twine" /></div>
        <div className="play">
          <Stage box={box} canvas={canvas} className="s-twine" />
          <div className="row">
            <button className="btn like" aria-pressed={v.mira} onClick={() => send('mira')}>Mira likes Dev</button>
            <button className="btn like" aria-pressed={v.dev} onClick={() => send('dev')}>Dev likes Mira</button>
            <HoldRewind hold={hold} />
          </div>
          <p className="status" aria-live="polite">{v.stopped ? 'The conversation stopped.' : status}</p>
          <ol className="chat" aria-live="polite" data-stopped={v.stopped ? '' : undefined}>
            {CHAT.slice(0, v.lines).map(([n, t], i) => <li key={i} className={n === 'Mira' ? 'from-m' : 'from-d'} data-mark={mark === i ? '' : undefined}><b>{n}'s agent</b>{t}</li>)}
          </ol>
          {v.verdict && (
            <div className="verdict">
              <div className="row between"><h3>{who}'s private verdict</h3><button className="btn" onClick={() => { setWho(who === 'Mira' ? 'Dev' : 'Mira'); setMark(-1) }}>Read {who === 'Mira' ? "Dev's" : "Mira's"}</button></div>
              {VERDICT[who].map(([r, i, q]) => <button key={r} className="reason" aria-pressed={mark === i} onClick={() => setMark(mark === i ? -1 : i)}><b>{r}</b> Because {who === 'Mira' ? 'Dev' : 'Mira'}'s agent said: “{q}”</button>)}
            </div>
          )}
          <Label id="twine" />
        </div>
        <Facts id="twine" />
      </div>
    </World>
  )
}
