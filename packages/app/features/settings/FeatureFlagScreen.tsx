import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as db from '@tloncorp/shared/db';
import { useCallback, useMemo } from 'react';
import { Platform } from 'react-native';

import * as featureFlags from '../../lib/featureFlags';
import type { RootStackParamList } from '../../navigation/types';
import { FeatureFlagScreenView } from '../../ui';
import type { SettingsSectionModel } from '../../ui/components/SettingsList';
import {
  passportFeatures,
  passportModes,
  selectedLayout,
} from '../passport/layout';

type Props = NativeStackScreenProps<RootStackParamList, 'FeatureFlags'>;

export function FeatureFlagScreen({ navigation }: Props) {
  const handleGoBackPressed = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const { flags, setEnabled } = featureFlags.useFeatureFlagStore();

  const layout = selectedLayout(flags);
  const layoutSection = useMemo<SettingsSectionModel | undefined>(() => {
    if (Platform.OS === 'web') return;
    return {
      key: 'passport-layout',
      title: 'Foldable layout',
      footer:
        'Saved for this ship on this device. Tap the matching button in a chat to show or hide the panel.',
      rows: [
        {
          key: 'off',
          title: 'Standard',
          leading: { kind: 'icon', icon: 'Messages' },
          subtitle: 'Use the original single-column layout.',
          selected: layout === 'off',
          testID: 'Layout-off',
          onPress: () => featureFlags.setPassportLayout('off'),
        },
        ...passportModes.map((mode) => ({
          key: mode,
          title: passportFeatures[mode].label,
          leading: { kind: 'icon' as const, icon: passportFeatures[mode].icon },
          subtitle: passportFeatures[mode].description,
          selected: layout === mode,
          testID: `Layout-${mode}`,
          onPress: () => featureFlags.setPassportLayout(mode),
        })),
      ],
    };
  }, [layout]);

  const handleFeatureFlagToggled = useCallback(
    (name: string, enabled: boolean) => {
      setEnabled(name as featureFlags.FeatureName, enabled);
    },
    [setEnabled]
  );

  const contextLensGatewayUrl = db.contextLensGatewayUrl.useValue();
  const contextLensGatewayToken = db.contextLensGatewayToken.useValue();
  const textSettings = useMemo(() => {
    return [
      {
        key: 'contextLensGatewayUrl',
        label: 'Context lens gateway URL',
        value: contextLensGatewayUrl ?? '',
        placeholder: 'http://localhost:18789',
        onChange: (value: string) =>
          db.contextLensGatewayUrl.setValue(value.trim() || null),
      },
      {
        key: 'contextLensGatewayToken',
        label: 'Context lens gateway token',
        value: contextLensGatewayToken ?? '',
        placeholder: 'Token',
        secure: true,
        onChange: (value: string) =>
          db.contextLensGatewayToken.setValue(value.trim() || null),
      },
    ];
  }, [contextLensGatewayUrl, contextLensGatewayToken]);

  const isTlonEmployee = db.isTlonEmployee.useValue();
  const features = useMemo(
    () => [
      ...Object.entries(featureFlags.featureMeta)
        .filter(([name, meta]) => {
          if (name in passportFeatures) return false;
          if (meta.onlyTlon) {
            return isTlonEmployee;
          }
          return true;
        })
        .map(([name, meta]) => ({
          name,
          label: meta.label,
          description: meta.description,
          enabled: flags[name as featureFlags.FeatureName],
        })),
    ],
    [flags, isTlonEmployee]
  );

  return (
    <FeatureFlagScreenView
      layoutSection={layoutSection}
      features={features}
      textSettings={textSettings}
      onBackPressed={handleGoBackPressed}
      onFlagToggled={handleFeatureFlagToggled}
    />
  );
}
