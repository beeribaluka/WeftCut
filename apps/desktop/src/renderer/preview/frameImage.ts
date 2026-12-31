// The player's current frame as an image, at the composition's own size or
// fitted inside a box. The eyedropper's capture is the source, so what is saved
// is what the player shows.

import { getPreviewSampler } from "../colorpick/previewSamplerRegistry";

export async function captureFrameImage(
  { type, quality, maxSide }: { type: "image/png" | "image/jpeg"; quality?: number; maxSide?: number },
): Promise<Blob | null> {
  const sampler = getPreviewSampler();
  if (!sampler) return null;
  const frame = await sampler.captureFrame();
  if (!(frame.width > 0 && frame.height > 0)) return null;
  const full = new OffscreenCanvas(frame.width, frame.height);
  full.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(frame.pixels), frame.width, frame.height), 0, 0);
  const scale = maxSide ? Math.min(1, maxSide / Math.max(frame.width, frame.height)) : 1;
  const canvas = new OffscreenCanvas(Math.max(1, Math.round(frame.width * scale)), Math.max(1, Math.round(frame.height * scale)));
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#000";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(full, 0, 0, canvas.width, canvas.height);
  return canvas.convertToBlob({ type, ...(quality === undefined ? {} : { quality }) });
}
