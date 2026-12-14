import { describe, expect, it } from "vitest";
import { createBoss, updateBoss } from "./bossController";

describe("boss controller", () => {
  it("creates a boss with health scaled to its milestone", () => {
    const boss = createBoss(20, 360, -100);
    expect(boss.boss).toBe(true);
    expect(boss.hp).toBe(900);
    expect(boss.scoreValue).toBe(10000);
  });

  it("changes to a denser attack pattern below half health", () => {
    const boss = createBoss(10, 360, 160);
    boss.fireCd = 1;
    const firstPhase = updateBoss(boss, 360, 800);
    boss.hp = 200;
    boss.fireCd = 1;
    const secondPhase = updateBoss(boss, 360, 800);
    expect(secondPhase.length).toBeGreaterThan(firstPhase.length);
  });
});
