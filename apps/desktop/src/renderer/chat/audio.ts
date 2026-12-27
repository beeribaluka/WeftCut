// The chat's microphone: record, measure how loud it is, hear when the person
// stopped talking, and hand over a 16 kHz mono WAV for the recognizer.

export const DICTATION_RATE = 16_000

/** Samples in -1..1 as a 16-bit mono WAV file. */
export function encodeWav(samples: Float32Array, rate: number): Uint8Array {
  const bytes = new Uint8Array(44 + samples.length * 2)
  const view = new DataView(bytes.buffer)
  const tag = (at: number, text: string) => { for (let i = 0; i < text.length; i++) view.setUint8(at + i, text.charCodeAt(i)) }
  tag(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  tag(8, 'WAVE')
  tag(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  tag(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  samples.forEach((sample, i) => {
    const s = Math.max(-1, Math.min(1, sample))
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  })
  return bytes
}

export type TurnState =
  /** Nobody has spoken yet. */
  | 'waiting'
  | 'speaking'
  /** The person spoke and then fell silent: their turn is over. */
  | 'done'
  /** Nobody spoke for a long time. */
  | 'silent'

const QUIET_AFTER_SPEECH_MS = 1500
const MIN_SPEECH_MS = 250
const GIVE_UP_MS = 30_000
const MIN_THRESHOLD = 0.015

/** Decides from the loudness, measured every few tens of ms, when a spoken turn
 *  ends. The threshold follows the room's own noise. */
export function createTurnDetector(startedAt: number) {
  let floor = MIN_THRESHOLD / 3
  let loudSince: number | null = null
  let lastLoud: number | null = null
  let spoke = false
  return (level: number, now: number): TurnState => {
    const threshold = Math.max(MIN_THRESHOLD, floor * 3)
    if (level >= threshold) {
      loudSince ??= now
      lastLoud = now
      if (now - loudSince >= MIN_SPEECH_MS) spoke = true
    } else {
      loudSince = null
      // Follows a quieter room at once and a louder one slowly.
      floor = level < floor ? level : floor + (level - floor) * 0.05
    }
    if (spoke) return now - (lastLoud ?? now) >= QUIET_AFTER_SPEECH_MS ? 'done' : 'speaking'
    return now - startedAt >= GIVE_UP_MS ? 'silent' : 'waiting'
  }
}

export interface MicTake {
  /** Loudness now, 0..1 (RMS). */
  level(): number
  /** End the recording and give it as a WAV. */
  stop(): Promise<Uint8Array>
  /** End the recording and throw it away. */
  cancel(): void
}

async function toWav(recording: Blob): Promise<Uint8Array> {
  const decoder = new AudioContext()
  try {
    const audio = await decoder.decodeAudioData(await recording.arrayBuffer())
    const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(audio.duration * DICTATION_RATE)), DICTATION_RATE)
    const source = offline.createBufferSource()
    source.buffer = audio
    source.connect(offline.destination)
    source.start()
    return encodeWav((await offline.startRendering()).getChannelData(0), DICTATION_RATE)
  } finally {
    void decoder.close()
  }
}

export async function startMic(): Promise<MicTake> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  })
  const context = new AudioContext()
  const analyser = context.createAnalyser()
  analyser.fftSize = 1024
  context.createMediaStreamSource(stream).connect(analyser)
  const frame = new Float32Array(analyser.fftSize)
  const chunks: Blob[] = []
  const recorder = new MediaRecorder(stream)
  recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data) }
  recorder.start(250)

  let ended = false
  const release = () => {
    stream.getTracks().forEach((track) => track.stop())
    void context.close()
  }
  return {
    level() {
      if (ended) return 0
      analyser.getFloatTimeDomainData(frame)
      return Math.sqrt(frame.reduce((sum, s) => sum + s * s, 0) / frame.length)
    },
    async stop() {
      if (ended) return new Uint8Array()
      ended = true
      const stopped = new Promise<void>((resolve) => { recorder.onstop = () => resolve() })
      recorder.stop()
      await stopped
      release()
      return toWav(new Blob(chunks, { type: recorder.mimeType }))
    },
    cancel() {
      if (ended) return
      ended = true
      recorder.stop()
      release()
    },
  }
}
