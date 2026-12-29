/** Keep the experiment in the same per-ship store as other experimental features. */
export const passportFeatures = {
  passportInbox: {
    label: 'Inbox',
    icon: 'PanelLeft',
    description:
      'Search chats on the left. On the cover, tap the sidebar button.',
    default: false,
    onlyTlon: false,
  },
  passportDock: {
    label: 'Dock',
    icon: 'Pin',
    description:
      'Jump between chats by avatar. The dock moves across the top on the cover.',
    default: false,
    onlyTlon: false,
  },
  passportThreads: {
    label: 'Threads',
    icon: 'Reply',
    description:
      'Browse threads on the right. On the cover, tap the reply arrow.',
    default: false,
    onlyTlon: false,
  },
  passportSplit: {
    label: 'Split view',
    icon: 'PanelLeft',
    description:
      'Keep your inbox beside Activity or a chat. Tap the reply arrow to open threads.',
    default: false,
    onlyTlon: false,
  },
} as const;

export type PassportMode = keyof typeof passportFeatures | 'off';

/** Full-window coordinates in points, before safe-area padding. */
export type BookFold = { left: number; right: number; width: number };

type Region = {
  kind: string;
  frame: { x: number; width: number; height: number };
};

export function verticalDivision(
  regions: readonly Region[],
  windowWidth: number
): BookFold | null {
  // A crease can have zero width. Cutouts and tabletop folds do not
  // separate the left and right pages of a conversation.
  for (const { kind, frame } of regions) {
    const { x, width, height } = frame;
    if (
      kind === 'division' &&
      height > width &&
      width >= 0 &&
      x > 0 &&
      x + width < windowWidth
    ) {
      return { left: x, right: x + width, width: windowWidth };
    }
  }
  return null;
}

export const passportModes = Object.keys(
  passportFeatures
) as (keyof typeof passportFeatures)[];

type LayoutFlags = Partial<Record<keyof typeof passportFeatures, boolean>>;

export function selectedLayout(flags: LayoutFlags): PassportMode {
  return passportModes.find((key) => flags[key] === true) ?? 'off';
}

// Change all flags in one write, even after a damaged/old preference.
export function layoutFlags(mode: PassportMode) {
  return {
    passportInbox: mode === 'passportInbox',
    passportDock: mode === 'passportDock',
    passportThreads: mode === 'passportThreads',
    passportSplit: mode === 'passportSplit',
  };
}

/**
 * Widths are logical units inside the window's side insets. Reserve a phone's
 * worth of space for the conversation. Height is deliberately absent: an IME
 * resize must not tear down the pane or turn it into a modal.
 */
export function paneWidth(
  mode: PassportMode,
  width: number,
  fontScale: number
) {
  if (mode === 'off' || width < 600) return 0;
  const scale = Math.max(1, fontScale);
  const minimumChat = Math.max(360, Math.round(300 * scale));
  if (mode === 'passportDock') {
    return width >= minimumChat + 76 ? 76 : 0;
  }
  const minimumList = Math.max(240, Math.round(200 * scale));
  if (width < minimumChat + minimumList) return 0;
  return Math.min(
    width - minimumChat,
    Math.max(minimumList, Math.min(340, Math.round(width * 0.35)))
  );
}

export function paneGeometry(
  mode: PassportMode,
  windowWidth: number,
  fontScale: number,
  { left, right }: { left: number; right: number },
  fold: BookFold | null
) {
  const width = Math.max(0, windowWidth - left - right);
  const pane = paneWidth(mode, width, fontScale);
  // Posture and dimensions arrive independently during a display handoff.
  if (!pane || !fold || Math.abs(fold.width - windowWidth) > 1) {
    return { width, pane, gap: 0 };
  }
  const leftPage = Math.floor(fold.left - left - 8);
  const rightPage = Math.floor(windowWidth - right - fold.right - 8);
  const [list, chat] =
    mode === 'passportThreads' ? [rightPage, leftPage] : [leftPage, rightPage];
  // Keep both lists clear of the bend even on zero-width creases. Use
  // the compact controls if one page cannot fit its own content.
  if (
    chat < Math.max(320, 300 * fontScale) ||
    list < Math.max(240, 200 * fontScale)
  ) {
    return { width, pane: 0, gap: 0 };
  }
  return { width, pane: list, gap: width - chat - list };
}
