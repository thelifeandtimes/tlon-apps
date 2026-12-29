import { Icon, type IconType, Pressable, Text } from '@tloncorp/ui';
import { XStack, YStack } from 'tamagui';

import { useShipSwitcher } from '../../contexts/shipSwitcher';
import { useAndroidTextKey } from './windowLayout';

function HeaderButton({
  testID,
  label,
  icon,
  onPress,
}: {
  testID: string;
  label: string;
  icon: IconType;
  onPress: () => void;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      width={44}
      minHeight={48}
      alignItems="center"
      justifyContent="center"
    >
      <Icon type={icon} size="$l" color="$primaryText" />
    </Pressable>
  );
}

export function InboxHeader({
  onCollapse,
  onSearch,
  onAdd,
  status,
}: {
  onCollapse?: () => void;
  onSearch: () => void;
  onAdd: () => void;
  status?: string | null;
}) {
  const switcher = useShipSwitcher();
  const textKey = useAndroidTextKey();
  return (
    <XStack
      minHeight={52}
      alignItems="center"
      paddingLeft={onCollapse ? '$xs' : '$l'}
      paddingRight="$xs"
    >
      {onCollapse && (
        <HeaderButton
          testID="CollapseInbox"
          label="Hide inbox"
          icon="PanelLeft"
          onPress={onCollapse}
        />
      )}
      <Pressable
        flex={1}
        minWidth={0}
        minHeight={48}
        justifyContent="center"
        onPress={switcher?.open}
        accessibilityRole={switcher ? 'button' : 'header'}
        accessibilityHint={switcher ? 'Switch or add a ship' : undefined}
        testID="SplitShipSwitcher"
      >
        <YStack key={textKey}>
          <XStack alignItems="center" gap="$xs">
            <Text
              size="$label/l"
              fontWeight="600"
              numberOfLines={1}
              flexShrink={1}
            >
              {switcher?.ship ?? 'Workspaces'}
            </Text>
            {switcher && (
              <Icon type="ChevronDown" size="$s" color="$secondaryText" />
            )}
          </XStack>
          {status ? (
            <Text size="$label/s" color="$secondaryText" numberOfLines={1}>
              {status}
            </Text>
          ) : null}
        </YStack>
      </Pressable>
      <HeaderButton
        testID="HomeSearchTrigger"
        label="Search"
        icon="Search"
        onPress={onSearch}
      />
      <HeaderButton
        testID="CreateChatSheetTrigger"
        label="Add a chat"
        icon="Add"
        onPress={onAdd}
      />
    </XStack>
  );
}
