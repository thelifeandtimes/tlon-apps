import type * as db from '@tloncorp/shared/db';

import { isHomeChat } from '../../hooks/chatListFilters';
import { isVisibleChannelPost } from '../../ui/components/Channel/postVisibility';

/** Invites still go through the confirmation flows on Workspaces. */
export function chatDestinations(chats?: db.GroupedChats | null) {
  if (!chats) return [];
  return [...chats.pinned, ...chats.unpinned].filter(
    (chat) => !chat.isPending && isHomeChat(chat)
  );
}

/** A pinned subchannel is more specific than its workspace. */
export function selectedChatId(chats: db.Chat[], channel: db.Channel) {
  return chats.some((chat) => chat.id === channel.id)
    ? channel.id
    : channel.groupId;
}

// Derive the index from the loaded conversation, without opening other
// threads, marking them read, or starting a second paging subscription.
export function threadDestinations(
  posts: db.Post[] | null,
  channelId: string,
  currentUserId: string,
  {
    contacts,
    canReply,
    hostUserId,
  }: {
    contacts: Record<string, db.Contact> | null;
    canReply: boolean;
    hostUserId?: string | null;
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
    if (post.replyCount) {
      active.push(post);
    } else if (canReply && recent.length < 8) {
      // Conversation pages arrive newest first.
      recent.push(post);
    }
  }
  active.sort((a, b) => (b.replyTime ?? b.sentAt) - (a.replyTime ?? a.sentAt));
  return { active, recent };
}
