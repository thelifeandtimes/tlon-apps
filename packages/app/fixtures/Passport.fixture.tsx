import type * as db from '@tloncorp/shared/db';
import { ScrollView } from 'react-native';
import { YStack } from 'tamagui';

import { PinnedShortcuts } from '../features/passport/PinnedShortcuts';
import { passportModes } from '../features/passport/layout';
import { FixtureWrapper } from './FixtureWrapper';
import {
  createFakePost,
  groupWithColorAndNoImage,
  groupWithLongTitle,
  groupWithNoColorOrImage,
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
  Cover: <PassportFixture inPane={false} />,
  Open: <PassportFixture inPane />,
};
