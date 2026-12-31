import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Crown,
  Home,
  Map,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import type { NBACharacterData } from '../data/characters';
import {
  CAMPAIGN_ARENAS,
  CAMPAIGN_COSMETICS,
  getDifficultyMeta,
  getRoundConfig,
  type CampaignDifficultyId,
  type CampaignMedal,
  type RivalRunRoundConfig,
  type RoundEvaluationSummary,
} from '../data/rivalRunData';
import type { RecordedRoundSaveResult } from '../data/rivalRunStorage';
import type { FighterBoxStats } from '../engine/GameEngine';
import { audioManager } from '../audio/AudioManager';

export interface RivalRunResultModalProps {
  isOpen: boolean;
  round: RivalRunRoundConfig | null;
  difficulty: CampaignDifficultyId;
  isOvertime: boolean;
  player: NBACharacterData;
  opponent: NBACharacterData;
  playerStats: FighterBoxStats;
  aiStats: FighterBoxStats;
  evaluation: RoundEvaluationSummary | null;
  saveOutcome: RecordedRoundSaveResult | null;
  onNextRound: (nextRound: RivalRunRoundConfig) => void;
  onRetryRound: () => void;
  onBackToTourMap: () => void;
  onReturnMainMenu: () => void;
}

function getMedalCardStyle(medal: CampaignMedal): { label: string; classes: string } {
  if (medal === 'GOLD') {
    return { label: 'GOLD', classes: 'text-amber-200 border-amber-400/50 bg-amber-500/15' };
  }
  if (medal === 'SILVER') {
    return { label: 'SILVER', classes: 'text-slate-100 border-slate-300/45 bg-slate-200/10' };
  }
  if (medal === 'BRONZE') {
    return { label: 'BRONZE', classes: 'text-orange-200 border-orange-400/45 bg-orange-500/15' };
  }
  return { label: 'RETRY', classes: 'text-rose-200 border-rose-400/40 bg-rose-950/50' };
}

export const RivalRunResultModal: React.FC<RivalRunResultModalProps> = ({
  isOpen,
  round,
  difficulty,
  isOvertime,
  player,
  opponent,
  playerStats,
  aiStats,
  evaluation,
  saveOutcome,
  onNextRound,
  onRetryRound,
  onBackToTourMap,
  onReturnMainMenu,
}) => {
  if (!isOpen || !round || !evaluation) return null;

  const arena = CAMPAIGN_ARENAS[round.arenaId];
  const diffMeta = getDifficultyMeta(difficulty);
  const medalUI = getMedalCardStyle(evaluation.medal);
  const nextRound = round.roundNumber < 50 ? getRoundConfig(round.roundNumber + 1) : undefined;

  const unlockedRewardObjects = (saveOutcome?.newlyUnlockedCosmetics ?? [])
    .map((id) => CAMPAIGN_COSMETICS.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const isRound25Clear = evaluation.won && round.roundNumber === 25;
  const isRound50Clear = evaluation.won && round.roundNumber === 50;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-5 select-none overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900/92 backdrop-blur-xl border border-white/15 p-5 sm:p-6 shadow-2xl my-auto">
        {/* Special Milestone Banner for Round 25 & Round 50 */}
        {isRound50Clear && (
          <div className="mb-4 rounded-xl bg-amber-500/15 border border-amber-400/45 p-3.5 flex items-center gap-3">
            <Crown className="w-8 h-8 text-amber-300 shrink-0" />
            <div>
              <div className="font-display font-black text-base text-amber-200 uppercase tracking-wider">
                NEOSTREET CIRCUIT CHAMPION! (50/50 TAMAT)
              </div>
              <p className="font-sports text-xs text-amber-100/90">
                Selamat! Anda menaklukkan Neon Harbor dan Kroma District pada kesulitan{' '}
                <strong>{diffMeta.label}</strong>. Semua rekor tersimpan aman.
              </p>
            </div>
          </div>
        )}

        {isRound25Clear && (
          <div className="mb-4 rounded-xl bg-sky-500/15 border border-sky-400/45 p-3.5 flex items-center gap-3">
            <Sparkles className="w-7 h-7 text-sky-300 shrink-0" />
            <div>
              <div className="font-display font-black text-base text-sky-200 uppercase tracking-wider">
                ARENA II TERBUKA: KROMA DISTRICT!
              </div>
              <p className="font-sports text-xs text-slate-200">
                Final Neon Harbor berhasil ditaklukkan! Tur II (Ronde 26–50 • The Skyline Circuit) kini siap dimainkan.
              </p>
            </div>
          </div>
        )}

        {/* Header + Medal Badge */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-4 mb-4 border-b border-white/10">
          <div className="text-center sm:text-left">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded bg-slate-950/75 border border-white/10 text-[10px] font-sports font-bold tracking-widest uppercase mb-1.5">
              <span style={{ color: arena.accentHex }}>
                {arena.name} • R{String(round.roundNumber).padStart(2, '0')}
              </span>
              <span className="text-slate-600">|</span>
              <span style={{ color: diffMeta.accentHex }}>{diffMeta.label}</span>
              {isOvertime && <span className="text-amber-300">• OVERTIME</span>}
            </div>
            <h2 className="font-display font-black text-2xl sm:text-3xl text-white uppercase tracking-wide">
              {evaluation.won ? 'Round Cleared' : 'Round Failed'}
            </h2>
            <p className="font-sports text-xs sm:text-sm text-slate-300">
              {round.name} — vs #{opponent.jerseyNumber} {opponent.name}
            </p>
          </div>

          <div
            className={`shrink-0 rounded-xl border px-4 py-2.5 flex items-center gap-2.5 ${medalUI.classes}`}
          >
            {evaluation.won ? <Trophy className="w-6 h-6" /> : <RotateCcw className="w-6 h-6" />}
            <div>
              <div className="font-sports text-[10px] font-bold uppercase tracking-widest opacity-80">
                Rating Ronde
              </div>
              <div className="font-display font-black text-xl leading-none">{medalUI.label}</div>
            </div>
          </div>
        </div>

        {/* Scoreboard Strip */}
        <div className="grid grid-cols-3 items-center rounded-xl bg-slate-950/70 border border-white/10 p-3 mb-4 text-center">
          <div>
            <div className="font-display font-bold text-xs sm:text-sm text-white">
              #{player.jerseyNumber} {player.shortName}
            </div>
            <div className="font-sports text-[10px] text-slate-400 uppercase">Pemain</div>
          </div>
          <div className="flex items-center justify-center gap-3 font-display font-black text-3xl sm:text-4xl text-white">
            <span className={evaluation.won ? 'text-amber-300' : 'text-slate-200'}>
              {playerStats.score}
            </span>
            <span className="text-slate-600 text-xl">:</span>
            <span className={!evaluation.won ? 'text-amber-300' : 'text-slate-200'}>
              {aiStats.score}
            </span>
          </div>
          <div>
            <div className="font-display font-bold text-xs sm:text-sm text-white">
              #{opponent.jerseyNumber} {opponent.shortName}
            </div>
            <div className="font-sports text-[10px] text-slate-400 uppercase">
              {round.rivalTitle}
            </div>
          </div>
        </div>

        {/* Target Status + Retry Advice */}
        <div
          className={`rounded-xl border p-3 mb-3.5 ${
            evaluation.targetCompleted
              ? 'bg-emerald-950/45 border-emerald-400/35'
              : 'bg-slate-950/70 border-white/10'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="flex items-center gap-1.5 font-sports font-bold text-xs uppercase tracking-wider text-slate-100">
              {evaluation.targetCompleted ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <XCircle className="w-4 h-4 text-slate-400" />
              )}
              <span>Target Ronde (Opsional)</span>
            </span>
            <span
              className={`font-sports text-[11px] font-bold uppercase ${
                evaluation.targetCompleted ? 'text-emerald-300' : 'text-slate-300'
              }`}
            >
              {evaluation.targetProgressText}
            </span>
          </div>
          <p className="font-sports text-xs text-slate-200">{round.target.label}</p>
          {!evaluation.targetCompleted && (
            <p className="font-sports text-[11px] text-amber-200/90 mt-1">
              Tip Ulang: {round.target.retryHint}
            </p>
          )}
        </div>

        {/* Compact Key Stats + XP/Rewards */}
        <div className="grid grid-cols-4 gap-2 mb-4 text-center">
          {[
            { label: '2PT', value: `${playerStats.twoPtMade}/${playerStats.twoPtAtt}` },
            { label: '1PT / Dunk', value: `${playerStats.onePtMade} (${playerStats.dunks}D)` },
            { label: 'Blk / Stl', value: `${playerStats.blocks} / ${playerStats.steals}` },
            { label: 'XP Tur', value: `+${evaluation.xpEarned}` },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg bg-slate-950/60 border border-white/10 py-2 px-1"
            >
              <div className="font-display font-bold text-sm text-white">{stat.value}</div>
              <div className="font-sports text-[10px] text-slate-400 uppercase">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Newly Unlocked Cosmetics / Next Round Preview */}
        {unlockedRewardObjects.length > 0 && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3 mb-4 space-y-1">
            <div className="flex items-center gap-1.5 font-sports text-[11px] font-bold text-amber-200 uppercase tracking-wider">
              <Award className="w-4 h-4" />
              <span>Hadiah Kosmetik Baru Terbuka!</span>
            </div>
            {unlockedRewardObjects.map((rew) => (
              <div key={rew.id} className="font-sports text-xs text-slate-100">
                • <strong>{rew.name}</strong> — {rew.description}
              </div>
            ))}
          </div>
        )}

        {evaluation.won && nextRound && (
          <div className="rounded-xl bg-slate-950/60 border border-white/10 p-2.5 mb-4 flex items-center justify-between gap-2 text-xs font-sports">
            <div className="flex items-center gap-2 min-w-0">
              <Target className="w-4 h-4 text-sky-300 shrink-0" />
              <span className="text-slate-300 truncate">
                Berikutnya:{' '}
                <strong className="text-white">
                  R{String(nextRound.roundNumber).padStart(2, '0')} {nextRound.name}
                </strong>{' '}
                ({CAMPAIGN_ARENAS[nextRound.arenaId].name})
              </span>
            </div>
            <span className="shrink-0 text-[10px] text-emerald-300 font-bold uppercase flex items-center gap-1">
              <Zap className="w-3 h-3" />
              Terbuka
            </span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {evaluation.won && nextRound && (
            <button
              onMouseEnter={() => audioManager.playUIHover()}
              onClick={() => {
                audioManager.playUIConfirm();
                onNextRound(nextRound);
              }}
              className="rounded-xl px-6 py-2.5 bg-slate-100 hover:bg-white text-slate-950 font-display font-black text-sm tracking-wider uppercase flex items-center gap-2 transition-colors shadow-lg"
            >
              <span>NEXT ROUND (R{nextRound.roundNumber})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          <button
            onMouseEnter={() => audioManager.playUIHover()}
            onClick={() => {
              audioManager.playUIConfirm();
              onRetryRound();
            }}
            className={`rounded-xl px-5 py-2.5 font-display font-bold text-sm tracking-wider uppercase flex items-center gap-2 transition-colors ${
              !evaluation.won || isRound50Clear
                ? 'bg-slate-100 hover:bg-white text-slate-950 shadow-lg'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-white/10'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isRound50Clear ? 'REMATCH FINAL' : 'RETRY ROUND'}</span>
          </button>

          <button
            onMouseEnter={() => audioManager.playUIHover()}
            onClick={() => {
              audioManager.playUIHover();
              onBackToTourMap();
            }}
            className="rounded-xl px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-white/10 font-sports font-semibold text-sm tracking-wider uppercase flex items-center gap-2 transition-colors"
          >
            <Map className="w-4 h-4 text-slate-300" />
            <span>TOUR MAP</span>
          </button>

          <button
            onMouseEnter={() => audioManager.playUIHover()}
            onClick={() => {
              audioManager.playUIHover();
              onReturnMainMenu();
            }}
            className="rounded-xl px-4 py-2.5 bg-slate-950/75 hover:bg-slate-800 text-slate-300 border border-white/10 font-sports font-semibold text-sm tracking-wider uppercase flex items-center gap-2 transition-colors"
          >
            <Home className="w-4 h-4 text-slate-400" />
            <span>MAIN MENU</span>
          </button>
        </div>
      </div>
    </div>
  );
};
