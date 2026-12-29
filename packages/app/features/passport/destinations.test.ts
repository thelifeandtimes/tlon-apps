import type * as db from '@tloncorp/shared/db';
import { describe, expect, it } from 'vitest';

import {
  chatDestinations,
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
