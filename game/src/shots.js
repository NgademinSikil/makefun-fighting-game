// EMBER CLASH — shots.js
// Posed scenes for the screenshots (?pose=fight|select|special|ko).
// Each pose puts the game into a fixed, readable moment and freezes the
// gameplay clock, so a screenshot is a real render of the game's own code
// in a state a player can actually reach.

import { MAX_METER } from './config.js';

export function applyPose(game, pose) {
  game.poseMode = true;
  if (pose === 'select') {
    game.screen = 'select';
    game.p1Cursor = 0;
    game.p2Cursor = 1;
    game.p1Locked = true;
    game.p2Locked = false;
    return;
  }

  // Every fight pose starts from a fresh round, then stages its moment.
  game.startMatch();
  game.screen = 'fight';
  game.phase = 'fight';
  game.banner = null;

  if (pose === 'fight') {
    game.p1.x = 520;
    game.p2.x = 760;
    game.p1.hp = 84;
    game.p2.hp = 62;
    game.p1.ghostHp = 84;
    game.p2.ghostHp = 78;
    game.p1.meter = 55;
    game.p2.meter = 40;
    game.timer = 47;
    // P1 mid-jab, P2 reeling from the hit.
    game.p1.startAttack('jab');
    game.p1.attack.t = 0.09;
    game.p2.state = 'hit';
    game.p2.stateT = 0;
    game.p2.hitstun = 0.2;
    game.sparks.burst(700, 500, '#ffd23d', 18, 340);
  } else if (pose === 'special') {
    game.p1.x = 380;
    game.p2.x = 900;
    game.p1.hp = 71;
    game.p2.hp = 88;
    game.p1.ghostHp = 71;
    game.p2.ghostHp = 88;
    game.p1.meter = MAX_METER;
    game.p2.meter = 70;
    game.timer = 32;
    // P1 has just thrown the super fireball; P2 is blocking.
    game.p1.state = 'special';
    game.p1.stateT = 0;
    game.p1.attack = { kind: 'special', move: { startup: 10, active: 0, recovery: 18 }, t: 0.3, hitDone: false, fired: true };
    game.p1.meter = 0;
    game.projectiles.push({ x: 560, y: 505, vx: 520, kind: 'fire', damage: 14, owner: game.p1 });
    game.p2.state = 'block';
    game.p2.stateT = 0;
    game.sparks.burst(560, 505, '#ff7a00', 10, 200);
  } else if (pose === 'ko') {
    game.p1.x = 560;
    game.p2.x = 780;
    game.p1.hp = 46;
    game.p2.hp = 0;
    game.p1.ghostHp = 46;
    game.p2.ghostHp = 0;
    game.p1.meter = 30;
    game.p2.meter = 85;
    game.p1.wins = 1;
    game.p2.wins = 0;
    game.round = 2;
    game.timer = 21;
    game.p2.state = 'ko';
    game.p2.stateT = 0;
    game.p2.y = 600;
    game.p1.state = 'win';
    game.p1.stateT = 0;
    game.banner = { text: 'K.O.!', sub: 'EMBER takes round 2', color: '#ffd23d', t: 0.6, big: true };
    game.winner = game.p1;
    game.phase = 'roundEnd';
    game.sparks.burst(780, 540, '#ff5a2a', 22, 380);
  }
}
