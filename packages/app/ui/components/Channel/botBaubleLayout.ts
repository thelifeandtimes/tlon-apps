export const BOT_TILE_SIZE = 64;
export const BOT_CONTROL_SIZE = 44;

// Keep the tile centered unless the trailing actions actually need that space.
// On a 320pt cover, Back and a panel fit to its left, three actions to its right.
export function botHeaderLayout(
  width: number,
  trailing: number,
  back: boolean
) {
  const edge = width < 352 ? 8 : 16;
  const panelLeft = back ? edge + BOT_CONTROL_SIZE + 8 : edge;
  const actionWidth = width < 312 ? 36 : 40;
  const actionsStart = width - edge - 4 - trailing * actionWidth;
  const tileOffset = Math.min(
    0,
    actionsStart - 4 - BOT_TILE_SIZE / 2 - width / 2
  );
  return { edge, panelLeft, actionWidth, tileOffset };
}
