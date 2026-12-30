import type * as db from '@tloncorp/shared/db';
import * as logic from '@tloncorp/shared/logic';
import { useMemo, useRef } from 'react';

import type { ChannelProject } from '../ui/components/Channel/ProjectPinsBar';
import { useOpenUniversalSearch } from '../navigation/utils';
import { useProjectMainChat } from './useProjectWorkspace';

/** A channel's workspace, or undefined when it isn't in one. */
export function useChannelProject({
  channel,
  group,
  split,
  onPressPanel,
  onPressPin,
  onPressAddChannel,
}: {
  channel: db.Channel | null | undefined;
  group: db.Group | null | undefined;
  split: boolean;
  /** Absent where there is no side panel. */
  onPressPanel?: () => void;
  onPressPin: ChannelProject['onPressPin'];
  onPressAddChannel?: () => void;
}): ChannelProject | undefined {
  const mainChat = useProjectMainChat(group);
  const openSearch = useOpenUniversalSearch();
  const channelId = channel?.id;
  // Picked once the group is known, so the bar holds still while it is read.
  const autoPins = useRef<{ channelId: string; ids: string[] } | null>(null);
  if (
    channelId &&
    group?.channels?.length &&
    autoPins.current?.channelId !== channelId
  ) {
    autoPins.current = {
      channelId,
      ids: logic.getProjectAutoPins(group, Date.now()),
    };
  }
  const autoPinIds = autoPins.current?.ids;

  return useMemo(() => {
    if (!group || !channelId || channel?.groupId !== group.id) {
      return undefined;
    }
    const isMainChat = channelId === mainChat?.id;
    const barChannels =
      isMainChat || split
        ? logic.getProjectBarChannels(group, autoPinIds ?? [])
        : [];
    // On a sibling channel, keep a way back to the main chat at the
    // start. The menu still acts on the canonical pins, in their order.
    const headerChannels = split
      ? (mainChat && !isMainChat
          ? [mainChat, ...barChannels]
          : barChannels
        ).filter((pin) => pin.id !== channelId)
      : undefined;
    return {
      group,
      isMainChat,
      barChannels,
      headerChannels,
      panel: onPressPanel
        ? {
            onPress: onPressPanel,
            onSearch: split
              ? () => openSearch({ groupId: group.id })
              : undefined,
            unreads: logic.getProjectUnreads(group, [
              channelId,
              // Pins carry their own dots.
              ...(headerChannels ?? barChannels).map((pin) => pin.id),
            ]),
          }
        : undefined,
      onPressPin,
      onPressAddChannel,
    };
  }, [
    autoPinIds,
    channel?.groupId,
    channelId,
    group,
    mainChat,
    openSearch,
    split,
    onPressAddChannel,
    onPressPanel,
    onPressPin,
  ]);
}
