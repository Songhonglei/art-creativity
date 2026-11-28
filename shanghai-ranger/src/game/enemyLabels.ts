interface Anchor { x: number; y: number }

// Matches the 100 × 26 CSS px enemy healthbar, with four pixels of clearance.
const WIDTH = 104;
const STEP = 30;

/** Place higher-priority labels first, then move overlapping neighbors into free rows. */
export function placeEnemyLabels(anchors: Anchor[], width: number, height: number) {
  const placed: (Anchor | null)[] = [];
  const minBottom = Math.round(height * .12) + STEP;
  const maxBottom = Math.round(height * .86);
  for (const anchor of anchors) {
    const x = Math.min(width - WIDTH / 2, Math.max(WIDTH / 2, Math.round(anchor.x)));
    const preferred = Math.min(maxBottom, Math.max(minBottom, Math.round(anchor.y)));
    const available = (y: number) => placed.every(p => !p || Math.abs(x - p.x) >= WIDTH || Math.abs(y - p.y) >= STEP);
    let y = preferred;
    while (y >= minBottom && !available(y)) y -= STEP;
    if (y < minBottom) {
      y = preferred + STEP;
      while (y <= maxBottom && !available(y)) y += STEP;
    }
    placed.push(y <= maxBottom ? { x, y } : null);
  }
  return placed;
}
