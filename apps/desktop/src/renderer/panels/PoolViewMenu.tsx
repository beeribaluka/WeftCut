// The media list's own menu: its order, which kind it shows, and things made
// here rather than imported.

import { useTranslation } from "react-i18next";
import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { SlidersHorizontal } from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import { AppMenuPositioner } from "../components/PopupPositioner";
import { MenuHeading, MenuItem, MenuSeparator } from "../menu/Menu";
import { POOL_KINDS, POOL_SORTS } from "./poolItems";
import { setPoolSort, usePoolView } from "./poolViewStore";

export type Made = "color" | "gradient" | "transparent";

export function PoolViewMenu({ onMake }: { onMake: (what: Made) => void }) {
  const { t } = useTranslation();
  const { sort, kind } = usePoolView();
  return (
    <MenuPrimitive.Root>
      <MenuPrimitive.Trigger className={`media-filter-button${kind ? " is-active" : ""}`} title={t("media_pool.view_menu")} aria-label={t("media_pool.view_menu")}>
        <AppIcon icon={SlidersHorizontal} size="title" aria-hidden />
      </MenuPrimitive.Trigger>
      <MenuPrimitive.Portal>
        <AppMenuPositioner align="end" sideOffset={4} className="app-popup-positioner">
          <MenuPrimitive.Popup className="app-menu-list">
            <MenuHeading label={t("media_pool.sort")} />
            {POOL_SORTS.map((by) => <MenuItem key={by} label={t(`media_pool.sort_${by}`)} checked={sort === by} onSelect={() => setPoolSort(by)} />)}
            <MenuSeparator />
            <MenuHeading label={t("media_pool.show")} />
            <MenuItem label={t("media_pool.show_all")} checked={kind === null} onSelect={() => usePoolView.setState({ kind: null })} />
            {POOL_KINDS.map((k) => <MenuItem key={k} label={t(`media_pool.show_${k.toLowerCase()}`)} checked={kind === k} onSelect={() => usePoolView.setState({ kind: k })} />)}
            <MenuSeparator />
            <MenuHeading label={t("media_pool.make")} />
            {(["color", "gradient", "transparent"] as const).map((what) => <MenuItem key={what} label={t(`media_pool.make_${what}`)} onSelect={() => onMake(what)} />)}
          </MenuPrimitive.Popup>
        </AppMenuPositioner>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}
