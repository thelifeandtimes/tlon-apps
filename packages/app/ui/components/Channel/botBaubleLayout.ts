export const BOT_TILE_SIZE = 64;
export const BOT_CONTROL_SIZE = 44;

// Keep the tile centered unless the trailing actions actually need that space.
export function botHeaderLayout(width: number, trailing: number) {
  const edge = width < 352 ? 8 : 16;
  const actionWidth = width < 312 ? 36 : 40;
  const actionsStart = width - edge - 4 - trailing * actionWidth;
  const tileOffset = Math.min(
    0,
    actionsStart - 4 - BOT_TILE_SIZE / 2 - width / 2
  );
  return { edge, actionWidth, tileOffset };
}
