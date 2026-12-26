// What the details column shows while nothing is selected: the project itself.

import { useSyncExternalStore, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { commandRegistryVersion, getCommand, subscribeCommandRegistry } from "../commands/registry";
import { formatTimecode } from "../frames";
import { useOpenComposition, useProjectSummary } from "../state/projectStore";

export function ProjectDetails({ fallback }: { fallback: ReactNode }) {
  const { t } = useTranslation();
  useSyncExternalStore(subscribeCommandRegistry, commandRegistryVersion);
  const summary = useProjectSummary();
  const comp = useOpenComposition();
  if (!summary || !comp) return <>{fallback}</>;
  const divisor = gcd(comp.width, comp.height);
  const rows: [string, string][] = [
    [t("project_details.name"), summary.name],
    [t("project_details.aspect"), `${comp.width / divisor}:${comp.height / divisor}`],
    [t("project_details.resolution"), `${comp.width} × ${comp.height}`],
    [t("project_details.fps"), String(Math.round((comp.fps_num / comp.fps_den) * 100) / 100)],
    [t("project_details.duration"), formatTimecode(comp.duration_us, comp.fps_num, comp.fps_den)],
  ];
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
