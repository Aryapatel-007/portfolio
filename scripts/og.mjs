// Takes the share picture from the real page. Run by hand: npm run preview, then npm run og
import { chromium } from 'playwright-core'
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
const p = await b.newPage({ viewport: { width: 1200, height: 630 } })
await p.route('**/*.css', async (r) => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()) + '.bar-top,.intro,.lip,.short,.bridge,.world{display:none!important}:root{--m:150px!important}.hero{padding:45px 0 0!important}' }) })
await p.goto(process.env.URL ?? 'http://localhost:4173')
await p.waitForFunction(() => window.__tower && Math.abs(window.__tower.at(8)[2]) > 0.18, null, { polling: 10 })
await p.screenshot({ path: 'public/og.png' })
await b.close()
