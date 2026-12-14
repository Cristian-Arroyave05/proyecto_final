import type { Bullet, Enemy } from "./types";
import { bossHp } from "./progression";

export function createBoss(level: number, x: number, y: number): Enemy {
  const hp = bossHp(level);
  return { x, y, hx: x, hy: 165, hp, maxHp: hp, kind: level / 10, diving: false, t: 0, boss: true, r: 76, fireCd: 55, speed: 1, damage: 1, scoreValue: 5000 * (level / 10) };
}

export function updateBoss(boss: Enemy, playerX: number, playerY: number): Bullet[] {
  boss.t++;
  boss.x += (boss.hx + Math.sin(boss.t / 58) * 220 - boss.x) * 0.03;
  boss.y += (boss.hy - boss.y) * 0.03;
  if (--boss.fireCd > 0) return [];

  const phase = boss.hp / boss.maxHp < 0.5 ? 2 : 1;
  const count = 12 + boss.kind * 2 + phase * 4;
  const offset = boss.t / 20;
  const bullets: Bullet[] = [];
  for (let i = 0; i < count; i++) {
    const angle = offset + (i / count) * Math.PI * 2;
    const speed = 2.5 + boss.kind * 0.25;
    bullets.push({ x: boss.x, y: boss.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, dmg: boss.damage });
  }
  const angle = Math.atan2(playerY - boss.y, playerX - boss.x);
  for (let k = -1; k <= 1; k++) {
    bullets.push({ x: boss.x, y: boss.y + 40, vx: Math.cos(angle + k * 0.16) * 5, vy: Math.sin(angle + k * 0.16) * 5, dmg: boss.damage });
  }
  boss.fireCd = Math.max(24, 72 - boss.kind * 7 - phase * 11);
  return bullets;
}
