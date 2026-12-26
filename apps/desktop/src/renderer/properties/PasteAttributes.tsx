import { useState } from "react";
import { useTranslation } from "react-i18next";
import { create } from "zustand";
import { Button } from "@/components/ui/button";
import { pasteAttributes, type LayerSummary, type PasteAttribute } from "../ipc";
import { useSelectedLayerIds } from "../state/selectionStore";
import { useOpenComposition } from "../state/projectStore";
import { PropSection } from "./PropSection";

const ATTRIBUTES: PasteAttribute[] = ["transform", "crop", "opacity", "effects", "color", "speed", "volume"];

/** The layer "copy attributes" was pressed on; session only. */
export const useCopiedAttributes = create<{ sourceId: string | null; ticked: PasteAttribute[] }>(() => ({ sourceId: null, ticked: ["transform"] }));

export function PasteAttributes({ layer, name, onMutated }: { layer: LayerSummary; name: string; onMutated: () => Promise<void> }) {
  const { t } = useTranslation();
  const { sourceId, ticked } = useCopiedAttributes();
  const [busy, setBusy] = useState(false);
  const selected = useSelectedLayerIds();
  const comp = useOpenComposition();
  const source = comp?.tracks.flatMap((tr) => tr.layers).find((l) => l.id === sourceId) ?? null;
  const targets = [...selected].filter((id) => id !== sourceId);
  const toggle = (attribute: PasteAttribute) => useCopiedAttributes.setState({
    ticked: ticked.includes(attribute) ? ticked.filter((a) => a !== attribute) : [...ticked, attribute],
  });
  const paste = async () => {
    if (!sourceId) return;
    setBusy(true);
    try {
      await pasteAttributes(sourceId, targets, ticked);
      await onMutated();
    } finally {
      setBusy(false);
    }
  };
  return (
    <PropSection layerKind={layer.kind} sectionId="attributes" title={t("paste_attributes.title")} defaultCollapsed={!source}>
      <div className="prop-flags">
        <Button size="xs" variant="ghost" className="prop-flag" onClick={() => useCopiedAttributes.setState({ sourceId: layer.id })}>{t("paste_attributes.copy")}</Button>
      </div>
      {source ? (
        <>
          <p className="prop-hint">{t("paste_attributes.copied", { name: source.id === layer.id ? name : (source.label ?? source.kind) })}</p>
          <div className="prop-flags" style={{ flexWrap: "wrap" }}>
            {ATTRIBUTES.map((attribute) => (
              <Button key={attribute} size="xs" variant="ghost" className="prop-flag" aria-pressed={ticked.includes(attribute)} onClick={() => toggle(attribute)}>{t(`paste_attributes.${attribute}`)}</Button>
            ))}
          </div>
          <div className="prop-flags">
            <Button size="xs" className="prop-flag" disabled={busy || targets.length === 0 || ticked.length === 0} onClick={() => void paste()}>{t("paste_attributes.paste", { count: targets.length })}</Button>
          </div>
          {targets.length === 0 ? <p className="prop-hint">{t("paste_attributes.pick")}</p> : null}
        </>
      ) : null}
    </PropSection>
  );
}
