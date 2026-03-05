import React from "react";

interface PauseMenuProps {
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
}

export default function PauseMenu({
  onResume,
  onRestart,
  onQuit,
}: PauseMenuProps) {
  return (
    <div
      className="absolute inset-0 flex items-center justify-center z-50"
      style={{ background: "oklch(0 0 0 / 0.75)", backdropFilter: "blur(4px)" }}
    >
      <div className="panel-glass rounded-2xl p-8 flex flex-col items-center gap-5 min-w-[300px]">
        {/* Title */}
        <div className="text-center">
          <div className="text-3xl mb-1">⏸️</div>
          <h2 className="font-display font-black text-3xl neon-text-cyan tracking-wide">
            PAUSADO
          </h2>
        </div>

        {/* Buttons */}
        <div className="flex flex-col gap-3 w-full">
          <button
            type="button"
            data-ocid="pause.resume_button"
            onClick={onResume}
            className="btn-neon btn-primary-neon rounded-xl py-3 text-base font-display font-black tracking-widest w-full"
          >
            ▶ CONTINUAR
          </button>

          <button
            type="button"
            data-ocid="pause.restart_button"
            onClick={onRestart}
            className="btn-neon btn-secondary-neon rounded-xl py-3 text-base font-display font-black tracking-widest w-full"
          >
            🔄 REINICIAR
          </button>

          <button
            type="button"
            data-ocid="pause.quit_button"
            onClick={onQuit}
            className="btn-neon rounded-xl py-3 text-base font-display font-black tracking-widest w-full"
            style={{
              background: "transparent",
              color: "oklch(0.65 0.25 25)",
              border: "1px solid oklch(0.65 0.25 25)",
              boxShadow: "0 0 10px oklch(0.65 0.25 25 / 0.3)",
            }}
          >
            🚪 SAIR PARA O MENU
          </button>
        </div>

        {/* Controls reminder */}
        <div className="text-[10px] font-mono text-muted-foreground text-center">
          Pressione <span className="text-white">ESC</span> para continuar
        </div>
      </div>
    </div>
  );
}
