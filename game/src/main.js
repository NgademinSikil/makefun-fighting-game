// EMBER CLASH — main.js
// The Game: screens (title, select, fight, match end), the round flow
// (intro, fight, K.O. / time-up / draw, next round), hit resolution between
// the two fighters, projectiles, the timer, hitstop and screen shake.
// Exposes `window.__game` for play-testing: the same handle the screenshots
// and the automated tests read.

import {
  ARENA_LEFT, ARENA_RIGHT, BODY_W, BLOCK_CHIP, BLOCK_METER_GAIN,
  FIGHTER_DEFS, GROUND_Y, HIT_METER_GAIN, MAX_HP, MAX_METER, MOVES,
  P1_BINDINGS, P2_BINDINGS, ROUND_TIME, ROUNDS_TO_WIN, VIEW_H, VIEW_W,
} from './config.js';
import { Input, playerInput } from './input.js';
import { SoundBank } from './audio.js';
import { Fighter } from './fighter.js';
import { Embers, Sparks } from './stage.js';
import { render } from './render.js';
import { applyPose } from './shots.js';

const FRAME = 1 / 60;
const P1_START_X = 430;
const P2_START_X = 850;

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input();
    this.sounds = new SoundBank();
    this.embers = new Embers();
    this.sparks = new Sparks();
    this.selectDefs = [FIGHTER_DEFS.ember, FIGHTER_DEFS.frost];
    this.screen = 'title';
    this.phase = 'title'; // title | intro | fight | roundEnd | matchEnd
    this.round = 1;
    this.timer = ROUND_TIME;
    this.p1 = null;
    this.p2 = null;
    this.projectiles = [];
    this.banner = null;
    this.winner = null;
    this.hitstop = 0;
    this.shake = 0;
    this.phaseT = 0;
    this.time = 0;
    this.poseMode = false;
    this.p1Cursor = 0;
    this.p2Cursor = 1;
    this.p1Pick = 0;
    this.p2Pick = 1;
    this.p1Locked = false;
    this.p2Locked = false;
    this._acc = 0;
    this._last = 0;
    this._raf = 0;
  }

  get p1Def() { return this.selectDefs[this.p1Pick]; }
  get p2Def() { return this.selectDefs[this.p2Pick]; }

  start() {
    this.input.attach();
    this.input.onKey = (code) => {
      this.sounds.ensure();
      if (code === 'Enter') this.onEnter();
      if (this.screen === 'select') this.onSelectKey(code);
    };
    const params = new URLSearchParams(window.location.search);
    const pose = params.get('pose');
    if (pose) {
      this.p1Pick = 0;
      this.p2Pick = 1;
      applyPose(this, pose);
    }
    this._last = performance.now();
    const loop = (now) => {
      this._raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - this._last) / 1000);
      this._last = now;
      this._acc += dt;
      while (this._acc >= FRAME) {
        this.tick(FRAME);
        this._acc -= FRAME;
      }
      this.draw();
    };
    this._raf = requestAnimationFrame(loop);
  }

  onEnter() {
    if (this.screen === 'title') {
      this.screen = 'select';
      this.sounds.select();
    } else if (this.screen === 'select') {
      if (this.p1Locked && this.p2Locked) this.startMatch();
    } else if (this.screen === 'matchEnd') {
      this.toTitle();
    }
  }

  onSelectKey(code) {
    if (!this.p1Locked) {
      if (code === P1_BINDINGS.left) { this.p1Cursor = (this.p1Cursor + 1) % 2; this.sounds.select(); }
      if (code === P1_BINDINGS.right) { this.p1Cursor = (this.p1Cursor + 1) % 2; this.sounds.select(); }
      if (code === P1_BINDINGS.punch) { this.p1Pick = this.p1Cursor; this.p1Locked = true; this.sounds.lock(); }
    }
    if (!this.p2Locked) {
      if (code === P2_BINDINGS.left) { this.p2Cursor = (this.p2Cursor + 1) % 2; this.sounds.select(); }
      if (code === P2_BINDINGS.right) { this.p2Cursor = (this.p2Cursor + 1) % 2; this.sounds.select(); }
      if (code === P2_BINDINGS.punch) { this.p2Pick = this.p2Cursor; this.p2Locked = true; this.sounds.lock(); }
    }
  }

  toTitle() {
    this.screen = 'title';
    this.phase = 'title';
    this.p1 = null;
    this.p2 = null;
    this.projectiles = [];
    this.banner = null;
    this.winner = null;
    this.p1Locked = false;
    this.p2Locked = false;
    this.p1Cursor = 0;
    this.p2Cursor = 1;
  }

  startMatch() {
    const mirror = this.p1Pick === this.p2Pick;
    this.p1 = new Fighter(this.p1Def, P1_START_X, 1, false);
    this.p2 = new Fighter(this.p2Def, P2_START_X, -1, mirror);
    this.projectiles = [];
    this.round = 1;
    this.screen = 'fight';
    this.startRound();
  }

  startRound() {
    this.p1.resetForRound(P1_START_X, 1);
    this.p2.resetForRound(P2_START_X, -1);
    // Wins carry across rounds; only HP and meter reset.
    this.projectiles = [];
    this.timer = ROUND_TIME;
    this.phase = 'intro';
    this.phaseT = 0;
    this.banner = { text: `ROUND ${this.round}`, sub: 'Best of 3', color: '#f5e9d0', t: 0, big: false };
    this.winner = null;
    this.hitstop = 0;
    this.sounds.bell();
  }

  endRound(winner, reason) {
    this.phase = 'roundEnd';
    this.phaseT = 0;
    if (reason === 'draw') {
      this.banner = { text: 'DRAW', sub: 'Equal health — the round replays', color: '#e8dcc8', t: 0, big: true };
      this.winner = null;
      this.sounds.bell();
    } else if (reason === 'time') {
      winner.wins += 1;
      this.winner = winner;
      this.banner = { text: 'TIME UP', sub: `${winner.def.name} takes the round`, color: '#ffd23d', t: 0, big: true };
      this.sounds.bell();
    } else {
      winner.wins += 1;
      this.winner = winner;
      winner.state = 'win';
      winner.stateT = 0;
      this.banner = { text: 'K.O.!', sub: `${winner.def.name} takes round ${this.round}`, color: '#ffd23d', t: 0, big: true };
      this.sounds.ko();
      this.shake = 0.35;
    }
  }

  nextAfterRound() {
    if (this.winner && this.winner.wins >= ROUNDS_TO_WIN) {
      this.screen = 'matchEnd';
      this.phase = 'matchEnd';
      this.phaseT = 0;
      this.banner = null;
      return;
    }
    // A draw replays the same round number; otherwise advance.
    if (this.winner) this.round += 1;
    this.startRound();
  }

  fireProjectile(fighter) {
    const kind = fighter.def.projectile;
    this.projectiles.push({
      x: fighter.x + fighter.facing * 44,
      y: fighter.y - 92,
      vx: fighter.facing * 520,
      kind,
      damage: MOVES.special.damage,
      owner: fighter,
    });
    fighter.meter = 0;
    this.sounds.special();
  }

  resolveHit(attacker, defender, move, kind) {
    const fromX = attacker.x;
    const dealt = defender.takeHit(move.damage, move.knockback, fromX, this.sounds);
    if (dealt === BLOCK_CHIP) {
      attacker.meter = Math.min(MAX_METER, attacker.meter + BLOCK_METER_GAIN);
      defender.meter = Math.min(MAX_METER, defender.meter + BLOCK_METER_GAIN);
      this.sparks.burst(defender.x - defender.facing * 30, defender.y - 80, '#9be8ff', 8, 180);
      this.hitstop = 0.05;
      return;
    }
    attacker.meter = Math.min(MAX_METER, attacker.meter + move.meter);
    defender.meter = Math.min(MAX_METER, defender.meter + HIT_METER_GAIN);
    const hx = defender.x - defender.facing * 30;
    const hy = defender.y - 80;
    this.sparks.burst(hx, hy, kind === 'special' ? '#ffd23d' : attacker.def.accent, kind === 'kick' ? 20 : 14, kind === 'kick' ? 380 : 300);
    this.hitstop = kind === 'kick' ? 0.09 : 0.06;
    this.shake = Math.max(this.shake, kind === 'kick' ? 0.14 : 0.08);
    if (!defender.alive) {
      this.hitstop = 0.28;
      this.endRound(attacker, 'ko');
    }
  }

  tick(dt) {
    try {
      this._tick(dt);
    } finally {
      // Edges clear every tick, so a key pressed on a menu never fires in the fight.
      this.input.endFrame();
    }
  }

  _tick(dt) {
    this.time += dt;
    this.embers.update(dt);
    this.sparks.update(dt);
    if (this.banner) this.banner.t += dt;

    if (this.poseMode) return; // posed screenshot: the scene holds still

    if (this.screen !== 'fight') return;

    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }
    if (this.shake > 0) this.shake -= dt;

    if (this.phase === 'intro') {
      this.phaseT += dt;
      if (this.phaseT > 0.9 && this.banner && this.banner.text.startsWith('ROUND')) {
        this.banner = { text: 'FIGHT!', sub: null, color: '#ff5040', t: 0, big: true };
        this.sounds.bell();
      }
      if (this.phaseT > 1.5) {
        this.phase = 'fight';
        this.banner = null;
      }
      return;
    }

    if (this.phase === 'roundEnd') {
      this.phaseT += dt;
      // Loser stays down; winner idles in place.
      for (const f of [this.p1, this.p2]) {
        if (f.state === 'ko') f.update(dt, { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, f === this.p1 ? this.p2 : this.p1, null);
      }
      if (this.phaseT > 2.1) this.nextAfterRound();
      return;
    }

    if (this.phase !== 'fight') return;

    // --- the fight ---
    this.timer -= dt;
    const in1 = playerInput(this.input, P1_BINDINGS);
    const in2 = playerInput(this.input, P2_BINDINGS);
    this.p1.update(dt, in1, this.p2, this.sounds);
    this.p2.update(dt, in2, this.p1, this.sounds);

    // Specials fire their projectile once, at the end of startup.
    for (const f of [this.p1, this.p2]) {
      if (f.attack && f.attack.kind === 'special' && !f.attack.fired && f.attack.t >= f.attack.move.startup * FRAME) {
        f.attack.fired = true;
        this.fireProjectile(f);
      }
    }

    // Fighters cannot pass through each other.
    const a = this.p1.bodyRect();
    const b = this.p2.bodyRect();
    if (rectsOverlap(a, b) && this.p1.onGround && this.p2.onGround) {
      const overlap = (BODY_W - Math.abs(this.p1.x - this.p2.x)) / 2 + 1;
      const push = this.p1.x < this.p2.x ? -overlap : overlap;
      this.p1.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.p1.x + push));
      this.p2.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.p2.x - push));
    }

    // Melee hits: each swing lands once, in its active frames.
    for (const [attacker, defender] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      const atk = attacker.attack;
      if (!atk || atk.hitDone || atk.kind === 'special') continue;
      const box = attacker.attackRect();
      if (!box) continue;
      if (rectsOverlap(box, defender.bodyRect())) {
        atk.hitDone = true;
        this.resolveHit(attacker, defender, atk.move, atk.kind);
      }
    }

    // Projectiles travel, hit, and die.
    for (const p of this.projectiles) {
      p.x += p.vx * dt;
      const target = p.owner === this.p1 ? this.p2 : this.p1;
      if (rectsOverlap({ x: p.x - 16, y: p.y - 16, w: 32, h: 32 }, target.bodyRect())) {
        this.resolveHit(p.owner, target, MOVES.special, 'special');
        p.dead = true;
      }
      if (p.x < ARENA_LEFT - 60 || p.x > ARENA_RIGHT + 60) p.dead = true;
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);

    // Ghost health bars drain toward real health.
    for (const f of [this.p1, this.p2]) {
      if (f.ghostHp > f.hp) f.ghostHp = Math.max(f.hp, f.ghostHp - dt * 26);
    }

    // Timeout: higher HP takes the round; equal HP is a draw and replays.
    if (this.timer <= 0) {
      this.timer = 0;
      if (this.p1.hp === this.p2.hp) this.endRound(null, 'draw');
      else this.endRound(this.p1.hp > this.p2.hp ? this.p1 : this.p2, 'time');
      return;
    }
  }

  draw() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      const s = this.shake * 22;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    render(ctx, this, this.time);
    ctx.restore();
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__game = game;
game.start();
