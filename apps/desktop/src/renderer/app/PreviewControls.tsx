// The row under the player: canvas shape, playback quality and full screen.

import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Menu } from "@base-ui/react/menu";
import { CheckIcon, ChevronDownIcon, GaugeIcon, Maximize2Icon, Minimize2Icon, RatioIcon } from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import { AppMenuPositioner } from "../components/PopupPositioner";
import { tryMutate } from "../errors/tryMutate";
import { setCompositionOf } from "../ipc/compositionScoped";
import { setAppSettings, useAppSettingsStore } from "../settings/appSettingsStore";
import { CANVAS_RATIOS, canvasForRatio, isRatio } from "./canvasRatios";

function ChoiceMenu({ label, text, icon, value, choices, disabled }: {
  label: string;
  text: string;
  icon: ReactNode;
  value: string;
  choices: { value: string; label: string; pick: () => void }[];
  disabled?: boolean;
}) {
  return (
    <Menu.Root>
      <Menu.Trigger className="app-select preview-choice" aria-label={label} title={label} disabled={disabled}>
        {icon}
        <span>{text}</span>
        <span className="menu-chevron" aria-hidden="true">
          <AppIcon icon={ChevronDownIcon} size="caption" />
        </span>
      </Menu.Trigger>
      <Menu.Portal>
        <AppMenuPositioner align="start" side="top" sideOffset={4} className="app-popup-positioner">
          <Menu.Popup className="app-menu-list app-select-popup preview-select-popup">
            <Menu.RadioGroup value={value}>
              {choices.map((choice) => (
                <Menu.RadioItem key={choice.value} value={choice.value} label={choice.label} closeOnClick className="app-menu-item" onClick={choice.pick}>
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
  return (
    <ChoiceMenu
      label={t("preview.ratio_label")}
      text={current ? name(current) : t("preview.ratio_custom")}
      icon={<AppIcon icon={RatioIcon} size="body" aria-hidden />}
      value={current ? name(current) : ""}
      disabled={!composition}
      choices={CANVAS_RATIOS.map((ratio) => ({
        value: name(ratio),
        label: name(ratio),
        pick: () => {
          if (!composition || isRatio(composition, ratio)) return;
          const next = canvasForRatio(composition, ratio);
          void tryMutate(() => setCompositionOf(composition.id, { ...next, reframe: true }), "Change canvas shape");
        },
      }))}
    />
  );
}

/** How finely the player decodes while playing. The export is untouched. */
export function QualityControl() {
  const { t } = useTranslation();
  const quality = useAppSettingsStore((s) => s.settings.playback_resolution);
  const levels = ["full", "half", "quarter"] as const;
  return (
    <ChoiceMenu
      label={t("preview.quality_label")}
      text={t(`preview.quality_${quality ?? "full"}`)}
      icon={<AppIcon icon={GaugeIcon} size="body" aria-hidden />}
      value={quality ?? "full"}
      choices={levels.map((level) => ({
        value: level,
        label: t(`preview.quality_${level}`),
        pick: () => void setAppSettings({ playback_resolution: level }).catch(console.warn),
      }))}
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
      className="preview-fullscreen"
      data-testid="preview-fullscreen"
      title={label}
      aria-label={label}
      aria-pressed={full}
      onClick={() => {
        const work = full ? document.exitFullscreen() : target.current?.requestFullscreen();
        void work?.catch(console.warn);
      }}
    >
      <AppIcon icon={full ? Minimize2Icon : Maximize2Icon} size="title" aria-hidden />
    </button>
  );
}
