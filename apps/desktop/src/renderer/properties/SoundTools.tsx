// What can be done to a clip's sound beside its volume: even out how loud it
// is, make speech clearer, color it, move its pitch, pick a side of the
// recording, and let music step back under speech.

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { CHANNEL_MODES } from "../../shared/audioEffects/channels";
import { TONE_PRESETS } from "../../shared/audioEffects/tone";
import { effectParamSpecs } from "../../shared/effects/params";
import { AppNumberField } from "../components/AppNumberField";
import { AppSelect } from "../components/AppSelect";
import { AppSlider } from "../components/AppSlider";
import { refusalText } from "../errors/tryMutate";
import { duckMusic, normalizeLoudness, type LayerSummary } from "../ipc";
import { useAudioFxError, useAudioFxStatus } from "../state/audioFxStore";
import { useMediaById } from "../state/projectStore";
import { Field } from "./Field";
import { useLayerReadOnly } from "./LayerEditing";
import { PropSection } from "./PropSection";
import { useEffectEdit, type EffectEdit } from "./useEffectEdit";

const TONE_SLIDERS = ["bass", "middle", "treble"] as const;
const DUCK_AMOUNTS = [6, 9, 12, 18, 24];
const CUSTOM = "custom";

/** A sound tool's slider. It rests at zero, which is also what a clip without
 *  the tool shows, and coming back to zero takes the tool off. */
function SoundRow({ edit, kind, param, label, off = true }: { edit: EffectEdit; kind: string; param: string; label: string; off?: boolean }) {
  const spec = effectParamSpecs(kind)![param]!;
  const [min, max] = spec.range;
  const [draft, setDraft] = useState<number | null>(null);
  const value = draft ?? (edit.effect ? edit.value(param) : 0);
  const writable = edit.writable(param);
  const commit = async (v: number) => {
    if (v === 0 && off) await edit.reset();
    else await edit.commit({ [param]: v });
    setDraft(null);
  };
  return (
    <div className="adjust-row adjust-row--sound" data-param={`${kind}.${param}`}>
      <span className="adjust-row-label" onDoubleClick={() => { if (writable && value !== 0) void commit(0); }}>{label}</span>
      <div dir="ltr" className="adjust-row-slider" style={{ "--rest": `${(-min / (max - min)) * 100}%`, "--at": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}>
        <AppSlider ariaLabel={label} min={min} max={max} step={spec.step ?? 1} value={value} disabled={!writable} onValueChange={setDraft} onValueCommitted={(v) => void commit(v)} />
      </div>
      <AppNumberField value={value} min={min} max={max} step={spec.step ?? 1} ariaLabel={label} disabled={!writable} onValueChange={(v) => { if (v !== value) void commit(v); }} />
    </div>
  );
}

export function SoundTools({ layer, onMutated }: { layer: LayerSummary; onMutated: () => Promise<void> }) {
  const { t } = useTranslation();
  const readOnly = useLayerReadOnly();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [amount, setAmount] = useState(12);
  const params = layer.params.kind === "Audio" ? layer.params : null;
  const media = useMediaById(params?.media_id);
  const status = useAudioFxStatus(layer.id);
  const failure = useAudioFxError(layer.id);
  const voice = useEffectEdit(layer, "audio.voice", 0, true, onMutated);
  const tone = useEffectEdit(layer, "audio.tone", 0, true, onMutated);
  const pitch = useEffectEdit(layer, "audio.pitch", 0, true, onMutated);
  const sides = useEffectEdit(layer, "audio.channels", 0, true, onMutated);
  const echo = useEffectEdit(layer, "audio.echo", 0, true, onMutated);
  if (!params) return null;

  const act = async (work: () => Promise<string>) => {
    setBusy(true);
    setNote(null);
    try {
      setNote(await work());
      await onMutated();
    } catch (error) {
      setNote(refusalText(error));
    } finally {
      setBusy(false);
    }
  };
  const db = (v: number) => `${v > 0 ? "+" : ""}${v}`;
  const normalize = () => act(async () => {
    const [of] = (await normalizeLoudness([layer.id])).layers;
    return of?.gain_db == null ? t("sound_tools.silent") : t(of.limited ? "sound_tools.leveled_limited" : "sound_tools.leveled", { db: db(of.gain_db) });
  });
  const duck = () => act(async () => {
    const { speech } = await duckMusic([layer.id], amount);
    return t(speech.length ? "sound_tools.ducked" : "sound_tools.nobody_speaks", { count: speech.length });
  });

  const toneOf = (name: string) => tone.value(name);
  const preset = !tone.effect ? "flat" : Object.entries(TONE_PRESETS).find(([, set]) =>
    Object.entries(effectParamSpecs("audio.tone")!).every(([name, spec]) => toneOf(name) === (set[name] ?? spec.default)))?.[0] ?? CUSTOM;
  const pickTone = (name: string) => {
    if (name === "flat") void tone.reset();
    else if (name !== CUSTOM) void tone.commit(Object.fromEntries(Object.entries(effectParamSpecs("audio.tone")!).map(([key, spec]) => [key, TONE_PRESETS[name]![key] ?? spec.default])));
  };
  const stereo = (media?.audio_channels ?? 2) > 1;

  return (
    <PropSection layerKind={layer.kind} sectionId="sound_tools" title={t("sound_tools.title")}>
      <div className="sound-tools" data-testid="sound-tools">
        <div className="adjust-actions">
          <Button size="sm" variant="outline" disabled={busy || readOnly} title={t("sound_tools.level_hint")} onClick={() => void normalize()}>{t("sound_tools.level")}</Button>
        </div>
        {params.role === "music" && (
          <Field label={t("sound_tools.duck")} as="div">
            <div className="sound-tools-duck">
              <AppSelect value={String(amount)} ariaLabel={t("sound_tools.duck")} onValueChange={(v) => setAmount(Number(v))} options={DUCK_AMOUNTS.map((n) => ({ value: String(n), label: t("sound_tools.db", { db: n }) }))} />
              <Button size="sm" variant="outline" disabled={busy || readOnly} title={t("sound_tools.duck_hint")} onClick={() => void duck()}>{t("sound_tools.duck_run")}</Button>
            </div>
          </Field>
        )}
        {note && <p className="prop-hint" role="status" dir="auto">{note}</p>}
        <SoundRow edit={voice} kind="audio.voice" param="strength" label={t("effects.audio_voice.name")} />
        <Field label={t("effects.audio_tone.name")}>
          <AppSelect
            value={preset}
            ariaLabel={t("effects.audio_tone.name")}
            disabled={readOnly}
            onValueChange={pickTone}
            options={[...Object.keys(TONE_PRESETS), ...(preset === CUSTOM ? [CUSTOM] : [])].map((name) => ({ value: name, label: t(`sound_tools.tone_${name}`) }))}
          />
        </Field>
        {TONE_SLIDERS.map((param) => <SoundRow key={param} edit={tone} kind="audio.tone" param={param} label={t(`effects.audio_tone.params.${param}`)} off={false} />)}
        <SoundRow edit={pitch} kind="audio.pitch" param="semitones" label={t("effects.audio_pitch.name")} />
        <SoundRow edit={echo} kind="audio.echo" param="amount" label={t("effects.audio_echo.name")} />
        {stereo && (
          <Field label={t("effects.audio_channels.name")}>
            <AppSelect
              value={CHANNEL_MODES[Math.round(sides.effect ? sides.value("mode") : 0)] ?? "both"}
              ariaLabel={t("effects.audio_channels.name")}
              disabled={readOnly}
              onValueChange={(mode) => void (mode === "both" ? sides.reset() : sides.commit({ mode: CHANNEL_MODES.indexOf(mode as typeof CHANNEL_MODES[number]) }))}
              options={CHANNEL_MODES.map((mode) => ({ value: mode, label: t(`sound_tools.side_${mode}`) }))}
            />
          </Field>
        )}
        {status === "pending" && <p className="prop-hint" role="status">{t("sound_tools.working")}</p>}
        {status === "failed" && <p className="prop-hint" role="alert" title={failure?.message}>{t("sound_tools.failed")}</p>}
      </div>
    </PropSection>
  );
}
