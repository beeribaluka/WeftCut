import { beforeEach, expect, it, vi } from "vitest";

const project = vi.hoisted(() => ({ cursor: 2, running: 0, overlapped: false }));
vi.mock("../state/projectStore", () => ({
  settleProjectStore: async () => {},
  useProjectStore: { getState: () => ({ summary: { history: { can_undo: project.cursor > 0, can_redo: project.cursor < 2 } } }) },
}));
vi.mock("../ipc", () => {
  const move = (by: number) => async () => {
    if (project.running++ > 0) project.overlapped = true;
    for (let turn = 0; turn < 20; turn++) await Promise.resolve();
    project.cursor += by;
    project.running--;
    if (project.cursor < 0) throw new Error("NothingToUndo");
  };
  return { projectUndo: vi.fn(move(-1)), projectRedo: vi.fn(move(1)) };
});
import { projectUndo } from "../ipc";
import { historyStep } from "./historySteps";

beforeEach(() => { project.cursor = 2; project.overlapped = false; vi.clearAllMocks(); });

it("takes one step per press, in order, and stops at the first edit", async () => {
  await Promise.all([historyStep("undo"), historyStep("undo"), historyStep("undo")]);
  expect(project.cursor).toBe(0);
  expect(project.overlapped).toBe(false);
  expect(projectUndo).toHaveBeenCalledTimes(2);
  await historyStep("redo");
  expect(project.cursor).toBe(1);
});

it("goes on after a step that failed", async () => {
  vi.mocked(projectUndo).mockRejectedValueOnce(new Error("locked"));
  const failed = historyStep("undo");
  const next = historyStep("undo");
  await expect(failed).rejects.toThrow("locked");
  await next;
  expect(project.cursor).toBe(1);
});
