import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import {
  useAndroidTextKey,
  useWindowLayout,
} from '@tloncorp/app/features/passport/windowLayout';
import { useVerticalBarEdgeIOS } from 'expo-status-bar';
import { useState } from 'react';
import {
  Dimensions,
  Platform,
  Text,
  TextInput,
  useWindowDimensions,
} from 'react-native';
import { useReservedRegions } from 'react-native-reserved-regions';

import { FoldableWindow } from '../components/FoldableWindow';

jest.mock('react-native-reserved-regions', () => ({
  ReservedRegionsProvider: require('react-native').View,
  useReservedRegions: jest.fn(),
}));
jest.mock('expo-status-bar', () => ({ useVerticalBarEdgeIOS: jest.fn() }));

function Editor() {
  const { width } = useWindowDimensions();
  const { fold, verticalBar } = useWindowLayout();
  const textKey = useAndroidTextKey();
  const [text, setText] = useState('');
  return (
    <>
      <Text key={textKey}>{fold?.left === width / 2 ? 'Book' : 'Flat'}</Text>
      <Text>{verticalBar ? 'Side tabs' : 'Bottom tabs'}</Text>
      <TextInput testID="Draft" value={text} onChangeText={setText} />
    </>
  );
}

it.each(['android', 'ios'] as const)(
  'preserves the %s draft and refreshes labels only when Android density changes',
  (platform) => {
    const os = jest.replaceProperty(Platform, 'OS', platform);
    const window = Dimensions.get('window');
    const display = Dimensions.get('screen');
    jest.mocked(useReservedRegions).mockReturnValue([]);
    jest.mocked(useVerticalBarEdgeIOS).mockReturnValue(null);
    try {
      render(
        <FoldableWindow>
          <Editor />
        </FoldableWindow>
      );
      const original = screen.getByText('Flat');
      const draft = screen.getByTestId('Draft');
      fireEvent.changeText(draft, 'Meet by the gate');
      const wide = { ...window, width: window.width + 300 };
      act(() => Dimensions.set({ window: wide, screen: wide }));
      expect(screen.getByText('Flat')).toBe(original);
      const denser = { ...wide, scale: wide.scale + 0.25 };
      act(() => Dimensions.set({ window: denser, screen: denser }));
      expect(screen.getByText('Flat') === original).toBe(platform === 'ios');
      expect(screen.getByDisplayValue('Meet by the gate')).toBe(draft);
    } finally {
      act(() => Dimensions.set({ window, screen: display }));
      os.restore();
    }
  }
);

it('keeps the editing surface mounted across fold and rail events', () => {
  jest.mocked(useReservedRegions).mockReturnValue([]);
  jest.mocked(useVerticalBarEdgeIOS).mockReturnValue(null);
  const window = () => (
    <FoldableWindow>
      <Editor />
    </FoldableWindow>
  );
  const { rerender } = render(window());
  fireEvent.changeText(screen.getByTestId('Draft'), 'Saturday');

  const { width, height } = Dimensions.get('window');
  jest.mocked(useReservedRegions).mockReturnValue([
    {
      kind: 'division',
      frame: { x: width / 2, y: 0, width: 0, height },
      occludesContent: false,
    },
  ]);
  jest.mocked(useVerticalBarEdgeIOS).mockReturnValue('trailing');
  rerender(window());
  expect(screen.getByText('Book')).toBeTruthy();
  expect(screen.getByText('Side tabs')).toBeTruthy();
  expect(screen.getByDisplayValue('Saturday')).toBeTruthy();

  jest.mocked(useReservedRegions).mockReturnValue([]);
  jest.mocked(useVerticalBarEdgeIOS).mockReturnValue(null);
  rerender(window());
  expect(screen.getByText('Flat')).toBeTruthy();
  expect(screen.getByText('Bottom tabs')).toBeTruthy();
  expect(screen.getByDisplayValue('Saturday')).toBeTruthy();
});
