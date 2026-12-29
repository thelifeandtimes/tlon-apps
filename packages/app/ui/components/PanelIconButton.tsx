import { Icon, type IconType, Pressable } from '@tloncorp/ui';

export function PanelIconButton({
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
