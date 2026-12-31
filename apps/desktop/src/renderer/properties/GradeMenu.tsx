// What can be done with a clip's color as a whole: copy it, put it on the
// selected clips, save it as a look, use a saved one.

import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Menu } from "@base-ui/react/menu";
import { ChevronDown, Trash2 } from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import { Button } from "@/components/ui/button";
import type { EffectStep } from "../../shared/effects/families";
import { AppInput } from "../components/AppInput";
import { AppMenuPositioner } from "../components/PopupPositioner";
import { AppDialog } from "../components/AppDialog";
import { tryMutate } from "../errors/tryMutate";
import { applyEffectSet, type LayerSummary } from "../ipc";
import { MenuHeading, MenuItem, MenuSeparator } from "../menu/Menu";
import { playheadTimeUs } from "../state/playheadStore";
import { useSelectedLayerIds } from "../state/selectionStore";
import { useOpenComposition } from "../state/projectStore";
import { forgetGrade, gradeOf, saveGrade, useSavedGrades } from "./savedGrades";

export function GradeMenu({ layer, onMutated }: { layer: LayerSummary; onMutated: () => Promise<void> }) {
  const { t } = useTranslation();
  const { saved, copied } = useSavedGrades();
  const selected = useSelectedLayerIds();
  const comp = useOpenComposition();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const saveNext = useRef(false);
  const pictures = (comp?.tracks ?? []).flatMap((track) => (track.locked ? [] : track.layers))
    .filter((l) => !l.locked && (l.params.kind === "VideoClip" || l.params.kind === "ImageOverlay"));
  const targets = pictures.filter((l) => selected.has(l.id)).map((l) => l.id);
  const steps = () => gradeOf(layer, Math.min(Math.max(playheadTimeUs() - layer.t_start_us, 0), layer.t_end_us - layer.t_start_us));
  const put = (ids: string[], look: EffectStep[]) => void tryMutate(() => applyEffectSet(ids, "grade", look).then(onMutated), "Change color");
  const has = steps().length > 0;
  const save = () => {
    if (!name.trim()) return;
    saveGrade(name.trim(), steps());
    setNaming(false);
  };
  return (
    <>
      <Menu.Root onOpenChangeComplete={(open) => { if (!open && saveNext.current) { saveNext.current = false; setName(""); setNaming(true); } }}>
        <Menu.Trigger render={<Button size="sm" variant="outline" />}>
          {t("adjust.looks")}
          <AppIcon icon={ChevronDown} size="body" aria-hidden />
        </Menu.Trigger>
        <Menu.Portal>
          <AppMenuPositioner align="end" sideOffset={4} className="app-popup-positioner">
            <Menu.Popup className="app-menu-list">
              <MenuItem label={t("adjust.copy")} disabled={!has} onSelect={() => useSavedGrades.setState({ copied: steps() })} />
              <MenuItem label={t("adjust.paste", { count: targets.length })} disabled={!copied || targets.length === 0} onSelect={() => put(targets, copied!)} />
              <MenuItem label={t("adjust.apply_all")} disabled={!has || pictures.length < 2} onSelect={() => put(pictures.map((l) => l.id), steps())} />
              <MenuSeparator />
              {/* The dialog waits for the menu to close, or focus would come back to this row. */}
              <MenuItem label={t("adjust.save_look")} disabled={!has} onSelect={() => { saveNext.current = true; }} />
              {saved.length > 0 && <MenuHeading label={t("adjust.saved_looks")} />}
              {saved.map((look) => (
                <div key={look.id} className="grade-saved">
                  <MenuItem label={look.name} disabled={targets.length === 0} onSelect={() => put(targets, look.steps)} />
                  <button type="button" aria-label={t("adjust.forget_look", { name: look.name })} title={t("adjust.forget_look", { name: look.name })} onClick={() => forgetGrade(look.id)}>
                    <AppIcon icon={Trash2} size="body" aria-hidden />
                  </button>
                </div>
              ))}
            </Menu.Popup>
          </AppMenuPositioner>
        </Menu.Portal>
      </Menu.Root>
      {naming && (
        <AppDialog title={t("adjust.save_look")} panelClassName="new-project-panel home-dialog" onClose={() => setNaming(false)}>
          <AppInput value={name} dir="auto" ariaLabel={t("adjust.look_name")} placeholder={t("adjust.look_name")} autoFocus maxLength={40} onValueChange={setName}
            onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); save(); } }} />
          <footer>
            <Button size="lg" onClick={() => setNaming(false)}>{t("new_project.cancel")}</Button>
            <Button size="lg" variant="default" disabled={!name.trim()} onClick={save}>{t("adjust.save")}</Button>
          </footer>
        </AppDialog>
      )}
    </>
  );
}
