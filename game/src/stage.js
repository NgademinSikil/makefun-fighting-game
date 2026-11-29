// EMBER CLASH — stage.js
// The volcanic arena at dusk: a purple-orange sky, a low sun, a smoking
// volcano with a lava glow, a lava river along the floor, and embers drifting
// up. Also the hit-spark particles that burst on every landed blow.

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';

export class Embers {
  constructor(count = 46) {
    this.parts = [];
    for (let i = 0; i < count; i++) this.parts.push(this._spawn(true));
  }

  _spawn(anywhere) {
    return {
      x: Math.random() * VIEW_W,
      y: anywhere ? Math.random() * VIEW_H : VIEW_H + 10,
      vy: -(18 + Math.random() * 42),
      vx: (Math.random() - 0.5) * 22,
      r: 1 + Math.random() * 2.4,
      life: 4 + Math.random() * 5,
      hue: Math.random() < 0.7 ? '255,140,40' : '255,210,90',
    };
  }

  update(dt) {
    for (const p of this.parts) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0 || p.y < -12) Object.assign(p, this._spawn(false));
    }
  }

  draw(ctx) {
    for (const p of this.parts) {
      const a = Math.max(0, Math.min(0.85, p.life * 0.25));
      ctx.fillStyle = `rgba(${p.hue},${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export class Sparks {
  constructor() {
    this.parts = [];
  }

  burst(x, y, color, n = 16, speed = 320) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.65);
      this.parts.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 60,
        life: 0.28 + Math.random() * 0.22,
        max: 0.5,
        r: 2 + Math.random() * 3.5,
        color,
      });
    }
  }

  update(dt) {
    for (const p of this.parts) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 900 * dt;
      p.life -= dt;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
  }

  draw(ctx) {
    for (const p of this.parts) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

export function drawStage(ctx, t) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#1c1033');
  sky.addColorStop(0.45, '#57204a');
  sky.addColorStop(0.75, '#a83c2a');
  sky.addColorStop(1, '#e8702a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);

  // Low sun, half-sunk behind the volcano.
  const sunX = 640;
  const sunY = 430;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,214,120,0.95)');
  glow.addColorStop(0.35, 'rgba(255,150,60,0.55)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
  ctx.fill();

  // Distant ridge.
  ctx.fillStyle = '#3a1a33';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(180, 400);
  ctx.lineTo(330, 455);
  ctx.lineTo(520, 390);
  ctx.lineTo(700, 450);
  ctx.lineTo(900, 395);
  ctx.lineTo(1080, 452);
  ctx.lineTo(1280, 405);
  ctx.lineTo(1280, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // The volcano, left of centre, with a glowing crater.
  ctx.fillStyle = '#2a1226';
  ctx.beginPath();
  ctx.moveTo(60, GROUND_Y);
  ctx.lineTo(210, 300);
  ctx.lineTo(300, 262);
  ctx.lineTo(390, 300);
  ctx.lineTo(540, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  const lavaGlow = 0.55 + Math.sin(t * 2.2) * 0.2;
  ctx.fillStyle = `rgba(255,110,20,${lavaGlow})`;
  ctx.beginPath();
  ctx.ellipse(300, 272, 46, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Smoke curling from the crater.
  ctx.fillStyle = 'rgba(120,90,110,0.35)';
  for (let i = 0; i < 3; i++) {
    const sy = 250 - ((t * 14 + i * 26) % 78);
    const sx = 300 + Math.sin(t * 0.9 + i * 2.1) * 14 + i * 6;
    ctx.beginPath();
    ctx.arc(sx, sy, 13 + i * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rocky ground.
  const ground = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  ground.addColorStop(0, '#4a2c22');
  ground.addColorStop(0.25, '#33201c');
  ground.addColorStop(1, '#1a1210');
  ctx.fillStyle = ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#5d3a2c';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 5);
  // Scattered rocks.
  ctx.fillStyle = '#241612';
  const rocks = [[140, 648, 26], [330, 668, 18], [980, 652, 30], [1150, 672, 20], [620, 690, 16]];
  for (const [rx, ry, rr] of rocks) {
    ctx.beginPath();
    ctx.ellipse(rx, ry, rr, rr * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lava river glowing along the bottom edge.
  const lava = ctx.createLinearGradient(0, 0, VIEW_W, 0);
  lava.addColorStop(0, '#ff7a00');
  lava.addColorStop(0.5, '#ffb300');
  lava.addColorStop(1, '#ff7a00');
  ctx.fillStyle = lava;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(0, VIEW_H - 12, VIEW_W, 12);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,220,120,0.7)';
  for (let i = 0; i < 5; i++) {
    const bx = ((t * 30 + i * 260) % (VIEW_W + 80)) - 40;
    ctx.beginPath();
    ctx.arc(bx, VIEW_H - 6, 3 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}
