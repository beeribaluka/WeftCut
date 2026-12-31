// The home screen's projects: a searchable grid of covers with each project's
// length and last change, and what can be done with a project that is not open.

import { useEffect, useMemo, useState } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { Menu } from "@base-ui/react/menu";
import { EllipsisIcon, FilmIcon, SearchIcon, XIcon } from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import { Button } from "@/components/ui/button";
import { reveal } from "@/bridge/shell";
import { AppDialog } from "../components/AppDialog";
import { AppInput } from "../components/AppInput";
import { AppSelect } from "../components/AppSelect";
import { AppMenuPositioner } from "../components/PopupPositioner";
import { MenuItem, MenuSeparator } from "../menu/Menu";
import {
  projectsBackups,
  projectsDuplicate,
  projectsRename,
  projectsRestoreBackup,
  projectsTrash,
  recentsRemove,
} from "../ipc";
import type { ProjectBackup, ProjectCard } from "../../shared/projectLibrary";
import { cleanIpcDetail } from "./openError";

type Order = "opened" | "modified" | "name" | "duration";
const ORDERS: readonly Order[] = ["opened", "modified", "name", "duration"];

const BY: Record<Order, (a: ProjectCard, b: ProjectCard) => number> = {
  // The list arrives in the order the projects were opened.
  opened: () => 0,
  modified: (a, b) => (b.modified_at ?? "").localeCompare(a.modified_at ?? ""),
  name: (a, b) => a.name.localeCompare(b.name),
  duration: (a, b) => (b.duration_us ?? 0) - (a.duration_us ?? 0),
};

/** `0:42`, `12:05`, `1:02:09`: whole seconds, as a player's length reads. */
export function shortDuration(us: number): string {
  const total = Math.round(us / 1_000_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  const [h, m, s] = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

type Ask =
  | { kind: "rename" | "delete"; card: ProjectCard }
  | { kind: "backups"; card: ProjectCard; backups: ProjectBackup[] };

export function ProjectGrid({ cards, busy, onOpen, onChanged, onError }: {
  cards: ProjectCard[];
  busy: boolean;
  onOpen: (card: ProjectCard) => void;
  /** The list on disk moved; read it again. */
  onChanged: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<Order>("opened");
  const [ask, setAsk] = useState<Ask | null>(null);
  const [working, setWorking] = useState<string | null>(null);

  const shown = useMemo(() => {
    const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    return cards
      .filter((card) => words.every((word) => card.name.toLocaleLowerCase().includes(word)))
      .sort(BY[order]);
  }, [cards, query, order]);

  /** One change to one project; its card waits meanwhile. */
  const change = async (card: ProjectCard, work: () => Promise<unknown>) => {
    setAsk(null);
    setWorking(card.path);
    try {
      await work();
    } catch (error) {
      onError(t("home.change_failed", { name: card.name, detail: cleanIpcDetail(error) }));
    } finally {
      await onChanged();
      setWorking(null);
    }
  };

  return (
    <section className="home-projects">
      <div className="home-projects-bar">
        <h2>{t("home.projects")}</h2>
        <label className="home-search">
          <AppIcon icon={SearchIcon} size="title" aria-hidden />
          <input
            type="search"
            value={query}
            placeholder={t("home.search")}
            aria-label={t("home.search")}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query !== "" && (
            <button type="button" aria-label={t("home.search_clear")} onClick={() => setQuery("")}>
              <AppIcon icon={XIcon} size="body" aria-hidden />
            </button>
          )}
        </label>
        <AppSelect
          className="home-order"
          ariaLabel={t("home.order_label")}
          value={order}
          onValueChange={(value) => setOrder(value as Order)}
          options={ORDERS.map((value) => ({ value, label: t(`home.order_${value}`) }))}
        />
      </div>
      {cards.length === 0 ? (
        <p className="home-empty">{t("startup.recent_empty")}</p>
      ) : shown.length === 0 ? (
        <p className="home-empty">{t("home.no_match", { query: query.trim() })}</p>
      ) : (
        <ul className="home-grid">
          {shown.map((card) => (
            <li key={card.path} className="home-card" data-missing={card.missing || undefined} data-working={working === card.path || undefined}>
              <button
                type="button"
                className="home-card-open"
                title={card.path}
                aria-label={[card.name, card.duration_us !== null && shortDuration(card.duration_us), card.missing && t("home.missing")].filter(Boolean).join(", ")}
                disabled={busy || card.missing || working !== null}
                onClick={() => onOpen(card)}
              >
                <span className="home-card-cover">
                  {card.cover ? <img src={card.cover} alt="" draggable={false} /> : <AppIcon icon={FilmIcon} size="display" strokeWidth={1.4} aria-hidden />}
                  {card.duration_us !== null && <span className="home-card-duration" dir="ltr">{shortDuration(card.duration_us)}</span>}
                </span>
                <span className="home-card-name"><bdi>{card.name}</bdi></span>
                <span className="home-card-meta">
                  {card.missing ? t("home.missing") : timeAgo(card.modified_at ?? card.last_opened, t)}
                </span>
              </button>
              <CardMenu
                card={card}
                disabled={busy || working !== null}
                onRename={() => setAsk({ kind: "rename", card })}
                onDelete={() => setAsk({ kind: "delete", card })}
                onDuplicate={() => void change(card, () => projectsDuplicate(card.path, t("home.copy_suffix")))}
                onBackups={() => void projectsBackups(card.path)
                  .then((backups) => setAsk({ kind: "backups", card, backups }))
                  .catch((error) => onError(cleanIpcDetail(error)))}
                onReveal={() => void reveal(card.path).catch((error) => onError(cleanIpcDetail(error)))}
                onForget={() => void change(card, () => recentsRemove(card.path))}
              />
            </li>
          ))}
        </ul>
      )}
      {ask?.kind === "rename" && (
        <RenameDialog
          name={ask.card.name}
          onClose={() => setAsk(null)}
          onRename={(name) => void change(ask.card, () => projectsRename(ask.card.path, name))}
        />
      )}
      {ask?.kind === "delete" && (
        <AppDialog title={t("home.delete_title")} panelClassName="new-project-panel home-dialog" onClose={() => setAsk(null)}>
          <p>{t("home.delete_body", { name: ask.card.name })}</p>
          <p className="home-dialog-path" dir="ltr">{ask.card.path}</p>
          <footer>
            <Button size="lg" onClick={() => setAsk(null)}>{t("new_project.cancel")}</Button>
            <Button size="lg" variant="destructive" data-testid="confirm-delete" onClick={() => void change(ask.card, () => projectsTrash(ask.card.path))}>
              {t("home.delete_confirm")}
            </Button>
          </footer>
        </AppDialog>
      )}
      {ask?.kind === "backups" && (
        <AppDialog title={t("home.backups_title", { name: ask.card.name })} panelClassName="new-project-panel home-dialog" onClose={() => setAsk(null)}>
          <p>{t(ask.backups.length > 0 ? "home.backups_body" : "home.backups_none")}</p>
          <ul className="home-backups">
            {ask.backups.map((backup) => (
              <li key={backup.file}>
                <span dir="ltr">{new Date(backup.saved_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</span>
                <Button size="sm" onClick={() => void change(ask.card, () => projectsRestoreBackup(ask.card.path, backup.file))}>
                  {t("home.backups_restore")}
                </Button>
              </li>
            ))}
          </ul>
        </AppDialog>
      )}
    </section>
  );
}

function CardMenu({ card, disabled, onRename, onDelete, onDuplicate, onBackups, onReveal, onForget }: {
  card: ProjectCard;
  disabled: boolean;
  onRename: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onBackups: () => void;
  onReveal: () => void;
  onForget: () => void;
}) {
  const { t } = useTranslation();
  const label = t("home.card_menu", { name: card.name });
  return (
    <Menu.Root>
      <Menu.Trigger className="home-card-menu" aria-label={label} title={label} disabled={disabled}>
        <AppIcon icon={EllipsisIcon} size="heading" aria-hidden />
      </Menu.Trigger>
      <Menu.Portal>
        <AppMenuPositioner align="end" sideOffset={4} className="app-popup-positioner">
          <Menu.Popup className="app-menu-list">
            {!card.missing && (
              <>
                <MenuItem label={t("home.rename")} onSelect={onRename} />
                <MenuItem label={t("home.duplicate")} onSelect={onDuplicate} />
                <MenuItem label={t("home.backups")} onSelect={onBackups} />
                <MenuItem label={t("home.reveal")} onSelect={onReveal} />
                <MenuSeparator />
              </>
            )}
            <MenuItem label={t("startup.recent_remove_hint")} onSelect={onForget} />
            {!card.missing && (
              <MenuItem label={t("home.delete")} className="app-menu-item--destructive" onSelect={onDelete} />
            )}
          </Menu.Popup>
        </AppMenuPositioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function RenameDialog({ name, onClose, onRename }: { name: string; onClose: () => void; onRename: (name: string) => void }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(name);
  useEffect(() => setDraft(name), [name]);
  const next = draft.trim();
  const submit = () => {
    if (next !== "") onRename(next);
  };
  return (
    <AppDialog title={t("home.rename_title")} panelClassName="new-project-panel home-dialog" onClose={onClose}>
      <AppInput
        value={draft}
        ariaLabel={t("header.project_name")}
        onValueChange={setDraft}
        onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); submit(); } }}
        spellCheck={false}
        autoFocus
      />
      <footer>
        <Button size="lg" onClick={onClose}>{t("new_project.cancel")}</Button>
        <Button size="lg" variant="default" disabled={next === ""} onClick={submit}>{t("home.rename_confirm")}</Button>
      </footer>
    </AppDialog>
  );
}

export function timeAgo(iso: string, t: TFunction): string {
  const at = new Date(iso);
  if (isNaN(at.getTime())) return iso;
  const elapsed = Date.now() - at.getTime();
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (elapsed < minute) return t("startup.time_just_now");
  if (elapsed < hour) return t("startup.time_minutes_ago", { count: Math.floor(elapsed / minute) });
  if (elapsed < day) return t("startup.time_hours_ago", { count: Math.floor(elapsed / hour) });
  if (elapsed < 7 * day) return t("startup.time_days_ago", { count: Math.floor(elapsed / day) });
  return at.toLocaleDateString();
}
