import type { Enemy } from "./types";
import { enemyHp } from "./progression";

export function createEnemy(hx: number, hy: number, level: number, row = 0): Enemy {
  const kind = (row + Math.floor(Math.random() * 3)) % 3;
  const hp = enemyHp(level) + (kind === 2 ? 2 : kind === 1 ? 0 : 1) + (level > 20 && row === 0 ? 1 : 0);
  return {
    x: hx, y: -40 - Math.random() * 220, hx, hy, hp, maxHp: hp,
    kind, diving: false, t: Math.random() * 100, boss: false, r: kind === 2 ? 19 : 15,
    fireCd: 90 + Math.random() * 190, speed: kind === 1 ? 1.35 : kind === 2 ? 0.9 : 1, damage: 1, scoreValue: kind === 2 ? 180 : kind === 1 ? 140 : 100,
  };
}
