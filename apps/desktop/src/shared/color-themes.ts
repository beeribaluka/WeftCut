/** Interface color themes of the personal build. Only the id is persisted.
 * `dark` is the upstream palette in app.css; every other theme overrides its
 * variables at runtime (renderer/theme/applyColorTheme.ts), so the stylesheets
 * keep one set of role names. None of these touches exported pixels. */
export interface ColorPalette {
  light: boolean
  /** The well behind the dock, seen in the gaps between panels. */
  gap: string
  panel: string
  raised: string
  soft: string
  line: string
  line2: string
  accent: string
  accentDeep: string
  onAccent: string
  text: string
  muted: string
  track: string
  /** Behind the video in the player. Dark in every theme, so footage reads true. */
  stage: string
  clip: { video: string; audio: string; wave: string; image: string; text: string; motif: string; group: string }
}

export const COLOR_PALETTES = {
  classic: {
    light: true, gap: '#1F2A44', panel: '#FFFDF8', raised: '#F7F1E1', soft: '#F4EBD3', line: '#E4D9BE', line2: '#CDBB8E',
    accent: '#8A6A1E', accentDeep: '#6E5412', onAccent: '#FFFDF8', text: '#1F2A44', muted: '#6B6650', track: '#F4EDDB', stage: '#141B2E',
    clip: { video: '#6E5A48', audio: '#C9D3EA', wave: '#2F4170', image: '#7A6391', text: '#96762A', motif: '#8E5A88', group: '#636B7C' },
  },
  cream: {
    light: true, gap: '#E3D9C6', panel: '#FBF7EF', raised: '#F5EFE4', soft: '#F1E4D2', line: '#E6DCCB', line2: '#D3C4AA',
    accent: '#9A5F3A', accentDeep: '#7E4A2B', onAccent: '#FFFBF5', text: '#3B342B', muted: '#756A58', track: '#F1EADC', stage: '#2F2A25',
    clip: { video: '#7A5F4C', audio: '#CFDDCB', wave: '#3F6650', image: '#7C6582', text: '#A0683F', motif: '#8F5E7C', group: '#6F6C66' },
  },
  modern: {
    light: true, gap: '#DFE1E8', panel: '#FFFFFF', raised: '#F6F7FA', soft: '#ECEBFF', line: '#E8E9EF', line2: '#D3D5E0',
    accent: '#5B4CF0', accentDeep: '#4B3FD6', onAccent: '#FFFFFF', text: '#16171D', muted: '#656877', track: '#F1F2F6', stage: '#1B1C22',
    clip: { video: '#4C5270', audio: '#D3F0E4', wave: '#1F8A63', image: '#6D4FA8', text: '#4B3FD6', motif: '#A8468C', group: '#5C6070' },
  },
  tech: {
    light: false, gap: '#070B16', panel: '#111A2E', raised: '#18233C', soft: '#122F45', line: '#1F2D4A', line2: '#2A3B5E',
    accent: '#1FCBDB', accentDeep: '#4FE3F0', onAccent: '#04121A', text: '#E8F3FF', muted: '#8FA2C4', track: '#0E1628', stage: '#05080F',
    clip: { video: '#1C3150', audio: '#0F2E33', wave: '#35E0C0', image: '#33275F', text: '#22506B', motif: '#45245A', group: '#263349' },
  },
  soft: {
    light: true, gap: '#EBDCEF', panel: '#FFFFFF', raised: '#FAF3FB', soft: '#FCE8F1', line: '#EEE0F0', line2: '#DCC6E2',
    accent: '#C2477E', accentDeep: '#A23668', onAccent: '#FFFFFF', text: '#37283F', muted: '#77647F', track: '#F6EDF8', stage: '#2B2232',
    clip: { video: '#7D5F86', audio: '#DCE8FB', wave: '#3F68AE', image: '#8B5FA8', text: '#B0547F', motif: '#9457A0', group: '#726A7C' },
  },
  nature: {
    light: true, gap: '#CDD7C2', panel: '#F6F8F1', raised: '#EBEFE4', soft: '#DDE7D0', line: '#D5DDCA', line2: '#BCC7AE',
    accent: '#4C6F45', accentDeep: '#3A5735', onAccent: '#FBFCF8', text: '#26311F', muted: '#5F6955', track: '#E9EDE1', stage: '#232B20',
    clip: { video: '#5D6B4C', audio: '#D5E3D8', wave: '#33604A', image: '#736A55', text: '#8A6B2C', motif: '#7C5E72', group: '#5F675A' },
  },
} as const satisfies Record<string, ColorPalette>

export type ColorTheme = keyof typeof COLOR_PALETTES | 'dark'
export const COLOR_THEME_IDS: readonly ColorTheme[] = ['classic', 'cream', 'modern', 'tech', 'soft', 'nature', 'dark']
export const DEFAULT_COLOR_THEME: ColorTheme = 'classic'

export function isColorTheme(value: unknown): value is ColorTheme {
  return typeof value === 'string' && (COLOR_THEME_IDS as readonly string[]).includes(value)
}

export function readColorTheme(value: unknown): ColorTheme {
  return isColorTheme(value) ? value : DEFAULT_COLOR_THEME
}
