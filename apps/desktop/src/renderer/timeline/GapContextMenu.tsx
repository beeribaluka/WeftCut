import { AppMenuPositioner } from "../components/PopupPositioner";
import { useTranslation } from "react-i18next";
import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { contextMenuFinalFocus, MenuSeparator } from "../menu/Menu";
import { CommandContextItem } from "../menu/CommandContextItem";
import { useCursorAnchor } from "./contextMenuAnchor";
import { rippleDeleteReason, useRippleDeleteState } from "./rippleEligibility";

/// Right-click menu on a selected gap (docs/features.md#ripple-delete). Its
/// own component rather than an arm of `LayerContextMenu` for
/// `TrackContextMenu`'s reason: the object being acted on is not a layer, and
/// none of the layer menu's rows — rename,
/// link, group, transitions — has a meaning over empty space.
///
/// Closing the gap comes first and is named for the gap; the row is still the
/// registry's `rippleDeleteSelected`, so it greys through the predicate the clip
/// menu's row and the strip button use, with the same refusal sentence. The rest
/// is what an empty place invites: pasting there and picking a side.
export const GAP_MENU_COMMAND_IDS = [
  "rippleDeleteSelected",
  "---",
  "pasteAtPlayhead",
  "selectBeforePlayhead",
  "selectAfterPlayhead",
] as const;

export function GapContextMenu({
  x,
  y,
  onClose,
}: {
  x: number;
  y: number;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const anchor = useCursorAnchor(x, y);
  // Subscribed, as the clip menu's row is: a summary arriving under the open
  // popup can move a clip into the gap, and the row has to grey with it.
  const rippleDelete = useRippleDeleteState();
  const rippleDeleteHint = rippleDeleteReason(rippleDelete, t);
  return (
    <MenuPrimitive.Root
      open
      // Non-modal, like the layer menu: no scroll lock, and Timeline's own
      // scroll-close effect handles anchored-to-stale-coordinates.
      modal={false}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <MenuPrimitive.Portal>
        <AppMenuPositioner
          anchor={anchor}
          side="bottom"
          align="start"
          sideOffset={0}
          className="app-popup-positioner"
        >
          <MenuPrimitive.Popup
            className="app-menu-list"
            data-testid="gap-context-menu"
            finalFocus={contextMenuFinalFocus}
          >
            {GAP_MENU_COMMAND_IDS.map((id) => id === "---" ? <MenuSeparator key={id} /> : (
              <CommandContextItem
                key={id}
                id={id}
                onRun={onClose}
                {...(id === "rippleDeleteSelected" ? { label: t("timeline.close_gap") } : {})}
                {...(id === "rippleDeleteSelected" && rippleDeleteHint ? { hint: rippleDeleteHint } : {})}
              />
            ))}
          </MenuPrimitive.Popup>
        </AppMenuPositioner>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}
