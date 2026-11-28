// Turkey Run: Escape the Farm — game loop, state machine and collisions.
// States: title → playing ⇄ paused → caught | escaped. The farmer's gap is
// the real health bar: every stumble brings him closer; corn pushes him back.
import {
  VIEW_W, VIEW_H, GROUND_Y, BASE_SPEED, MAX_LIVES, ESCAPE_DISTANCE_M,
  FARMER_GAP_START, FARMER_GAP_MAX, FARMER_GAP_HIT_PENALTY, FARMER_GAP_RECOVER_PER_S,
  FARMER_GAP_CORN_BONUS, stageFor,
} from './config.js';
import { makeRng } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createTurkey, updateTurkey, turkeyBox, drawTurkey } from './player.js';
import { createFarmer, updateFarmer, farmerGain, farmerCaught, drawFarmer } from './farmer.js';
import { createHazardField, updateHazards, drawHazards } from './hazards.js';
import { createWorld, worldDistanceM, updateWorld, drawWorld, addShake, burstFeathers } from './world.js';
import { drawHud, drawTitle, drawPaused, drawEnd, titleButtonRect, endButtonRect, inside } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  // Assigning width/height clears the canvas, so only assign when the size
  // actually changes — a window resize mid-game must not wipe the frame
  // (in a frozen screenshot scene nothing redraws it afterwards).
  if (canvas.width !== VIEW_W) canvas.width = VIEW_W;
  if (canvas.height !== VIEW_H) canvas.height = VIEW_H;
}
fitCanvas();

export function createGame(seed = 20261128) {
  const rng = makeRng(seed);
  return {
    rngSeed: seed,
    state: 'title', // title | playing | paused | caught | escaped
    prevState: 'title',
    score: 0,
    corn: 0,
    lives: MAX_LIVES,
    distanceM: 0,
    bestDistanceM: 0,
    stage: stageFor(0),
    speed: BASE_SPEED,
    turkey: createTurkey(),
    farmer: createFarmer(),
    hazards: createHazardField(rng),
    world: createWorld(seed),
    flash: 0,
    now: 0,
    auto: null, // 'escape' | 'caught' — deterministic autopilot for testing
    finishedAt: 0,
  };
}

let game = createGame();
const input = createInput(canvas);
const audio = createAudio();
let lastTs = 0;
let shotFrozen = false;

const params = new URLSearchParams(window.location.search);
const autoMode = params.get('auto');
const timeScale = Math.min(8, Math.max(1, Number(params.get('timescale') || 1)));
if (autoMode === 'escape' || autoMode === 'caught') {
  game.auto = autoMode;
  startRun();
}
shotFrozen = applyShot(game, params);
if (shotFrozen) {
  // A screenshot scene: render one frozen frame and stop the loop from
  // advancing the world, so the shot is exactly the staged moment.
  render(0);
  document.title = `Turkey Run — shot ${params.get('shot')}`;
} else {
  requestAnimationFrame(frame);
}

function startRun() {
  const seed = (game.rngSeed + Math.floor(Math.random() * 100000)) >>> 0;
  const best = game.bestDistanceM;
  const auto = game.auto; // keep the autopilot across restarts (test mode)
  game = createGame(seed);
  game.bestDistanceM = best;
  game.auto = auto;
  window.__game = game; // keep the debug handle pointing at the live game
  game.state = 'playing';
  audio.unlock();
  audio.gobble();
  setStatus('The run begins — jump the fences, duck the knives, reach the woods!');
}

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
  document.title = `Turkey Run — ${text}`;
}

function endRun(escaped) {
  game.state = escaped ? 'escaped' : 'caught';
  game.bestDistanceM = Math.max(game.bestDistanceM, game.distanceM);
  game.finishedAt = game.now;
  if (escaped) {
    audio.winJingle();
    setStatus(`ESCAPED! Score ${game.score}, distance ${Math.floor(game.distanceM)} m. Press R to run again.`);
  } else {
    audio.caughtSting();
    setStatus(`CAUGHT! Score ${game.score}, distance ${Math.floor(game.distanceM)} m. Press R to run again.`);
  }
  if (game.auto) {
    // The autopilot test writes its verdict where headless Chrome can read it.
    document.title = `AUTOPILOT ${game.auto.toUpperCase()} RESULT ${game.state.toUpperCase()} score=${game.score} distance=${Math.floor(game.distanceM)}`;
    if (statusEl) statusEl.textContent = document.title;
  }
}

function stumble(item) {
  game.lives -= 1;
  farmerGain(game.farmer, FARMER_GAP_HIT_PENALTY);
  addShake(game.world, 12);
  game.flash = 0.35;
  burstFeathers(game.world, game.turkey.x + 40, game.turkey.y + 40, 16);
  audio.thud();
  game.turkey.invulnerableUntil = game.now + 1.2;
  setStatus(`Ouch! The farmer gained ground — ${game.lives} ${game.lives === 1 ? 'life' : 'lives'} left.`);
  if (game.lives <= 0 || farmerCaught(game.farmer)) endRun(false);
}

function autopilot(dt) {
  // Perfect play for the escape test, no input for the caught test.
  if (game.auto === 'caught') return;
  const box = turkeyBox(game.turkey);
  const ahead = game.hazards.items
    .filter((it) => it.kind !== 'corn' && it.x + it.w > box.x - 10)
    .sort((a, b) => a.x - b.x)[0];
  if (!ahead) {
    input.state.duckHeld = false;
    return;
  }
  const dist = ahead.x - (box.x + box.w);
  if (ahead.kind === 'knife') {
    // Duck under the hanging blade once it is close.
    if (dist < 220 && game.turkey.grounded) input.state.duckHeld = true;
    else if (dist > 260) input.state.duckHeld = false;
  } else if (dist < 120 && dist > 0 && game.turkey.grounded && !game.turkey.ducking) {
    // Jump late: the turkey must still be high while the hazard's whole
    // width passes underneath — jumping at 190px lands on wide hazards.
    game.turkey.vy = -1020;
    game.turkey.grounded = false;
    game.turkey.squash = 1.18;
  }
  if (ahead.kind !== 'knife') input.state.duckHeld = false;
}

function update(dt) {
  game.now += dt;
  const inp = input.state;

  if (game.state === 'title') {
    updateWorld(game.world, dt, 120, false);
    if (inp.startPressed || (inp.pointerClicked && inside(titleButtonRect(), inp.pointerX, inp.pointerY))) {
      startRun();
    }
    return;
  }

  if (game.state === 'paused') {
    if (inp.pausePressed || inp.pointerClicked) {
      game.state = game.prevState;
      setStatus('Running again!');
    }
    if (inp.restartPressed) startRun();
    return;
  }

  if (game.state === 'caught' || game.state === 'escaped') {
    if (inp.restartPressed || (inp.pointerClicked && inside(endButtonRect(), inp.pointerX, inp.pointerY))) {
      startRun();
    }
    return;
  }

  // Playing.
  if (inp.pausePressed) {
    game.prevState = 'playing';
    game.state = 'paused';
    setStatus('Paused.');
    return;
  }
  if (game.auto) autopilot(dt);

  const stage = stageFor(game.distanceM);
  game.stage = stage;
  const speed = stage.speed;
  game.speed = speed;

  updateTurkey(game.turkey, dt, input, game.now, audio);
  updateFarmer(game.farmer, dt, speed, audio);
  updateWorld(game.world, dt, speed, true);
  game.distanceM = worldDistanceM(game.world);

  // The farmer slowly closes in if the turkey dawdles, and falls back a
  // little while the turkey runs clean — the chase never stands still.
  game.farmer.gap = Math.min(FARMER_GAP_MAX, game.farmer.gap + FARMER_GAP_RECOVER_PER_S * dt * 0.4);
  game.farmer.gap -= dt * 1.5;

  const box = turkeyBox(game.turkey);
  const { hits, pickups } = updateHazards(game.hazards, dt, speed, game.distanceM, stage.index, box);
  for (const corn of pickups) {
    game.corn += 1;
    game.score += 10;
    game.farmer.gap = Math.min(FARMER_GAP_MAX, game.farmer.gap + FARMER_GAP_CORN_BONUS);
    audio.ding();
  }
  const vulnerable = game.now >= game.turkey.invulnerableUntil;
  if (hits.length > 0 && vulnerable) stumble(hits[0]);

  // Score ticks up with distance survived.
  game.score += speed * dt * 0.02;

  if (game.flash > 0) game.flash -= dt;

  if (game.distanceM >= ESCAPE_DISTANCE_M) {
    game.score += 500;
    endRun(true);
  }
}

function render(now) {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.world.shake > 0) {
    const s = game.world.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  const onEndScreen = game.state === 'caught' || game.state === 'escaped';
  drawWorld(ctx, game.world, game.stage, game.state === 'playing' ? game.speed : 0, now, onEndScreen);
  drawHazards(ctx, game.hazards, now);
  drawFarmer(ctx, game.farmer, game.turkey.x, now);
  drawTurkey(ctx, game.turkey, now);
  if (game.state === 'playing' || game.state === 'paused') drawHud(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game, now);
  if (game.state === 'paused') drawPaused(ctx);
  if (game.state === 'caught' || game.state === 'escaped') drawEnd(ctx, game, now);
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(214, 40, 40, ${Math.min(0.4, game.flash)})`;
    ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  }
  ctx.restore();
}

function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016) * timeScale;
  lastTs = ts;
  update(dt);
  render(ts / 1000);
  input.consumeEdges();
  requestAnimationFrame(frame);
}

window.__game = game;
window.addEventListener('resize', fitCanvas);
