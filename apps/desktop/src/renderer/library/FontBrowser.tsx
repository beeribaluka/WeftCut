// Every font the project can draw with, each shown in itself, with the person's
// own files added from here.
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Star } from "lucide-react";
import { open } from "@/bridge/dialog";
import { AppIcon } from "@/components/AppIcon";
import { AppInput } from "../components/AppInput";
import { getFontFamilies } from "../components/fontFamilies";
import { Button } from "../components/ui/button";
import { BUNDLED_FONT_FAMILIES, TITLE_FONT_FAMILIES } from "../../shared/fonts";
import { logMutationFailure } from "../errors/tryMutate";
import { useFontIndex } from "../render/fonts/fontIndexStore";
import { previewFamily } from "../render/fonts/previewFace";
import { toggleFavorite, useLibrary } from "./libraryStore";
import { LibraryViews, useLibraryView, type LibraryView } from "./LibraryItem";

const fontKey = (family: string) => `font:${family}`;

/** The font's name and a line in it, once the line is on screen: reading every
 *  font on the machine at once would be slow. */
function FontRow({ family, sample, current, onPick }: { family: string; sample: string; current: boolean; onPick: () => void }) {
  const { t } = useTranslation();
  const row = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState<string | null>(null);
  const starred = useLibrary((s) => s.favorites.includes(fontKey(family)));
  const index = useFontIndex();
  useEffect(() => {
    const node = row.current;
    if (!node) return;
    let gone = false;
    const load = () => void previewFamily(family, index).then((name) => { if (!gone) setDrawn(name); }).catch(() => { if (!gone) setDrawn(family); });
    if (typeof IntersectionObserver === "undefined") { load(); return () => { gone = true; }; }
    const seen = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { seen.disconnect(); load(); } }, { rootMargin: "200px" });
    seen.observe(node);
    return () => { gone = true; seen.disconnect(); };
  }, [family, index]);
  return (
    <div ref={row} className="font-row">
      <button type="button" className="font-row-main" aria-pressed={current} data-font={family} onClick={onPick}>
        <span className="font-row-sample" dir="auto" style={drawn ? { fontFamily: drawn } : { opacity: 0 }}>{sample}</span>
        <small dir="ltr">{family}</small>
      </button>
      <button type="button" className="library-item-star" aria-pressed={starred} aria-label={t(starred ? "library.unstar" : "library.star", { name: family })} onClick={() => void toggleFavorite(fontKey(family))}>
        <AppIcon icon={Star} size="body" aria-hidden fill={starred ? "currentColor" : "none"} />
      </button>
    </div>
  );
}

export function FontBrowser({ current, onPick }: { current: string | null; onPick: (family: string) => void }) {
  const { t } = useTranslation();
  const revision = useFontIndex().revision;
  const [families, setFamilies] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<LibraryView>("all");
  const [sample, setSample] = useState("");
  const [said, setSaid] = useState("");
  useEffect(() => {
    let active = true;
    getFontFamilies(revision).then((names) => { if (active) setFamilies(names); }).catch(() => undefined);
    return () => { active = false; };
  }, [revision]);
  // The fonts that come with the app lead: they are sure to hold Hebrew.
  const all = useMemo(() => [...new Set([...BUNDLED_FONT_FAMILIES, ...TITLE_FONT_FAMILIES, ...[...families].sort((a, b) => a.localeCompare(b))])], [families]);
  const shown = useLibraryView(all, fontKey, view).filter((f) => f.toLowerCase().includes(query.trim().toLowerCase()));
  const add = async () => {
    const picked = await open({ title: t("library.add_fonts"), multiple: true, filters: [{ name: "TTF, OTF", extensions: ["ttf", "otf", "ttc", "otc"] }] });
    const files = typeof picked === "string" ? [picked] : picked;
    if (!files?.length) return;
    try {
      const count = await window.api.library.ask({ do: "add_fonts", files });
      setSaid(t("library.fonts_added", { count }));
    } catch (err) { logMutationFailure(err, "Add fonts"); }
  };
  return (
    <div className="font-browser">
      <div className="caption-tools-row">
        <LibraryViews view={view} onView={setView} />
        <Button size="sm" variant="outline" onClick={() => void add()}><AppIcon icon={Plus} size="body" aria-hidden />{t("library.add_fonts")}</Button>
      </div>
      <div className="caption-tools-row">
        <AppInput value={query} onValueChange={setQuery} placeholder={t("library.search_fonts")} aria-label={t("library.search_fonts")} />
        <AppInput value={sample} dir="auto" onValueChange={setSample} placeholder={t("library.font_sample")} aria-label={t("library.font_sample")} />
      </div>
      {said && <p className="caption-hint" role="status">{said}</p>}
      {shown.length === 0 && <p className="caption-hint">{t(view === "all" ? "library.no_match" : `library.empty_${view}`)}</p>}
      {shown.map((family) => <FontRow key={family} family={family} sample={sample || t("library.font_words")} current={current === family} onPick={() => onPick(family)} />)}
    </div>
  );
}
