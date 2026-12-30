import type * as db from '@tloncorp/shared/db';
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../test/sheetTestUtils';
import { ThreadPane } from './ThreadPane';

const state = vi.hoisted(() => ({
  pending: false,
  error: false,
  rows: [] as db.Post[],
  read: vi.fn(),
}));

vi.mock('@tloncorp/shared/store', () => ({
  usePostsByIds: (ids: string[], options: { partial: boolean }) => {
    state.read(ids, options);
    return {
      data: state.rows.filter((row) => ids.includes(row.id)),
      isPending: state.pending,
      isError: state.error,
    };
  },
}));
vi.mock('react-native', () => ({
  SectionList: ({
    renderItem,
    sections,
    ...props
  }: {
    renderItem: (info: { item: unknown }) => React.ReactElement;
    sections: { data: unknown[] }[];
  }) =>
    React.createElement(
      'List',
      props,
      renderItem({ item: sections[0].data[0] })
    ),
  Pressable: 'Pressable',
}));
vi.mock('tamagui', () => ({ XStack: 'XStack', YStack: 'YStack' }));
vi.mock('@tloncorp/ui', () => ({
  Text: 'Text',
  Icon: 'Icon',
  Pressable: 'Pressable',
}));
vi.mock('../../ui/components/Avatar', () => ({
  ContactAvatar: 'ContactAvatar',
}));
vi.mock('../../ui/components/ContactNameV2', () => ({
  useContactName: () => '',
}));
vi.mock('../../ui/components/ListItem', () => ({ ListItem: { Time: 'Time' } }));
vi.mock('../../ui/contexts/appDataContext', () => ({
  useContactIndex: () => null,
  useCurrentUserId: () => '~zod',
}));

setupReactTestEnvironment();

const onPress = vi.fn();
const drag = vi.fn();
let renderer: ReactTestRenderer;
const view = () => (
  <ThreadPane
    channelId="~mar"
    onPress={onPress}
    sections={[
      {
        key: 'past',
        title: 'Past threads',
        data: [{ id: 'test', unreadCount: null }],
      },
    ]}
    onEndReached={vi.fn()}
    onScrollBeginDrag={drag}
    footer={null}
  />
);
const row = () => renderer.root.findByType('Pressable' as never).props;
const at = (pageY: number, pageX = 50) => ({ nativeEvent: { pageX, pageY } });
beforeEach(() => {
  state.rows = [
    {
      id: 'test',
      type: 'chat',
      authorId: '~mar',
      channelId: '~mar',
      textContent: 'Original',
      replyCount: 2,
    } as db.Post,
  ];
  act(() => {
    renderer = create(view());
  });
});
afterEach(() => {
  act(() => renderer.unmount());
  vi.clearAllMocks();
});

it('does not turn a drag, cancelled touch or edge swipe into a tap', () => {
  row().onTouchStart(at(50));
  row().onTouchMove(at(20));
  row().onPress(at(50));
  row().onTouchStart(at(50));
  row().onPress(at(40));
  row().onTouchStart(at(50));
  row().onTouchCancel();
  row().onPress(at(50));
  row().onTouchStart(at(50));
  renderer.root.findByType('List' as never).props.onScrollBeginDrag();
  row().onPress(at(50));
  expect(drag).toHaveBeenCalledTimes(3);
  expect(onPress).not.toHaveBeenCalled();
  row().onTouchStart(at(50));
  row().onPress(at(53));
  expect(onPress).toHaveBeenCalledWith(state.rows[0]);
});

it('supports accessibility activation and uses live edits and hides', () => {
  state.rows = [{ ...state.rows[0], textContent: 'Edited' }];
  act(() => renderer.update(view()));
  row().onPress({ nativeEvent: {} });
  expect(onPress).toHaveBeenCalledWith(state.rows[0]);
  state.rows = [];
  act(() => renderer.update(view()));
  expect(renderer.root.findAllByType('Pressable' as never)).toHaveLength(0);
});
