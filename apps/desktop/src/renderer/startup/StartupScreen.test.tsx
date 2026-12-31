// @vitest-environment jsdom
//
// The home screen: its project grid, and Open project, which takes a pack too
// and whose unpack this screen shows itself: it has no work pill.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { ProjectCard } from "../../shared/projectLibrary";

const RECENTS: ProjectCard[] = Array.from({ length: 6 }, (_, i) => ({
  path: `/home/u/Videos/Project ${i}`,
  name: `Project ${i}`,
  last_opened: "2026-01-01T00:00:00.000Z",
  missing: i === 5,
  modified_at: i === 5 ? null : `2026-01-0${i + 1}T00:00:00.000Z`,
  duration_us: i === 5 ? null : (i + 1) * 15_000_000,
  width: 1080,
  height: 1920,
  cover: null,
}));

const ipc = vi.hoisted(() => ({
  projectsList: vi.fn(),
  projectsRename: vi.fn(async () => {}),
  projectsDuplicate: vi.fn(async () => ""),
  projectsTrash: vi.fn(async () => {}),
  projectsBackups: vi.fn(async () => [] as { file: string; saved_at: string }[]),
  projectsRestoreBackup: vi.fn(async () => {}),
  recentsRemove: vi.fn(async () => {}),
  logEmit: vi.fn(async () => {}),
  keybindingsGet: vi.fn(async () => ({})),
  projectUnpackInspect: vi.fn(),
  projectPackCancel: vi.fn(async () => true),
  projectOpen: vi.fn(),
  projectUnpack: vi.fn(),
}));
const dialog = vi.hoisted(() => ({ open: vi.fn() }));
/// What the screen hands the file-open requests hook on its latest render.
const fileOpen = vi.hoisted(() => ({ handle: null as ((file: string) => void) | null, ready: false }));

vi.mock("../ipc", async (importActual) => {
  const actual = await importActual<typeof import("../ipc")>();
  return { ...actual, ...ipc };
});
// Chrome around the list reaches `window.api`, which jsdom does not have.
vi.mock("@/bridge/dialog", () => ({ open: dialog.open, save: vi.fn() }));
vi.mock("@/bridge/events", () => ({ listen: vi.fn(async () => () => {}) }));
vi.mock("../menu/nativeMenu", () => ({ useNativeMenu: () => {} }));
vi.mock("../components/WindowControls", () => ({ WindowControls: () => null }));
vi.mock("../app/UpdateButton", () => ({ UpdateButton: () => null }));
vi.mock("./fileOpenRequests", () => ({
  useFileOpenRequests: (handle: (file: string) => void, ready: boolean) => { fileOpen.handle = handle; fileOpen.ready = ready },
}));

import "../i18n";
import { StartupScreen } from "./StartupScreen";
import { resetProjectOpenOverlay, useProjectOpenOverlayStore } from "./projectOpenOverlayStore";
import { usePackJobStore } from "../pack/packJobStore";
import { PackFailure } from "../../shared/projectPack";

async function renderScreen(): Promise<void> {
  render(<StartupScreen onWorkspaceReady={() => {}} />);
  await screen.findByText(RECENTS[0]!.name);
}

function shownProjects(): string[] {
  return [...document.querySelectorAll(".home-card-name")].map(
    (el) => el.textContent ?? "",
  );
}

beforeEach(() => {
  ipc.projectsList.mockResolvedValue(RECENTS);
});

afterEach(() => {
  cleanup();
  resetProjectOpenOverlay();
  usePackJobStore.setState({ job: null });
  dialog.open.mockReset();
  ipc.projectOpen.mockReset();
});

describe("the project grid", () => {
  it("lists every project with its length, and says which folder is gone", async () => {
    await renderScreen();
    expect(shownProjects()).toHaveLength(RECENTS.length);
    expect(screen.getByText("0:15")).toBeTruthy();
    expect(screen.getByText("1:15")).toBeTruthy();
    expect(screen.getByText("Folder not found")).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: /^Project 5/ }).disabled).toBe(true);
  });

  it("searches by name", async () => {
    const user = userEvent.setup();
    await renderScreen();
    await user.type(screen.getByRole("searchbox"), "ect 3");
    expect(shownProjects()).toEqual(["Project 3"]);
    await user.type(screen.getByRole("searchbox"), "x");
    expect(screen.getByText(/No project matches/)).toBeTruthy();
  });

  it("deletes only after the question is answered", async () => {
    const user = userEvent.setup();
    await renderScreen();
    await user.click(screen.getByRole("button", { name: "More for Project 2" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete…" }));
    expect(ipc.projectsTrash).not.toHaveBeenCalled();
    await user.click(await screen.findByRole("button", { name: "Move to recycle bin" }));
    expect(ipc.projectsTrash).toHaveBeenCalledWith(RECENTS[2]!.path);
  });

  it("renames, and lists again", async () => {
    const user = userEvent.setup();
    await renderScreen();
    ipc.projectsList.mockClear();
    await user.click(screen.getByRole("button", { name: "More for Project 1" }));
    await user.click(await screen.findByRole("menuitem", { name: "Rename…" }));
    const field = await screen.findByRole("textbox", { name: "Project name" });
    await user.clear(field);
    await user.type(field, "Summer ad{Enter}");
    expect(ipc.projectsRename).toHaveBeenCalledWith(RECENTS[1]!.path, "Summer ad");
    expect(ipc.projectsList).toHaveBeenCalled();
  });

  it("restores the backup that was picked", async () => {
    const user = userEvent.setup();
    ipc.projectsBackups.mockResolvedValueOnce([{ file: "20260102T100000000Z.json", saved_at: "2026-01-02T10:00:00Z" }]);
    await renderScreen();
    await user.click(screen.getByRole("button", { name: "More for Project 0" }));
    await user.click(await screen.findByRole("menuitem", { name: "Automatic backups…" }));
    await user.click(await screen.findByRole("button", { name: "Restore" }));
    expect(ipc.projectsRestoreBackup).toHaveBeenCalledWith(RECENTS[0]!.path, "20260102T100000000Z.json");
  });
});

describe("Open project", () => {
  it("says why a picked pack cannot be opened, and asks nothing more", async () => {
    const user = userEvent.setup();
    dialog.open.mockResolvedValueOnce("/home/u/in/notes.wcpk");
    ipc.projectUnpackInspect.mockRejectedValueOnce(new PackFailure({ refusal: "NotAPack", detail: "not a zip" }));
    await renderScreen();
    await user.click(screen.getByRole("button", { name: "Open project…" }));
    expect(await screen.findByText("That file isn't a Blink Editor pack: not a zip")).toBeTruthy();
    expect(dialog.open).toHaveBeenCalledTimes(1);
  });

  it("shows the unpack's percent and bytes with Cancel", async () => {
    const user = userEvent.setup();
    await renderScreen();
    act(() => usePackJobStore.setState({ job: {
      job_id: "pack-1", kind: "unpack", file: "Example.wcpk", done: 1.5 * 1024 * 1024, total: 3 * 1024 * 1024, cancelling: false,
    } }));
    const progress = screen.getByRole("status", { name: "Unpacking Example.wcpk" });
    expect(progress.textContent).toContain("1.5 MB of 3.0 MB");
    expect(progress.textContent).not.toMatch(/left|remaining/i);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(ipc.projectPackCancel).toHaveBeenCalled();
  });

  it("shows the unpack in place of Open project, not as a block of its own", async () => {
    await renderScreen();
    act(() => usePackJobStore.setState({ job: {
      job_id: "pack-1", kind: "unpack", file: "Example.wcpk", done: 1, total: 3, cancelling: false,
    } }));
    const progress = screen.getByRole("status", { name: "Unpacking Example.wcpk" });
    expect(progress.parentElement!.classList.contains("startup-actions")).toBe(true);
    expect(screen.queryByRole("button", { name: "Open project…" })).toBeNull();
  });

  // Main clears the run before it opens the unpacked folder.
  it("reads Opening once every byte is written, until the open settles", async () => {
    const user = userEvent.setup();
    let settle: (answer: unknown) => void = () => {};
    dialog.open.mockResolvedValueOnce("/home/u/in/Example.wcpk").mockResolvedValueOnce("/home/u/Projects");
    ipc.projectUnpackInspect.mockResolvedValueOnce({ name: "Example", folder_name: "Example", files: 3, bytes: 3 });
    ipc.projectUnpack.mockReturnValueOnce(new Promise((resolve) => { settle = resolve }));
    await renderScreen();
    await user.click(screen.getByRole("button", { name: "Open project…" }));
    await vi.waitFor(() => expect(ipc.projectUnpack).toHaveBeenCalled());

    // Main sends the full total and the clear back to back: no render need land between them.
    const run = { job_id: "pack-1", kind: "unpack", file: "Example.wcpk", done: 3, total: 3, cancelling: false } as const;
    act(() => {
      usePackJobStore.setState({ job: run });
      usePackJobStore.setState({ job: null });
    });
    expect(screen.getByRole("status", { name: "Unpacking Example.wcpk" }).textContent).toContain("Opening…");
    expect(screen.queryByRole("button", { name: "Open project…" })).toBeNull();

    await act(async () => settle({ outcome: "done", dir: "/home/u/Projects/Example" }));
    expect(screen.queryByRole("status", { name: "Unpacking Example.wcpk" })).toBeNull();
    expect(screen.getByRole("button", { name: "Open project…" })).toBeTruthy();
  });

  it("goes back to Open project when the unpack is cancelled", async () => {
    const user = userEvent.setup();
    dialog.open.mockResolvedValueOnce("/home/u/in/Example.wcpk").mockResolvedValueOnce("/home/u/Projects");
    ipc.projectUnpackInspect.mockResolvedValueOnce({ name: "Example", folder_name: "Example", files: 3, bytes: 3 });
    ipc.projectUnpack.mockReturnValueOnce(new Promise(() => {}));
    await renderScreen();
    await user.click(screen.getByRole("button", { name: "Open project…" }));
    await vi.waitFor(() => expect(ipc.projectUnpack).toHaveBeenCalled());

    act(() => usePackJobStore.setState({ job: { job_id: "pack-1", kind: "unpack", file: "Example.wcpk", done: 3, total: 3, cancelling: true } }));
    act(() => usePackJobStore.setState({ job: null }));
    expect(screen.queryByRole("status", { name: "Unpacking Example.wcpk" })).toBeNull();
    expect(screen.getByRole("button", { name: "Open project…" })).toBeTruthy();
  });
});

describe("a file the OS hands over", () => {
  it("waits while the picker is open, then opens as a picked file does", async () => {
    const user = userEvent.setup();
    const entered = vi.fn();
    let closePicker: (picked: string | null) => void = () => {};
    dialog.open.mockReturnValueOnce(new Promise((resolve) => { closePicker = resolve }));
    ipc.projectOpen.mockResolvedValue({ already_open: false });
    render(<StartupScreen onWorkspaceReady={entered} />);
    await screen.findByText(RECENTS[0]!.name);
    expect(fileOpen.ready).toBe(true);

    await user.click(screen.getByRole("button", { name: "Open project…" }));
    expect(fileOpen.ready, "the screen took a request while its picker was open").toBe(false);
    await act(async () => closePicker(null));
    expect(fileOpen.ready).toBe(true);

    await act(async () => fileOpen.handle!("/home/u/Videos/Trip/project.wcpr"));
    expect(ipc.projectOpen).toHaveBeenCalledWith("/home/u/Videos/Trip/project.wcpr", true);
    expect(entered).toHaveBeenCalledOnce();
  });
});

describe("recent project open overlay", () => {
  it("tracks opening and hands off to editor mounting when opening a recent project", async () => {
    const user = userEvent.setup();
    const entered = vi.fn();
    let resolveOpen: () => void = () => {};
    ipc.projectOpen.mockReturnValueOnce(new Promise<void>((resolve) => { resolveOpen = resolve; }));

    render(<StartupScreen onWorkspaceReady={entered} />);
    await screen.findByText(RECENTS[0]!.name);

    await user.click(screen.getByRole("button", { name: new RegExp(`^${RECENTS[0]!.name}`) }));
    expect(useProjectOpenOverlayStore.getState()).toMatchObject({
      phase: "opening",
      projectName: RECENTS[0]!.name,
    });

    await act(async () => resolveOpen());
    expect(useProjectOpenOverlayStore.getState().phase).toBe("mounting");
    expect(entered).toHaveBeenCalledOnce();
  });

  it("clears the overlay when opening a recent project fails", async () => {
    const user = userEvent.setup();
    ipc.projectOpen.mockRejectedValueOnce(new Error("boom"));

    await renderScreen();
    await user.click(screen.getByRole("button", { name: new RegExp(`^${RECENTS[0]!.name}`) }));
    expect(useProjectOpenOverlayStore.getState().phase).toBe("idle");
  });
});
