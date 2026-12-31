// The library's Text tab: plain sizes, ready looks, titles of several texts,
// the person's own looks and the fonts. Everything lands at the playhead, or
// dresses the texts that are selected.

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Save, Shapes } from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import { CAPTION_STYLES } from "../../shared/captionStyles";
import { TEXT_SIZE_IDS, TITLE_DESIGNS, type TextPreset } from "../../shared/titleDesigns";
import { AppInput } from "../components/AppInput";
import { Button } from "../components/ui/button";
import { commandRegistryVersion, getCommand, subscribeCommandRegistry } from "../commands/registry";
import { tryMutate } from "../errors/tryMutate";
import { saveTextLook, setTextLook } from "../ipc";
import { DesignPreview } from "../library/DesignPreview";
import { FontBrowser } from "../library/FontBrowser";
import { LibraryItem, LibraryViews, useLibraryView, type LibraryView } from "../library/LibraryItem";
import { markUsed, useLibrary, watchLibrary } from "../library/libraryStore";
import { placeAtPlayhead, TITLE_US, titleKey } from "../library/place";
import { layerIdsOf, useSelectionStore } from "../state/selectionStore";
import { useOpenComposition } from "../state/projectStore";

const TABS = ["looks", "titles", "mine", "fonts"] as const;
type Tab = (typeof TABS)[number];
interface Entry { design: string; label: string; preset?: TextPreset }

/** The selected texts, captions aside: those have a tab of their own. */
function useSelectedTexts() {
  const comp = useOpenComposition();
  const selection = useSelectionStore((s) => s.selection);
  return useMemo(() => {
    const ids = layerIdsOf(selection);
    return (comp?.tracks ?? []).filter((t) => t.role !== "caption" && !t.locked).flatMap((t) => t.layers).filter((l) => l.params.kind === "Text" && !l.locked && ids.has(l.id));
  }, [comp, selection]);
}

export function TextPanel({ onMutated }: { onMutated: () => Promise<void> }) {
  const { t, i18n } = useTranslation();
  useSyncExternalStore(subscribeCommandRegistry, commandRegistryVersion);
  useEffect(watchLibrary, []);
  const [tab, setTab] = useState<Tab>("looks");
  const [view, setView] = useState<LibraryView>("all");
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const saved = useLibrary((s) => s.text_looks);
  const texts = useSelectedTexts();
  const language = i18n.language.startsWith("he") ? "he" as const : "en" as const;

  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    await work();
    await onMutated();
    setBusy(false);
  };
  const add = (design: string) => void run(() => placeAtPlayhead(titleKey(design)));
  const dress = (design: string) => {
    if (texts.length === 0) return add(design);
    void run(() => tryMutate(() => setTextLook(texts.map((l) => l.id), { design }).then(() => markUsed(titleKey(design))), "Text look"));
  };
  const setFont = (family: string) => {
    if (texts.length === 0) return;
    void run(() => tryMutate(() => setTextLook(texts.map((l) => l.id), { font: family }), "Font"));
  };

  const looks: Entry[] = CAPTION_STYLES.map((s) => ({ design: s.id, label: language === "he" ? s.he : s.en }));
  const titles: Entry[] = TITLE_DESIGNS.map((d) => ({ design: d.id, label: d[language] }));
  const mine: Entry[] = saved.map((p) => ({ design: `preset:${p.id}`, label: p.name, preset: p }));
  const entries = tab === "looks" ? looks : tab === "titles" ? titles : mine;
  const shown = useLibraryView(entries, (e) => titleKey(e.design), view).filter((e) => e.label.toLowerCase().includes(query.trim().toLowerCase()));
  const motifs = getCommand("openMotifPicker");
  const dressing = texts.length > 0 && (tab === "looks" || tab === "mine");
  const first = texts[0];

  return (
    <div className="library-panel">
      <div className="library-sizes">
        {TEXT_SIZE_IDS.map((size) => (
          <button key={size} type="button" className={`library-size is-${size}`} disabled={busy} onClick={() => add(size)}>{t(`text_panel.${size}`)}</button>
        ))}
      </div>
      <div className="caption-tabs" role="tablist">
        {TABS.map((key) => <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>{t(`text_panel.tab_${key}`)}</button>)}
      </div>
      {tab === "fonts" ? (
        <>
          <p className="caption-hint">{t(first ? "text_panel.font_applies" : "text_panel.font_pick_text")}</p>
          <FontBrowser current={first?.params.kind === "Text" ? first.params.font_family : null} onPick={setFont} />
        </>
      ) : (
        <>
          <div className="caption-tools-row">
            <LibraryViews view={view} onView={setView} />
            <AppInput value={query} onValueChange={setQuery} placeholder={t("library.search")} aria-label={t("library.search")} />
          </div>
          {dressing && <p className="caption-hint" role="status">{t("text_panel.dresses", { count: texts.length })}</p>}
          {tab === "mine" && (
            <form className="caption-tools-row" onSubmit={(e) => { e.preventDefault(); if (first && name.trim()) void run(() => tryMutate(() => saveTextLook(first.id, name.trim()).then(() => setName("")), "Save look")); }}>
              <AppInput value={name} dir="auto" disabled={!first} onValueChange={setName} placeholder={t(first ? "text_panel.look_name" : "text_panel.look_pick_text")} aria-label={t("text_panel.look_name")} />
              <Button size="sm" type="submit" variant="default" disabled={!first || !name.trim() || busy}><AppIcon icon={Save} size="body" aria-hidden />{t("text_panel.save_look")}</Button>
            </form>
          )}
          {shown.length === 0 && <p className="caption-hint">{t(query ? "library.no_match" : view !== "all" ? `library.empty_${view}` : "text_panel.no_saved")}</p>}
          <div className={`library-items${tab === "titles" ? " is-titles" : ""}`}>
            {shown.map(({ design, label, preset }) => (
              <LibraryItem key={design} item={titleKey(design)} label={label} busy={busy} durationUs={TITLE_US}
                preview={<DesignPreview design={design} language={language} preset={preset ?? null} />}
                onUse={() => (tab === "titles" ? add(design) : dress(design))}
                {...(preset ? { onRemove: () => void window.api.library.ask({ do: "remove_look", id: preset.id }) } : {})} />
            ))}
          </div>
        </>
      )}
      {motifs && (
        <button type="button" className="library-card" disabled={motifs.enabled?.() === false} onClick={() => void motifs.run()}>
          <AppIcon icon={Shapes} size="display" aria-hidden /><span>{t("text_panel.motifs")}</span>
        </button>
      )}
    </div>
  );
}
