/** Which plain-words line describes a tool call in the chat. */
export type StepKind =
  | 'read' | 'pauses' | 'captions' | 'captionLook' | 'add' | 'delete' | 'cut' | 'move'
  | 'effect' | 'transition' | 'animate' | 'audio' | 'import' | 'export' | 'check' | 'show' | 'edit'

const RULES: readonly [RegExp, StepKind][] = [
  [/^(read_|get_|list_|analyze_|detect_|describe_)/, 'read'],
  [/pause/, 'pauses'],
  [/caption_look/, 'captionLook'],
  [/caption|transcri|subtitle/, 'captions'],
  [/walkthrough/, 'show'],
  [/^(render_frames|check_composition|preview_)/, 'check'],
  [/transition/, 'transition'],
  [/effect/, 'effect'],
  [/keyframe|param_track|motif/, 'animate'],
  [/audio|voice|role_|speech/, 'audio'],
  [/export/, 'export'],
  [/import/, 'import'],
  [/^(split_|trim_|auto_split|cut_to)/, 'cut'],
  [/^(move_|shift_|retime_|restack_)/, 'move'],
  [/^(add_|paste_|create_|freeze_)/, 'add'],
  [/^delete_/, 'delete'],
]

export function stepKind(tool: string): StepKind {
  return RULES.find(([pattern]) => pattern.test(tool))?.[1] ?? 'edit'
}
