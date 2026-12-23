// Puts the whole page into the HTML, so it reads fine before any script runs.
import { readFile, rm, writeFile } from 'node:fs/promises'
const { render } = await import('../dist-ssr/entry-server.js')
const file = new URL('../dist/index.html', import.meta.url)
const html = await readFile(file, 'utf8')
if (!html.includes('<!--app-->')) throw new Error('dist/index.html has no <!--app--> mark')
await writeFile(file, html.replace('<!--app-->', () => render()))
await rm(new URL('../dist-ssr', import.meta.url), { recursive: true })
