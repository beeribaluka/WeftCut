// The library's Text tab: a plain title, a title with a ready entrance, and the
// other things drawn over the picture. New items land at the playhead.

import { useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Palette, Shapes, Type, type LucideIcon } from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import { commandRegistryVersion, getCommand, subscribeCommandRegistry } from "../commands/registry";
import { logMutationFailure } from "../errors/tryMutate";
import { updateLayerParams } from "../ipc";
import { addTextLayerIn } from "../ipc/compositionScoped";
import { focusedPlayheadUs } from "../state/playheadProjection";
import { currentOpenComposition } from "../state/projectStore";
import { setLayerSelection } from "../state/selectionStore";
import { TEXT_INTROS, type TextIntro } from "../../shared/textAnimation";

export function TextPanel({ onMutated }: { onMutated: () => Promise<void> }) {
  const { t } = useTranslation();
  useSyncExternalStore(subscribeCommandRegistry, commandRegistryVersion);
  const [busy, setBusy] = useState(false);

  const addText = async (intro: TextIntro | null) => {
    setBusy(true);
    try {
      const id = await addTextLayerIn({
        compositionId: currentOpenComposition()?.id ?? null,
        tStartUs: focusedPlayheadUs(),
        content: t("text_panel.sample"),
      });
      if (intro) await updateLayerParams(id, { kind: "Text", intro });
      setLayerSelection(id, [id]);
      await onMutated();
    } catch (err) {
      logMutationFailure(err, "Add text");
    } finally {
      setBusy(false);
    }
  };

  const card = (key: string, icon: LucideIcon, label: string, onClick: () => void, disabled = false) => (
    <button key={key} type="button" className="library-card" disabled={busy || disabled} onClick={onClick}>
      <AppIcon icon={icon} size="display" aria-hidden />
      <span>{label}</span>
    </button>
  );
  const command = (id: string, icon: LucideIcon, label: string) => {
    const def = getCommand(id);
    return card(id, icon, label, () => void def?.run(), !def || def.enabled?.() === false);
  };

  return (
    <div className="library-panel">
      <h3 className="library-heading">{t("text_panel.add")}</h3>
      <div className="library-grid">
        {card("plain", Type, t("text_panel.plain"), () => void addText(null))}
        {TEXT_INTROS.map((intro) => card(intro, Type, t(`property_panel.text_anim_${intro}`), () => void addText(intro)))}
      </div>
      <h3 className="library-heading">{t("text_panel.graphics")}</h3>
      <div className="library-grid">
        {command("openMotifPicker", Shapes, t("text_panel.motifs"))}
        {command("addColorLayer", Palette, t("text_panel.color"))}
      </div>
    </div>
  );
}
