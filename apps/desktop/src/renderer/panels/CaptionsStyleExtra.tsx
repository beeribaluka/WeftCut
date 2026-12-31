// The caption controls beyond size, outline and colour: font, height, words per
// line, the spoken word's colour and box, the box behind the lines, and saving
// the captions as SRT. Like the rest of the toolbar they act on every caption.
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { save } from "@/bridge/dialog";
import { AppCheckbox } from "../components/AppCheckbox";
import { AppColorField, hexToRgba, rgbaToHex } from "../components/AppColorField";
import { AppNumberField } from "../components/AppNumberField";
import { FontSelect } from "../components/FontSelect";
import { Button } from "../components/ui/button";
import { tryMutate } from "../errors/tryMutate";
import { restyleCaptions, saveCaptionsSrt, trackStatic, type CaptionStylePatch, type LayerSummary, type Rgba } from "../ipc";

const YELLOW: Rgba = { r: 255, g: 214, b: 0, a: 255 };
const PURPLE: Rgba = { r: 124, g: 58, b: 237, a: 255 };
const SHADE: Rgba = { r: 0, g: 0, b: 0, a: 170 };

export function CaptionsStyleExtra({
  first,
  targets,
  compositionId,
  compositionHeight,
  onMutated,
}: {
  /** The first caption, whose look seeds the controls. */
  first: LayerSummary;
  /** The captions the controls act on; null is all of them. */
  targets: string[] | null;
  compositionId: string;
  compositionHeight: number;
  onMutated: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const look = first.params.kind === "Text" ? first.params : null;
  const seedPerLine = look?.words_per_line ?? 0;
  const seedHeight = look ? Math.round((trackStatic(look.y, 0) / compositionHeight) * 100) : 90;
  const [perLine, setPerLine] = useState(seedPerLine);
  const [height, setHeight] = useState(seedHeight);
  useEffect(() => {
    setPerLine(seedPerLine);
    setHeight(seedHeight);
  }, [seedPerLine, seedHeight]);

  const restyle = (patch: CaptionStylePatch) =>
    tryMutate(() => restyleCaptions(patch, targets).then(onMutated), "Restyle captions");

  const boxes = [
    { key: "highlight_color", label: t("captions.highlight_color"), colour: look?.highlight_color, usual: YELLOW },
    { key: "highlight_bg", label: t("captions.highlight_bg"), colour: look?.highlight_bg, usual: PURPLE },
    { key: "background", label: t("captions.background"), colour: look?.background, usual: SHADE },
  ] as const;

  const saveAs = async (kind: "srt" | "txt") => {
    const path = await save({ defaultPath: `captions.${kind}`, filters: [{ name: kind.toUpperCase(), extensions: [kind] }] });
    if (path) await tryMutate(() => saveCaptionsSrt(path, compositionId), "Export captions");
  };

  return (
    <>
      <div className="captions-style-control">
        <span className="captions-style-label">{t("property_panel.font_family")}</span>
        <FontSelect
          value={look?.font_family ?? ""}
          ariaLabel={t("property_panel.font_family")}
          onValueChange={(family) => void restyle({ font_family: family })}
        />
      </div>
      <div className="captions-style-control">
        <span className="captions-style-label">{t("captions.height_label")}</span>
        <AppNumberField
          value={height}
          step={1}
          min={0}
          max={100}
          ariaLabel={t("captions.height_label")}
          onValueChange={setHeight}
          onCommit={(v) => {
            if (v !== seedHeight) void restyle({ y: Math.round((v / 100) * compositionHeight) });
          }}
        />
      </div>
      <div className="captions-style-control">
        <span className="captions-style-label">{t("captions.words_per_line")}</span>
        <AppNumberField
          value={perLine}
          step={1}
          min={0}
          max={20}
          ariaLabel={t("captions.words_per_line")}
          onValueChange={setPerLine}
          onCommit={(v) => {
            if (v !== seedPerLine) void restyle({ words_per_line: v > 0 ? Math.round(v) : null });
          }}
        />
      </div>
      {boxes.map(({ key, label, colour, usual }) => (
        <div className="captions-style-control" key={key}>
          <AppCheckbox
            checked={colour !== undefined}
            ariaLabel={label}
            onCheckedChange={(on) => void restyle({ [key]: on ? usual : null })}
          />
          <span className="captions-style-label">{label}</span>
          {colour !== undefined && (
            <AppColorField
              value={rgbaToHex(colour)}
              ariaLabel={`${label} - ${t("property_panel.color")}`}
              onPreview={() => {}}
              onCommit={(hex) => restyle({ [key]: { ...hexToRgba(hex), a: usual.a } })}
            />
          )}
        </div>
      ))}
      <Button variant="outline" onClick={() => void saveAs("srt")}>{t("captions.export_srt")}</Button>
      <Button variant="outline" onClick={() => void saveAs("txt")}>{t("captions.export_txt")}</Button>
    </>
  );
}
