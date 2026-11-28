// Everything drawn on top of the world: the HUD (score, distance, lives,
// stage) and the title, pause and end screens. Buttons here are drawn and
// hit-tested by main.js, which owns the click coordinates.
import { VIEW_W, VIEW_H, GROUND_Y, PALETTE, MAX_LIVES, ESCAPE_DISTANCE_M } from './config.js';

export function drawHud(ctx, game) {
  const { score, distanceM, lives, stage, farmer } = game;
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(43, 26, 14, 0.55)';
  ctx.beginPath();
  ctx.roundRect(16, 14, 560, 64, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${score}`, 34, 34);
  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillText(`${Math.floor(distanceM)} m  ·  ${stage.name}`, 34, 62);
  // Hearts.
  for (let i = 0; i < MAX_LIVES; i += 1) {
    drawHeart(ctx, 470 + i * 36, 46, i < lives);
  }
  // Distance progress bar to the woods.
  const prog = Math.min(1, distanceM / ESCAPE_DISTANCE_M);
  ctx.fillStyle = 'rgba(43, 26, 14, 0.55)';
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 316, 14, 300, 64, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 296, 30, 260, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 296, 30, 260 * prog, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TO THE WOODS', VIEW_W - 166, 60);
  // Farmer closeness meter: a red bar under the HUD when he is near.
  if (farmer.gap < 110) {
    const danger = 1 - farmer.gap / 110;
    ctx.fillStyle = `rgba(214, 40, 40, ${0.25 + danger * 0.45})`;
    ctx.fillRect(0, 0, VIEW_W, 8);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE FARMER IS RIGHT BEHIND YOU!', VIEW_W / 2, 104);
  }
  ctx.restore();
}

function drawHeart(ctx, x, y, full) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = full ? PALETTE.heart : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-12, -4, -6, -12, 0, -5);
  ctx.bezierCurveTo(6, -12, 12, -4, 0, 8);
  ctx.fill();
  ctx.restore();
}

export function drawTitle(ctx, game, now) {
  ctx.save();
  // Warm title backdrop: the farm at dusk behind a dark veil.
  ctx.fillStyle = 'rgba(43, 26, 14, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 92px "Trebuchet MS", sans-serif';
  ctx.fillText('TURKEY RUN', VIEW_W / 2, 190);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 38px "Trebuchet MS", sans-serif';
  ctx.fillText('Escape the Farm', VIEW_W / 2, 246);
  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffe8b3';
  ctx.fillText('Thanksgiving dinner is coming for you. Outrun the farmer,', VIEW_W / 2, 320);
  ctx.fillText('jump the fences and flames, duck the carving knives — reach the woods!', VIEW_W / 2, 350);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText('SPACE / CLICK — jump      DOWN — duck      P — pause', VIEW_W / 2, 420);
  if (game.bestDistanceM > 0) {
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(`Best escape so far: ${Math.floor(game.bestDistanceM)} m`, VIEW_W / 2, 458);
  }
  // Start button (pulses gently).
  const pulse = 1 + Math.sin(now * 3) * 0.04;
  drawButton(ctx, VIEW_W / 2 - 130 * pulse, 500, 260 * pulse, 64, 'START RUN', '#e4572e', now);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillText('3 stages: farmyard → barn → kitchen → the woods', VIEW_W / 2, 610);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(43, 26, 14, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, 320);
  ctx.font = '24px "Trebuchet MS", sans-serif';
  ctx.fillText('Press P or click to keep running', VIEW_W / 2, 380);
  ctx.restore();
}

export function drawEnd(ctx, game, now) {
  const escaped = game.state === 'escaped';
  ctx.save();
  ctx.fillStyle = escaped ? 'rgba(27, 67, 30, 0.72)' : 'rgba(90, 20, 10, 0.74)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#a8e063' : '#ff6b5e';
  ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
  ctx.fillText(escaped ? 'YOU ESCAPED!' : 'CAUGHT!', VIEW_W / 2, 210);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '30px "Trebuchet MS", sans-serif';
  ctx.fillText(
    escaped
      ? 'You made it to the woods. The farmer is still looking for you.'
      : 'The farmer got you… tonight you are Thanksgiving dinner.',
    VIEW_W / 2, 280,
  );
  ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
  ctx.fillText(`SCORE ${game.score}      DISTANCE ${Math.floor(game.distanceM)} m`, VIEW_W / 2, 350);
  if (escaped) {
    ctx.fillStyle = '#ffd23f';
    ctx.font = '24px "Trebuchet MS", sans-serif';
    ctx.fillText(`Corn collected: ${game.corn}  ·  Best distance: ${Math.floor(Math.max(game.bestDistanceM, game.distanceM))} m`, VIEW_W / 2, 392);
  }
  const pulse = 1 + Math.sin(now * 3) * 0.04;
  drawButton(ctx, VIEW_W / 2 - 130 * pulse, 450, 260 * pulse, 64, 'RUN AGAIN  (R)', '#e4572e', now);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillText('Tip: corn pushes the farmer back — grab every cob.', VIEW_W / 2, 580);
  ctx.restore();
}

export function drawButton(ctx, x, y, w, h, label, color, now) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

// Button hit areas, shared by the drawer and the click handler.
export function titleButtonRect() {
  return { x: VIEW_W / 2 - 130, y: 500, w: 260, h: 64 };
}
export function endButtonRect() {
  return { x: VIEW_W / 2 - 130, y: 450, w: 260, h: 64 };
}
export function inside(rect, px, py) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}
