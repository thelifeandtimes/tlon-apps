import type * as db from '@tloncorp/shared/db';
import { ScrollView } from 'react-native';
import { YStack } from 'tamagui';

import { PinnedShortcuts } from '../features/passport/PinnedShortcuts';
import { HomeRow } from '../features/passport/SplitHome';
import { passportModes } from '../features/passport/layout';
import { FixtureWrapper } from './FixtureWrapper';
import {
  createFakePost,
  groupWithColorAndNoImage,
  groupWithLongTitle,
  groupWithNoColorOrImage,
  tlonLocalIntros,
} from './fakeData';

const chats: db.Chat[] = [
  groupWithColorAndNoImage,
  groupWithLongTitle,
  groupWithNoColorOrImage,
].map((group, index) => ({
  type: 'group',
  id: String(index),
  group: { ...group, lastPost: createFakePost('chat') },
  pin: null,
  volumeSettings: null,
  timestamp: Date.now(),
  isPending: false,
  unreadCount: index === 1 ? 105 : index,
}));

function PassportFixture({ inPane }: { inPane: boolean }) {
  return (
    <FixtureWrapper fillWidth>
      <ScrollView>
        <YStack gap="$xl" marginHorizontal="$l" width={inPane ? 288 : '100%'}>
          {passportModes.map((mode) => (
            <PinnedShortcuts
              key={mode}
              pinned={chats}
              mode={mode}
              width={inPane ? 288 : 400}
              selectedChatId={
                mode === 'passportSplit' && inPane ? chats[0].id : undefined
              }
              inPane={inPane}
              onPress={() => {}}
            />
          ))}
        </YStack>
      </ScrollView>
    </FixtureWrapper>
  );
}

export default {
  'Split Home': (
    <FixtureWrapper fillWidth>
      <YStack width={360}>
        {[4, 0].map((unreadCount) => (
          <HomeRow
            key={unreadCount}
            chat={{
              type: 'channel',
              channel: {
                ...tlonLocalIntros,
                group: groupWithColorAndNoImage,
                lastPost: createFakePost('chat'),
              },
              id: tlonLocalIntros.id,
              pin: null,
              volumeSettings: null,
              timestamp: Date.now(),
              isPending: false,
              unreadCount,
            }}
            onPress={() => {}}
          />
        ))}
      </YStack>
    </FixtureWrapper>
  ),
  Cover: <PassportFixture inPane={false} />,
  Open: <PassportFixture inPane />,
};
