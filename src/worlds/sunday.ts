export const isSunday = (w: string) => w.trim().toLowerCase().replace(/[^a-z ]/g, '').split(' ')[0] === 'sunday'
/** The two ends are the real training numbers. The curve between them is drawn. */
export const loss = (n: number) => 0.18 + (3.96 * (Math.exp((-5 * n) / 530) - Math.exp(-5))) / (1 - Math.exp(-5))
export type App = 'lock' | 'home' | 'notes' | 'messages' | 'chat' | 'calculator' | 'camera' | 'torch'
export interface S { phase: 'asleep' | 'awake' | 'acting' | 'asking'; app: App; typed: string; dot: [number, number] | null; scan: boolean; status: string; shake: number; saved: boolean; sent: boolean }
export const asleep: S = { phase: 'asleep', app: 'lock', typed: '', dot: null, scan: false, status: 'Asleep. Listening for one word.', shake: 0, saved: false, sent: false }
