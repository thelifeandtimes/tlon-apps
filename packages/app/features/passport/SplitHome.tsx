import { useIsFocused } from '@react-navigation/native';
import { useCurrentChats } from '@tloncorp/shared/store';
import { LoadingSpinner, Pressable, Text } from '@tloncorp/ui';
import { memo, useCallback, useMemo } from 'react';
import { SectionList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, XStack, YStack } from 'tamagui';

import { useScrollToTabTop } from '../../hooks/useScrollToTabTop';
import { useFloatingHeaderHeight } from '../../navigation/useFloatingHeaderHeight';
import { ListItem } from '../../ui/components/ListItem';
import { ScreenHeader } from '../../ui/components/ScreenHeader';
import { UnreadDot } from '../../ui/components/UnreadDot';
import { useScreenScrollProps } from '../../ui/components/useScreenScrollProps';
import { useChannelTitle, useGroupTitle } from '../../ui/utils/channelUtils';
import { type HomeChannel, homeSections } from './destinations';
import { useSplitShortcut } from './useSplitShortcut';
import { useAndroidTextKey } from './windowLayout';

/** Home is a channel index. Only the bell mounts the notification feed. */
export function SplitHome() {
  const focused = useIsFocused();
  const { data, isPending, isError, refetch } = useCurrentChats({
    enabled: focused,
  });
  const sections = useMemo(() => homeSections(data), [data]);
  const select = useSplitShortcut();
  const scrollRef = useScrollToTabTop<SectionList<HomeChannel>>();
  const { right, bottom } = useSafeAreaInsets();
  useScreenScrollProps();
  const clearance = useFloatingHeaderHeight();
  const renderItem = useCallback(
    ({ item }: { item: HomeChannel }) => (
      <HomeRow chat={item} onPress={select} />
    ),
    [select]
  );
  return (
    <View
      testID="SplitHome"
      flex={1}
      backgroundColor="$background"
      paddingTop={clearance}
      paddingRight={right}
    >
      <ScreenHeader title="Home" placement="navigation" />
      <SectionList
        ref={scrollRef}
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{
          paddingHorizontal: 12,
          paddingBottom: bottom + 16,
        }}
        renderSectionHeader={({ section }) => (
          <Text
            accessibilityRole="header"
            size="$label/m"
            color="$secondaryText"
            paddingTop="$l"
            paddingHorizontal="$m"
            paddingBottom="$s"
          >
            {section.title}
          </Text>
        )}
        renderItem={renderItem}
        ListEmptyComponent={
          <YStack padding="$2xl" alignItems="center">
            {isPending ? (
              <LoadingSpinner />
            ) : isError ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void refetch()}
                minHeight={48}
                justifyContent="center"
              >
                <Text size="$label/l" color="$positiveActionText">
                  Retry loading chats
                </Text>
              </Pressable>
            ) : (
              <Text size="$label/l" color="$secondaryText">
                No recent conversations
              </Text>
            )}
          </YStack>
        }
      />
    </View>
  );
}

export const HomeRow = memo(function HomeRow({
  chat,
  onPress,
}: {
  chat: HomeChannel;
  onPress: (chat: HomeChannel) => void;
}) {
  const { channel, unreadCount } = chat;
  const group = useGroupTitle(channel.group);
  const title = useChannelTitle(channel) || channel.id;
  const notify = !!channel.unread?.notify;
  const unread = unreadCount > 0 || notify;
  const textKey = useAndroidTextKey();
  return (
    <Pressable
      testID={`HomeChat-${channel.id}`}
      accessibilityRole="button"
      onPress={() => onPress(chat)}
      minHeight={60}
      flexDirection="row"
      alignItems="center"
      gap="$m"
      borderRadius="$l"
      padding="$m"
      marginBottom="$xs"
      backgroundColor={unread ? '$secondaryBackground' : undefined}
      pressStyle={{ opacity: 0.65 }}
    >
      {/* Lots of workspaces have a General channel. When it lacks its
          own icon, use the workspace image or initial to distinguish it. */}
      {channel.group && !channel.iconImage ? (
        <ListItem.GroupIcon model={channel.group} size="$3xl" />
      ) : (
        <ListItem.ChannelIcon model={channel} size="$3xl" />
      )}
      <YStack flex={1} minWidth={0} key={textKey} gap="$s">
        <XStack alignItems="center" gap="$s">
          <XStack flex={1} minWidth={0} alignItems="center">
            {group && group !== title && (
              <>
                <Text
                  size="$label/l"
                  numberOfLines={1}
                  maxWidth="50%"
                  fontWeight={unread ? '600' : '400'}
                >
                  {group}
                </Text>
                <Text size="$label/l" color="$secondaryText">
                  {' · '}
                </Text>
              </>
            )}
            <Text
              size="$label/l"
              numberOfLines={1}
              minWidth={0}
              flexShrink={1}
              fontWeight={unread ? '600' : '400'}
            >
              {title}
            </Text>
          </XStack>
          <ListItem.Time time={channel.lastPostAt} />
        </XStack>
        <XStack alignItems="center" gap="$s">
          <View flex={1} minWidth={0}>
            {channel.lastPost && !channel.lastPost.isDeleted ? (
              <ListItem.PostPreview
                post={channel.lastPost}
                showAuthor={channel.type !== 'dm'}
                chat
              />
            ) : (
              <ListItem.ChatSubtitle>New activity</ListItem.ChatSubtitle>
            )}
          </View>
          {unreadCount > 0 ? (
            <ListItem.Count notified={notify} count={unreadCount} />
          ) : notify ? (
            <UnreadDot />
          ) : null}
        </XStack>
      </YStack>
    </Pressable>
  );
});
