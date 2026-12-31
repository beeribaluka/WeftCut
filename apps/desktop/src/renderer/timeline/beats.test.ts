import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../ipc", () => ({ musicBeats: vi.fn() }));
import { musicBeats, type LayerSummary } from "../ipc";
import { beatsShown, clipBeatsUs, readBeats, shownBeatsUs, toggleBeats, useBeats } from "./beats";

const S = 1_000_000;
const clip = (over: Record<string, unknown> = {}): LayerSummary => ({
  id: "a", t_start_us: 10 * S, t_end_us: 14 * S,
  params: { kind: "Audio", media_id: "song", src_in_us: 2 * S, src_out_us: 6 * S, rate: { num: 1, den: 1 }, ...over },
}) as unknown as LayerSummary;

beforeEach(() => {
  vi.mocked(musicBeats).mockReset().mockResolvedValue({ beats_us: [1 * S, 2 * S, 3 * S, 5.5 * S, 6 * S], bpm: 60, rhythm: "steady" });
  useBeats.setState({ shown: [], byMedia: {} });
});

describe("a music clip's beats", () => {
  it("fall where the clip plays them, and only inside it", () => {
    expect(clipBeatsUs(clip(), [1 * S, 2 * S, 3 * S, 5.5 * S, 6 * S])).toEqual([10 * S, 11 * S, 13.5 * S]);
  });

  it("are offered for snapping only while shown", async () => {
    await toggleBeats("song");
    expect(shownBeatsUs([clip()])).toHaveLength(3);
    await toggleBeats("song");
    expect(shownBeatsUs([clip()])).toEqual([]);
    expect(musicBeats).toHaveBeenCalledTimes(1);
  });

  it("stay off for a file that cannot be read, and can be asked for again", async () => {
    vi.mocked(musicBeats).mockRejectedValueOnce(new Error("no beat"));
    await expect(toggleBeats("song")).rejects.toThrow("no beat");
    expect(beatsShown("song")).toBe(false);
    await toggleBeats("song");
    expect(beatsShown("song")).toBe(true);
  });

  it("are read once however many clips ask", async () => {
    await Promise.all([readBeats("song"), readBeats("song")]);
    expect(musicBeats).toHaveBeenCalledTimes(1);
  });
});
