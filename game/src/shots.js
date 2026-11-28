// Deterministic screenshot scenes: ?shot=start|play|kitchen|end&seed=1
// sets the game up in a fixed, readable moment so every screenshot is a
// reproducible render of the real game — never a composite or an edit.
import { GROUND_Y, ESCAPE_DISTANCE_M, stageFor } from './config.js';
import { TURKEY_X } from './player.js';

export function applyShot(game, params) {
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || 1);
  if (!shot) return false;
  game.rngSeed = seed;

  if (shot === 'start') {
    game.state = 'title';
    game.distanceM = 0;
    game.world.distancePx = 0;
    return true;
  }

  if (shot === 'play') {
    // Mid-run in the farmyard: turkey mid-jump over a fence, farmer close
    // behind, corn ahead, HUD on.
    game.state = 'playing';
    game.distanceM = 312;
    game.stage = stageFor(312);
    game.world.distancePx = 312 * 22;
    game.score = 145;
    game.corn = 6;
    game.lives = 3;
    game.turkey.y = GROUND_Y - 96 - 130;
    game.turkey.vy = -260;
    game.turkey.grounded = false;
    game.farmer.gap = 62;
    game.farmer.spotted = true;
    game.hazards.items = [
      { kind: 'fence', x: 520, y: GROUND_Y - 74, w: 46, h: 74, passed: false },
      { kind: 'hay', x: 830, y: GROUND_Y - 58, w: 78, h: 58, passed: false },
      { kind: 'corn', x: 660, y: GROUND_Y - 150, w: 34, h: 44, passed: false },
      { kind: 'corn', x: 712, y: GROUND_Y - 150, w: 34, h: 44, passed: false },
      { kind: 'corn', x: 764, y: GROUND_Y - 150, w: 34, h: 44, passed: false },
      { kind: 'corn', x: 1060, y: GROUND_Y - 110, w: 34, h: 44, passed: false },
    ];
    game.hazards.nextGap = 900;
    return true;
  }

  if (shot === 'kitchen') {
    // The kitchen stage at its tensest: oven flames ahead, a knife swinging
    // overhead, the farmer almost on the turkey's tail.
    game.state = 'playing';
    game.distanceM = 1875;
    game.stage = stageFor(1875);
    game.world.distancePx = 1875 * 22;
    game.score = 890;
    game.corn = 31;
    game.lives = 2;
    game.turkey.y = GROUND_Y - 96;
    game.turkey.grounded = true;
    game.turkey.ducking = true;
    game.farmer.gap = 46;
    game.farmer.spotted = true;
    game.hazards.items = [
      { kind: 'flame', x: 640, y: GROUND_Y - 96, w: 88, h: 96, passed: false, flicker: 1.2 },
      { kind: 'knife', x: 420, y: 0, w: 34, h: 210, passed: false, sway: 0.6 },
      { kind: 'knife', x: 980, y: 0, w: 34, h: 210, passed: false, sway: 2.1 },
      { kind: 'corn', x: 540, y: GROUND_Y - 130, w: 34, h: 44, passed: false },
      { kind: 'corn', x: 592, y: GROUND_Y - 130, w: 34, h: 44, passed: false },
    ];
    game.hazards.nextGap = 1200;
    return true;
  }

  if (shot === 'end') {
    // The win: escaped to the woods, final score on the board.
    game.state = 'escaped';
    game.distanceM = ESCAPE_DISTANCE_M;
    game.stage = stageFor(ESCAPE_DISTANCE_M);
    game.world.distancePx = ESCAPE_DISTANCE_M * 22;
    game.score = 1240;
    game.corn = 42;
    game.lives = 2;
    game.turkey.y = GROUND_Y - 96;
    game.turkey.grounded = true;
    game.hazards.items = [];
    return true;
  }

  if (shot === 'caught') {
    game.state = 'caught';
    game.distanceM = 940;
    game.stage = stageFor(940);
    game.world.distancePx = 940 * 22;
    game.score = 430;
    game.corn = 15;
    game.lives = 0;
    game.farmer.gap = 14;
    game.turkey.y = GROUND_Y - 96;
    game.turkey.grounded = true;
    game.hazards.items = [];
    return true;
  }

  return false;
}
