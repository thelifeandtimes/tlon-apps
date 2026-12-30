import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../test/sheetTestUtils';
import { FeatureFlagScreen } from './FeatureFlagScreen';

const fixture = vi.hoisted(() => ({
  platform: { OS: 'android' },
  save: vi.fn(),
}));
vi.mock('react-native', () => ({ Platform: fixture.platform }));
vi.mock('@tloncorp/shared/db', () => ({
  storage: {
    featureFlags: {
      getValue: async () => ({
        markdownNotebooks: true,
        passportThreads: true,
        passportSplit: false,
      }),
      setValue: fixture.save,
    },
  },
  isTlonEmployee: { useValue: () => false },
  contextLensGatewayUrl: { useValue: () => '' },
  contextLensGatewayToken: { useValue: () => '' },
}));
vi.mock('@tloncorp/shared/logic', () => ({
  featureFlags: { updateFeatureFlags: vi.fn() },
}));
vi.mock('../../ui', () => ({ FeatureFlagScreenView: 'FeatureFlagScreenView' }));

setupReactTestEnvironment();

function render(os: string) {
  fixture.platform.OS = os;
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(
      <FeatureFlagScreen navigation={{} as never} route={{} as never} />
    );
  });
  const screen = renderer.root.findByType('FeatureFlagScreenView' as never);
  return {
    flags: () => screen.props.features,
    toggle: (enabled: boolean) =>
      act(() => screen.props.onFlagToggled('passportSplit', enabled)),
    close: () => act(() => renderer.unmount()),
  };
}

it.each(['ios', 'android'])(
  'offers one choice on %s without overwriting other experiments',
  (os) => {
    const screen = render(os);
    expect(screen.flags()).toEqual([
      expect.objectContaining({
        name: 'passportSplit',
        label: 'Split view',
        enabled: true,
      }),
    ]);
    for (const enabled of [false, true]) {
      fixture.save.mockClear();
      screen.toggle(enabled);
      expect(screen.flags()[0].enabled).toBe(enabled);
      expect(fixture.save).toHaveBeenCalledTimes(1);
      expect(fixture.save).toHaveBeenCalledWith({
        markdownNotebooks: true,
        passportSplit: enabled,
      });
    }
    screen.close();
  }
);

it('leaves desktop and web settings alone', () => {
  const screen = render('web');
  expect(screen.flags()).toEqual([]);
  screen.close();
});
