/**
 * Ref-counted pointer cursor for the 3D scene.
 *
 * Pieces set the cursor on hover, but a hovered piece can be captured and
 * unmounted before its pointer-out ever fires, which would strand the whole
 * document on `cursor: pointer`. Counting hovers instead of assigning directly
 * means the cursor is only released once nothing is hovered, and any piece can
 * safely release its own claim on unmount.
 */

let hoverCount = 0;

function apply(): void {
  document.body.style.cursor = hoverCount > 0 ? 'pointer' : '';
}

/** Returns a release function; calling it more than once is a no-op. */
export function acquireHoverCursor(): () => void {
  hoverCount++;
  apply();

  let released = false;
  return () => {
    if (released) return;
    released = true;
    hoverCount = Math.max(0, hoverCount - 1);
    apply();
  };
}
