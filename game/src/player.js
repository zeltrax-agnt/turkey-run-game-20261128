// The turkey: physics (run, jump, duck, land) and its hand-drawn look.
// The turkey never moves across the screen — the world scrolls past it —
// so its x stays near the left third and its y is pure jump physics.
import { GROUND_Y, GRAVITY, JUMP_VELOCITY, PALETTE } from './config.js';

export const TURKEY_X = 240;
export const TURKEY_W = 92;
export const TURKEY_H = 96;
export const TURKEY_DUCK_H = 58;

export function createTurkey() {
  return {
    x: TURKEY_X,
    y: GROUND_Y - TURKEY_H,
    vy: 0,
    grounded: true,
    ducking: false,
    runPhase: 0,
    squash: 1, // 1 = normal; <1 squashed on land, >1 stretched on jump
    squashV: 0,
    invulnerableUntil: 0,
  };
}

export function updateTurkey(t, dt, input, now, audio) {
  const duckHeld = input.isDuckHeld();
  t.ducking = duckHeld && t.grounded;

  if (input.state.jumpPressed && t.grounded && !t.ducking) {
    t.vy = JUMP_VELOCITY;
    t.grounded = false;
    t.squash = 1.18;
    audio.jump();
  }

  if (!t.grounded) {
    t.vy += GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y - currentHeight(t)) {
      t.y = GROUND_Y - currentHeight(t);
      t.vy = 0;
      t.grounded = true;
      t.squash = 0.72;
      audio.land();
    }
  }

  // Squash-and-stretch spring back to 1.
  t.squashV += (1 - t.squash) * 220 * dt;
  t.squashV *= Math.exp(-14 * dt);
  t.squash += t.squashV * dt;
  t.runPhase += dt * (t.grounded ? 11 : 4);
  return t;
}

export function currentHeight(t) {
  return t.ducking ? TURKEY_DUCK_H : TURKEY_H;
}

export function turkeyBox(t) {
  const h = currentHeight(t);
  return { x: t.x + 8, y: t.y + (TURKEY_H - h), w: TURKEY_W - 18, h: h - 4 };
}

export function drawTurkey(ctx, t, now) {
  const h = currentHeight(t);
  const w = TURKEY_W;
  const x = t.x;
  const y = t.y + (TURKEY_H - h);
  const blink = now - t.invulnerableUntil < 0 ? (Math.floor(now * 14) % 2 === 0 ? 0.35 : 1) : 1;
  ctx.save();
  ctx.globalAlpha = blink;
  ctx.translate(x + w / 2, y + h);
  ctx.scale(2 - t.squash, t.squash);
  ctx.translate(-(x + w / 2), -(y + h));

  const legSwing = t.grounded ? Math.sin(t.runPhase) * 10 : 6;
  // Legs.
  ctx.strokeStyle = '#e8912d';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 34, y + h - 4);
  ctx.lineTo(x + 34 + legSwing, y + h + 12);
  ctx.moveTo(x + 58, y + h - 4);
  ctx.lineTo(x + 58 - legSwing, y + h + 12);
  ctx.stroke();

  // Tail feathers: a fan of brown ovals.
  ctx.fillStyle = PALETTE.turkeyDark;
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(x + 16, y + h * 0.42);
    ctx.rotate(i * 0.42 - 0.5);
    ctx.beginPath();
    ctx.ellipse(-16, 0, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.featherTip;
    ctx.beginPath();
    ctx.ellipse(-34, 0, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.restore();
  }

  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h * 0.55, 34, h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyLight;
  ctx.beginPath();
  ctx.ellipse(x + w / 2 + 6, y + h * 0.6, 22, h * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing.
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(x + w / 2 - 2, y + h * 0.55, 20, 12, -0.3 + Math.sin(t.runPhase) * 0.12, 0, Math.PI * 2);
  ctx.fill();

  if (!t.ducking) {
    // Neck + head.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.fillRect(x + w - 26, y + 8, 14, h * 0.42);
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.arc(x + w - 16, y + 14, 13, 0, Math.PI * 2);
    ctx.fill();
    // Wattle + beak.
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(x + w - 8, y + 26, 5, 9, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(x + w - 6, y + 10);
    ctx.lineTo(x + w + 10, y + 15);
    ctx.lineTo(x + w - 6, y + 20);
    ctx.closePath();
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x + w - 14, y + 10, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(x + w - 12, y + 10, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ducked: head tucked low, beak forward.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.arc(x + w - 18, y + 16, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(x + w - 10, y + 26, 4, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(x + w - 8, y + 12);
    ctx.lineTo(x + w + 8, y + 17);
    ctx.lineTo(x + w - 8, y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x + w - 16, y + 12, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(x + w - 14, y + 12, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
