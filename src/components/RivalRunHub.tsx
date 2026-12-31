import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Lock,
  MapPin,
  Play,
  RotateCcw,
  Settings2,
  Shield,
  Sparkles,
  Star,
  Target,
  Trophy,
  Volume2,
} from 'lucide-react';
import { NBA_CHARACTERS, type NBACharacterData } from '../data/characters';
import {
  CAMPAIGN_ARENAS,
  CAMPAIGN_COSMETICS,
  CAMPAIGN_DIFFICULTIES,
  getArenaRounds,
  getDifficultyMeta,
  resolveRivalCharacter,
  type CampaignArenaId,
  type CampaignDifficultyId,
  type CampaignMedal,
  type RivalRunRoundConfig,
} from '../data/rivalRunData';
import type {
  AccessibilityPreferences,
  CampaignRunProgress,
  RivalRunSaveData,
} from '../data/rivalRunStorage';
import { audioManager } from '../audio/AudioManager';

export interface RivalRunHubProps {
  saveData: RivalRunSaveData;
  selectedDifficulty: CampaignDifficultyId;
  selectedCharacter: NBACharacterData;
  onSelectDifficulty: (diff: CampaignDifficultyId) => void;
  onSelectCharacter: (char: NBACharacterData) => void;
  onStartFreshRun: (diff: CampaignDifficultyId, char: NBACharacterData) => void;
  onOpenRoundBriefing: (round: RivalRunRoundConfig) => void;
  onEquipBallCosmetic: (cosmeticId: string | null) => void;
  onUpdateAccessibility: (next: AccessibilityPreferences) => void;
  onBackToTitle: () => void;
}

function getMedalBadge(medal: CampaignMedal): {
  label: string;
  className: string;
} {
  if (medal === 'GOLD') {
    return {
      label: 'GOLD',
      className: 'bg-amber-400/20 text-amber-200 border-amber-400/40',
    };
  }
  if (medal === 'SILVER') {
    return {
      label: 'SILVER',
      className: 'bg-slate-200/20 text-slate-100 border-slate-300/40',
    };
  }
  if (medal === 'BRONZE') {
    return {
      label: 'BRONZE',
      className: 'bg-orange-500/20 text-orange-200 border-orange-400/40',
    };
  }
  return {
    label: 'OPEN',
    className: 'bg-sky-500/15 text-sky-200 border-sky-400/35',
  };
}

export const RivalRunHub: React.FC<RivalRunHubProps> = ({
  saveData,
  selectedDifficulty,
  selectedCharacter,
  onSelectDifficulty,
  onSelectCharacter,
  onStartFreshRun,
  onOpenRoundBriefing,
  onEquipBallCosmetic,
  onUpdateAccessibility,
  onBackToTitle,
}) => {
  const activeRun: CampaignRunProgress | undefined = saveData.runs[selectedDifficulty];
  const diffMeta = getDifficultyMeta(selectedDifficulty);

  const [activeArenaTab, setActiveArenaTab] = useState<CampaignArenaId>(() =>
    activeRun && activeRun.kromaUnlocked && activeRun.highestUnlockedRound >= 26
      ? 'kroma-district'
      : 'neon-harbor'
  );
  const [rightPanelTab, setRightPanelTab] = useState<'SETUP' | 'REWARDS' | 'ACCESS'>('SETUP');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const kromaUnlocked = Boolean(activeRun?.kromaUnlocked);
  const highestUnlocked = activeRun?.highestUnlockedRound ?? 1;
  const highestCleared = activeRun?.highestClearedRound ?? 0;

  const arenaRounds = useMemo(() => getArenaRounds(activeArenaTab), [activeArenaTab]);
  const arenaMeta = CAMPAIGN_ARENAS[activeArenaTab];

  const medalCounts = useMemo(() => {
    let gold = 0;
    let silver = 0;
    let bronze = 0;
    if (activeRun) {
      Object.values(activeRun.roundRecords).forEach((rec) => {
        if (rec.bestMedal === 'GOLD') gold++;
        else if (rec.bestMedal === 'SILVER') silver++;
        else if (rec.bestMedal === 'BRONZE') bronze++;
      });
    }
    return { gold, silver, bronze };
  }, [activeRun]);

  const nextPlayableRound = useMemo(() => {
    const allNeon = getArenaRounds('neon-harbor');
    const allKroma = getArenaRounds('kroma-district');
    const all = [...allNeon, ...allKroma];
    return all.find((r) => r.roundNumber === highestUnlocked) ?? all[0];
  }, [highestUnlocked]);

  const handleDifficultySwitch = (diff: CampaignDifficultyId) => {
    audioManager.playUIHover();
    setConfirmResetOpen(false);
    onSelectDifficulty(diff);
    const targetRun = saveData.runs[diff];
    if (!targetRun?.kromaUnlocked && activeArenaTab === 'kroma-district') {
      setActiveArenaTab('neon-harbor');
    }
  };

  return (
    <div className="relative z-10 flex flex-col w-full h-full overflow-hidden select-none">
      {/* Subtle scrim so Clean Urban Twilight 3D court stays softly visible */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(15, 23, 42, 0.86) 0%, rgba(15, 23, 42, 0.72) 55%, rgba(15, 23, 42, 0.90) 100%)',
        }}
      />

      {/* TOP HEADER BAR */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-7 pt-3.5 pb-2.5 border-b border-white/10 bg-slate-950/55 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              audioManager.playUIHover();
              onBackToTitle();
            }}
            className="rounded-lg flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-slate-200 font-sports text-xs font-semibold tracking-wider uppercase transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Main Menu</span>
          </button>

          <div>
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <h1 className="font-display font-black text-base sm:text-xl tracking-wider text-white uppercase">
                NeoStreet Rival Run
              </h1>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 font-sports text-[10px] font-bold tracking-widest text-amber-200 uppercase">
                2 Arenas • 50 Rounds
              </span>
            </div>
            <p className="font-sports text-[11px] text-slate-400 hidden md:block">
              Tur solo 1v1 berjenjang. Difficulty terkunci per run — progres tiap tingkat kesulitan tersimpan terpisah.
            </p>
          </div>
        </div>

        {/* Summary KPI Chips */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="rounded-lg bg-slate-900/80 border border-white/10 px-3 py-1.5 flex items-center gap-2 text-xs font-sports">
            <span className="text-slate-400 uppercase tracking-wider text-[10px]">Progres</span>
            <span className="font-display font-bold text-white">{highestCleared}/50</span>
          </div>
          <div className="rounded-lg bg-slate-900/80 border border-white/10 px-3 py-1.5 flex items-center gap-2 text-xs font-sports">
            <Award className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-amber-200 font-bold">{medalCounts.gold}G</span>
            <span className="text-slate-200 font-bold">{medalCounts.silver}S</span>
            <span className="text-orange-300 font-bold">{medalCounts.bronze}B</span>
          </div>
          {activeRun?.tourCompleted && (
            <div className="rounded-lg bg-amber-500/20 border border-amber-400/40 px-3 py-1.5 flex items-center gap-1.5 text-xs font-sports font-bold text-amber-200 uppercase">
              <Crown className="w-3.5 h-3.5" />
              <span>Circuit Champion</span>
            </div>
          )}
        </div>
      </header>

      {/* MAIN CONTENT GRID */}
      <div className="relative z-10 flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5 p-3.5 sm:p-5 overflow-y-auto lg:overflow-hidden">
        {/* LEFT / CENTER (8 cols): DIFFICULTY SELECTOR + 2-ARENA 50-ROUND TOUR MAP */}
        <div className="lg:col-span-8 flex flex-col min-h-0 gap-3">
          {/* Difficulty Run Selector (Locked per Run; Switching preserves previous runs!) */}
          <div className="grid grid-cols-3 gap-2">
            {CAMPAIGN_DIFFICULTIES.map((diff) => {
              const runForDiff = saveData.runs[diff.id];
              const isSelected = selectedDifficulty === diff.id;
              return (
                <button
                  key={diff.id}
                  onClick={() => handleDifficultySwitch(diff.id)}
                  className={`rounded-xl p-2.5 sm:p-3 text-left transition-all border backdrop-blur-md ${
                    isSelected
                      ? 'bg-slate-800/90 border-white/35 shadow-lg'
                      : 'bg-slate-900/70 border-white/10 hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span
                      className="font-display font-bold text-xs sm:text-sm uppercase tracking-wider"
                      style={{ color: isSelected ? diff.accentHex : '#E2E8F0' }}
                    >
                      {diff.label}
                    </span>
                    <span className="font-sports text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-950/75 border border-white/10 text-slate-300">
                      {runForDiff ? `${runForDiff.highestClearedRound}/50` : 'Baru'}
                    </span>
                  </div>
                  <div className="font-sports text-[11px] font-semibold text-slate-300">
                    {diff.subtitle}
                  </div>
                  <div className="font-sports text-[10px] text-slate-400 truncate mt-0.5 hidden sm:block">
                    {runForDiff?.tourCompleted
                      ? 'Tur Tamat • Bisa Ulang Ronde'
                      : runForDiff
                      ? `Run Aktif: Ronde ${runForDiff.highestUnlockedRound}`
                      : diff.rewardBonusLabel}
                  </div>
                </button>
              );
            })}
          </div>

          {/* 2 Arena Tabs (Neon Harbor 1-25 | Kroma District 26-50) */}
          <div className="grid grid-cols-2 gap-2.5">
            {(['neon-harbor', 'kroma-district'] as CampaignArenaId[]).map((arenaId) => {
              const meta = CAMPAIGN_ARENAS[arenaId];
              const isLockedArena = arenaId === 'kroma-district' && !kromaUnlocked;
              const isActive = activeArenaTab === arenaId;
              const clearedInArena = activeRun
                ? Object.entries(activeRun.roundRecords).filter(([num, rec]) => {
                    const n = Number(num);
                    return n >= meta.roundStart && n <= meta.roundEnd && rec.cleared;
                  }).length
                : 0;

              return (
                <button
                  key={arenaId}
                  onClick={() => {
                    audioManager.playUIHover();
                    setActiveArenaTab(arenaId);
                  }}
                  className={`rounded-xl p-3 text-left border transition-all backdrop-blur-md ${
                    isActive
                      ? 'bg-slate-800/90 border-white/30'
                      : 'bg-slate-900/70 border-white/10 hover:bg-slate-800/75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <div className="flex items-center gap-1.5">
                      {isLockedArena ? (
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <MapPin className="w-3.5 h-3.5" style={{ color: meta.accentHex }} />
                      )}
                      <span className="font-display font-bold text-xs sm:text-sm tracking-wider text-white uppercase">
                        Tur {meta.tourNumber}: {meta.name}
                      </span>
                    </div>
                    <span className="font-sports text-[10px] font-bold px-2 py-0.5 rounded bg-slate-950/75 border border-white/10 text-slate-200">
                      {clearedInArena}/25
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-sports text-slate-400">
                    <span>
                      {meta.subtitle} • R{meta.roundStart}–R{meta.roundEnd}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider" style={{ color: meta.accentHex }}>
                      {isLockedArena ? 'Buka di R25' : meta.eventName}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 25-Node Tour Map Card */}
          <div className="flex-1 min-h-[260px] rounded-2xl bg-slate-900/75 border border-white/10 backdrop-blur-md p-3.5 sm:p-4 flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-white/10">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: arenaMeta.accentHex }}
                  />
                  <h2 className="font-display font-bold text-sm text-white uppercase tracking-wider">
                    {arenaMeta.name} — {arenaMeta.subtitle}
                  </h2>
                </div>
                <p className="font-sports text-[11px] text-slate-400 mt-0.5">
                  {activeArenaTab === 'kroma-district' && !kromaUnlocked
                    ? 'Terkunci: Menangkan Final Neon Harbor (Ronde 25) pada kesulitan ini untuk membuka Kroma District.'
                    : arenaMeta.description}
                </p>
              </div>

              <div className="text-right font-sports text-[10px] text-slate-400">
                <div className="flex items-center gap-1 justify-end text-slate-200 font-semibold">
                  <Sparkles className="w-3 h-3" style={{ color: arenaMeta.accentHex }} />
                  <span>Event: {arenaMeta.eventName}</span>
                </div>
                <div>Klik ronde terbuka untuk Briefing / Ulang</div>
              </div>
            </div>

            {/* 5x5 Node Grid (25 Rounds per Arena) */}
            <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 content-start">
              {arenaRounds.map((round) => {
                const rec = activeRun?.roundRecords[round.roundNumber];
                const isUnlocked =
                  round.roundNumber <= highestUnlocked &&
                  (round.arenaId === 'neon-harbor' || kromaUnlocked);
                const isCleared = Boolean(rec?.cleared);
                const isCurrentNext = isUnlocked && round.roundNumber === highestUnlocked;
                const rivalChar = resolveRivalCharacter(round, selectedCharacter.id);
                const badge = getMedalBadge(rec?.bestMedal ?? 'NONE');

                return (
                  <button
                    key={round.id}
                    disabled={!isUnlocked}
                    onClick={() => {
                      audioManager.playUIConfirm();
                      onOpenRoundBriefing(round);
                    }}
                    className={`group relative rounded-xl p-2.5 text-left border transition-all flex flex-col justify-between min-h-[96px] ${
                      !isUnlocked
                        ? 'bg-slate-950/50 border-white/5 opacity-55 cursor-not-allowed'
                        : isCurrentNext
                        ? 'bg-slate-800/95 border-amber-400/70 shadow-md hover:bg-slate-800'
                        : isCleared
                        ? 'bg-slate-900/90 border-emerald-400/25 hover:border-white/30 hover:bg-slate-800/85'
                        : 'bg-slate-900/80 border-white/15 hover:border-white/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display font-black text-xs text-white">
                        R{String(round.roundNumber).padStart(2, '0')}
                      </span>
                      {!isUnlocked ? (
                        <Lock className="w-3 h-3 text-slate-500" />
                      ) : round.isArenaFinal ? (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-sports text-[9px] font-bold uppercase">
                          <Crown className="w-2.5 h-2.5" />
                          FINAL
                        </span>
                      ) : round.isFeaturedRival ? (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-200 font-sports text-[9px] font-bold uppercase">
                          <Star className="w-2.5 h-2.5" />
                          ACE
                        </span>
                      ) : isCleared ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                      )}
                    </div>

                    <div className="my-1">
                      <div className="font-sports font-bold text-[11px] text-slate-100 leading-tight line-clamp-1">
                        {round.name}
                      </div>
                      <div className="font-sports text-[10px] text-slate-400 leading-tight line-clamp-1">
                        vs {rivalChar.shortName}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1 mt-auto pt-1 border-t border-white/5">
                      {isUnlocked ? (
                        <span
                          className={`px-1.5 py-0.5 rounded border font-sports text-[9px] font-bold uppercase ${badge.className}`}
                        >
                          {isCleared ? badge.label : 'PLAY'}
                        </span>
                      ) : (
                        <span className="font-sports text-[9px] text-slate-500 uppercase">
                          Terkunci
                        </span>
                      )}

                      {round.arenaEvent && (
                        <span
                          className="font-sports text-[9px] font-semibold uppercase"
                          style={{ color: arenaMeta.accentHex }}
                          title={round.arenaEvent.label}
                        >
                          ⚡Event
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (4 cols): CHARACTER SELECT + RUN SUMMARY / REWARDS / ACCESSIBILITY */}
        <div className="lg:col-span-4 rounded-2xl bg-slate-900/75 border border-white/10 backdrop-blur-md p-3.5 sm:p-4 flex flex-col min-h-0 overflow-hidden">
          {/* Sub-Tabs */}
          <div className="grid grid-cols-3 gap-1.5 mb-3">
            {[
              { id: 'SETUP' as const, label: 'Run & Atlet', icon: Play },
              { id: 'REWARDS' as const, label: 'Hadiah', icon: Award },
              { id: 'ACCESS' as const, label: 'Aksesibilitas', icon: Settings2 },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    audioManager.playUIHover();
                    setRightPanelTab(tab.id);
                  }}
                  className={`rounded-lg py-1.5 px-2 font-sports text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 border transition-colors ${
                    rightPanelTab === tab.id
                      ? 'bg-slate-100 text-slate-950 border-white'
                      : 'bg-slate-950/60 text-slate-300 border-white/10 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {rightPanelTab === 'SETUP' && (
            <div className="flex-1 overflow-y-auto space-y-3 pr-0.5">
              {/* Locked Difficulty Info Card */}
              <div className="rounded-xl bg-slate-950/65 border border-white/10 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-sports text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                    Kesulitan Run ({diffMeta.label})
                  </span>
                  <span
                    className="font-sports text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 border border-white/10 uppercase"
                    style={{ color: diffMeta.accentHex }}
                  >
                    {diffMeta.subtitle}
                  </span>
                </div>
                <p className="font-sports text-[11px] text-slate-300 leading-relaxed">
                  {diffMeta.aiDescription}
                </p>
                {activeRun && (
                  <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-white/10 text-center">
                    <div className="rounded bg-slate-900/70 py-1">
                      <div className="font-display font-bold text-xs text-white">
                        {activeRun.bestWinStreak}
                      </div>
                      <div className="font-sports text-[9px] text-slate-400 uppercase">Streak</div>
                    </div>
                    <div className="rounded bg-slate-900/70 py-1">
                      <div className="font-display font-bold text-xs text-white">
                        {activeRun.totalPoints}
                      </div>
                      <div className="font-sports text-[9px] text-slate-400 uppercase">Poin</div>
                    </div>
                    <div className="rounded bg-slate-900/70 py-1">
                      <div className="font-display font-bold text-xs text-white">
                        {activeRun.totalBlocks}
                      </div>
                      <div className="font-sports text-[9px] text-slate-400 uppercase">Blocks</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Player Character Selection (Uses existing 6 NBA 3D Roster) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-sports text-[11px] font-bold tracking-wider text-slate-300 uppercase">
                    Pilih Karakter Pemain
                  </span>
                  <span className="font-sports text-[10px] text-slate-400">
                    #{selectedCharacter.jerseyNumber} {selectedCharacter.shortName}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {NBA_CHARACTERS.map((char) => {
                    const isPicked = char.id === selectedCharacter.id;
                    return (
                      <button
                        key={char.id}
                        onClick={() => {
                          audioManager.playThemeSwitch();
                          onSelectCharacter(char);
                        }}
                        className={`rounded-lg p-2 text-left border transition-all flex items-center gap-2 ${
                          isPicked
                            ? 'bg-slate-800 border-white/40'
                            : 'bg-slate-950/55 border-white/10 hover:bg-slate-800/60'
                        }`}
                      >
                        <span
                          className="w-7 h-7 rounded-md shrink-0 flex items-center justify-center font-display font-bold text-[11px] text-white border border-white/15"
                          style={{ backgroundColor: char.visuals.primaryHex }}
                        >
                          #{char.jerseyNumber}
                        </span>
                        <div className="min-w-0">
                          <div className="font-sports font-bold text-[11px] text-slate-100 truncate">
                            {char.shortName}
                          </div>
                          <div className="font-sports text-[9px] text-slate-400 truncate">
                            {char.archetype}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Next Objective Quick Preview */}
              <div className="rounded-xl bg-slate-950/65 border border-white/10 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-sports uppercase tracking-wider text-amber-300 font-bold">
                  <span className="flex items-center gap-1">
                    <Target className="w-3.5 h-3.5" />
                    Ronde Berikutnya: R{String(nextPlayableRound.roundNumber).padStart(2, '0')}
                  </span>
                  <span>{CAMPAIGN_ARENAS[nextPlayableRound.arenaId].name}</span>
                </div>
                <div className="font-display font-bold text-sm text-white">
                  {nextPlayableRound.name}
                </div>
                <div className="font-sports text-[11px] text-slate-300">
                  Target Opsional: {nextPlayableRound.target.label}
                </div>
              </div>

              {/* Primary Start / Continue CTA */}
              <div className="space-y-2 pt-1">
                <button
                  onClick={() => {
                    audioManager.playUIConfirm();
                    if (!activeRun) {
                      onStartFreshRun(selectedDifficulty, selectedCharacter);
                    }
                    onOpenRoundBriefing(nextPlayableRound);
                  }}
                  className="w-full rounded-xl py-3 px-4 bg-slate-100 hover:bg-white text-slate-950 font-display font-black text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition-colors shadow-lg"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  <span>
                    {activeRun
                      ? activeRun.tourCompleted
                        ? `Mainkan Ronde ${nextPlayableRound.roundNumber}`
                        : `Lanjutkan Ronde ${nextPlayableRound.roundNumber}`
                      : `Mulai Run (${diffMeta.label})`}
                  </span>
                </button>

                {activeRun && !confirmResetOpen && (
                  <button
                    onClick={() => {
                      audioManager.playUIHover();
                      setConfirmResetOpen(true);
                    }}
                    className="w-full rounded-lg py-2 px-3 bg-slate-950/70 hover:bg-slate-800 border border-white/10 text-slate-400 hover:text-slate-200 font-sports text-[11px] font-semibold tracking-wider uppercase flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Mulai Run Baru ({diffMeta.label})</span>
                  </button>
                )}

                {activeRun && confirmResetOpen && (
                  <div className="rounded-lg bg-rose-950/60 border border-rose-400/35 p-2.5 space-y-2">
                    <p className="font-sports text-[11px] text-rose-200">
                      Reset progres run <strong>{diffMeta.label}</strong> ke Ronde 1? Progres kesulitan lain &amp; kosmetik tetap aman.
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          audioManager.playUIConfirm();
                          onStartFreshRun(selectedDifficulty, selectedCharacter);
                          setActiveArenaTab('neon-harbor');
                          setConfirmResetOpen(false);
                        }}
                        className="flex-1 rounded-md py-1.5 bg-rose-500 hover:bg-rose-400 text-white font-sports text-[11px] font-bold uppercase"
                      >
                        Ya, Reset Run Ini
                      </button>
                      <button
                        onClick={() => setConfirmResetOpen(false)}
                        className="flex-1 rounded-md py-1.5 bg-slate-800 text-slate-200 font-sports text-[11px] font-semibold uppercase"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {rightPanelTab === 'REWARDS' && (
            <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
              <div className="rounded-lg bg-slate-950/65 border border-white/10 p-2.5 flex items-center justify-between text-xs font-sports">
                <div>
                  <div className="text-slate-400 text-[10px] uppercase">XP &amp; Token Kosmetik</div>
                  <div className="text-white font-bold">
                    {activeRun?.totalXp ?? 0} XP • {activeRun?.cosmeticTokens ?? 0} Token
                  </div>
                </div>
                <span className="text-[10px] text-emerald-300 font-semibold uppercase">
                  100% Kosmetik (Adil)
                </span>
              </div>

              {saveData.equippedBallCosmeticId && (
                <button
                  onClick={() => {
                    audioManager.playUIHover();
                    onEquipBallCosmetic(null);
                  }}
                  className="w-full rounded-lg py-1.5 px-3 bg-slate-800/80 border border-white/10 text-slate-200 font-sports text-[11px] font-semibold uppercase"
                >
                  Gunakan Aksen Bola Default
                </button>
              )}

              {CAMPAIGN_COSMETICS.map((item) => {
                const unlocked = saveData.unlockedCosmetics.includes(item.id);
                const isBall = item.category === 'BALL_THEME';
                const isEquipped = saveData.equippedBallCosmeticId === item.id;

                return (
                  <div
                    key={item.id}
                    className={`rounded-xl p-2.5 border ${
                      unlocked
                        ? 'bg-slate-950/75 border-white/15'
                        : 'bg-slate-950/40 border-white/5 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border border-white/25"
                          style={{ backgroundColor: item.accentHex ?? '#94A3B8' }}
                        />
                        <span className="font-sports font-bold text-xs text-slate-100 truncate">
                          {item.name}
                        </span>
                      </div>
                      {unlocked ? (
                        isBall ? (
                          <button
                            onClick={() => {
                              audioManager.playUIConfirm();
                              onEquipBallCosmetic(isEquipped ? null : item.id);
                            }}
                            className={`px-2 py-0.5 rounded font-sports text-[10px] font-bold uppercase ${
                              isEquipped
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-slate-100 text-slate-950 hover:bg-white'
                            }`}
                          >
                            {isEquipped ? 'Dipakai' : 'Pakai'}
                          </button>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-sports text-[10px] font-bold uppercase">
                            Terbuka
                          </span>
                        )
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      )}
                    </div>
                    <p className="font-sports text-[10px] text-slate-400 mt-1">
                      {unlocked ? item.description : item.unlockRequirementLabel}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {rightPanelTab === 'ACCESS' && (
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-0.5">
              <p className="font-sports text-[11px] text-slate-400">
                Pengaturan kenyamanan visual &amp; audio disimpan otomatis dan berlaku di seluruh pertandingan.
              </p>

              <button
                onClick={() => {
                  audioManager.playUIHover();
                  onUpdateAccessibility({
                    ...saveData.accessibility,
                    reduceCameraShake: !saveData.accessibility.reduceCameraShake,
                  });
                }}
                className="w-full rounded-xl p-3 bg-slate-950/65 hover:bg-slate-800/75 border border-white/10 flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-2.5">
                  <Shield className="w-4 h-4 text-sky-300" />
                  <div>
                    <div className="font-sports font-bold text-xs text-white">
                      Kurangi Camera Shake
                    </div>
                    <div className="font-sports text-[10px] text-slate-400">
                      Meredam getaran kamera saat Dunk, Block, &amp; Guard Break.
                    </div>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded font-sports text-[10px] font-bold uppercase ${
                    saveData.accessibility.reduceCameraShake
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {saveData.accessibility.reduceCameraShake ? 'AKTIF' : 'OFF'}
                </span>
              </button>

              <button
                onClick={() => {
                  audioManager.playUIHover();
                  onUpdateAccessibility({
                    ...saveData.accessibility,
                    reduceFlashEffects: !saveData.accessibility.reduceFlashEffects,
                  });
                }}
                className="w-full rounded-xl p-3 bg-slate-950/65 hover:bg-slate-800/75 border border-white/10 flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-2.5">
                  <Flame className="w-4 h-4 text-amber-300" />
                  <div>
                    <div className="font-sports font-bold text-xs text-white">
                      Kurangi Efek Kilat &amp; Pulsa
                    </div>
                    <div className="font-sports text-[10px] text-slate-400">
                      Menurunkan intensitas partikel &amp; denyut zona event arena.
                    </div>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded font-sports text-[10px] font-bold uppercase ${
                    saveData.accessibility.reduceFlashEffects
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {saveData.accessibility.reduceFlashEffects ? 'AKTIF' : 'OFF'}
                </span>
              </button>

              <div className="rounded-xl p-3 bg-slate-950/65 border border-white/10 space-y-2">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-slate-300" />
                  <span className="font-sports font-bold text-xs text-white">
                    Intensitas Audio
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: 'Rendah (35%)', value: 0.35 },
                    { label: 'Sedang (65%)', value: 0.65 },
                    { label: 'Penuh (100%)', value: 1.0 },
                  ].map((opt) => {
                    const active =
                      Math.abs(saveData.accessibility.audioIntensity - opt.value) < 0.05;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => {
                          onUpdateAccessibility({
                            ...saveData.accessibility,
                            audioIntensity: opt.value,
                          });
                          audioManager.playUIHover();
                        }}
                        className={`rounded-lg py-1.5 font-sports text-[10px] font-bold uppercase border ${
                          active
                            ? 'bg-slate-100 text-slate-950 border-white'
                            : 'bg-slate-900 text-slate-300 border-white/10 hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
