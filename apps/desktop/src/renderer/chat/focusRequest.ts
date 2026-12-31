// Asks the Claude panel's message box to take the keyboard, whether the panel is
// already open or is opening for this.

import { create } from "zustand";

export const useChatFocusRequest = create<{ count: number }>(() => ({ count: 0 }));
export const requestChatFocus = (): void => useChatFocusRequest.setState((s) => ({ count: s.count + 1 }));
