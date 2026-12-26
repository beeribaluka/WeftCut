// The Audio tab's ways to bring sound in, above the mixer.

import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Mic, MicVocal, Music, type LucideIcon } from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import { commandRegistryVersion, getCommand, subscribeCommandRegistry } from "../commands/registry";

export function AudioActions({ onImport }: { onImport: () => Promise<void> }) {
  const { t } = useTranslation();
  useSyncExternalStore(subscribeCommandRegistry, commandRegistryVersion);
  const card = (icon: LucideIcon, label: string, onClick: () => void, disabled = false) => (
    <button type="button" className="library-card" disabled={disabled} onClick={onClick}>
      <AppIcon icon={icon} size="display" aria-hidden />
      <span>{label}</span>
    </button>
  );
  const command = (id: string, icon: LucideIcon, label: string) => {
    const def = getCommand(id);
    return card(icon, label, () => void def?.run(), !def || def.enabled?.() === false);
  };
  return (
    <div className="library-panel">
      <div className="library-grid">
        {card(Music, t("audio_panel.import"), () => void onImport())}
        {command("openVoiceoverDialog", MicVocal, t("audio_panel.voiceover"))}
        {command("record", Mic, t("audio_panel.record"))}
      </div>
    </div>
  );
}
