export function circlesIntersect(ax: number, ay: number, ar: number, bx: number, by: number, br: number): boolean {
  const dx = ax - bx;
  const dy = ay - by;
  const radius = ar + br;
  return dx * dx + dy * dy < radius * radius;
}

export function isBossWeakSpot(bulletX: number, bulletY: number, bossX: number, bossY: number): boolean {
  return Math.abs(bulletX - bossX) < 18 && bulletY > bossY - 23 && bulletY < bossY + 8;
}
