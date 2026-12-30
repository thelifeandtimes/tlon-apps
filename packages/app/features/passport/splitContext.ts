import {
  type RefObject,
  createContext,
  useContext,
  useLayoutEffect,
} from 'react';

import type { CreateChatSheetMethods } from '../top/CreateChatSheet';

// Native tabs stay in the same navigator across a display handoff.
// Only their controls move to the inbox when the two panes fit.
export const SplitWidthContext = createContext<number | null>(null);
export const useSplitWidth = () => useContext(SplitWidthContext);

// The inbox moves between the home tab and the sidebar. Both launch the
// same sheet so folding preserves the current step and form fields.
export const SplitCreateChatContext =
  createContext<RefObject<CreateChatSheetMethods | null> | null>(null);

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
