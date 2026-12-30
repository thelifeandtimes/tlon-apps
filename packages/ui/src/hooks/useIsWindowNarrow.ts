import { createContext, useContext } from 'react';
import { useWindowDimensions } from 'tamagui';

// A phone can have several compact panes inside a tablet-sized window.
// Keep menus, their triggers and nested flows on the same presentation.
export const CompactLayoutContext = createContext(false);

export default function useIsWindowNarrow() {
  const { width } = useWindowDimensions();
  return useContext(CompactLayoutContext) || width < 768;
}
