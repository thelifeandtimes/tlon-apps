import type * as db from '@tloncorp/shared/db';
import { describe, expect, it } from 'vitest';

import { homeSections, threadSections, isThreadVisible } from './destinations';

const group = { type: 'group', id: '~zod/work', group: {} } as db.Chat;
const channel = {
  id: 'chat/~zod/work',
  type: 'chat',
  groupId: group.id,
} as db.Channel;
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

describe('thread history', () => {
  it('keeps the live index order across pages and ignores duplicate parents', () => {
    const unread = { id: 'one', unreadCount: 0 };
    const past = { id: 'two', unreadCount: null };
    const older = { id: 'three', unreadCount: null };
    const sections = threadSections([
      { threads: [unread, past] },
      { threads: [past, older] },
    ]);
    expect(sections.map((s) => s.data)).toEqual([[unread], [past, older]]);
    expect(threadSections([{ threads: [past] }]).map((s) => s.key)).toEqual([
      'past',
    ]);
    expect(threadSections([])).toEqual([]);
  });

  it('never offers a stale channel, hidden, blocked, system or unsent post', () => {
    const visible = (overrides: Partial<db.Post>) =>
      isThreadVisible(
        {
          type: 'chat',
          channelId: channel.id,
          authorId: '~nec',
          ...overrides,
        } as db.Post,
        channel.id,
        '~zod',
        { '~bud': { isBlocked: true } as db.Contact }
      );
    expect(visible({})).toBe(true);
    expect(visible({ authorId: '~bud' })).toBe(false);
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
    expect(excluded.some(visible)).toBe(false);
  });
});
