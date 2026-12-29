import type * as db from '@tloncorp/shared/db';
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../test/sheetTestUtils';
import { ThreadPane } from './ThreadPane';

const state = vi.hoisted(() => ({
  focused: true,
  pending: false,
  error: false,
  rows: [] as db.Post[],
  read: vi.fn(),
}));

vi.mock('@react-navigation/native', () => ({
  useIsFocused: () => state.focused,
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
  expect(state.read).toHaveBeenLastCalledWith(page, { partial: true });
  expect(sections()).toEqual([{ title: 'Start a thread', data: [original] }]);
  state.pending = true;
  act(() =>
    renderer.update(
      <ThreadPane
        channelId="~mar"
        postIds={['new', ...page]}
        canReply
        onPress={vi.fn()}
      />
    )
  );
  expect(sections()).toEqual([{ title: 'Start a thread', data: [original] }]);
  state.pending = false;
  state.rows = [{ ...original, replyCount: 2, textContent: 'edited' }];
  act(() => renderer.update(view()));
  expect(sections()).toEqual([{ title: 'Active threads', data: state.rows }]);
  state.rows = [];
  act(() => renderer.update(view()));
  expect(sections()).toEqual([]);
  const empty = () =>
    renderer.root.findByType('SectionList' as never).props.ListEmptyComponent;
  state.pending = true;
  act(() => renderer.update(view()));
  expect(empty().props.children).toBe('Loading discussions…');
  state.pending = false;
  state.error = true;
  act(() => renderer.update(view()));
  expect(empty().props.children).toContain('Couldn’t load');
  state.error = false;
  state.focused = false;
  act(() => renderer.update(view()));
  expect(state.read).toHaveBeenLastCalledWith([], { partial: true });
  act(() => renderer.unmount());
  state.focused = true;
});

it('separates new replies from history without offering empty threads in the drawer', () => {
  const post = { type: 'chat', channelId: '~mar', authorId: '~bud' } as db.Post;
  state.rows = [
    { ...post, id: 'unread', replyCount: 0 },
    { ...post, id: 'old', replyCount: 4 },
    { ...post, id: 'no-replies', replyCount: 0 },
    { ...post, id: 'hidden', hidden: true, replyCount: 1 },
    { ...post, id: 'reaction', replyCount: 0 },
  ];
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(
      <ThreadPane
        channelId="~mar"
        postIds={state.rows.map((p) => p.id)}
        canReply={false}
        unreadCounts={
          new Map([
            ['unread', 2],
            ['hidden', 1],
            ['reaction', 0],
          ])
        }
        onPress={vi.fn()}
      />
    );
  });
  expect(
    renderer.root.findByType('SectionList' as never).props.sections
  ).toEqual([
    { title: 'Unread threads', data: [state.rows[0], state.rows[4]] },
    { title: 'Past threads', data: [state.rows[1]] },
  ]);
  act(() => renderer.unmount());
});
