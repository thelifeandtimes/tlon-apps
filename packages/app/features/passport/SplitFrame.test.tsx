import { CompactLayoutContext } from '@tloncorp/ui';
import React, { useContext, useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../test/sheetTestUtils';
import { SplitFrame } from './SplitFrame';
import { useSplitEditor, useSplitWidth } from './splitContext';

const layout = vi.hoisted(() => ({
  mode: 'passportSplit',
  pane: 280,
  gap: 0,
  width: 800,
  left: 16,
  right: 8,
}));
vi.mock('./usePassportLayout', () => ({ usePassportLayout: () => layout }));
vi.mock('./windowLayout', () => ({
  useWindowLayout: () => ({
    fold: layout.gap ? { left: 399, right: 401, width: 824 } : null,
  }),
}));
vi.mock('./SplitInbox', () => ({ SplitInbox: 'SplitInbox' }));
vi.mock('@tloncorp/ui', async () => ({
  CompactLayoutContext: (await import('react')).createContext(false),
}));
vi.mock('@react-navigation/native', () => ({
  NavigationProvider: 'NavigationProvider',
}));
vi.mock('react-native-safe-area-context', async () => {
  const { createContext } = await import('react');
  return {
    useSafeAreaFrame: () => ({ x: 0, width: 824 }),
    useSafeAreaInsets: () => ({ left: 16, right: 8 }),
    SafeAreaInsetsContext: createContext(null),
    SafeAreaFrameContext: createContext(null),
  };
});
vi.mock('tamagui', () => ({ View: 'View', XStack: 'XStack' }));

setupReactTestEnvironment();

it('resizes the same navigator across inbox, rail, cover, editor and book postures', () => {
  const mounted = vi.fn();
  let width: number | null = null;
  let compact = false;
  function Navigator({ editing }: { editing: boolean }) {
    width = useSplitWidth();
    compact = useContext(CompactLayoutContext);
    useSplitEditor(editing);
    useEffect(() => {
      mounted();
    }, []);
    return null;
  }
  const view = (name: string, editing = false) => (
    <SplitFrame navigation={{} as never} route={{ key: name, name }}>
      <Navigator editing={editing} />
    </SplitFrame>
  );
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(view('MainTabs'));
  });
  const inbox = () => renderer.root.findByType('SplitInbox' as never).props;
  expect(width).toBe(528);
  expect(compact).toBe(true);
  act(() => renderer.update(view('Channel')));
  act(() => inbox().onToggle());
  expect(width).toBe(752);
  expect(compact).toBe(true);
  act(() => renderer.update(view('Channel', true)));
  expect(width).toBeNull();
  layout.pane = 0;
  act(() => renderer.update(view('Channel')));
  expect(width).toBeNull();
  layout.gap = 16;
  layout.pane = 392;
  act(() => renderer.update(view('Post')));
  expect(inbox().width).toBe(392);
  expect(width).toBe(400);
  act(() => renderer.update(view('FeatureFlags')));
  expect(width).toBeNull();
  layout.mode = 'off';
  act(() => renderer.update(view('MainTabs')));
  expect(width).toBeNull();
  expect(compact).toBe(false);
  expect(mounted).toHaveBeenCalledTimes(1);
  act(() => renderer.unmount());
});
