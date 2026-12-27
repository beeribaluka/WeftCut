// Reading a reply aloud with a voice the computer already has. Nothing is sent
// anywhere and nothing is paid for.

/** A reply as words to say: no markup, links or list marks. */
export function speakable(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/^\s*(?:[-*•]|#+)\s+/gm, '')
    .replace(/[*_`#>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Short pieces, one sentence or so each: a long utterance can be cut off. */
export function sentences(text: string): string[] {
  return (text.match(/[^.!?…]+[.!?…]*/g) ?? []).map((part) => part.trim()).filter(Boolean)
}

const HEBREW = /[\u0590-\u05ff]/

export const speechLanguage = (text: string): 'he' | 'en' => (HEBREW.test(text) ? 'he' : 'en')

/** A voice for a language; Windows' older tag for Hebrew is `iw`. */
export function pickVoice<V extends { lang: string; localService: boolean }>(voices: readonly V[], language: 'he' | 'en'): V | null {
  const tags = language === 'he' ? ['he', 'iw'] : [language]
  const fit = voices.filter((voice) => tags.includes(voice.lang.toLowerCase().split(/[-_]/)[0]!))
  return fit.find((voice) => voice.localService) ?? fit[0] ?? null
}

/** The list arrives after the page asks for it the first time. */
export async function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = globalThis.speechSynthesis
  if (!synth) return []
  const now = synth.getVoices()
  if (now.length) return now
  await new Promise<void>((resolve) => {
    const done = () => { synth.removeEventListener('voiceschanged', done); resolve() }
    synth.addEventListener('voiceschanged', done)
    setTimeout(done, 1500)
  })
  return synth.getVoices()
}

/** Says the text and resolves when it has been said, or cut off by `hush`.
 *  `false`: this computer has no voice for the text's language. */
export async function speak(text: string): Promise<boolean> {
  const words = speakable(text)
  if (!words) return true
  const voice = pickVoice(await loadVoices(), speechLanguage(words))
  if (!voice) return false
  const synth = globalThis.speechSynthesis
  synth.cancel()
  await Promise.all(sentences(words).map((sentence) => new Promise<void>((resolve) => {
    const utterance = new SpeechSynthesisUtterance(sentence)
    utterance.voice = voice
    utterance.lang = voice.lang
    // Some engines never report the end; the conversation must not hang on it.
    const fallback = setTimeout(resolve, 4000 + sentence.length * 200)
    utterance.onend = utterance.onerror = () => { clearTimeout(fallback); resolve() }
    synth.speak(utterance)
  })))
  return true
}

export function hush(): void {
  globalThis.speechSynthesis?.cancel()
}
