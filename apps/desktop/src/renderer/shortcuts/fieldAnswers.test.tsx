// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { fieldAnswers } from "./match";

describe("who answers a key pressed in a field", () => {
  const pressed = (type: string, init: KeyboardEventInit) => {
    const field = Object.assign(document.createElement("input"), { type });
    document.body.append(field);
    let answer: boolean | null = null;
    field.addEventListener("keydown", (e) => { answer = fieldAnswers(e); });
    field.dispatchEvent(new KeyboardEvent("keydown", init));
    field.remove();
    return answer;
  };
  it("a text field answers everything, a slider only its own keys", () => {
    expect(pressed("text", { key: "z", ctrlKey: true })).toBe(true);
    expect(pressed("range", { key: "ArrowRight" })).toBe(true);
    expect(pressed("range", { key: "z", ctrlKey: true })).toBe(false);
    expect(pressed("range", { key: " " })).toBe(false);
  });
});
