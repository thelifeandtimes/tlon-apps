import { useCallback, useMemo, useState } from 'react';
import { Keyboard, useWindowDimensions } from 'react-native';
import { useKeyboardState } from 'react-native-keyboard-controller';

import { type PassportMode, passportFeatures } from './layout';
import { usePassportLayout } from './usePassportLayout';

export function usePassportPanel({
  enabled,
  editing,
  inView,
  threads,
  threadOnly = false,
}: {
  enabled: boolean;
  editing: boolean;
  inView: boolean;
  threads: 'reply' | 'read' | 'none';
  threadOnly?: boolean;
}) {
  const { mode, pane, left, right, width, gap } = usePassportLayout();
  const { height } = useWindowDimensions();
  // The controller subscribes once with its initial selector. Read the
  // current mode outside it so a mounted chat can switch to Dock later.
  const keyboardVisible = useKeyboardState((state) => state.isVisible);
  const [collapsedMode, setCollapsedMode] = useState<PassportMode | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const collapsed = collapsedMode === mode;
  if (collapsedMode && !collapsed) setCollapsedMode(null);

  // An edit is temporary and belongs to the mounted conversation. Wait
  // for save/cancel before offering shortcuts that can replace its route.
  const active =
    enabled &&
    !editing &&
    (!threadOnly || mode === 'passportThreads') &&
    mode !== 'off' &&
    (mode !== 'passportThreads' || threads !== 'none');
  const wide = active && pane > 0;
  const inline = active && mode === 'passportDock' && !wide && height >= 500;
  const showSide = wide && !collapsed;
  const showStrip = inline && !collapsed && !keyboardVisible;

  // Dismiss a transient sheet when a fold, navigation or fullscreen editor
  // takes its place. It must not reappear on the next trip to the cover.
  const canShowSheet = active && inView && !wide && !inline;
  if (sheetOpen && !canShowSheet) setSheetOpen(false);

  const closeSheet = useCallback(() => setSheetOpen(false), []);
  const toggle = useCallback(() => {
    if (wide || inline) {
      if (inline && keyboardVisible) {
        Keyboard.dismiss();
        setCollapsedMode(null);
      } else {
        setCollapsedMode((hidden) => (hidden === mode ? null : mode));
      }
    } else {
      Keyboard.dismiss();
      setSheetOpen(true);
    }
  }, [wide, inline, keyboardVisible, mode]);

  const visible = showSide || showStrip;
  const action = useMemo(
    () =>
      active
        ? {
            id: 'passport',
            icon: passportFeatures[mode].icon,
            label: `${visible ? 'Hide' : 'Show'} ${passportFeatures[mode].label}`,
            onPress: toggle,
            testID: 'PassportToggle',
            active: visible,
            tint: visible ? '$positiveActionText' : undefined,
          }
        : undefined,
    [active, mode, toggle, visible]
  );

  return {
    action,
    canReply: threads === 'reply',
    mode,
    left,
    right,
    chatWidth: width - (showSide ? pane + gap : 0),
    gap: showSide ? gap : 0,
    side: showSide ? pane : 0,
    showStrip,
    keyboardVisible,
    showSheet: canShowSheet && sheetOpen,
    closeSheet,
  };
}

export type PassportPanel = ReturnType<typeof usePassportPanel>;
