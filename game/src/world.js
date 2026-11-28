// The world: distance, speed, parallax scenery per stage, particles
// (feathers, speed lines, dust) and screen shake. It owns the ground the
// turkey runs on and the farm, barn and kitchen rolling past behind it.
import { VIEW_W, VIEW_H, GROUND_Y, PALETTE } from './config.js';
import { makeRng, range } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const hills = [];
  for (let i = 0; i < 8; i += 1) hills.push({ x: i * 260, w: range(rng, 180, 320), h: range(rng, 60, 140) });
  const trees = [];
  for (let i = 0; i < 10; i += 1) trees.push({ x: i * 190 + range(rng, 0, 80), s: range(rng, 0.8, 1.3) });
  const clouds = [];
  for (let i = 0; i < 6; i += 1) clouds.push({ x: range(rng, 0, VIEW_W), y: range(rng, 40, 180), s: range(rng, 0.7, 1.4), v: range(rng, 8, 20) });
  return {
    rng,
    distancePx: 0,
    shake: 0,
    shakeT: 0,
    particles: [],
    hills,
    trees,
    clouds,
    dustTimer: 0,
  };
}

export function worldDistanceM(world) {
  return world.distancePx / 22;
}

export function addShake(world, amount) {
  world.shake = Math.max(world.shake, amount);
  world.shakeT = 0.35;
}

export function burstFeathers(world, x, y, n = 14) {
  for (let i = 0; i < n; i += 1) {
    world.particles.push({
      kind: 'feather',
      x, y,
      vx: range(world.rng, -160, 60),
      vy: range(world.rng, -260, -40),
      rot: range(world.rng, 0, 6.28),
      vr: range(world.rng, -6, 6),
      life: range(world.rng, 0.5, 1.1),
      maxLife: 1.1,
      size: range(world.rng, 6, 12),
    });
  }
}

export function burstDust(world, x, y) {
  world.particles.push({
    kind: 'dust', x, y, vx: range(world.rng, -40, -10), vy: range(world.rng, -30, -5),
    rot: 0, vr: 0, life: 0.4, maxLife: 0.4, size: range(world.rng, 5, 9),
  });
}

export function updateWorld(world, dt, speed, running) {
  world.distancePx += speed * dt;
  if (world.shakeT > 0) {
    world.shakeT -= dt;
    if (world.shakeT <= 0) world.shake = 0;
  }
  for (const c of world.clouds) {
    c.x -= c.v * dt;
    if (c.x < -160) { c.x = VIEW_W + 40; c.y = range(world.rng, 40, 180); }
  }
  if (running) {
    world.dustTimer -= dt;
    if (world.dustTimer <= 0) {
      burstDust(world, 240, GROUND_Y - 4);
      world.dustTimer = 0.12;
    }
  }
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.kind === 'feather' ? 320 : 60) * dt;
    p.rot += p.vr * dt;
    if (p.y > GROUND_Y + 4 && p.kind === 'feather') { p.y = GROUND_Y + 4; p.vy = 0; p.vx *= 0.9; }
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}

export function drawWorld(ctx, world, stage, speed, now, hideMenu = false) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.sky);
  sky.addColorStop(1, '#ffe8b3');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

  // Sun.
  ctx.fillStyle = '#fff2b0';
  ctx.beginPath();
  ctx.arc(1080, 90, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 242, 176, 0.35)';
  ctx.beginPath();
  ctx.arc(1080, 90, 66, 0, Math.PI * 2);
  ctx.fill();

  // Clouds.
  ctx.fillStyle = 'rgba(255, 250, 235, 0.9)';
  for (const c of world.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 52 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + 30 * c.s, c.y + 6 * c.s, 34 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far hills / rooftops, parallax 0.25.
  const off = (world.distancePx * 0.25) % 1040;
  ctx.fillStyle = stage.far;
  for (let i = -1; i < 3; i += 1) {
    const hx = i * 520 - off + 200;
    ctx.beginPath();
    ctx.moveTo(hx - 260, GROUND_Y);
    ctx.quadraticCurveTo(hx, GROUND_Y - 150, hx + 260, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }

  if (stage.index === 0) drawFarmyardBack(ctx, world, stage);
  else if (stage.index === 1) drawBarnBack(ctx, world, stage);
  else drawKitchenBack(ctx, world, stage, hideMenu);

  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 6);
  // Ground texture dashes scrolling with the world.
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 3;
  const dashOff = world.distancePx % 90;
  ctx.beginPath();
  for (let x = -dashOff; x < VIEW_W; x += 90) {
    ctx.moveTo(x, GROUND_Y + 34);
    ctx.lineTo(x + 44, GROUND_Y + 34);
    ctx.moveTo(x + 12, GROUND_Y + 78);
    ctx.lineTo(x + 60, GROUND_Y + 78);
  }
  ctx.stroke();

  // Speed lines when running fast.
  if (speed > 500) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const y = 120 + ((i * 97 + Math.floor(now * 900)) % 420);
      const x = VIEW_W - ((now * 1400 + i * 211) % (VIEW_W + 200)) + 100;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 70, y);
    }
    ctx.stroke();
  }

  // Particles.
  for (const p of world.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.kind === 'feather') {
      ctx.fillStyle = '#8a5a2b';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c98a3f';
      ctx.beginPath();
      ctx.ellipse(-p.size * 0.6, 0, p.size * 0.4, p.size * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(210, 180, 140, 0.8)';
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawFarmyardBack(ctx, world, stage) {
  const off = (world.distancePx * 0.5) % 900;
  // Farmhouse.
  const fx = 700 - off;
  ctx.fillStyle = '#f4ead8';
  ctx.fillRect(fx, GROUND_Y - 170, 220, 170);
  ctx.fillStyle = '#a34a2a';
  ctx.beginPath();
  ctx.moveTo(fx - 16, GROUND_Y - 168);
  ctx.lineTo(fx + 110, GROUND_Y - 240);
  ctx.lineTo(fx + 236, GROUND_Y - 168);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(fx + 90, GROUND_Y - 80, 40, 80);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(fx + 24, GROUND_Y - 130, 34, 34);
  ctx.fillRect(fx + 162, GROUND_Y - 130, 34, 34);
  // Fence line.
  ctx.strokeStyle = stage.near;
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = 0; x < VIEW_W; x += 60) {
    ctx.moveTo(x, GROUND_Y - 26);
    ctx.lineTo(x, GROUND_Y - 2);
  }
  ctx.moveTo(0, GROUND_Y - 24);
  ctx.lineTo(VIEW_W, GROUND_Y - 24);
  ctx.moveTo(0, GROUND_Y - 12);
  ctx.lineTo(VIEW_W, GROUND_Y - 12);
  ctx.stroke();
  // Pumpkins.
  for (let i = 0; i < 3; i += 1) {
    const px = 240 + i * 380 - ((world.distancePx * 0.7) % 1140);
    drawPumpkin(ctx, px, GROUND_Y - 12);
  }
}

function drawPumpkin(ctx, x, y) {
  ctx.fillStyle = '#e8722a';
  ctx.beginPath();
  ctx.ellipse(x, y, 26, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c85a17';
  ctx.beginPath();
  ctx.ellipse(x - 8, y, 10, 18, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 8, y, 10, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a8f3c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  ctx.quadraticCurveTo(x + 4, y - 28, x + 10, y - 26);
  ctx.stroke();
}

function drawBarnBack(ctx, world, stage) {
  const off = (world.distancePx * 0.5) % 1000;
  const bx = 620 - off;
  // Big red barn.
  ctx.fillStyle = '#a83226';
  ctx.fillRect(bx, GROUND_Y - 230, 280, 230);
  ctx.fillStyle = '#7c241a';
  ctx.beginPath();
  ctx.moveTo(bx - 10, GROUND_Y - 228);
  ctx.quadraticCurveTo(bx + 140, GROUND_Y - 330, bx + 290, GROUND_Y - 228);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4ead8';
  ctx.beginPath();
  ctx.moveTo(bx + 140, GROUND_Y - 228);
  ctx.lineTo(bx + 110, GROUND_Y - 150);
  ctx.lineTo(bx + 170, GROUND_Y - 150);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a1f14';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(bx + 100, GROUND_Y - 120);
  ctx.lineTo(bx + 180, GROUND_Y - 120);
  ctx.moveTo(bx + 140, GROUND_Y - 160);
  ctx.lineTo(bx + 140, GROUND_Y - 60);
  ctx.stroke();
  ctx.fillStyle = '#5a1f14';
  ctx.fillRect(bx + 105, GROUND_Y - 110, 70, 110);
  // Hay bales stacked at the back.
  ctx.fillStyle = '#d9a441';
  for (const [hx, hy] of [[bx - 160, GROUND_Y - 44], [bx - 110, GROUND_Y - 44], [bx + 320, GROUND_Y - 44]]) {
    ctx.beginPath();
    ctx.ellipse(hx, hy, 42, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hanging lanterns.
  for (let i = 0; i < 3; i += 1) {
    const lx = 180 + i * 420 - ((world.distancePx * 0.6) % 1260);
    ctx.strokeStyle = '#3b2f2f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 60);
    ctx.lineTo(lx, 96);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(lx, 108, 12, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKitchenBack(ctx, world, stage, hideMenu) {
  // Kitchen wall: warm tiles and a window with the woods beyond.
  ctx.fillStyle = '#c98a5a';
  ctx.fillRect(0, 0, VIEW_W, 300);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let y = 0; y < 300; y += 50) {
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
  }
  for (let x = 0; x < VIEW_W; x += 70) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 300);
  }
  ctx.stroke();
  // Window showing the escape woods.
  ctx.fillStyle = '#2b4c2e';
  ctx.fillRect(90, 60, 260, 170);
  ctx.fillStyle = '#7ec850';
  ctx.beginPath();
  ctx.moveTo(120, 220);
  ctx.lineTo(170, 120);
  ctx.lineTo(220, 220);
  ctx.closePath();
  ctx.moveTo(210, 220);
  ctx.lineTo(260, 130);
  ctx.lineTo(310, 220);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(210, 60, 14, 170);
  ctx.fillRect(90, 135, 260, 14);
  // Hanging pots and a "THANKSGIVING DINNER" menu board, low on the wall
  // so it never collides with the HUD's farmer warning at the top. Hidden
  // on the end screens so it never shows through the victory/defeat veil.
  if (!hideMenu) {
    ctx.fillStyle = '#3b2f2f';
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TONIGHT: TURKEY DINNER', 480, 190);
    ctx.font = '18px "Trebuchet MS", sans-serif';
    ctx.fillText('— the farmer', 480, 220);
    ctx.strokeStyle = '#3b2f2f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(480, 236);
    ctx.lineTo(820, 236);
    ctx.stroke();
  }
  // Countertop at the back.
  ctx.fillStyle = '#6e4a2f';
  ctx.fillRect(0, GROUND_Y - 120, VIEW_W, 26);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(0, GROUND_Y - 94, VIEW_W, 10);
}
