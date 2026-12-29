import type * as db from '@tloncorp/shared/db';
import React, { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../test/sheetTestUtils';
import { ConversationFrame } from './ConversationFrame';
import type { PassportMode } from './layout';
import { usePassportPanel } from './usePassportPanel';

const state = vi.hoisted(() => ({
  mode: 'passportInbox' as PassportMode,
  pane: 0,
  gap: 0,
  height: 660,
  keyboard: false,
  focused: true,
  editing: false,
  threads: 'reply' as 'reply' | 'read' | 'none',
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
    mode: state.mode,
    pane: state.pane,
    width: 800,
    gap: state.gap,
    left: 32,
    right: 8,
  }),
}));
vi.mock('./ChatPane', () => ({ ChatPane: 'ChatPane' }));
vi.mock('./ThreadPane', () => ({ ThreadPane: 'ThreadPane' }));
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
      threadPage={['first', 'second']}
      currentThreadId="first"
      onOpenPost={open}
      topInset={60}
      bottomInset={32}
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
    mode: 'passportInbox',
    pane: 0,
    gap: 0,
    height: 660,
    keyboard: false,
    focused: true,
    editing: false,
    threads: 'reply',
  });
  act(() => {
    renderer = create(<TestChat />);
  });
});
afterEach(() => {
  act(() => renderer.unmount());
  vi.clearAllMocks();
});

it('hands off the picker to a pane and back without remounting the composer or reviving the sheet', () => {
  act(() => panel.action?.onPress());
  expect(
    renderer.root.findByType('Modal' as never).props.supportedOrientations
  ).toContain('landscape');
  expect(
    renderer.root.findAllByProps({ testID: 'PassportSheet' })
  ).toHaveLength(1);
  resize(284);
  expect(
    renderer.root.findAllByProps({ testID: 'PassportSheet' })
  ).toHaveLength(0);
  expect(
    renderer.root.findByProps({ testID: 'PassportSide' }).props.width
  ).toBe(284);
  act(() => panel.action?.onPress());
  expect(panel.side).toBe(0);
  act(() => panel.action?.onPress());
  resize(0);
  expect(panel.showSheet).toBe(false);
  expect(mounted).toHaveBeenCalledTimes(1);
});

it('uses both pages of a book and removes the hinge gap in focus mode', () => {
  state.mode = 'passportDock';
  state.gap = 16;
  resize(392);
  expect(panel.chatWidth).toBe(392);
  expect(
    renderer.root.findByType('ChatPane' as never).props.bookPageWidth
  ).toBe(392);
  expect(renderer.root.findByType('XStack' as never).props.gap).toBe(16);
  act(() => panel.action?.onPress());
  expect(panel.chatWidth).toBe(800);
  expect(panel.gap).toBe(0);
  expect(mounted).toHaveBeenCalledTimes(1);
});

it('leaves space for search results above the cover keyboard', () => {
  act(() => panel.action?.onPress());
  const sheet = () => renderer.root.findByProps({ testID: 'PassportSheet' });
  expect(sheet().props.height).toBe('86%');
  expect(renderer.root.findByType('ChatPane' as never).props.presentation).toBe(
    'picker'
  );
  state.keyboard = true;
  resize(0);
  expect(sheet().props.height).toBe('100%');
  expect(sheet().props.paddingBottom).toBe(0);
});

it('carries an Inbox filter across displays until the user dismisses or chooses a chat', () => {
  const picker = () => renderer.root.findByType('ChatPane' as never).props;
  act(() => panel.action?.onPress());
  act(() => picker().onChangeQuery('studio'));
  resize(280);
  expect(picker().query).toBe('studio');
  act(() => picker().onChangeQuery('garden'));
  resize(0);
  expect(panel.showSheet).toBe(false);
  act(() => panel.action?.onPress());
  expect(picker().query).toBe('garden');
  act(() => renderer.root.findByType('Modal' as never).props.onRequestClose());
  act(() => panel.action?.onPress());
  expect(picker().query).toBe('');
  act(() => picker().onChangeQuery('news'));
  act(() => picker().onPick());
  resize(280);
  expect(picker().query).toBe('');
  expect(mounted).toHaveBeenCalledTimes(1);
});

it('does not apply the Inbox search to a different layout', () => {
  resize(280);
  const picker = () => renderer.root.findByType('ChatPane' as never).props;
  act(() => picker().onChangeQuery('studio'));
  state.mode = 'passportDock';
  resize(76);
  expect(picker().query).toBe('');
  state.height = 400;
  resize(0);
  act(() => panel.action?.onPress());
  act(() => picker().onChangeQuery('garden'));
  resize(76);
  expect(picker().query).toBe('');
});

it('dismisses compact UI on loss of focus', () => {
  act(() => panel.action?.onPress());
  state.focused = false;
  resize(0);
  state.focused = true;
  resize(0);
  expect(panel.showSheet).toBe(false);
});

it('yields the dock to the keyboard and uses a sheet on a very short cover', () => {
  state.mode = 'passportDock';
  resize(0);
  expect(panel.showStrip).toBe(true);
  state.keyboard = true;
  resize(0);
  expect(panel.showStrip).toBe(false);
  state.keyboard = false;
  state.height = 400;
  resize(0);
  expect(panel.showStrip).toBe(false);
  act(() => panel.action?.onPress());
  expect(panel.showSheet).toBe(true);
  resize(76);
  expect(panel.side).toBe(76);
  expect(mounted).toHaveBeenCalledTimes(1);
});

it.each(['passportInbox', 'passportDock', 'passportThreads'] as const)(
  'waits for an edit to finish before switching in %s',
  (mode) => {
    state.mode = mode;
    resize(280);
    expect(panel.side).toBe(280);
    state.editing = true;
    resize(280);
    expect(panel.side).toBe(0);
    expect(panel.action).toBeUndefined();
    resize(0);
    expect(panel.showStrip || panel.showSheet).toBe(false);
    expect(panel.action).toBeUndefined();
    state.editing = false;
    resize(280);
    expect(panel.side).toBe(280);
    expect(mounted).toHaveBeenCalledTimes(1);
  }
);

it('keeps the current reply draft when its selected shortcut is pressed', () => {
  state.mode = 'passportThreads';
  resize(280);
  const pane = renderer.root.findByType('ThreadPane' as never);
  expect(pane.props.selectedId).toBe('first');
  expect(pane.props.postIds).toEqual(['first', 'second']);
  act(() => pane.props.onPress({ id: 'first' }));
  expect(open).not.toHaveBeenCalled();
  act(() => pane.props.onPress({ id: 'second' }));
  expect(open).toHaveBeenCalledWith({ id: 'second' });
});

it('closes the thread picker when the channel is no longer readable', () => {
  state.mode = 'passportThreads';
  state.threads = 'read';
  resize(0);
  act(() => panel.action?.onPress());
  expect(renderer.root.findByType('ThreadPane' as never).props.canReply).toBe(
    false
  );
  state.threads = 'none';
  resize(270);
  expect(panel.action).toBeUndefined();
  expect(panel.showSheet).toBe(false);
  expect(panel.side).toBe(0);
});

it('opens Split threads only on demand and leaves the composer in place', () => {
  state.mode = 'passportSplit';
  resize(280);
  expect(panel.side).toBe(0);
  expect(panel.action).toBeUndefined();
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
  act(() => panel.action?.onPress());
  expect(panel.side).toBe(0);
  state.mode = 'off';
  resize(0);
  expect(panel.action).toBeUndefined();
  expect(panel.side).toBe(0);
  expect(panel.showStrip).toBe(false);
  expect(renderer.root.findByType('XStack' as never).props).toMatchObject({
    paddingLeft: 32,
    paddingRight: 8,
  });
  state.mode = 'passportThreads';
  resize(272);
  expect(panel.side).toBe(272);
  expect(mounted).toHaveBeenCalledTimes(1);
});
