export function enemyHp(level: number): number {
  return level <= 15 ? 1 : 1 + Math.floor((level - 15) / 5) + 1;
}

export function bossHp(level: number): number {
  return 600 + (level / 10 - 1) * 300;
}

export function getNextLevel(currentLevel: number): number | null {
  return currentLevel >= 50 ? null : currentLevel + 1;
}
