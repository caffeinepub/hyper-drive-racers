import React from "react";
import { TRACK_DEFINITIONS } from "../game/tracks";
import type { RaceResult } from "../game/types";

interface RaceEndProps {
  result: RaceResult;
  isSaving: boolean;
  isLoggedIn: boolean;
  onContinue: () => void;
}

const POSITION_LABELS = ["1º", "2º", "3º", "4º"];
const POSITION_MESSAGES = [
  "🏆 CAMPEÃO!",
  "🥈 Ótima corrida!",
  "🥉 Bom resultado!",
  "💪 Tente de novo!",
];

function formatTime(t: number): string {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const ms = Math.floor((t % 1) * 100);
  return `${m}:${s.toString().padStart(2, "0")}.${ms.toString().padStart(2, "0")}`;
}

export default function RaceEnd({
  result,
  isSaving,
  isLoggedIn,
  onContinue,
}: RaceEndProps) {
  const track = TRACK_DEFINITIONS[result.trackId];
  const posLabel =
    POSITION_LABELS[result.position - 1] ?? `${result.position}º`;
  const message =
    POSITION_MESSAGES[result.position - 1] ?? POSITION_MESSAGES[3];
  const isFirst = result.position === 1;

  return (
    <div
      className="absolute inset-0 flex items-center justify-center z-50"
      style={{ background: "oklch(0 0 0 / 0.85)", backdropFilter: "blur(8px)" }}
    >
      <div className="panel-glass rounded-2xl p-8 flex flex-col items-center gap-6 min-w-[340px] max-w-md w-full mx-4">
        {/* Checkered flag header */}
        <div className="text-center">
          <div className="text-5xl mb-2">🏁</div>
          <h2
            className="font-display font-black text-2xl tracking-wider"
            style={{
              background: isFirst
                ? "linear-gradient(135deg, #FFD700, #FF8800)"
                : "linear-gradient(135deg, oklch(0.82 0.18 195), oklch(0.65 0.28 330))",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            CORRIDA ENCERRADA
          </h2>
          <p className="font-body text-muted-foreground text-sm mt-1">
            {track?.name ?? result.trackId}
          </p>
        </div>

        {/* Position big display */}
        <div className="flex flex-col items-center">
          <div
            className="font-display font-black leading-none"
            style={{
              fontSize: 72,
              color: isFirst ? "#FFD700" : "oklch(0.82 0.18 195)",
              textShadow: isFirst
                ? "0 0 30px rgba(255,215,0,0.6)"
                : "0 0 30px oklch(0.82 0.18 195 / 0.6)",
            }}
          >
            {posLabel}
          </div>
          <div
            className="font-display font-bold text-xl mt-1"
            style={{ color: isFirst ? "#FFD700" : "oklch(0.72 0.22 45)" }}
          >
            {message}
          </div>
        </div>

        {/* Stats grid */}
        <div className="w-full grid grid-cols-2 gap-3">
          <div className="panel-glass rounded-xl p-3 text-center">
            <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1">
              Melhor Volta
            </div>
            <div className="font-mono font-bold text-lg neon-text-cyan">
              {formatTime(result.lapTime)}
            </div>
          </div>
          <div className="panel-glass rounded-xl p-3 text-center">
            <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1">
              Moedas Ganhas
            </div>
            <div className="font-display font-bold text-lg neon-text-yellow">
              +{result.coinsEarned} 🪙
            </div>
          </div>
        </div>

        {/* Save status */}
        {isLoggedIn && (
          <div className="text-xs font-mono text-center text-muted-foreground">
            {isSaving ? (
              <span className="neon-text-cyan animate-pulse-neon">
                ⏳ Salvando resultado...
              </span>
            ) : (
              <span style={{ color: "oklch(0.75 0.2 140)" }}>
                ✓ Progresso salvo!
              </span>
            )}
          </div>
        )}

        {!isLoggedIn && (
          <div className="text-xs font-mono text-center text-muted-foreground">
            Faça login para salvar seu progresso
          </div>
        )}

        {/* Continue button */}
        <button
          type="button"
          data-ocid="endrace.continue_button"
          onClick={onContinue}
          disabled={isSaving}
          className="btn-neon btn-primary-neon rounded-xl py-3 px-10 text-base font-display font-black tracking-widest w-full disabled:opacity-50"
        >
          {isSaving ? "⏳ Aguarde..." : "🏠 CONTINUAR"}
        </button>
      </div>
    </div>
  );
}
