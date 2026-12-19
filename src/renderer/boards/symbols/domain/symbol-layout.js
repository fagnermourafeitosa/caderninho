// Geometry of a placed symbol: the icon centred on the press point, its label centred under it.
const ICON_SIZE = 64, LABEL_GAP = 8, LABEL_FONT_SIZE = 16;
// Bump when glyph or rendering changes, so boards store the new picture under a new file id.
const RENDER_VERSION = 1;

function symbolLayout({ origin, labelWidth }) {
  const icon = { x: origin.x - ICON_SIZE / 2, y: origin.y - ICON_SIZE / 2, width: ICON_SIZE, height: ICON_SIZE };
  return { icon, label: { x: origin.x - labelWidth / 2, y: icon.y + ICON_SIZE + LABEL_GAP } };
}

const symbolFileId = symbol => `symbol-${symbol.id}-v${RENDER_VERSION}`;

module.exports = { symbolLayout, symbolFileId, ICON_SIZE, LABEL_GAP, LABEL_FONT_SIZE };
