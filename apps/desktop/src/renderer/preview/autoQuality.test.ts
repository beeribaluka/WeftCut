import { beforeEach, expect, it, vi } from "vitest";

const settings = vi.hoisted(() => ({ playback_resolution: "full" as "full" | "half" | "quarter" }));
vi.mock("../settings/appSettingsStore", () => ({
  setAppSettings: vi.fn(async (patch: object) => { Object.assign(settings, patch); }),
  useAppSettingsStore: { getState: () => ({ settings }) },
}));
import { playbackWent, setAutoQuality } from "./autoQuality";

beforeEach(() => { settings.playback_resolution = "full"; setAutoQuality(false); });

it("steps down while playback falls behind, and stops at a quarter", () => {
  setAutoQuality(true);
  playbackWent(2);
  expect(settings.playback_resolution).toBe("full");
  playbackWent(40);
  expect(settings.playback_resolution).toBe("half");
  playbackWent(40);
  playbackWent(40);
  expect(settings.playback_resolution).toBe("quarter");
  setAutoQuality(true);
  expect(settings.playback_resolution).toBe("full");
});

it("leaves a level picked by hand alone", () => {
  playbackWent(500);
  expect(settings.playback_resolution).toBe("full");
});
