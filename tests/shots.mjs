// Looks at every section. node tests/shots.mjs <out folder>
import { chromium } from 'playwright-core'
const out = process.argv[2] ?? '/tmp/shots'
const url = process.env.URL ?? 'http://localhost:4173'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
const sizes = (process.env.SIZES ?? 'phone,desk').split(',')
for (const [n, w, h, d] of [['phone', 390, 844, 2], ['desk', 1440, 900, 1]]) {
  if (!sizes.includes(n)) continue
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, hasTouch: n === 'phone', isMobile: n === 'phone' })
  const p = await c.newPage()
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.log(n, m.type(), m.text().slice(0, 300)))
  p.on('pageerror', (e) => console.log(n, 'PAGEERROR', e.message))
  await p.goto(url + '/?test=1')
  await p.waitForFunction(() => document.querySelector('.tower.solid'), null, { timeout: 30000 }).catch(() => console.log(n, 'no 3D'))
  await p.waitForFunction(() => window.__tower && !window.__tower.playing, null, { timeout: 60000 }).catch(() => console.log(n, 'opening stuck'))
  await p.waitForTimeout(500)
  await p.screenshot({ path: `${out}/${n}-hero.png` })
  console.log(n, 'overflow', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'height', await p.evaluate(() => document.body.scrollHeight))
  for (const id of ['argus', 'caveman', 'sunday', 'twine', 'wire', 'tracks', 'end']) {
    await p.evaluate((i) => document.getElementById(i).scrollIntoView({ behavior: 'instant' }), id)
    await p.waitForTimeout(700)
    await p.evaluate((i) => { const w = window.__worlds?.[i]; if (!w) return; if (i === 'caveman') { w.step(60); w.sim.input('compile') } if (i === 'twine') { w.sim.input('mira'); w.sim.input('dev') } w.step(i === 'argus' ? 480 : 400) }, id)
    await p.waitForTimeout(200)
    await p.locator('#' + id).screenshot({ path: `${out}/${n}-${id}.png` })
  }
  await c.close()
}
await b.close()
