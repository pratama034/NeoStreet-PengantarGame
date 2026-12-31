import React from 'react';
import { Gamepad2, Pause, Play, RotateCcw, Users } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';

export interface PauseModalProps {
  isOpen: boolean;
  playerName: string;
  opponentName: string;
  exitLabel?: string;
  onResume: () => void;
  onRestart: () => void;
  onOpenControls: () => void;
  onBackToCharacterSelect: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  isOpen,
  playerName,
  opponentName,
  exitLabel = 'Back to Character Select',
  onResume,
  onRestart,
  onOpenControls,
  onBackToCharacterSelect,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 select-none">
      <div className="w-full max-w-md rounded-2xl bg-slate-900/85 backdrop-blur-xl border border-white/10 p-6 sm:p-7 text-center shadow-2xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-slate-950/70 border border-white/10 text-xs font-sports font-semibold tracking-[0.18em] text-slate-300 uppercase mb-2">
          <Pause className="w-3.5 h-3.5" />
          <span>Paused • Esc</span>
        </div>

        <h2 className="font-display font-black text-2xl text-white tracking-wider uppercase mb-1">
          Timeout
        </h2>
        <p className="font-sports text-xs text-slate-400 tracking-wider uppercase mb-6">
          {playerName} vs CPU {opponentName}
        </p>

        <div className="space-y-2.5">
          <button
            onMouseEnter={() => audioManager.playUIHover()}
            onClick={() => {
              audioManager.playUIConfirm();
              onResume();
            }}
            className="rounded-xl w-full py-3 px-5 bg-slate-100 hover:bg-white text-slate-950 font-display font-bold text-sm tracking-wider uppercase transition-colors flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Resume Match</span>
          </button>

          <button
            onMouseEnter={() => audioManager.playUIHover()}
            onClick={() => {
              audioManager.playUIConfirm();
              onRestart();
            }}
            className="rounded-xl w-full py-2.5 px-5 bg-slate-800/85 hover:bg-slate-700 text-slate-100 border border-white/10 font-sports font-semibold text-sm tracking-wider uppercase transition-colors flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4 text-slate-300" />
            <span>Restart Match</span>
          </button>

          <button
            onMouseEnter={() => audioManager.playUIHover()}
            onClick={() => {
              audioManager.playUIHover();
              onOpenControls();
            }}
            className="rounded-xl w-full py-2.5 px-5 bg-slate-800/85 hover:bg-slate-700 text-slate-100 border border-white/10 font-sports font-semibold text-sm tracking-wider uppercase transition-colors flex items-center justify-center gap-2"
          >
            <Gamepad2 className="w-4 h-4 text-slate-300" />
            <span>Controls &amp; Rules</span>
          </button>

          <button
            onMouseEnter={() => audioManager.playUIHover()}
            onClick={() => {
              audioManager.playUIHover();
              onBackToCharacterSelect();
            }}
            className="rounded-xl w-full py-2.5 px-5 bg-slate-950/70 hover:bg-slate-800 text-slate-300 border border-white/10 font-sports font-semibold text-sm tracking-wider uppercase transition-colors flex items-center justify-center gap-2"
          >
            <Users className="w-4 h-4 text-slate-400" />
            <span>{exitLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
