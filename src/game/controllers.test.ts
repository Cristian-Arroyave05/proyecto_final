import { describe, expect, it } from "vitest";
import { createPlayerBullets, moveBullets, nextFireCooldown } from "./bulletController";
import { circlesIntersect, isBossWeakSpot } from "./collisionController";

describe("bullet controller", () => {
  it("creates wider volleys as the weapon improves", () => {
    expect(createPlayerBullets(100, 100, 100, 0, 1)).toHaveLength(1);
    expect(createPlayerBullets(100, 100, 100, 0, 5)).toHaveLength(5);
  });

  it("limits the firing rate with a weapon-aware cooldown", () => {
    expect(nextFireCooldown(1)).toBe(11);
    expect(nextFireCooldown(5)).toBe(7);
  });

  it("removes projectiles after they leave the playfield", () => {
    const bullets = createPlayerBullets(100, 100, 100, 0, 1);
    expect(moveBullets(bullets, 720, 900)).toHaveLength(1);
    expect(moveBullets([{ x: 100, y: -50, vx: 0, vy: -13, dmg: 1 }], 720, 900)).toHaveLength(0);
  });
});

describe("collision controller", () => {
  it("detects intersecting circles without false positives", () => {
    expect(circlesIntersect(0, 0, 10, 15, 0, 10)).toBe(true);
    expect(circlesIntersect(0, 0, 5, 20, 0, 5)).toBe(false);
  });

  it("handles several projectiles and enemies in the same update", () => {
    const enemies = [{ x: 10, y: 10, r: 8 }, { x: 100, y: 100, r: 8 }];
    const bullets = [{ x: 12, y: 10, r: 3 }, { x: 101, y: 100, r: 3 }, { x: 300, y: 300, r: 3 }];
    const hits = bullets.filter((bullet) => enemies.some((enemy) => circlesIntersect(bullet.x, bullet.y, bullet.r, enemy.x, enemy.y, enemy.r)));
    expect(hits).toHaveLength(2);
  });

  it("handles several projectiles and enemies in the same update", () => {
    const enemies = [{ x: 10, y: 10, r: 8 }, { x: 100, y: 100, r: 8 }];
    const bullets = [{ x: 12, y: 10, r: 3 }, { x: 101, y: 100, r: 3 }, { x: 300, y: 300, r: 3 }];
    const hits = bullets.filter((bullet) => enemies.some((enemy) => circlesIntersect(bullet.x, bullet.y, bullet.r, enemy.x, enemy.y, enemy.r)));
    expect(hits).toHaveLength(2);
  });

  it("recognizes the boss weak spot", () => {
    expect(isBossWeakSpot(360, 150, 360, 160)).toBe(true);
    expect(isBossWeakSpot(400, 150, 360, 160)).toBe(false);
  });
});
