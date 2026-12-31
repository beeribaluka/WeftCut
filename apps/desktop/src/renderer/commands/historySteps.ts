// Undo and redo, one after the other. A second press that comes while the first
// step is still on its way waits for it, so fast presses each take one step.

import { projectRedo, projectUndo } from "../ipc";
import { settleProjectStore, useProjectStore } from "../state/projectStore";

let last: Promise<void> = Promise.resolve();

export function historyStep(direction: "undo" | "redo"): Promise<void> {
  const step = last.then(async () => {
    const history = useProjectStore.getState().summary?.history;
    if (!(direction === "undo" ? history?.can_undo : history?.can_redo)) return;
    await (direction === "undo" ? projectUndo() : projectRedo());
    await settleProjectStore();
  });
  last = step.catch(() => undefined);
  return step;
}
