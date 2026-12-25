import { create } from 'zustand';

/** Which mask the preview shows handles for. Session only. */
export const useMaskEditingStore = create<{ layerId: string | null; effectId: string | null }>(() => ({ layerId: null, effectId: null }));

export function beginMaskEdit(layerId: string, effectId: string): void {
  useMaskEditingStore.setState({ layerId, effectId });
}
export function endMaskEdit(): void {
  useMaskEditingStore.setState({ layerId: null, effectId: null });
}
