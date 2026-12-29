import { isGroupChannelId } from '@tloncorp/api/client';
import type * as db from '@tloncorp/shared/db';
import {
  syncThreadPosts,
  useChannelThreadStatus,
  useChannelThreadPage,
} from '@tloncorp/shared/store';
import { MODAL_ORIENTATIONS, Pressable, Text } from '@tloncorp/ui';
import { useMemo, useState } from 'react';
import { Modal, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { SlideInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { THREAD_PAGE_LIMIT } from './destinations';
import { ThreadPane } from './ThreadPane';

const enter = SlideInRight.duration(210);

type Props = {
  channelId: string;
  hostUserId?: string | null;
  selectedId?: string;
  chatWidth: number;
  onPress: (post: db.Post) => void;
  onClose: () => void;
};

/** Mounted only on demand. Cover the right edge without resizing the
 * conversation, its composer or the inbox underneath. */
export function ThreadDrawer({
  channelId,
  hostUserId,
  selectedId,
  chatWidth,
  onPress,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [offset, setOffset] = useState(0);
  const { data: status } = useChannelThreadStatus(channelId);
  const missing = offset === 0 ? status?.missing : undefined;
  const { data, isError, refetch } = useChannelThreadPage(
    channelId,
    offset,
    THREAD_PAGE_LIMIT
  );
  const ids = useMemo(() => data?.threads.map((t) => t.id) ?? [], [data]);
  const unreadCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { id, unreadCount } of data?.threads ?? []) {
      if (unreadCount != null) counts.set(id, unreadCount);
    }
    return counts;
  }, [data]);
  const drawerWidth = Math.min(380, chatWidth, Math.max(280, width - 48));
  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={MODAL_ORIENTATIONS}
      onRequestClose={onClose}
    >
      <YStack flex={1} backgroundColor="$mediaScrim" alignItems="flex-end">
        <Pressable
          position="absolute"
          inset={0}
          accessibilityRole="button"
          accessibilityLabel="Dismiss threads"
          onPress={onClose}
        />
        <Animated.View
          entering={enter}
          style={{ flex: 1, width: drawerWidth + insets.right }}
        >
          <YStack
            accessibilityViewIsModal
            onAccessibilityEscape={onClose}
            testID="ThreadDrawer"
            flex={1}
            backgroundColor="$background"
            paddingTop={insets.top}
            paddingRight={insets.right}
            paddingBottom={insets.bottom}
          >
            <XStack
              alignItems="center"
              paddingLeft="$l"
              borderBottomWidth={StyleSheet.hairlineWidth}
              borderColor="$border"
            >
              <Text
                accessibilityRole="header"
                size="$label/l"
                fontWeight="600"
                flex={1}
              >
                Threads
              </Text>
              <DrawerButton label="Done" onPress={onClose} />
            </XStack>
            {!!missing?.length && (
              <MissingThreads channelId={channelId} ids={missing} />
            )}
            {data ? (
              missing?.length && !ids.length ? null : (
                <ThreadPane
                  key={offset}
                  channelId={channelId}
                  hostUserId={hostUserId}
                  selectedId={selectedId}
                  canReply={false}
                  postIds={ids}
                  unreadCounts={unreadCounts}
                  onPress={onPress}
                />
              )
            ) : isError ? (
              <DrawerButton
                label="Retry loading threads"
                onPress={() => void refetch()}
              />
            ) : (
              <Text size="$label/m" padding="$l" color="$secondaryText">
                Loading threads…
              </Text>
            )}
            {(offset > 0 || data?.hasMore) && (
              <XStack
                justifyContent="space-between"
                borderTopWidth={StyleSheet.hairlineWidth}
                borderColor="$border"
              >
                {offset > 0 && (
                  <DrawerButton
                    label="Previous"
                    onPress={() => setOffset(offset - THREAD_PAGE_LIMIT)}
                  />
                )}
                {data?.hasMore && (
                  <DrawerButton
                    label="Next"
                    onPress={() => setOffset(offset + THREAD_PAGE_LIMIT)}
                  />
                )}
              </XStack>
            )}
          </YStack>
        </Animated.View>
      </YStack>
    </Modal>
  );
}

function MissingThreads({
  channelId,
  ids,
}: {
  channelId: string;
  ids: string[];
}) {
  const [state, setState] = useState<'ready' | 'loading' | 'error'>('ready');
  const load = async () => {
    if (state === 'loading') return;
    setState('loading');
    // Group lookups use the nest and parent ID. DM lookups require the
    // author's identity, which the thread unread index does not supply.
    const results = await Promise.allSettled(
      ids.slice(0, 4).map((postId) =>
        syncThreadPosts({
          channelId,
          postId,
          authorId: '',
          trigger: 'missing_parent',
        })
      )
    );
    setState(results.some((r) => r.status === 'rejected') ? 'error' : 'ready');
  };
  return (
    <YStack backgroundColor="$secondaryBackground" paddingTop="$m">
      <Text
        paddingHorizontal="$l"
        paddingBottom="$s"
        size="$label/m"
        color="$secondaryText"
      >
        {state === 'error'
          ? 'Couldn’t load some older threads. Check your connection and try again.'
          : 'Some older threads with new activity haven’t synced to this device.'}
      </Text>
      {isGroupChannelId(channelId) && (
        <DrawerButton
          label={
            state === 'loading'
              ? 'Loading…'
              : state === 'error'
                ? 'Try again'
                : 'Load older threads'
          }
          onPress={load}
        />
      )}
    </YStack>
  );
}

function DrawerButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      minHeight={48}
      paddingHorizontal="$l"
      justifyContent="center"
    >
      <Text size="$label/l" color="$positiveActionText">
        {label}
      </Text>
    </Pressable>
  );
}
