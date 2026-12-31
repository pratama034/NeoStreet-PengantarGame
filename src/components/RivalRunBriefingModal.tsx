import React from 'react';
import {
  ArrowLeft,
  Crown,
  Info,
  Play,
  Shield,
  Sparkles,
  Star,
  Target,
  Zap,
} from 'lucide-react';
import type { NBACharacterData } from '../data/characters';
import {
  CAMPAIGN_ARENAS,
  getDifficultyMeta,
  type CampaignDifficultyId,
  type RivalRunRoundConfig,
} from '../data/rivalRunData';
import type { RoundRecord } from '../data/rivalRunStorage';
import { audioManager } from '../audio/AudioManager';

export interface RivalRunBriefingModalProps {
  isOpen: boolean;
  round: RivalRunRoundConfig | null;
  playerCharacter: NBACharacterData;
  rivalCharacter: NBACharacterData;
  difficulty: CampaignDifficultyId;
  existingRecord?: RoundRecord;
  onStartRound: () => void;
  onClose: () => void;
}

export const RivalRunBriefingModal: React.FC<RivalRunBriefingModalProps> = ({
  isOpen,
  round,
  playerCharacter,
  rivalCharacter,
  difficulty,
  existingRecord,
  onStartRound,
  onClose,
}) => {
  if (!isOpen || !round) return null;

  const arena = CAMPAIGN_ARENAS[round.arenaId];
  const diffMeta = getDifficultyMeta(difficulty);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-3 sm:p-5 select-none overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900/92 backdrop-blur-xl border border-white/15 p-5 sm:p-6 shadow-2xl my-auto">
        {/* Header Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 mb-4 border-b border-white/10">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="px-2.5 py-1 rounded-md bg-slate-950/80 border border-white/15 font-display font-bold text-xs uppercase tracking-wider"
              style={{ color: arena.accentHex }}
            >
              {arena.name} • R{String(round.roundNumber).padStart(2, '0')}/50
            </span>

            {round.isArenaFinal && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200 font-sports font-bold text-[11px] uppercase tracking-wider">
                <Crown className="w-3.5 h-3.5" />
                {round.roundNumber === 50 ? 'GRAND FINAL TUR' : 'FINAL ARENA I'}
              </span>
            )}

            {round.isFeaturedRival && !round.isArenaFinal && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-200 font-sports font-bold text-[11px] uppercase tracking-wider">
                <Star className="w-3.5 h-3.5" />
                Rival Unggulan
              </span>
            )}
          </div>

          <span
            className="px-2.5 py-1 rounded-md bg-slate-950/80 border border-white/10 font-sports font-bold text-[11px] uppercase tracking-wider"
            style={{ color: diffMeta.accentHex }}
          >
            {diffMeta.label} • {diffMeta.subtitle}
          </span>
        </div>

        {/* Round Title & Matchup Strip */}
        <div className="mb-4">
          <h2 className="font-display font-black text-2xl sm:text-3xl text-white uppercase tracking-wide">
            {round.name}
          </h2>
          <p className="font-sports text-xs sm:text-sm text-slate-300 mt-0.5">
            Fokus Ronde: <span className="text-slate-100 font-semibold">{round.focus}</span>
          </p>
        </div>

        {/* VS Matchup Card */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <div className="rounded-xl bg-slate-950/70 border border-white/10 p-3 flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-lg shrink-0 flex items-center justify-center font-display font-black text-sm text-white border border-white/20"
              style={{ backgroundColor: playerCharacter.visuals.primaryHex }}
            >
              #{playerCharacter.jerseyNumber}
            </div>
            <div className="min-w-0">
              <div className="font-sports text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Pemain (Anda)
              </div>
              <div className="font-display font-bold text-sm text-white truncate">
                {playerCharacter.name}
              </div>
              <div className="font-sports text-[11px] text-slate-400 truncate">
                {playerCharacter.archetype}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950/70 border border-white/10 p-3 flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-lg shrink-0 flex items-center justify-center font-display font-black text-sm text-white border border-white/20"
              style={{ backgroundColor: rivalCharacter.visuals.primaryHex }}
            >
              #{rivalCharacter.jerseyNumber}
            </div>
            <div className="min-w-0">
              <div className="font-sports text-[10px] font-bold uppercase tracking-widest text-amber-300">
                Rival • {round.rivalStyle} ({round.rivalTitle})
              </div>
              <div className="font-display font-bold text-sm text-white truncate">
                {rivalCharacter.name}
              </div>
              <div className="font-sports text-[11px] text-slate-400 truncate">
                2PT {rivalCharacter.stats.twoPointArc} • Paint {rivalCharacter.stats.paintDunk} • Def{' '}
                {rivalCharacter.stats.defense}
              </div>
            </div>
          </div>
        </div>

        {/* Optional Target + Arena Event + Tactical Tip */}
        <div className="space-y-2.5 mb-5">
          <div className="rounded-xl bg-slate-950/75 border border-emerald-400/25 p-3 flex items-start gap-3">
            <Target className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-sports font-bold text-xs text-emerald-300 uppercase tracking-wider">
                  Target Ronde (Opsional untuk Medali Silver/Gold)
                </span>
              </div>
              <p className="font-sports text-xs sm:text-sm text-slate-100 mt-0.5">
                {round.target.label}
              </p>
              <p className="font-sports text-[11px] text-slate-400 mt-0.5">
                Syarat lanjut tetap menang duel 1v1 (2 menit). Target membuka medali lebih tinggi &amp; token kosmetik.
              </p>
            </div>
          </div>

          {round.arenaEvent ? (
            <div className="rounded-xl bg-slate-950/75 border border-sky-400/30 p-3 flex items-start gap-3">
              <Sparkles className="w-4 h-4 shrink-0 mt-0.5" style={{ color: arena.accentHex }} />
              <div>
                <div className="font-sports font-bold text-xs uppercase tracking-wider" style={{ color: arena.accentHex }}>
                  Event Arena: {round.arenaEvent.label}
                </div>
                <p className="font-sports text-xs text-slate-200 mt-0.5">
                  {round.arenaEvent.description}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-slate-950/55 border border-white/10 p-2.5 flex items-center gap-2.5 text-xs font-sports text-slate-400">
              <Shield className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Aturan standar: Duel murni 2 menit (Paint +1 PT • Luar Arc +2 PT).</span>
            </div>
          )}

          <div className="rounded-xl bg-slate-800/60 border border-white/10 p-3 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <p className="font-sports text-xs text-slate-200 leading-relaxed">
              <strong className="text-amber-200 uppercase tracking-wider mr-1">Tip Taktis:</strong>
              {round.briefingTip}
            </p>
          </div>

          {existingRecord?.cleared && (
            <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-950/60 border border-white/10 text-[11px] font-sports text-slate-300">
              <span>Rekor Terbaik Ronde Ini:</span>
              <span className="font-bold text-amber-200 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                Medali {existingRecord.bestMedal} • {existingRecord.wins}/{existingRecord.attempts} Menang
              </span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            onClick={() => {
              audioManager.playUIHover();
              onClose();
            }}
            className="rounded-xl px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 font-sports font-semibold text-sm tracking-wider uppercase flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Peta</span>
          </button>

          <button
            onMouseEnter={() => audioManager.playUIHover()}
            onClick={() => {
              audioManager.playUIConfirm();
              onStartRound();
            }}
            className="rounded-xl px-7 py-2.5 bg-slate-100 hover:bg-white text-slate-950 font-display font-black text-sm tracking-wider uppercase flex items-center gap-2 transition-colors shadow-lg"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>START ROUND</span>
          </button>
        </div>
      </div>
    </div>
  );
};
