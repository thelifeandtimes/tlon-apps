import type * as db from '@tloncorp/shared/db';

import { isHomeChat } from '../../hooks/chatListFilters';
import { isVisibleChannelPost } from '../../ui/components/Channel/postVisibility';

/** Invites still go through the confirmation flows on Workspaces. */
export function chatDestinations(chats?: db.GroupedChats | null) {
  if (!chats) return [];
  return [...chats.pinned, ...chats.unpinned].filter(
    (chat) =>
      !chat.isPending &&
      !(chat.type === 'channel' && chat.channel.isDmInvite) &&
      isHomeChat(chat)
  );
}

/** A pinned subchannel is more specific than its workspace. */
export function selectedChatId(chats: db.Chat[], channel: db.Channel) {
  return chats.some((chat) => chat.id === channel.id)
    ? channel.id
    : channel.groupId;
}

export const THREAD_PAGE_LIMIT = 32;

// The page supplies IDs, never preview text. Only per-post queries are
// refreshed when a message is edited, hidden, or gets another reply. Bound
// the number of watchers even if the reader has paged back a long way.
export function threadCandidateIds(posts: db.Post[] | null, channelId: string) {
  const ids = new Set<string>();
  for (const post of posts ?? []) {
    if (
      post.channelId === channelId &&
      post.type === 'chat' &&
      !post.parentId &&
      !post.isSequenceStub &&
      (!post.deliveryStatus || post.deliveryStatus === 'sent')
    ) {
      ids.add(post.id);
      if (ids.size === THREAD_PAGE_LIMIT) break;
    }
  }
  return Array.from(ids);
}

/** A restored route or a deep link need not have a valid local page. */
export function readerThreadPage(
  value: unknown,
  postId: string
): string[] | undefined {
  return Array.isArray(value) &&
    value.length <= THREAD_PAGE_LIMIT &&
    value.includes(postId) &&
    value.every((id) => typeof id === 'string' && id.length > 0) &&
    new Set(value).size === value.length
    ? value
    : undefined;
}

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
