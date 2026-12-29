import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../test/sheetTestUtils';
import type { SettingsSectionModel } from '../../ui/components/SettingsList';
import { FeatureFlagScreen } from './FeatureFlagScreen';

const fixture = vi.hoisted(() => ({
  platform: { OS: 'android' },
  save: vi.fn(),
}));
vi.mock('react-native', () => ({ Platform: fixture.platform }));
vi.mock('@tloncorp/shared/db', () => ({
  storage: {
    featureFlags: {
      getValue: async () => ({ markdownNotebooks: true }),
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
    layout: () =>
      screen.props.layoutSection as SettingsSectionModel | undefined,
    flags: screen.props.features,
    close: () => act(() => renderer.unmount()),
  };
}

it.each(['ios', 'android'])(
  'offers one choice on %s without overwriting other experiments',
  (os) => {
    const screen = render(os);
    const rows = () => screen.layout()!.rows;
    expect(screen.flags).toEqual([]);
    expect(rows().map((row) => row.title)).toEqual([
      'Standard',
      'Inbox',
      'Dock',
      'Threads',
      'Split view',
    ]);
    for (const index of [1, 2, 3, 4, 0]) {
      fixture.save.mockClear();
      act(() => rows()[index].onPress!());
      expect(rows().filter((row) => row.selected)).toEqual([rows()[index]]);
      expect(fixture.save).toHaveBeenCalledTimes(1);
      expect(fixture.save).toHaveBeenCalledWith({
        markdownNotebooks: true,
        passportInbox: index === 1,
        passportDock: index === 2,
        passportThreads: index === 3,
        passportSplit: index === 4,
      });
    }
    screen.close();
  }
);

it('leaves desktop and web settings alone', () => {
  const screen = render('web');
  expect(screen.layout()).toBeUndefined();
  expect(screen.flags).toEqual([]);
  screen.close();
});
