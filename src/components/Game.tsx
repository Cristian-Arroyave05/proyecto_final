import { useEffect, useRef, useState } from "react";

const W = 720;
const H = 900;

type Bullet = { x: number; y: number; vx: number; vy: number; dmg: number };
type Enemy = {
  x: number; y: number; hx: number; hy: number; hp: number; maxHp: number;
  kind: number; diving: boolean; t: number; boss: boolean; r: number; fireCd: number;
};
type Drop = { x: number; y: number; type: "weapon" | "bomb" | "life" };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; c: string };

export function enemyHp(level: number) {
  return level <= 15 ? 1 : 1 + Math.floor((level - 15) / 5) + 1;
}
export function bossHp(level: number) {
  return 600 + (level / 10 - 1) * 300;
}

type HudState = { level: number; score: number; lives: number; bombs: number; weapon: number; state: string; bossHp: number; bossMax: number };

export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hud, setHud] = useState<HudState>({ level: 1, score: 0, lives: 3, bombs: 3, weapon: 1, state: "menu", bossHp: 0, bossMax: 0 });
  const startRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const keys = new Set<string>();
    const mouse = { x: W / 2, y: 0, down: false };
    const stars = Array.from({ length: 120 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 2 + 0.5 }));
    const g = {
      state: "menu" as "menu" | "play" | "levelclear" | "over" | "win",
      level: 1, score: 0, lives: 3, bombs: 3, weapon: 1,
      px: W / 2, py: H - 90, fireCd: 0, inv: 0, bombFlash: 0, timer: 0,
      bullets: [] as Bullet[], eBullets: [] as Bullet[], enemies: [] as Enemy[],
      drops: [] as Drop[], parts: [] as Particle[],
    };

    const spawnLevel = () => {
      g.enemies = []; g.eBullets = []; g.bullets = [];
      const L = g.level;
      if (L % 10 === 0) {
        const hp = bossHp(L);
        g.enemies.push({ x: W / 2, y: -100, hx: W / 2, hy: 160, hp, maxHp: hp, kind: L / 10, diving: false, t: 0, boss: true, r: 70, fireCd: 60 });
        for (let i = 0; i < Math.min(4 + L / 10, 10); i++) {
          const hx = 80 + i * ((W - 160) / Math.max(1, Math.min(4 + L / 10, 10) - 1));
          g.enemies.push(mk(hx, 300, L));
        }
        return;
      }
      const rows = Math.min(3 + Math.floor(L / 6), 7);
      const cols = Math.min(6 + Math.floor(L / 8), 10);
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const hx = W / 2 + (c - (cols - 1) / 2) * 56;
          g.enemies.push(mk(hx, 90 + r * 46, L, r));
        }
    };
    const mk = (hx: number, hy: number, L: number, row = 0): Enemy => {
      const hp = enemyHp(L) + (L > 15 && row === 0 ? 1 : 0);
      return { x: hx, y: -50 - Math.random() * 300, hx, hy, hp, maxHp: hp, kind: row % 3, diving: false, t: Math.random() * 100, boss: false, r: 16, fireCd: 60 + Math.random() * 200 };
    };
    const start = () => {
      Object.assign(g, { state: "play", level: 1, score: 0, lives: 3, bombs: 3, weapon: 1, px: W / 2, py: H - 90, inv: 90, drops: [], parts: [] });
      spawnLevel();
    };
    startRef.current = start;

    const boom = (x: number, y: number, n: number, c: string) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = Math.random() * 5 + 1;
        g.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 30 + Math.random() * 30, c });
      }
    };

    const useBomb = () => {
      if (g.state !== "play" || g.bombs <= 0) return;
      g.bombs--; g.bombFlash = 20; g.eBullets = [];
      for (const e of g.enemies) {
        e.hp -= e.boss ? 120 : 999;
        boom(e.x, e.y, 10, "#ffb347");
      }
    };

    const fire = () => {
      const dx = mouse.x - g.px, dy = mouse.y - g.py;
      const a = dy < -10 ? Math.atan2(dy, dx) : -Math.PI / 2;
      const sp = 13, w = g.weapon;
      const spreads = w === 1 ? [0] : w === 2 ? [-0.06, 0.06] : w === 3 ? [-0.15, 0, 0.15] : w === 4 ? [-0.25, -0.08, 0.08, 0.25] : [-0.35, -0.18, 0, 0.18, 0.35];
      const dmg = w >= 5 ? 2 : 1;
      for (const s of spreads) g.bullets.push({ x: g.px, y: g.py - 20, vx: Math.cos(a + s) * sp, vy: Math.sin(a + s) * sp, dmg });
      g.fireCd = Math.max(4, 11 - w);
    };

    const hitPlayer = () => {
      if (g.inv > 0) return;
      boom(g.px, g.py, 40, "#4fd1ff");
      g.lives--; g.inv = 120; g.weapon = Math.max(1, g.weapon - 1);
      if (g.lives <= 0) g.state = "over";
    };

    const update = () => {
      for (const s of stars) { s.y += s.s * (g.state === "play" ? 2 : 1); if (s.y > H) { s.y = 0; s.x = Math.random() * W; } }
      g.parts = g.parts.filter((p) => { p.x += p.vx; p.y += p.vy; p.vx *= 0.96; p.vy *= 0.96; return --p.life > 0; });
      if (g.bombFlash > 0) g.bombFlash--;
      if (g.state === "levelclear") {
        if (--g.timer <= 0) { g.level++; if (g.level > 50) { g.state = "win"; return; } g.state = "play"; spawnLevel(); }
        return;
      }
      if (g.state !== "play") return;
      const L = g.level;
      const sp = 6;
      if (keys.has("arrowleft") || keys.has("a")) g.px -= sp;
      if (keys.has("arrowright") || keys.has("d")) g.px += sp;
      if (keys.has("arrowup") || keys.has("w")) g.py -= sp;
      if (keys.has("arrowdown") || keys.has("s")) g.py += sp;
      g.px = Math.max(20, Math.min(W - 20, g.px)); g.py = Math.max(H / 2, Math.min(H - 30, g.py));
      if (g.inv > 0) g.inv--;
      if (g.fireCd > 0) g.fireCd--;
      if (mouse.down && g.fireCd <= 0) fire();

      g.bullets = g.bullets.filter((b) => { b.x += b.vx; b.y += b.vy; return b.y > -20 && b.x > -20 && b.x < W + 20; });
      g.eBullets = g.eBullets.filter((b) => { b.x += b.vx; b.y += b.vy; return b.y < H + 20 && b.y > -20 && b.x > -20 && b.x < W + 20; });

      const diveChance = 0.0008 + L * 0.0003;
      const eSpeed = 1 + L * 0.06;
      for (const e of g.enemies) {
        e.t++;
        if (e.boss) {
          e.x += (e.hx + Math.sin(e.t / 60) * 220 - e.x) * 0.03;
          e.y += (e.hy - e.y) * 0.03;
          if (--e.fireCd <= 0) {
            const phase = e.hp / e.maxHp < 0.5 ? 2 : 1;
            const n = 10 + e.kind * 3 + phase * 4;
            const off = e.t / 20;
            for (let i = 0; i < n; i++) {
              const a = off + (i / n) * Math.PI * 2;
              g.eBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * (2.5 + e.kind * 0.3), vy: Math.sin(a) * (2.5 + e.kind * 0.3), dmg: 1 });
            }
            const ang = Math.atan2(g.py - e.y, g.px - e.x);
            for (let k = -1; k <= 1; k++) g.eBullets.push({ x: e.x, y: e.y + 40, vx: Math.cos(ang + k * 0.15) * 5, vy: Math.sin(ang + k * 0.15) * 5, dmg: 1 });
            e.fireCd = Math.max(25, 70 - e.kind * 8 - phase * 10);
          }
          continue;
        }
        if (!e.diving) {
          const tx = e.hx + Math.sin(e.t / 50) * 30;
          e.x += (tx - e.x) * 0.05; e.y += (e.hy - e.y) * 0.05;
          if (Math.random() < diveChance && e.y > 50) e.diving = true;
        } else {
          e.y += 2.5 * eSpeed;
          e.x += Math.sign(g.px - e.x) * Math.min(2 * eSpeed, Math.abs(g.px - e.x) * 0.05) + Math.sin(e.t / 12) * 2;
          if (e.y > H + 30) { e.y = -30; e.diving = false; }
        }
        if (--e.fireCd <= 0) {
          const ang = Math.atan2(g.py - e.y, g.px - e.x);
          const bs = 3 + L * 0.06;
          g.eBullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * bs, vy: Math.sin(ang) * bs, dmg: 1 });
          e.fireCd = Math.max(40, 300 - L * 5) + Math.random() * 150;
        }
        if (Math.hypot(e.x - g.px, e.y - g.py) < e.r + 14) { e.hp = 0; hitPlayer(); }
      }

      for (const b of g.bullets) {
        for (const e of g.enemies) {
          if (e.hp > 0 && Math.hypot(b.x - e.x, b.y - e.y) < e.r) {
            e.hp -= b.dmg; b.y = -999;
            if (e.boss) boom(b.x, b.y + 999, 2, "#ff5ef0");
            break;
          }
        }
      }
      const alive: Enemy[] = [];
      for (const e of g.enemies) {
        if (e.hp > 0) { alive.push(e); continue; }
        if (e.boss) {
          boom(e.x, e.y, 150, "#ff5ef0");
          g.score += 5000 * e.kind;
          g.drops.push({ x: e.x - 40, y: e.y, type: "weapon" }, { x: e.x, y: e.y, type: "bomb" }, { x: e.x + 40, y: e.y, type: "bomb" }, { x: e.x, y: e.y - 30, type: "life" });
          g.weapon = 5; g.bombs = Math.min(9, g.bombs + 3);
        } else {
          boom(e.x, e.y, 14, ["#7cff6b", "#ffe14d", "#ff6b6b"][e.kind] ?? "#fff");
          g.score += 100 * (e.diving ? 2 : 1) * (1 + Math.floor(L / 10));
          const r = Math.random();
          if (r < 0.04) g.drops.push({ x: e.x, y: e.y, type: "weapon" });
          else if (r < 0.055) g.drops.push({ x: e.x, y: e.y, type: "bomb" });
        }
      }
      g.enemies = alive;

      for (const b of g.eBullets) if (Math.hypot(b.x - g.px, b.y - g.py) < 12) { b.y = H + 999; hitPlayer(); }
      g.drops = g.drops.filter((d) => {
        d.y += 2;
        if (Math.hypot(d.x - g.px, d.y - g.py) < 28) {
          if (d.type === "weapon") g.weapon = Math.min(5, g.weapon + 1);
          else if (d.type === "bomb") g.bombs = Math.min(9, g.bombs + 1);
          else g.lives = Math.min(6, g.lives + 1);
          g.score += 250;
          return false;
        }
        return d.y < H + 20;
      });

      if (g.enemies.length === 0 && g.state === "play") { g.state = "levelclear"; g.timer = 120; }
    };

    const drawShip = (x: number, y: number) => {
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = "#ff8a3d"; ctx.beginPath(); ctx.moveTo(-6, 18); ctx.lineTo(0, 30 + Math.random() * 8); ctx.lineTo(6, 18); ctx.fill();
      ctx.fillStyle = "#cfe8ff"; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(8, 4); ctx.lineTo(22, 14); ctx.lineTo(22, 20); ctx.lineTo(6, 16); ctx.lineTo(-6, 16); ctx.lineTo(-22, 20); ctx.lineTo(-22, 14); ctx.lineTo(-8, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#2b8cff"; ctx.fillRect(-20, 10, 4, 8); ctx.fillRect(16, 10, 4, 8);
      ctx.fillStyle = "#4fd1ff"; ctx.beginPath(); ctx.ellipse(0, -4, 4, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    const drawAlien = (e: Enemy) => {
      ctx.save(); ctx.translate(e.x, e.y);
      const flap = Math.sin(e.t / 6) * 4;
      const col = ["#7cff6b", "#ffe14d", "#ff6b6b"][e.kind] ?? "#fff";
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-16, -4 + flap); ctx.lineTo(-6, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(16, -4 + flap); ctx.lineTo(6, 0); ctx.lineTo(6, 8); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 0, 9, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#120018"; ctx.fillRect(-5, -4, 3, 4); ctx.fillRect(2, -4, 3, 4);
      if (e.maxHp > 1) { ctx.fillStyle = "#fff"; ctx.fillRect(-10, -18, 20 * (e.hp / e.maxHp), 2); }
      ctx.restore();
    };
    const drawBoss = (e: Enemy) => {
      ctx.save(); ctx.translate(e.x, e.y);
      const p = Math.sin(e.t / 10) * 5;
      ctx.fillStyle = "#5a1a7a"; ctx.beginPath(); ctx.ellipse(0, 0, 90 + p, 45, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#b03bd6"; ctx.beginPath(); ctx.ellipse(0, -10, 60, 35, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff5ef0"; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 28, 25, 7, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = "#ffe14d"; ctx.beginPath(); ctx.arc(0, -10, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(Math.cos(e.t / 20) * 6, -10, 7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const draw = () => {
      ctx.fillStyle = "#05030f"; ctx.fillRect(0, 0, W, H);
      for (const s of stars) { ctx.fillStyle = `rgba(200,220,255,${s.s / 2.5})`; ctx.fillRect(s.x, s.y, s.s, s.s * 2); }
      for (const p of g.parts) { ctx.globalAlpha = Math.min(1, p.life / 30); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 3, 3); }
      ctx.globalAlpha = 1;
      for (const d of g.drops) {
        ctx.fillStyle = d.type === "weapon" ? "#4fd1ff" : d.type === "bomb" ? "#ff8a3d" : "#7cff6b";
        ctx.beginPath(); ctx.arc(d.x, d.y, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#000"; ctx.font = "bold 13px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(d.type === "weapon" ? "P" : d.type === "bomb" ? "B" : "♥", d.x, d.y + 1);
      }
      for (const e of g.enemies) (e.boss ? drawBoss : drawAlien)(e);
      ctx.fillStyle = "#9ff"; for (const b of g.bullets) ctx.fillRect(b.x - 1.5, b.y - 6, 3, 12);
      ctx.fillStyle = "#ff4d6d"; for (const b of g.eBullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill(); }
      if (g.state === "play" || g.state === "levelclear") {
        if (g.inv === 0 || Math.floor(g.inv / 5) % 2 === 0) drawShip(g.px, g.py);
        ctx.strokeStyle = "rgba(79,209,255,0.6)"; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 10, 0, Math.PI * 2); ctx.moveTo(mouse.x - 15, mouse.y); ctx.lineTo(mouse.x + 15, mouse.y); ctx.moveTo(mouse.x, mouse.y - 15); ctx.lineTo(mouse.x, mouse.y + 15); ctx.stroke();
      }
      if (g.bombFlash > 0) { ctx.fillStyle = `rgba(255,200,120,${g.bombFlash / 25})`; ctx.fillRect(0, 0, W, H); }
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      if (g.state === "levelclear") {
        ctx.fillStyle = "#ffe14d"; ctx.font = "bold 40px monospace"; ctx.fillText(`NIVEL ${g.level} SUPERADO`, W / 2, H / 2);
        const n = g.level + 1;
        if (n % 10 === 0) { ctx.fillStyle = "#ff5ef0"; ctx.font = "bold 26px monospace"; ctx.fillText("⚠ SE ACERCA UN JEFE ⚠", W / 2, H / 2 + 50); }
      }
    };

    let raf = 0, hudTick = 0;
    const loop = () => {
      update(); draw();
      if (++hudTick % 6 === 0) {
        const boss = g.enemies.find((e) => e.boss);
        setHud({ level: g.level, score: g.score, lives: g.lives, bombs: g.bombs, weapon: g.weapon, state: g.state, bossHp: boss ? Math.max(0, boss.hp) : 0, bossMax: boss?.maxHp ?? 0 });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const kd = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === " ") { e.preventDefault(); if (!e.repeat) useBomb(); return; }
      if (k.startsWith("arrow")) e.preventDefault();
      keys.add(k);
    };
    const ku = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const pos = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - r.left) / r.width) * W; mouse.y = ((e.clientY - r.top) / r.height) * H;
    };
    const md = (e: MouseEvent) => { pos(e); mouse.down = true; };
    const mu = () => { mouse.down = false; };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    canvas.addEventListener("mousemove", pos); canvas.addEventListener("mousedown", md); window.addEventListener("mouseup", mu);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku);
      canvas.removeEventListener("mousemove", pos); canvas.removeEventListener("mousedown", md); window.removeEventListener("mouseup", mu);
    };
  }, []);

  const overlay = hud.state === "menu" || hud.state === "over" || hud.state === "win";
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#020108] p-4 font-mono text-white">
      <div className="relative" style={{ height: "min(95vh, 900px)", aspectRatio: `${W} / ${H}` }}>
        <canvas ref={canvasRef} width={W} height={H} className="h-full w-full cursor-none rounded-lg border border-cyan-500/30 shadow-[0_0_40px_rgba(79,209,255,0.2)]" onContextMenu={(e) => e.preventDefault()} />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between p-3 text-sm">
          <div>NIVEL <span className="text-yellow-300">{hud.level}</span>/50</div>
          <div>PUNTOS <span className="text-cyan-300">{hud.score}</span></div>
          <div>❤ {hud.lives} · 💣 {hud.bombs} · ARMA {"▮".repeat(hud.weapon)}</div>
        </div>
        {hud.bossMax > 0 && hud.state === "play" && (
          <div className="pointer-events-none absolute inset-x-8 top-10">
            <div className="mb-1 text-center text-xs text-fuchsia-300">JEFE ALIENÍGENA · {Math.ceil(hud.bossHp)} / {hud.bossMax}</div>
            <div className="h-2 rounded bg-fuchsia-950"><div className="h-2 rounded bg-fuchsia-500" style={{ width: `${(hud.bossHp / hud.bossMax) * 100}%` }} /></div>
          </div>
        )}
        {overlay && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-black/70 text-center">
            <h1 className="text-5xl font-bold tracking-widest text-cyan-300">{hud.state === "over" ? "GAME OVER" : hud.state === "win" ? "¡VICTORIA!" : "STAR STRIKER"}</h1>
            {hud.state !== "menu" && <p className="text-xl">Puntos: {hud.score} · Nivel {hud.level}</p>}
            <div className="space-y-1 text-sm text-slate-300">
              <p>Mover: WASD o flechas</p>
              <p>Disparar: clic del ratón (apunta con el cursor)</p>
              <p>Bomba: barra espaciadora</p>
              <p>P = mejora de arma · B = bomba · ♥ = vida</p>
              <p>50 niveles · jefe cada 10 niveles</p>
            </div>
            <button onClick={() => startRef.current()} className="rounded bg-cyan-500 px-8 py-3 text-lg font-bold text-black hover:bg-cyan-300">
              {hud.state === "menu" ? "JUGAR" : "JUGAR DE NUEVO"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}