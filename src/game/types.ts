export type GameStatus = "menu" | "playing" | "paused" | "levelclear" | "gameover" | "victory";
export type PowerUpType = "weapon" | "bomb" | "life";
export type GameRecord = { id: string; date: string; score: number; level: number; kills: number; duration: number };
export type GameStats = { kills: number; startedAt: number; elapsed: number };
export type HudState = { level: number; score: number; lives: number; bombs: number; weapon: number; state: GameStatus; bossHp: number; bossMax: number; kills: number };
export type Bullet = { x: number; y: number; vx: number; vy: number; dmg: number };
export type Enemy = { x: number; y: number; hx: number; hy: number; hp: number; maxHp: number; kind: number; diving: boolean; t: number; boss: boolean; r: number; fireCd: number; speed: number; damage: number; scoreValue: number };
export type Drop = { x: number; y: number; type: PowerUpType };
export type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string };
export type GameSettings = { sound: boolean; music: boolean; touchControls: boolean };

export type GameState = {
  state: GameStatus; level: number; score: number; lives: number; bombs: number; weapon: number;
  px: number; py: number; fireCd: number; inv: number; bombFlash: number; timer: number;
  bullets: Bullet[]; eBullets: Bullet[]; enemies: Enemy[]; drops: Drop[]; parts: Particle[];
  kills: number; startedAt: number; elapsed: number; finishSaved: boolean;
};
