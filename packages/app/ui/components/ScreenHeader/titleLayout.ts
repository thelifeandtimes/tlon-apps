import type { BookFold } from '../../../features/passport/layout';
import { type ScreenHeaderAction, visibleScreenHeaderActions } from './actions';

const defaultEdgeMargin = 16;
// Between neighbouring buttons, and between the buttons and the title. UIKit
// stops centering a title that comes closer than this to a button platter
// (measured on iOS 26); the Android buttons carry it as padding.
const gap = 12;

/** Reserve both sides of a centered native title, including the gap to buttons. */
export function getNativeTitleMaxWidth({
  width,
  fontScale,
  platform,
  toolbarDensityRatio = 1,
  verticalBar = false,
  allowTitleShift = false,
  requireCentered = false,
  left,
  right,
}: {
  width: number;
  fontScale: number;
  platform: string;
  toolbarDensityRatio?: number;
  verticalBar?: boolean;
  allowTitleShift?: boolean;
  requireCentered?: boolean;
  left: ScreenHeaderAction[];
  right: ScreenHeaderAction[];
}) {
  // Android's toolbar keeps its initial inset in pixels across display
  // changes. Going from 385 to 320 dpi turns a 16dp margin into 19dp.
  // Reserve that space so the title host never clips the first letter.
  const edgeMargin =
    platform === 'android' && allowTitleShift
      ? Math.ceil(defaultEdgeMargin * Math.max(1, toolbarDensityRatio))
      : defaultEdgeMargin;
  // On Duo, UIKit moves both groups of buttons onto the vertical bar.
  // Its width has already been subtracted with the horizontal safe area.
  if (platform === 'ios' && verticalBar) {
    return Math.max(0, width - 2 * edgeMargin);
  }
  // UIKit owns the iOS controls, so their widths are not in the React layout.
  // Android draws the smaller React buttons inside its toolbar.
  const iconWidth = platform === 'ios' ? 44 : 32;
  const sideWidth = (actions: ScreenHeaderAction[]) => {
    const visible = visibleScreenHeaderActions(actions);
    // Allow a full em per character for text actions, plus their padding.
    const buttonsWidth = visible.reduce(
      (total, action) =>
        total +
        ('text' in action
          ? Math.max(
              iconWidth,
              Array.from(action.text).length * 17 * fontScale + 16
            )
          : iconWidth),
      0
    );
    return (
      edgeMargin + buttonsWidth + Math.max(0, visible.length - 1) * gap + gap
    );
  };

  // Neither platform clips a title too wide to center: UIKit draws it from the
  // leading edge and the Android toolbar slides it toward the free side. With
  // no leading buttons, as on a tab root, a centered cap would only clip a
  // title that has the room to run up to the trailing buttons.
  if (!requireCentered && !visibleScreenHeaderActions(left).length) {
    return Math.max(0, width - edgeMargin - sideWidth(right));
  }

  const leftWidth = sideWidth(left);
  const rightWidth = sideWidth(right);
  const centered = Math.max(0, width - 2 * Math.max(leftWidth, rightWidth));
  if (requireCentered) return centered;
  const between = Math.max(0, width - leftWidth - rightWidth);
  // A panel header can have Search, Threads and Channels on the right but
  // only Back on the left. Both native toolbars can shift the title.
  if (allowTitleShift) return between;
  // With leading buttons a centered title is worth some clipping, but not
  // most of the title: three trailing buttons on a phone leave a centered
  // slot of a few points. Once centering would cost more than half the room
  // between the two sides, the title takes that room instead.
  return centered < between / 2 ? between : centered;
}

/** Keep the title's native container centered, then reserve its far half
 * plus the bend. A translation alone would leave the tap target behind. */
export function bookTitleSlot(
  fold: BookFold,
  page: 'left' | 'right',
  available: number,
  center: number
) {
  const clearance = page === 'left' ? center - fold.left : fold.right - center;
  const space = Math.ceil(available / 2 + clearance + gap);
  if (space <= 0 || available - space < 80) return null;
  return {
    width: available - space,
    paddingLeft: page === 'right' ? space : 0,
    paddingRight: page === 'left' ? space : 0,
  };
}
