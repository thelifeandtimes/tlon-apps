import type * as db from '@tloncorp/shared/db';
import { Icon, Pressable, Text } from '@tloncorp/ui';
import { type ReactNode, useMemo } from 'react';
import { Platform, ScrollView, StyleSheet } from 'react-native';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { View, XStack, getTokenValue, useTheme } from 'tamagui';

import { useSplitShortcut } from '../../../features/passport/useSplitShortcut';
import { useProjectChannelMenu } from '../../../hooks/useProjectChannelMenu';
import { useConversationScrollToBottomControl } from '../../contexts/scroll';
import { getChannelTypeIcon, useChannelTitle } from '../../utils';
import {
  GlassSurface,
  GlassSurfaceGroup,
  supportsLiquidGlass,
} from '../GlassSurface';
import { HoldMenu } from '../HoldMenu';
import { composerPinsGap } from '../conversationInsets';
import { floatingChromeMetrics as metrics } from '../conversationScrollChrome';

/** What a channel needs to know about its workspace. */
export interface ChannelProject {
  group: db.Group | null | undefined;
  isMainChat: boolean;
  /** The main chat's bar: pins, then channels picked when it opened. */
  barChannels: db.Channel[];
  headerChannels?: db.Channel[];
  /** Absent where there is no side panel, as on desktop. */
  panel?: {
    onPress: () => void;
    /** In Split view the chat toolbar can search the whole workspace. */
    onSearch?: () => void;
    /** Unreads beyond the pins, which show their own. */
    unreads: 'notify' | 'quiet' | null;
  };
  onPressPin: (channel: db.Channel) => void;
  onPressAddChannel?: () => void;
}

export const HEADER_CHANNELS_HEIGHT = 48;

export function HeaderChannels({
  project,
  current,
}: {
  project: ChannelProject;
  current: string;
}) {
  const select = useSplitShortcut(current);
  return (
    <ProjectPinsBar
      header
      project={{
        ...project,
        onPressPin: (channel) =>
          select({ type: 'channel', id: channel.id, channel }),
      }}
    />
  );
}

/** Split view puts the channels in the header. The regular composer
 * yields to the keyboard and, on iOS, the scroll-to-bottom button. */
export function ProjectPinsBar({
  project,
  header = false,
}: {
  project: ChannelProject;
  header?: boolean;
}) {
  const { group, barChannels, onPressPin } = project;
  const channels = header ? (project.headerChannels ?? []) : barChannels;
  const barChannelIds = useMemo(
    () => barChannels.map((channel) => channel.id),
    [barChannels]
  );
  const keyboardVisible = useKeyboardState((state) => state.isVisible);
  const scrollControlVisible =
    useConversationScrollToBottomControl()?.visible ?? false;
  if (
    channels.length === 0 ||
    (!header &&
      (keyboardVisible || (supportsLiquidGlass() && scrollControlVisible)))
  ) {
    return null;
  }

  // UIKit already gives the scroll view priority. On Android the strip
  // and ProjectPanelDrawer can both move on the same swipe unless the
  // strip participates in the drawer's gesture arbitration.
  const Scroller =
    header && Platform.OS === 'android' ? GestureScrollView : ScrollView;
  return (
    <Scroller
      horizontal
      alwaysBounceHorizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={header ? styles.headerScroller : styles.scroller}
      contentContainerStyle={
        header ? styles.headerContent : styles.scrollContent
      }
      testID="ProjectPins"
    >
      <GlassSurfaceGroup spacing={metrics.rowGap} style={styles.row}>
        {channels.map((channel) => (
          <ProjectPin
            key={channel.id}
            channel={channel}
            group={group}
            barChannelIds={barChannelIds}
            onPress={onPressPin}
          />
        ))}
      </GlassSurfaceGroup>
    </Scroller>
  );
}

function ProjectPin({
  channel,
  group,
  barChannelIds,
  onPress,
}: {
  channel: db.Channel;
  group: db.Group | null | undefined;
  barChannelIds: readonly string[];
  onPress: (channel: db.Channel) => void;
}) {
  const title = useChannelTitle(channel);
  const menuItems = useProjectChannelMenu({
    channel,
    group,
    from: 'pin',
    barChannelIds,
  });
  const hasUnreads = (channel.unread?.count ?? 0) > 0;
  const content = <ProjectPinContent channel={channel} />;

  return (
    <HoldMenu
      items={menuItems}
      align="center"
      gap={8}
      menuWidth={262}
      liftedRadius={PIN_HEIGHT / 2}
      style={styles.pin}
      renderLifted={() => <PinSurface>{content}</PinSurface>}
    >
      {(openMenu) => (
        <Pressable
          onPress={() => onPress(channel)}
          onLongPress={openMenu}
          pressStyle={{ opacity: 0.6 }}
          accessibilityRole="button"
          accessibilityLabel={
            hasUnreads ? `${title ?? 'Channel'}, unread` : (title ?? 'Channel')
          }
          testID={`ProjectPin-${title}`}
        >
          <PinSurface>{content}</PinSurface>
        </Pressable>
      )}
    </HoldMenu>
  );
}

/** Liquid Glass like the composer's controls where iOS has it. */
function PinSurface({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const glass = supportsLiquidGlass();
  return (
    <GlassSurface
      glassEffectStyle="regular"
      isInteractive
      style={[
        styles.pinSurface,
        !glass && {
          backgroundColor: theme.secondaryBackground?.val as string | undefined,
        },
      ]}
    >
      {children}
    </GlassSurface>
  );
}

function ProjectPinContent({ channel }: { channel: db.Channel }) {
  const title = useChannelTitle(channel);
  const hasUnreads = (channel.unread?.count ?? 0) > 0;
  const notified = channel.unread?.notify ?? false;
  return (
    <XStack
      paddingHorizontal="$m"
      alignItems="center"
      justifyContent="center"
      gap="$s"
    >
      <View>
        <Icon
          type={getChannelTypeIcon(channel.type)}
          customSize={[16, 16]}
          color="$primaryText"
        />
        {hasUnreads ? (
          <View
            position="absolute"
            top={-3}
            right={-3}
            width={9}
            height={9}
            borderRadius={5}
            borderWidth={1.5}
            borderColor="$background"
            backgroundColor={notified ? '$positiveActionText' : '$tertiaryText'}
          />
        ) : null}
      </View>
      <Text
        size="$label/m"
        color="$primaryText"
        numberOfLines={1}
        ellipsizeMode="tail"
        flexShrink={1}
      >
        {title}
      </Text>
    </XStack>
  );
}

const PIN_HEIGHT = 36;

const PIN_MAX_WIDTH = 220;

const styles = StyleSheet.create({
  headerScroller: {
    flexGrow: 0,
    height: HEADER_CHANNELS_HEIGHT,
    overflow: 'hidden',
  },
  headerContent: {
    paddingHorizontal: metrics.rowPaddingHorizontal,
    alignItems: 'center',
  },
  scroller: {
    flexGrow: 0,
    // A scroll view clips by default, and iOS then fades the conversation
    // under the composer as if the whole row were one solid block, leaving a
    // hard line across its top. Unclipped, the fade follows the pins. The row
    // spans the screen, so pins scrolled off still end at its edges. Web
    // needs the clip to scroll at all.
    ...(Platform.OS === 'ios' ? { overflow: 'visible' as const } : null),
  },
  scrollContent: {
    // In line with the input: the web composer has its own padding.
    paddingHorizontal:
      Platform.OS === 'web'
        ? getTokenValue('$xl', 'space')
        : metrics.rowPaddingHorizontal,
    paddingTop: metrics.rowPaddingVertical,
    paddingBottom: composerPinsGap,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: metrics.rowGap,
  },
  pin: {
    flexShrink: 0,
    maxWidth: PIN_MAX_WIDTH,
  },
  pinSurface: {
    height: PIN_HEIGHT,
    borderRadius: PIN_HEIGHT / 2,
    justifyContent: 'center',
  },
});
