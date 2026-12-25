import { useTranslation } from "react-i18next";

import { Button } from "../components/ui/button";
import type { MediaSummary } from "../ipc";
import { tryMutate } from "../errors/tryMutate";
import { setProxyOverride, useProxyPrefStore } from "../state/proxyPreferenceStore";

/** 4K and up in either orientation: the short side is 2160 or more. */
export function isLargeVideo(m: MediaSummary): boolean {
  return m.kind === "Video" && m.available && m.decode_route.route !== "bypass"
    && m.width !== null && m.height !== null && Math.min(m.width, m.height) >= 2160;
}

/** A line at the top of the media pool while 4K clips still preview from
 *  their originals. Export reads the originals either way. */
export function ProxyHint({ media }: { media: readonly MediaSummary[] }) {
  const { t } = useTranslation();
  const overrides = useProxyPrefStore((s) => s.overrides);
  const preferProxies = useProxyPrefStore((s) => s.preferProxies);
  const heavy = media.filter((m) => isLargeVideo(m) && !(overrides[m.id] ?? preferProxies));
  if (heavy.length === 0) return null;
  return (
    <div className="media-proxy-hint" role="note">
      <span>{t("media_pool.proxy_hint")}</span>
      <Button
        size="sm"
        onClick={() => {
          for (const m of heavy) void tryMutate(() => setProxyOverride(m.id, true), "Set proxy mode");
        }}
      >
        {t("media_pool.proxy_hint_use")}
      </Button>
    </div>
  );
}
