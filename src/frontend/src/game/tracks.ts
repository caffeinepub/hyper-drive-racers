import type { Coin, TrackDefinition, TrackObstacleSpec, Vec2 } from "./types";

// Helper: interpolate a smooth closed loop from control points
function makeOvalTrack(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  segments: number,
  rotation = 0,
): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2 + rotation;
    pts.push({
      x: cx + Math.cos(a) * rx,
      y: cy + Math.sin(a) * ry,
    });
  }
  return pts;
}

// Volcano Track – figure-8 style with lava corridors
const volcanoWaypoints: Vec2[] = [
  { x: 400, y: 200 },
  { x: 550, y: 160 },
  { x: 700, y: 200 },
  { x: 820, y: 300 },
  { x: 850, y: 430 },
  { x: 800, y: 560 },
  { x: 680, y: 620 },
  { x: 540, y: 600 },
  { x: 440, y: 540 },
  { x: 380, y: 460 },
  { x: 300, y: 480 },
  { x: 200, y: 450 },
  { x: 130, y: 360 },
  { x: 140, y: 260 },
  { x: 220, y: 190 },
  { x: 310, y: 170 },
];

const volcanoObstacles: TrackObstacleSpec[] = [
  { type: "ramp", pos: { x: 625, y: 180 }, radius: 22 },
  { type: "ramp", pos: { x: 825, y: 495 }, radius: 22 },
  { type: "trap", pos: { x: 460, y: 570 }, radius: 18 },
  { type: "trap", pos: { x: 165, y: 310 }, radius: 18 },
  { type: "portal", pos: { x: 720, y: 410 }, radius: 24, portalPairId: 0 },
  { type: "portal", pos: { x: 260, y: 330 }, radius: 24, portalPairId: 0 },
];

// Space Track – wide sweeping curves, gravity portals
const spaceWaypoints: Vec2[] = [
  { x: 490, y: 120 },
  { x: 650, y: 130 },
  { x: 790, y: 180 },
  { x: 870, y: 290 },
  { x: 870, y: 420 },
  { x: 820, y: 540 },
  { x: 720, y: 610 },
  { x: 590, y: 640 },
  { x: 460, y: 620 },
  { x: 340, y: 570 },
  { x: 230, y: 480 },
  { x: 130, y: 380 },
  { x: 120, y: 260 },
  { x: 180, y: 160 },
  { x: 300, y: 110 },
  { x: 400, y: 105 },
];

const spaceObstacles: TrackObstacleSpec[] = [
  { type: "portal", pos: { x: 720, y: 180 }, radius: 26, portalPairId: 1 },
  { type: "portal", pos: { x: 250, y: 520 }, radius: 26, portalPairId: 1 },
  { type: "portal", pos: { x: 860, y: 355 }, radius: 26, portalPairId: 2 },
  { type: "portal", pos: { x: 150, y: 310 }, radius: 26, portalPairId: 2 },
  { type: "ramp", pos: { x: 500, y: 140 }, radius: 22 },
  { type: "ramp", pos: { x: 530, y: 640 }, radius: 22 },
  { type: "trap", pos: { x: 790, y: 490 }, radius: 18 },
];

// City Track – tight corners, buildings, huge ramps
const cityWaypoints: Vec2[] = [
  { x: 500, y: 100 },
  { x: 680, y: 120 },
  { x: 820, y: 200 },
  { x: 860, y: 330 },
  { x: 860, y: 420 },
  { x: 820, y: 510 },
  { x: 720, y: 580 },
  { x: 600, y: 620 },
  { x: 480, y: 640 },
  { x: 360, y: 620 },
  { x: 240, y: 570 },
  { x: 140, y: 470 },
  { x: 110, y: 360 },
  { x: 130, y: 240 },
  { x: 220, y: 160 },
  { x: 360, y: 110 },
];

const cityObstacles: TrackObstacleSpec[] = [
  { type: "ramp", pos: { x: 750, y: 155 }, radius: 24 },
  { type: "ramp", pos: { x: 840, y: 375 }, radius: 24 },
  { type: "ramp", pos: { x: 420, y: 640 }, radius: 24 },
  { type: "ramp", pos: { x: 170, y: 400 }, radius: 24 },
  { type: "trap", pos: { x: 650, y: 600 }, radius: 20 },
  { type: "trap", pos: { x: 240, y: 510 }, radius: 20 },
  { type: "portal", pos: { x: 840, y: 265 }, radius: 26, portalPairId: 3 },
  { type: "portal", pos: { x: 150, y: 300 }, radius: 26, portalPairId: 3 },
];

export const TRACK_DEFINITIONS: Record<string, TrackDefinition> = {
  volcano: {
    id: "volcano",
    name: "Vulcão",
    description: "Pista em terreno vulcânico com lava nas bordas",
    coinCost: 0,
    waypoints: volcanoWaypoints,
    roadWidth: 72,
    bgColor: "#1a0a00",
    roadColor: "#2d1810",
    roadEdgeColor: "#8B2500",
    lineColor: "#FF6B00",
    themeAccent: "#FF4400",
    obstacles: volcanoObstacles,
  },
  space: {
    id: "space",
    name: "Espaço",
    description: "Pista no espaço com portais de gravidade",
    coinCost: 150,
    waypoints: spaceWaypoints,
    roadWidth: 76,
    bgColor: "#020814",
    roadColor: "#0a1428",
    roadEdgeColor: "#1a2a5e",
    lineColor: "#4488FF",
    themeAccent: "#00CCFF",
    obstacles: spaceObstacles,
  },
  city: {
    id: "city",
    name: "Cidade",
    description: "Corrida urbana com saltos gigantes e edificios",
    coinCost: 400,
    waypoints: cityWaypoints,
    roadWidth: 80,
    bgColor: "#0d1117",
    roadColor: "#1a1f2a",
    roadEdgeColor: "#2a3040",
    lineColor: "#AABBCC",
    themeAccent: "#FFD700",
    obstacles: cityObstacles,
  },
};

export function getTrack(id: string): TrackDefinition {
  return TRACK_DEFINITIONS[id] ?? TRACK_DEFINITIONS.volcano;
}

// Get a point along the track at a given progress (0-1)
export function getTrackPoint(waypoints: Vec2[], progress: number): Vec2 {
  const total = waypoints.length;
  const scaled = ((progress % 1) + 1) % 1;
  const idx = Math.floor(scaled * total);
  const t = scaled * total - idx;
  const a = waypoints[idx];
  const b = waypoints[(idx + 1) % total];
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

// Get total approximate track length
export function getTrackLength(waypoints: Vec2[]): number {
  let len = 0;
  for (let i = 0; i < waypoints.length; i++) {
    const a = waypoints[i];
    const b = waypoints[(i + 1) % waypoints.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    len += Math.sqrt(dx * dx + dy * dy);
  }
  return len;
}

// Scatter coins along the track
export function generateCoins(waypoints: Vec2[], count: number): Coin[] {
  const coins: Coin[] = [];
  for (let i = 0; i < count; i++) {
    const p = i / count;
    const base = getTrackPoint(waypoints, p);
    // Offset slightly sideways
    const idx = Math.floor(p * waypoints.length);
    const next = waypoints[(idx + 1) % waypoints.length];
    const prev = waypoints[idx];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const perpX = -dy / len;
    const perpY = dx / len;
    const offset = (Math.random() - 0.5) * 40;
    coins.push({
      id: i,
      pos: {
        x: base.x + perpX * offset,
        y: base.y + perpY * offset,
      },
      radius: 10,
      collected: false,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }
  return coins;
}

export { makeOvalTrack };
