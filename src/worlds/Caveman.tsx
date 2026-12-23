import { Facts, Head, HoldRewind, Label, Law, Stage, World } from '../parts/parts'
import { useSim } from '../lib/sim'
import type { CaveView } from './caveman.sim'

const start: CaveView = { phase: 'hang', sel: 0, lead: -1, landed: false, stones: [[2, 1, 1, 100], [1, 0, 1, 150], [1, 3, 1, -450], [0, 0, 0, -5000]].map(([fixed, bad, p, score]) => ({ fixed, bad, proposed: !!p, score })) }
const ERR = ["app.ts(3,17): error TS7006: Parameter 'items' implicitly has an 'any' type.", "app.ts(7,16): error TS7006: Parameter 'item' implicitly has an 'any' type."]
const DIFF = ['- function total(items) {', '+ function total(items: Item[]) {', '    return items.reduce((sum, item) => sum + item.price, 0)', '  }', '- function label(item) {', '+ function label(item: Item) {', '    return item.name', '  }']

function Stepper({ name, value, send, min, max }: { name: string; value: number; send: (d: number) => void; min: number; max: number }) {
  return (
    <span className="stepper"><button aria-label={`${name}, less`} disabled={value <= min} onClick={() => send(-1)}>−</button><b>{value}</b><button aria-label={`${name}, more`} disabled={value >= max} onClick={() => send(1)}>+</button></span>
  )
}

export default function Caveman() {
  const { box, canvas, view: v, send, hold } = useSim<CaveView>('caveman', () => import('./caveman.sim'), start)
  const s = v.stones[v.sel], L = 'ABCD', on = v.phase !== 'chaos', shown = v.phase !== 'hang' && on
  return (
    <World id="caveman">
      <div className="caves">
        <div className="say"><Head id="caveman" /></div>
        <Stage box={box} canvas={canvas} className="s-cave" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); send('tap', e.clientX - r.left, e.clientY - r.top) }} />
        <div className="cave-law"><Law id="caveman" /></div>
        <div className="panel">
          <div className="row picks" role="radiogroup" aria-label="Proposals">
            {v.stones.map((_, i) => <button key={i} role="radio" aria-checked={v.sel === i} className="pick" onClick={() => send('select', i)}>{L[i]}{v.lead === i && shown ? ' leads' : ''}</button>)}
          </div>
          {!on ? <p className="lead">{v.landed ? 'C landed. It had 3 new errors and the most confidence.' : 'C is the most confident, so C is the heaviest.'}</p>
            : !shown ? <p>Four local models each proposed an edit. The project starts with 2 errors. Nobody knows yet which edit is any good.</p>
            : !s.proposed ? <p>Proposal {L[v.sel]} changed nothing, so it scores {s.score.toLocaleString('en-US')} and floats away.</p>
            : (
              <table className="score"><caption>Proposal {L[v.sel]}, total {s.score}</caption><tbody>
                <tr><th>Errors fixed, of 2</th><td>{v.phase === 'weigh' ? <Stepper name="Errors fixed" value={s.fixed} min={0} max={2} send={(d) => send('fixed', d)} /> : s.fixed}</td><td>+{150 * s.fixed}</td></tr>
                <tr><th>New errors</th><td>{v.phase === 'weigh' ? <Stepper name="New errors" value={s.bad} min={0} max={4} send={(d) => send('bad', d)} /> : s.bad}</td><td>{s.bad ? `−${200 * s.bad}` : 0}</td></tr>
                <tr><th>Clean build</th><td>{s.fixed === 2 && !s.bad ? 'yes' : 'no'}</td><td>{s.fixed === 2 && !s.bad ? '+400' : 0}</td></tr>
              </tbody></table>
            )}
          {v.phase === 'repair' && <p className="code" aria-live="polite">{s.bad ? ERR[1] : s.fixed < 2 ? ERR[s.fixed] : 'No errors.'}</p>}
          {v.phase === 'clean' && <pre className="code diff" aria-label="The proposed change">{DIFF.map((l, i) => <span key={i} data-k={l[0]}>{l}{'\n'}</span>)}</pre>}
          <div className="row" aria-live="polite">
            {v.phase === 'hang' && <button className="btn solid" onClick={() => send('compile')}>Compile all four</button>}
            {v.phase === 'weigh' && <button className="btn solid" onClick={() => send('repair')}>Let the leader repair itself</button>}
            {v.phase === 'repair' && <span className="status">Reading its own compiler errors.</span>}
            {v.phase === 'clean' && <><button className="btn solid" onClick={() => send('accept')}>Accept the change</button><button className="btn" onClick={() => send('throw')}>Throw it away</button></>}
            {(v.phase === 'accepted' || v.phase === 'thrown') && <><span className="status">{v.phase === 'accepted' ? '1 change, accepted by you.' : 'No files changed.'}</span><button className="btn" onClick={() => send('again')}>Start again</button></>}
            <HoldRewind hold={hold} />
          </div>
          <Label id="caveman" />
        </div>
        <Facts id="caveman" />
      </div>
    </World>
  )
}
