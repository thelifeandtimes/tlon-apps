import { createContext, useContext, useLayoutEffect } from 'react';

// Native tabs stay in the same navigator across a display handoff.
// Only their controls move to the inbox when the two panes fit.
export const SplitWidthContext = createContext<number | null>(null);
export const useSplitWidth = () => useContext(SplitWidthContext);

export const SplitEditorContext = createContext<
  ((editing: boolean) => void) | null
>(null);

// Jumping to another workspace would replace an in-progress edit. Give
// the focused editor the whole window until it saves or cancels.
export function useSplitEditor(active: boolean) {
  const setEditing = useContext(SplitEditorContext);
  useLayoutEffect(() => {
    if (active && setEditing) {
      setEditing(true);
      return () => setEditing(false);
    }
  }, [active, setEditing]);
}
