// Titles, text looks and the person's library over the MCP surface.
import { describe, expect, it } from 'vitest'
import { TEXT_LOOK_IDS, TITLE_DESIGNS, type TextPreset } from '../../../shared/titleDesigns'
import { VISUAL_EFFECT_PARAMS } from '../../../shared/effects/params'
import { TEXT_INTROS, TEXT_OUTROS } from '../../../shared/textAnimation'
import { createActor, type ActorHandle } from '../actor'
import { seededGen } from '../ids'
import { blankProject, type Layer, type TextParams } from '../model'
import { root } from './fixtures/project'

const S = 1_000_000
const call = (a: ActorHandle, tool: string, args: Record<string, unknown>) => a.mcpCall(tool, JSON.stringify(args))
const body = <T,>(r: ReturnType<ActorHandle['mcpCall']>): T => { if (!r.ok) throw new Error(r.error.message); return JSON.parse(r.result.content[0].text) as T }

function setup() {
  const gen = seededGen(), looks: TextPreset[] = []
  const library = {
    get: () => ({ favorites: [], recent: [], sound_folders: ['/sounds'], text_looks: looks }),
    saveLook: (name: string, look: Omit<TextPreset, 'id' | 'name'>) => { const p = { ...look, id: `id-${name}`, name }; looks.push(p); return p },
    sounds: () => [{ name: 'click', path: '/sounds/click.wav', inside: '' }, { name: 'whoosh', path: '/sounds/fast/whoosh.mp3', inside: 'fast' }],
  }
  const a = createActor({ initial: blankProject(gen, 'titles'), idGen: gen, clock: () => '<TS>', library })
  const texts = (): Layer[] => root(a.snapshot()).tracks.flatMap((t) => t.layers)
  return { a, texts, add: (args: Record<string, unknown>) => body<{ layers: Array<{ layer_id: string }> }>(call(a, 'add_title', { t_start_us: 0, t_end_us: 4 * S, ...args })).layers.map((l) => l.layer_id) }
}
const params = (l: Layer) => l.params as TextParams

describe('add_title', () => {
  it('places a design as linked texts that end together, in one edit that one undo takes back', () => {
    const { a, texts, add } = setup()
    const tracks = root(a.snapshot()).tracks.length, len = a.historyStatus().len
    const ids = add({ design: 'title-offer', texts: ['', '30% הנחה'] })
    expect(texts().map((l) => params(l).content).sort()).toEqual(['30% הנחה', 'על כל הקולקציה', 'רק השבוע'].sort())
    expect(new Set(texts().map((l) => l.t_end_us))).toEqual(new Set([4 * S]))
    expect(texts().some((l) => l.t_start_us > 0)).toBe(true)
    expect(root(a.snapshot()).links.map((l) => [...l.members].sort())).toEqual([[...ids].sort()])
    expect(a.historyStatus().len).toBe(len + 1)
    call(a, 'undo', {})
    expect(root(a.snapshot()).tracks).toHaveLength(tracks)
    expect(texts()).toEqual([])
  })

  it('every design is placeable, inside the frame, with effects and motions that exist', () => {
    for (const { id, parts } of TITLE_DESIGNS) {
      const { a, texts, add } = setup()
      expect(add({ design: id }), id).toHaveLength(parts.length)
      const { width, height } = root(a.snapshot())
      for (const l of texts()) {
        const { x, y } = params(l).transform.position as unknown as { x: { value: number }; y: { value: number } }
        expect(x.value > 0 && x.value < width && y.value > 0 && y.value < height, id).toBe(true)
        for (const e of l.effects) for (const [k, v] of Object.entries(e.params)) {
          const { range } = VISUAL_EFFECT_PARAMS[e.kind]![k]!
          expect(v.mode === 'Static' && v.value >= range![0] && v.value <= range![1], `${id} ${e.kind}.${k}`).toBe(true)
        }
        expect([null, ...TEXT_INTROS]).toContain(params(l).intro)
        expect([null, ...TEXT_OUTROS]).toContain(params(l).outro)
      }
    }
  })

  it('names what is wrong', () => {
    const { a } = setup()
    const len = a.historyStatus().len
    const wrong = (args: Record<string, unknown>) => { const r = call(a, 'add_title', { design: 'heading', t_start_us: 0, t_end_us: 2 * S, ...args }); return r.ok ? '' : r.error.message }
    expect(wrong({ design: 'nope' })).toContain('title-offer')
    expect(wrong({ design: 'preset:gone' })).toContain('no saved text look')
    expect(wrong({ texts: ['a', 'b'] })).toContain('holds 1 text')
    expect(wrong({ t_end_us: 100_000 })).toContain('at least one second')
    expect(wrong({ composition_id: '00000000-0000-4000-8000-00000000dead' })).not.toBe('')
    expect(a.historyStatus().len).toBe(len)
  })
})

describe('set_text_look and the library', () => {
  it('a look changes how the texts look and nothing else', () => {
    const { a, texts, add } = setup()
    const [id] = add({ design: 'body', texts: ['המילים שלי'] })
    const before = structuredClone(params(texts()[0]!))
    for (const design of TEXT_LOOK_IDS) call(a, 'set_text_look', { layer_ids: [id], design })
    const after = params(texts()[0]!)
    expect(after).toMatchObject({ content: 'המילים שלי', transform: before.transform, box_w: before.box_w, font: { size_px: before.font.size_px } })
    expect(after.font.family).not.toBe(before.font.family)
    body(call(a, 'set_text_look', { layer_ids: [id], font: 'Alef' }))
    expect(params(texts()[0]!)).toMatchObject({ font: { family: 'Alef' }, color: after.color })
    expect(call(a, 'set_text_look', { layer_ids: [id] }).ok).toBe(false)
  })

  it('a saved look carries its effects to another text', () => {
    const { a, texts, add } = setup()
    const [, offer] = add({ design: 'title-offer' })
    expect(body(call(a, 'save_text_look', { layer_id: offer, name: 'הצעה' }))).toEqual({ design: 'preset:הצעה' })
    const len = a.historyStatus().len
    const [plain] = add({ design: 'body', t_start_us: 5 * S, t_end_us: 8 * S })
    call(a, 'set_text_look', { layer_ids: [plain], design: 'preset:הצעה' })
    const [from, to] = [offer, plain].map((id) => texts().find((l) => l.id === id)!)
    expect(to!.effects.map((e) => [e.kind, e.params])).toEqual(from!.effects.map((e) => [e.kind, e.params]))
    expect(params(to!)).toMatchObject({ color: params(from!).color, intro: 'Pop' })
    expect(a.historyStatus().len).toBe(len + 2)
  })

  it('lists the saved looks and the sounds that match', () => {
    const { a } = setup()
    expect(body(call(a, 'list_library', { query: 'fast' }))).toEqual({ text_looks: [], sound_folders: [{ folder: '/sounds', sounds: [{ name: 'whoosh', path: '/sounds/fast/whoosh.mp3' }] }] })
  })
})
