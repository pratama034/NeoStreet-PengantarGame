import React from 'react';
import { Award, Home, RotateCcw, Trophy, Users, Zap } from 'lucide-react';
import type { NBACharacterData } from '../data/characters';
import type { FighterBoxStats } from '../engine/GameEngine';
import type { MatchActorId } from '../engine/BallPhysics';
import { audioManager } from '../audio/AudioManager';

export interface BoxScoreModalProps {
  isOpen: boolean;
  winner: MatchActorId | null;
  isOvertime: boolean;
  player: NBACharacterData;
  opponent: NBACharacterData;
  playerStats: FighterBoxStats;
  aiStats: FighterBoxStats;
  onRematch: () => void;
  onChangeCharacter: () => void;
  onReturnMainMenu: () => void;
}

type PerformanceGrade = 'S' | 'A' | 'B' | 'C';

function evaluatePerformanceGrade(
  playerWon: boolean,
  p: FighterBoxStats,
  a: FighterBoxStats
): { grade: PerformanceGrade; title: string; badgeClass: string } {
  const totalAtt = p.onePtAtt + p.twoPtAtt;
  const totalMade = p.onePtMade + p.twoPtMade;
  const fgRatio = totalAtt > 0 ? totalMade / totalAtt : 0;
  const diff = p.score - a.score;
  const brawlerHighlights = p.dunks + p.steals + p.blocks + p.guardBreaks;

  const ratingScore =
    (playerWon ? 36 : 10) +
    Math.max(-12, diff * 4.5) +
    p.score * 2.8 +
    fgRatio * 20 +
    brawlerHighlights * 4.5;

  if (playerWon && ratingScore >= 78) {
    return {
      grade: 'S',
      title: 'Street Legend',
      badgeClass: 'text-amber-300 border-amber-400/40',
    };
  }
  if (ratingScore >= 56) {
    return {
      grade: 'A',
      title: 'All-Star',
      badgeClass: 'text-emerald-300 border-emerald-400/40',
    };
  }
  if (ratingScore >= 36) {
    return {
      grade: 'B',
      title: 'Contender',
      badgeClass: 'text-sky-300 border-sky-400/40',
    };
  }
  return {
    grade: 'C',
    title: 'Challenger',
    badgeClass: 'text-slate-300 border-white/15',
  };
}

function formatMadeAtt(made: number, att: number): string {
  const pct = att > 0 ? Math.round((made / att) * 100) : 0;
  return `${made} / ${att} (${pct}%)`;
}

export const BoxScoreModal: React.FC<BoxScoreModalProps> = ({
  isOpen,
  winner,
  isOvertime,
  player,
  opponent,
  playerStats,
  aiStats,
  onRematch,
  onChangeCharacter,
  onReturnMainMenu,
}) => {
  if (!isOpen) return null;

  const playerWon = winner === 'player';
  const perf = evaluatePerformanceGrade(playerWon, playerStats, aiStats);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-3 sm:p-5 select-none overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-white/10 p-5 sm:p-7 shadow-2xl my-auto">
        {/* Outcome Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-5 border-b border-white/10 pb-4">
          <div className="text-center sm:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-slate-950/70 border border-white/10 text-[11px] font-sports font-semibold tracking-[0.18em] text-amber-300 uppercase mb-1.5">
              {isOvertime ? (
                <>
                  <Zap className="w-3.5 h-3.5" />
                  <span>Sudden Death Overtime</span>
                </>
              ) : (
                <>
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Final Box Score</span>
                </>
              )}
            </div>

            <h2 className="font-display font-black text-2xl sm:text-3xl tracking-wide uppercase text-white">
              {playerWon ? 'Victory' : 'Match Complete'}
            </h2>
            <p className="font-sports text-xs sm:text-sm text-slate-300 mt-0.5">
              {playerWon
                ? `${player.name} (#${player.jerseyNumber}) memenangkan pertandingan.`
                : `${opponent.name} (#${opponent.jerseyNumber}) unggul skor akhir.`}
            </p>
          </div>

          {/* Clean Performance Rank Badge */}
          <div
            className={`shrink-0 rounded-xl bg-slate-950/75 border px-4 py-2.5 flex items-center gap-3 ${perf.badgeClass}`}
          >
            <div className="font-display font-black text-4xl leading-none">{perf.grade}</div>
            <div className="text-left">
              <div className="flex items-center gap-1 text-[10px] font-sports font-semibold tracking-wider text-slate-400 uppercase">
                <Award className="w-3 h-3" />
                Rank
              </div>
              <div className="font-sports font-bold text-xs tracking-wider uppercase">
                {perf.title}
              </div>
            </div>
          </div>
        </div>

        {/* Final Score Strip */}
        <div className="grid grid-cols-3 items-center rounded-xl bg-slate-950/65 border border-white/10 p-3.5 mb-4 text-center">
          <div>
            <div className="font-display font-bold text-sm sm:text-base text-slate-100">
              #{player.jerseyNumber} {player.shortName}
            </div>
            <div className="font-sports text-xs font-medium text-slate-400 uppercase">
              Player 1
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 font-display font-black text-4xl sm:text-5xl text-white">
            <span className={playerWon ? 'text-amber-300' : 'text-slate-100'}>
              {playerStats.score}
            </span>
            <span className="text-slate-600 text-2xl">:</span>
            <span className={!playerWon ? 'text-amber-300' : 'text-slate-100'}>
              {aiStats.score}
            </span>
          </div>

          <div>
            <div className="font-display font-bold text-sm sm:text-base text-slate-100">
              #{opponent.jerseyNumber} {opponent.shortName}
            </div>
            <div className="font-sports text-xs font-medium text-slate-400 uppercase">
              CPU Rival
            </div>
          </div>
        </div>

        {/* Box Score Table */}
        <div className="space-y-1.5 text-xs sm:text-sm font-sports mb-6">
          {[
            [String(playerStats.score), 'Total Points', String(aiStats.score)],
            [
              formatMadeAtt(playerStats.twoPtMade, playerStats.twoPtAtt),
              '2PT Made / Att (+2 Arc)',
              formatMadeAtt(aiStats.twoPtMade, aiStats.twoPtAtt),
            ],
            [
              formatMadeAtt(playerStats.onePtMade, playerStats.onePtAtt),
              '1PT Made / Att (+1 Paint)',
              formatMadeAtt(aiStats.onePtMade, aiStats.onePtAtt),
            ],
            [String(playerStats.dunks), 'Dunks', String(aiStats.dunks)],
            [String(playerStats.steals), 'Steals', String(aiStats.steals)],
            [String(playerStats.blocks), 'Blocks', String(aiStats.blocks)],
            [String(playerStats.guardBreaks), 'Guard Breaks', String(aiStats.guardBreaks)],
          ].map(([pVal, label, aVal], idx) => (
            <div
              key={label}
              className={`grid grid-cols-3 items-center py-1.5 px-3 rounded-lg border ${
                idx === 0
                  ? 'bg-slate-800/80 border-white/15'
                  : 'bg-slate-950/45 border-white/5'
              }`}
            >
              <span className="font-display font-bold text-slate-100 text-left">{pVal}</span>
              <span className="text-slate-400 font-semibold tracking-wider uppercase text-center text-[11px]">
                {label}
              </span>
              <span className="font-display font-bold text-slate-100 text-right">{aVal}</span>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            onMouseEnter={() => audioManager.playUIHover()}
            onClick={() => {
              audioManager.playUIConfirm();
              onRematch();
            }}
            className="rounded-xl px-6 py-2.5 bg-slate-100 hover:bg-white text-slate-950 font-display font-bold text-sm tracking-wider uppercase transition-colors flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>REMATCH</span>
          </button>

          <button
            onMouseEnter={() => audioManager.playUIHover()}
            onClick={() => {
              audioManager.playUIHover();
              onChangeCharacter();
            }}
            className="rounded-xl px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-white/10 font-sports font-semibold text-sm tracking-wider uppercase transition-colors flex items-center gap-2"
          >
            <Users className="w-4 h-4 text-slate-300" />
            <span>GANTI KARAKTER</span>
          </button>

          <button
            onMouseEnter={() => audioManager.playUIHover()}
            onClick={() => {
              audioManager.playUIHover();
              onReturnMainMenu();
            }}
            className="rounded-xl px-5 py-2.5 bg-slate-950/75 hover:bg-slate-800 text-slate-300 border border-white/10 font-sports font-semibold text-sm tracking-wider uppercase transition-colors flex items-center gap-2"
          >
            <Home className="w-4 h-4 text-slate-400" />
            <span>MAIN MENU</span>
          </button>
        </div>
      </div>
    </div>
  );
};
