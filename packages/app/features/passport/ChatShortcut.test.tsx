import type * as db from '@tloncorp/shared/db';
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../test/sheetTestUtils';
import { ChatShortcut } from './ChatShortcut';

const preview = vi.hoisted(() =>
  vi.fn(() => ({
    line: '3 messages in Planning',
    post: null,
    unreadCount: 1,
    notify: true,
  }))
);
vi.mock('../../hooks/useWorkspacePreview', () => ({
  useWorkspacePreview: preview,
}));
vi.mock('@tloncorp/ui', () => ({ Pressable: 'Pressable', Text: 'Text' }));
vi.mock('tamagui', () => ({
  View: 'View',
  XStack: 'XStack',
  YStack: 'YStack',
}));
vi.mock('../../ui/components/Badge', () => ({ Badge: 'Badge' }));
vi.mock('../../ui/components/UnreadDot', () => ({ UnreadDot: 'UnreadDot' }));
vi.mock('../../ui/components/ListItem', () => ({
  ListItem: {
    GroupIcon: 'GroupIcon',
    ChannelIcon: 'ChannelIcon',
    ChatSubtitle: 'Subtitle',
    PostPreview: 'PostPreview',
  },
}));
vi.mock('../../ui/utils/channelUtils', () => ({
  useChatTitle: () => 'Studio',
}));

setupReactTestEnvironment();

it('summarizes another channel as a workspace activity line and keeps the count in sync', () => {
  const chat = {
    type: 'group',
    id: '~zod/studio',
    unreadCount: 3,
    group: { lastPost: { textContent: 'raw cross-channel message' } },
  } as db.Chat;
  let renderer!: ReactTestRenderer;
  const press = vi.fn();
  act(() => {
    renderer = create(
      <ChatShortcut chat={chat} variant="row" onPress={press} />
    );
  });
  const button = renderer.root.findByType('Pressable' as never);
  expect(button.props.accessibilityLabel).toEqual('Studio, 1 unread');
  expect(renderer.root.findByType('Subtitle' as never).props.children).toEqual(
    '3 messages in Planning'
  );
  expect(renderer.root.findAllByType('PostPreview' as never)).toHaveLength(0);
  act(() => button.props.onPress());
  expect(press).toHaveBeenCalledWith(chat);
  act(() => renderer.unmount());
});

it('uses the direct message without watching any workspace', () => {
  preview.mockClear();
  const chat = {
    type: 'channel',
    id: '~bud',
    unreadCount: 2,
    channel: { type: 'dm' },
  } as db.Chat;
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(
      <ChatShortcut chat={chat} variant="icon" onPress={vi.fn()} />
    );
  });
  expect(preview).not.toHaveBeenCalled();
  expect(renderer.root.findByType('UnreadDot' as never)).toBeDefined();
  act(() => renderer.unmount());
});
