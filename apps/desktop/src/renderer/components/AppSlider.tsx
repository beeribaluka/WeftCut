import { useEffect, useRef } from "react";
import { Slider } from "@base-ui/react/slider";
import { cn } from "@/lib/utils";

interface AppSliderProps {
  value: number;
  onValueChange: (value: number) => void;
  /// Fires once on pointer release, and once after a run of key presses — for
  /// commit-on-release call sites that draft via onValueChange.
  onValueCommitted?: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  /// Vertical flips the long axis and, with it, the key mapping: Base UI reads
  /// up/down as increase/decrease straight off this, so a vertical slider
  /// needs no key handling of its own. It also has no length of its own — it
  /// stretches to whatever height the call site gives it and collapses to
  /// nothing when given none.
  orientation?: "horizontal" | "vertical";
  ariaLabel?: string;
  /// The value as a screen reader should hear it, e.g. `"-3 dB"`. Without one,
  /// Base UI leaves `aria-valuetext` unset and a reader falls back to
  /// `aria-valuenow` — a bare number, which on any scale that has a unit is not
  /// a value the listener can act on. Narrowed from Base UI's
  /// `(formattedValue, value, index)` to the value alone, because this wrapper
  /// renders exactly one thumb. It is Base UI's own value, not one the call
  /// site re-derives, so the announced text and `aria-valuenow` cannot
  /// disagree.
  getAriaValueText?: (value: number) => string;
  className?: string;
}

/// How long after the last arrow press the value is taken as meant.
export const KEY_SETTLE_MS = 250;

/// The one slider for every WeftCut form. Replaces native
/// `<input type="range">` with an app-skinned track/thumb (the .app-slider*
/// classes) so all sliders look the same and pick up keyboard stepping,
/// Home/End, and pointer-anywhere-on-track jumps from Base UI.
export function AppSlider({
  value,
  onValueChange,
  onValueCommitted,
  min,
  max,
  step,
  disabled,
  orientation,
  ariaLabel,
  getAriaValueText,
  className,
}: AppSliderProps) {
  // Each arrow press would otherwise be a write of its own, and the next press
  // would start from a value the last one has not reached yet.
  const settling = useRef<{ timer: number; run: () => void } | null>(null);
  const commit = useRef(onValueCommitted);
  commit.current = onValueCommitted;
  const flush = () => {
    const waiting = settling.current;
    if (!waiting) return;
    window.clearTimeout(waiting.timer);
    settling.current = null;
    waiting.run();
  };
  useEffect(() => flush, []);
  return (
    <Slider.Root
      className={cn("app-slider", className)}
      value={value}
      min={min}
      max={max}
      step={step ?? 1}
      disabled={disabled ?? false}
      orientation={orientation ?? "horizontal"}
      onValueChange={(v) => {
        if (typeof v === "number") onValueChange(v);
      }}
      onBlur={flush}
      // Undo right after a run of presses is meant for that run.
      onKeyDownCapture={(e) => { if (e.ctrlKey || e.metaKey) flush(); }}
      onValueCommitted={(v, details) => {
        if (typeof v !== "number") return;
        if (settling.current) window.clearTimeout(settling.current.timer);
        settling.current = null;
        if (details.reason !== "keyboard") { onValueCommitted?.(v); return; }
        settling.current = { timer: window.setTimeout(flush, KEY_SETTLE_MS), run: () => commit.current?.(v) };
      }}
    >
      <Slider.Control className="app-slider-control">
        <Slider.Track className="app-slider-track">
          <Slider.Indicator className="app-slider-indicator" />
          <Slider.Thumb
            className="app-slider-thumb"
            aria-label={ariaLabel}
            getAriaValueText={
              getAriaValueText
                ? (_formatted, value) => getAriaValueText(value)
                : undefined
            }
          />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  );
}
