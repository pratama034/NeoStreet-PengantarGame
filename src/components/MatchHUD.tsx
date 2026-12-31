import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Keyboard,
  Pause,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Target,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { NBACharacterData } from '../data/characters';
import {
  CAMPAIGN_ARENAS,
  evaluateRoundTarget,
  type CampaignDifficultyId,
  type RivalRunRoundConfig,
} from '../data/rivalRunData';
import type { AIDifficultyTier } from '../engine/AIOpponent';
import type { MatchHUDStateSnapshot, ShotContestLevel } from '../engine/GameEngine';
import { audioManager } from '../audio/AudioManager';

export interface MatchHUDProps {
  player: NBACharacterData;
  opponent: NBACharacterData;
  difficulty: AIDifficultyTier;
  hud: MatchHUDStateSnapshot;
  rivalRunContext?: {
    round: RivalRunRoundConfig;
    difficulty: CampaignDifficultyId;
  } | null;
  exitButtonLabel?: string;
  onPauseMatch: () => void;
  onExitToCharacterSelect: () => void;
  onRestartMatch: () => void;
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const startX = cx + r * Math.cos(toRad(startDeg));
  const startY = cy + r * Math.sin(toRad(startDeg));
  const endX = cx + r * Math.cos(toRad(endDeg));
  const endY = cy + r * Math.sin(toRad(endDeg));
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  const sweep = endDeg >= startDeg ? 1 : 0;
  return `M ${startX.toFixed(2)} ${startY.toFixed(2)} A ${r} ${r} 0 ${largeArc} ${sweep} ${endX.toFixed(2)} ${endY.toFixed(2)}`;
}

function getContestBadgeStyle(level: ShotContestLevel): string {
  if (level === 'SMOTHERED') {
    return 'bg-rose-950/85 text-rose-200 border-rose-400/30';
  }
  if (level === 'CONTESTED') {
    return 'bg-amber-950/85 text-amber-200 border-amber-400/30';
  }
  return 'bg-emerald-950/85 text-emerald-200 border-emerald-400/30';
}

export const MatchHUD: React.FC<MatchHUDProps> = ({
  player,
  opponent,
  difficulty,
  hud,
  rivalRunContext,
  exitButtonLabel = 'Roster',
  onPauseMatch,
  onExitToCharacterSelect,
  onRestartMatch,
}) => {
  const [isMuted, setIsMuted] = useState(audioManager.getMuted());
  const [showControlsBar, setShowControlsBar] = useState(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH' && !e.repeat) {
        setShowControlsBar((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const mins = Math.floor(hud.remainingSeconds / 60);
  const secs = hud.remainingSeconds % 60;
  const isClutchTime = hud.isClutchTime;

  const pPrimary = player.visuals.primaryHex;
  const pSecondary = player.visuals.secondaryHex;
  const oPrimary = opponent.visuals.primaryHex;
  const oSecondary = opponent.visuals.secondaryHex;

  const pCombat = hud.playerCombat;
  const aCombat = hud.aiCombat;

  const isOffense = hud.possession === 'player';
  const isDefense = hud.possession === 'ai';

  // Curved Shot Timing Meter geometry (clean matte athletic look, zero harsh drop-shadow)
  const meterBottomDeg = 56;
  const meterTopDeg = -56;
  const valToDeg = (v: number) => meterBottomDeg + v * (meterTopDeg - meterBottomDeg);

  const trackPath = describeArc(18, 72, 54, meterTopDeg, meterBottomDeg);
  const greenStartDeg = valToDeg(hud.shotMeter.greenEnd);
  const greenEndDeg = valToDeg(hud.shotMeter.greenStart);
  const greenBandPath = describeArc(18, 72, 54, greenStartDeg, greenEndDeg);

  const currentVal = Math.max(0.02, hud.shotMeter.value);
  const fillPath = describeArc(18, 72, 54, valToDeg(currentVal), meterBottomDeg);
  const needleRad = (valToDeg(hud.shotMeter.value) * Math.PI) / 180;
  const needleX = 18 + 54 * Math.cos(needleRad);
  const needleY = 72 + 54 * Math.sin(needleRad);

  const isInGreenNow =
    hud.shotMeter.value >= hud.shotMeter.greenStart &&
    hud.shotMeter.value <= hud.shotMeter.greenEnd;

  const handleToggleMute = () => {
    const next = !isMuted;
    audioManager.setMuted(next);
    setIsMuted(next);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 select-none">
      {/* TOP BAR: Utility Buttons + Clean Sports Broadcast Scoreboard */}
      <div className="relative flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            onClick={() => {
              audioManager.playUIHover();
              onPauseMatch();
            }}
            className="rounded-lg flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900/75 hover:bg-slate-800/85 border border-white/10 text-slate-200 text-[11px] font-sports font-semibold tracking-wider uppercase backdrop-blur-md transition-colors"
            title="Pause [Esc]"
          >
            <Pause className="w-3.5 h-3.5 text-slate-300" />
            <span className="hidden sm:inline">Pause</span>
          </button>

          <button
            onClick={() => {
              audioManager.playUIHover();
              onExitToCharacterSelect();
            }}
            className="rounded-lg flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900/75 hover:bg-slate-800/85 border border-white/10 text-slate-200 text-[11px] font-sports font-semibold tracking-wider uppercase backdrop-blur-md transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-300" />
            <span className="hidden md:inline">{exitButtonLabel}</span>
          </button>

          <button
            onClick={() => {
              audioManager.playUIHover();
              onRestartMatch();
            }}
            className="rounded-lg p-1.5 bg-slate-900/75 hover:bg-slate-800/85 border border-white/10 text-slate-300 hover:text-white backdrop-blur-md transition-colors"
            title="Restart Match"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleToggleMute}
            className="rounded-lg p-1.5 bg-slate-900/75 hover:bg-slate-800/85 border border-white/10 text-slate-300 hover:text-white backdrop-blur-md transition-colors"
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {isMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-slate-200" />
            )}
          </button>
        </div>

        {/* CENTER CLEAN SPORTS BROADCAST SCOREBOARD */}
        <div className="mx-auto rounded-xl bg-slate-900/75 border border-white/10 backdrop-blur-md px-3 sm:px-5 py-2 flex items-center gap-3 sm:gap-5">
          {/* PLAYER SIDE */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div
              className="hidden sm:flex items-center justify-center w-8 h-8 rounded-lg font-display font-bold text-xs text-white border border-white/15"
              style={{ backgroundColor: pPrimary }}
            >
              #{player.jerseyNumber}
            </div>
            <div className="text-left">
              <div className="flex items-center gap-1.5">
                <span className="font-display font-bold text-xs sm:text-sm text-slate-100">
                  {player.shortName}
                </span>
                {isOffense && (
                  <span className="w-2 h-2 rounded-full bg-amber-400" title="Possession" />
                )}
              </div>
              <div className="font-sports text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                YOU • P1
              </div>
            </div>
            <div className="font-display font-black text-2xl sm:text-3xl min-w-[2ch] text-right text-white">
              {hud.playerStats.score}
            </div>
          </div>

          {/* CENTER CLOCK & MODE STATUS */}
          <div className="flex flex-col items-center px-3 sm:px-4 border-x border-white/10">
            {hud.isOvertime ? (
              <>
                <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-display font-black text-[11px] tracking-wider">
                  OVERTIME
                </span>
                <span className="font-sports text-[9px] font-semibold tracking-widest text-amber-300 uppercase mt-0.5">
                  Sudden Death
                </span>
              </>
            ) : (
              <>
                <span
                  className={`font-display font-black text-lg sm:text-2xl tracking-wider leading-none ${
                    isClutchTime ? 'text-rose-400' : 'text-slate-100'
                  }`}
                >
                  {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                </span>
                <span
                  className={`font-sports text-[9px] font-semibold tracking-[0.16em] uppercase mt-0.5 ${
                    isClutchTime ? 'text-rose-300' : 'text-slate-400'
                  }`}
                >
                  {isClutchTime ? 'Clutch Time' : '1PT Paint • 2PT Arc'}
                </span>
              </>
            )}
          </div>

          {/* AI OPPONENT SIDE */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="font-display font-black text-2xl sm:text-3xl min-w-[2ch] text-left text-white">
              {hud.aiStats.score}
            </div>
            <div className="text-right">
              <div className="flex items-center justify-end gap-1.5">
                {isDefense && (
                  <span className="w-2 h-2 rounded-full bg-amber-400" title="CPU Possession" />
                )}
                <span className="font-display font-bold text-xs sm:text-sm text-slate-100">
                  {opponent.shortName}
                </span>
              </div>
              <div className="font-sports text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                CPU • {difficulty}
              </div>
            </div>
            <div
              className="hidden sm:flex items-center justify-center w-8 h-8 rounded-lg font-display font-bold text-xs text-white border border-white/15"
              style={{ backgroundColor: oPrimary }}
            >
              #{opponent.jerseyNumber}
            </div>
          </div>
        </div>

        {/* Top-Right: Active Mode Badge (OFFENSE / DEFENSE) + Controls Toggle */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <div
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border backdrop-blur-md text-[11px] font-sports font-bold tracking-widest uppercase ${
              isOffense
                ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                : isDefense
                ? 'bg-slate-800/80 border-slate-400/35 text-slate-100'
                : 'bg-slate-900/75 border-white/10 text-slate-300'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isOffense ? 'bg-amber-400' : isDefense ? 'bg-sky-400' : 'bg-slate-400'
              }`}
            />
            <span>{isOffense ? 'OFFENSE' : isDefense ? 'DEFENSE' : 'LOOSE BALL'}</span>
          </div>

          <button
            onClick={() => {
              audioManager.playUIHover();
              setShowControlsBar((prev) => !prev);
            }}
            className="rounded-lg flex items-center gap-1 px-2.5 py-1.5 bg-slate-900/75 hover:bg-slate-800/85 border border-white/10 text-slate-300 hover:text-white text-[10px] font-sports font-semibold tracking-wider uppercase backdrop-blur-md transition-colors"
            title="Toggle Controls Guide [H]"
          >
            <Keyboard className="w-3.5 h-3.5" />
            {showControlsBar ? (
              <ChevronDown className="w-3 h-3" />
            ) : (
              <ChevronUp className="w-3 h-3" />
            )}
          </button>
        </div>
      </div>

      {/* NON-OBSTRUCTIVE RIVAL RUN LIVE TARGET & ARENA EVENT STRIP */}
      {rivalRunContext && (() => {
        const targetEval = evaluateRoundTarget(rivalRunContext.round.target, hud.roundMetrics);
        const arenaMeta = CAMPAIGN_ARENAS[rivalRunContext.round.arenaId];
        return (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            {/* Compact Live Target Tracker Pill (Top-Left, clear of court/shot meter) */}
            <div
              className={`rounded-lg border px-3 py-1.5 backdrop-blur-md flex items-center gap-2 text-[11px] font-sports ${
                targetEval.completed
                  ? 'bg-emerald-950/80 border-emerald-400/40 text-emerald-200'
                  : 'bg-slate-900/75 border-white/10 text-slate-200'
              }`}
            >
              {targetEval.completed ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <Target className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              )}
              <span className="font-bold uppercase tracking-wider" style={{ color: arenaMeta.accentHex }}>
                R{String(rivalRunContext.round.roundNumber).padStart(2, '0')}
              </span>
              <span className="text-slate-500">•</span>
              <span className="font-semibold">{rivalRunContext.round.target.shortLabel}:</span>
              <span className="font-bold">{targetEval.progressText}</span>
            </div>

            {/* Active Arena Event Countdown Badge (Top-Right, icon + text, never color-only) */}
            {hud.arenaEvent && (
              <div
                className="rounded-lg border px-3 py-1.5 backdrop-blur-md flex items-center gap-2 text-[11px] font-sports bg-slate-900/85"
                style={{ borderColor: hud.arenaEvent.accentHex }}
              >
                <Sparkles
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: hud.arenaEvent.accentHex }}
                />
                <span className="font-bold uppercase tracking-wider text-white">
                  {hud.arenaEvent.label}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-slate-950/80 font-display font-bold text-[10px] text-amber-200">
                  {hud.arenaEvent.phase === 'WARNING'
                    ? `SIAP ${hud.arenaEvent.remainingSeconds}s`
                    : `AKTIF ${hud.arenaEvent.remainingSeconds}s`}
                </span>
                {hud.arenaEvent.phase === 'ACTIVE' && hud.arenaEvent.playerInsideZone && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-bold text-[10px] uppercase">
                    DI ZONA (+25% OD)
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* CLEAN FLOATING CALLOUT BANNER */}
      {hud.callout && (
        <div
          key={hud.callout.id}
          className="animate-callout-slam mx-auto mt-2.5 rounded-xl bg-slate-900/85 border border-white/15 px-5 py-2 text-center backdrop-blur-md"
        >
          <div className="font-display font-bold text-base sm:text-lg tracking-wider uppercase text-white">
            {hud.callout.title}
          </div>
          {hud.callout.subtitle && (
            <div className="font-sports text-[11px] font-semibold tracking-[0.16em] uppercase text-slate-300">
              {hud.callout.subtitle}
            </div>
          )}
        </div>
      )}

      {/* CLEAN SHOT TIMING METER + SUBTLE CONTEST INDICATOR (OPEN / CONTESTED / SMOTHERED) */}
      {hud.shotMeter.visible && (
        <div
          className="fixed z-30 pointer-events-none"
          style={{
            left: `${hud.shotMeter.screenX}px`,
            top: `${hud.shotMeter.screenY}px`,
            transform: 'translate(-20%, -50%)',
          }}
        >
          <div className="relative flex items-center">
            <svg width="92" height="144" viewBox="0 0 96 144" className="overflow-visible">
              <path
                d={trackPath}
                fill="none"
                stroke="rgba(15, 23, 42, 0.85)"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d={trackPath}
                fill="none"
                stroke="rgba(226, 232, 240, 0.25)"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d={fillPath}
                fill="none"
                stroke={isInGreenNow ? '#10B981' : '#E5E7EB'}
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d={greenBandPath}
                fill="none"
                stroke="#10B981"
                strokeWidth="10"
                strokeLinecap="butt"
              />
              <circle
                cx={needleX}
                cy={needleY}
                r="5.5"
                fill="#ffffff"
                stroke="#0F172A"
                strokeWidth="2"
              />
            </svg>

            <div className="ml-1 flex flex-col gap-1 items-start">
              {/* Shot Points Value + Contest Level Pill */}
              <div className="flex items-center gap-1">
                <span className="px-2 py-0.5 rounded bg-slate-900/85 border border-white/15 font-display font-bold text-[11px] text-slate-100">
                  +{hud.shotMeter.shotPoints} PT
                </span>
                <span
                  className={`px-2 py-0.5 rounded border font-sports font-bold text-[10px] tracking-wider uppercase ${getContestBadgeStyle(
                    hud.shotMeter.contestLevel
                  )}`}
                >
                  {hud.shotMeter.contestLevel}
                </span>
              </div>

              {hud.shotMeter.lastGrade && (
                <span
                  className={`px-2 py-0.5 rounded font-sports font-bold text-[10px] tracking-wider uppercase whitespace-nowrap border ${
                    hud.shotMeter.lastGrade === 'GREEN PERFECT'
                      ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                      : hud.shotMeter.lastGrade.startsWith('SLIGHTLY')
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-rose-600 text-white border-rose-400'
                  }`}
                >
                  {hud.shotMeter.lastGrade}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM HUD: CLEAN PLAYER & CPU CARDS + CONTEXTUAL TWO-WAY CONTROLS BAR */}
      <div className="mt-auto space-y-2">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-2.5">
          {/* BOTTOM-LEFT: PLAYER 1 CARD */}
          <div className="rounded-xl bg-slate-900/75 border border-white/10 backdrop-blur-md p-3 w-full lg:w-80 space-y-2">
            {/* Live Mode + Active Court Zone Row */}
            <div className="flex items-center justify-between gap-2">
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-sports font-bold tracking-widest uppercase border ${
                  isOffense
                    ? 'bg-amber-500/15 border-amber-400/30 text-amber-200'
                    : 'bg-slate-800/90 border-white/10 text-slate-200'
                }`}
              >
                {isOffense ? 'OFFENSE' : isDefense ? 'DEFENSE' : 'REBOUND'}
              </span>

              <span
                className={`px-2 py-0.5 rounded text-[10px] font-display font-bold tracking-wider uppercase border ${
                  hud.playerZone === 'ARC_2PT'
                    ? 'bg-amber-500/15 border-amber-400/30 text-amber-200'
                    : 'bg-[#3B526B]/60 border-white/10 text-slate-100'
                }`}
              >
                {hud.playerZone === 'ARC_2PT' ? '2PT ARC (+2)' : '1PT PAINT (+1)'}
              </span>
            </div>

            {/* Subtle Status Strip */}
            {pCombat.isStaggered ? (
              <div className="flex items-center justify-center gap-1.5 py-1 px-2 rounded bg-rose-600/90 text-white font-sports font-bold text-[11px] tracking-wider uppercase">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>
                  {pCombat.staggerReason === 'ANKLE_BROKEN'
                    ? 'Ankle Broken (1.0s)'
                    : 'Guard Broken (1.2s)'}
                </span>
              </div>
            ) : pCombat.isSlowed ? (
              <div className="flex items-center justify-center py-1 px-2 rounded bg-slate-800 border border-white/10 text-slate-200 font-sports font-semibold text-[11px] tracking-wider uppercase">
                Tempo Slowed (-50%)
              </div>
            ) : hud.canDunkNow ? (
              <div className="flex items-center justify-center gap-1.5 py-1 px-2 rounded bg-amber-500/20 border border-amber-400/35 text-amber-200 font-sports font-bold text-[11px] tracking-wider uppercase">
                <Zap className="w-3.5 h-3.5" />
                <span>Drive + Space = Slam Dunk</span>
              </div>
            ) : null}

            {/* Guard & Stamina Bars */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <div className="flex justify-between text-[10px] font-sports font-semibold text-slate-300 uppercase mb-0.5">
                  <span className="flex items-center gap-1">
                    <Shield className="w-3 h-3 text-slate-400" /> Guard
                  </span>
                  <span className={pCombat.guard < 35 ? 'text-rose-400 font-bold' : 'text-slate-100'}>
                    {pCombat.guard}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-950/80 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-100 rounded-full"
                    style={{
                      width: `${pCombat.guard}%`,
                      backgroundColor: pCombat.guard < 35 ? '#E11D48' : '#94A3B8',
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[10px] font-sports font-semibold text-slate-300 uppercase mb-0.5">
                  <span>Stamina</span>
                  <span className="text-slate-100">{pCombat.stamina}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-950/80 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-100 rounded-full bg-emerald-500"
                    style={{ width: `${pCombat.stamina}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Overdrive Gauge */}
            <div>
              <div className="flex justify-between items-center text-[10px] font-sports font-semibold tracking-wider uppercase mb-1">
                <span className="text-slate-300 truncate">
                  {pCombat.overdriveActive
                    ? `Active: ${player.signatureOverdrive.name}`
                    : 'Overdrive'}
                </span>
                {pCombat.overdrive >= 100 && !pCombat.overdriveActive ? (
                  <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-display font-bold text-[10px]">
                    [Q] READY
                  </span>
                ) : (
                  <span className="text-slate-200">
                    {pCombat.overdriveActive ? 'ACTIVE' : `${pCombat.overdrive}%`}
                  </span>
                )}
              </div>
              <div className="h-1.5 w-full bg-slate-950/80 rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-150 rounded-full"
                  style={{
                    width: `${pCombat.overdriveActive ? 100 : pCombat.overdrive}%`,
                    backgroundColor:
                      pCombat.overdrive >= 100 || pCombat.overdriveActive ? pSecondary : pPrimary,
                  }}
                />
              </div>
            </div>
          </div>

          {/* BOTTOM-RIGHT: CPU RIVAL CARD */}
          <div className="hidden sm:block rounded-xl bg-slate-900/75 border border-white/10 backdrop-blur-md p-3 w-full lg:w-72 space-y-2">
            <div className="flex items-center justify-between border-b border-white/10 pb-1">
              <span className="font-display font-bold text-xs text-slate-100">
                CPU #{opponent.jerseyNumber} {opponent.shortName}
              </span>
              <span className="font-sports text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {aCombat.isStaggered
                  ? 'Staggered'
                  : aCombat.isSlowed
                  ? 'Slowed'
                  : opponent.archetype}
              </span>
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-sports font-semibold text-slate-300 uppercase mb-0.5">
                <span className="flex items-center gap-1">
                  <Shield className="w-3 h-3 text-slate-400" /> CPU Guard
                </span>
                <span className={aCombat.guard < 35 ? 'text-amber-300 font-bold' : 'text-slate-100'}>
                  {aCombat.guard}
                </span>
              </div>
              <div className="h-1.5 w-full bg-slate-950/80 rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-100 rounded-full"
                  style={{
                    width: `${aCombat.guard}%`,
                    backgroundColor: aCombat.guard < 35 ? '#F59E0B' : '#94A3B8',
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center text-[10px] font-sports font-semibold text-slate-300 uppercase mb-0.5">
                <span className="truncate">
                  {aCombat.overdriveActive
                    ? `Active: ${opponent.signatureOverdrive.name}`
                    : 'CPU Overdrive'}
                </span>
                <span className="text-slate-200">
                  {aCombat.overdriveActive ? 'ACTIVE' : `${aCombat.overdrive}%`}
                </span>
              </div>
              <div className="h-1.5 w-full bg-slate-950/80 rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-150 rounded-full"
                  style={{
                    width: `${aCombat.overdriveActive ? 100 : aCombat.overdrive}%`,
                    backgroundColor: aCombat.overdriveActive ? oSecondary : oPrimary,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* CONTEXTUAL TWO-WAY COMPACT CONTROLS BAR (OFFENSE vs DEFENSE) */}
        {showControlsBar && (
          <div className="mx-auto w-fit max-w-full rounded-lg bg-slate-900/75 border border-white/10 px-3.5 py-1.5 backdrop-blur-md flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-[10px] sm:text-[11px] font-sports text-slate-300">
            <span className="font-bold tracking-wider uppercase text-slate-100 pr-1 border-r border-white/10">
              {isOffense ? 'OFFENSE' : 'DEFENSE'}
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-950/80 text-slate-100 border border-white/10 font-semibold mr-1">
                WASD
              </kbd>
              {isOffense ? 'Dribble' : 'Guard'}
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-950/80 text-slate-100 border border-white/10 font-semibold mr-1">
                SHIFT
              </kbd>
              Sprint
            </span>

            {isOffense ? (
              <>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-950/80 text-emerald-300 border border-white/10 font-semibold mr-1">
                    SPACE
                  </kbd>
                  Shot / Dunk
                </span>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-950/80 text-slate-100 border border-white/10 font-semibold mr-1">
                    J / R-Click
                  </kbd>
                  Push-Off
                </span>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-950/80 text-slate-100 border border-white/10 font-semibold mr-1">
                    K / C
                  </kbd>
                  Dribble Dash
                </span>
              </>
            ) : (
              <>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-950/80 text-amber-300 border border-white/10 font-semibold mr-1">
                    J / R-Click
                  </kbd>
                  Strike / Steal
                </span>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-950/80 text-sky-300 border border-white/10 font-semibold mr-1">
                    L / E
                  </kbd>
                  Jump Block
                </span>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-950/80 text-slate-100 border border-white/10 font-semibold mr-1">
                    K / C
                  </kbd>
                  Quick Slide
                </span>
              </>
            )}

            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-950/80 text-amber-200 border border-white/10 font-semibold mr-1">
                Q
              </kbd>
              Overdrive
            </span>
            <span className="text-slate-500 hidden sm:inline">• [H] Hide</span>
          </div>
        )}
      </div>
    </div>
  );
};
