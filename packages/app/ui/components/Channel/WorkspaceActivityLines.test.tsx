import type * as db from '@tloncorp/shared/db';
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../../test/sheetTestUtils';
import { useWorkspaceActivityLines } from './WorkspaceActivityLines';

const fixture = vi.hoisted(() => ({
  split: false,
  activity: vi.fn(() => [
    { key: 'summary', channelId: 'support', authorIds: [], posts: [] },
  ]),
  items: vi.fn(() => []),
}));
vi.mock('../../../features/passport/usePassportLayout', () => ({
  useSplitView: () => fixture.split,
}));
vi.mock('../../../hooks/useProjectWorkspace', () => ({
  useProjectMainChat: () => ({ id: 'main' }),
}));
vi.mock('../../../hooks/useWorkspaceLineClock', () => ({
  useWorkspaceLineClock: () => 0,
}));
vi.mock('../../contexts/appDataContext', () => ({
  useCurrentUserId: () => '~zod',
}));
vi.mock('@tloncorp/shared/store', () => ({
  useGroup: () => ({
    data: { channels: [{ id: 'support', title: 'Support' }] },
  }),
  useWorkspaceActivity: fixture.activity,
  useWorkspaceItemActivity: fixture.items,
}));
vi.mock('@tloncorp/shared/logic', () => ({
  getWorkspaceActivityLines: (rows: unknown[]) => rows,
  placeWorkspaceActivityLines: (rows: unknown[]) => ({
    beforePost: new Map(),
    trailing: rows,
  }),
}));

setupReactTestEnvironment();

it('removes sibling activity and stops subscribing when Split view is turned on', () => {
  const observe = vi.fn();
  const channel = { id: 'main', groupId: '~zod/work' } as db.Channel;
  function Probe() {
    observe(useWorkspaceActivityLines(channel, []));
    return null;
  }
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(<Probe />);
  });
  expect(observe.mock.lastCall?.[0].trailing[0].channel.title).toBe('Support');
  fixture.split = true;
  act(() => renderer.update(<Probe />));
  expect(fixture.activity).toHaveBeenLastCalledWith(null);
  expect(fixture.items).toHaveBeenLastCalledWith(null);
  expect(observe).toHaveBeenLastCalledWith(undefined);
  fixture.split = false;
  act(() => renderer.update(<Probe />));
  expect(fixture.activity).toHaveBeenLastCalledWith(channel.groupId);
  expect(observe.mock.lastCall?.[0].trailing).toHaveLength(1);
  act(() => renderer.unmount());
});
