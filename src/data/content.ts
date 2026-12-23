// Every word on the page lives here.
export const GITHUB = 'https://github.com/Aryapatel-007'
export const LINKEDIN = 'https://www.linkedin.com/in/arya-patel-513262396'

export type WorldId = 'argus' | 'caveman' | 'sunday' | 'twine' | 'wire' | 'tracks'
export const WORLD_IDS: WorldId[] = ['argus', 'caveman', 'sunday', 'twine', 'wire', 'tracks']

export interface Link { text: string; href: string }
export interface WorldCopy {
  id: WorldId; name: string; law: string; lead: string; facts: string[]; stack: string; links: Link[]; off: string; label: string
}

export const hero = {
  statement: 'I build AI agents that run on your own machine, and business software that keeps working when the internet does not.',
  status: 'Computer science student at Ahmedabad University, India. Co-founder at Aakar. Open to AI / ML and software engineering internships, summer 2027.',
  bridge: 'Every program is a small world, and the person who writes it picks the laws. Here are mine. Each one has a lever. Switch it off and see what happens without it.',
}

export const short: { id: WorldId; name: string; text: string; links: Link[] }[] = [
  { id: 'argus', name: 'Argus', text: 'Watches web pages, tells you what really changed, and asks before it acts.', links: [{ text: 'Code', href: 'https://github.com/Aryapatel-007/argus' }] },
  { id: 'caveman', name: 'Caveman Code', text: 'Local models write an edit, the compiler picks the winner.', links: [{ text: 'Code', href: 'https://github.com/Aryapatel-007/caveman-code' }] },
  { id: 'sunday', name: 'Sunday', text: 'A voice assistant for Android that wakes offline.', links: [{ text: 'Code', href: 'https://github.com/Aryapatel-007/sunday' }] },
  { id: 'twine', name: 'Twine', text: 'Two AI agents have the first conversation for you.', links: [{ text: 'Code', href: 'https://github.com/Yagnik-Trivedi/dating-agent' }, { text: 'Live', href: 'https://twine-ai.vercel.app' }] },
]

export const worlds: Record<WorldId, WorldCopy> = {
  argus: {
    id: 'argus', name: 'Argus', law: 'Nothing acts|without a yes.',
    lead: 'Argus watches web pages, works out what really changed, and drafts a message. The message stays a draft until you approve it.',
    facts: [
      'One run is a typed graph of nine steps. It can change its own plan while it runs.',
      'It picks a model for each step around the memory of one GPU.',
      'After a crash it carries on without repeating finished work.',
      'The gate is part of the structure. A graph that could act without passing it is refused. In a 24-scenario benchmark there were zero gate violations.',
    ],
    stack: 'Python, Ollama, MCP, SQLite.',
    links: [{ text: 'Argus on GitHub', href: 'https://github.com/Aryapatel-007/argus' }],
    off: 'This is what an agent without a gate does: it sends everything. The real Argus has no switch for this. It refuses to run a graph that can skip the gate.',
    label: 'A simulation with made-up pages. Nothing is watched or sent.',
  },
  caveman: {
    id: 'caveman', name: 'Caveman Code', law: 'Only what compiles|has weight.',
    lead: 'Caveman Code is an AI coding agent for VS Code that runs on local models. Several models propose an edit, and your own compiler decides which one is good.',
    facts: [
      'Each proposal is compiled in a shadow copy of the project.',
      'The leader repairs itself from its own compiler errors.',
      'Nothing touches your files until you review the diff.',
    ],
    stack: 'TypeScript, VS Code API, Ollama.',
    links: [{ text: 'Caveman Code on GitHub', href: 'https://github.com/Aryapatel-007/caveman-code' }],
    off: 'Without the compiler, the most confident answer wins. Confident is not the same as correct.',
    label: 'A simulation. The scoring rules are the real ones, the four proposals are made up.',
  },
  sunday: {
    id: 'sunday', name: 'Sunday', law: 'Only one word|has any force.',
    lead: 'Sunday is a voice assistant for Android. Say its name and it wakes up, offline. Then it reads the screen, taps, types and scrolls for you, and asks before a risky step.',
    facts: [
      'I fine-tuned Llama 3.1 8B on 530 examples of phone actions. The loss went from 4.14 to 0.18 in about 90 minutes on an RTX 4060 laptop.',
      'The model is quantized to GGUF.',
    ],
    stack: 'Kotlin, Llama 3.1 8B, Unsloth. The code is private for now, so ask me for access.',
    links: [{ text: 'Sunday on GitHub', href: 'https://github.com/Aryapatel-007/sunday' }],
    off: 'If every word has force, a phone in a busy room never sits still.',
    label: 'A drawing of a phone, not the real app. It does not use your microphone.',
  },
  twine: {
    id: 'twine', name: 'Twine', law: 'Attraction must|be mutual.',
    lead: "Twine is an AI dating agent. When two people like each other, their agents have the first conversation, each in its person's own voice.",
    facts: [
      "Afterwards each agent writes a private verdict. Every reason has to quote the other person's words.",
      'Each person has their own knowledge graph.',
      'Built by a team of four for the Nebius x NVIDIA Global AI Hackathon.',
    ],
    stack: 'JavaScript, NVIDIA Nemotron, embeddings.',
    links: [{ text: 'Try Twine live', href: 'https://twine-ai.vercel.app' }, { text: 'Twine on GitHub', href: 'https://github.com/Yagnik-Trivedi/dating-agent' }],
    off: 'One like is enough here. Only one of them chose this.',
    label: 'A simulation with two invented people. The conversation is written by hand.',
  },
  wire: {
    id: 'wire', name: 'Work', law: 'Cutting the wire|changes nothing.',
    lead: '', facts: [], stack: '', links: [],
    off: 'Most systems stop at the gate when the line drops.',
    label: 'A simulation of a gate, not live data.',
  },
  tracks: {
    id: 'tracks', name: 'Open source', law: 'Small pushes|bend big paths.',
    lead: '12 merged pull requests in 10 projects. Two of them are in uproot, a file library for particle physics, so all twelve are drawn here like tracks in an old particle photograph.',
    facts: [], stack: '', links: [],
    off: 'The lever is the magnet. Without it, nothing bends.',
    label: 'Drawn by a small simulation, not detector data.',
  },
}

export const aakar = {
  title: 'Aakar, co-founder and full stack engineer, 2026 to now',
  text: 'A five-person software startup in Ahmedabad.',
  products: [
    { name: 'Akhil Bharti', text: 'Registration and entry for the ABRSM Gujarat State Conference on 20 December 2026: sign-up, UPI payment checks, QR passes, and gate scanning that keeps working when the venue wifi does not. MERN.', link: { text: 'Akhil Bharti on GitHub', href: 'https://github.com/riship-17/akhil-bharti' } },
    { name: 'Dakaar', text: "Restaurant billing that runs on the restaurant's own PC. Tablets connect over local wifi, and it works with no internet. MERN.", link: { text: 'Dakaar on GitHub', href: 'https://github.com/Aryapatel-007/dakaar-releases' } },
    { name: 'Forge ERP', text: 'For companies that build pharmaceutical machines. Append-only ledgers and Indian GST. MERN.', link: { text: 'Forge ERP on GitHub', href: 'https://github.com/Aryapatel-007/forge-erp' } },
    { name: 'Forge PDM', text: 'Version control for SOLIDWORKS and AutoCAD files, in active development. C#, .NET, React, PostgreSQL. The code is private for now, so ask me for access.', link: { text: 'Forge PDM on GitHub', href: 'https://github.com/Aryapatel-007/forge-pdm' } },
  ] as { name: string; text: string; link?: Link }[],
}
export const intern = {
  title: 'Testscenario Private Limited, AI intern, 18 May to 23 June 2026',
  text: 'Built BugLens and an AI test case generator, and ran manual QA.',
}

export interface PR { n: number; text: string; href: string; code: boolean; angle: number; p0: number; q: number; len: number }
const pr = (repo: string, n: number, text: string, code: boolean, angle: number, p0: number, q: number, len: number): PR =>
  ({ n, text, code, angle, p0, q, len, href: `https://github.com/${repo}/pull/${n}` })
export const prs: PR[] = [
  pr('scikit-hep/uproot', 1852, 'uproot: write 64-bit integer histograms', true, -7, 1, 1, 640),
  pr('scikit-hep/uproot', 1845, 'uproot: histogram axes with no edges', true, 8, 0.92, -1, 620),
  pr('jupyterlab/jupyterlab', 20749, 'JupyterLab: colour Python match guards correctly. Credited in the 4.7.0 release notes', true, -20, 0.8, -1, 600),
  pr('pydantic/pydantic-ai', 12126, 'pydantic-ai: document *args and **kwargs in tool schemas. Credited in v2.65.0', true, 22, 0.76, -1, 590),
  pr('sympy/sympy', 30905, 'SymPy: fractions in the Python printer', true, -36, 0.66, 1, 560),
  pr('axios/axios', 11429, 'axios: error codes', false, 37, 0.5, 1, 470),
  pr('axios/axios', 11430, 'axios: FormData limits', false, 50, 0.44, -1, 430),
  pr('rollup/rollup', 6638, 'Rollup', false, -52, 0.48, -1, 460),
  pr('koajs/koa', 2039, 'Koa', false, 66, 0.38, 1, 300),
  pr('nodejs/undici', 6172, 'undici', false, -68, 0.4, 1, 300),
  pr('python-poetry/poetry', 11213, 'Poetry', false, -86, 0.32, 1, 240),
  pr('markedjs/marked', 4192, 'marked', false, 84, 0.3, -1, 240),
]

export const constants: [string, string][] = [
  ['Degree', 'B.Tech Computer Science, Ahmedabad University, 2024 to 2028'],
  ['CGPA', '3.23 / 4.00'],
  ['JEE Main 2023', '99.55 percentile'],
  ['More than a Hack 2027, football analytics, Barca Innovation Hub', '32nd of 759 entries, team of four'],
  ['Away from the keyboard', 'long-distance running, chess, theoretical physics and mathematics, AI research papers'],
  ['Long-term goal', 'AGI'],
  ['Some day', 'a computer world that runs on different laws of physics. This page is practice.'],
]
export const ending = 'I am looking for an AI / ML or software engineering internship for summer 2027. The fastest way to reach me is LinkedIn.'
