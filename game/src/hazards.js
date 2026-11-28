// Hazards and pickups: fences, hay bales, oven flames, hanging carving knives
// and the corn cobs that score. Spawning follows the stage: the farmyard has
// fences and hay, the barn adds knives, the kitchen adds oven flames.
import { GROUND_Y, VIEW_W, PALETTE } from './config.js';
import { range, pick, chance } from './random.js';

export function createHazardField(rng) {
  return { rng, items: [], spawnX: VIEW_W + 80, nextGap: 420, cornTimer: 0 };
}

// Decide what spawns next, by stage index (0 farmyard, 1 barn, 2 kitchen).
function nextHazard(rng, stageIndex) {
  const roll = rng();
  if (stageIndex === 0) {
    if (roll < 0.45) return 'fence';
    if (roll < 0.8) return 'hay';
    return 'corn-row';
  }
  if (stageIndex === 1) {
    if (roll < 0.3) return 'fence';
    if (roll < 0.55) return 'hay';
    if (roll < 0.85) return 'knife';
    return 'corn-row';
  }
  if (roll < 0.25) return 'fence';
  if (roll < 0.45) return 'hay';
  if (roll < 0.7) return 'knife';
  if (roll < 0.9) return 'flame';
  return 'corn-row';
}

function makeItem(kind, x, rng) {
  if (kind === 'fence') return { kind, x, y: GROUND_Y - 74, w: 46, h: 74, passed: false };
  if (kind === 'hay') return { kind, x, y: GROUND_Y - 58, w: 78, h: 58, passed: false };
  if (kind === 'flame') return { kind, x, y: GROUND_Y - 96, w: 88, h: 96, passed: false, flicker: rng() * 10 };
  if (kind === 'knife') return { kind, x, y: 0, w: 34, h: 210, passed: false, sway: rng() * 10 };
  return null;
}

export function updateHazards(field, dt, speed, distanceM, stageIndex, turkeyBox) {
  const { rng } = field;
  // Move everything left at world speed.
  for (const item of field.items) item.x -= speed * dt;
  field.items = field.items.filter((it) => it.x + it.w > -80);

  // Spawn ahead of the screen.
  field.nextGap -= speed * dt;
  if (field.nextGap <= 0) {
    const kind = nextHazard(rng, stageIndex);
    if (kind === 'corn-row') {
      const n = 3 + Math.floor(rng() * 3);
      const baseY = GROUND_Y - range(rng, 90, 190);
      for (let i = 0; i < n; i += 1) {
        field.items.push({ kind: 'corn', x: field.spawnX + i * 52, y: baseY, w: 34, h: 44, passed: false });
      }
      // Keep at least ~0.95 s of running room between spawns at any speed,
      // so a jump cycle (0.73 s) always finishes before the next hazard.
      field.nextGap = Math.max(range(rng, 380, 560), speed * 0.95);
    } else {
      const item = makeItem(kind, field.spawnX, rng);
      if (item) field.items.push(item);
      field.nextGap = Math.max(range(rng, 430, 700) - stageIndex * 60, speed * 0.95);
    }
  }

  // Corn drifts a little; flames flicker; knives sway.
  for (const item of field.items) {
    if (item.kind === 'corn') item.y += Math.sin(performance.now() / 300 + item.x) * 0.2;
    if (item.kind === 'flame') item.flicker += dt * 9;
    if (item.kind === 'knife') item.sway += dt * 2.2;
  }

  // Collisions against the turkey's box.
  const hits = [];
  const pickups = [];
  for (const item of field.items) {
    if (item.passed) continue;
    if (item.kind === 'corn') {
      if (boxesOverlap(turkeyBox, item)) {
        item.passed = true;
        pickups.push(item);
      }
      continue;
    }
    if (item.kind === 'knife') {
      // The blade hangs low: it spans y 470-530, so a standing turkey
      // (top at 504) is caught by it and a ducked turkey (top at 542)
      // slips underneath.
      const blade = { x: item.x + 6, y: 470, w: 22, h: 60 };
      if (boxesOverlap(turkeyBox, blade)) {
        item.passed = true;
        hits.push(item);
      }
      continue;
    }
    if (boxesOverlap(turkeyBox, { x: item.x + 4, y: item.y + 4, w: item.w - 8, h: item.h - 6 })) {
      item.passed = true;
      hits.push(item);
    }
  }
  return { hits, pickups };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function drawHazards(ctx, field, now) {
  for (const item of field.items) {
    if (item.kind === 'fence') drawFence(ctx, item);
    else if (item.kind === 'hay') drawHay(ctx, item);
    else if (item.kind === 'flame') drawFlame(ctx, item, now);
    else if (item.kind === 'knife') drawKnife(ctx, item, now);
    else if (item.kind === 'corn') drawCorn(ctx, item, now);
  }
}

function drawFence(ctx, it) {
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(it.x, it.y + 8, 6, it.h - 8);
  ctx.fillRect(it.x + it.w - 6, it.y + 8, 6, it.h - 8);
  ctx.fillStyle = '#a4713a';
  ctx.fillRect(it.x - 4, it.y + 14, it.w + 8, 10);
  ctx.fillRect(it.x - 4, it.y + 40, it.w + 8, 10);
  ctx.fillStyle = '#c98a3f';
  ctx.fillRect(it.x - 4, it.y, it.w + 8, 8);
}

function drawHay(ctx, it) {
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(it.x + it.w / 2, it.y + it.h / 2, it.w / 2, it.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(it.x + it.w / 2, it.y + it.h / 2, it.w / 2 - 8, it.h / 2 - 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(it.x + it.w / 2, it.y + it.h / 2, it.w / 4, it.h / 4, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawFlame(ctx, it, now) {
  const flick = Math.sin(it.flicker + now * 2) * 6;
  // The oven: a black box with a glowing door, flames licking out of it.
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(it.x, it.y + 34, it.w, it.h - 34);
  ctx.fillStyle = '#ff7b00';
  ctx.fillRect(it.x + 10, it.y + 46, it.w - 20, it.h - 58);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(it.x + 18, it.y + 54, it.w - 36, it.h - 74);
  for (let i = 0; i < 3; i += 1) {
    const fx = it.x + 16 + i * 28;
    const fh = 44 + Math.sin(it.flicker + i * 2) * 8 + flick;
    ctx.fillStyle = i === 1 ? PALETTE.flameCore : PALETTE.flame;
    ctx.beginPath();
    ctx.moveTo(fx, it.y + 40);
    ctx.quadraticCurveTo(fx + 8, it.y + 40 - fh, fx + 14, it.y + 40 - fh * 0.4);
    ctx.quadraticCurveTo(fx + 20, it.y + 40 - fh, fx + 26, it.y + 40);
    ctx.closePath();
    ctx.fill();
  }
  // Danger chevrons above the oven.
  ctx.fillStyle = '#d62828';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', it.x + it.w / 2, it.y - 6);
}

function drawKnife(ctx, it, now) {
  const sway = Math.sin(it.sway) * 10;
  const x = it.x + sway;
  // Rope from the ceiling, down to where the blade hangs.
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 17, 0);
  ctx.lineTo(x + 17, 436);
  ctx.stroke();
  // The carving knife: wooden handle, blade hanging down to y 530.
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(x + 8, 402, 18, 34);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(x + 4, 436);
  ctx.lineTo(x + 30, 436);
  ctx.lineTo(x + 30, 506);
  ctx.lineTo(x + 17, 530);
  ctx.lineTo(x + 4, 506);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9aa5b1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 8, 446);
  ctx.lineTo(x + 26, 446);
  ctx.stroke();
}

function drawCorn(ctx, it, now) {
  const bob = Math.sin(now * 4 + it.x * 0.05) * 3;
  ctx.save();
  ctx.translate(it.x + 17, it.y + 22 + bob);
  ctx.rotate(0.5);
  // Husk leaves.
  ctx.fillStyle = PALETTE.cornHusk;
  ctx.beginPath();
  ctx.moveTo(-6, 14);
  ctx.lineTo(-16, 26);
  ctx.lineTo(2, 20);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, 14);
  ctx.lineTo(16, 26);
  ctx.lineTo(-2, 20);
  ctx.closePath();
  ctx.fill();
  // The cob.
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a91c';
  for (let r = -1; r <= 1; r += 1) {
    ctx.fillRect(r * 7 - 1, -12, 2, 24);
  }
  ctx.restore();
}
