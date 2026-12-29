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
  const split = mode === 'passportSplit';
  const threadMode = split || mode === 'passportThreads';
  if (collapsedMode && !collapsed) setCollapsedMode(null);

  // An edit is temporary and belongs to the mounted conversation. Wait
  // for save/cancel before offering shortcuts that can replace its route.
  const active =
    enabled &&
    !editing &&
    (!threadOnly || threadMode) &&
    mode !== 'off' &&
    (!threadMode || threads !== 'none');
  // Split view owns its inbox outside the navigator. Its thread drawer
  // never takes any space away from the conversation.
  const wide = active && !split && pane > 0;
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
      active && !split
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
    [active, mode, toggle, visible, split]
  );
  const threadAction = useMemo(
    () =>
      // Inactive tabs keep their composers, but do not need a live
      // subscription to the channel's thread badge.
      active && split && inView
        ? {
            id: 'split-threads',
            icon: 'Reply' as const,
            label: 'Unread and past threads',
            onPress: toggle,
            testID: 'SplitThreadsButton',
          }
        : undefined,
    [active, split, inView, toggle]
  );

  return {
    action,
    threadAction,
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
