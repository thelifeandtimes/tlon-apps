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

export function threadDestinations(
  posts: db.Post[] | null,
  channelId: string,
  currentUserId: string,
  {
    contacts,
    canReply,
    hostUserId,
    unreadCounts,
  }: {
    contacts: Record<string, db.Contact> | null;
    canReply: boolean;
    hostUserId?: string | null;
    unreadCounts?: ReadonlyMap<string, number>;
  }
) {
  const active: db.Post[] = [];
  const recent: db.Post[] = [];
  for (const post of posts ?? []) {
    if (
      post.channelId !== channelId ||
      post.type !== 'chat' ||
      post.parentId ||
      post.isDeleted ||
      post.isSequenceStub ||
      post.hidden ||
      contacts?.[post.authorId]?.isBlocked ||
      (post.deliveryStatus && post.deliveryStatus !== 'sent') ||
      !isVisibleChannelPost(post, currentUserId, channelId, hostUserId)
    )
      continue;
    if (post.replyCount || unreadCounts?.has(post.id)) {
      active.push(post);
    } else if (canReply && recent.length < 8) {
      // Conversation pages arrive newest first.
      recent.push(post);
    }
  }
  active.sort((a, b) => (b.replyTime ?? b.sentAt) - (a.replyTime ?? a.sentAt));
  return { active, recent };
}
