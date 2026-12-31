import { useTranslation } from "react-i18next";
import { BLEND_MODES, type BlendMode } from "../../shared/blendModes";
import { AppSelect } from "../components/AppSelect";
import { updateLayerParams, type LayerSummary } from "../ipc";
import { tryMutate } from "../errors/tryMutate";
import { Field } from "./Field";
import { useLayerReadOnly } from "./LayerEditing";

/** How the clip mixes with what is under it. */
export function BlendField({ layer, onMutated }: { layer: LayerSummary; onMutated: () => Promise<void> }) {
  const { t } = useTranslation();
  const readOnly = useLayerReadOnly();
  const p = layer.params;
  if (p.kind !== "VideoClip" && p.kind !== "ImageOverlay" && p.kind !== "CompositionRef") return null;
  const { kind } = p;
  return (
    <Field label={t("property_panel.blend")}>
      <AppSelect
        value={p.blend_mode ?? "Normal"}
        ariaLabel={t("property_panel.blend")}
        disabled={readOnly}
        onValueChange={(mode) => void tryMutate(() => updateLayerParams(layer.id, { kind, blend_mode: mode as BlendMode }).then(onMutated), "Blend mode")}
        options={BLEND_MODES.map((mode) => ({ value: mode, label: t(`property_panel.blend_${mode}`) }))}
      />
    </Field>
  );
}
