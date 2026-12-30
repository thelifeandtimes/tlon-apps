import type * as db from '@tloncorp/shared/db';

import { isVisibleChannelPost } from '../../ui/components/Channel/postVisibility';

export type HomeChannel = Extract<db.Chat, { type: 'channel' }>;

/** Unlike the workspace list, Home links directly to each active channel.
 * The current-chats query already includes readable, unpinned siblings. */
export function homeSections(chats?: db.GroupedChats | null) {
  if (!chats) return [];
  const unread: HomeChannel[] = [];
  const recent: HomeChannel[] = [];
  for (const chat of [...chats.pinned, ...chats.unpinned]) {
    if (chat.type !== 'channel' || chat.isPending) continue;
    const { channel } = chat;
    if (channel.isPendingChannel || channel.isDmInvite) continue;
    if (channel.type !== 'dm' && channel.type !== 'groupDm') {
      const group = channel.group;
      if (
        !channel.currentUserIsMember ||
        !group?.currentUserIsMember ||
        group.haveInvite ||
        group.joinStatus
      ) {
        continue;
      }
    }
    if (chat.unreadCount > 0 || channel.unread?.notify) {
      unread.push(chat);
    } else if (channel.lastPostAt) {
      recent.push(chat);
    }
  }
  // A read receipt can be newer than the last message. Don't let it move
  // an old, just-cleared channel to the top of Recent activity.
  unread.sort((a, b) => b.timestamp - a.timestamp);
  recent.sort(
    (a, b) => (b.channel.lastPostAt ?? 0) - (a.channel.lastPostAt ?? 0)
  );
  return [
    { title: 'Unread', data: unread },
    { title: 'Recent activity', data: recent.slice(0, 8) },
  ].filter(({ data }) => data.length > 0);
}

export const THREAD_PAGE_LIMIT = 32;

export type ThreadEntry = { id: string; unreadCount: number | null };

export function threadSections(pages: { threads: ThreadEntry[] }[]) {
  const unread: ThreadEntry[] = [];
  const past: ThreadEntry[] = [];
  const seen = new Set<string>();
  for (const page of pages) {
    for (const thread of page.threads) {
      if (seen.has(thread.id)) continue;
      seen.add(thread.id);
      (thread.unreadCount === null ? past : unread).push(thread);
    }
  }
  return [
    { key: 'unread', title: 'Unread threads', data: unread },
    { key: 'past', title: 'Past threads', data: past },
  ].filter((section) => section.data.length > 0);
}

// Recheck the live post because it can change while its index is refreshing.
export function isThreadVisible(
  post: db.Post,
  channelId: string,
  currentUserId: string,
  contacts: Record<string, db.Contact> | null,
  hostUserId?: string | null
) {
  return (
    post.channelId === channelId &&
    post.type === 'chat' &&
    !post.parentId &&
    !post.isDeleted &&
    !post.isSequenceStub &&
    !post.hidden &&
    !contacts?.[post.authorId]?.isBlocked &&
    (!post.deliveryStatus || post.deliveryStatus === 'sent') &&
    isVisibleChannelPost(post, currentUserId, channelId, hostUserId)
  );
}
