import type * as db from '@tloncorp/shared/db';
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../test/sheetTestUtils';
import { ProjectPanel } from './ProjectPanel';

vi.mock('@tloncorp/ui', () => ({
  Icon: 'Icon',
  Pressable: 'Pressable',
  Text: 'Text',
  LoadingSpinner: 'LoadingSpinner',
}));
vi.mock('react-native', () => ({
  StyleSheet: { create: (s: object) => s, hairlineWidth: 1 },
}));
vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ left: 12, right: 8, bottom: 16 }),
}));
vi.mock('tamagui', () => ({
  ScrollView: 'ScrollView',
  View: 'View',
  XStack: 'XStack',
  YStack: 'YStack',
}));
vi.mock('../../hooks/useProjectChannelMenu', () => ({
  useProjectChannelMenu: () => [],
}));
vi.mock('../utils', () => ({
  useGroupTitle: () => 'Studio',
  useChannelTitle: () => 'Updates',
  getChannelTypeIcon: () => 'Channel',
}));
vi.mock('./Badge', () => ({ Badge: 'Badge' }));
vi.mock('./GroupAvatar', () => ({ GroupAvatar: 'GroupAvatar' }));
vi.mock('./ListItem', () => ({ ListItem: { Count: 'Count' } }));
vi.mock('./HoldMenu', () => ({
  HoldMenu: ({ children }: { children: (f: () => void) => React.ReactNode }) =>
    children(vi.fn()),
}));
vi.mock('./ScreenHeader', () => ({
  ScreenHeader: 'ScreenHeader',
  ScreenHeaderPausedProvider: 'Provider',
}));
vi.mock('./SystemNotices', () => ({
  default: { ConnectedJoinRequestNotice: 'Notice' },
}));

setupReactTestEnvironment();

it('moves workspace actions out of the Split channel list and leaves the standard page intact', () => {
  const channel = {
    id: 'chat/~zod/news',
    type: 'chat',
    title: 'Updates',
  } as db.Channel;
  const props = {
    group: { id: '~zod/studio' } as db.Group,
    currentChannelId: channel.id,
    mainChat: channel,
    sections: [],
    available: [],
    canEditChannels: true,
    onPressBack: vi.fn(),
    onPressInfo: vi.fn(),
    onPressAdd: vi.fn(),
    onPressChannel: vi.fn(),
    onPressEditChannels: vi.fn(),
    onPressJoin: vi.fn(),
    onPressSearch: vi.fn(),
    onPressActivity: vi.fn(),
    onPressJoinRequests: vi.fn(),
  };
  let tree!: ReactTestRenderer;
  act(() => {
    tree = create(<ProjectPanel {...props} sidebar="native" />);
  });
  const buttons = () =>
    tree.root
      .findAllByType('Pressable' as never)
      .map((item) => item.props.testID);
  const actions = () =>
    tree.root.findByType('ScreenHeader' as never).props.rightActions;
  expect(buttons()).toEqual([
    'ProjectPanelEditChannels',
    'CloseChannelSidebar',
    'ProjectPanelChannel-Updates',
    'ProjectPanelAddChannel',
  ]);
  expect(actions()).toMatchObject([
    { icon: 'Search', onPress: props.onPressSearch },
    { icon: 'Notifications', onPress: props.onPressActivity },
  ]);
  act(() =>
    tree.root.findByProps({ testID: 'CloseChannelSidebar' }).props.onPress()
  );
  expect(props.onPressBack).toHaveBeenCalledOnce();
  act(() =>
    tree.update(
      <ProjectPanel {...props} sidebar="inline" canEditChannels={false} />
    )
  );
  expect(tree.root.findByType('ScreenHeader' as never).props).toMatchObject({
    backAction: undefined,
    titleIcon: undefined,
    useHorizontalTitleLayout: true,
  });
  expect(buttons()).toEqual([
    'CloseChannelSidebar',
    'ProjectPanelChannel-Updates',
  ]);
  act(() => tree.update(<ProjectPanel {...props} />));
  expect(buttons()).toEqual([
    'ProjectPanelSearch',
    'ProjectPanelActivity',
    'ProjectPanelChannel-Home',
    'ProjectPanelAddChannel',
  ]);
  expect(actions()).toMatchObject([
    { icon: 'EditList', onPress: props.onPressEditChannels },
  ]);
  act(() => tree.unmount());
});
