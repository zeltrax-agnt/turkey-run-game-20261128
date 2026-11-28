// The farmer: he chases from behind and gains ground on every stumble.
// His gap to the turkey is the real health bar — when it closes, dinner is served.
import { GROUND_Y, FARMER_GAP_START, FARMER_GAP_MAX, FARMER_GAP_CAUGHT, PALETTE } from './config.js';

export const FARMER_W = 84;
export const FARMER_H = 128;

export function createFarmer() {
  return {
    gap: FARMER_GAP_START, // pixels behind the turkey
    runPhase: 0,
    shoutCooldown: 0,
    spotted: false,
  };
}

export function farmerX(turkeyX, farmer) {
  return turkeyX - farmer.gap - FARMER_W + 10;
}

export function updateFarmer(farmer, dt, speed, audio) {
  farmer.runPhase += dt * 12;
  farmer.shoutCooldown -= dt;
  const close = farmer.gap < 70;
  if (close && !farmer.spotted) {
    farmer.spotted = true;
    if (farmer.shoutCooldown <= 0) {
      audio.shout();
      farmer.shoutCooldown = 2.5;
    }
  } else if (!close) {
    farmer.spotted = false;
  }
  return farmer;
}

// Called when the turkey stumbles: the farmer lunges closer.
export function farmerGain(farmer, amount) {
  farmer.gap = Math.max(FARMER_GAP_CAUGHT, farmer.gap - amount);
}

export function farmerCaught(farmer) {
  return farmer.gap <= FARMER_GAP_CAUGHT + 1;
}

export function drawFarmer(ctx, farmer, turkeyX, now) {
  const x = farmerX(turkeyX, farmer);
  const y = GROUND_Y - FARMER_H;
  const legSwing = Math.sin(farmer.runPhase) * 12;
  const armSwing = Math.sin(farmer.runPhase) * 8;

  ctx.save();
  // Overalls legs.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 34, y + 78);
  ctx.lineTo(x + 34 + legSwing, y + FARMER_H);
  ctx.moveTo(x + 52, y + 78);
  ctx.lineTo(x + 52 - legSwing, y + FARMER_H);
  ctx.stroke();
  // Body: shirt + overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.fillRect(x + 22, y + 34, 44, 48);
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(x + 24, y + 62, 40, 26);
  ctx.fillRect(x + 24, y + 40, 8, 34);
  ctx.fillRect(x + 56, y + 40, 8, 34);
  // Arms reaching forward, grabbing at the turkey.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + 62, y + 44);
  ctx.lineTo(x + 84, y + 52 + armSwing);
  ctx.moveTo(x + 62, y + 56);
  ctx.lineTo(x + 82, y + 66 - armSwing);
  ctx.stroke();
  // Hands.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(x + 86, y + 52 + armSwing, 6, 0, Math.PI * 2);
  ctx.arc(x + 84, y + 66 - armSwing, 6, 0, Math.PI * 2);
  ctx.fill();
  // Head + angry face.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(x + 44, y + 20, 15, 0, Math.PI * 2);
  ctx.fill();
  // Moustache + brows.
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(x + 34, y + 24, 20, 4);
  ctx.fillRect(x + 32, y + 12, 9, 3);
  ctx.fillRect(x + 47, y + 12, 9, 3);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + 38, y + 18, 3, 0, Math.PI * 2);
  ctx.arc(x + 50, y + 18, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(x + 40, y + 18, 1.5, 0, Math.PI * 2);
  ctx.arc(x + 52, y + 18, 1.5, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(x + 44, y + 6, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + 30, y - 8, 28, 14);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x + 30, y + 2, 28, 4);
  ctx.restore();

  // "SPOTTED!" bubble when he is right behind the turkey.
  if (farmer.spotted) {
    const bob = Math.sin(now * 6) * 3;
    ctx.save();
    ctx.translate(x + 44, y - 34 + bob);
    ctx.fillStyle = '#fff3d6';
    ctx.strokeStyle = '#2b1a0e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-52, -20, 104, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d62828';
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SPOTTED!', 0, -2);
    ctx.restore();
  }
}
