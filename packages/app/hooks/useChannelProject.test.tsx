import type * as db from '@tloncorp/shared/db';
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../test/sheetTestUtils';
import { useChannelProject } from './useChannelProject';

const openSearch = vi.hoisted(() => vi.fn());
vi.mock('../navigation/utils', () => ({
  useOpenUniversalSearch: () => openSearch,
}));
vi.mock('@tloncorp/shared/logic', () => ({
  getProjectMainChat: () => null,
  getProjectUnreads: () => null,
  getProjectBarChannels: () => [],
}));

setupReactTestEnvironment();

it('uses the current workspace for Split search even when reusing a channel screen', () => {
  let project: ReturnType<typeof useChannelProject>;
  const panel = vi.fn();
  function Header({ id, split = true }: { id: string; split?: boolean }) {
    project = useChannelProject({
      channel: { id: 'chat/' + id, groupId: id } as db.Channel,
      group: { id } as db.Group,
      split,
      onPressPanel: panel,
      onPressPin: vi.fn(),
    });
    return null;
  }
  const search = () => project?.panel?.onSearch;
  let tree!: ReactTestRenderer;
  act(() => {
    tree = create(<Header id="~zod/first" />);
  });
  search()?.();
  act(() => tree.update(<Header id="~zod/second" />));
  search()?.();
  expect(openSearch.mock.calls).toEqual([
    [{ groupId: '~zod/first' }],
    [{ groupId: '~zod/second' }],
  ]);
  expect(panel).not.toHaveBeenCalled();
  act(() => tree.update(<Header id="~zod/second" split={false} />));
  expect(search()).toBeUndefined();
  act(() => tree.unmount());
});
