import React from "react";
import type { PowerType } from "../game/types";

interface HUDProps {
  position: number;
  lap: number;
  totalLaps: number;
  speed: number;
  turboBar: number;
  powerCooldown: number;
  powerType: PowerType;
  coins: number;
  time: number;
  cameraMode: "follow" | "overhead";
  canvasW: number;
  canvasH: number;
}

const POWER_INFO: Record<
  PowerType,
  { icon: string; name: string; color: string }
> = {
  turbo: { icon: "🚀", name: "Turbo Foguete", color: "#FF6600" },
  shield: { icon: "🛡️", name: "Escudo", color: "#44DD44" },
  lightning: { icon: "⚡", name: "Raio Elétrico", color: "#4488FF" },
  ice: { icon: "❄️", name: "Gelo na Pista", color: "#88CCFF" },
};

const POSITION_LABELS = ["1º", "2º", "3º", "4º"];

function formatTime(t: number): string {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const ms = Math.floor((t % 1) * 100);
  return `${m}:${s.toString().padStart(2, "0")}.${ms.toString().padStart(2, "0")}`;
}

export default function HUD({
  position,
  lap,
  totalLaps,
  speed,
  turboBar,
  powerCooldown,
  powerType,
  coins,
  time,
  cameraMode,
  canvasW,
  canvasH,
}: HUDProps) {
  const power = POWER_INFO[powerType];
  const speedPct = Math.min(100, (speed / 340) * 100);
  const turboPct = Math.min(100, turboBar * 100);
  const powerReady = powerCooldown <= 0;

  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{ width: canvasW, height: canvasH }}
    >
      {/* TOP LEFT: Position + Lap */}
      <div
        className="absolute top-3 left-3 flex flex-col gap-1.5"
        data-ocid="hud.position_panel"
      >
        {/* Position */}
        <div className="panel-glass rounded-lg px-3 py-2 flex items-center gap-2">
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
            POS
          </span>
          <span
            className={`font-display font-black text-2xl leading-none ${
              position === 1
                ? "neon-text-yellow"
                : position <= 2
                  ? "neon-text-cyan"
                  : "text-muted-foreground"
            }`}
          >
            {POSITION_LABELS[position - 1] ?? `${position}º`}
          </span>
        </div>

        {/* Lap */}
        <div
          className="panel-glass rounded-lg px-3 py-1.5 flex items-center gap-2"
          data-ocid="hud.lap_panel"
        >
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
            VOLTA
          </span>
          <span className="font-display font-bold text-lg neon-text-cyan leading-none">
            {Math.min(lap, totalLaps)}/{totalLaps}
          </span>
        </div>
      </div>

      {/* TOP CENTER: Timer */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2">
        <div className="panel-glass rounded-lg px-4 py-1.5 flex items-center gap-2">
          <span className="text-xs font-mono text-muted-foreground">⏱</span>
          <span className="font-mono font-bold text-lg neon-text-cyan tracking-widest">
            {formatTime(time)}
          </span>
        </div>
      </div>

      {/* TOP RIGHT: Speed + Turbo */}
      <div className="absolute top-3 right-3 flex flex-col gap-1.5 items-end min-w-[120px]">
        {/* Speed bar */}
        <div className="panel-glass rounded-lg px-3 py-2 w-full">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              VEL
            </span>
            <span className="font-mono text-xs neon-text-cyan">
              {Math.round(speed)}
            </span>
          </div>
          <div className="hud-bar">
            <div
              className="hud-bar-fill"
              style={{
                width: `${speedPct}%`,
                background:
                  "linear-gradient(90deg, oklch(0.6 0.18 195), oklch(0.82 0.22 45))",
                boxShadow: "0 0 6px oklch(0.82 0.18 195 / 0.5)",
              }}
            />
          </div>
        </div>

        {/* Turbo bar */}
        <div className="panel-glass rounded-lg px-3 py-2 w-full">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              TURBO
            </span>
            <span className="font-mono text-xs neon-text-orange">
              {Math.round(turboPct)}%
            </span>
          </div>
          <div className="hud-bar">
            <div
              className="hud-bar-fill"
              style={{
                width: `${turboPct}%`,
                background:
                  turboPct > 80
                    ? "linear-gradient(90deg, oklch(0.65 0.25 45), oklch(0.88 0.2 95))"
                    : "linear-gradient(90deg, oklch(0.5 0.15 45), oklch(0.72 0.22 45))",
                boxShadow:
                  turboPct > 80
                    ? "0 0 8px oklch(0.88 0.2 95 / 0.7)"
                    : undefined,
                transition: "width 0.08s ease",
              }}
            />
          </div>
          {turboPct > 0 && (
            <div
              className="text-[9px] font-mono text-center mt-0.5"
              style={{ color: "oklch(0.72 0.22 45)" }}
            >
              SHIFT p/ usar
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM LEFT: Power */}
      <div className="absolute bottom-3 left-3" data-ocid="hud.power_button">
        <div
          className={`panel-glass rounded-lg px-3 py-2 flex items-center gap-3 transition-all ${
            powerReady ? "border-[1px]" : ""
          }`}
          style={{
            borderColor: powerReady ? power.color : undefined,
            boxShadow: powerReady ? `0 0 12px ${power.color}66` : undefined,
          }}
        >
          <span className="text-2xl">{power.icon}</span>
          <div>
            <div
              className="text-xs font-display font-bold"
              style={{ color: power.color }}
            >
              {power.name}
            </div>
            {powerReady ? (
              <div className="text-[10px] font-mono text-muted-foreground">
                Pronto! Press <span className="font-bold text-white">E</span>
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <div
                  className="hud-bar"
                  style={{ width: 60, height: 4, display: "inline-flex" }}
                >
                  <div
                    className="hud-bar-fill"
                    style={{
                      width: `${((8 - powerCooldown) / 8) * 100}%`,
                      background: power.color,
                    }}
                  />
                </div>
                <span className="text-[10px] font-mono text-muted-foreground">
                  {powerCooldown.toFixed(1)}s
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM RIGHT: Coins */}
      <div className="absolute bottom-3 right-3">
        <div className="panel-glass rounded-lg px-4 py-2 flex items-center gap-2">
          <span className="text-xl">🪙</span>
          <span className="font-display font-black text-xl neon-text-yellow">
            {coins}
          </span>
        </div>
      </div>

      {/* BOTTOM CENTER: Controls hint */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
        <div className="panel-glass rounded-lg px-3 py-1 flex items-center gap-3 text-[10px] font-mono text-muted-foreground">
          <span>
            <span className="text-white">WASD</span> mover
          </span>
          <span>
            <span className="text-white">ESPAÇO</span> drift
          </span>
          <span>
            <span className="text-white">SHIFT</span> turbo
          </span>
          <span>
            <span className="text-white">E</span> poder
          </span>
          <span>
            <span className="text-white">C</span> câmera:{" "}
            {cameraMode === "follow" ? "SEGUE" : "AÉREO"}
          </span>
          <span>
            <span className="text-white">ESC</span> pausa
          </span>
        </div>
      </div>
    </div>
  );
}
