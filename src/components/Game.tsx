import { useCallback, useEffect, useRef, useState } from "react";
import { GameAudio } from "@/game/audio";
import { readRecords, readSettings, saveRecord, saveSettings } from "@/game/storage";
import type { Bullet, Drop, Enemy, GameRecord, GameSettings, GameStatus, HudState, Particle } from "@/game/types";

const W = 720;
const H = 900;
const STORAGE_LABEL = "GALACTIC ACE";

export function enemyHp(level: number) {
  return level <= 15 ? 1 : 1 + Math.floor((level - 15) / 5) + 1;
}
export function bossHp(level: number) {
  return 600 + (level / 10 - 1) * 300;
}

type Panel = "menu" | "instructions" | "settings" | "records";
type Runtime = {
  state: GameStatus; level: number; score: number; lives: number; bombs: number; weapon: number;
  px: number; py: number; fireCd: number; inv: number; bombFlash: number; timer: number;
  bullets: Bullet[]; eBullets: Bullet[]; enemies: Enemy[]; drops: Drop[]; parts: Particle[];
  kills: number; startedAt: number; elapsed: number; finishSaved: boolean;
};

const initialHud: HudState = { level: 1, score: 0, lives: 3, bombs: 3, weapon: 1, state: "menu", bossHp: 0, bossMax: 0, kills: 0 };
const buttonClass = "rounded-lg border border-cyan-300/30 bg-cyan-400/10 px-4 py-2 text-sm font-bold text-cyan-100 transition hover:bg-cyan-300/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300";

export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runtimeRef = useRef<Runtime | null>(null);
  const keysRef = useRef(new Set<string>());
  const mouseRef = useRef({ x: W / 2, y: H / 2, down: false });
  const audioRef = useRef<GameAudio | null>(null);
  const startRef = useRef<() => void>(() => {});
  const [hud, setHud] = useState<HudState>(initialHud);
  const [panel, setPanel] = useState<Panel>("menu");
  const [records, setRecords] = useState<GameRecord[]>([]);
  const [settings, setSettings] = useState<GameSettings>({ sound: true, music: true, touchControls: true });

  useEffect(() => {
    setRecords(readRecords());
    const stored = readSettings();
    setSettings(stored);
    const audio = new GameAudio();
    audio.configure(stored.sound, stored.music);
    audioRef.current = audio;
    return () => { audio.dispose(); audioRef.current = null; };
  }, []);

  const changeSetting = useCallback((key: keyof GameSettings, value: boolean) => {
    setSettings((current) => {
      const next = { ...current, [key]: value };
      saveSettings(next);
      audioRef.current?.configure(next.sound, next.music);
      return next;
    });
  }, []);

  const startGame = useCallback(() => {
    const g = runtimeRef.current;
    if (!g) return;
    Object.assign(g, {
      state: "playing", level: 1, score: 0, lives: 3, bombs: 3, weapon: 1,
      px: W / 2, py: H - 90, fireCd: 0, inv: 100, bombFlash: 0, timer: 0,
      bullets: [], eBullets: [], enemies: [], drops: [], parts: [], kills: 0,
      startedAt: Date.now(), elapsed: 0, finishSaved: false,
    });
    keysRef.current.clear();
    mouseRef.current.down = false;
    setPanel("menu");
    audioRef.current?.configure(settings.sound, settings.music);
    audioRef.current?.startMusic();
    setHud({ ...initialHud, state: "playing" });
  }, [settings]);

  useEffect(() => { startRef.current = startGame; }, [startGame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const keys = keysRef.current;
    const mouse = mouseRef.current;
    const stars = Array.from({ length: 150 }, () => ({ x: Math.random() * W, y: Math.random() * H, size: Math.random() * 2 + 0.4, speed: Math.random() * 1.5 + 0.5 }));
    const g: Runtime = {
      state: "menu", level: 1, score: 0, lives: 3, bombs: 3, weapon: 1,
      px: W / 2, py: H - 90, fireCd: 0, inv: 0, bombFlash: 0, timer: 0,
      bullets: [], eBullets: [], enemies: [], drops: [], parts: [],
      kills: 0, startedAt: 0, elapsed: 0, finishSaved: false,
    };
    runtimeRef.current = g;

    const makeEnemy = (hx: number, hy: number, level: number, row = 0): Enemy => {
      const kind = (row + Math.floor(Math.random() * 3)) % 3;
      const hp = enemyHp(level) + (kind === 2 ? 2 : kind === 1 ? 0 : 1) + (level > 20 && row === 0 ? 1 : 0);
      return {
        x: hx, y: -40 - Math.random() * 220, hx, hy, hp, maxHp: hp,
        kind, diving: false, t: Math.random() * 100, boss: false, r: kind === 2 ? 19 : 15,
        fireCd: 90 + Math.random() * 190,
      };
    };

    const spawnLevel = () => {
      g.enemies = []; g.eBullets = []; g.bullets = [];
      const level = g.level;
      if (level % 10 === 0) {
        const hp = bossHp(level);
        g.enemies.push({ x: W / 2, y: -100, hx: W / 2, hy: 165, hp, maxHp: hp, kind: level / 10, diving: false, t: 0, boss: true, r: 76, fireCd: 55 });
        const count = Math.min(4 + level / 10, 9);
        for (let i = 0; i < count; i++) {
          const x = 65 + i * ((W - 130) / Math.max(1, count - 1));
          g.enemies.push(makeEnemy(x, 300 + (i % 2) * 34, level, i));
        }
        audioRef.current?.boss();
        return;
      }
      const rows = Math.min(3 + Math.floor(level / 6), 7);
      const cols = Math.min(6 + Math.floor(level / 8), 10);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = W / 2 + (col - (cols - 1) / 2) * 56;
          g.enemies.push(makeEnemy(x, 90 + row * 46, level, row));
        }
      }
    };

    const burst = (x: number, y: number, count: number, color: string) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 5 + 1;
        g.parts.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 25 + Math.random() * 35, color });
      }
    };

    const fire = () => {
      const dx = mouse.x - g.px, dy = mouse.y - g.py;
      const angle = dy < -10 ? Math.atan2(dy, dx) : -Math.PI / 2;
      const spreads = g.weapon === 1 ? [0] : g.weapon === 2 ? [-0.07, 0.07] : g.weapon === 3 ? [-0.15, 0, 0.15] : g.weapon === 4 ? [-0.25, -0.08, 0.08, 0.25] : [-0.35, -0.18, 0, 0.18, 0.35];
      for (const spread of spreads) {
        g.bullets.push({ x: g.px, y: g.py - 20, vx: Math.cos(angle + spread) * 13, vy: Math.sin(angle + spread) * 13, dmg: g.weapon >= 5 ? 2 : 1 });
      }
      g.fireCd = Math.max(5, 12 - g.weapon);
      audioRef.current?.shoot();
    };

    const useBomb = () => {
      if (g.state !== "playing" || g.bombs <= 0) return;
      g.bombs--; g.bombFlash = 22; g.eBullets = [];
      for (const enemy of g.enemies) {
        enemy.hp -= enemy.boss ? 140 : 999;
        burst(enemy.x, enemy.y, 9, "#ffb347");
      }
      audioRef.current?.explosion();
    };

    const hitPlayer = () => {
      if (g.inv > 0 || g.state !== "playing") return;
      burst(g.px, g.py, 36, "#4fd1ff");
      g.lives--; g.inv = 125; g.weapon = Math.max(1, g.weapon - 1);
      audioRef.current?.hit();
      if (g.lives <= 0) g.state = "gameover";
    };

    const drawShip = (x: number, y: number) => {
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = "#ff8a3d"; ctx.beginPath(); ctx.moveTo(-6, 18); ctx.lineTo(0, 34 + Math.random() * 5); ctx.lineTo(6, 18); ctx.fill();
      ctx.fillStyle = "#d8efff"; ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(9, 4); ctx.lineTo(23, 15); ctx.lineTo(23, 20); ctx.lineTo(6, 16); ctx.lineTo(-6, 16); ctx.lineTo(-23, 20); ctx.lineTo(-23, 15); ctx.lineTo(-9, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#2b8cff"; ctx.fillRect(-20, 10, 4, 8); ctx.fillRect(16, 10, 4, 8);
      ctx.fillStyle = "#4fd1ff"; ctx.beginPath(); ctx.ellipse(0, -5, 4, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const drawEnemy = (enemy: Enemy) => {
      ctx.save(); ctx.translate(enemy.x, enemy.y);
      const flap = Math.sin(enemy.t / 6) * 4;
      const colors = ["#7cff6b", "#ffe14d", "#ff6b6b"];
      const color = colors[enemy.kind] ?? "#fff";
      ctx.fillStyle = color;
      if (enemy.kind === 1) {
        ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(16, 12); ctx.lineTo(0, 7); ctx.lineTo(-16, 12); ctx.closePath(); ctx.fill();
      } else if (enemy.kind === 2) {
        ctx.beginPath(); ctx.moveTo(-20, -5 + flap); ctx.lineTo(-7, -12); ctx.lineTo(0, -3); ctx.lineTo(7, -12); ctx.lineTo(20, -5 + flap); ctx.lineTo(12, 13); ctx.lineTo(-12, 13); ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.moveTo(-16, -4 + flap); ctx.lineTo(-6, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(16, -4 + flap); ctx.lineTo(6, 0); ctx.lineTo(6, 8); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, 0, 9, 12, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#120018"; ctx.fillRect(-5, -4, 3, 4); ctx.fillRect(2, -4, 3, 4);
      if (enemy.maxHp > 1) {
        ctx.fillStyle = "#25152d"; ctx.fillRect(-12, -21, 24, 3);
        ctx.fillStyle = color; ctx.fillRect(-12, -21, 24 * Math.max(0, enemy.hp / enemy.maxHp), 3);
      }
      ctx.restore();
    };

    const drawBoss = (enemy: Enemy) => {
      ctx.save(); ctx.translate(enemy.x, enemy.y);
      const pulse = Math.sin(enemy.t / 10) * 5;
      ctx.fillStyle = "#43115f"; ctx.beginPath(); ctx.ellipse(0, 0, 90 + pulse, 48, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#9c36c9"; ctx.beginPath(); ctx.ellipse(0, -10, 62, 36, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff5ef0"; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 28, 25, 7, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = "#ffe14d"; ctx.beginPath(); ctx.arc(0, -10, 17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(Math.cos(enemy.t / 20) * 6, -10, 7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const saveFinishedGame = () => {
      if (g.finishSaved) return;
      g.finishSaved = true;
      g.elapsed = Math.max(1, Math.round((Date.now() - g.startedAt) / 1000));
      const record: GameRecord = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, date: new Date().toISOString(), score: g.score, level: Math.min(g.level, 50), kills: g.kills, duration: g.elapsed };
      setRecords(saveRecord(record));
    };

    const update = () => {
      for (const star of stars) {
        star.y += star.speed * (g.state === "playing" ? 2.2 : 0.65);
        if (star.y > H) { star.y = 0; star.x = Math.random() * W; }
      }
      g.parts = g.parts.filter((p) => { p.x += p.vx; p.y += p.vy; p.vx *= 0.96; p.vy *= 0.96; return --p.life > 0; });
      if (g.bombFlash > 0) g.bombFlash--;
      if (g.state === "gameover" || g.state === "victory") { saveFinishedGame(); return; }
      if (g.state === "levelclear") {
        if (--g.timer <= 0) {
          g.level++;
          if (g.level > 50) { g.state = "victory"; return; }
          g.state = "playing"; spawnLevel();
        }
        return;
      }
      if (g.state !== "playing") return;
      g.elapsed = Math.floor((Date.now() - g.startedAt) / 1000);
      const level = g.level;
      const moveSpeed = 6.2;
      if (keys.has("arrowleft") || keys.has("a")) g.px -= moveSpeed;
      if (keys.has("arrowright") || keys.has("d")) g.px += moveSpeed;
      if (keys.has("arrowup") || keys.has("w")) g.py -= moveSpeed;
      if (keys.has("arrowdown") || keys.has("s")) g.py += moveSpeed;
      g.px = Math.max(24, Math.min(W - 24, g.px));
      g.py = Math.max(H / 2, Math.min(H - 34, g.py));
      if (g.inv > 0) g.inv--;
      if (g.fireCd > 0) g.fireCd--;
      if (mouse.down && g.fireCd <= 0) fire();

      g.bullets = g.bullets.filter((b) => { b.x += b.vx; b.y += b.vy; return b.y > -24 && b.x > -24 && b.x < W + 24; });
      g.eBullets = g.eBullets.filter((b) => { b.x += b.vx; b.y += b.vy; return b.y < H + 24 && b.y > -24 && b.x > -24 && b.x < W + 24; });

      const diveChance = 0.0008 + level * 0.00028;
      const enemySpeed = 1 + level * 0.055;
      for (const enemy of g.enemies) {
        enemy.t++;
        if (enemy.boss) {
          enemy.x += (enemy.hx + Math.sin(enemy.t / 58) * 220 - enemy.x) * 0.03;
          enemy.y += (enemy.hy - enemy.y) * 0.03;
          if (--enemy.fireCd <= 0) {
            const phase = enemy.hp / enemy.maxHp < 0.5 ? 2 : 1;
            const count = 12 + enemy.kind * 2 + phase * 4;
            const offset = enemy.t / 20;
            for (let i = 0; i < count; i++) {
              const angle = offset + (i / count) * Math.PI * 2;
              const speed = 2.5 + enemy.kind * 0.25;
              g.eBullets.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, dmg: 1 });
            }
            const angle = Math.atan2(g.py - enemy.y, g.px - enemy.x);
            for (let k = -1; k <= 1; k++) g.eBullets.push({ x: enemy.x, y: enemy.y + 40, vx: Math.cos(angle + k * 0.16) * 5, vy: Math.sin(angle + k * 0.16) * 5, dmg: 1 });
            enemy.fireCd = Math.max(24, 72 - enemy.kind * 7 - phase * 11);
          }
          continue;
        }
        if (!enemy.diving) {
          const targetX = enemy.hx + Math.sin(enemy.t / (enemy.kind === 1 ? 28 : 48)) * (enemy.kind === 1 ? 85 : 32);
          enemy.x += (targetX - enemy.x) * (enemy.kind === 1 ? 0.09 : 0.05);
          enemy.y += (enemy.hy - enemy.y) * 0.05;
          if (Math.random() < diveChance * (enemy.kind === 1 ? 1.5 : 1) && enemy.y > 50) enemy.diving = true;
        } else {
          enemy.y += (enemy.kind === 1 ? 3.4 : 2.4) * enemySpeed;
          const chase = enemy.kind === 2 ? 0.09 : 0.05;
          enemy.x += Math.sign(g.px - enemy.x) * Math.min((enemy.kind === 2 ? 3 : 2) * enemySpeed, Math.abs(g.px - enemy.x) * chase) + Math.sin(enemy.t / 12) * (enemy.kind === 1 ? 3 : 1.6);
          if (enemy.y > H + 30) { enemy.y = -30; enemy.diving = false; }
        }
        if (--enemy.fireCd <= 0) {
          const angle = Math.atan2(g.py - enemy.y, g.px - enemy.x);
          const speed = 2.8 + level * 0.055 + (enemy.kind === 1 ? 0.7 : 0);
          g.eBullets.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, dmg: 1 });
          enemy.fireCd = Math.max(42, 300 - level * 4) + Math.random() * 140;
        }
        if (Math.hypot(enemy.x - g.px, enemy.y - g.py) < enemy.r + 14) { enemy.hp = 0; hitPlayer(); }
      }

      for (const bullet of g.bullets) {
        for (const enemy of g.enemies) {
          if (enemy.hp > 0 && Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y) < enemy.r) {
            const weakSpot = enemy.boss && Math.abs(bullet.x - enemy.x) < 18 && bullet.y > enemy.y - 23 && bullet.y < enemy.y + 8;
            enemy.hp -= bullet.dmg * (weakSpot ? 2 : 1);
            bullet.y = -999;
            if (enemy.boss) burst(bullet.x, bullet.y + 999, 2, "#ff5ef0");
            break;
          }
        }
      }

      const survivors: Enemy[] = [];
      for (const enemy of g.enemies) {
        if (enemy.hp > 0) { survivors.push(enemy); continue; }
        g.kills++;
        if (enemy.boss) {
          burst(enemy.x, enemy.y, 150, "#ff5ef0");
          g.score += 5000 * enemy.kind;
          g.drops.push({ x: enemy.x - 42, y: enemy.y, type: "weapon" }, { x: enemy.x, y: enemy.y, type: "bomb" }, { x: enemy.x + 42, y: enemy.y, type: "bomb" }, { x: enemy.x, y: enemy.y - 30, type: "life" });
          g.weapon = 5; g.bombs = Math.min(9, g.bombs + 3);
          audioRef.current?.explosion();
        } else {
          burst(enemy.x, enemy.y, 16, ["#7cff6b", "#ffe14d", "#ff6b6b"][enemy.kind] ?? "#fff");
          g.score += (enemy.kind === 2 ? 180 : enemy.kind === 1 ? 140 : 100) * (enemy.diving ? 2 : 1) * (1 + Math.floor(level / 10));
          audioRef.current?.explosion();
          const chance = Math.random();
          if (chance < 0.045) g.drops.push({ x: enemy.x, y: enemy.y, type: "weapon" });
          else if (chance < 0.065) g.drops.push({ x: enemy.x, y: enemy.y, type: "bomb" });
          else if (chance < 0.075) g.drops.push({ x: enemy.x, y: enemy.y, type: "life" });
        }
      }
      g.enemies = survivors;

      for (const bullet of g.eBullets) {
        if (Math.hypot(bullet.x - g.px, bullet.y - g.py) < 15) { bullet.y = H + 999; hitPlayer(); }
      }
      g.drops = g.drops.filter((drop) => {
        drop.y += 2.1;
        if (Math.hypot(drop.x - g.px, drop.y - g.py) < 29) {
          if (drop.type === "weapon") g.weapon = Math.min(5, g.weapon + 1);
          else if (drop.type === "bomb") g.bombs = Math.min(9, g.bombs + 1);
          else g.lives = Math.min(6, g.lives + 1);
          g.score += 250;
          audioRef.current?.pickup();
          return false;
        }
        return drop.y < H + 24;
      });

      if (g.enemies.length === 0 && g.state === "playing") { g.state = "levelclear"; g.timer = 110; }
    };

    const draw = () => {
      ctx.fillStyle = "#05030f"; ctx.fillRect(0, 0, W, H);
      const glow = ctx.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, 620);
      glow.addColorStop(0, "rgba(43,18,84,.22)"); glow.addColorStop(1, "rgba(5,3,15,0)");
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
      for (const star of stars) { ctx.fillStyle = `rgba(200,220,255,${star.size / 2.5})`; ctx.fillRect(star.x, star.y, star.size, star.size * 2); }
      for (const p of g.parts) { ctx.globalAlpha = Math.min(1, p.life / 30); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 3, 3); }
      ctx.globalAlpha = 1;
      for (const drop of g.drops) {
        ctx.fillStyle = drop.type === "weapon" ? "#4fd1ff" : drop.type === "bomb" ? "#ff8a3d" : "#7cff6b";
        ctx.beginPath(); ctx.arc(drop.x, drop.y, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#05030f"; ctx.font = "bold 13px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(drop.type === "weapon" ? "P" : drop.type === "bomb" ? "B" : "♥", drop.x, drop.y + 1);
      }
      for (const enemy of g.enemies) (enemy.boss ? drawBoss : drawEnemy)(enemy);
      ctx.fillStyle = "#9ff"; for (const b of g.bullets) ctx.fillRect(b.x - 1.5, b.y - 6, 3, 12);
      ctx.fillStyle = "#ff4d6d"; for (const b of g.eBullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill(); }
      if (g.state === "playing" || g.state === "paused" || g.state === "levelclear") {
        if (g.inv === 0 || Math.floor(g.inv / 5) % 2 === 0) drawShip(g.px, g.py);
        ctx.strokeStyle = "rgba(79,209,255,.6)"; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 10, 0, Math.PI * 2);
        ctx.moveTo(mouse.x - 15, mouse.y); ctx.lineTo(mouse.x + 15, mouse.y); ctx.moveTo(mouse.x, mouse.y - 15); ctx.lineTo(mouse.x, mouse.y + 15); ctx.stroke();
      }
      if (g.bombFlash > 0) { ctx.fillStyle = `rgba(255,200,120,${g.bombFlash / 25})`; ctx.fillRect(0, 0, W, H); }
      if (g.state === "levelclear") {
        ctx.fillStyle = "#ffe14d"; ctx.font = "bold 40px monospace"; ctx.textAlign = "center"; ctx.fillText(`NIVEL ${g.level} SUPERADO`, W / 2, H / 2);
        if ((g.level + 1) % 10 === 0) { ctx.fillStyle = "#ff5ef0"; ctx.font = "bold 24px monospace"; ctx.fillText("⚠ SE ACERCA UN JEFE ⚠", W / 2, H / 2 + 50); }
      }
    };

    let raf = 0, frame = 0;
    const loop = () => {
      update(); draw();
      if (++frame % 5 === 0) {
        const boss = g.enemies.find((enemy) => enemy.boss);
        setHud({ level: g.level, score: g.score, lives: g.lives, bombs: g.bombs, weapon: g.weapon, state: g.state, bossHp: boss ? Math.max(0, boss.hp) : 0, bossMax: boss?.maxHp ?? 0, kills: g.kills });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === " " || key.startsWith("arrow")) event.preventDefault();
      if ((key === "escape" || key === "p") && !event.repeat) {
        if (g.state === "playing") { g.state = "paused"; mouse.down = false; }
        else if (g.state === "paused") g.state = "playing";
        return;
      }
      if (key === " " && !event.repeat) { useBomb(); return; }
      keys.add(key);
    };
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    const updatePointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * W;
      const y = ((event.clientY - rect.top) / rect.height) * H;
      mouse.x = x; mouse.y = y;
      if (event.pointerType === "touch" && g.state === "playing") {
        g.px = Math.max(24, Math.min(W - 24, x));
        g.py = Math.max(H / 2, Math.min(H - 34, y));
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      updatePointer(event);
      if (g.state === "playing") mouse.down = true;
    };
    const onPointerUp = () => { mouse.down = false; };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("pointermove", updatePointer);
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("pointermove", updatePointer);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      runtimeRef.current = null;
    };
  }, []);

  const holdKey = (key: string, pressed: boolean) => {
    if (pressed) keysRef.current.add(key);
    else keysRef.current.delete(key);
  };
  const togglePause = () => {
    const g = runtimeRef.current;
    if (!g) return;
    if (g.state === "playing") { g.state = "paused"; mouseRef.current.down = false; }
    else if (g.state === "paused") g.state = "playing";
    setHud((current) => ({ ...current, state: g.state }));
  };
  const activateBomb = () => {
    if (hud.state !== "playing") return;
    window.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
  };
  const bestScore = records[0]?.score ?? 0;
  const durationLabel = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#020108] px-2 py-3 font-mono text-white sm:px-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(73,28,125,.25),transparent_55%)]" />
      <div className="relative z-10 mb-2 flex w-full max-w-[720px] items-center justify-between gap-2 text-[10px] tracking-widest text-cyan-100 sm:text-xs">
        <span className="font-black text-cyan-300">✦ GALACTIC ACE</span>
        <span>50 LEVELS · SPACE DEFENSE</span>
        <button className={buttonClass + " pointer-events-auto px-3 py-1"} onClick={togglePause} disabled={hud.state !== "playing" && hud.state !== "paused"}>
          {hud.state === "paused" ? "REANUDAR" : "PAUSA"}
        </button>
      </div>

      <section className="relative z-10 w-full max-w-[720px] overflow-hidden rounded-xl border border-cyan-400/30 bg-[#05030f] shadow-[0_0_55px_rgba(79,209,255,.16)]" style={{ aspectRatio: "4 / 5", maxHeight: "min(82vh, 900px)" }}>
        <canvas ref={canvasRef} width={W} height={H} aria-label="Campo de juego Galactic Ace" className="h-full w-full touch-none" />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-1 bg-gradient-to-b from-black/75 to-transparent px-2 py-3 text-[9px] font-bold tracking-wide sm:px-4 sm:text-sm">
          <span>NIVEL <b className="text-yellow-300">{hud.level}</b>/50</span>
          <span>PUNTOS <b className="text-cyan-300">{hud.score.toLocaleString("es-CO")}</b></span>
          <span>❤ {hud.lives} · 💣 {hud.bombs} · ARMA {"▮".repeat(hud.weapon)}</span>
        </div>
        {hud.bossMax > 0 && (hud.state === "playing" || hud.state === "paused") && (
          <div className="pointer-events-none absolute inset-x-8 top-12">
            <div className="mb-1 text-center text-[10px] font-bold text-fuchsia-200">JEFE ALIENÍGENA · {Math.ceil(hud.bossHp)} / {hud.bossMax}</div>
            <div className="h-2 overflow-hidden rounded-full bg-fuchsia-950"><div className="h-full rounded-full bg-fuchsia-500 transition-[width]" style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMax) * 100)}%` }} /></div>
          </div>
        )}

        {hud.state === "playing" && settings.touchControls && (
          <div className="absolute inset-x-3 bottom-3 flex items-end justify-between sm:hidden">
            <div className="grid grid-cols-3 gap-1">
              <span />
              <button aria-label="Mover arriba" className={buttonClass} onPointerDown={() => holdKey("arrowup", true)} onPointerUp={() => holdKey("arrowup", false)} onPointerLeave={() => holdKey("arrowup", false)}>▲</button>
              <span />
              <button aria-label="Mover izquierda" className={buttonClass} onPointerDown={() => holdKey("arrowleft", true)} onPointerUp={() => holdKey("arrowleft", false)} onPointerLeave={() => holdKey("arrowleft", false)}>◀</button>
              <button aria-label="Mover abajo" className={buttonClass} onPointerDown={() => holdKey("arrowdown", true)} onPointerUp={() => holdKey("arrowdown", false)} onPointerLeave={() => holdKey("arrowdown", false)}>▼</button>
              <button aria-label="Mover derecha" className={buttonClass} onPointerDown={() => holdKey("arrowright", true)} onPointerUp={() => holdKey("arrowright", false)} onPointerLeave={() => holdKey("arrowright", false)}>▶</button>
            </div>
            <button className="rounded-full border border-orange-300/60 bg-orange-400/20 px-4 py-4 text-xs font-black text-orange-100 shadow-lg" onPointerDown={() => { mouseRef.current.down = true; }} onPointerUp={() => { mouseRef.current.down = false; }} onPointerLeave={() => { mouseRef.current.down = false; }}>FUEGO</button>
          </div>
        )}

        {(hud.state === "menu" || hud.state === "gameover" || hud.state === "victory" || hud.state === "paused" || panel !== "menu") && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#03020b]/85 p-3 backdrop-blur-sm sm:p-6">
            <div className="w-full max-w-md rounded-2xl border border-cyan-300/25 bg-[#0a0820]/95 p-4 text-center shadow-[0_0_50px_rgba(79,209,255,.12)] sm:p-7">
              {panel === "instructions" ? (
                <>
                  <p className="mb-2 text-xs font-bold tracking-[.3em] text-cyan-300">MANUAL DE PILOTO</p>
                  <h2 className="mb-4 text-2xl font-black">CONTROLES</h2>
                  <div className="space-y-3 text-left text-sm text-slate-300">
                    <p><b className="text-cyan-200">Mover:</b> WASD, flechas o controles táctiles.</p>
                    <p><b className="text-cyan-200">Apuntar y disparar:</b> mantén presionado el ratón; en móvil arrastra la nave y usa FUEGO.</p>
                    <p><b className="text-cyan-200">Bomba:</b> barra espaciadora. Elimina enemigos normales y daña al jefe.</p>
                    <p><b className="text-cyan-200">Mejoras:</b> recoge P (arma), B (bomba) y ♥ (vida).</p>
                    <p><b className="text-cyan-200">Objetivo:</b> supera 50 niveles y derrota a los jefes de cada décimo nivel.</p>
                  </div>
                  <button className={buttonClass + " mt-6 w-full"} onClick={() => setPanel("menu")}>VOLVER</button>
                </>
              ) : panel === "settings" ? (
                <>
                  <p className="mb-2 text-xs font-bold tracking-[.3em] text-cyan-300">PREFERENCIAS</p>
                  <h2 className="mb-5 text-2xl font-black">CONFIGURACIÓN</h2>
                  <div className="space-y-4 text-left">
                    {([{ key: "sound", label: "Efectos de sonido" }, { key: "music", label: "Música de fondo" }, { key: "touchControls", label: "Controles táctiles" }] as const).map((item) => (
                      <label key={item.key} className="flex cursor-pointer items-center justify-between rounded-lg border border-white/10 bg-white/5 p-3 text-sm">
                        {item.label}
                        <input type="checkbox" checked={settings[item.key]} onChange={(event) => changeSetting(item.key, event.target.checked)} className="h-5 w-5 accent-cyan-400" />
                      </label>
                    ))}
                  </div>
                  <button className={buttonClass + " mt-6 w-full"} onClick={() => setPanel("menu")}>GUARDAR Y VOLVER</button>
                </>
              ) : panel === "records" ? (
                <>
                  <p className="mb-2 text-xs font-bold tracking-[.3em] text-cyan-300">SALÓN DE LA FAMA</p>
                  <h2 className="mb-4 text-2xl font-black">MEJORES PARTIDAS</h2>
                  <div className="mb-4 grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-lg bg-white/5 p-2"><b className="block text-lg text-cyan-200">{records.length}</b>Partidas</div>
                    <div className="rounded-lg bg-white/5 p-2"><b className="block text-lg text-yellow-200">{bestScore.toLocaleString("es-CO")}</b>Récord</div>
                    <div className="rounded-lg bg-white/5 p-2"><b className="block text-lg text-fuchsia-200">{Math.max(0, ...records.map((r) => r.level))}</b>Nivel máx.</div>
                  </div>
                  <div className="max-h-56 space-y-2 overflow-y-auto text-left">
                    {records.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">Aún no hay partidas guardadas. ¡Juega para aparecer aquí!</p> : records.map((record, index) => (
                      <div key={record.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 p-2 text-xs">
                        <span className="font-black text-cyan-200">#{index + 1}</span>
                        <span className="flex-1">Nivel {record.level} · {record.kills} bajas</span>
                        <span className="text-right font-bold text-yellow-200">{record.score.toLocaleString("es-CO")}<small className="block font-normal text-slate-400">{durationLabel(record.duration)}</small></span>
                      </div>
                    ))}
                  </div>
                  <button className={buttonClass + " mt-5 w-full"} onClick={() => setPanel("menu")}>VOLVER</button>
                </>
              ) : hud.state === "paused" ? (
                <>
                  <p className="mb-2 text-xs font-bold tracking-[.3em] text-cyan-300">PAUSA TÁCTICA</p>
                  <h2 className="mb-3 text-3xl font-black">PARTIDA EN PAUSA</h2>
                  <p className="mb-5 text-sm text-slate-300">Nivel {hud.level} · {hud.score.toLocaleString("es-CO")} puntos</p>
                  <button className={buttonClass + " w-full bg-cyan-400/20"} onClick={togglePause}>CONTINUAR</button>
                  <button className={buttonClass + " mt-2 w-full"} onClick={() => { const g = runtimeRef.current; if (g) g.state = "menu"; setHud((v) => ({ ...v, state: "menu" })); setPanel("menu"); }}>SALIR AL MENÚ</button>
                </>
              ) : hud.state === "gameover" || hud.state === "victory" ? (
                <>
                  <p className="mb-2 text-xs font-bold tracking-[.3em] text-cyan-300">{hud.state === "victory" ? "MISIÓN CUMPLIDA" : "SEÑAL PERDIDA"}</p>
                  <h2 className={`mb-3 text-3xl font-black ${hud.state === "victory" ? "text-yellow-200" : "text-rose-300"}`}>{hud.state === "victory" ? "¡VICTORIA!" : "GAME OVER"}</h2>
                  <p className="mb-5 text-sm text-slate-300">Puntuación: <b className="text-cyan-200">{hud.score.toLocaleString("es-CO")}</b> · Nivel {hud.level} · Bajas {hud.kills}</p>
                  <button className={buttonClass + " w-full bg-cyan-400/20"} onClick={() => startRef.current()}>JUGAR DE NUEVO</button>
                  <button className={buttonClass + " mt-2 w-full"} onClick={() => { setPanel("menu"); setHud((v) => ({ ...v, state: "menu" })); const g = runtimeRef.current; if (g) g.state = "menu"; }}>MENÚ PRINCIPAL</button>
                </>
              ) : (
                <>
                  <div className="mb-2 text-4xl text-cyan-300">✦</div>
                  <p className="mb-2 text-xs font-bold tracking-[.35em] text-cyan-300">{STORAGE_LABEL}</p>
                  <h1 className="mb-2 text-3xl font-black tracking-widest text-white sm:text-4xl">GALACTIC ACE</h1>
                  <p className="mb-6 text-xs tracking-[.2em] text-fuchsia-200">DEFENDE LA GALAXIA · 50 NIVELES</p>
                  <button className={buttonClass + " w-full bg-cyan-400/20 py-3 text-base"} onClick={() => startRef.current()}>INICIAR PARTIDA</button>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button className={buttonClass} onClick={() => setPanel("instructions")}>INSTRUCCIONES</button>
                    <button className={buttonClass} onClick={() => setPanel("records")}>RÉCORDS</button>
                    <button className={buttonClass} onClick={() => setPanel("settings")}>CONFIGURACIÓN</button>
                    <div className="flex items-center justify-center text-[10px] text-slate-500">RÉCORD: {bestScore.toLocaleString("es-CO")}</div>
                  </div>
                  <p className="mt-5 text-[10px] text-slate-500">WASD / FLECHAS · CLIC PARA DISPARAR · ESPACIO PARA BOMBA</p>
                </>
              )}
            </div>
          </div>
        )}
      </section>

      <div className="relative z-10 mt-3 flex w-full max-w-[720px] flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
        <span>MEJOR PUNTUACIÓN: <b className="text-yellow-200">{bestScore.toLocaleString("es-CO")}</b></span>
        <span>WASD / FLECHAS · CLIC + APUNTAR · ESPACIO = BOMBA</span>
      </div>
      <button className="sr-only" onClick={activateBomb}>Usar bomba</button>
    </main>
  );
}
