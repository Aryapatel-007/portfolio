// Uses the page like a visitor. node tests/site.mjs (needs `npm run preview`)
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
const url = process.env.URL ?? 'http://localhost:4173', out = process.env.OUT ?? '/tmp/site'
mkdirSync(out, { recursive: true })
let bad = 0
const ok = (name, v, more = '') => { if (!v) bad++; console.log(v ? 'pass' : 'FAIL', name, more) }
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...o }); const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text())); await p.goto(url); return p }
const go = (p, id) => p.evaluate((i) => document.getElementById(i).scrollIntoView({ behavior: 'instant' }), id)

{ // desktop visit
  const p = await open()
  await p.waitForSelector('.tower.solid')
  await p.waitForFunction(() => { const t = window.__tower; return t && Math.abs(t.at(8)[2]) > 0.5 }, null, { timeout: 60000 })
  await p.screenshot({ path: out + '/falling.png' })
  await p.waitForFunction(() => !window.__tower.playing, null, { timeout: 60000 })
  ok('opening ends with the name', await p.evaluate(() => window.__tower.bodies.every((_, i) => Math.hypot(window.__tower.at(i)[0] - window.__tower.home[i][0], window.__tower.at(i)[1] - window.__tower.home[i][1]) < 0.01)))
  await p.click('[aria-label="To your finger"]'); await p.mouse.move(1000, 380); await p.waitForTimeout(3500)
  await p.screenshot({ path: out + '/finger.png' })
  ok('lip follows the law', (await p.textContent('.lip>p')).includes('to your finger'))
  await p.click('[aria-label="Up"]'); await p.waitForTimeout(2500)
  ok('letters fall up', await p.evaluate(() => window.__tower.at(0)[1] > 2))
  await go(p, 'argus'); await p.waitForFunction(() => !document.querySelector('.draft .solid').disabled, null, { timeout: 40000 })
  await p.click('.draft .solid'); await p.waitForTimeout(1500); await p.screenshot({ path: out + '/argus-yes.png' })
  ok('approve sends', /Nine steps|Sent/.test(await p.textContent('#argus .status')))
  for (const id of ['argus', 'caveman', 'sunday', 'twine', 'wire', 'tracks']) {
    await go(p, id)
    if (id === 'twine') await p.click('#twine .like')
    if (id === 'wire') { await p.waitForTimeout(500); await p.click('#wire .wire-row .solid') }
    await p.locator(`#${id} .lever`).scrollIntoViewIfNeeded(); await p.click(`#${id} .lever`)
    if (id === 'sunday') await p.click('#sunday .btn:text-is("Monday")')
    await p.waitForTimeout(id === 'argus' ? 5000 : 3000)
    await p.locator('#' + id).screenshot({ path: `${out}/off-${id}.png` })
  }
  await go(p, 'end'); await p.waitForTimeout(300)
  ok('all laws off is noticed', (await p.textContent('.me')) === 'Ordinary world')
  const t = Date.now(); await p.click('.rewind-all'); await p.waitForTimeout(1300); await p.screenshot({ path: out + '/rewind.png' })
  await p.waitForFunction(() => !document.documentElement.classList.contains('rewinding'), null, { timeout: 30000 })
  ok('rewind ends at the top', await p.evaluate(() => scrollY) < 2, `${Date.now() - t} ms`)
  ok('rewind heals all laws', (await p.locator('.lever[aria-checked=true]').count()) === 6)
  await p.waitForTimeout(2500); await p.screenshot({ path: out + '/after.png' })
  ok('the name is back', await p.evaluate(() => window.__tower.bodies.every((_, i) => Math.hypot(window.__tower.at(i)[0] - window.__tower.home[i][0], window.__tower.at(i)[1] - window.__tower.home[i][1]) < 0.01)))
  // rewind can be stopped
  await go(p, 'end'); await p.click('.rewind-all'); await p.waitForTimeout(900); await p.mouse.wheel(0, 5); await p.waitForTimeout(400)
  ok('a wheel stops the rewind', await p.evaluate(() => scrollY > 50 && !document.documentElement.classList.contains('rewinding')))
  ok('no errors', !p.errs.length, p.errs.join(' | ').slice(0, 400)); await p.context().close()
}
{ // Sunday on a phone
  const p = await open({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  await go(p, 'sunday'); await p.waitForTimeout(400)
  const say = (w) => p.locator(`#sunday .btn:text-is("${w}")`).tap()
  await say('Monday'); await p.waitForTimeout(900); ok('Monday does nothing', (await p.textContent('#sunday .status')).includes('Nothing moved'))
  await say('Sunday'); await p.waitForTimeout(900)
  await p.locator('.cmds .solid').nth(1).tap(); await p.waitForSelector('.sheet', { timeout: 20000 }); await p.locator('.phone-room').screenshot({ path: out + '/ask.png' })
  await p.locator('.sheet .solid').tap(); await p.waitForTimeout(500); ok('sends only after yes', (await p.textContent('#sunday .status')).includes('after you said yes'))
  await p.locator('.cmds .solid').nth(0).tap(); await p.waitForFunction(() => document.querySelector('#sunday .status').textContent.startsWith('Done'), null, { timeout: 25000 }); await p.locator('.phone-room').screenshot({ path: out + '/note.png' })
  ok('phone: no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const small = await p.evaluate(() => [...document.querySelectorAll('button')].filter((x) => { const r = x.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5) }).map((x) => x.textContent || x.ariaLabel))
  ok('buttons are 44 px', !small.length, small.join())
  // a swipe that starts on the letters scrolls the page
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(300)
  const box = await p.locator('.tower').boundingBox(), cdp = await p.context().newCDPSession(p)
  await cdp.send('Input.synthesizeScrollGesture', { x: 200, y: Math.min(880, box.y + box.height - 60), yDistance: -400, speed: 1600 }); await p.waitForTimeout(300)
  ok('swipe on the letters scrolls', await p.evaluate(() => scrollY > 200), String(await p.evaluate(() => scrollY)))
  ok('phone: no errors', !p.errs.length, p.errs.join()); await p.context().close()
}
{ const p = await open({ javaScriptEnabled: false }); const t = await p.textContent('main'); ok('complete without JavaScript', ['Argus', 'Caveman Code', 'Sunday', 'Twine', 'Akhil Bharti', 'Forge PDM', '3.23', 'uproot', 'LinkedIn'].every((x) => t.includes(x))); await p.screenshot({ path: out + '/nojs.png' }); await p.context().close() }
{ const p = await open({ reducedMotion: 'reduce' }); await p.waitForTimeout(2500); ok('reduced motion: 3D is not loaded', !(await p.locator('.tower.solid').count()))
  await go(p, 'argus'); await p.waitForTimeout(900); ok('reduced motion: a draft waits, still', !(await p.locator('.draft .solid').isDisabled())); await p.click('.draft .solid'); await p.waitForTimeout(200)
  await p.evaluate(() => scrollTo(0, 0)); await p.click('[aria-label="Up"]'); await p.waitForSelector('.tower.solid'); await p.waitForTimeout(800); await p.screenshot({ path: out + '/reduced-up.png' })
  await p.click('.lip .hold'); await go(p, 'end'); await p.click('.rewind-all'); await p.waitForTimeout(300); ok('reduced motion: back to the start', await p.evaluate(() => scrollY) < 2); ok('reduced motion: no errors', !p.errs.length, p.errs.join()); await p.context().close() }
await b.close(); console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0)
