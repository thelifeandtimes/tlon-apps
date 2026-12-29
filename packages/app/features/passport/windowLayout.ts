import { createContext, useContext } from 'react';

import type { BookFold } from './layout';

// Native measurements come from the mobile root. The web and embedded
// screens use ordinary window dimensions without loading native modules.
export const WindowLayoutContext = createContext<{
  fold: BookFold | null;
  verticalBar: boolean;
}>({ fold: null, verticalBar: false });

export function useWindowLayout() {
  return useContext(WindowLayoutContext);
}

// Android can keep text spans sized in the previous display's pixels
// after Fabric has resized their containers. Refresh only static text.
// A separate context avoids waking every message on ordinary resizes.
export const AndroidTextDensity = createContext<number | undefined>(undefined);

export function useAndroidTextKey() {
  return useContext(AndroidTextDensity);
}

// Native navigation owns a single full-width header above both pages.
// Keep its title on the conversation's page in book posture.
export const BookTitlePage = createContext<'left' | 'right'>('right');
