import type { Bullet } from "./types";

export function createPlayerBullets(x: number, y: number, targetX: number, targetY: number, weapon: number, speed = 13): Bullet[] {
  const dx = targetX - x;
  const dy = targetY - y;
  const angle = dy < -10 ? Math.atan2(dy, dx) : -Math.PI / 2;
  const spreads = weapon === 1 ? [0] : weapon === 2 ? [-0.07, 0.07] : weapon === 3 ? [-0.15, 0, 0.15] : weapon === 4 ? [-0.25, -0.08, 0.08, 0.25] : [-0.35, -0.18, 0, 0.18, 0.35];
  return spreads.map((spread) => ({
    x, y: y - 20, vx: Math.cos(angle + spread) * speed, vy: Math.sin(angle + spread) * speed,
    dmg: weapon >= 5 ? 2 : 1,
  }));
}

export function nextFireCooldown(weapon: number): number {
  return Math.max(5, 12 - weapon);
}

export function moveBullets(bullets: Bullet[], width: number, height: number): Bullet[] {
  return bullets.filter((bullet) => {
    bullet.x += bullet.vx;
    bullet.y += bullet.vy;
    return bullet.x > -24 && bullet.x < width + 24 && bullet.y > -24 && bullet.y < height + 24;
  });
}
