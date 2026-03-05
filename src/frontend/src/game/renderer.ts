import type {
  Car,
  Coin,
  IceTrap,
  LiveRaceState,
  Obstacle,
  Particle,
  TrackDefinition,
  Vec2,
} from "./types";

// ── Rendering helpers ─────────────────────────────────────────────────────────

// ── Track ─────────────────────────────────────────────────────────────────────

export function drawTrackBackground(
  ctx: CanvasRenderingContext2D,
  track: TrackDefinition,
  w: number,
  h: number,
) {
  // Base background
  ctx.fillStyle = track.bgColor;
  ctx.fillRect(0, 0, w, h);

  // Decorative background elements per track theme
  if (track.id === "space") {
    drawStars(ctx, w, h);
  } else if (track.id === "volcano") {
    drawLavaBackground(ctx, w, h);
  } else if (track.id === "city") {
    drawCityBackground(ctx, w, h);
  }
}

function drawStars(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Static stars using seeded positions
  for (let i = 0; i < 120; i++) {
    const x = (((i * 137.508 * 7) % w) + w) % w;
    const y = (((i * 137.508 * 13) % h) + h) % h;
    const size = i % 4 === 0 ? 2 : 1;
    const alpha = 0.4 + (i % 5) * 0.1;
    ctx.fillStyle = `rgba(200, 220, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLavaBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
) {
  // Lava pools in corners
  const gradient = ctx.createRadialGradient(50, 50, 10, 50, 50, 200);
  gradient.addColorStop(0, "rgba(255, 80, 0, 0.15)");
  gradient.addColorStop(1, "transparent");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

function drawCityBackground(
  ctx: CanvasRenderingContext2D,
  _w: number,
  _h: number,
) {
  // Building silhouettes
  const buildings = [
    { x: 30, y: 50, w: 60, h: 200 },
    { x: 900, y: 80, w: 70, h: 180 },
    { x: 20, y: 500, w: 50, h: 150 },
    { x: 910, y: 520, w: 55, h: 130 },
  ];
  for (const b of buildings) {
    ctx.fillStyle = "rgba(20, 30, 45, 0.7)";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    // Windows
    for (let wy = b.y + 10; wy < b.y + b.h - 10; wy += 22) {
      for (let wx = b.x + 8; wx < b.x + b.w - 8; wx += 16) {
        const lit = Math.sin(wx * 7 + wy * 13) > 0;
        if (lit) {
          ctx.fillStyle = "rgba(255, 220, 100, 0.5)";
          ctx.fillRect(wx, wy, 8, 12);
        }
      }
    }
  }
}

export function drawRoad(
  ctx: CanvasRenderingContext2D,
  track: TrackDefinition,
) {
  const wps = track.waypoints;
  const total = wps.length;

  // Draw road outer edge (glow)
  ctx.strokeStyle = track.roadEdgeColor;
  ctx.lineWidth = track.roadWidth + 18;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(wps[0].x, wps[0].y);
  for (let i = 1; i < total; i++) {
    ctx.lineTo(wps[i].x, wps[i].y);
  }
  ctx.closePath();
  ctx.stroke();

  // Draw road surface
  ctx.strokeStyle = track.roadColor;
  ctx.lineWidth = track.roadWidth;
  ctx.beginPath();
  ctx.moveTo(wps[0].x, wps[0].y);
  for (let i = 1; i < total; i++) {
    ctx.lineTo(wps[i].x, wps[i].y);
  }
  ctx.closePath();
  ctx.stroke();

  // Draw center dashed line
  ctx.setLineDash([20, 15]);
  ctx.strokeStyle = track.lineColor;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(wps[0].x, wps[0].y);
  for (let i = 1; i < total; i++) {
    ctx.lineTo(wps[i].x, wps[i].y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.setLineDash([]);

  // Start/finish line
  drawFinishLine(ctx, wps[0], wps[1], track);
}

function drawFinishLine(
  ctx: CanvasRenderingContext2D,
  a: Vec2,
  b: Vec2,
  track: TrackDefinition,
) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const halfW = track.roadWidth / 2;

  // Checkered finish
  const squares = 6;
  for (let i = 0; i < squares; i++) {
    const t = (i / squares - 0.5) * halfW * 2;
    const sq = {
      x: a.x + nx * t,
      y: a.y + ny * t,
    };
    ctx.fillStyle = i % 2 === 0 ? "white" : "#222";
    ctx.save();
    ctx.translate(sq.x, sq.y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.fillRect(-8, -halfW / squares, 16, (halfW / squares) * 2);
    ctx.restore();
  }
}

// ── Obstacles ─────────────────────────────────────────────────────────────────

export function drawObstacles(
  ctx: CanvasRenderingContext2D,
  obstacles: Obstacle[],
  time: number,
) {
  for (const obs of obstacles) {
    if (!obs.active) continue;

    ctx.save();
    ctx.translate(obs.pos.x, obs.pos.y);

    if (obs.type === "ramp") {
      drawRamp(ctx, obs.radius);
    } else if (obs.type === "portal") {
      drawPortal(ctx, obs.radius, time);
    } else if (obs.type === "trap") {
      drawTrap(ctx, obs.radius);
    }

    ctx.restore();
  }
}

function drawRamp(ctx: CanvasRenderingContext2D, r: number) {
  ctx.fillStyle = "#FF8800";
  ctx.strokeStyle = "#FFCC00";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r, r * 0.3);
  ctx.lineTo(r, -r * 0.3);
  ctx.lineTo(r, r * 0.5);
  ctx.lineTo(-r, r * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Arrow
  ctx.fillStyle = "#FFE000";
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.5);
  ctx.lineTo(r * 0.4, r * 0.1);
  ctx.lineTo(-r * 0.4, r * 0.1);
  ctx.closePath();
  ctx.fill();
}

function drawPortal(ctx: CanvasRenderingContext2D, r: number, time: number) {
  const pulse = 0.8 + 0.2 * Math.sin(time * 4);
  // Outer glow
  const grad = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.4);
  grad.addColorStop(0, "rgba(100, 50, 255, 0.8)");
  grad.addColorStop(0.5, "rgba(180, 100, 255, 0.4)");
  grad.addColorStop(1, "transparent");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.4 * pulse, 0, Math.PI * 2);
  ctx.fill();
  // Portal ring
  ctx.strokeStyle = `rgba(200, 100, 255, ${pulse})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  // Inner swirl
  ctx.strokeStyle = "rgba(255, 200, 255, 0.8)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.6, time * 2, time * 2 + Math.PI * 1.5);
  ctx.stroke();
}

function drawTrap(ctx: CanvasRenderingContext2D, r: number) {
  // Ice/spike trap
  ctx.strokeStyle = "#88CCFF";
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.fillStyle = "rgba(100, 180, 255, 0.6)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a + 0.5) * r * 0.5, Math.sin(a + 0.5) * r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

// ── Ice Traps ─────────────────────────────────────────────────────────────────

export function drawIceTraps(
  ctx: CanvasRenderingContext2D,
  iceTraps: IceTrap[],
) {
  for (const trap of iceTraps) {
    const alpha = Math.min(1, trap.life);
    ctx.save();
    ctx.translate(trap.pos.x, trap.pos.y);
    ctx.globalAlpha = alpha * 0.8;
    ctx.fillStyle = "#AADDFF";
    ctx.strokeStyle = "#88BBFF";
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * trap.radius, Math.sin(a) * trap.radius);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, trap.radius * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

// ── Coins ─────────────────────────────────────────────────────────────────────

export function drawCoins(
  ctx: CanvasRenderingContext2D,
  coins: Coin[],
  time: number,
) {
  for (const coin of coins) {
    if (coin.collected) continue;
    const bob = Math.sin(time * 3 + coin.bobOffset) * 2;

    ctx.save();
    ctx.translate(coin.pos.x, coin.pos.y + bob);

    // Glow
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, coin.radius * 2);
    grad.addColorStop(0, "rgba(255, 220, 0, 0.5)");
    grad.addColorStop(1, "transparent");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, coin.radius * 2, 0, Math.PI * 2);
    ctx.fill();

    // Coin
    ctx.fillStyle = "#FFD700";
    ctx.strokeStyle = "#FFA500";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, coin.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // $ sign
    ctx.fillStyle = "#AA7700";
    ctx.font = `bold ${coin.radius}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("¢", 0, 0);

    ctx.restore();
  }
}

// ── Cars ──────────────────────────────────────────────────────────────────────

export function drawCar(
  ctx: CanvasRenderingContext2D,
  car: Car,
  isPlayer: boolean,
) {
  ctx.save();
  ctx.translate(car.pos.x, car.pos.y);
  ctx.rotate(car.angle);

  // Shield effect
  if (car.isShielded) {
    const shieldAlpha = 0.4 + 0.3 * Math.sin(performance.now() / 200);
    ctx.strokeStyle = `rgba(100, 255, 100, ${shieldAlpha})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Stun sparks
  if (car.isStunned) {
    const t = performance.now() / 100;
    ctx.strokeStyle = "#FFFF00";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + t;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
      ctx.lineTo(Math.cos(a + 0.5) * 26, Math.sin(a + 0.5) * 26);
      ctx.stroke();
    }
  }

  // Slip ice effect
  if (car.isSlipping) {
    ctx.fillStyle = "rgba(100, 200, 255, 0.2)";
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw car body by type
  const c = car.stats;
  switch (car.type) {
    case "rocket":
      drawRocketCar(ctx, c.bodyColor, c.accentColor, isPlayer);
      break;
    case "tank":
      drawTankCar(ctx, c.bodyColor, c.accentColor, isPlayer);
      break;
    case "flying":
      drawFlyingCar(ctx, c.bodyColor, c.accentColor, isPlayer);
      break;
    case "robot":
      drawRobotCar(ctx, c.bodyColor, c.accentColor, isPlayer);
      break;
  }

  // Player indicator
  if (isPlayer) {
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("YOU", 0, -26);
  }

  ctx.restore();
}

function drawRocketCar(
  ctx: CanvasRenderingContext2D,
  body: string,
  accent: string,
  player: boolean,
) {
  // Sleek elongated rocket shape
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(14, -8);
  ctx.lineTo(-16, -7);
  ctx.lineTo(-20, 0);
  ctx.lineTo(-16, 7);
  ctx.lineTo(14, 8);
  ctx.closePath();
  ctx.fill();

  // Nose cone
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(14, -5);
  ctx.lineTo(14, 5);
  ctx.closePath();
  ctx.fill();

  // Engine exhaust
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.rect(-22, -4, 6, 8);
  ctx.fill();

  // Canopy
  ctx.fillStyle = player ? "rgba(0,255,255,0.7)" : "rgba(255,255,255,0.4)";
  ctx.beginPath();
  ctx.ellipse(4, 0, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTankCar(
  ctx: CanvasRenderingContext2D,
  body: string,
  accent: string,
  player: boolean,
) {
  // Wide boxy tank body
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.rect(-20, -11, 40, 22);
  ctx.fill();

  // Treads
  ctx.fillStyle = "#111";
  ctx.fillRect(-22, -14, 44, 6);
  ctx.fillRect(-22, 8, 44, 6);

  // Turret
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();

  // Cannon
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(20, 0);
  ctx.stroke();

  // Viewport
  ctx.fillStyle = player ? "rgba(0,255,0,0.7)" : "rgba(0,200,0,0.4)";
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlyingCar(
  ctx: CanvasRenderingContext2D,
  body: string,
  accent: string,
  player: boolean,
) {
  // Wing-like shape
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(0, -16);
  ctx.lineTo(-18, -10);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-18, 10);
  ctx.lineTo(0, 16);
  ctx.closePath();
  ctx.fill();

  // Center body
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.ellipse(4, 0, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cockpit
  ctx.fillStyle = player ? "rgba(50,150,255,0.8)" : "rgba(100,150,255,0.5)";
  ctx.beginPath();
  ctx.ellipse(6, 0, 6, 3, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawRobotCar(
  ctx: CanvasRenderingContext2D,
  body: string,
  accent: string,
  player: boolean,
) {
  // Square angular robot shape
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.rect(-16, -12, 32, 24);
  ctx.fill();

  // Angular front plates
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(16, -12);
  ctx.lineTo(22, -6);
  ctx.lineTo(22, 6);
  ctx.lineTo(16, 12);
  ctx.closePath();
  ctx.fill();

  // Panel lines
  ctx.strokeStyle = "rgba(0,0,0,0.5)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(16, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(0, 12);
  ctx.stroke();

  // Eye visor
  ctx.fillStyle = player ? "rgba(200,0,255,0.9)" : "rgba(150,0,200,0.5)";
  ctx.fillRect(4, -4, 12, 8);
}

// ── Particles ─────────────────────────────────────────────────────────────────

export function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
) {
  for (const p of particles) {
    const alpha = p.alpha * (p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.pos.x, p.pos.y, p.size * (p.life / p.maxLife), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function createTurboParticles(
  car: Car,
  particles: Particle[],
  nextId: { v: number },
) {
  const backward = -Math.PI;
  const spread = 0.5;
  for (let i = 0; i < 3; i++) {
    const angle = car.angle + backward + (Math.random() - 0.5) * spread;
    const speed = 60 + Math.random() * 80;
    const colors = [
      car.stats.accentColor,
      car.stats.color,
      "#FFFFFF",
      "#FFAA00",
    ];
    particles.push({
      id: nextId.v++,
      pos: {
        x: car.pos.x - Math.cos(car.angle) * 18,
        y: car.pos.y - Math.sin(car.angle) * 18,
      },
      vel: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 0.9,
      size: 3 + Math.random() * 4,
      life: 0.4 + Math.random() * 0.3,
      maxLife: 0.7,
    });
  }
}

export function createDriftParticles(
  car: Car,
  particles: Particle[],
  nextId: { v: number },
) {
  const angle = car.angle + Math.PI + (Math.random() - 0.5) * 0.8;
  particles.push({
    id: nextId.v++,
    pos: { x: car.pos.x, y: car.pos.y },
    vel: { x: Math.cos(angle) * 30, y: Math.sin(angle) * 30 },
    color: "rgba(180, 180, 180, 1)",
    alpha: 0.6,
    size: 4 + Math.random() * 3,
    life: 0.5,
    maxLife: 0.5,
  });
}

export function createSparkParticles(
  pos: Vec2,
  particles: Particle[],
  nextId: { v: number },
) {
  for (let i = 0; i < 5; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 80 + Math.random() * 120;
    particles.push({
      id: nextId.v++,
      pos: { x: pos.x, y: pos.y },
      vel: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
      color: i % 2 === 0 ? "#FFFF00" : "#FF8800",
      alpha: 1,
      size: 2 + Math.random() * 2,
      life: 0.2 + Math.random() * 0.3,
      maxLife: 0.5,
    });
  }
}

export function updateParticles(particles: Particle[], dt: number): Particle[] {
  for (const p of particles) {
    p.pos.x += p.vel.x * dt;
    p.pos.y += p.vel.y * dt;
    p.vel.x *= 0.92 ** (dt * 60);
    p.vel.y *= 0.92 ** (dt * 60);
    p.life -= dt;
  }
  return particles.filter((p) => p.life > 0);
}

// ── Camera ────────────────────────────────────────────────────────────────────

export function applyCameraTransform(
  ctx: CanvasRenderingContext2D,
  playerCar: Car,
  canvasW: number,
  canvasH: number,
  mode: "follow" | "overhead",
) {
  ctx.save();
  if (mode === "follow") {
    // Follow camera: rotate with car, keep car centered
    const tx = canvasW / 2 - playerCar.pos.x;
    const ty = canvasH / 2 - playerCar.pos.y;
    ctx.translate(tx, ty);
  }
  // 'overhead' mode: no transform, full track visible
}

export function resetCameraTransform(ctx: CanvasRenderingContext2D) {
  ctx.restore();
}

// ── Countdown ─────────────────────────────────────────────────────────────────

export function drawCountdown(
  ctx: CanvasRenderingContext2D,
  timer: number,
  w: number,
  h: number,
) {
  const text = timer > 0 ? String(Math.ceil(timer)) : "GO!";
  const size = timer > 0 ? 120 : 140;

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.font = `bold ${size + 4}px "Bricolage Grotesque", sans-serif`;
  ctx.fillText(text, w / 2 + 4, h / 2 + 4);

  // Glow
  ctx.shadowBlur = 30;
  ctx.shadowColor = timer > 0 ? "#FF4400" : "#00FF88";
  ctx.fillStyle = timer > 0 ? "#FF8800" : "#00FF88";
  ctx.font = `bold ${size}px "Bricolage Grotesque", sans-serif`;
  ctx.fillText(text, w / 2, h / 2);
  ctx.shadowBlur = 0;

  ctx.restore();
}

// ── Race Position Arrows ──────────────────────────────────────────────────────

export function drawPositionArrow(
  ctx: CanvasRenderingContext2D,
  car: Car,
  color: string,
) {
  const arrowY = car.pos.y - 35;
  ctx.save();
  ctx.translate(car.pos.x, arrowY);
  ctx.fillStyle = color;
  ctx.strokeStyle = "black";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(-6, -4);
  ctx.lineTo(6, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
