// ── Game Types ────────────────────────────────────────────────────────────────

export type CarType = "rocket" | "tank" | "flying" | "robot";
export type PowerType = "turbo" | "shield" | "lightning" | "ice";
export type TrackId = "volcano" | "space" | "city";
export type ObstacleType = "ramp" | "portal" | "trap";
export type GameScreen = "menu" | "race" | "pause" | "endrace";

export interface Vec2 {
  x: number;
  y: number;
}

export interface CarStats {
  maxSpeed: number;
  acceleration: number;
  handling: number;
  armor: number;
  powerType: PowerType;
  color: string;
  bodyColor: string;
  accentColor: string;
}

export interface Car {
  id: string;
  type: CarType;
  name: string;
  stats: CarStats;
  // Physics state
  pos: Vec2;
  angle: number; // radians, 0 = right
  velocity: Vec2;
  speed: number; // forward speed
  lateralSpeed: number; // drift component
  // Game state
  lapProgress: number; // 0-1 per lap
  currentWaypoint: number;
  lapsCompleted: number;
  totalDistance: number;
  position: number; // race position 1-4
  isStunned: boolean;
  stunTimer: number;
  isSlipping: boolean;
  slipTimer: number;
  isShielded: boolean;
  shieldTimer: number;
  isTurboing: boolean;
  turboTimer: number;
  turboBar: number; // 0-1
  powerCooldown: number;
  isDrifting: boolean;
  coinsCollected: number;
  lapTimes: number[];
  currentLapStart: number;
  finished: boolean;
  finishTime: number;
}

export interface AIState {
  targetWaypoint: number;
  deviation: Vec2;
  deviationTimer: number;
  powerUseTimer: number;
  difficulty: number; // 0-1
}

export interface Particle {
  id: number;
  pos: Vec2;
  vel: Vec2;
  color: string;
  alpha: number;
  size: number;
  life: number;
  maxLife: number;
}

export interface Obstacle {
  id: number;
  type: ObstacleType;
  pos: Vec2;
  radius: number;
  portalPairId?: number; // for portals
  active: boolean;
  triggerCooldown: number;
}

export interface IceTrap {
  id: number;
  pos: Vec2;
  radius: number;
  life: number;
  ownerId: string;
}

export interface Coin {
  id: number;
  pos: Vec2;
  radius: number;
  collected: boolean;
  bobOffset: number;
}

export interface TrackDefinition {
  id: TrackId;
  name: string;
  description: string;
  coinCost: number;
  waypoints: Vec2[];
  roadWidth: number;
  bgColor: string;
  roadColor: string;
  roadEdgeColor: string;
  lineColor: string;
  themeAccent: string;
  obstacles: TrackObstacleSpec[];
}

export interface TrackObstacleSpec {
  type: ObstacleType;
  pos: Vec2;
  radius: number;
  portalPairId?: number;
}

export interface CarDefinition {
  type: CarType;
  name: string;
  description: string;
  stats: CarStats;
  coinCost: number;
  powerName: string;
  powerDescription: string;
}

export interface GameState {
  screen: GameScreen;
  selectedCar: CarType;
  selectedTrack: TrackId;
  playerCoins: number;
  unlockedCars: CarType[];
  unlockedTracks: TrackId[];
  raceResult: RaceResult | null;
}

export interface RaceResult {
  position: number;
  lapTime: number;
  coinsEarned: number;
  trackId: TrackId;
}

export interface LiveRaceState {
  cars: Car[];
  playerCar: Car;
  particles: Particle[];
  obstacles: Obstacle[];
  iceTraps: IceTrap[];
  coins: Coin[];
  aiStates: Map<string, AIState>;
  time: number; // seconds elapsed
  paused: boolean;
  finished: boolean;
  lap: number; // player's current lap (1-3)
  totalLaps: number;
  cameraMode: "follow" | "overhead";
  raceStarted: boolean;
  countdownTimer: number;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  drift: boolean;
  turbo: boolean;
  power: boolean;
  camera: boolean;
  restart: boolean;
  pause: boolean;
}
