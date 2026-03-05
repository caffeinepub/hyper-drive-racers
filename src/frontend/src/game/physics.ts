import { getTrack } from "./tracks";
import type {
  Car,
  Coin,
  IceTrap,
  Obstacle,
  TrackDefinition,
  Vec2,
} from "./types";
import type { InputState } from "./types";

const DRIFT_GRIP = 0.15; // lateral friction during drift
const NORMAL_GRIP = 0.88; // lateral friction normally
const FRICTION = 0.97; // forward friction
const TURBO_MULTIPLIER = 1.6;
const TURBO_DURATION = 3;
const DRIFT_TURBO_FILL = 0.4; // turbo fill rate per second while drifting
const TURBO_DRAIN = 0.5; // turbo drain rate per second while using
const STUN_DURATION = 2;
const SLIP_DURATION = 2;
const SHIELD_DURATION = 5;
const RAMP_DURATION = 1;
const TRAP_SLOW = 0.3;
const TRAP_DURATION = 1.5;

export function updateCar(
  car: Car,
  input: InputState | null,
  dt: number,
  track: TrackDefinition,
  obstacles: Obstacle[],
  iceTraps: IceTrap[],
  coins: Coin[],
  onCoinCollect: (id: number) => void,
  onPowerUse: (car: Car) => void,
): void {
  if (car.finished) return;

  // Tick timers
  if (car.isStunned) {
    car.stunTimer -= dt;
    if (car.stunTimer <= 0) {
      car.isStunned = false;
      car.stunTimer = 0;
    }
  }
  if (car.isSlipping) {
    car.slipTimer -= dt;
    if (car.slipTimer <= 0) {
      car.isSlipping = false;
      car.slipTimer = 0;
    }
  }
  if (car.isShielded) {
    car.shieldTimer -= dt;
    if (car.shieldTimer <= 0) {
      car.isShielded = false;
      car.shieldTimer = 0;
    }
  }
  if (car.isTurboing) {
    car.turboTimer -= dt;
    car.turboBar = Math.max(0, car.turboBar - TURBO_DRAIN * dt);
    if (car.turboTimer <= 0 || car.turboBar <= 0) {
      car.isTurboing = false;
      car.turboTimer = 0;
    }
  }
  if (car.powerCooldown > 0) {
    car.powerCooldown = Math.max(0, car.powerCooldown - dt);
  }

  if (car.isStunned) {
    // Apply friction only – no control
    car.speed *= FRICTION ** (dt * 60);
    car.lateralSpeed *= 0.85 ** (dt * 60);
    moveCarByVelocity(car, dt);
    return;
  }

  let maxSpd = car.stats.maxSpeed;
  if (car.isTurboing) maxSpd *= TURBO_MULTIPLIER;
  if (car.isSlipping) maxSpd *= TRAP_SLOW;

  const grip = car.isDrifting ? DRIFT_GRIP : NORMAL_GRIP;

  if (input) {
    // Player input
    car.isDrifting = input.drift && Math.abs(car.speed) > 30;

    const accel = car.stats.acceleration;
    if (input.up) {
      car.speed = Math.min(car.speed + accel * dt, maxSpd);
    } else if (input.down) {
      car.speed = Math.max(car.speed - accel * 1.4 * dt, -maxSpd * 0.4);
    } else {
      car.speed *= FRICTION ** (dt * 60);
    }

    if (Math.abs(car.speed) > 10) {
      const steerAmount = car.stats.handling * (car.isDrifting ? 1.6 : 1.0);
      if (input.left) car.angle -= steerAmount * Math.sign(car.speed) * dt * 60;
      if (input.right)
        car.angle += steerAmount * Math.sign(car.speed) * dt * 60;
    }

    // Drift turbo fill
    if (car.isDrifting && Math.abs(car.speed) > 50) {
      car.turboBar = Math.min(1, car.turboBar + DRIFT_TURBO_FILL * dt);
    }

    // Turbo activation
    if (input.turbo && car.turboBar > 0.1 && !car.isTurboing) {
      car.isTurboing = true;
      car.turboTimer = TURBO_DURATION;
    }

    // Power activation
    if (input.power && car.powerCooldown <= 0) {
      onPowerUse(car);
      car.powerCooldown = 8;
    }
  }

  // Lateral velocity during drift vs grip
  const forwardX = Math.cos(car.angle);
  const forwardY = Math.sin(car.angle);
  const rightX = -Math.sin(car.angle);
  const rightY = Math.cos(car.angle);

  // Current velocity decomposed
  const velFwd = car.velocity.x * forwardX + car.velocity.y * forwardY;
  const velLat = car.velocity.x * rightX + car.velocity.y * rightY;

  // Blend toward intended speed
  const targetFwd = car.speed;
  const newFwd =
    velFwd +
    (targetFwd - velFwd) * Math.min(1, (car.stats.acceleration / 200) * dt);

  // Lateral: reduce based on grip
  const newLat = velLat * grip ** (dt * 60);
  car.lateralSpeed = newLat;

  car.velocity.x = forwardX * newFwd + rightX * newLat;
  car.velocity.y = forwardY * newFwd + rightY * newLat;
  car.speed = newFwd;

  moveCarByVelocity(car, dt);

  // Obstacle collisions
  checkObstacles(car, obstacles, dt);

  // Ice trap collisions
  for (const trap of iceTraps) {
    if (trap.ownerId === car.id) continue;
    const dx = car.pos.x - trap.pos.x;
    const dy = car.pos.y - trap.pos.y;
    if (Math.sqrt(dx * dx + dy * dy) < trap.radius + 16) {
      if (!car.isShielded && !car.isSlipping) {
        car.isSlipping = true;
        car.slipTimer = SLIP_DURATION;
      }
    }
  }

  // Coin collection
  for (const coin of coins) {
    if (coin.collected) continue;
    const dx = car.pos.x - coin.pos.x;
    const dy = car.pos.y - coin.pos.y;
    if (Math.sqrt(dx * dx + dy * dy) < coin.radius + 14) {
      coin.collected = true;
      onCoinCollect(coin.id);
    }
  }

  // Lap progress
  updateLapProgress(car, track);
}

function moveCarByVelocity(car: Car, dt: number) {
  car.pos.x += car.velocity.x * dt;
  car.pos.y += car.velocity.y * dt;
}

function checkObstacles(car: Car, obstacles: Obstacle[], _dt: number) {
  for (const obs of obstacles) {
    if (!obs.active || obs.triggerCooldown > 0) continue;
    if (obs.type === "portal") continue; // handled separately

    const dx = car.pos.x - obs.pos.x;
    const dy = car.pos.y - obs.pos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < obs.radius + 14) {
      if (obs.type === "ramp") {
        car.isTurboing = true;
        car.turboTimer = Math.max(car.turboTimer, RAMP_DURATION);
        obs.triggerCooldown = 1.5;
      } else if (obs.type === "trap") {
        if (!car.isShielded) {
          car.isSlipping = true;
          car.slipTimer = TRAP_DURATION;
        }
        obs.triggerCooldown = 2;
      }
    }
  }
}

export function checkPortalCollisions(
  car: Car,
  obstacles: Obstacle[],
): boolean {
  const portals = obstacles.filter(
    (o) => o.type === "portal" && o.active && o.triggerCooldown <= 0,
  );

  for (const portal of portals) {
    const dx = car.pos.x - portal.pos.x;
    const dy = car.pos.y - portal.pos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < portal.radius + 12 && portal.portalPairId !== undefined) {
      // Find partner portal
      const partner = portals.find(
        (p) => p.portalPairId === portal.portalPairId && p.id !== portal.id,
      );
      if (partner) {
        car.pos.x = partner.pos.x;
        car.pos.y = partner.pos.y;
        portal.triggerCooldown = 2;
        partner.triggerCooldown = 2;
        return true;
      }
    }
  }
  return false;
}

function updateLapProgress(car: Car, track: TrackDefinition) {
  const wps = track.waypoints;
  const total = wps.length;

  // Find nearest waypoint ahead
  const wp = wps[car.currentWaypoint % total];
  const dx = wp.x - car.pos.x;
  const dy = wp.y - car.pos.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < track.roadWidth * 0.75) {
    const prevWp = car.currentWaypoint;
    car.currentWaypoint = (car.currentWaypoint + 1) % total;

    // Detect lap completion (wrapping around index 0)
    if (prevWp > 0 && car.currentWaypoint === 0) {
      car.lapsCompleted++;
      const now = performance.now() / 1000;
      car.lapTimes.push(now - car.currentLapStart);
      car.currentLapStart = now;
    }
  }

  // Continuous progress for position ranking
  car.lapProgress = car.lapsCompleted + car.currentWaypoint / total;
  car.totalDistance = car.lapProgress;
}

export function applyStun(target: Car) {
  if (target.isShielded) return;
  target.isStunned = true;
  target.stunTimer = STUN_DURATION;
  target.speed *= 0.3;
}

export function applyShield(car: Car) {
  car.isShielded = true;
  car.shieldTimer = SHIELD_DURATION;
}

export function tickObstacles(obstacles: Obstacle[], dt: number) {
  for (const obs of obstacles) {
    if (obs.triggerCooldown > 0) {
      obs.triggerCooldown = Math.max(0, obs.triggerCooldown - dt);
    }
  }
}

export function tickIceTraps(iceTraps: IceTrap[], dt: number): IceTrap[] {
  for (const trap of iceTraps) {
    trap.life -= dt;
  }
  return iceTraps.filter((t) => t.life > 0);
}
