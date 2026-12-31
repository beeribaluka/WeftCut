// A color an effect holds as three numbers.

import { AppColorField, hexToRgba, rgbaToHex } from "../components/AppColorField";
import { InspectorRow } from "./InspectorRow";
import type { EffectEdit } from "./useEffectEdit";

export function EffectColorRow({ edit, label, suffix = "" }: { edit: EffectEdit; label: string; suffix?: string }) {
  const names = [`red${suffix}`, `green${suffix}`, `blue${suffix}`] as const;
  const [r, g, b] = names.map((name) => Math.round(edit.value(name) * 255));
  const values = (hex: string) => {
    const c = hexToRgba(hex);
    return Object.fromEntries([c.r, c.g, c.b].map((v, i) => [names[i]!, Math.round(v / 255 * 1000) / 1000]));
  };
  return (
    <InspectorRow label={label} reserveStopwatch>
      <AppColorField
        value={rgbaToHex({ r: r!, g: g!, b: b!, a: 255 })}
        opaque
        ariaLabel={label}
        disabled={!names.every(edit.writable)}
        onPreview={(hex) => { if (hex) edit.preview(values(hex)); }}
        onCommit={(hex) => edit.commit(values(hex))}
      />
    </InspectorRow>
  );
}
