import type * as db from '@tloncorp/shared/db';
import { describe, expect, it } from 'vitest';

import {
  chatDestinations,
  homeSections,
  readerThreadPage,
  selectedChatId,
  threadCandidateIds,
  threadDestinations,
} from './destinations';

const group = { type: 'group', id: '~zod/work', group: {} } as db.Chat;
const channel = {
  id: 'chat/~zod/work',
  type: 'chat',
  groupId: group.id,
} as db.Channel;
const chat = { type: 'channel', id: channel.id, channel } as db.Chat;
const dm = { type: 'channel', id: '~nec', channel: { type: 'dm' } } as db.Chat;

describe('chat shortcuts', () => {
  it('keeps pinned order, skips pending invites and unpinned subchannels', () => {
    const pinned = { ...chat, pin: { itemId: 'work' } } as db.Chat;
    expect(
      chatDestinations({
        pinned: [
          pinned,
          group,
          { ...dm, channel: { type: 'dm', isDmInvite: true } } as db.Chat,
        ],
        unpinned: [chat, dm, { ...group, isPending: true }],
        pending: [group],
      })
    ).toEqual([pinned, group, dm]);
  });

  it('highlights one row when a subchannel and its group are both pinned', () => {
    expect(selectedChatId([chat, group], channel)).toBe(chat.id);
    expect(selectedChatId([group], channel)).toBe(group.id);
  });
});

describe('Split Home', () => {
  const room = (
    id: string,
    time: number,
    unreadCount = 0,
    overrides: Partial<db.Channel> = {}
  ) =>
    ({
      id,
      type: 'channel',
      timestamp: time,
      unreadCount,
      channel: {
        ...channel,
        id,
        lastPostAt: time,
        currentUserIsMember: true,
        group: { id: group.id, currentUserIsMember: true },
        ...overrides,
      },
    }) as db.Chat;

  it('links straight to unread siblings, ignoring group rollups and pinned order', () => {
    const older = room('first', 1, 2);
    const newer = room('second', 3, 5);
    const read = room('third', 4);
    const direct = room('~nec', 2, 0, {
      type: 'dm',
      group: null,
      groupId: null,
    });
    expect(
      homeSections({
        pinned: [group, older, direct],
        unpinned: [read, newer],
        pending: [],
      })
    ).toEqual([
      { title: 'Unread', data: [newer, older] },
      { title: 'Recent activity', data: [read, direct] },
    ]);
  });

  it('skips invites and stale or unavailable channels even with unread counts', () => {
    const excluded = [
      { ...room('pending', 8, 2), isPending: true },
      room('~nec', 7, 1, { type: 'dm', isDmInvite: true }),
      room('unjoined', 6, 2, { currentUserIsMember: false }),
      room('lost-group', 5, 3, { group: null }),
      room('invite', 4, 2, {
        group: { currentUserIsMember: true, haveInvite: true } as db.Group,
      }),
      room('preview', 3, 2, { isPendingChannel: true }),
      room('empty', 0),
    ];
    expect(
      homeSections({
        pinned: excluded,
        pending: [room('waiting', 5)],
        unpinned: [],
      })
    ).toEqual([]);
    expect(homeSections()).toEqual([]);
  });

  it('bounds recent conversations by post time and keeps notification-only channels unread', () => {
    const rows = Array.from({ length: 10 }, (_, i) => room(String(i), 10 - i));
    const old = { ...room('read yesterday', 1), timestamp: 100 };
    const dot = room('dot', 2, 0, {
      unread: { notify: true } as db.ChannelUnread,
    });
    expect(
      homeSections({ pinned: [old, dot], pending: [], unpinned: rows })
    ).toEqual([
      { title: 'Unread', data: [dot] },
      { title: 'Recent activity', data: rows.slice(0, 8) },
    ]);
  });
});

describe('threads alongside the conversation', () => {
  it('only restores a bounded thread index that contains the open post', () => {
    const ids = ['first', 'second'];
    expect(readerThreadPage(ids, 'second')).toBe(ids);
    for (const value of [
      null,
      'first',
      ['other'],
      ['first', 4],
      ['first', 'first'],
      ['first', ...Array.from({ length: 32 }, (_, i) => String(i))],
    ]) {
      expect(readerThreadPage(value, 'first')).toBeUndefined();
    }
  });

  const post = (overrides: Partial<db.Post> = {}) =>
    ({
      type: 'chat',
      channelId: channel.id,
      authorId: '~nec',
      sentAt: 2,
      ...overrides,
    }) as db.Post;
  const index = (posts: db.Post[], canReply = true) =>
    threadDestinations(posts, channel.id, '~zod', {
      contacts: { '~bud': { isBlocked: true } as db.Contact },
      canReply,
    });

  it('reserves the recent slots for visible authors and only offers existing threads to readers', () => {
    const active = post({ replyCount: 1 });
    const recent = post();
    const posts = [
      ...Array.from({ length: 9 }, () => post({ authorId: '~bud' })),
      post({ authorId: '~bud', replyCount: 3 }),
      recent,
      active,
    ];
    expect(index(posts)).toEqual({ active: [active], recent: [recent] });
    expect(index(posts, false)).toEqual({ active: [active], recent: [] });
  });

  it('watches at most 32 distinct roots in this channel, regardless of paging', () => {
    const posts = Array.from({ length: 1000 }, (_, i) =>
      post({ id: String(i) })
    );
    const ids = threadCandidateIds(
      [
        post({ id: 'wrong', channelId: 'other' }),
        post({ id: 'reply', parentId: '1' }),
        post({ id: 'local', deliveryStatus: 'pending' }),
        posts[0],
        ...posts,
      ],
      channel.id
    );
    expect(ids).toEqual(posts.slice(0, 32).map((p) => p.id));
  });

  it('orders threads by last activity and offers a bounded set of new topics', () => {
    const older = post({ replyCount: 3, sentAt: 1, replyTime: 4 });
    const newer = post({ replyCount: 1, replyTime: 3 });
    const messages = Array.from({ length: 12 }, (_, i) =>
      post({ id: String(i) })
    );
    expect(index([...messages, newer, older])).toEqual({
      active: [older, newer],
      recent: messages.slice(0, 8),
    });
  });

  it('never offers a stale channel, hidden, deleted, system or unsent post', () => {
    const excluded: Partial<db.Post>[] = [
      { channelId: 'other' },
      { isSequenceStub: true },
      { type: 'notice' },
      { parentId: 'thread' },
      { hidden: true },
      { isDeleted: true },
      { deliveryStatus: 'failed' },
      { deliveryStatus: 'pending' },
    ];
    expect(index(excluded.map(post))).toEqual({ active: [], recent: [] });
  });
});
