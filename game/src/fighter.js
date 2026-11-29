// EMBER CLASH — fighter.js
// One fighter: position, physics, the state machine (idle, walk, jump, block,
// punch, kick, special, hit, ko, win) and the damage rules. A fighter never
// reads the other fighter's input; the Game wires the two together.

import {
  ARENA_LEFT, ARENA_RIGHT, BODY_H, BODY_W, GRAVITY, GROUND_Y,
  JUMP_VEL, MAX_HP, MAX_METER, MOVES, WALK_SPEED,
  paletteFor,
} from './config.js';

const FRAME = 1 / 60;

export class Fighter {
  constructor(def, x, facing, alt) {
    this.def = paletteFor(def, alt);
    this.baseDef = def;
    this.alt = !!alt;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.hp = MAX_HP;
    this.ghostHp = MAX_HP; // delayed bar: drains toward hp, shows recent damage
    this.meter = 0;
    this.wins = 0;
    this.state = 'idle';
    this.stateT = 0;      // seconds spent in this state
    this.attack = null;   // { kind, move, t, hitDone } while attacking
    this.hitstun = 0;
    this.onGround = true;
    this.walkCycle = 0;
    this.flash = 0;       // white hit-flash timer
  }

  get alive() { return this.hp > 0; }
  get busy() { return this.attack !== null || this.hitstun > 0 || this.state === 'ko' || this.state === 'win'; }
  get blocking() { return this.state === 'block'; }

  bodyRect() {
    return { x: this.x - BODY_W / 2, y: this.y - BODY_H, w: BODY_W, h: BODY_H };
  }

  // The live hitbox of the current attack, or null outside its active frames.
  attackRect() {
    if (!this.attack) return null;
    const move = this.attack.move;
    if (move.range === 0) return null;
    const t = this.attack.t;
    if (t < move.startup * FRAME || t >= (move.startup + move.active) * FRAME) return null;
    const reach = move.range;
    const x0 = this.facing === 1 ? this.x + BODY_W / 2 - 6 : this.x - BODY_W / 2 - reach + 6;
    return { x: x0, y: this.y - BODY_H + 18, w: reach, h: 52 };
  }

  startAttack(kind, sounds) {
    if (!this.alive || this.busy || !this.onGround) return false;
    const move = MOVES[kind];
    if (kind === 'special' && this.meter < MAX_METER) {
      if (sounds) sounds.block();
      return false;
    }
    this.attack = { kind, move, t: 0, hitDone: false, fired: false };
    this.state = kind === 'special' ? 'special' : kind;
    this.stateT = 0;
    this.vx = 0;
    if (sounds) sounds.whiff();
    return true;
  }

  takeHit(damage, knockback, fromX, sounds) {
    if (!this.alive) return 0;
    const facingAttacker = fromX < this.x ? -1 : 1;
    // A block only works when the fighter faces the attacker.
    const blocked = this.blocking && this.facing === facingAttacker;
    if (blocked) {
      this.hp = Math.max(0, this.hp - 1);
      this.hitstun = 0.12;
      this.state = 'hit';
      this.stateT = 0;
      this.vx = knockback * 0.25 * facingAttacker;
      this.flash = 0.06;
      if (sounds) sounds.block();
      return 1;
    }
    this.hp = Math.max(0, this.hp - damage);
    this.attack = null;
    this.hitstun = 0.34;
    this.state = this.hp <= 0 ? 'ko' : 'hit';
    this.stateT = 0;
    this.vx = knockback * facingAttacker;
    this.flash = 0.12;
    if (this.hp <= 0) this.vy = -260;
    if (sounds) sounds.punch();
    return damage;
  }

  resetForRound(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = MAX_HP;
    this.ghostHp = MAX_HP;
    this.meter = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.attack = null;
    this.hitstun = 0;
    this.onGround = true;
    this.flash = 0;
  }

  update(dt, input, opponent, sounds) {
    this.stateT += dt;
    if (this.flash > 0) this.flash -= dt;

    if (this.state === 'ko') {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y > GROUND_Y) { this.y = GROUND_Y; this.vy = 0; }
      this.x += this.vx * dt;
      this.vx *= Math.pow(0.02, dt);
      return;
    }
    if (this.state === 'win') {
      this.walkCycle += dt * 2;
      return;
    }

    if (this.hitstun > 0) {
      this.hitstun -= dt;
      if (this.hitstun <= 0 && this.state === 'hit') { this.state = 'idle'; this.stateT = 0; }
    }

    // Face the opponent whenever free to act.
    if (!this.busy && this.onGround) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    if (this.attack) {
      const a = this.attack;
      a.t += dt;
      const total = (a.move.startup + a.move.active + a.move.recovery) * FRAME;
      if (a.t >= total) {
        this.attack = null;
        this.state = 'idle';
        this.stateT = 0;
      }
    } else if (this.hitstun <= 0) {
      if (input.block && this.onGround) {
        this.state = 'block';
        this.vx = 0;
      } else if (input.jump && this.onGround) {
        this.vy = -JUMP_VEL;
        this.onGround = false;
        this.state = 'jump';
        if (sounds) sounds.jump();
      } else if (input.punch) {
        this.startAttack('jab', sounds);
      } else if (input.kick) {
        this.startAttack('kick', sounds);
      } else if (input.special) {
        this.startAttack('special', sounds);
      } else if (this.onGround) {
        if (input.left && !input.right) {
          this.vx = -WALK_SPEED;
          this.state = 'walk';
          this.walkCycle += dt * 10;
        } else if (input.right && !input.left) {
          this.vx = WALK_SPEED;
          this.state = 'walk';
          this.walkCycle += dt * 10;
        } else {
          this.vx = 0;
          this.state = 'idle';
        }
      }
    }

    // Physics: gravity, ground, arena walls.
    if (!this.onGround) this.vy += GRAVITY * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      if (!this.onGround) {
        this.onGround = true;
        if (this.state === 'jump') { this.state = 'idle'; this.stateT = 0; }
      }
    }
    if (this.x < ARENA_LEFT) this.x = ARENA_LEFT;
    if (this.x > ARENA_RIGHT) this.x = ARENA_RIGHT;
  }
}
