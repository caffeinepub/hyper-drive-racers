import React, { useState } from "react";
import { CAR_DEFINITIONS, CAR_ORDER } from "../game/cars";
import { TRACK_DEFINITIONS } from "../game/tracks";
import type { CarType, TrackId } from "../game/types";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

interface MainMenuProps {
  playerCoins: number;
  unlockedCars: CarType[];
  unlockedTracks: TrackId[];
  selectedCar: CarType;
  selectedTrack: TrackId;
  onSelectCar: (car: CarType) => void;
  onSelectTrack: (track: TrackId) => void;
  onStart: () => void;
  onLogin: () => void;
}

const TRACK_ORDER: TrackId[] = ["volcano", "space", "city"];

const TRACK_VISUALS: Record<
  TrackId,
  { emoji: string; gradient: string; textColor: string }
> = {
  volcano: {
    emoji: "🌋",
    gradient: "from-red-950 to-orange-900",
    textColor: "#FF6600",
  },
  space: {
    emoji: "🌌",
    gradient: "from-blue-950 to-indigo-900",
    textColor: "#44AAFF",
  },
  city: {
    emoji: "🏙️",
    gradient: "from-slate-900 to-zinc-800",
    textColor: "#FFD700",
  },
};

const CAR_EMOJIS: Record<CarType, string> = {
  rocket: "🚀",
  tank: "🛡️",
  flying: "✈️",
  robot: "🤖",
};

export default function MainMenu({
  playerCoins,
  unlockedCars,
  unlockedTracks,
  selectedCar,
  selectedTrack,
  onSelectCar,
  onSelectTrack,
  onStart,
  onLogin,
}: MainMenuProps) {
  const { identity } = useInternetIdentity();
  const isLoggedIn = !!identity;

  return (
    <div
      className="scanlines min-h-screen w-full flex flex-col items-center justify-center relative overflow-hidden"
      style={{ background: "oklch(0.06 0.02 260)" }}
    >
      {/* Animated background grid */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            "linear-gradient(oklch(0.82 0.18 195 / 0.3) 1px, transparent 1px), linear-gradient(90deg, oklch(0.82 0.18 195 / 0.3) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      {/* Speed lines */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[0.3, 0.5, 0.7, 0.4, 0.6, 0.8, 0.45, 0.55].map((scale, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: static layout
            key={i}
            className="absolute h-px opacity-20"
            style={{
              top: `${10 + i * 12}%`,
              left: 0,
              right: 0,
              background:
                "linear-gradient(90deg, transparent, oklch(0.82 0.18 195), transparent)",
              transform: `scaleX(${scale})`,
              transformOrigin: "right",
            }}
          />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-4xl mx-auto px-6 py-8 flex flex-col items-center gap-6">
        {/* Header */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-3 mb-2">
            <span className="text-4xl">🏎️</span>
            <h1
              className="font-display font-black text-5xl md:text-6xl tracking-tight"
              style={{
                background:
                  "linear-gradient(135deg, oklch(0.82 0.18 195), oklch(0.72 0.22 45), oklch(0.65 0.28 330))",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                filter: "drop-shadow(0 0 20px oklch(0.82 0.18 195 / 0.4))",
              }}
            >
              HYPER DRIVE
            </h1>
            <span className="text-4xl">🏎️</span>
          </div>
          <div className="font-display font-bold text-xl neon-text-orange tracking-[0.4em] uppercase">
            RACERS
          </div>
          <p className="text-muted-foreground text-sm mt-1 font-body">
            Corrida maluca com poderes especiais
          </p>
        </div>

        {/* Login / Coins bar */}
        <div className="panel-glass rounded-xl px-4 py-2 flex items-center gap-4 text-sm">
          {isLoggedIn ? (
            <>
              <span className="text-muted-foreground font-body">
                Suas moedas:
              </span>
              <span className="font-display font-bold text-lg neon-text-yellow">
                🪙 {playerCoins}
              </span>
            </>
          ) : (
            <>
              <span className="text-muted-foreground font-body text-xs">
                Faça login para salvar progresso
              </span>
              <button
                type="button"
                onClick={onLogin}
                className="btn-neon btn-secondary-neon rounded-lg px-3 py-1 text-xs font-display font-bold"
              >
                ENTRAR
              </button>
            </>
          )}
        </div>

        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Car Selection */}
          <div>
            <h2 className="font-display font-bold text-sm uppercase tracking-wider neon-text-cyan mb-3">
              Escolha seu Carro
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {CAR_ORDER.map((type, i) => {
                const def = CAR_DEFINITIONS[type];
                const locked = !unlockedCars.includes(type);
                const sel = selectedCar === type;

                return (
                  <button
                    type="button"
                    key={type}
                    data-ocid={`menu.car_select.item.${i + 1}`}
                    onClick={() => !locked && onSelectCar(type)}
                    className={`car-card p-3 text-left transition-all ${sel ? "selected" : ""} ${locked ? "locked" : ""}`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-2xl">{CAR_EMOJIS[type]}</span>
                      <div>
                        <div
                          className="font-display font-bold text-sm leading-none"
                          style={{ color: def.stats.color }}
                        >
                          {def.name}
                        </div>
                        {locked && (
                          <div className="text-xs text-muted-foreground mt-0.5">
                            🔒 {def.coinCost} 🪙
                          </div>
                        )}
                      </div>
                    </div>

                    {!locked && (
                      <>
                        <div className="text-[10px] text-muted-foreground mb-2">
                          {def.description}
                        </div>

                        {/* Mini stat bars */}
                        <div className="space-y-1">
                          {[
                            { label: "VEL", val: def.stats.maxSpeed / 340 },
                            { label: "CTRL", val: def.stats.handling / 0.07 },
                            {
                              label: "ACEL",
                              val: def.stats.acceleration / 300,
                            },
                          ].map((stat) => (
                            <div
                              key={stat.label}
                              className="flex items-center gap-1.5"
                            >
                              <span className="text-[9px] font-mono text-muted-foreground w-6">
                                {stat.label}
                              </span>
                              <div
                                className="hud-bar flex-1"
                                style={{ height: 4 }}
                              >
                                <div
                                  className="hud-bar-fill"
                                  style={{
                                    width: `${stat.val * 100}%`,
                                    background: def.stats.color,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Power badge */}
                        <div
                          className="mt-2 text-[10px] font-display font-bold uppercase"
                          style={{ color: def.stats.accentColor }}
                        >
                          ⚡ {def.powerName}
                        </div>
                      </>
                    )}

                    {sel && !locked && (
                      <div className="mt-1 text-[10px] font-mono neon-text-cyan">
                        ✓ SELECIONADO
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Track Selection */}
          <div>
            <h2 className="font-display font-bold text-sm uppercase tracking-wider neon-text-magenta mb-3">
              Escolha a Pista
            </h2>
            <div className="flex flex-col gap-2">
              {TRACK_ORDER.map((trackId, i) => {
                const def = TRACK_DEFINITIONS[trackId];
                const locked = !unlockedTracks.includes(trackId);
                const sel = selectedTrack === trackId;
                const vis = TRACK_VISUALS[trackId];

                return (
                  <button
                    type="button"
                    key={trackId}
                    data-ocid={`menu.track_select.item.${i + 1}`}
                    onClick={() => !locked && onSelectTrack(trackId)}
                    className={`track-card p-3 text-left ${sel ? "selected" : ""} ${locked ? "locked" : ""}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{vis.emoji}</span>
                      <div className="flex-1">
                        <div
                          className="font-display font-bold text-base leading-none"
                          style={{ color: vis.textColor }}
                        >
                          {def.name}
                          {locked && <span className="ml-2 text-sm">🔒</span>}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {def.description}
                        </div>
                        {locked && (
                          <div
                            className="text-xs mt-1"
                            style={{ color: vis.textColor }}
                          >
                            Desbloquear por {def.coinCost} 🪙
                          </div>
                        )}
                      </div>
                      {sel && !locked && (
                        <span className="text-xs font-mono neon-text-magenta">
                          ✓
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Start Button */}
        <button
          type="button"
          data-ocid="menu.start_button"
          onClick={onStart}
          className="btn-neon btn-primary-neon rounded-xl px-12 py-4 text-xl font-display font-black tracking-widest mt-2"
        >
          🏁 JOGAR 🏁
        </button>

        {/* Controls summary */}
        <div className="panel-glass rounded-lg px-4 py-3 w-full max-w-xl">
          <div className="text-[10px] font-display font-bold uppercase tracking-wider text-muted-foreground mb-2 text-center">
            Controles
          </div>
          <div className="grid grid-cols-3 gap-1 text-[10px] font-mono text-center">
            {[
              ["W/A/S/D", "Mover"],
              ["ESPAÇO", "Drift → Turbo"],
              ["SHIFT", "Usar Turbo"],
              ["E", "Poder Especial"],
              ["C", "Câmera"],
              ["ESC", "Pausar"],
            ].map(([key, action]) => (
              <div key={key} className="flex flex-col items-center gap-0.5">
                <span
                  className="px-1.5 py-0.5 rounded font-bold text-white"
                  style={{ background: "oklch(0.2 0.04 195)" }}
                >
                  {key}
                </span>
                <span className="text-muted-foreground">{action}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <footer className="text-[10px] text-muted-foreground font-body">
          © {new Date().getFullYear()}.{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground transition-colors"
          >
            Built with ♥ using caffeine.ai
          </a>
        </footer>
      </div>
    </div>
  );
}
