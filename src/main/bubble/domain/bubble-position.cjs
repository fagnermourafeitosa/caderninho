// Where the bubble sits (spec 020): the bottom-right corner by default, always inside a display's work area.
const BUBBLE_SIZE = 56, MARGIN = 24, CLICK_SLOP = 4, LIMIT = 1e6;

const defaultBubblePosition = area => ({ x: area.x + area.width - MARGIN - BUBBLE_SIZE, y: area.y + area.height - MARGIN - BUBBLE_SIZE });

const clampTo = (position, area) => ({
  x: Math.min(Math.max(position.x, area.x), area.x + area.width - BUBBLE_SIZE),
  y: Math.min(Math.max(position.y, area.y), area.y + area.height - BUBBLE_SIZE),
});
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Keeps a position on its own display, or moves it to the nearest one (a monitor may have been unplugged).
function clampBubble(position, areas) {
  const nearest = areas.map(area => ({ area, point: clampTo(position, area) }))
    .sort((a, b) => distance(a.point, position) - distance(b.point, position))[0];
  return nearest.point;
}

function parseBubblePosition(raw) {
  if (typeof raw !== 'string') return null;
  try {
    const value = JSON.parse(raw);
    const valid = value && !Array.isArray(value) && [value.x, value.y].every(n => Number.isInteger(n) && Math.abs(n) <= LIMIT);
    return valid ? { x: value.x, y: value.y } : null;
  } catch { return null; }
}

const isClick = (origin, cursor) => distance(origin, cursor) < CLICK_SLOP;

module.exports = { BUBBLE_SIZE, defaultBubblePosition, clampBubble, parseBubblePosition, isClick };
