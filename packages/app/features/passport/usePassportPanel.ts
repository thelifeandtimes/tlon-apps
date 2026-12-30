import { useCallback, useMemo, useState } from 'react';
import { Keyboard } from 'react-native';
import { useKeyboardState } from 'react-native-keyboard-controller';

import { usePassportLayout } from './usePassportLayout';

export function usePassportPanel({
  enabled,
  editing,
  inView,
  threads,
}: {
  enabled: boolean;
  editing: boolean;
  inView: boolean;
  threads: boolean;
}) {
  const { split, left, right, width } = usePassportLayout();
  const keyboardVisible = useKeyboardState((state) => state.isVisible);
  const [sheetOpen, setSheetOpen] = useState(false);
  const active = enabled && split && !editing && inView && threads;
  if (sheetOpen && !active) setSheetOpen(false);
  const closeSheet = useCallback(() => setSheetOpen(false), []);
  const showThreads = useCallback(() => {
    Keyboard.dismiss();
    setSheetOpen(true);
  }, []);
  const threadAction = useMemo(
    () =>
      active
        ? {
            id: 'split-threads',
            icon: 'Reply' as const,
            label: 'Unread and past threads',
            onPress: showThreads,
            testID: 'SplitThreadsButton',
          }
        : undefined,
    [active, showThreads]
  );

  return {
    threadAction,
    left,
    right,
    chatWidth: width,
    keyboardVisible,
    showSheet: active && sheetOpen,
    closeSheet,
  };
}

export type PassportPanel = ReturnType<typeof usePassportPanel>;
