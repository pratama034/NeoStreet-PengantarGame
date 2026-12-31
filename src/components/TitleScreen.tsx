import React, { useState } from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Gamepad2,
  Play,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ArenaLightingTheme } from '../data/arenaConfig';
import type { CameraShowcaseView, EngineTelemetry } from '../engine/GameEngine';
import { audioManager } from '../audio/AudioManager';

interface TitleScreenProps {
  telemetry: EngineTelemetry;
  activeTheme: ArenaLightingTheme;
  activeCameraView: CameraShowcaseView;
  onStartGame: () => void;
  onOpenRivalRun?: () => void;
  rivalRunProgressLabel?: string;
  onOpenControls: () => void;
  onChangeTheme: (theme: ArenaLightingTheme) => void;
  onChangeCameraView: (view: CameraShowcaseView) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  telemetry,
  activeTheme,
  activeCameraView,
  onStartGame,
  onOpenRivalRun,
  rivalRunProgressLabel,
  onOpenControls,
  onChangeCameraView,
}) => {
  const [isMuted, setIsMuted] = useState(audioManager.getMuted());
  const [cleanArenaMode, setCleanArenaMode] = useState(false);

  const handleToggleMute = () => {
    const next = !isMuted;
    audioManager.setMuted(next);
    setIsMuted(next);
    if (!next) {
      audioManager.playUIHover();
    }
  };

  const cameraButtons: { id: CameraShowcaseView; label: string }[] = [
    { id: 'orbit', label: 'Orbit 360°' },
    { id: 'paint_1pt', label: '1PT Paint' },
    { id: 'arc_2pt', label: '2PT Arc' },
    { id: 'hoop_closeup', label: 'Rim & Net' },
  ];

  if (cleanArenaMode) {
    return (
      <div className="relative z-10 w-full h-full pointer-events-none p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between pointer-events-auto">
          <div className="rounded-lg bg-slate-900/75 border border-white/10 px-4 py-2 backdrop-blur-md flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span className="font-sports text-xs font-semibold tracking-[0.16em] text-slate-200 uppercase">
              {activeTheme.name} — 3D Inspection
            </span>
          </div>

          <button
            onClick={() => {
              audioManager.playUIHover();
              setCleanArenaMode(false);
            }}
            className="rounded-lg flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-white text-slate-950 font-sports font-bold text-xs tracking-wider uppercase transition-colors"
          >
            <Eye className="w-4 h-4" />
            Show UI
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pointer-events-auto">
          {cameraButtons.map((cam) => (
            <button
              key={cam.id}
              onClick={() => {
                audioManager.playUIHover();
                onChangeCameraView(cam.id);
              }}
              className={`rounded-lg px-3.5 py-1.5 font-sports text-xs font-semibold tracking-wider uppercase transition-all backdrop-blur-md border ${
                activeCameraView === cam.id
                  ? 'bg-slate-100 text-slate-950 border-white'
                  : 'bg-slate-900/75 text-slate-200 border-white/10 hover:bg-slate-800/80'
              }`}
            >
              {cam.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 flex flex-col justify-between w-full h-full pointer-events-none select-none">
      {/* Subtle twilight gradient scrim keeping the center-right 3D court open and legible */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(15, 23, 42, 0.78) 0%, rgba(15, 23, 42, 0.32) 45%, rgba(15, 23, 42, 0.08) 100%)',
        }}
      />

      {/* TOP BAR */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-5 pt-4 md:px-9 md:pt-6 pointer-events-auto">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg flex items-center gap-2.5 bg-slate-900/75 border border-white/10 px-3.5 py-1.5 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span className="font-sports text-xs font-bold tracking-[0.18em] text-slate-100 uppercase">
              Neo-Street Court
            </span>
            <span className="text-slate-600">|</span>
            <span className="font-sports text-xs font-medium tracking-wider text-slate-300">
              Clean Street v2.1
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/75 border border-white/10 backdrop-blur-md text-[11px] font-sports tracking-wider text-slate-300">
            <span>{activeTheme.name}</span>
            <span className="text-slate-600">•</span>
            <span className="text-emerald-400 font-semibold">
              {telemetry.fps > 0 ? `${telemetry.fps} FPS` : '60 FPS'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              audioManager.playUIHover();
              setCleanArenaMode(true);
            }}
            className="rounded-lg flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/75 hover:bg-slate-800/85 border border-white/10 text-slate-200 text-xs font-sports font-semibold tracking-wider uppercase transition-colors backdrop-blur-md"
            title="Inspect 3D rooftop court"
          >
            <EyeOff className="w-3.5 h-3.5 text-slate-300" />
            <span className="hidden sm:inline">Inspect 3D</span>
          </button>

          <button
            onClick={handleToggleMute}
            className="rounded-lg p-2 bg-slate-900/75 hover:bg-slate-800/85 border border-white/10 text-slate-200 transition-colors backdrop-blur-md"
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-slate-200" />
            )}
          </button>
        </div>
      </header>

      {/* MAIN HERO SECTION */}
      <main className="relative z-10 flex flex-col justify-end lg:justify-center flex-1 px-5 md:px-10 lg:px-14 pb-4">
        <div className="max-w-xl pointer-events-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 rounded-md bg-slate-900/75 border border-white/10 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            <span className="font-sports text-xs font-semibold tracking-[0.2em] text-slate-200 uppercase">
              3D Urban Streetball Brawler • 1v1
            </span>
          </div>

          <h1 className="font-display font-black uppercase leading-[0.96] tracking-tight mb-4 text-slate-50">
            <span className="block text-4xl sm:text-5xl md:text-6xl">NEO-STREET</span>
            <span className="mt-1 flex flex-wrap items-baseline gap-3">
              <span className="text-4xl sm:text-5xl md:text-6xl text-slate-200">COURT</span>
              <span className="rounded-md px-2.5 py-0.5 text-2xl sm:text-3xl md:text-4xl bg-amber-500 text-slate-950 font-black">
                3D
              </span>
            </span>
          </h1>

          <p className="text-slate-300 text-sm md:text-base max-w-lg leading-relaxed mb-6">
            Duel basket jalanan 1-lawan-1 di atas atap kota senja. Pecahkan pertahanan lawan,
            rebut penguasaan bola, dan raih skor tertinggi dalam dua menit.
          </p>

          {/* Clean Scoring Rules Chips */}
          <div className="flex flex-wrap items-center gap-2.5 mb-7">
            <button
              onMouseEnter={() => onChangeCameraView('paint_1pt')}
              onMouseLeave={() => {
                if (activeCameraView === 'paint_1pt') onChangeCameraView('orbit');
              }}
              onClick={() => {
                audioManager.playUIHover();
                onChangeCameraView(activeCameraView === 'paint_1pt' ? 'orbit' : 'paint_1pt');
              }}
              className="rounded-lg flex items-center gap-3 px-3.5 py-2 bg-slate-900/75 hover:bg-slate-800/85 border border-white/10 backdrop-blur-md transition-colors text-left"
            >
              <span className="w-2.5 h-8 rounded-sm bg-[#3B526B] border border-white/15 shrink-0" />
              <div>
                <div className="font-display font-bold text-xs text-slate-100 tracking-wider">
                  PAINT / INSIDE ARC — +1 PT
                </div>
                <div className="font-sports text-[11px] text-slate-400">
                  Layup, Mid-Range &amp; Slam Dunk
                </div>
              </div>
            </button>

            <button
              onMouseEnter={() => onChangeCameraView('arc_2pt')}
              onMouseLeave={() => {
                if (activeCameraView === 'arc_2pt') onChangeCameraView('orbit');
              }}
              onClick={() => {
                audioManager.playUIHover();
                onChangeCameraView(activeCameraView === 'arc_2pt' ? 'orbit' : 'arc_2pt');
              }}
              className="rounded-lg flex items-center gap-3 px-3.5 py-2 bg-slate-900/75 hover:bg-slate-800/85 border border-white/10 backdrop-blur-md transition-colors text-left"
            >
              <span className="w-2.5 h-8 rounded-sm bg-[#E5E7EB] shrink-0" />
              <div>
                <div className="font-display font-bold text-xs text-slate-100 tracking-wider">
                  THREE-POINT ARC — +2 PTS
                </div>
                <div className="font-sports text-[11px] text-slate-400">
                  Tembakan Luar Garis Lengkung
                </div>
              </div>
            </button>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onMouseEnter={() => audioManager.playUIHover()}
              onClick={() => {
                audioManager.playUIConfirm();
                onStartGame();
              }}
              className="group rounded-xl px-8 py-3.5 bg-slate-100 hover:bg-white text-slate-950 font-display font-black text-base tracking-[0.12em] uppercase transition-all active:scale-[0.98] flex items-center gap-2.5 shadow-lg"
            >
              <Play className="w-5 h-5 fill-slate-950 group-hover:translate-x-0.5 transition-transform" />
              <span>START GAME</span>
            </button>

            {onOpenRivalRun && (
              <button
                onMouseEnter={() => audioManager.playUIHover()}
                onClick={() => {
                  audioManager.playUIConfirm();
                  onOpenRivalRun();
                }}
                className="group rounded-xl px-6 py-3.5 bg-amber-500/90 hover:bg-amber-400 text-slate-950 font-display font-black text-sm sm:text-base tracking-[0.1em] uppercase transition-all active:scale-[0.98] flex items-center gap-2.5 shadow-lg"
              >
                <Trophy className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>RIVAL RUN</span>
                {rivalRunProgressLabel && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-950/20 font-sports text-[11px] font-bold tracking-wider">
                    {rivalRunProgressLabel}
                  </span>
                )}
              </button>
            )}

            <button
              onMouseEnter={() => audioManager.playUIHover()}
              onClick={() => {
                audioManager.playUIHover();
                onOpenControls();
              }}
              className="rounded-xl px-5 py-3.5 bg-slate-900/75 hover:bg-slate-800/85 text-slate-100 border border-white/10 font-sports font-semibold text-sm tracking-[0.12em] uppercase backdrop-blur-md transition-colors flex items-center gap-2"
            >
              <Gamepad2 className="w-4 h-4 text-slate-300" />
              <span>Controls &amp; Rules</span>
            </button>
          </div>
        </div>
      </main>

      {/* BOTTOM BAR */}
      <footer className="relative z-10 px-5 pb-4 md:px-9 md:pb-5 pointer-events-auto">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 rounded-xl bg-slate-900/75 border border-white/10 px-4 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-3 overflow-hidden">
            <span className="shrink-0 px-2 py-0.5 rounded bg-white/10 font-sports font-semibold text-[11px] tracking-widest text-slate-200 uppercase">
              ROSTER
            </span>
            <p className="font-sports text-xs text-slate-300 tracking-wide truncate">
              Curry #30 • LeBron #23 • Wembanyama #1 • Edwards #5 • Dončić #77 • Giannis #34
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Camera className="w-3.5 h-3.5 text-slate-400 mr-1 hidden sm:inline" />
            {cameraButtons.map((cam) => (
              <button
                key={cam.id}
                onClick={() => {
                  audioManager.playUIHover();
                  onChangeCameraView(cam.id);
                }}
                className={`px-2.5 py-1 rounded-md font-sports text-[11px] font-semibold tracking-wider uppercase transition-colors ${
                  activeCameraView === cam.id
                    ? 'bg-slate-100 text-slate-950'
                    : 'bg-slate-800/70 text-slate-300 hover:text-white border border-white/5'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};
