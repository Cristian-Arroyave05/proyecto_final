import type { GameState } from "./types";

export class GameManager {
  static createState(): GameState {
    return {
      state: "menu", level: 1, score: 0, lives: 3, bombs: 3, weapon: 1,
      px: 360, py: 810, fireCd: 0, inv: 0, bombFlash: 0, timer: 0,
      bullets: [], eBullets: [], enemies: [], drops: [], parts: [],
      kills: 0, startedAt: 0, elapsed: 0, finishSaved: false,
    };
  }

  static startNewGame(state: GameState): void {
    Object.assign(state, {
      state: "playing", level: 1, score: 0, lives: 3, bombs: 3, weapon: 1,
      px: 360, py: 810, fireCd: 0, inv: 100, bombFlash: 0, timer: 0,
      bullets: [], eBullets: [], enemies: [], drops: [], parts: [],
      kills: 0, startedAt: Date.now(), elapsed: 0, finishSaved: false,
    });
  }

  static pause(state: GameState): void {
    if (state.state === "playing") state.state = "paused";
  }

  static resume(state: GameState): void {
    if (state.state === "paused") state.state = "playing";
  }
}
