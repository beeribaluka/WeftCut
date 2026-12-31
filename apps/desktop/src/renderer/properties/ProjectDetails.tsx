// What the details column shows while nothing is selected: the project itself.

import { useSyncExternalStore, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { commandRegistryVersion, getCommand, subscribeCommandRegistry } from "../commands/registry";
import { AppColorField, hexToRgba, rgbaToHex } from "../components/AppColorField";
import { AppSwitch } from "../components/AppSwitch";
import { tryMutate } from "../errors/tryMutate";
import { formatTimecode } from "../frames";
import { setCompositionOf } from "../ipc/compositionScoped";
import { formatBytes } from "../lib/formatBytes";
import { setPreferProxies, useProxyPrefStore } from "../state/proxyPreferenceStore";
import { useOpenComposition, useProjectSummary } from "../state/projectStore";

const COLOR_SPACES: Record<string, string> = { Bt709: "Rec. 709", Bt601: "Rec. 601", Bt2020: "Rec. 2020", SRgb: "sRGB" };

export function ProjectDetails({ fallback }: { fallback: ReactNode }) {
  const { t } = useTranslation();
  useSyncExternalStore(subscribeCommandRegistry, commandRegistryVersion);
  const summary = useProjectSummary();
  const comp = useOpenComposition();
  const proxies = useProxyPrefStore((s) => s.preferProxies);
  if (!summary || !comp) return <>{fallback}</>;
  const divisor = gcd(comp.width, comp.height);
  const rows: [string, string][] = [
    [t("project_details.name"), summary.name],
    [t("project_details.aspect"), `${comp.width / divisor}:${comp.height / divisor}`],
    [t("project_details.resolution"), `${comp.width} × ${comp.height}`],
    [t("project_details.fps"), String(Math.round((comp.fps_num / comp.fps_den) * 100) / 100)],
    [t("project_details.color_space"), COLOR_SPACES[comp.color_space ?? "Bt709"] ?? comp.color_space!],
    [t("project_details.duration"), formatTimecode(comp.duration_us, comp.fps_num, comp.fps_den)],
  ];
  const bytes = summary.media.reduce((sum, m) => sum + (m.size_bytes || 0), 0);
  if (summary.media.length) rows.push([t("project_details.media"), t("project_details.media_value", { count: summary.media.length, size: formatBytes(bytes) })]);
  rows.push([t("project_details.autosave"), t("project_details.autosave_on")]);
  const settings = getCommand("openSettings");
  return (
    <aside className="property-panel attribute-panel project-details" aria-label={t("property_panel.heading")}>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd dir="auto">{value}</dd>
          </div>
        ))}
        <div>
          <dt>{t("project_details.background")}</dt>
          <dd>
            <AppColorField
              value={rgbaToHex(comp.background ?? { r: 0, g: 0, b: 0, a: 255 })}
              opaque
              ariaLabel={t("project_details.background")}
              onCommit={(hex) => tryMutate(() => setCompositionOf(comp.id, { background: hexToRgba(hex) }), "Change the background").then(() => undefined)}
            />
          </dd>
        </div>
        <div>
          <dt>{t("settings.prefer_proxies")}</dt>
          <dd>
            <AppSwitch checked={proxies} ariaLabel={t("settings.prefer_proxies")} onCheckedChange={(on) => void tryMutate(() => setPreferProxies(on), "Light playback copies")} />
          </dd>
        </div>
      </dl>
      {settings ? (
        <Button size="sm" variant="outline" onClick={() => void settings.run()}>{t("project_details.edit")}</Button>
      ) : null}
      <p className="placeholder">{t("property_panel.empty")}</p>
    </aside>
  );
}

function gcd(a: number, b: number): number {
  return b === 0 ? a || 1 : gcd(b, a % b);
}
