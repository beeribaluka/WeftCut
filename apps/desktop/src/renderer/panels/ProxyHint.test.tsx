// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const ipc = vi.hoisted(() => ({ updateProjectSettings: vi.fn(async () => {}), generateQuickProxy: vi.fn(async () => {}), getProjectSettings: vi.fn() }));
vi.mock("../ipc", async (original) => ({ ...(await original<object>()), ...ipc }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }), initReactI18next: { type: "3rdParty", init: () => {} } }));

import type { MediaSummary } from "../ipc";
import { useProxyPrefStore } from "../state/proxyPreferenceStore";
import { ProxyHint } from "./ProxyHint";

const clip = (id: string, width: number, height: number) =>
  ({ id, kind: "Video", available: true, width, height, decode_route: { route: "direct-export" }, content_hash: "h" }) as unknown as MediaSummary;

afterEach(() => { cleanup(); useProxyPrefStore.setState({ preferProxies: false, overrides: {} }); });

describe("ProxyHint", () => {
  it("says nothing below 4K", () => {
    render(<ProxyHint media={[clip("a", 1080, 1920), clip("b", 1920, 1080)]} />);
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("offers proxy preview for the 4K clips only, vertical ones too, and then leaves", async () => {
    render(<ProxyHint media={[clip("a", 2160, 3840), clip("b", 1920, 1080)]} />);
    fireEvent.click(screen.getByRole("button", { name: "media_pool.proxy_hint_use" }));
    expect(ipc.updateProjectSettings).toHaveBeenCalledTimes(1);
    expect(ipc.updateProjectSettings).toHaveBeenCalledWith({ proxy_override: { media_id: "a", value: true } });
    await vi.waitFor(() => expect(screen.queryByRole("note")).toBeNull());
  });
});
