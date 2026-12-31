// The person's own library as the panels see it: a copy of main's, refreshed
// whenever main says it changed.
import { create } from "zustand";
import { EMPTY_LIBRARY, type UserLibraryView } from "../../shared/userLibrary";

export const useLibrary = create<UserLibraryView>(() => EMPTY_LIBRARY);

let watching = false;
const refresh = () => window.api.library.ask({ do: "get" }).then((view) => useLibrary.setState(view)).catch(() => undefined);

/** Called by the panels that show it; the first call starts listening. */
export function watchLibrary(): void {
  if (watching || !window.api?.library) return;
  watching = true;
  window.api.library.onChanged(() => void refresh());
  void refresh();
}

export const toggleFavorite = (key: string) =>
  window.api.library.ask({ do: "favorite", key, on: !useLibrary.getState().favorites.includes(key) }).catch(() => undefined);
export const markUsed = (key: string) => void window.api?.library?.ask({ do: "used", key }).catch(() => undefined);
