import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { type ReactTestRenderer, act, create } from 'react-test-renderer';
import { expect, test, vi } from 'vitest';

import { useChannelThreadPages } from './dbHooks';

const read = vi.hoisted(() => vi.fn());
vi.mock('../db', async (importOriginal) => {
  const db = await importOriginal<typeof import('../db')>();
  return {
    ...db,
    getChannelThreadPage: Object.assign(read, {
      meta: db.getChannelThreadPage.meta,
    }),
  };
});

test('keeps pages together across an unread change and a failed attempt to append', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  const channelId = 'chat/~zod/room';
  let order = ['first', 'second', 'third', 'fourth', 'fifth'];
  read.mockImplementation(({ offset, limit }) =>
    Promise.resolve({
      threads: order
        .slice(offset, offset + limit)
        .map((id) => ({ id, unreadCount: null })),
      hasMore: offset + limit < order.length,
    })
  );
  const observe = vi.fn<[ReturnType<typeof useChannelThreadPages>], void>();
  const query = () => observe.mock.lastCall![0];
  function Probe() {
    observe({ ...useChannelThreadPages(channelId, 2) });
    return null;
  }
  let renderer!: ReactTestRenderer;
  const ids = () =>
    query().data?.pages.flatMap((page) => page.threads.map((t) => t.id));
  await act(async () => {
    renderer = create(
      React.createElement(
        QueryClientProvider,
        { client },
        React.createElement(Probe)
      )
    );
  });
  try {
    await vi.waitFor(() => expect(ids()).toEqual(order.slice(0, 2)));
    read.mockRejectedValueOnce(new Error('Read failed'));
    await act(async () => {
      await query().fetchNextPage();
    });
    await vi.waitFor(() => expect(query().isError).toBe(true));
    expect(ids()).toEqual(order.slice(0, 2));
    await act(async () => {
      await query().fetchNextPage();
    });
    await vi.waitFor(() => expect(ids()).toEqual(order.slice(0, 4)));
    order = ['second', 'third', 'fourth', 'first', 'fifth'];
    await act(async () => {
      await client.invalidateQueries({
        predicate: ({ queryKey }) =>
          queryKey[1] instanceof Set && queryKey[1].has('threadUnreads'),
      });
    });
    await vi.waitFor(() => expect(ids()).toEqual(order.slice(0, 4)));
    await act(async () => {
      await query().fetchNextPage();
    });
    await vi.waitFor(() => expect(ids()).toEqual(order));
    expect(query().hasNextPage).toBe(false);
    expect(read.mock.lastCall?.[0]).toEqual({ channelId, offset: 4, limit: 2 });
  } finally {
    act(() => renderer.unmount());
    client.clear();
  }
});
