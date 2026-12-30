import type * as db from '@tloncorp/shared/db';
import { expect, it, vi } from 'vitest';

import { openChatShortcut } from './openChatShortcut';

const group = { type: 'group', id: '~zod/club' } as db.Chat;
const channel = { id: 'chat/~zod/club-main', groupId: group.id };
const main = { type: 'channel', id: channel.id, channel } as db.Chat;
const dm = { id: '~nec', type: 'channel', channel: { id: '~nec' } } as db.Chat;
const entry = {
  name: 'Channel',
  params: { channelId: main.id, groupId: group.id },
  pop: true,
};
vi.mock('../../navigation/utils', () => ({
  getMainGroupRoute: async () => entry,
}));
vi.mock('@react-navigation/native', () => ({
  StackActions: { pop: (count: number) => ({ type: 'POP', count }) },
}));

function setup(tab = 'PinnedTab1') {
  const routes = [
    {
      name: 'MainTabs',
      state: { routes: [{ name: tab, params: { channelId: dm.id } }] },
    },
    { name: 'DM' },
    { name: 'Channel' },
  ];
  const navigation = {
    getState: () => ({ index: routes.length - 1, routes }),
    isFocused: vi.fn(() => true),
    navigate: vi.fn(),
    dispatch: vi.fn(),
  };
  const navigateToChannel = vi.fn();
  const select = (
    chat: db.Chat,
    current = 'chat/~zod/side',
    pins = [group.id]
  ) =>
    openChatShortcut(chat, current, pins, {
      navigation,
      navigateToChannel,
    } as unknown as Parameters<typeof openChatShortcut>[3]);
  return { navigation, navigateToChannel, select };
}

it('does not open a second copy of the main chat from its own shortcut', async () => {
  const { navigation, navigateToChannel, select } = setup();
  await select(group, main.id);
  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(navigation.dispatch).not.toHaveBeenCalled();
  expect(navigateToChannel).not.toHaveBeenCalled();
});

it('returns to an existing tab for the workspace or its direct shortcut', async () => {
  const { navigation, navigateToChannel, select } = setup();
  await select(group);
  await select(main);
  await select(group, dm.id, [main.id]);
  expect(navigation.dispatch.mock.calls).toEqual(
    Array(3).fill([{ type: 'POP', count: 2 }])
  );
  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(navigateToChannel).not.toHaveBeenCalled();
});

it('opens the main chat from a subchannel and preserves other destinations', async () => {
  const { navigation, navigateToChannel, select } = setup('ChatList');
  await select(group);
  await select(dm);
  expect(navigation.navigate).toHaveBeenCalledWith(entry);
  expect(navigateToChannel).toHaveBeenCalledWith({ id: dm.id });
  expect(navigation.dispatch).not.toHaveBeenCalled();
});

it('reuses the bot tab only for its own DM', async () => {
  const { navigation, select } = setup('BotChat');
  await select(dm);
  await select(group);
  expect(navigation.dispatch).toHaveBeenCalledOnce();
  expect(navigation.navigate).toHaveBeenCalledWith(entry);
});

it('ignores a late workspace lookup after leaving the original screen', async () => {
  const { navigation, select } = setup();
  const pending = select(group);
  navigation.isFocused.mockReturnValue(false);
  await pending;
  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(navigation.dispatch).not.toHaveBeenCalled();
});

it('drops an older sidebar choice even if the newer tap stays in the current chat', async () => {
  const { navigation, navigateToChannel } = setup('ChatList');
  let selected = true;
  const result = openChatShortcut(
    group,
    dm.id,
    [],
    {
      navigation,
      navigateToChannel,
    } as unknown as Parameters<typeof openChatShortcut>[3],
    { isCurrent: () => selected, openTab: vi.fn() }
  );
  selected = false;
  await result;
  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(navigation.dispatch).not.toHaveBeenCalled();
});

it('returns to the mounted composer even if the pinned tab is in the background', async () => {
  const { navigation, navigateToChannel } = setup('ChatList');
  const options = { isCurrent: () => true, openTab: vi.fn(), botId: dm.id };
  const go = (chat: db.Chat) =>
    openChatShortcut(
      chat,
      'chat/~zod/side',
      [group.id],
      {
        navigation,
        navigateToChannel,
      } as unknown as Parameters<typeof openChatShortcut>[3],
      options
    );
  await go(main);
  await go(group);
  await go(dm);
  expect(options.openTab.mock.calls).toEqual([
    ['PinnedTab1'],
    ['PinnedTab1'],
    ['BotChat'],
  ]);
  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(navigateToChannel).not.toHaveBeenCalled();
});
