// EMBER CLASH — config.js
// Every tunable number of the game lives here: the arena, the two fighters,
// the moves and their damage, the round rules. Nothing in here touches the DOM.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;

export const WALK_SPEED = 235;
export const JUMP_VEL = 860;
export const GRAVITY = 2300;
export const BODY_W = 62;
export const BODY_H = 118;

export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;

// Frames are 1/60s ticks. startup = wind-up before the hit lands,
// active = frames the hitbox is live, recovery = frames before you can act.
export const MOVES = {
  jab:     { damage: 4,  range: 78,  startup: 4, active: 4, recovery: 9,  hitstun: 0.22, meter: 10, knockback: 60 },
  kick:    { damage: 9,  range: 96,  startup: 9, active: 5, recovery: 15, hitstun: 0.34, meter: 14, knockback: 300 },
  special: { damage: 14, range: 0,   startup: 10, active: 0, recovery: 18, hitstun: 0.3, meter: 0, knockback: 180 },
};
export const BLOCK_CHIP = 1;      // a blocked hit always chips exactly 1 HP
export const HIT_METER_GAIN = 5;  // meter gained by the fighter who gets hit
export const BLOCK_METER_GAIN = 2;

export const P1_BINDINGS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
export const P2_BINDINGS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'KeyK', kick: 'KeyL', special: 'Semicolon',
};

export const FIGHTER_DEFS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'Fire Brawler',
    skin: '#e8a06a',
    main: '#e8491d',
    dark: '#8f1f0a',
    accent: '#ffb347',
    glow: '#ff6a00',
    hair: '#ffcf3d',
    projectile: 'fire',
  },
  frost: {
    id: 'frost',
    name: 'FROST',
    title: 'Ice Duelist',
    skin: '#cfe8f5',
    main: '#1d8fe8',
    dark: '#0a3a6e',
    accent: '#9be8ff',
    glow: '#35c8ff',
    hair: '#dff6ff',
    projectile: 'ice',
  },
};

// Mirror-match alt palettes: when both players pick the same fighter,
// player 2 fights in the alt colours so the two are never confused.
export const ALT_PALETTES = {
  ember: { main: '#f5f0e6', dark: '#5c5648', accent: '#ffd94d', glow: '#ffe9a8', hair: '#ff5a2a', skin: '#e8a06a' },
  frost: { main: '#8a5cf6', dark: '#3d1a78', accent: '#d9b8ff', glow: '#b78cff', hair: '#efe6ff', skin: '#cfe8f5' },
};

export function paletteFor(def, alt) {
  if (!alt) return def;
  const altColors = ALT_PALETTES[def.id];
  return { ...def, ...altColors };
}
