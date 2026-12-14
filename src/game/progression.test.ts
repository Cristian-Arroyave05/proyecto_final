import { describe, expect, it } from "vitest";
import { bossHp, enemyHp, getNextLevel } from "./progression";

describe("enemy progression", () => {
  it("advances through level 50 and then completes the campaign", () => {
    expect(getNextLevel(49)).toBe(50);
    expect(getNextLevel(50)).toBeNull();
  });
  it("keeps early enemies accessible and increases durability later", () => {
    expect(enemyHp(1)).toBe(1);
    expect(enemyHp(15)).toBe(1);
    expect(enemyHp(16)).toBe(2);
    expect(enemyHp(20)).toBe(3);
  });

  it("scales boss health with each ten-level milestone", () => {
    expect(bossHp(10)).toBe(600);
    expect(bossHp(20)).toBe(900);
    expect(bossHp(50)).toBe(1800);
  });
});
