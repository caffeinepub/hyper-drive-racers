import type {
  AIState,
  Car,
  IceTrap,
  Obstacle,
  TrackDefinition,
  Vec2,
} from "./types";

const AI_CONFIGS = [
  { difficulty: 0.55, deviationScale: 30 },
  { difficulty: 0.72, deviationScale: 18 },
  { difficulty: 0.88, deviationScale: 8 },
];

export function createAIState(index: number): AIState {
  const cfg = AI_CONFIGS[index] ?? AI_CONFIGS[0];
  return {
    targetWaypoint: 1,
    deviation: {
      x: (Math.random() - 0.5) * cfg.deviationScale,
      y: (Math.random() - 0.5) * cfg.deviationScale,
    },
    deviationTimer: 1.5 + Math.random() * 2,
    powerUseTimer: 3 + Math.random() * 5,
    difficulty: cfg.difficulty,
  };
}

export function updateAI(
  car: Car,
  aiState: AIState,
  dt: number,
  track: TrackDefinition,
  _allCars: Car[],
  _obstacles: Obstacle[],
  _iceTraps: IceTrap[],
  onPowerUse: (car: Car) => void,
) {
  if (car.finished || car.isStunned) return;

  const cfg =
    AI_CONFIGS.find((c) => Math.abs(c.difficulty - aiState.difficulty) < 0.1) ??
    AI_CONFIGS[1];

  // Update deviation periodically
  aiState.deviationTimer -= dt;
  if (aiState.deviationTimer <= 0) {
    aiState.deviation = {
      x: (Math.random() - 0.5) * cfg.deviationScale,
      y: (Math.random() - 0.5) * cfg.deviationScale,
    };
    aiState.deviationTimer = 1 + Math.random() * 2;
  }

  // Current target
  const wps = track.waypoints;
  const total = wps.length;
  const targetIdx = aiState.targetWaypoint % total;
  const wp = wps[targetIdx];

  const targetX = wp.x + aiState.deviation.x;
  const targetY = wp.y + aiState.deviation.y;

  const dx = targetX - car.pos.x;
  const dy = targetY - car.pos.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Advance waypoint when close
  if (dist < track.roadWidth * 0.7) {
    aiState.targetWaypoint = (aiState.targetWaypoint + 1) % total;
  }

  // Desired angle to target
  const desiredAngle = Math.atan2(dy, dx);
  const angleDiff = normalizeAngle(desiredAngle - car.angle);

  // Steer toward target
  const steerMax = car.stats.handling * 60;
  car.angle += Math.max(
    -steerMax * dt,
    Math.min(steerMax * dt, angleDiff * aiState.difficulty * 2.5),
  );

  // Throttle
  const maxSpd =
    car.stats.maxSpeed * aiState.difficulty * (car.isSlipping ? 0.3 : 1);
  const targetSpeed = maxSpd * (Math.abs(angleDiff) > 0.8 ? 0.65 : 1);
  const accel = car.stats.acceleration;

  if (car.speed < targetSpeed) {
    car.speed = Math.min(car.speed + accel * dt, targetSpeed);
  } else {
    car.speed *= 0.97 ** (dt * 60);
  }

  // Drift detection (AI does simple drift on tight corners)
  car.isDrifting = Math.abs(angleDiff) > 1.2 && Math.abs(car.speed) > 80;

  // Velocity update
  const forwardX = Math.cos(car.angle);
  const forwardY = Math.sin(car.angle);
  const rightX = -Math.sin(car.angle);
  const rightY = Math.cos(car.angle);

  const grip = car.isDrifting ? 0.15 : 0.88;
  const velFwd = car.velocity.x * forwardX + car.velocity.y * forwardY;
  const velLat = car.velocity.x * rightX + car.velocity.y * rightY;
  const newFwd =
    velFwd + (car.speed - velFwd) * Math.min(1, (accel / 200) * dt);
  const newLat = velLat * grip ** (dt * 60);

  car.velocity.x = forwardX * newFwd + rightX * newLat;
  car.velocity.y = forwardY * newFwd + rightY * newLat;
  car.speed = newFwd;

  car.pos.x += car.velocity.x * dt;
  car.pos.y += car.velocity.y * dt;

  // AI power usage
  aiState.powerUseTimer -= dt;
  if (aiState.powerUseTimer <= 0 && car.powerCooldown <= 0) {
    const chance = aiState.difficulty > 0.7 ? 0.6 : 0.3;
    if (Math.random() < chance) {
      onPowerUse(car);
      car.powerCooldown = 8;
    }
    aiState.powerUseTimer = 4 + Math.random() * 6;
  }
}

function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
