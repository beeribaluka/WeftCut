// The view side of the player's row: playback quality, canvas shape, full screen.

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Menu } from "@base-ui/react/menu";
import { CheckIcon, MaximizeIcon, MinimizeIcon } from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import { AppDialog } from "../components/AppDialog";
import { setAutoQuality, useAutoQuality } from "../preview/autoQuality";
import { AppInput } from "../components/AppInput";
import { Button } from "@/components/ui/button";
import { canvasSizeError } from "../startup/canvasPresets";
import { AppMenuPositioner } from "../components/PopupPositioner";
import { tryMutate } from "../errors/tryMutate";
import { setCompositionOf } from "../ipc/compositionScoped";
import { setAppSettings, useAppSettingsStore } from "../settings/appSettingsStore";
import { CANVAS_RATIOS, canvasForRatio, isRatio } from "./canvasRatios";

function ChoiceMenu({ label, text, value, choices, disabled }: {
  label: string;
  text: string;
  value: string;
  /** `opens`: the choice brings up a dialog, which waits until the menu has gone
   *  and handed the keyboard back; focus would otherwise return to its row. */
  choices: { value: string; label: string; pick: () => void; opens?: boolean }[];
  disabled?: boolean;
}) {
  const next = useRef<(() => void) | null>(null);
  return (
    <Menu.Root onOpenChangeComplete={(open) => { if (!open) { next.current?.(); next.current = null; } }}>
      <Menu.Trigger className="player-chip" aria-label={label} title={label} disabled={disabled}>
        {text}
      </Menu.Trigger>
      <Menu.Portal>
        <AppMenuPositioner align="center" side="top" sideOffset={4} className="app-popup-positioner">
          <Menu.Popup className="app-menu-list app-select-popup preview-select-popup">
            <Menu.RadioGroup value={value}>
              {choices.map((choice) => (
                <Menu.RadioItem key={choice.value} value={choice.value} label={choice.label} closeOnClick className="app-menu-item" onClick={choice.opens ? () => { next.current = choice.pick; } : choice.pick}>
                  <span className="app-menu-item-check" aria-hidden="true">
                    <Menu.RadioItemIndicator>
                      <AppIcon icon={CheckIcon} size="body" />
                    </Menu.RadioItemIndicator>
                  </span>
                  <span className="app-menu-item-label">{choice.label}</span>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </AppMenuPositioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function RatioControl({ composition }: { composition: { id: string; width: number; height: number } | null }) {
  const { t } = useTranslation();
  const current = composition ? CANVAS_RATIOS.find((ratio) => isRatio(composition, ratio)) : undefined;
  const name = (ratio: readonly [number, number]) => `${ratio[0]}:${ratio[1]}`;
  const [custom, setCustom] = useState(false);
  const change = (size: { width: number; height: number }) =>
    void tryMutate(() => setCompositionOf(composition!.id, { ...size, reframe: true }), "Change canvas shape");
  return (
    <>
    <ChoiceMenu
      label={t("preview.ratio_label")}
      text={current ? name(current) : t("preview.ratio_custom")}
      value={current ? name(current) : "custom"}
      disabled={!composition}
      choices={[...CANVAS_RATIOS.map((ratio) => ({
        value: name(ratio),
        label: name(ratio),
        pick: () => {
          if (!composition || isRatio(composition, ratio)) return;
          change(canvasForRatio(composition, ratio));
        },
      })), { value: "custom", label: t("preview.ratio_custom_size"), pick: () => setCustom(true), opens: true }]}
    />
    {custom && composition && <CanvasSizeDialog size={composition} onClose={() => setCustom(false)} onApply={change} />}
    </>
  );
}

function CanvasSizeDialog({ size, onClose, onApply }: {
  size: { width: number; height: number };
  onClose: () => void;
  onApply: (size: { width: number; height: number }) => void;
}) {
  const { t } = useTranslation();
  const [width, setWidth] = useState(String(size.width));
  const [height, setHeight] = useState(String(size.height));
  const next = { width: Number(width), height: Number(height) };
  const problem = canvasSizeError(next.width, next.height);
  const submit = () => {
    if (problem) return;
    onApply(next);
    onClose();
  };
  return (
    <AppDialog title={t("preview.ratio_custom_title")} panelClassName="new-project-panel home-dialog" onClose={onClose}>
      <div className="canvas-size-fields" dir="ltr">
        <AppInput value={width} ariaLabel={t("preview.ratio_width")} inputMode="numeric" onValueChange={setWidth} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); submit(); } }} autoFocus />
        <span aria-hidden>×</span>
        <AppInput value={height} ariaLabel={t("preview.ratio_height")} inputMode="numeric" onValueChange={setHeight} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); submit(); } }} />
      </div>
      {problem && <p className="canvas-size-problem" role="alert">{t(problem.key, problem.params ?? {})}</p>}
      <footer>
        <Button size="lg" onClick={onClose}>{t("new_project.cancel")}</Button>
        <Button size="lg" variant="default" disabled={!!problem} onClick={submit}>{t("preview.ratio_apply")}</Button>
      </footer>
    </AppDialog>
  );
}

/** How finely the player decodes while playing. The export is untouched. */
export function QualityControl() {
  const { t } = useTranslation();
  const quality = useAppSettingsStore((s) => s.settings.playback_resolution);
  const auto = useAutoQuality((s) => s.on);
  const levels = ["full", "half", "quarter"] as const;
  return (
    <ChoiceMenu
      label={t("preview.quality_label")}
      text={auto ? t("preview.quality_short_auto") : t(`preview.quality_short_${quality ?? "full"}`)}
      value={auto ? "auto" : quality ?? "full"}
      choices={[{ value: "auto", label: t("preview.quality_auto"), pick: () => setAutoQuality(true) }, ...levels.map((level) => ({
        value: level,
        label: t(`preview.quality_${level}`),
        pick: () => {
          setAutoQuality(false);
          void setAppSettings({ playback_resolution: level }).catch(console.warn);
        },
      }))]}
    />
  );
}

/** The player alone on the whole screen; Esc or the same button brings the
 *  editor back. */
export function FullscreenButton({ target }: { target: React.RefObject<HTMLElement | null> }) {
  const { t } = useTranslation();
  const [full, setFull] = useState(false);
  useEffect(() => {
    const read = () => setFull(!!target.current && document.fullscreenElement === target.current);
    document.addEventListener("fullscreenchange", read);
    return () => document.removeEventListener("fullscreenchange", read);
  }, [target]);
  const label = t(full ? "preview.fullscreen_exit" : "preview.fullscreen");
  return (
    <button
      type="button"
      className="player-button preview-fullscreen"
      data-testid="preview-fullscreen"
      title={label}
      aria-label={label}
      aria-pressed={full}
      onClick={() => {
        const work = full ? document.exitFullscreen() : target.current?.requestFullscreen();
        void work?.catch(console.warn);
      }}
    >
      <AppIcon icon={full ? MinimizeIcon : MaximizeIcon} size="heading" aria-hidden />
    </button>
  );
}
