// How the media list is ordered and which kind it shows. The order is a habit
// and is kept between launches; a kind that hides files is not, so nothing
// looks lost after a restart.
import { create } from "zustand";
import { POOL_SORTS, type PoolKind, type PoolSort } from "./poolItems";

const KEY = "blink.pool.sort";
const stored = (): PoolSort => {
  const value = globalThis.localStorage?.getItem(KEY);
  return POOL_SORTS.find((s) => s === value) ?? "name";
};

export const usePoolView = create<{ sort: PoolSort; kind: PoolKind | null }>(() => ({ sort: stored(), kind: null }));

export function setPoolSort(sort: PoolSort): void {
  globalThis.localStorage?.setItem(KEY, sort);
  usePoolView.setState({ sort });
}
