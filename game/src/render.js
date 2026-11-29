// EMBER CLASH — render.js
// Everything the eye sees: the fighters drawn as procedural vector sprites
// (no image files), the HUD (health bars, round pips, timer, super meters),
// the title and character-select screens, and the round banners.

import { BODY_H, BODY_W, GROUND_Y, MAX_HP, MAX_METER, VIEW_H, VIEW_W } from './config.js';
import { drawStage } from './stage.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- fighters -------------------------------------------------------------

function drawFighter(ctx, f, t) {
  const d = f.def;
  const dir = f.facing;
  const bob = f.state === 'walk' ? Math.abs(Math.sin(f.walkCycle)) * 3 : Math.sin(t * 2.4) * 1.5;
  const flash = f.flash > 0;

  ctx.save();
  ctx.translate(f.x, f.y - bob);

  // Shadow (drawn before the KO rotation, so it stays on the ground).
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, bob + 4, 46, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    // Lying flat on the ground, knocked out.
    ctx.translate(0, -14);
    ctx.rotate(dir * -Math.PI * 0.5 * 0.94);
    ctx.translate(0, 14);
  }

  const skin = flash ? '#ffffff' : d.skin;
  const main = flash ? '#ffffff' : d.main;
  const dark = flash ? '#dddddd' : d.dark;
  const accent = flash ? '#ffffff' : d.accent;

  // Legs.
  const step = f.state === 'walk' ? Math.sin(f.walkCycle) * 12 : 0;
  const kickOut = f.state === 'kick' && f.attack
    ? Math.min(1, Math.max(0, (f.attack.t * 60 - f.attack.move.startup) / 3)) * 46
    : 0;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  // Back leg.
  ctx.beginPath();
  ctx.moveTo(-6, -52);
  ctx.lineTo(-12 - step, 0);
  ctx.stroke();
  // Front leg (extends on a kick).
  ctx.beginPath();
  ctx.moveTo(6, -52);
  ctx.lineTo(12 + step + kickOut * dir, -kickOut * 0.35);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(12 + step + kickOut * dir, -kickOut * 0.35, 7, 0, Math.PI * 2);
  ctx.fill();

  // Torso: a gi top with a belt.
  ctx.fillStyle = main;
  roundRect(ctx, -24, -104, 48, 56, 10);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.fillRect(-24, -58, 48, 8);
  ctx.fillStyle = accent;
  ctx.fillRect(-24, -58, 48, 3);

  // Head with a crest: flame tuft for Ember, ice spikes for Frost.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(2 * dir, -118, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = d.hair;
  if (d.id === 'ember') {
    ctx.beginPath();
    ctx.moveTo(-12, -128);
    ctx.quadraticCurveTo(-2, -152, 8, -136);
    ctx.quadraticCurveTo(16, -128, 10, -122);
    ctx.quadraticCurveTo(0, -132, -12, -128);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-12, -128);
    ctx.lineTo(-4, -150);
    ctx.lineTo(2, -132);
    ctx.lineTo(10, -152);
    ctx.lineTo(14, -128);
    ctx.closePath();
    ctx.fill();
  }
  // Eyes: determined, facing the opponent.
  ctx.fillStyle = '#1a1210';
  ctx.beginPath();
  ctx.arc(8 * dir, -120, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Arms.
  const punchOut = f.state === 'punch' && f.attack
    ? Math.min(1, Math.max(0, (f.attack.t * 60 - f.attack.move.startup) / 2)) * 44
    : 0;
  const specialGlow = f.state === 'special' && f.attack ? Math.min(1, f.attack.t * 6) : 0;
  ctx.strokeStyle = skin;
  ctx.lineWidth = 11;
  if (f.state === 'block') {
    // Guard up, forearms crossed in front.
    ctx.beginPath();
    ctx.moveTo(-8, -92);
    ctx.lineTo(20 * dir, -108);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, -88);
    ctx.lineTo(24 * dir, -96);
    ctx.stroke();
    // Block shimmer.
    ctx.strokeStyle = 'rgba(160,220,255,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(30 * dir, -88, 26, -1.2, 1.2);
    ctx.stroke();
  } else {
    // Back arm.
    ctx.beginPath();
    ctx.moveTo(-10, -92);
    ctx.lineTo(-20 * dir, -70);
    ctx.stroke();
    // Front arm (extends on a jab, glows on a special).
    ctx.beginPath();
    ctx.moveTo(10, -94);
    ctx.lineTo((22 + punchOut) * dir, -92 - punchOut * 0.12);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc((22 + punchOut) * dir, -92 - punchOut * 0.12, 7.5, 0, Math.PI * 2);
    ctx.fill();
    if (specialGlow > 0) {
      ctx.fillStyle = d.id === 'ember'
        ? `rgba(255,110,20,${0.55 * specialGlow})`
        : `rgba(80,200,255,${0.55 * specialGlow})`;
      ctx.beginPath();
      ctx.arc((30 + punchOut) * dir, -92, 14 + 10 * specialGlow, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hit flash ring.
  if (f.flash > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -70, 52, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawProjectile(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.kind === 'fire') {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    g.addColorStop(0, 'rgba(255,240,160,0.95)');
    g.addColorStop(0.4, 'rgba(255,120,20,0.9)');
    g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath();
    ctx.arc(-6, 0, 9, 0, Math.PI * 2);
    ctx.arc(4, -4, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.rotate(p.vx > 0 ? 0.5 : -0.5);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    g.addColorStop(0, 'rgba(230,250,255,0.95)');
    g.addColorStop(0.5, 'rgba(80,200,255,0.85)');
    g.addColorStop(1, 'rgba(40,120,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(-14, -12);
    ctx.lineTo(-20, 0);
    ctx.lineTo(-14, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---- HUD ------------------------------------------------------------------

function healthBar(ctx, x, y, w, hp, ghost, flip, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, 22, 6);
  ctx.fill();
  // Ghost of recently lost health, draining behind the bar.
  ctx.fillStyle = '#e8e8e8';
  const gw = (ghost / MAX_HP) * w;
  if (flip) ctx.fillRect(x + w - gw, y, gw, 16);
  else ctx.fillRect(x, y, gw, 16);
  ctx.fillStyle = color;
  const hw = (hp / MAX_HP) * w;
  if (flip) ctx.fillRect(x + w - hw, y, hw, 16);
  else ctx.fillRect(x, y, hw, 16);
  // Segment ticks.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let i = 1; i < 5; i++) ctx.fillRect(x + (w / 5) * i - 1, y, 2, 16);
}

function drawPips(ctx, cx, wins, color) {
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(cx + (i - 0.5) * 26, 78, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? color : 'rgba(0,0,0,0.45)';
    ctx.fill();
    ctx.strokeStyle = '#f5e9d0';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawMeter(ctx, x, y, w, meter, color, label, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, 14, 5);
  ctx.fill();
  const ready = meter >= MAX_METER;
  ctx.fillStyle = ready ? '#ffd23d' : color;
  const mw = (meter / MAX_METER) * w;
  if (flip) ctx.fillRect(x + w - mw, y, mw, 10);
  else ctx.fillRect(x, y, mw, 10);
  ctx.fillStyle = '#f5e9d0';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(ready ? `${label} — SUPER READY!` : label, flip ? x + w : x, y + 28);
}

function drawHUD(ctx, game) {
  const { p1, p2 } = game;
  ctx.textBaseline = 'alphabetic';

  // Health bars.
  healthBar(ctx, 40, 26, 470, p1.hp, p1.ghostHp, false, '#ff5a2a');
  healthBar(ctx, 770, 26, 470, p2.hp, p2.ghostHp, true, '#2aa8ff');

  // Names.
  ctx.fillStyle = '#f5e9d0';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`P1 · ${p1.def.name}`, 40, 76);
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.def.name} · P2`, 1240, 76);

  // Timer in the middle.
  ctx.fillStyle = '#1a1210';
  ctx.beginPath();
  ctx.arc(640, 44, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f5e9d0';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = game.timer <= 10 && game.phase === 'fight' ? '#ff5040' : '#f5e9d0';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), 640, 55);

  // Round pips under the timer.
  drawPips(ctx, 556, p1.wins, '#ff5a2a');
  drawPips(ctx, 724, p2.wins, '#2aa8ff');

  // Super meters, bottom corners.
  drawMeter(ctx, 40, VIEW_H - 46, 300, p1.meter, '#ff7a00', 'P1 SUPER', false);
  drawMeter(ctx, 940, VIEW_H - 46, 300, p2.meter, '#35c8ff', 'P2 SUPER', true);

  // Controls strip, small and out of the way.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(410, VIEW_H - 56, 460, 44);
  ctx.fillStyle = '#e8dcc8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H super', 640, VIEW_H - 38);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; super', 640, VIEW_H - 20);
}

// ---- screens ---------------------------------------------------------------

function drawTitle(ctx, game, t) {
  drawStage(ctx, t);
  game.embers.draw(ctx);
  ctx.fillStyle = 'rgba(10,6,16,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  const pulse = 1 + Math.sin(t * 3) * 0.03;
  ctx.save();
  ctx.translate(640, 250);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText('EMBER', 0, -6);
  ctx.fillStyle = '#7fd8ff';
  ctx.fillText('CLASH', 0, 84);
  ctx.restore();
  ctx.fillStyle = '#f5e9d0';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('A two-player fighting game in a volcanic arena', 640, 400);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23d';
  ctx.fillText('Best of 3 rounds · 60 seconds · First to 2 round wins', 640, 440);
  ctx.fillStyle = '#e8dcc8';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H super', 640, 520);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; super', 640, 550);
  if (Math.floor(t * 1.6) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('Press ENTER to fight', 640, 620);
  }
}

function fighterCard(ctx, cx, cy, def, selected, locked, side) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = selected ? 'rgba(255,210,61,0.16)' : 'rgba(0,0,0,0.35)';
  roundRect(ctx, -130, -150, 260, 300, 14);
  ctx.fill();
  ctx.strokeStyle = locked ? '#ffd23d' : (selected ? '#f5e9d0' : 'rgba(245,233,208,0.35)');
  ctx.lineWidth = locked ? 4 : 2;
  ctx.stroke();
  // Portrait: a bigger version of the in-game sprite.
  const fake = {
    def, facing: side, x: 0, y: 60, state: locked ? 'win' : 'idle',
    walkCycle: 0, flash: 0, attack: null,
  };
  ctx.scale(1.5, 1.5);
  drawFighter(ctx, fake, 0);
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = def.accent;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(def.name, cx, cy + 190);
  ctx.fillStyle = '#f5e9d0';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(def.title, cx, cy + 218);
  if (locked) {
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('LOCKED IN', cx, cy + 248);
  }
}

function drawSelect(ctx, game, t) {
  drawStage(ctx, t);
  game.embers.draw(ctx);
  ctx.fillStyle = 'rgba(10,6,16,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5e9d0';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('CHOOSE YOUR FIGHTER', 640, 96);
  const defs = game.selectDefs;
  fighterCard(ctx, 400, 330, defs[game.p1Cursor], game.p1Cursor === game.p1Pick, game.p1Locked, 1);
  fighterCard(ctx, 880, 330, defs[game.p2Cursor], game.p2Cursor === game.p2Pick, game.p2Locked, -1);
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('P1 — A/D choose · F lock in', 400, 600);
  ctx.fillText('P2 — ←/→ choose · K lock in', 880, 600);
  if (game.p1Locked && game.p2Locked) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    if (Math.floor(t * 1.6) % 2 === 0) ctx.fillText('Press ENTER to start the match', 640, 660);
  } else {
    ctx.fillStyle = '#e8dcc8';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Same fighter twice? Player 2 fights in alt colours.', 640, 660);
  }
}

function drawBanner(ctx, game) {
  if (!game.banner) return;
  const b = game.banner;
  ctx.save();
  ctx.globalAlpha = Math.min(1, b.t * 4);
  ctx.textAlign = 'center';
  const scale = b.big ? 1 + Math.max(0, 0.25 - b.t) * 1.6 : 1;
  ctx.translate(640, 300);
  ctx.scale(scale, scale);
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,8,4,0.85)';
  ctx.strokeText(b.text, 0, 0);
  ctx.fillStyle = b.color;
  ctx.fillText(b.text, 0, 0);
  if (b.sub) {
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(b.sub, 0, 52);
    ctx.fillStyle = '#f5e9d0';
    ctx.fillText(b.sub, 0, 52);
  }
  ctx.restore();
}

function drawMatchEnd(ctx, game, t) {
  drawStage(ctx, t);
  game.embers.draw(ctx);
  ctx.fillStyle = 'rgba(10,6,16,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  const w = game.winner;
  ctx.fillStyle = w.def.accent;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText(`${w.def.name} WINS!`, 640, 300);
  ctx.fillStyle = '#f5e9d0';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText(`${w.wins} — ${w === game.p1 ? game.p2.wins : game.p1.wins} · The volcano crowns a new champion`, 640, 360);
  if (Math.floor(t * 1.6) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Press ENTER for a rematch', 640, 460);
  }
}

export function render(ctx, game, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.screen === 'title') { drawTitle(ctx, game, t); return; }
  if (game.screen === 'select') { drawSelect(ctx, game, t); return; }
  if (game.screen === 'matchEnd') { drawMatchEnd(ctx, game, t); return; }

  // Fight screens: stage, fighters, projectiles, HUD, banners.
  drawStage(ctx, t);
  game.embers.draw(ctx);
  const order = [game.p1, game.p2].sort((a, b) => a.y - b.y);
  for (const f of order) drawFighter(ctx, f, t);
  for (const p of game.projectiles) drawProjectile(ctx, p, t);
  game.sparks.draw(ctx);
  drawHUD(ctx, game);
  drawBanner(ctx, game);
}
