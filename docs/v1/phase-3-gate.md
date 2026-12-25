# Phase 3 gate: the eight requests

Run 2026-12-25 on Linux (software GL) with
`npx playwright test -c playwright.personal.config.ts v1-agent`
(`apps/desktop/e2e/personal/v1-agent-scenarios.spec.ts`). The calls are real MCP
calls to the running app on generated media. They were chosen by the test, not by
a model reading the prompt, so how Claude Code maps each sentence to calls is
**UNTESTED**. Speech is a generated tone; Hebrew transcription in the app is
**UNTESTED**.

Sample project before:

| clip | from (s) | to (s) |
| --- | --- | --- |
| beans | 0.00 | 8.00 |
| music | 0.00 | 30.00 |
| food | 8.00 | 16.00 |
| cup | 16.00 | 24.00 |
| product | 24.00 | 32.00 |

## "Cut these clips to the beat and keep the food shot for the end."

Result: **PASS**. Detected 120.0 bpm (steady); cuts every 8 beats, food last, every cut within two frames of a beat.

Calls:
- `cut_to_beat` {"music_layer_id":"01a2ad2b-1e68-746e-9340-6e369564acd8","layer_ids":["01a2ad2b-1e4d-763e-af2c-b770f6c8b88e","01a2ad2b-1e5e-70d5-891c-ffd164db91cb","01a2ad2b-1e5f-790b-8f9c-bef516c25fc9","01a2ad2b-1e5e-7052-8d0b-56ca52c14155"],"every_beats":8}

Timeline after:

| clip | from (s) | to (s) |
| --- | --- | --- |
| beans | 0.00 | 4.00 |
| music | 0.00 | 30.00 |
| cup | 4.00 | 8.00 |
| product | 8.00 | 12.00 |
| food | 12.00 | 16.00 |

## "Add a subtle slow zoom to every static shot."

Result: **PASS**. analyze_clip found beans, cup, food static and the product shot moving; each static one zooms 100% → 108%.

Calls:
- `analyze_clip` {"layer_id":"01a2ad2b-1e4d-763e-af2c-b770f6c8b88e"}
- `set_param_track` {"layer_id":"01a2ad2b-1e4d-763e-af2c-b770f6c8b88e","param_key":"scale_x","track":{"mode":"Keyframed","value":[{"t_us":0,"value":1},{"t_us":3966666,"value":1.08}]}}
- `set_param_track` {"layer_id":"01a2ad2b-1e4d-763e-af2c-b770f6c8b88e","param_key":"scale_y","track":{"mode":"Keyframed","value":[{"t_us":0,"value":1},{"t_us":3966666,"value":1.08}]}}
- `analyze_clip` {"layer_id":"01a2ad2b-1e5e-70d5-891c-ffd164db91cb"}
- `set_param_track` {"layer_id":"01a2ad2b-1e5e-70d5-891c-ffd164db91cb","param_key":"scale_x","track":{"mode":"Keyframed","value":[{"t_us":4000000,"value":1},{"t_us":7966666,"value":1.08}]}}
- `set_param_track` {"layer_id":"01a2ad2b-1e5e-70d5-891c-ffd164db91cb","param_key":"scale_y","track":{"mode":"Keyframed","value":[{"t_us":4000000,"value":1},{"t_us":7966666,"value":1.08}]}}
- `analyze_clip` {"layer_id":"01a2ad2b-1e5f-790b-8f9c-bef516c25fc9"}
- `analyze_clip` {"layer_id":"01a2ad2b-1e5e-7052-8d0b-56ca52c14155"}
- `set_param_track` {"layer_id":"01a2ad2b-1e5e-7052-8d0b-56ca52c14155","param_key":"scale_x","track":{"mode":"Keyframed","value":[{"t_us":12000000,"value":1},{"t_us":15966666,"value":1.08}]}}
- `set_param_track` {"layer_id":"01a2ad2b-1e5e-7052-8d0b-56ca52c14155","param_key":"scale_y","track":{"mode":"Keyframed","value":[{"t_us":12000000,"value":1},{"t_us":15966666,"value":1.08}]}}
- `get_param_track` {"layer_id":"01a2ad2b-1e5e-7052-8d0b-56ca52c14155","param_key":"scale_x"}

Timeline after:

| clip | from (s) | to (s) |
| --- | --- | --- |
| beans | 0.00 | 4.00 |
| music | 0.00 | 30.00 |
| cup | 4.00 | 8.00 |
| product | 8.00 | 12.00 |
| food | 12.00 | 16.00 |

## "Lower the music by 6 dB whenever someone speaks."

Result: **PASS**. Speech at 2.0–4.0 s and 7.0–9.0 s (from the voice track's pauses); music at -6 dB there, 0.2 s ramps. The voice here is a generated tone.

Calls:
- `add_layers` {"layers":[{"t_start_us":0,"t_end_us":12000000,"content":{"kind":"audio","media_id":"66947aca-b90e-4f29-930c-594fefa16274","src_in_us":0}}]}
- `detect_pauses` {"layer_id":"01a2ad2b-3824-71d5-a26f-972c4869a7f8"}
- `set_param_track` {"layer_id":"01a2ad2b-1e68-746e-9340-6e369564acd8","param_key":"gain_db","track":{"mode":"Keyframed","value":[{"t_us":0,"value":0},{"t_us":1795464,"value":0},{"t_us":1995464,"value":-6},{"t_us":4006893,"value":-6},{"t_us":4206893,"value":0},{"t_us":6800090,"value":0},{"t_us":7000090,"value":-6},{"t_…
- `get_param_track` {"layer_id":"01a2ad2b-1e68-746e-9340-6e369564acd8","param_key":"gain_db"}

Timeline after:

| clip | from (s) | to (s) |
| --- | --- | --- |
| beans | 0.00 | 4.00 |
| music | 0.00 | 30.00 |
| voice | 0.00 | 12.00 |
| cup | 4.00 | 8.00 |
| product | 8.00 | 12.00 |
| food | 12.00 | 16.00 |

## "Add a Hebrew opening title with a pop animation."

Result: **PASS**. Title added at 0–3 s with the Pop entrance.

Calls:
- `add_layers` {"layers":[{"t_start_us":0,"t_end_us":3000000,"content":{"kind":"text","content":"קפה טרי. מאפה חם."},"transform":{"x":540,"y":420}}]}
- `update_layer_params` {"layer_id":"01a2ad2b-38b7-79c9-bb6c-5514d22cebab","patch":{"kind":"Text","intro":"Pop","font_size_px":110,"outline_width":5}}

Timeline after:

| clip | from (s) | to (s) |
| --- | --- | --- |
| beans | 0.00 | 4.00 |
| music | 0.00 | 30.00 |
| voice | 0.00 | 12.00 |
| title | 0.00 | 3.00 |
| cup | 4.00 | 8.00 |
| product | 8.00 | 12.00 |
| food | 12.00 | 16.00 |

## "Create Hebrew captions and highlight every spoken word."

Result: **PARTIAL**. Captions and highlighting work from a given transcript. Transcription itself did not run here (no model installed in this environment): no transcription model is selected in Settings → Transcription. Options: ask the user to repair or reselect it — select and prepare a model in Settings → Transcription; or call `extract_clip_audio` an

Calls:
- `transcribe_clip` {"layer_ids":["01a2ad2b-3824-71d5-a26f-972c4869a7f8"]} → **refused**
- `apply_transcripts` {"transcripts":[{"word_timing":"exact","segments":[{"text":"קפה טרי מהתנור כל בוקר","t_start_us":2000000,"t_end_us":4000000,"words":[{"text":"קפה","t_start_us":2000000,"t_end_us":2400000},{"text":"טרי","t_start_us":2400000,"t_end_us":2800000},{"text":"מהתנור","t_start_us":2800000,"t_end_us":3200000}…
- `set_caption_highlight` {"highlight_color":{"r":255,"g":214,"b":0,"a":255}}

Timeline after:

| clip | from (s) | to (s) |
| --- | --- | --- |
| beans | 0.00 | 4.00 |
| music | 0.00 | 30.00 |
| voice | 0.00 | 12.00 |
| title | 0.00 | 3.00 |
| caption | 2.00 | 4.00 |
| cup | 4.00 | 8.00 |
| product | 8.00 | 12.00 |
| food | 12.00 | 16.00 |

## "Freeze the last frame for two seconds and fade out the music."

Result: **PASS**. Last frame held 16.00–18.00 s; music ends with it and fades over 2 s.

Calls:
- `freeze_frame` {"layer_id":"01a2ad2b-1e5e-7052-8d0b-56ca52c14155","t_us":16000000,"duration_us":2000000}
- `trim_layer` {"layer_id":"01a2ad2b-1e68-746e-9340-6e369564acd8","edge":"out","t_edge_us":18000000}
- `update_layer_params` {"layer_id":"01a2ad2b-1e68-746e-9340-6e369564acd8","patch":{"kind":"Audio","fade_out_us":2000000}}

Timeline after:

| clip | from (s) | to (s) |
| --- | --- | --- |
| beans | 0.00 | 4.00 |
| music | 0.00 | 18.00 |
| voice | 0.00 | 12.00 |
| title | 0.00 | 3.00 |
| caption | 2.00 | 4.00 |
| cup | 4.00 | 8.00 |
| product | 8.00 | 12.00 |
| food | 12.00 | 16.00 |
| freeze | 16.00 | 18.00 |

## "Make the video 20 seconds long without cutting the product shot."

Result: **PASS**. The held last frame and the music are lengthened to 20 s; the product shot is untouched. (The assumption to state: which part may grow.)

Calls:
- `trim_layer` {"layer_id":"01a2ad2b-3b65-7f19-bfba-b641c90d92c7","edge":"out","t_edge_us":20000000}
- `trim_layer` {"layer_id":"01a2ad2b-1e68-746e-9340-6e369564acd8","edge":"out","t_edge_us":20000000}

Timeline after:

| clip | from (s) | to (s) |
| --- | --- | --- |
| beans | 0.00 | 4.00 |
| music | 0.00 | 20.00 |
| voice | 0.00 | 12.00 |
| title | 0.00 | 3.00 |
| caption | 2.00 | 4.00 |
| cup | 4.00 | 8.00 |
| product | 8.00 | 12.00 |
| food | 12.00 | 16.00 |
| freeze | 16.00 | 20.00 |

## "Export at 1080x1920, 30 FPS, high quality."

Result: **PASS**. ffprobe: stream|codec_name=h264|width=1080|height=1920|r_frame_rate=30/1; stream|codec_name=aac|r_frame_rate=0/0; format|duration=20.000000

Calls:
- `start_export` {"request_id":"scenarios","output_path":"<tmp>/sample.mp4","preset_id":"builtin:match","settings":{"resolution_height":1920,"fps":30,"quality":"high","encoder_engine":"native","hw_accel":"software"}}
- `get_export_status` {"job_id":"305401cb-62ae-4dd0-b345-e5c25bcff15d","wait_s":30}
- `get_export_status` {"job_id":"305401cb-62ae-4dd0-b345-e5c25bcff15d","wait_s":30}
- `get_export_status` {"job_id":"305401cb-62ae-4dd0-b345-e5c25bcff15d","wait_s":30}
- `get_export_status` {"job_id":"305401cb-62ae-4dd0-b345-e5c25bcff15d","wait_s":30}

Timeline after:

| clip | from (s) | to (s) |
| --- | --- | --- |
| beans | 0.00 | 4.00 |
| music | 0.00 | 20.00 |
| voice | 0.00 | 12.00 |
| title | 0.00 | 3.00 |
| caption | 2.00 | 4.00 |
| cup | 4.00 | 8.00 |
| product | 8.00 | 12.00 |
| food | 12.00 | 16.00 |
| freeze | 16.00 | 20.00 |

## Revert every agent edit as one unit

Result: **PASS**. The session's checkpoint restores the sample project (session answer: {"id":"c94faf41-3919-4add-b824-c9957b143333","connection_id":"f893c0d7-379c-43db-ada1-d45b88d02d5e","client":"scenarios-e2e","reason":"Version 1 requests","started_at":"2026-12-25T12:26:54.052Z","ende).

- `end_agent_session` {}
- `restore_checkpoint` {"checkpoint_id":"01a2ad2b-1ee4-7cbd-a415-faebbda811d9"}

