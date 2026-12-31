import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Cpu,
  Play,
  RotateCw,
  Shield,
  Shuffle,
  Swords,
  Zap,
} from 'lucide-react';
import { NBA_CHARACTERS, type NBACharacterData } from '../data/characters';
import type { AIDifficultyTier } from '../engine/AIOpponent';
import type { CharacterAnimState } from '../engine/CharacterRig';
import { audioManager } from '../audio/AudioManager';

export type OpponentSelectionMode = 'RANDOM' | string;

interface CharacterSelectProps {
  selectedCharacter: NBACharacterData;
  opponentSelection: OpponentSelectionMode;
  difficulty: AIDifficultyTier;
  activeAnimState: CharacterAnimState;
  onSelectCharacter: (character: NBACharacterData) => void;
  onSelectOpponent: (opponentIdOrRandom: OpponentSelectionMode) => void;
  onSelectDifficulty: (tier: AIDifficultyTier) => void;
  onSelectAnimState: (state: CharacterAnimState) => void;
  onRotateTurntable: (deltaRadians: number) => void;
  onSetAutoRotate: (auto: boolean) => void;
  onBackToTitle: () => void;
  onStartMatch: () => void;
}

const ANIMATION_STATES: { id: CharacterAnimState; label: string }[] = [
  { id: 'dribble', label: 'Dribble' },
  { id: 'idle', label: 'Idle' },
  { id: 'jumpShot', label: '2PT Shot' },
  { id: 'dunk', label: 'Dunk' },
  { id: 'defensiveStance', label: 'Guard' },
  { id: 'closeoutSlide', label: 'Closeout' },
  { id: 'block', label: 'Block' },
  { id: 'strike', label: 'Strike' },
];

const DIFFICULTY_TIERS: { id: AIDifficultyTier; label: string; desc: string }[] = [
  { id: 'rookie', label: 'Rookie', desc: 'Casual AI' },
  { id: 'pro', label: 'Pro', desc: 'Balanced' },
  { id: 'neo-legend', label: 'Legend', desc: 'Aggressive' },
];

export const CharacterSelect: React.FC<CharacterSelectProps> = ({
  selectedCharacter,
  opponentSelection,
  difficulty,
  activeAnimState,
  onSelectCharacter,
  onSelectOpponent,
  onSelectDifficulty,
  onSelectAnimState,
  onRotateTurntable,
  onSetAutoRotate,
  onBackToTitle,
  onStartMatch,
}) => {
  const isDraggingRef = useRef(false);
  const lastClientXRef = useRef(0);
  const [isAutoRotate, setIsAutoRotate] = useState(true);

  const primary = selectedCharacter.visuals.primaryHex;

  const selectedOpponentObj =
    opponentSelection === 'RANDOM'
      ? null
      : NBA_CHARACTERS.find((c) => c.id === opponentSelection) ?? null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    lastClientXRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastClientXRef.current;
    lastClientXRef.current = e.clientX;
    onRotateTurntable(dx * 0.012);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const toggleAutoRotate = () => {
    const next = !isAutoRotate;
    setIsAutoRotate(next);
    onSetAutoRotate(next);
    audioManager.playUIHover();
  };

  const statBars = [
    { label: '2PT Arc Shooting', value: selectedCharacter.stats.twoPointArc },
    { label: 'Paint & Slam Dunk', value: selectedCharacter.stats.paintDunk },
    {
      label: 'Speed & Handles',
      value: Math.round((selectedCharacter.stats.speed + selectedCharacter.stats.dribble) / 2),
    },
    {
      label: 'Power & Guard',
      value: Math.round((selectedCharacter.stats.power + selectedCharacter.stats.guard) / 2),
    },
    {
      label: 'Defense & Reach',
      value: Math.round((selectedCharacter.stats.defense + selectedCharacter.stats.reach) / 2),
    },
  ];

  return (
    <div className="relative z-10 flex flex-col justify-between w-full h-full p-2.5 sm:p-4 lg:px-6 lg:py-4 pointer-events-none select-none overflow-hidden">
      {/* Subtle neutral twilight studio vignette (never floods room with neon) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 32%, rgba(15, 23, 42, 0.52) 78%, rgba(15, 23, 42, 0.82) 100%)',
        }}
      />

      {/* TOP HEADER */}
      <header className="relative z-10 flex items-center justify-between gap-2 pb-2 pointer-events-auto shrink-0">
        <button
          onMouseEnter={() => audioManager.playUIHover()}
          onClick={() => {
            audioManager.playUIHover();
            onBackToTitle();
          }}
          className="rounded-lg flex items-center gap-2 px-3.5 py-2 bg-slate-900/75 hover:bg-slate-800/85 border border-white/10 text-slate-200 text-xs font-sports font-semibold tracking-wider uppercase transition-colors backdrop-blur-md"
        >
          <ArrowLeft className="w-4 h-4 text-slate-300" />
          <span>Title Screen</span>
        </button>

        <h1 className="font-display font-bold text-sm sm:text-base md:text-lg tracking-[0.16em] text-slate-100 uppercase">
          Select Player
        </h1>

        <div className="hidden md:flex items-center gap-2 rounded-lg px-3.5 py-1.5 bg-slate-900/75 backdrop-blur-md border border-white/10">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: primary }}
          />
          <span className="font-sports text-xs font-medium tracking-wider text-slate-300">
            {selectedCharacter.themeLabel}
          </span>
        </div>
      </header>

      {/* 3-COLUMN STUDIO LAYOUT */}
      <main className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0 items-stretch">
        {/* LEFT COLUMN: 6 NBA CHARACTER CARDS */}
        <section className="lg:col-span-3 flex flex-col justify-center min-h-0 pointer-events-auto">
          <div className="text-[11px] font-sports font-semibold tracking-[0.18em] text-slate-400 uppercase mb-2 flex items-center justify-between px-0.5">
            <span>NBA Roster</span>
            <span className="text-slate-500">6 Stars</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5 xl:gap-2 overflow-y-auto no-scrollbar pr-0.5 max-h-full">
            {NBA_CHARACTERS.map((char) => {
              const isSelected = char.id === selectedCharacter.id;
              return (
                <button
                  key={char.id}
                  onMouseEnter={() => audioManager.playUIHover()}
                  onClick={() => onSelectCharacter(char)}
                  className={`group rounded-xl flex items-center justify-between p-2 xl:p-2.5 text-left transition-all duration-150 backdrop-blur-md border ${
                    isSelected
                      ? 'bg-slate-800/85 border-white/30'
                      : 'bg-slate-900/75 border-white/10 hover:bg-slate-800/75 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="shrink-0 flex items-center justify-center w-9 h-9 rounded-lg font-display font-extrabold text-xs text-white border border-white/15"
                      style={{ backgroundColor: char.visuals.primaryHex }}
                    >
                      #{char.jerseyNumber}
                    </div>

                    <div className="min-w-0">
                      <div className="font-display font-bold text-xs sm:text-sm text-slate-100 truncate">
                        {char.name}
                      </div>
                      <div className="font-sports text-[11px] font-medium text-slate-400 truncate">
                        {char.archetype}
                      </div>
                      <div className="hidden lg:flex items-center gap-1.5 text-[10px] font-sports text-slate-500 mt-0.5">
                        <span>{char.proportions.heightMeters.toFixed(2)}m</span>
                        <span>•</span>
                        <span>{char.nickname}</span>
                      </div>
                    </div>
                  </div>

                  {/* Clean matte dual swatch */}
                  <div className="hidden sm:flex flex-col gap-1 shrink-0 ml-1.5">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: char.visuals.primaryHex }}
                    />
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: char.visuals.secondaryHex }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* CENTER COLUMN: INTERACTIVE STUDIO 3D TURNTABLE */}
        <section className="lg:col-span-5 relative flex flex-col justify-between items-center min-h-[200px] lg:min-h-0">
          <div className="pointer-events-auto rounded-lg px-4 py-1.5 bg-slate-900/75 backdrop-blur-md border border-white/10 flex items-center gap-3 text-xs font-sports text-slate-300">
            <span>
              Height:{' '}
              <strong className="font-display text-white">
                {selectedCharacter.proportions.heightMeters.toFixed(2)}m
              </strong>
            </span>
            <span className="text-slate-600">|</span>
            <span>
              Wingspan:{' '}
              <strong className="font-display text-slate-100">
                {selectedCharacter.proportions.wingspanMeters.toFixed(2)}m
              </strong>
            </span>
            <button
              onClick={toggleAutoRotate}
              className={`ml-1 p-1 rounded transition-colors ${
                isAutoRotate ? 'text-slate-100 bg-white/10' : 'text-slate-400 hover:text-white'
              }`}
              title="Toggle auto-rotate turntable"
            >
              <RotateCw
                className={`w-3.5 h-3.5 ${isAutoRotate ? 'animate-spin' : ''}`}
                style={{ animationDuration: '6s' }}
              />
            </button>
          </div>

          {/* Drag-to-Rotate 360 Zone */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="pointer-events-auto w-full flex-1 cursor-grab active:cursor-grabbing flex items-end justify-center pb-2"
            title="Drag left or right to rotate 3D character 360°"
          >
            <span className="px-3 py-0.5 rounded-full bg-slate-900/65 border border-white/10 text-[10px] font-sports tracking-[0.16em] text-slate-400 uppercase backdrop-blur-sm">
              Drag to rotate 360°
            </span>
          </div>

          {/* Clean Animation Pose Preview Strip */}
          <div className="pointer-events-auto w-full flex flex-wrap items-center justify-center gap-1 bg-slate-900/75 border border-white/10 p-1.5 rounded-xl backdrop-blur-md">
            {ANIMATION_STATES.map((anim) => {
              const active = activeAnimState === anim.id;
              return (
                <button
                  key={anim.id}
                  onClick={() => {
                    audioManager.playUIHover();
                    onSelectAnimState(anim.id);
                  }}
                  className={`px-2.5 py-1 rounded-md font-sports text-[10px] font-semibold tracking-wider uppercase transition-colors ${
                    active
                      ? 'bg-slate-100 text-slate-950'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {anim.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* RIGHT COLUMN: FROSTED DARK GLASS DETAIL & MATCHUP PANEL */}
        <section className="lg:col-span-4 flex flex-col justify-center min-h-0 pointer-events-auto">
          <div className="rounded-2xl bg-slate-900/75 backdrop-blur-md border border-white/10 p-4 xl:p-5 flex flex-col gap-3 overflow-y-auto no-scrollbar max-h-full">
            {/* Character Header */}
            <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="px-2 py-0.5 rounded text-[10px] font-sports font-bold tracking-wider uppercase text-white"
                    style={{ backgroundColor: primary }}
                  >
                    {selectedCharacter.nickname}
                  </span>
                  <span className="text-xs font-sports font-medium text-slate-300">
                    {selectedCharacter.archetype}
                  </span>
                </div>
                <h2 className="font-display font-black text-xl sm:text-2xl text-white tracking-wide mt-1">
                  {selectedCharacter.name}
                </h2>
              </div>

              <div className="font-display font-black text-2xl text-slate-200 px-2.5 py-1 rounded-lg bg-slate-950/60 border border-white/10">
                #{selectedCharacter.jerseyNumber}
              </div>
            </div>

            {/* 5 Clean Stat Bars + Defensive Sub-Stats */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-sports text-slate-400 uppercase tracking-wider">
                <span>Attributes</span>
                <span className="text-slate-300">
                  STL <strong className="text-white">{selectedCharacter.stats.stealPower}</strong> •
                  RCH <strong className="text-white">{selectedCharacter.stats.reach}</strong> •
                  GRD <strong className="text-white">{selectedCharacter.stats.guard}</strong>
                </span>
              </div>

              {statBars.map((bar) => (
                <div key={bar.label}>
                  <div className="flex justify-between text-xs font-sports font-medium mb-0.5">
                    <span className="text-slate-300">{bar.label}</span>
                    <span className="font-display font-bold text-slate-100">{bar.value}</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-950/80 rounded-full overflow-hidden border border-white/5">
                    <div
                      className="h-full rounded-full transition-all duration-300 ease-out"
                      style={{
                        width: `${bar.value}%`,
                        backgroundColor: primary,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Skill & Overdrive Cards */}
            <div className="grid grid-cols-1 gap-2">
              <div className="rounded-lg bg-slate-950/55 border border-white/10 p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-sports font-bold uppercase tracking-wider text-slate-200">
                  <Shield className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  <span>{selectedCharacter.brawlerSkill.name}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                  {selectedCharacter.brawlerSkill.description}
                </p>
              </div>

              <div className="rounded-lg bg-slate-950/55 border border-white/10 p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-sports font-bold uppercase tracking-wider text-amber-300">
                  <Zap className="w-3.5 h-3.5 shrink-0" />
                  <span>Overdrive: {selectedCharacter.signatureOverdrive.name}</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                  {selectedCharacter.signatureOverdrive.description}
                </p>
              </div>
            </div>

            {/* AI Opponent & Difficulty */}
            <div className="border-t border-white/10 pt-2.5 space-y-2.5">
              <div>
                <div className="flex items-center justify-between text-[11px] font-sports font-semibold tracking-wider uppercase text-slate-400 mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <Swords className="w-3.5 h-3.5 text-slate-300" />
                    CPU Opponent:{' '}
                    <strong className="text-slate-100">
                      {selectedOpponentObj ? selectedOpponentObj.name : 'Random'}
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1">
                  <button
                    onClick={() => {
                      audioManager.playUIHover();
                      onSelectOpponent('RANDOM');
                    }}
                    className={`py-1.5 rounded-md font-sports text-[11px] font-bold flex items-center justify-center border transition-colors ${
                      opponentSelection === 'RANDOM'
                        ? 'bg-slate-100 text-slate-950 border-white'
                        : 'bg-slate-950/70 text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                    title="Random AI Rival"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                  </button>

                  {NBA_CHARACTERS.map((rival) => {
                    const isPicked = opponentSelection === rival.id;
                    return (
                      <button
                        key={rival.id}
                        onClick={() => {
                          audioManager.playUIHover();
                          onSelectOpponent(rival.id);
                        }}
                        className={`py-1.5 rounded-md font-display text-[11px] font-bold border transition-colors ${
                          isPicked
                            ? 'text-white border-white/60'
                            : 'bg-slate-950/70 text-slate-300 border-white/10 hover:border-white/25'
                        }`}
                        style={
                          isPicked
                            ? { backgroundColor: rival.visuals.primaryHex }
                            : undefined
                        }
                        title={`CPU: ${rival.name}`}
                      >
                        #{rival.jerseyNumber}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-sports font-semibold tracking-wider uppercase text-slate-400 mb-1">
                  <Cpu className="w-3.5 h-3.5 text-slate-300" />
                  <span>AI Difficulty</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {DIFFICULTY_TIERS.map((tier) => {
                    const active = difficulty === tier.id;
                    return (
                      <button
                        key={tier.id}
                        onClick={() => {
                          audioManager.playUIHover();
                          onSelectDifficulty(tier.id);
                        }}
                        className={`rounded-lg py-1.5 px-2 text-center border transition-colors ${
                          active
                            ? 'bg-slate-100 text-slate-950 border-white'
                            : 'bg-slate-950/60 text-slate-300 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="font-display font-bold text-[11px] uppercase">
                          {tier.label}
                        </div>
                        <div
                          className={`font-sports text-[9px] ${
                            active ? 'text-slate-700' : 'text-slate-500'
                          }`}
                        >
                          {tier.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Clean START MATCH Button */}
            <button
              onMouseEnter={() => audioManager.playUIHover()}
              onClick={() => {
                audioManager.playUIConfirm();
                onStartMatch();
              }}
              className="group rounded-xl w-full py-3 px-6 bg-slate-100 hover:bg-white text-slate-950 font-display font-black text-sm tracking-[0.14em] uppercase transition-all active:scale-[0.98] flex items-center justify-center gap-2 mt-0.5 shadow-md"
            >
              <span>START MATCH</span>
              <Play className="w-4 h-4 fill-slate-950 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
