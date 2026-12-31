// What works on the caption list as a whole: adding one by hand or from a file,
// find and replace, and fitting the lines.

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FileText, Plus, Replace, WrapText, type LucideIcon } from "lucide-react";
import { open } from "@/bridge/dialog";
import { AppIcon } from "../components/AppIcon";
import { AppCheckbox } from "../components/AppCheckbox";
import { AppNumberField } from "../components/AppNumberField";
import { Button } from "../components/ui/button";
import { tryMutate } from "../errors/tryMutate";
import { addCaption, importMedia, replaceInCaptions, wrapCaptions } from "../ipc";
import { applySubtitlesIn } from "../ipc/compositionScoped";
import { focusedPlayheadUs } from "../state/playheadProjection";
import { setLayerSelection } from "../state/selectionStore";
import { useCaptionTargets } from "./captionScope";

type Open = "replace" | "wrap" | null;

export function CaptionTools({ compositionId, hasCaptions, onMutated }: { compositionId: string; hasCaptions: boolean; onMutated: () => Promise<void> }) {
  const { t } = useTranslation();
  const targets = useCaptionTargets();
  const [shown, setShown] = useState<Open>(null);
  const [said, setSaid] = useState("");
  const [find, setFind] = useState("");
  const [replace, setReplace] = useState("");
  const [whole, setWhole] = useState(false);
  const [matchCase, setMatchCase] = useState(false);
  const [chars, setChars] = useState(24);
  const [lines, setLines] = useState(2);

  const add = () => tryMutate(async () => {
    const id = await addCaption(t("captions.new_text"), focusedPlayheadUs(), compositionId);
    setLayerSelection(id, [id]);
    await onMutated();
  }, "Add caption");
  const importFile = async () => {
    const path = await open({ title: t("captions.import"), multiple: false, filters: [{ name: "SRT, VTT, ASS", extensions: ["srt", "vtt", "ass"] }] });
    if (typeof path !== "string") return;
    await tryMutate(async () => {
      await applySubtitlesIn({ compositionId, mediaId: await importMedia(path), tStartUs: 0 });
      await onMutated();
    }, "Import captions");
  };
  const run = () => tryMutate(async () => {
    const { replaced } = await replaceInCaptions({ find, replace, whole_word: whole, match_case: matchCase }, targets);
    setSaid(replaced ? t("captions.replaced", { count: replaced }) : t("captions.not_found"));
    await onMutated();
  }, "Replace in captions");
  const fit = () => tryMutate(async () => {
    const { layers, added } = await wrapCaptions(chars, lines, targets);
    setSaid(layers.length + added.length ? t("captions.fitted", { count: layers.length + added.length }) : t("captions.fits"));
    await onMutated();
  }, "Fit caption lines");

  const button = (icon: LucideIcon, label: string, onClick: () => void, on?: boolean) => (
    <Button size="sm" variant="outline" aria-pressed={on} onClick={() => { setSaid(""); onClick(); }}>
      <AppIcon icon={icon} size="body" aria-hidden />{label}
    </Button>
  );
  const toggle = (which: Exclude<Open, null>) => () => setShown(shown === which ? null : which);
  return (
    <div className="caption-tools">
      <div className="caption-tools-row">
        {button(Plus, t("captions.add"), () => void add())}
        {button(FileText, t("captions.import"), () => void importFile())}
        {hasCaptions && button(Replace, t("captions.find_replace"), toggle("replace"), shown === "replace")}
        {hasCaptions && button(WrapText, t("captions.fit_lines"), toggle("wrap"), shown === "wrap")}
      </div>
      {hasCaptions && shown === "replace" && (
        <form className="caption-tools-row" onSubmit={(e) => { e.preventDefault(); if (find.trim()) void run(); }}>
          <input className="app-input" dir="auto" value={find} placeholder={t("captions.find")} aria-label={t("captions.find")} onChange={(e) => setFind(e.target.value)} />
          <input className="app-input" dir="auto" value={replace} placeholder={t("captions.replace_with")} aria-label={t("captions.replace_with")} onChange={(e) => setReplace(e.target.value)} />
          <label className="captions-style-control"><AppCheckbox checked={whole} ariaLabel={t("captions.whole_word")} onCheckedChange={setWhole} />{t("captions.whole_word")}</label>
          <label className="captions-style-control"><AppCheckbox checked={matchCase} ariaLabel={t("captions.match_case")} onCheckedChange={setMatchCase} />{t("captions.match_case")}</label>
          <Button size="sm" variant="default" type="submit" disabled={!find.trim()}>{t("captions.replace_all")}</Button>
        </form>
      )}
      {hasCaptions && shown === "wrap" && (
        <div className="caption-tools-row">
          <label className="captions-style-control">{t("captions.max_chars")}<AppNumberField value={chars} min={4} max={200} step={1} ariaLabel={t("captions.max_chars")} onValueChange={setChars} onCommit={setChars} /></label>
          <label className="captions-style-control">{t("captions.max_lines")}<AppNumberField value={lines} min={1} max={6} step={1} ariaLabel={t("captions.max_lines")} onValueChange={setLines} onCommit={setLines} /></label>
          <Button size="sm" variant="default" onClick={() => void fit()}>{t("captions.fit")}</Button>
        </div>
      )}
      {said && <p className="caption-hint" role="status">{said}</p>}
    </div>
  );
}
