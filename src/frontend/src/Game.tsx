import React, { useRef, useEffect, useCallback, useState } from "react";
import HUD from "./components/HUD";
import { createAIState, updateAI } from "./game/ai";
import { CAR_DEFINITIONS } from "./game/cars";
import {
  applyShield,
  applyStun,
  checkPortalCollisions,
  tickIceTraps,
  tickObstacles,
  updateCar,
} from "./game/physics";
import {
  applyCameraTransform,
  createDriftParticles,
  createTurboParticles,
  drawCar,
  drawCoins,
  drawCountdown,
  drawIceTraps,
  drawObstacles,
  drawParticles,
  drawRoad,
  drawTrackBackground,
  resetCameraTransform,
  updateParticles,
} from "./game/renderer";
import { generateCoins, getTrack } from "./game/tracks";
import type {
  AIState,
  Car,
  CarType,
  Coin,
  IceTrap,
  InputState,
  LiveRaceState,
  Obstacle,
  Particle,
  RaceResult,
  TrackId,
} from "./game/types";

interface GameProps {
  playerCarType: CarType;
  trackId: TrackId;
  onRaceEnd: (result: RaceResult) => void;
  onPause: () => void;
  isPaused: boolean;
}

const CANVAS_W = 1000;
const CANVAS_H = 750;
const TOTAL_LAPS = 3;
const COUNTDOWN_DURATION = 3;
const AI_TYPES: CarType[] = ["tank", "flying", "robot"];

function makeCar(
  type: CarType,
  id: string,
  startAngle: number,
  startPos: { x: number; y: number },
): Car {
  const def = CAR_DEFINITIONS[type];
  return {
    id,
    type,
    name: def.name,
    stats: def.stats,
    pos: { ...startPos },
    angle: startAngle,
    velocity: { x: 0, y: 0 },
    speed: 0,
    lateralSpeed: 0,
    lapProgress: 0,
    currentWaypoint: 1,
    lapsCompleted: 0,
    totalDistance: 0,
    position: 1,
    isStunned: false,
    stunTimer: 0,
    isSlipping: false,
    slipTimer: 0,
    isShielded: false,
    shieldTimer: 0,
    isTurboing: false,
    turboTimer: 0,
    turboBar: 0,
    powerCooldown: 0,
    isDrifting: false,
    coinsCollected: 0,
    lapTimes: [],
    currentLapStart: 0,
    finished: false,
    finishTime: 0,
  };
}

export default function Game({
  playerCarType,
  trackId,
  onRaceEnd,
  onPause,
  isPaused,
}: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<LiveRaceState | null>(null);
  const inputRef = useRef<InputState>({
    up: false,
    down: false,
    left: false,
    right: false,
    drift: false,
    turbo: false,
    power: false,
    camera: false,
    restart: false,
    pause: false,
  });
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const particleNextId = useRef({ v: 0 });
  const cameraMode = useRef<"follow" | "overhead">("follow");
  const prevCameraKey = useRef(false);

  // HUD state (updated periodically via RAF)
  const [hudState, setHudState] = useState({
    position: 1,
    lap: 1,
    totalLaps: TOTAL_LAPS,
    speed: 0,
    turboBar: 0,
    powerCooldown: 0,
    powerType: CAR_DEFINITIONS[playerCarType].stats.powerType,
    coins: 0,
    time: 0,
    cameraMode: "follow" as "follow" | "overhead",
  });

  const initRace = useCallback(() => {
    const track = getTrack(trackId);
    const wps = track.waypoints;
    const startAngle = Math.atan2(wps[1].y - wps[0].y, wps[1].x - wps[0].x);

    // Stagger start positions
    const startOffsets = [0, -1.4, -2.8, -4.2];
    const perpX = -Math.sin(startAngle);
    const perpY = Math.cos(startAngle);
    const sideOffsets = [0, 30, -30, 0];

    const allTypes: CarType[] = [
      playerCarType,
      ...AI_TYPES.filter((t) => t !== playerCarType).slice(0, 3),
    ];
    const cars: Car[] = allTypes.map((type, i) => {
      const fwdX = Math.cos(startAngle);
      const fwdY = Math.sin(startAngle);
      return makeCar(type, i === 0 ? "player" : `ai_${i}`, startAngle, {
        x: wps[0].x + fwdX * startOffsets[i] * 25 + perpX * sideOffsets[i],
        y: wps[0].y + fwdY * startOffsets[i] * 25 + perpY * sideOffsets[i],
      });
    });

    // Obstacles
    const obstacles: Obstacle[] = track.obstacles.map((spec, i) => ({
      id: i,
      type: spec.type,
      pos: { ...spec.pos },
      radius: spec.radius,
      portalPairId: spec.portalPairId,
      active: true,
      triggerCooldown: 0,
    }));

    const coins: Coin[] = generateCoins(wps, 15);
    const aiStates = new Map<string, AIState>();
    for (let i = 0; i < 3; i++) {
      aiStates.set(`ai_${i + 1}`, createAIState(i));
    }

    const now = performance.now() / 1000;
    for (const c of cars) {
      c.currentLapStart = now;
    }

    stateRef.current = {
      cars,
      playerCar: cars[0],
      particles: [],
      obstacles,
      iceTraps: [],
      coins,
      aiStates,
      time: 0,
      paused: false,
      finished: false,
      lap: 1,
      totalLaps: TOTAL_LAPS,
      cameraMode: "follow",
      raceStarted: false,
      countdownTimer: COUNTDOWN_DURATION,
    };
  }, [playerCarType, trackId]);

  const handlePowerUse = useCallback((car: Car) => {
    const s = stateRef.current;
    if (!s) return;
    const power = car.stats.powerType;

    if (power === "turbo") {
      car.isTurboing = true;
      car.turboTimer = 3;
      car.turboBar = Math.min(1, car.turboBar + 0.5);
    } else if (power === "shield") {
      applyShield(car);
    } else if (power === "lightning") {
      // Find nearest enemy
      let nearestDist = Number.POSITIVE_INFINITY;
      let nearestCar: Car | null = null;
      for (const other of s.cars) {
        if (other.id === car.id) continue;
        const dx = other.pos.x - car.pos.x;
        const dy = other.pos.y - car.pos.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < nearestDist) {
          nearestDist = d;
          nearestCar = other;
        }
      }
      if (nearestCar) {
        applyStun(nearestCar);
      }
    } else if (power === "ice") {
      // Spawn ice trap behind car
      s.iceTraps.push({
        id: Date.now(),
        pos: {
          x: car.pos.x - Math.cos(car.angle) * 20,
          y: car.pos.y - Math.sin(car.angle) * 20,
        },
        radius: 22,
        life: 8,
        ownerId: car.id,
      });
    }
  }, []);

  const gameLoop = useCallback(
    (timestamp: number) => {
      if (!canvasRef.current || !stateRef.current) return;

      const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = timestamp;

      const s = stateRef.current;
      const input = inputRef.current;

      // ESC pause
      if (input.pause) {
        input.pause = false;
        onPause();
      }

      if (isPaused) {
        rafRef.current = requestAnimationFrame(gameLoop);
        return;
      }

      // Camera toggle
      if (input.camera && !prevCameraKey.current) {
        cameraMode.current =
          cameraMode.current === "follow" ? "overhead" : "follow";
        s.cameraMode = cameraMode.current;
      }
      prevCameraKey.current = input.camera;

      // Countdown
      if (!s.raceStarted) {
        s.countdownTimer -= dt;
        if (s.countdownTimer <= 0) {
          s.raceStarted = true;
          s.countdownTimer = 0;
        }
      } else {
        s.time += dt;
      }

      const raceActive = s.raceStarted && !s.finished;

      if (raceActive) {
        // Update player car
        updateCar(
          s.playerCar,
          input,
          dt,
          getTrack(trackId),
          s.obstacles,
          s.iceTraps,
          s.coins,
          (_coinId) => {
            s.playerCar.coinsCollected++;
          },
          handlePowerUse,
        );

        // Portal teleport player
        checkPortalCollisions(s.playerCar, s.obstacles);

        // Update AI cars
        for (const car of s.cars) {
          if (car.id === "player") continue;
          const ai = s.aiStates.get(car.id);
          if (!ai) continue;
          updateAI(
            car,
            ai,
            dt,
            getTrack(trackId),
            s.cars,
            s.obstacles,
            s.iceTraps,
            handlePowerUse,
          );
          checkPortalCollisions(car, s.obstacles);
        }

        // Tick obstacles
        tickObstacles(s.obstacles, dt);
        s.iceTraps = tickIceTraps(s.iceTraps, dt);

        // Particles
        if (s.playerCar.isTurboing && Math.random() < 0.7) {
          createTurboParticles(
            s.playerCar,
            s.particles,
            particleNextId.current,
          );
        }
        if (
          s.playerCar.isDrifting &&
          Math.abs(s.playerCar.speed) > 40 &&
          Math.random() < 0.5
        ) {
          createDriftParticles(
            s.playerCar,
            s.particles,
            particleNextId.current,
          );
        }

        s.particles = updateParticles(s.particles, dt);

        // Rank cars
        const sorted = [...s.cars].sort(
          (a, b) => b.totalDistance - a.totalDistance,
        );
        sorted.forEach((c, i) => {
          c.position = i + 1;
        });

        // Check lap completion
        const playerLap = Math.min(s.playerCar.lapsCompleted + 1, TOTAL_LAPS);
        s.lap = playerLap;

        // Check player finished
        if (s.playerCar.lapsCompleted >= TOTAL_LAPS && !s.playerCar.finished) {
          s.playerCar.finished = true;
          s.playerCar.finishTime = s.time;
          s.finished = true;

          const bestLap =
            s.playerCar.lapTimes.length > 0
              ? Math.min(...s.playerCar.lapTimes)
              : s.time;

          onRaceEnd({
            position: s.playerCar.position,
            lapTime: bestLap,
            coinsEarned: s.playerCar.coinsCollected * 5,
            trackId,
          });
        }
      }

      // Render
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      const track = getTrack(trackId);

      if (cameraMode.current === "follow" && s.raceStarted) {
        applyCameraTransform(ctx, s.playerCar, CANVAS_W, CANVAS_H, "follow");
      }

      drawTrackBackground(ctx, track, CANVAS_W, CANVAS_H);
      drawRoad(ctx, track);
      drawObstacles(ctx, s.obstacles, s.time);
      drawIceTraps(ctx, s.iceTraps);
      drawCoins(ctx, s.coins, s.time);
      drawParticles(ctx, s.particles);

      // Draw all cars (enemies first, player on top)
      for (const car of s.cars) {
        if (car.id !== "player") {
          drawCar(ctx, car, false);
        }
      }
      drawCar(ctx, s.playerCar, true);

      if (cameraMode.current === "follow" && s.raceStarted) {
        resetCameraTransform(ctx);
      }

      // Countdown overlay
      if (!s.raceStarted) {
        drawCountdown(ctx, s.countdownTimer, CANVAS_W, CANVAS_H);
      }

      // Update HUD (every frame)
      setHudState({
        position: s.playerCar.position,
        lap: s.lap,
        totalLaps: TOTAL_LAPS,
        speed: Math.abs(s.playerCar.speed),
        turboBar: s.playerCar.turboBar,
        powerCooldown: s.playerCar.powerCooldown,
        powerType: s.playerCar.stats.powerType,
        coins: s.playerCar.coinsCollected * 5,
        time: s.time,
        cameraMode: cameraMode.current,
      });

      rafRef.current = requestAnimationFrame(gameLoop);
    },
    [trackId, isPaused, onPause, onRaceEnd, handlePowerUse],
  );

  // Keyboard handlers
  useEffect(() => {
    const keyMap: Record<string, keyof InputState> = {
      w: "up",
      arrowup: "up",
      s: "down",
      arrowdown: "down",
      a: "left",
      arrowleft: "left",
      d: "right",
      arrowright: "right",
      " ": "drift",
      shift: "turbo",
      e: "power",
      c: "camera",
      r: "restart",
      escape: "pause",
    };

    const onDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const action = keyMap[key];
      if (action) {
        e.preventDefault();
        inputRef.current[action] = true;
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const action = keyMap[key];
      if (action) {
        inputRef.current[action] = false;
      }
    };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

  // Init race
  useEffect(() => {
    initRace();
    lastTimeRef.current = performance.now();
    rafRef.current = requestAnimationFrame(gameLoop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [initRace, gameLoop]);

  return (
    <div
      className="relative w-full h-full flex items-center justify-center bg-black"
      style={{ width: CANVAS_W, height: CANVAS_H }}
    >
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="block"
        data-ocid="game.canvas_target"
        style={{ imageRendering: "pixelated" }}
      />
      <HUD
        position={hudState.position}
        lap={hudState.lap}
        totalLaps={hudState.totalLaps}
        speed={hudState.speed}
        turboBar={hudState.turboBar}
        powerCooldown={hudState.powerCooldown}
        powerType={hudState.powerType}
        coins={hudState.coins}
        time={hudState.time}
        cameraMode={hudState.cameraMode}
        canvasW={CANVAS_W}
        canvasH={CANVAS_H}
      />
    </div>
  );
}
