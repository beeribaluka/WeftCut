// A family name CSS can draw a font under in a picker: a font that ships with
// the app goes by its own name, any other has its face loaded as the player
// loads it.
import type { FontIndex } from "../../../shared/fonts/types";
import { ensureFaces } from "./registry";
import { familyFace } from "./textFaces";
import { faceAlias } from "../../../shared/fonts/resolve";

export async function previewFamily(family: string, index: FontIndex): Promise<string> {
  const face = familyFace(family, index);
  if (!face) return `"${family}"`;
  await ensureFaces(document.fonts, [{ sha256: face.sha256, weight: face.weight, italic: face.italic }]);
  return `${faceAlias(face.sha256)}, "Heebo"`;
}
