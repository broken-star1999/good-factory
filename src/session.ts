import type { RunState } from './game'

const RUN_KEY = 'good-factory.run.v1'
const OPTIONS_KEY = 'good-factory.options.v1'

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // The current run remains playable when browser storage is unavailable.
  }
}

export function loadRun(): RunState | null {
  const raw = read(RUN_KEY) as RunState | null
  if (!raw || typeof raw.seed !== 'string' || !Number.isInteger(raw.shift) ||
    typeof raw.cash !== 'number' || !['order', 'plan', 'report', 'shop', 'ended'].includes(raw.phase) ||
    ![raw.orders, raw.hand, raw.line, raw.equipment, raw.offers, raw.ledger, raw.audits].every(Array.isArray)) return null
  if (Array.isArray(raw.batches) && Array.isArray(raw.drafted) && Array.isArray(raw.draftOffers)) return raw
  const production = raw.production ? { ...raw.production, batch: 1 } : null
  return {
    ...raw,
    batch: 1,
    batches: production ? [production] : [],
    drafted: [],
    draftOffers: [],
    draftChoice: null,
    production,
    ledger: raw.ledger.map(entry => {
      const batch = { ...entry.production, batch: 1 }
      return { ...entry, production: batch, batches: [batch], materialCost: entry.order.cost }
    }),
  }
}

export function saveRun(run: RunState) {
  write(RUN_KEY, run)
}

export function loadOptions(): { sound: boolean; best: number } {
  const options = read(OPTIONS_KEY) as { sound?: unknown; best?: unknown } | null
  return {
    sound: options?.sound !== false,
    best: typeof options?.best === 'number' && Number.isFinite(options.best) ? Math.max(options.best, 0) : 0,
  }
}

export function saveOptions(options: { sound: boolean; best: number }) {
  write(OPTIONS_KEY, options)
}

let audio: AudioContext | undefined

export type ToneKind = 'tap' | 'success' | 'machine' | 'press' | 'scan' | 'repair' | 'warn' | 'coin' | 'victory'

function scheduleNote(
  ctx: AudioContext,
  start: number,
  fromFreq: number,
  toFreq: number,
  duration: number,
  peak: number,
  type: OscillatorType = 'sine',
) {
  const oscillator = ctx.createOscillator()
  const volume = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(fromFreq, start)
  if (fromFreq !== toFreq) oscillator.frequency.exponentialRampToValueAtTime(toFreq, start + duration)
  volume.gain.setValueAtTime(0.001, start)
  volume.gain.linearRampToValueAtTime(peak, start + 0.008)
  volume.gain.exponentialRampToValueAtTime(0.0008, start + duration)
  oscillator.connect(volume).connect(ctx.destination)
  oscillator.onended = () => {
    oscillator.disconnect()
    volume.disconnect()
  }
  oscillator.start(start)
  oscillator.stop(start + duration + 0.01)
}

export function playTone(kind: ToneKind = 'tap') {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
    const now = audio.currentTime
    switch (kind) {
      case 'press':
        scheduleNote(audio, now, 132, 54, 0.14, 0.09, 'triangle')
        scheduleNote(audio, now + 0.015, 290, 120, 0.06, 0.04, 'sine')
        break
      case 'scan':
        scheduleNote(audio, now, 660, 880, 0.09, 0.05, 'sine')
        scheduleNote(audio, now + 0.055, 988, 1175, 0.08, 0.04, 'sine')
        break
      case 'repair':
        scheduleNote(audio, now, 240, 360, 0.07, 0.05, 'triangle')
        scheduleNote(audio, now + 0.06, 420, 560, 0.09, 0.055, 'sine')
        break
      case 'warn':
        scheduleNote(audio, now, 175, 130, 0.16, 0.075, 'sawtooth')
        break
      case 'coin':
        scheduleNote(audio, now, 587, 587, 0.08, 0.05, 'sine')
        scheduleNote(audio, now + 0.065, 880, 880, 0.16, 0.06, 'sine')
        break
      case 'victory':
        scheduleNote(audio, now, 392, 392, 0.14, 0.055, 'sine')
        scheduleNote(audio, now + 0.08, 493.88, 493.88, 0.16, 0.055, 'sine')
        scheduleNote(audio, now + 0.16, 587.33, 783.99, 0.24, 0.07, 'sine')
        break
      case 'success':
        scheduleNote(audio, now, 392, 784, 0.15, 0.065, 'sine')
        break
      case 'machine':
        scheduleNote(audio, now, 108, 185, 0.12, 0.06, 'triangle')
        break
      default:
        scheduleNote(audio, now, 490, 210, 0.11, 0.055, 'sine')
        break
    }
  } catch {
    // Audio is an optional cue.
  }
}
