// Closes an open popover on Esc or on a press outside it. Esc is caught in the window capture phase, so the
// board's own Esc handling (leave full screen) does not also see it. `keepOpen` exempts targets such as the
// button that toggles the popover itself.
import { useEffect } from 'react';

// Module-level default, so callers that pass no `keepOpen` do not resubscribe the listeners on every render.
const NEVER = () => false;

export function useDismiss(root, onClose, keepOpen = NEVER) {
  useEffect(() => {
    const onKey = event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); } };
    const onPress = event => { if (!root.current?.contains(event.target) && !keepOpen(event.target)) onClose(); };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onPress, true);
    return () => { window.removeEventListener('keydown', onKey, true); document.removeEventListener('pointerdown', onPress, true); };
  }, [root, onClose, keepOpen]);
}
