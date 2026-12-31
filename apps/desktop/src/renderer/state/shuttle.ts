// The transport beyond play and pause: J K L, the loop switch, and going back to
// where playing began.
//
// Playing on at normal speed is the transport itself, with sound. Backward and
// faster are a silent run of seeks: the sound engine plays forward at one speed.

import { create } from "zustand";
import { clampSeekUs } from "./navigation";
import { transportPause, transportPlay, usePlaybackStore } from "./playbackStore";
import { previewLocalUs } from "./playheadProjection";
import { playheadTimeUs } from "./playheadStore";

const RATES = [1, 2, 4, 8] as const;
const TICK_MS = 40;

interface State {
  /** Signed speed of a run of seeks; 0 while the transport plays or rests. */
  rate: number;
  loop: boolean;
}

export const useShuttleStore = create<State>(() => ({ rate: 0, loop: false }));

export const loopEnabled = (): boolean => useShuttleStore.getState().loop;
export const useLoopEnabled = (): boolean => useShuttleStore((s) => s.loop);
export function toggleLoop(): void {
  useShuttleStore.setState((s) => ({ loop: !s.loop }));
}

let timer: ReturnType<typeof setInterval> | null = null;

/** Ends a run; answers whether there was one. */
export function stopShuttle(): boolean {
  if (timer === null) return false;
  clearInterval(timer);
  timer = null;
  useShuttleStore.setState({ rate: 0 });
  return true;
}

/** One press of J (-1) or L (1): start that way at normal speed, or one step
 *  faster when already going that way. */
export function shuttle(direction: 1 | -1): void {
  const running = useShuttleStore.getState().rate;
  const going = running !== 0 ? running : usePlaybackStore.getState().requestedPlaying ? 1 : 0;
  const faster = RATES[Math.min(RATES.indexOf(Math.abs(going) as (typeof RATES)[number]) + 1, RATES.length - 1)]!;
  const rate = Math.sign(going) === direction ? faster : 1;
  stopShuttle();
  if (direction === 1 && rate === 1) transportPlay();
  else run(direction * rate);
}

export function shuttleStop(): void {
  stopShuttle();
  transportPause();
}

function run(rate: number): void {
  transportPause();
  const fromUs = playheadTimeUs();
  const started = performance.now();
  let expected = fromUs;
  useShuttleStore.setState({ rate });
  timer = setInterval(() => {
    const { transport, requestedPlaying } = usePlaybackStore.getState();
    // A play, or a seek from anywhere else, takes the playhead over.
    if (!transport || requestedPlaying || playheadTimeUs() !== expected) { stopShuttle(); return; }
    const wantedUs = fromUs + rate * (performance.now() - started) * 1000;
    const targetUs = clampSeekUs(wantedUs);
    transport.seek(previewLocalUs(targetUs));
    expected = playheadTimeUs();
    if (targetUs !== wantedUs) stopShuttle();
  }, TICK_MS);
}

let playedFromUs: number | null = null;
usePlaybackStore.subscribe((now, before) => {
  if (now.requestedPlaying && !before.requestedPlaying) playedFromUs = playheadTimeUs();
});

/** Stop, back where playing began. */
export function stopPlayback(): void {
  const running = stopShuttle() || usePlaybackStore.getState().requestedPlaying;
  transportPause();
  if (running && playedFromUs !== null) usePlaybackStore.getState().transport?.seek(previewLocalUs(clampSeekUs(playedFromUs)));
}
