import { describe, expect, it } from "vitest";
import { createPlayerBullets, moveBullets } from "./bulletController";
import { circlesIntersect, isBossWeakSpot } from "./collisionController";

describe("bullet controller", () => {
  it("creates wider volleys as the weapon improves", () => {
    expect(createPlayerBullets(100, 100, 100, 0, 1)).toHaveLength(1);
    expect(createPlayerBullets(100, 100, 100, 0, 5)).toHaveLength(5);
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

  it("recognizes the boss weak spot", () => {
    expect(isBossWeakSpot(360, 150, 360, 160)).toBe(true);
    expect(isBossWeakSpot(400, 150, 360, 160)).toBe(false);
  });
});
