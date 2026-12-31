import { NBA_CHARACTERS } from './characters';
import {
  isBetterMedal,
  type CampaignDifficultyId,
  type CampaignMedal,
  type MatchRoundMetrics,
  type RivalRunRoundConfig,
  type RoundEvaluationSummary,
} from './rivalRunData';

export const RIVAL_RUN_STORAGE_KEY = 'neostreet_rival_run_save_v1';
export const RIVAL_RUN_SCHEMA_VERSION = 1;

export interface RoundRecord {
  cleared: boolean;
  bestMedal: CampaignMedal;
  bestMargin: number;
  attempts: number;
  wins: number;
  targetCompleted: boolean;
}

export interface CampaignRunProgress {
  difficulty: CampaignDifficultyId; // Locked per run
  playerCharacterId: string;
  highestUnlockedRound: number; // 1..50
  highestClearedRound: number; // 0..50
  tourCompleted: boolean;
  kromaUnlocked: boolean;
  currentWinStreak: number;
  bestWinStreak: number;
  totalPoints: number;
  totalBlocks: number;
  totalSteals: number;
  totalRebounds: number;
  totalXp: number;
  cosmeticTokens: number;
  roundRecords: Record<number, RoundRecord>;
  updatedAt: number;
}

export interface AccessibilityPreferences {
  reduceCameraShake: boolean;
  reduceFlashEffects: boolean;
  audioIntensity: number; // 1.0 | 0.65 | 0.35
}

export interface RivalRunSaveData {
  schemaVersion: number;
  activeDifficulty: CampaignDifficultyId;
  runs: Partial<Record<CampaignDifficultyId, CampaignRunProgress>>;
  unlockedCosmetics: string[];
  equippedBallCosmeticId: string | null;
  accessibility: AccessibilityPreferences;
}

const VALID_DIFFICULTIES: CampaignDifficultyId[] = ['easy', 'normal', 'hard'];
const VALID_MEDALS: CampaignMedal[] = ['NONE', 'BRONZE', 'SILVER', 'GOLD'];

export function createDefaultAccessibility(): AccessibilityPreferences {
  return {
    reduceCameraShake: false,
    reduceFlashEffects: false,
    audioIntensity: 1.0,
  };
}

export function createDefaultSaveData(): RivalRunSaveData {
  return {
    schemaVersion: RIVAL_RUN_SCHEMA_VERSION,
    activeDifficulty: 'normal',
    runs: {},
    unlockedCosmetics: [],
    equippedBallCosmeticId: null,
    accessibility: createDefaultAccessibility(),
  };
}

export function createFreshRun(
  difficulty: CampaignDifficultyId,
  playerCharacterId: string
): CampaignRunProgress {
  const validChar = NBA_CHARACTERS.some((c) => c.id === playerCharacterId)
    ? playerCharacterId
    : NBA_CHARACTERS[0].id;

  return {
    difficulty,
    playerCharacterId: validChar,
    highestUnlockedRound: 1,
    highestClearedRound: 0,
    tourCompleted: false,
    kromaUnlocked: false,
    currentWinStreak: 0,
    bestWinStreak: 0,
    totalPoints: 0,
    totalBlocks: 0,
    totalSteals: 0,
    totalRebounds: 0,
    totalXp: 0,
    cosmeticTokens: 0,
    roundRecords: {},
    updatedAt: Date.now(),
  };
}

function sanitizeRoundRecord(raw: unknown): RoundRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<RoundRecord>;
  const bestMedal = VALID_MEDALS.includes(r.bestMedal as CampaignMedal)
    ? (r.bestMedal as CampaignMedal)
    : 'NONE';

  return {
    cleared: Boolean(r.cleared),
    bestMedal,
    bestMargin: typeof r.bestMargin === 'number' && Number.isFinite(r.bestMargin) ? r.bestMargin : 0,
    attempts: typeof r.attempts === 'number' && r.attempts >= 0 ? Math.floor(r.attempts) : 0,
    wins: typeof r.wins === 'number' && r.wins >= 0 ? Math.floor(r.wins) : 0,
    targetCompleted: Boolean(r.targetCompleted),
  };
}

function sanitizeRunProgress(
  difficulty: CampaignDifficultyId,
  raw: unknown
): CampaignRunProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<CampaignRunProgress>;
  const validChar =
    typeof obj.playerCharacterId === 'string' &&
    NBA_CHARACTERS.some((c) => c.id === obj.playerCharacterId)
      ? obj.playerCharacterId
      : NBA_CHARACTERS[0].id;

  const cleanRecords: Record<number, RoundRecord> = {};
  let maxClearedFromRecords = 0;

  if (obj.roundRecords && typeof obj.roundRecords === 'object') {
    for (const [k, v] of Object.entries(obj.roundRecords)) {
      const num = Number(k);
      if (Number.isInteger(num) && num >= 1 && num <= 50) {
        const rec = sanitizeRoundRecord(v);
        if (rec) {
          cleanRecords[num] = rec;
          if (rec.cleared && num > maxClearedFromRecords) {
            maxClearedFromRecords = num;
          }
        }
      }
    }
  }

  const highestCleared = Math.max(
    maxClearedFromRecords,
    typeof obj.highestClearedRound === 'number' && Number.isFinite(obj.highestClearedRound)
      ? Math.min(50, Math.max(0, Math.floor(obj.highestClearedRound)))
      : 0
  );
  const highestUnlocked = Math.min(
    50,
    Math.max(
      1,
      highestCleared + 1,
      typeof obj.highestUnlockedRound === 'number' && Number.isFinite(obj.highestUnlockedRound)
        ? Math.floor(obj.highestUnlockedRound)
        : 1
    )
  );

  return {
    difficulty,
    playerCharacterId: validChar,
    highestUnlockedRound: highestUnlocked,
    highestClearedRound: highestCleared,
    tourCompleted: Boolean(obj.tourCompleted) || highestCleared >= 50,
    kromaUnlocked: Boolean(obj.kromaUnlocked) || highestCleared >= 25,
    currentWinStreak:
      typeof obj.currentWinStreak === 'number' && obj.currentWinStreak >= 0
        ? Math.floor(obj.currentWinStreak)
        : 0,
    bestWinStreak:
      typeof obj.bestWinStreak === 'number' && obj.bestWinStreak >= 0
        ? Math.floor(obj.bestWinStreak)
        : 0,
    totalPoints:
      typeof obj.totalPoints === 'number' && obj.totalPoints >= 0 ? Math.floor(obj.totalPoints) : 0,
    totalBlocks:
      typeof obj.totalBlocks === 'number' && obj.totalBlocks >= 0 ? Math.floor(obj.totalBlocks) : 0,
    totalSteals:
      typeof obj.totalSteals === 'number' && obj.totalSteals >= 0 ? Math.floor(obj.totalSteals) : 0,
    totalRebounds:
      typeof obj.totalRebounds === 'number' && obj.totalRebounds >= 0
        ? Math.floor(obj.totalRebounds)
        : 0,
    totalXp: typeof obj.totalXp === 'number' && obj.totalXp >= 0 ? Math.floor(obj.totalXp) : 0,
    cosmeticTokens:
      typeof obj.cosmeticTokens === 'number' && obj.cosmeticTokens >= 0
        ? Math.floor(obj.cosmeticTokens)
        : 0,
    roundRecords: cleanRecords,
    updatedAt:
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
        ? obj.updatedAt
        : Date.now(),
  };
}

/**
 * Safely loads Rival Run save data from localStorage.
 * Handles missing, corrupted, partial, or older-version saves gracefully without crashing
 * and NEVER deletes existing saved keys on read error.
 */
export function loadRivalRunSave(): RivalRunSaveData {
  const fallback = createDefaultSaveData();
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }

  try {
    const rawStr = window.localStorage.getItem(RIVAL_RUN_STORAGE_KEY);
    if (!rawStr) return fallback;

    const parsed: unknown = JSON.parse(rawStr);
    if (!parsed || typeof parsed !== 'object') return fallback;

    const obj = parsed as Partial<RivalRunSaveData>;
    const activeDifficulty = VALID_DIFFICULTIES.includes(
      obj.activeDifficulty as CampaignDifficultyId
    )
      ? (obj.activeDifficulty as CampaignDifficultyId)
      : 'normal';

    const cleanRuns: Partial<Record<CampaignDifficultyId, CampaignRunProgress>> = {};
    if (obj.runs && typeof obj.runs === 'object') {
      for (const diff of VALID_DIFFICULTIES) {
        const sanitized = sanitizeRunProgress(diff, obj.runs[diff]);
        if (sanitized) {
          cleanRuns[diff] = sanitized;
        }
      }
    }

    const accRaw = obj.accessibility;
    const accessibility: AccessibilityPreferences = {
      reduceCameraShake: Boolean(accRaw?.reduceCameraShake),
      reduceFlashEffects: Boolean(accRaw?.reduceFlashEffects),
      audioIntensity:
        typeof accRaw?.audioIntensity === 'number' &&
        accRaw.audioIntensity >= 0.1 &&
        accRaw.audioIntensity <= 1
          ? accRaw.audioIntensity
          : 1.0,
    };

    const unlockedCosmetics = Array.isArray(obj.unlockedCosmetics)
      ? Array.from(new Set(obj.unlockedCosmetics.filter((x): x is string => typeof x === 'string')))
      : [];

    const equippedBallCosmeticId =
      typeof obj.equippedBallCosmeticId === 'string' &&
      unlockedCosmetics.includes(obj.equippedBallCosmeticId)
        ? obj.equippedBallCosmeticId
        : null;

    return {
      schemaVersion: RIVAL_RUN_SCHEMA_VERSION,
      activeDifficulty,
      runs: cleanRuns,
      unlockedCosmetics,
      equippedBallCosmeticId,
      accessibility,
    };
  } catch {
    // Corrupted JSON or blocked storage: return safe default in memory without wiping storage
    return fallback;
  }
}

export function persistRivalRunSave(data: RivalRunSaveData): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  try {
    const payload: RivalRunSaveData = {
      ...data,
      schemaVersion: RIVAL_RUN_SCHEMA_VERSION,
    };
    window.localStorage.setItem(RIVAL_RUN_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export interface RecordedRoundSaveResult {
  nextSave: RivalRunSaveData;
  unlockedNewRound: number | null;
  newlyUnlockedKroma: boolean;
  newlyCompletedTour: boolean;
  newlyUnlockedCosmetics: string[];
  upgradedMedal: boolean;
}

/**
 * Pure state transition that safely records a completed Rival Run match:
 * - Never deletes progress or medals of other rounds on retry or loss
 * - Unlocks next round ONLY on victory
 * - Round 25 victory unlocks Kroma District; Round 50 victory completes the tour
 */
export function recordRivalRunRoundResult(
  currentSave: RivalRunSaveData,
  difficulty: CampaignDifficultyId,
  playerCharacterId: string,
  round: RivalRunRoundConfig,
  metrics: MatchRoundMetrics,
  evaluation: RoundEvaluationSummary
): RecordedRoundSaveResult {
  const existingRun =
    currentSave.runs[difficulty] ?? createFreshRun(difficulty, playerCharacterId);

  const prevRecord: RoundRecord = existingRun.roundRecords[round.roundNumber] ?? {
    cleared: false,
    bestMedal: 'NONE',
    bestMargin: -99,
    attempts: 0,
    wins: 0,
    targetCompleted: false,
  };

  const margin = metrics.playerScore - metrics.aiScore;
  const upgradedMedal = isBetterMedal(evaluation.medal, prevRecord.bestMedal);

  const updatedRecord: RoundRecord = {
    cleared: prevRecord.cleared || evaluation.won,
    bestMedal: upgradedMedal ? evaluation.medal : prevRecord.bestMedal,
    bestMargin: prevRecord.attempts === 0 ? margin : Math.max(prevRecord.bestMargin, margin),
    attempts: prevRecord.attempts + 1,
    wins: prevRecord.wins + (evaluation.won ? 1 : 0),
    targetCompleted: prevRecord.targetCompleted || (evaluation.won && evaluation.targetCompleted),
  };

  const prevHighestUnlocked = existingRun.highestUnlockedRound;
  const nextHighestCleared = evaluation.won
    ? Math.max(existingRun.highestClearedRound, round.roundNumber)
    : existingRun.highestClearedRound;
  const nextHighestUnlocked = evaluation.won
    ? Math.min(50, Math.max(prevHighestUnlocked, round.roundNumber + 1))
    : prevHighestUnlocked;

  const unlockedNewRound =
    evaluation.won && nextHighestUnlocked > prevHighestUnlocked ? nextHighestUnlocked : null;

  const newlyUnlockedKroma =
    evaluation.won && round.roundNumber === 25 && !existingRun.kromaUnlocked;
  const newlyCompletedTour =
    evaluation.won && round.roundNumber === 50 && !existingRun.tourCompleted;

  const nextWinStreak = evaluation.won ? existingRun.currentWinStreak + 1 : 0;
  const nextBestStreak = Math.max(existingRun.bestWinStreak, nextWinStreak);

  // Determine newly unlocked cosmetic rewards (purely cosmetic, zero stat boost)
  const unlockedSet = new Set(currentSave.unlockedCosmetics);
  const newlyUnlockedCosmetics: string[] = [];
  const grantCosmetic = (id?: string) => {
    if (id && !unlockedSet.has(id)) {
      unlockedSet.add(id);
      newlyUnlockedCosmetics.push(id);
    }
  };

  if (evaluation.won) {
    grantCosmetic(round.milestoneRewardId);
    if (round.roundNumber === 50) {
      if (difficulty === 'normal' || difficulty === 'hard') {
        grantCosmetic('badge-normal-pro');
      }
      if (difficulty === 'hard') {
        grantCosmetic('badge-hard-legend');
      }
    }
  }

  const tokensGained = evaluation.won
    ? evaluation.medal === 'GOLD'
      ? 3
      : evaluation.medal === 'SILVER'
      ? 2
      : 1
    : 0;

  const nextRun: CampaignRunProgress = {
    ...existingRun,
    playerCharacterId,
    highestUnlockedRound: nextHighestUnlocked,
    highestClearedRound: nextHighestCleared,
    kromaUnlocked: existingRun.kromaUnlocked || nextHighestCleared >= 25,
    tourCompleted: existingRun.tourCompleted || nextHighestCleared >= 50,
    currentWinStreak: nextWinStreak,
    bestWinStreak: nextBestStreak,
    totalPoints: existingRun.totalPoints + metrics.playerScore,
    totalBlocks: existingRun.totalBlocks + metrics.playerBlocks,
    totalSteals: existingRun.totalSteals + metrics.playerSteals,
    totalRebounds: existingRun.totalRebounds + metrics.playerRebounds,
    totalXp: existingRun.totalXp + evaluation.xpEarned,
    cosmeticTokens: existingRun.cosmeticTokens + tokensGained,
    roundRecords: {
      ...existingRun.roundRecords,
      [round.roundNumber]: updatedRecord,
    },
    updatedAt: Date.now(),
  };

  const nextSave: RivalRunSaveData = {
    ...currentSave,
    activeDifficulty: difficulty,
    runs: {
      ...currentSave.runs,
      [difficulty]: nextRun,
    },
    unlockedCosmetics: Array.from(unlockedSet),
  };

  return {
    nextSave,
    unlockedNewRound,
    newlyUnlockedKroma,
    newlyCompletedTour,
    newlyUnlockedCosmetics,
    upgradedMedal,
  };
}
