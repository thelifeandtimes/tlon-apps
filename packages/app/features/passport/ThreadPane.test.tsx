import type * as db from '@tloncorp/shared/db';
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../test/sheetTestUtils';
import { ThreadPane } from './ThreadPane';

const state = vi.hoisted(() => ({
  focused: true,
  rows: [] as db.Post[],
  read: vi.fn(),
}));

vi.mock('@react-navigation/native', () => ({
  useIsFocused: () => state.focused,
}));
vi.mock('@tloncorp/shared/store', () => ({
  usePostsByIds: (ids: string[]) => {
    state.read(ids);
    return { data: state.rows.filter((row) => ids.includes(row.id)) };
  },
}));
vi.mock('react-native', () => ({ SectionList: 'SectionList' }));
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

it('follows replies, edits and hides without copying stale text from a loaded page', () => {
  const original = {
    id: 'test',
    type: 'chat',
    authorId: '~mar',
    channelId: '~mar',
    textContent: 'original',
  } as db.Post;
  const page = [original.id];
  const view = () => (
    <ThreadPane channelId="~mar" postIds={page} canReply onPress={vi.fn()} />
  );
  let renderer!: ReactTestRenderer;
  const sections = () =>
    renderer.root.findByType('SectionList' as never).props.sections;
  state.rows = [original];
  act(() => {
    renderer = create(view());
  });
  expect(sections()).toEqual([{ title: 'Start a thread', data: [original] }]);
  state.rows = [{ ...original, replyCount: 2, textContent: 'edited' }];
  act(() => renderer.update(view()));
  expect(sections()).toEqual([{ title: 'Active threads', data: state.rows }]);
  state.rows = [];
  act(() => renderer.update(view()));
  expect(sections()).toEqual([]);
  state.focused = false;
  act(() => renderer.update(view()));
  expect(state.read).toHaveBeenLastCalledWith([]);
  act(() => renderer.unmount());
});
