import type * as db from '@tloncorp/shared/db';
import React, { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../test/sheetTestUtils';
import { ConversationFrame } from './ConversationFrame';
import { usePassportPanel } from './usePassportPanel';

const state = vi.hoisted(() => ({
  split: true,
  pane: 0,
  gap: 0,
  height: 660,
  keyboard: false,
  focused: true,
  editing: false,
  threads: true,
}));
vi.mock('react-native', () => ({
  Platform: { OS: 'android' },
  Keyboard: { dismiss: vi.fn() },
  useWindowDimensions: () => ({ height: state.height }),
  Modal: 'Modal',
  StyleSheet: { hairlineWidth: 1 },
}));
vi.mock('react-native-keyboard-controller', () => ({
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  useKeyboardState: () => state.keyboard,
}));
vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 32, left: 0, right: 0, bottom: 20 }),
}));
vi.mock('tamagui', () => ({
  View: 'View',
  XStack: 'XStack',
  YStack: 'YStack',
}));
vi.mock('@tloncorp/ui', () => ({
  MODAL_ORIENTATIONS: ['portrait', 'landscape'],
  Pressable: 'Pressable',
  Text: 'Text',
}));
vi.mock('./usePassportLayout', () => ({
  usePassportLayout: () => ({
    split: state.split,
    pane: state.pane,
    width: 800,
    gap: state.gap,
    left: 32,
    right: 8,
  }),
}));
vi.mock('./ThreadDrawer', () => ({ ThreadDrawer: 'ThreadDrawer' }));

setupReactTestEnvironment();

const mounted = vi.fn();
function Composer() {
  useEffect(() => {
    mounted();
  }, []);
  return null;
}

const open = vi.fn();
let panel: ReturnType<typeof usePassportPanel>;
function TestChat() {
  const current = usePassportPanel({
    enabled: true,
    editing: state.editing,
    inView: state.focused,
    threads: state.threads,
  });
  useEffect(() => {
    panel = current;
  }, [current]);
  return (
    <ConversationFrame
      panel={current}
      channel={{ id: '~nec' } as db.Channel}
      currentThreadId="first"
      onOpenPost={open}
    >
      <Composer />
    </ConversationFrame>
  );
}

let renderer: ReactTestRenderer;
function resize(pane: number) {
  state.pane = pane;
  act(() => renderer.update(<TestChat />));
}

beforeEach(() => {
  Object.assign(state, {
    split: true,
    pane: 0,
    gap: 0,
    height: 660,
    keyboard: false,
    focused: true,
    editing: false,
    threads: true,
  });
  act(() => {
    renderer = create(<TestChat />);
  });
});
afterEach(() => {
  act(() => renderer.unmount());
  vi.clearAllMocks();
});

it('closes the drawer when the channel is no longer readable', () => {
  act(() => panel.threadAction?.onPress());
  expect(panel.showSheet).toBe(true);
  state.threads = false;
  resize(270);
  expect(panel.threadAction).toBeUndefined();
  expect(panel.showSheet).toBe(false);
});

it('opens Split threads only on demand and leaves the composer in place', () => {
  resize(280);
  expect(panel.threadAction?.icon).toBe('Reply');
  expect(panel.showSheet).toBe(false);
  act(() => panel.threadAction?.onPress());
  const drawer = () => renderer.root.findByType('ThreadDrawer' as never);
  expect(drawer().props.channelId).toBe('~nec');
  act(() => drawer().props.onPress({ id: 'first' }));
  expect(open).not.toHaveBeenCalled();
  expect(panel.showSheet).toBe(false);
  resize(0);
  act(() => panel.threadAction?.onPress());
  act(() => drawer().props.onPress({ id: 'older' }));
  expect(open).toHaveBeenCalledWith({ id: 'older' });
  expect(panel.showSheet).toBe(false);
  state.focused = false;
  resize(270);
  expect(panel.threadAction).toBeUndefined();
  state.focused = true;
  resize(270);
  expect(panel.threadAction).toBeDefined();
  act(() => panel.threadAction?.onPress());
  state.editing = true;
  resize(270);
  expect(panel.threadAction).toBeUndefined();
  expect(panel.showSheet).toBe(false);
  expect(mounted).toHaveBeenCalledTimes(1);
});

it('keeps edits and side clearance across Standard and a newly selected layout', () => {
  resize(272);
  act(() => panel.threadAction?.onPress());
  state.split = false;
  resize(0);
  expect(panel.showSheet).toBe(false);
  expect(panel.threadAction).toBeUndefined();
  expect(renderer.root.findByType('View' as never).props).toMatchObject({
    paddingLeft: 32,
    paddingRight: 8,
  });
  state.split = true;
  resize(272);
  expect(panel.threadAction).toBeDefined();
  expect(mounted).toHaveBeenCalledTimes(1);
});
