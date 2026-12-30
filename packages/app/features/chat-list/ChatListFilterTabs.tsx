import { Pressable, Text } from '@tloncorp/ui';
import { ScrollView } from 'react-native';

import {
  CHAT_LIST_FILTER_LABELS,
  type ChatListFilter,
} from '../../hooks/chatListFilters';
import { Tabs } from '../../ui';

export function ChatListFilterTabs({
  activeFilter,
  onPressFilter,
  filters,
  adaptive,
  compact,
}: {
  activeFilter: ChatListFilter;
  onPressFilter: (filter: ChatListFilter) => void;
  /** The chips to offer, in order. */
  filters: ChatListFilter[];
  adaptive?: boolean;
  compact?: boolean;
}) {
  if (adaptive) {
    // Fit the labels at their natural width. Large type and very narrow
    // windows can scroll instead of clipping the last two filters.
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, flexShrink: 0 }}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        {filters.map((filter) => {
          const selected = activeFilter === filter;
          return (
            <Pressable
              key={filter}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => onPressFilter(filter)}
              minHeight={44}
              minWidth={44}
              flexGrow={1}
              alignItems="center"
              justifyContent="center"
              paddingHorizontal={compact ? '$xs' : '$l'}
              paddingVertical="$s"
              borderBottomWidth={1}
              borderColor={selected ? '$primaryText' : '$border'}
            >
              <Text
                size={compact ? '$label/s' : '$label/m'}
                color={selected ? '$primaryText' : '$secondaryText'}
              >
                {CHAT_LIST_FILTER_LABELS[filter]}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }
  return (
    <Tabs>
      {filters.map((filter) => (
        <Tabs.Tab
          key={filter}
          name={filter}
          activeTab={activeFilter}
          onTabPress={onPressFilter}
        >
          <Tabs.Title cursor="pointer" active={activeFilter === filter}>
            {CHAT_LIST_FILTER_LABELS[filter]}
          </Tabs.Title>
        </Tabs.Tab>
      ))}
    </Tabs>
  );
}
