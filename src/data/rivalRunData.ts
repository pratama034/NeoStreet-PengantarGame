import { NBA_CHARACTERS, type NBACharacterData } from './characters';
import type { AIDifficultyTier } from '../engine/AIOpponent';

export type CampaignArenaId = 'neon-harbor' | 'kroma-district';
export type CampaignDifficultyId = 'easy' | 'normal' | 'hard';
export type CampaignMedal = 'NONE' | 'BRONZE' | 'SILVER' | 'GOLD';
export type ArenaEventType = 'DOCKLIGHT_HOT_SPOT' | 'KROMA_PULSE';
export type RivalArchetypeStyle =
  | 'Sniper'
  | 'Slasher'
  | 'Lockdown'
  | 'Trickster'
  | 'All-Rounder'
  | 'Champion';

export type RoundTargetKind =
  | 'SCORE_PAINT'
  | 'SCORE_TWO_PT'
  | 'SCORE_BOTH_ZONES'
  | 'LOOSE_BALL_RECOVER'
  | 'BLOCK_SHOT'
  | 'TWO_ATTACK_TYPES'
  | 'LIMIT_AI_TWO_PT'
  | 'PAINT_AFTER_PUSHOFF'
  | 'SCORE_AFTER_ANKLE_BREAKER'
  | 'USE_HOT_SPOT'
  | 'NO_GUARD_BREAK'
  | 'STEAL_OR_BLOCK'
  | 'USE_OVERDRIVE'
  | 'NO_CONSECUTIVE_DASH_SCORE'
  | 'REBOUND_COUNT'
  | 'CLUTCH_SCORE'
  | 'HOT_SPOT_AND_DEFENSE'
  | 'SWITCH_ATTACK_APPROACH'
  | 'ALL_AROUND_TRIO'
  | 'CONTESTED_MAKE'
  | 'BLOCK_AND_REBOUND'
  | 'SCORE_AFTER_DASH'
  | 'CLUTCH_BOTH_ZONES'
  | 'THREE_EFFECTIVE_ACTIONS'
  | 'OFFENSE_AND_DEFENSE'
  | 'WIN_MARGIN';

export interface RoundTargetSpec {
  kind: RoundTargetKind;
  label: string;
  shortLabel: string;
  threshold: number;
  retryHint: string;
}

export interface ArenaEventSpec {
  type: ArenaEventType;
  label: string;
  description: string;
  triggerAtRemainingSec: number;
  warningSec: number;
  durationSec: number;
  /** Optional perimeter side for Kroma Pulse ('west' | 'east') */
  side?: 'west' | 'east';
}

export interface CampaignArenaMeta {
  id: CampaignArenaId;
  tourNumber: 1 | 2;
  name: string;
  subtitle: string;
  roundStart: number;
  roundEnd: number;
  accentHex: string;
  secondaryHex: string;
  eventName: string;
  eventSummary: string;
  description: string;
}

export interface CampaignDifficultyMeta {
  id: CampaignDifficultyId;
  label: string;
  subtitle: string;
  aiTier: AIDifficultyTier;
  aiDescription: string;
  rewardBonusLabel: string;
  accentHex: string;
}

export interface RivalRunRoundConfig {
  id: string;
  roundNumber: number; // 1..50
  arenaId: CampaignArenaId;
  chapter: number; // 1..10 (5 rounds per chapter)
  name: string;
  focus: string;
  rivalCharacterId: string;
  rivalTitle: string;
  rivalStyle: RivalArchetypeStyle;
  briefingTip: string;
  isFeaturedRival: boolean;
  isArenaFinal: boolean;
  target: RoundTargetSpec;
  arenaEvent: ArenaEventSpec | null;
  milestoneRewardId?: string;
}

export interface CampaignCosmeticReward {
  id: string;
  name: string;
  category: 'BALL_THEME' | 'TITLE' | 'BADGE';
  description: string;
  unlockRequirementLabel: string;
  accentHex?: string;
  hardOnly?: boolean;
}

/**
 * Real-time match telemetry recorded from actual GameEngine events so every
 * Rival Run target is measured accurately without fake conditions.
 */
export interface MatchRoundMetrics {
  playerScore: number;
  aiScore: number;
  playerOnePtMade: number;
  playerOnePtAtt: number;
  playerTwoPtMade: number;
  playerTwoPtAtt: number;
  aiTwoPtMade: number;
  playerDunks: number;
  playerRebounds: number;
  playerSteals: number;
  playerBlocks: number;
  playerGuardBreaksInflicted: number;
  playerGuardBrokenCount: number;
  playerOverdriveUsedCount: number;
  playerAnkleBreakersCount: number;
  playerScoredAfterAnkleBreaker: number;
  playerScoredAfterPushOff: number;
  playerScoredAfterDash: number;
  playerClutchPoints: number;
  playerClutchPaintMade: number;
  playerClutchTwoPtMade: number;
  playerContestedMakes: number;
  playerHotSpotMakes: number;
  playerDistinctScoreTypes: number; // 0..3 (1PT jumper, 2PT arc, Dunk)
  playerSwitchedAttackCount: number; // consecutive scores using different attack type
  playerScoredWithoutRepeatDash: number;
  playerLooseBallRecoveries: number; // rebounds + steals
}

export function createEmptyRoundMetrics(): MatchRoundMetrics {
  return {
    playerScore: 0,
    aiScore: 0,
    playerOnePtMade: 0,
    playerOnePtAtt: 0,
    playerTwoPtMade: 0,
    playerTwoPtAtt: 0,
    aiTwoPtMade: 0,
    playerDunks: 0,
    playerRebounds: 0,
    playerSteals: 0,
    playerBlocks: 0,
    playerGuardBreaksInflicted: 0,
    playerGuardBrokenCount: 0,
    playerOverdriveUsedCount: 0,
    playerAnkleBreakersCount: 0,
    playerScoredAfterAnkleBreaker: 0,
    playerScoredAfterPushOff: 0,
    playerScoredAfterDash: 0,
    playerClutchPoints: 0,
    playerClutchPaintMade: 0,
    playerClutchTwoPtMade: 0,
    playerContestedMakes: 0,
    playerHotSpotMakes: 0,
    playerDistinctScoreTypes: 0,
    playerSwitchedAttackCount: 0,
    playerScoredWithoutRepeatDash: 0,
    playerLooseBallRecoveries: 0,
  };
}

export const CAMPAIGN_ARENAS: Record<CampaignArenaId, CampaignArenaMeta> = {
  'neon-harbor': {
    id: 'neon-harbor',
    tourNumber: 1,
    name: 'NEON HARBOR',
    subtitle: 'The Afterlight Docks',
    roundStart: 1,
    roundEnd: 25,
    accentHex: '#38BDF8',
    secondaryHex: '#FBBF24',
    eventName: 'Docklight Hot Spot',
    eventSummary:
      'Zona lantai khusus menyala 10 detik (1× per ronde). Tembakan masuk dari zona ini memberi bonus +25% Kinetic Overdrive tanpa mengubah aturan skor 1/2 poin.',
    description:
      'Lapangan dermaga malam terbuka. Fokus pada penguasaan zona skor, rebound, kontes ruang, dan adaptasi melawan rival jalanan.',
  },
  'kroma-district': {
    id: 'kroma-district',
    tourNumber: 2,
    name: 'KROMA DISTRICT',
    subtitle: 'The Skyline Circuit',
    roundStart: 26,
    roundEnd: 50,
    accentHex: '#C084FC',
    secondaryHex: '#34D399',
    eventName: 'Kroma Pulse',
    eventSummary:
      'Satu sisi perimeter mendapat peringatan lalu menyala 8 detik. Tembakan luar arc masuk dari sisi aktif memberi bonus +25% Kinetic Overdrive.',
    description:
      'Distrik atap pencakar langit dengan rival elite yang disiplin dalam kontes tembakan, tempo clutch, dan strategi campuran.',
  },
};

export const CAMPAIGN_DIFFICULTIES: CampaignDifficultyMeta[] = [
  {
    id: 'easy',
    label: 'Easy',
    subtitle: 'Street Rookie',
    aiTier: 'rookie',
    aiDescription:
      'Reaksi AI lebih longgar, memberi lebih banyak ruang untuk melatih shot timing, defense, dan target ronde.',
    rewardBonusLabel: 'Semua hadiah dasar & kosmetik tur',
    accentHex: '#34D399',
  },
  {
    id: 'normal',
    label: 'Normal',
    subtitle: 'Circuit Pro',
    aiTier: 'pro',
    aiDescription:
      'Respons seimbang: AI membaca jarak tembak, kontes blok, dan transisi bola lepas dengan konsisten.',
    rewardBonusLabel: 'Hadiah dasar + lencana Circuit Pro',
    accentHex: '#38BDF8',
  },
  {
    id: 'hard',
    label: 'Hard',
    subtitle: 'Neo Legend',
    aiTier: 'neo-legend',
    aiDescription:
      'AI cepat membaca celah, disiplin menutup ruang, dan responsif melakukan counter — tetap tunduk pada fisika & shot timing yang sama.',
    rewardBonusLabel: 'Semua hadiah tur + emblem eksklusif Hard',
    accentHex: '#F59E0B',
  },
];

export const CAMPAIGN_COSMETICS: CampaignCosmeticReward[] = [
  {
    id: 'ball-harbor-amber',
    name: 'Afterlight Amber Ball',
    category: 'BALL_THEME',
    description: 'Aksen jahitan & jejak bola kuning dermaga malam.',
    unlockRequirementLabel: 'Selesaikan Ronde 5 (Neon Harbor)',
    accentHex: '#F59E0B',
  },
  {
    id: 'ball-dock-cyan',
    name: 'Harbor Tide Cyan Ball',
    category: 'BALL_THEME',
    description: 'Aksen jahitan & jejak bola biru dermaga.',
    unlockRequirementLabel: 'Selesaikan Ronde 10 (First Hot Spot)',
    accentHex: '#38BDF8',
  },
  {
    id: 'badge-harbor-ace',
    name: 'Harbor Contender Emblem',
    category: 'BADGE',
    description: 'Lencana penakluk rival unggulan pertama Neon Harbor.',
    unlockRequirementLabel: 'Selesaikan Ronde 15 (Harbor Ace)',
    accentHex: '#60A5FA',
  },
  {
    id: 'ball-harbor-pulse',
    name: 'Docklight Gold Ball',
    category: 'BALL_THEME',
    description: 'Aksen bola emas hangat khas final dermaga.',
    unlockRequirementLabel: 'Selesaikan Ronde 20 (Neon Pulse)',
    accentHex: '#FBBF24',
  },
  {
    id: 'badge-afterlight-crown',
    name: 'Afterlight Crown & Kroma Pass',
    category: 'BADGE',
    description: 'Membuka arena Kroma District + lencana Juara Neon Harbor.',
    unlockRequirementLabel: 'Selesaikan Ronde 25 (Final Neon Harbor)',
    accentHex: '#38BDF8',
  },
  {
    id: 'ball-kroma-violet',
    name: 'Kroma Pulse Violet Ball',
    category: 'BALL_THEME',
    description: 'Aksen jahitan & jejak bola ungu atap kota Kroma.',
    unlockRequirementLabel: 'Selesaikan Ronde 30 (Kroma Pulse I)',
    accentHex: '#A855F7',
  },
  {
    id: 'badge-circuit-ace',
    name: 'Skyline Circuit Emblem',
    category: 'BADGE',
    description: 'Lencana penakluk rival unggulan Kroma District.',
    unlockRequirementLabel: 'Selesaikan Ronde 35 (Circuit Ace)',
    accentHex: '#34D399',
  },
  {
    id: 'ball-skyline-emerald',
    name: 'Skyline Emerald Ball',
    category: 'BALL_THEME',
    description: 'Aksen bola zamrud bersih untuk pertandingan malam.',
    unlockRequirementLabel: 'Selesaikan Ronde 40 (Kroma Pulse II)',
    accentHex: '#10B981',
  },
  {
    id: 'ball-enforcer-crimson',
    name: 'Circuit Crimson Ball',
    category: 'BALL_THEME',
    description: 'Aksen bola merah marun khas semifinalis Skyline.',
    unlockRequirementLabel: 'Selesaikan Ronde 45 (Circuit Ace II)',
    accentHex: '#F43F5E',
  },
  {
    id: 'title-circuit-champion',
    name: 'NeoStreet Circuit Champion',
    category: 'TITLE',
    description: 'Gelar juara utama tur 50 ronde + aksen bola juara emas-putih.',
    unlockRequirementLabel: 'Selesaikan Ronde 50 (Kroma Crown)',
    accentHex: '#FDE047',
  },
  {
    id: 'badge-normal-pro',
    name: 'Circuit Pro Mastery Badge',
    category: 'BADGE',
    description: 'Lencana kosmetik eksklusif penamat tur pada kesulitan Normal atau lebih tinggi.',
    unlockRequirementLabel: 'Tamatkan Ronde 50 di Normal / Hard',
    accentHex: '#38BDF8',
  },
  {
    id: 'badge-hard-legend',
    name: 'Neo Legend Hard Clear Crest',
    category: 'BADGE',
    description: 'Emblem prestise eksklusif untuk pemain yang menamatkan seluruh 50 ronde di kesulitan Hard.',
    unlockRequirementLabel: 'Tamatkan Ronde 50 di Hard',
    accentHex: '#F59E0B',
    hardOnly: true,
  },
];

// Helper to keep round definitions compact, readable, and strictly typed
interface RawRoundSeed {
  roundNumber: number;
  arenaId: CampaignArenaId;
  name: string;
  focus: string;
  rivalCharacterId: string;
  rivalTitle: string;
  rivalStyle: RivalArchetypeStyle;
  briefingTip: string;
  target: RoundTargetSpec;
  arenaEvent?: ArenaEventSpec | null;
  milestoneRewardId?: string;
}

const DOCKLIGHT_EVENT = (triggerAtRemainingSec: number): ArenaEventSpec => ({
  type: 'DOCKLIGHT_HOT_SPOT',
  label: 'Docklight Hot Spot',
  description:
    'Zona khusus di sisi tengah lapangan menyala selama 10 detik. Cetak skor dari dalam zona untuk bonus +25% Overdrive.',
  triggerAtRemainingSec,
  warningSec: 3,
  durationSec: 10,
});

const KROMA_PULSE_EVENT = (
  triggerAtRemainingSec: number,
  side: 'west' | 'east'
): ArenaEventSpec => ({
  type: 'KROMA_PULSE',
  label: `Kroma Pulse (${side === 'west' ? 'Sayap Kiri' : 'Sayap Kanan'})`,
  description: `Peringatan 3 detik lalu perimeter ${
    side === 'west' ? 'sayap kiri' : 'sayap kanan'
  } menyala 8 detik. Tembakan luar arc masuk dari zona aktif memberi bonus +25% Overdrive.`,
  triggerAtRemainingSec,
  warningSec: 3,
  durationSec: 8,
  side,
});

const RAW_ROUNDS: RawRoundSeed[] = [
  // =========================================================================
  // TOUR I — NEON HARBOR: THE AFTERLIGHT DOCKS (ROUNDS 1–25)
  // =========================================================================
  {
    roundNumber: 1,
    arenaId: 'neon-harbor',
    name: 'First Light',
    focus: 'Gerak dan tembakan dasar',
    rivalCharacterId: 'anthony-edwards',
    rivalTitle: 'Dockside Opener',
    rivalStyle: 'Slasher',
    briefingTip: 'Gunakan WASD untuk mendekati ring, lalu tahan Spasi dan lepas di zona hijau.',
    target: {
      kind: 'SCORE_PAINT',
      label: 'Cetak poin minimal 1× dari area Paint (+1 PT)',
      shortLabel: 'Skor Paint 1×',
      threshold: 1,
      retryHint: 'Masuk ke kotak Paint biru sebelum menembak atau melakukan dunk.',
    },
  },
  {
    roundNumber: 2,
    arenaId: 'neon-harbor',
    name: 'Open Lane',
    focus: 'Jarak dan pemilihan zona',
    rivalCharacterId: 'stephen-curry',
    rivalTitle: 'Harbor Shooter',
    rivalStyle: 'Sniper',
    briefingTip: 'Perhatikan highlight garis lengkung 2 PT. Kombinasikan serangan dalam Paint dan luar Arc.',
    target: {
      kind: 'SCORE_BOTH_ZONES',
      label: 'Cetak poin dari area Paint (+1) dan luar Arc (+2)',
      shortLabel: 'Skor 1PT + 2PT',
      threshold: 2,
      retryHint: 'Pastikan minimal 1 tembakan masuk di dalam Paint dan 1 dari luar garis 2 PT.',
    },
  },
  {
    roundNumber: 3,
    arenaId: 'neon-harbor',
    name: 'Quick Hands',
    focus: 'Menghadapi dribble dash & perebutan bola',
    rivalCharacterId: 'luka-doncic',
    rivalTitle: 'Tempo Handler',
    rivalStyle: 'Trickster',
    briefingTip: 'Saat bola terpantul dari ring atau lepas setelah strike, segera sprint untuk merebutnya.',
    target: {
      kind: 'LOOSE_BALL_RECOVER',
      label: 'Rebut bola lepas (Rebound atau Steal) minimal 1×',
      shortLabel: 'Rebut Bola 1×',
      threshold: 1,
      retryHint: 'Kejar bola pantulan rebound atau tekan J saat bertahan untuk memaksa steal.',
    },
  },
  {
    roundNumber: 4,
    arenaId: 'neon-harbor',
    name: 'Hold the Line',
    focus: 'Jaga posisi bertahan & blok vertikal',
    rivalCharacterId: 'lebron-james',
    rivalTitle: 'Pier Bruiser',
    rivalStyle: 'All-Rounder',
    briefingTip: 'Tetap berada di antara lawan dan ring. Tekan L atau E tepat saat lawan melompat menembak.',
    target: {
      kind: 'BLOCK_SHOT',
      label: 'Lakukan Aerial Jump Block minimal 1×',
      shortLabel: 'Block 1×',
      threshold: 1,
      retryHint: 'Jaga jarak dekat saat lawan siap menembak/dunk lalu tekan L atau E.',
    },
  },
  {
    roundNumber: 5,
    arenaId: 'neon-harbor',
    name: 'Dockside Spark',
    focus: 'Pertandingan ujian variasi serangan',
    rivalCharacterId: 'giannis-antetokounmpo',
    rivalTitle: 'Dockyard Heavy',
    rivalStyle: 'Slasher',
    briefingTip: 'Rival ini kuat menjaga Paint. Campurkan tembakan luar arc, layup, atau dunk untuk membuka ruang.',
    target: {
      kind: 'TWO_ATTACK_TYPES',
      label: 'Cetak poin memakai 2 jenis serangan berbeda (1PT / 2PT / Dunk)',
      shortLabel: '2 Jenis Skor',
      threshold: 2,
      retryHint: 'Cetak poin dengan dua variasi berbeda, misalnya 1PT Jumper + Dunk atau Paint + 2PT Arc.',
    },
    milestoneRewardId: 'ball-harbor-amber',
  },
  {
    roundNumber: 6,
    arenaId: 'neon-harbor',
    name: 'Corner Pressure',
    focus: 'Menjaga sudut perimeter',
    rivalCharacterId: 'stephen-curry',
    rivalTitle: 'Arc Specialist',
    rivalStyle: 'Sniper',
    briefingTip: 'Rival ini mengincar luar garis 2 PT. Tempel ketat saat ia berhenti di perimeter agar tembakannya meleset.',
    target: {
      kind: 'LIMIT_AI_TWO_PT',
      label: 'Tahan lawan agar maksimal hanya mencetak 1 tembakan luar Arc (2PT)',
      shortLabel: 'Lawan 2PT ≤ 1',
      threshold: 1,
      retryHint: 'Jangan mundur terlalu dalam ke Paint—tutup ruang tembak lawan di garis 2 PT.',
    },
  },
  {
    roundNumber: 7,
    arenaId: 'neon-harbor',
    name: 'Paint Clash',
    focus: 'Kontak fisik dekat ring',
    rivalCharacterId: 'giannis-antetokounmpo',
    rivalTitle: 'Freight Defender',
    rivalStyle: 'Lockdown',
    briefingTip: 'Tekan J (Push-Off) saat membawa bola di dekat Paint untuk mendorong bek mundur lalu segera cetak angka.',
    target: {
      kind: 'PAINT_AFTER_PUSHOFF',
      label: 'Cetak poin di area Paint segera setelah Offensive Push-Off (J)',
      shortLabel: 'Push-Off → Paint',
      threshold: 1,
      retryHint: 'Gunakan J saat membawa bola untuk mendorong bek, lalu selesaikan tembakan/dunk dalam 5 detik.',
    },
  },
  {
    roundNumber: 8,
    arenaId: 'neon-harbor',
    name: 'Loose Change',
    focus: 'Rebound dan bola liar',
    rivalCharacterId: 'victor-wembanyama',
    rivalTitle: 'Harbor Tower',
    rivalStyle: 'Lockdown',
    briefingTip: 'Posisikan diri dekat Paint saat bola memantul atau gunakan Kinetic Strike untuk memaksa bola lepas.',
    target: {
      kind: 'LOOSE_BALL_RECOVER',
      label: 'Menangkan 2 perebutan bola lepas (Rebound / Steal)',
      shortLabel: 'Bola Lepas 2×',
      threshold: 2,
      retryHint: 'Fokus amankan rebound atau curi bola dengan Guard Break sebanyak 2 kali.',
    },
  },
  {
    roundNumber: 9,
    arenaId: 'neon-harbor',
    name: 'The Crossover',
    focus: 'Membaca gerak lawan & counter dash',
    rivalCharacterId: 'anthony-edwards',
    rivalTitle: 'Blitz Pursuer',
    rivalStyle: 'Trickster',
    briefingTip: 'Pancing lawan mendekat lalu tekan K/C (Dribble Dash) saat ia menerjang untuk memicu Ankle Breaker!',
    target: {
      kind: 'SCORE_AFTER_ANKLE_BREAKER',
      label: 'Cetak poin segera setelah memicu Ankle Breaker (K/C)',
      shortLabel: 'Ankle Break → Skor',
      threshold: 1,
      retryHint: 'Tekan K atau C tepat saat lawan melakukan Kinetic Strike, lalu langsung cetak poin.',
    },
  },
  {
    roundNumber: 10,
    arenaId: 'neon-harbor',
    name: 'First Hot Spot',
    focus: 'Belajar kontes zona Docklight Hot Spot',
    rivalCharacterId: 'luka-doncic',
    rivalTitle: 'Docklight Tactician',
    rivalStyle: 'All-Rounder',
    briefingTip: 'Saat Docklight Hot Spot menyala (10 dtk), arahkan tembakan dari dalam zona bercahaya untuk bonus Overdrive.',
    target: {
      kind: 'USE_HOT_SPOT',
      label: 'Cetak minimal 1 tembakan masuk dari Docklight Hot Spot',
      shortLabel: 'Hot Spot Skor 1×',
      threshold: 1,
      retryHint: 'Tunggu indikator Docklight Hot Spot aktif di tengah pertandingan lalu menembak dari dalam cincin zona.',
    },
    arenaEvent: DOCKLIGHT_EVENT(78),
    milestoneRewardId: 'ball-dock-cyan',
  },
  {
    roundNumber: 11,
    arenaId: 'neon-harbor',
    name: 'Long Range Test',
    focus: 'Menghadapi penembak jarak jauh',
    rivalCharacterId: 'stephen-curry',
    rivalTitle: 'Perimeter Marksman',
    rivalStyle: 'Sniper',
    briefingTip: 'Rival ini menyukai luar arc. Tutup jarak cepat dan lompat blok (L/E) begitu ia mulai mengangkat bola.',
    target: {
      kind: 'BLOCK_SHOT',
      label: 'Menang dengan minimal 1 Aerial Jump Block',
      shortLabel: 'Block 1×',
      threshold: 1,
      retryHint: 'Tempel rival di garis 2 PT lalu tekan L/E saat ia melakukan jump shot.',
    },
  },
  {
    roundNumber: 12,
    arenaId: 'neon-harbor',
    name: 'Guardline',
    focus: 'Mengelola Guard Bar & menghindar',
    rivalCharacterId: 'lebron-james',
    rivalTitle: 'Heavy Enforcer',
    rivalStyle: 'Lockdown',
    briefingTip: 'Jangan diam saat lawan mendekat—pakai Dribble Dash (K/C) agar Guard Bar tidak pernah turun ke 0.',
    target: {
      kind: 'NO_GUARD_BREAK',
      label: 'Menangkan duel tanpa pernah mengalami Guard Break',
      shortLabel: '0 Guard Break',
      threshold: 0,
      retryHint: 'Jaga jarak dengan dash (K/C) atau push-off (J) sebelum Guard Bar habis.',
    },
  },
  {
    roundNumber: 13,
    arenaId: 'neon-harbor',
    name: 'Fast Breaker',
    focus: 'Menghadapi slasher cepat',
    rivalCharacterId: 'anthony-edwards',
    rivalTitle: 'Pier Sprinter',
    rivalStyle: 'Slasher',
    briefingTip: 'Potong jalur drive menuju ring; tekan J untuk steal atau L/E untuk menghentikan dunk.',
    target: {
      kind: 'STEAL_OR_BLOCK',
      label: 'Lakukan minimal 1 Steal atau 1 Block',
      shortLabel: 'Steal/Block 1×',
      threshold: 1,
      retryHint: 'Hentikan penetrasi lawan ke Paint dengan Jump Block (L/E) atau Kinetic Strike (J).',
    },
  },
  {
    roundNumber: 14,
    arenaId: 'neon-harbor',
    name: 'Afterlight Run',
    focus: 'Menggabungkan offense, defense, dan Overdrive',
    rivalCharacterId: 'luka-doncic',
    rivalTitle: 'Harbor Playmaker',
    rivalStyle: 'All-Rounder',
    briefingTip: 'Kumpulkan Overdrive dari skor dan aksi bertahan, lalu aktifkan dengan Q saat penuh 100%.',
    target: {
      kind: 'USE_OVERDRIVE',
      label: 'Isi Gauge 100% dan aktifkan Overdrive (Q) minimal 1×',
      shortLabel: 'Overdrive 1×',
      threshold: 1,
      retryHint: 'Cetak poin, block, atau steal sampai gauge 100%, lalu tekan Q sebelum waktu habis.',
    },
  },
  {
    roundNumber: 15,
    arenaId: 'neon-harbor',
    name: 'Harbor Ace',
    focus: 'Rival unggulan pertama Neon Harbor',
    rivalCharacterId: 'lebron-james',
    rivalTitle: 'Harbor Ace',
    rivalStyle: 'All-Rounder',
    briefingTip: 'Rival unggulan ini kuat di semua area. Jangan terpaku satu pola—variasikan skor dalam Paint dan luar Arc.',
    target: {
      kind: 'SCORE_BOTH_ZONES',
      label: 'Menang dengan mencetak poin di Paint (+1) dan luar Arc (+2)',
      shortLabel: 'Skor 1PT + 2PT',
      threshold: 2,
      retryHint: 'Kombinasikan minimal 1 tembakan/dunk dalam Paint dan 1 tembakan dari luar garis 2 PT.',
    },
    milestoneRewardId: 'badge-harbor-ace',
  },
  {
    roundNumber: 16,
    arenaId: 'neon-harbor',
    name: 'No Easy Lane',
    focus: 'Lawan menjaga jalur ke Paint',
    rivalCharacterId: 'victor-wembanyama',
    rivalTitle: 'Rim Sentinel',
    rivalStyle: 'Lockdown',
    briefingTip: 'Rival bertubuh jangkung ini dominan di Paint. Tarik keluar lalu hukum lewat tembakan 2 PT dari luar arc.',
    target: {
      kind: 'SCORE_TWO_PT',
      label: 'Cetak minimal 2 tembakan masuk dari luar Arc (+2 PT)',
      shortLabel: 'Skor 2PT 2×',
      threshold: 2,
      retryHint: 'Cari ruang kosong di belakang garis putih 2 PT dan lepas di zona hijau.',
    },
  },
  {
    roundNumber: 17,
    arenaId: 'neon-harbor',
    name: 'The Counter',
    focus: 'Bermain disiplin tanpa spam dash',
    rivalCharacterId: 'anthony-edwards',
    rivalTitle: 'Counter Striker',
    rivalStyle: 'Trickster',
    briefingTip: 'Gunakan gerakan terukur dan shot timing bersih daripada mengulang dash terus-menerus.',
    target: {
      kind: 'NO_CONSECUTIVE_DASH_SCORE',
      label: 'Cetak minimal 2 skor tanpa melakukan dash berturut-turut',
      shortLabel: '2 Skor Disiplin',
      threshold: 2,
      retryHint: 'Ciptakan ruang lewat posisi & push-off, hindari spam K/C dua kali berturut-turut sebelum menembak.',
    },
  },
  {
    roundNumber: 18,
    arenaId: 'neon-harbor',
    name: 'Board Control',
    focus: 'Perebutan pantulan ring',
    rivalCharacterId: 'giannis-antetokounmpo',
    rivalTitle: 'Dock Glass Cleaner',
    rivalStyle: 'Slasher',
    briefingTip: 'Paksa tembakan contested dari lawan dan segera amankan pantulan bola di sekitar ring.',
    target: {
      kind: 'REBOUND_COUNT',
      label: 'Amankan minimal 2 Rebound dalam pertandingan',
      shortLabel: 'Rebound 2×',
      threshold: 2,
      retryHint: 'Tetap dekat area ring saat lawan menembak agar bisa langsung merebut bola pantulan.',
    },
  },
  {
    roundNumber: 19,
    arenaId: 'neon-harbor',
    name: 'Pressure Clock',
    focus: 'Eksekusi tenang di Clutch Time',
    rivalCharacterId: 'luka-doncic',
    rivalTitle: 'Clutch Technician',
    rivalStyle: 'Sniper',
    briefingTip: 'Simpan ritme & Overdrive untuk 30 detik terakhir agar dapat mencetak poin krusial di Clutch Time.',
    target: {
      kind: 'CLUTCH_SCORE',
      label: 'Cetak minimal 1 poin pada 30 detik terakhir (Clutch Time)',
      shortLabel: 'Skor Clutch',
      threshold: 1,
      retryHint: 'Tunggu jam masuk 00:30 lalu cetak minimal 1 poin sebelum buzzer berbunyi.',
    },
  },
  {
    roundNumber: 20,
    arenaId: 'neon-harbor',
    name: 'Neon Pulse',
    focus: 'Ritme duel berubah dengan Docklight Hot Spot',
    rivalCharacterId: 'stephen-curry',
    rivalTitle: 'Afterlight Sniper',
    rivalStyle: 'Sniper',
    briefingTip: 'Manfaatkan Docklight Hot Spot saat aktif, dan hentikan lawan dengan minimal 1 aksi defensif (Block/Steal).',
    target: {
      kind: 'HOT_SPOT_AND_DEFENSE',
      label: 'Cetak 1 skor dari Hot Spot atau lakukan 1 Block/Steal',
      shortLabel: 'Hot Spot / Def',
      threshold: 1,
      retryHint: 'Manfaatkan zona Docklight Hot Spot selama 10 detik aktif dan tekan lawan saat bertahan.',
    },
    arenaEvent: DOCKLIGHT_EVENT(72),
    milestoneRewardId: 'ball-harbor-pulse',
  },
  {
    roundNumber: 21,
    arenaId: 'neon-harbor',
    name: 'Rival Scout',
    focus: 'Rival membaca kebiasaan dominan pemain',
    rivalCharacterId: 'victor-wembanyama',
    rivalTitle: 'Harbor Scout',
    rivalStyle: 'Lockdown',
    briefingTip: 'Ganti gaya serangan setelah mencetak poin—misalnya setelah Paint/Dunk, lanjutkan dengan tembakan 2 PT.',
    target: {
      kind: 'SWITCH_ATTACK_APPROACH',
      label: 'Ubah jenis serangan saat mencetak poin berikutnya minimal 1×',
      shortLabel: 'Ganti Pola 1×',
      threshold: 1,
      retryHint: 'Cetak dua poin berurutan dengan cara berbeda (contoh: Dunk lalu 2PT Arc, atau 1PT lalu 2PT).',
    },
  },
  {
    roundNumber: 22,
    arenaId: 'neon-harbor',
    name: 'All-Around Test',
    focus: 'Uji seluruh mekanik inti',
    rivalCharacterId: 'lebron-james',
    rivalTitle: 'Complete Veteran',
    rivalStyle: 'All-Rounder',
    briefingTip: 'Mainkan dua arah: skor bersih di offense, tutup tembakan dengan block, dan amankan bola lepas.',
    target: {
      kind: 'ALL_AROUND_TRIO',
      label: 'Catat minimal 1 Skor, 1 Block, dan 1 Rebound/Steal',
      shortLabel: 'Skor+Blk+Reb/Stl',
      threshold: 3,
      retryHint: 'Lengkapi ketiganya: cetak angka, lakukan 1 Jump Block (L/E), dan 1 Rebound/Steal.',
    },
  },
  {
    roundNumber: 23,
    arenaId: 'neon-harbor',
    name: 'Dockyard Ace',
    focus: 'Rival elite menjaga area favorit',
    rivalCharacterId: 'giannis-antetokounmpo',
    rivalTitle: 'Dockyard Ace',
    rivalStyle: 'Slasher',
    briefingTip: 'Jaga konsistensi serangan dan rebut keunggulan skor bersih minimal 2 poin.',
    target: {
      kind: 'WIN_MARGIN',
      label: 'Menangkan duel dengan selisih minimal +2 poin',
      shortLabel: 'Selisih +2 PT',
      threshold: 2,
      retryHint: 'Pertahankan pertahanan disiplin agar unggul minimal 2 poin saat waktu habis.',
    },
  },
  {
    roundNumber: 24,
    arenaId: 'neon-harbor',
    name: 'Harbor Gate',
    focus: 'Semifinal Tur I — kombinasi offense-defense',
    rivalCharacterId: 'luka-doncic',
    rivalTitle: 'Gatekeeper of Harbor',
    rivalStyle: 'All-Rounder',
    briefingTip: 'Semifinal Neon Harbor! Tunjukkan permainan dua arah (cetak 2PT & lakukan aksi defensif).',
    target: {
      kind: 'OFFENSE_AND_DEFENSE',
      label: 'Cetak minimal 3 poin dan catat 1 Block atau Steal',
      shortLabel: '3+ PT & 1 Def',
      threshold: 1,
      retryHint: 'Kumpulkan minimal 3 poin dan hentikan lawan dengan 1 Block atau Steal.',
    },
  },
  {
    roundNumber: 25,
    arenaId: 'neon-harbor',
    name: 'Afterlight Crown',
    focus: 'FINAL NEON HARBOR — Membuka Kroma District',
    rivalCharacterId: 'stephen-curry',
    rivalTitle: 'King of Afterlight Docks',
    rivalStyle: 'Champion',
    briefingTip:
      'Final Tur I! Rival ini berbahaya di luar arc dan saat Overdrive. Tutup perimeter, kelola Guard, dan rebut mahkota dermaga.',
    target: {
      kind: 'USE_OVERDRIVE',
      label: 'Aktifkan Overdrive (Q) dan menangkan Final Neon Harbor',
      shortLabel: 'Final + Overdrive',
      threshold: 1,
      retryHint: 'Bangun momentum lewat skor & defense lalu aktifkan Overdrive (Q) di saat tepat.',
    },
    arenaEvent: DOCKLIGHT_EVENT(65),
    milestoneRewardId: 'badge-afterlight-crown',
  },

  // =========================================================================
  // TOUR II — KROMA DISTRICT: THE SKYLINE CIRCUIT (ROUNDS 26–50)
  // =========================================================================
  {
    roundNumber: 26,
    arenaId: 'kroma-district',
    name: 'Skyline Arrival',
    focus: 'Adaptasi ke arena Kroma District',
    rivalCharacterId: 'anthony-edwards',
    rivalTitle: 'Skyline Greeter',
    rivalStyle: 'Slasher',
    briefingTip: 'Selamat datang di Kroma District! Buka tur kedua dengan variasi skor dari Paint dan luar Arc.',
    target: {
      kind: 'SCORE_BOTH_ZONES',
      label: 'Cetak poin dari area Paint (+1) dan luar Arc (+2)',
      shortLabel: 'Skor 1PT + 2PT',
      threshold: 2,
      retryHint: 'Selesaikan minimal 1 skor di dalam Paint dan 1 dari luar garis 2 PT.',
    },
  },
  {
    roundNumber: 27,
    arenaId: 'kroma-district',
    name: 'Rooftop Angle',
    focus: 'Menembak tenang di bawah tekanan kontes',
    rivalCharacterId: 'victor-wembanyama',
    rivalTitle: 'Skyline Contestor',
    rivalStyle: 'Lockdown',
    briefingTip: 'Perhatikan badge CONTESTED pada meter tembakan. Tepatkan lepas di zona hijau untuk tetap masuk.',
    target: {
      kind: 'CONTESTED_MAKE',
      label: 'Cetak minimal 1 tembakan masuk dalam kondisi Contested',
      shortLabel: 'Contested Skor 1×',
      threshold: 1,
      retryHint: 'Lepas tembakan tepat di zona GREEN PERFECT meski lawan menjaga di jarak dekat.',
    },
  },
  {
    roundNumber: 28,
    arenaId: 'kroma-district',
    name: 'Color Shift',
    focus: 'Membaca perubahan arah rival',
    rivalCharacterId: 'luka-doncic',
    rivalTitle: 'Prism Handler',
    rivalStyle: 'Trickster',
    briefingTip: 'Gunakan defensive shuffle mengikuti arah pivot lawan dan rebut penguasaan bola.',
    target: {
      kind: 'LOOSE_BALL_RECOVER',
      label: 'Rebut penguasaan bola (Steal / Rebound) minimal 1×',
      shortLabel: 'Rebut Bola 1×',
      threshold: 1,
      retryHint: 'Paksa meleset atau pecahkan Guard lawan untuk merebut bola lepas.',
    },
  },
  {
    roundNumber: 29,
    arenaId: 'kroma-district',
    name: 'High Ground',
    focus: 'Dominasi defense vertikal & papan pantul',
    rivalCharacterId: 'giannis-antetokounmpo',
    rivalTitle: 'Apex Dunker',
    rivalStyle: 'Slasher',
    briefingTip: 'Tunggu di depan Paint untuk memblok dunk lawan lalu langsung amankan rebound-nya.',
    target: {
      kind: 'BLOCK_AND_REBOUND',
      label: 'Catat minimal 1 Block dan 1 Rebound',
      shortLabel: '1 Block + 1 Reb',
      threshold: 2,
      retryHint: 'Lakukan 1 Jump Block (L/E) dan amankan 1 bola rebound.',
    },
  },
  {
    roundNumber: 30,
    arenaId: 'kroma-district',
    name: 'Kroma Pulse I',
    focus: 'Mengenal zona bonus perimeter Kroma Pulse',
    rivalCharacterId: 'stephen-curry',
    rivalTitle: 'Pulse Architect',
    rivalStyle: 'Sniper',
    briefingTip: 'Ikuti peringatan Kroma Pulse lalu lepaskan tembakan luar arc dari sayap aktif untuk bonus Overdrive.',
    target: {
      kind: 'USE_HOT_SPOT',
      label: 'Cetak minimal 1 tembakan masuk dari zona Kroma Pulse aktif',
      shortLabel: 'Kroma Pulse 1×',
      threshold: 1,
      retryHint: 'Bergerak ke sisi perimeter yang menyala saat Kroma Pulse aktif (8 dtk) dan lepas tembakan.',
    },
    arenaEvent: KROMA_PULSE_EVENT(80, 'west'),
    milestoneRewardId: 'ball-kroma-violet',
  },
  {
    roundNumber: 31,
    arenaId: 'kroma-district',
    name: 'Arc Hunter',
    focus: 'Menutup rival perimeter elite',
    rivalCharacterId: 'stephen-curry',
    rivalTitle: 'Skyline Arc Hunter',
    rivalStyle: 'Sniper',
    briefingTip: 'Rival ini akan terus mencari celah 2 PT. Jangan biarkan ia mencetak lebih dari satu tembakan luar arc.',
    target: {
      kind: 'LIMIT_AI_TWO_PT',
      label: 'Batasi tembakan luar Arc lawan maksimal 1 kali masuk',
      shortLabel: 'Lawan 2PT ≤ 1',
      threshold: 1,
      retryHint: 'Tutup garis 2 PT secara agresif dan blok tembakan begitu lawan melompat.',
    },
  },
  {
    roundNumber: 32,
    arenaId: 'kroma-district',
    name: 'Paint Breaker',
    focus: 'Menghentikan rival slasher elite',
    rivalCharacterId: 'giannis-antetokounmpo',
    rivalTitle: 'Skyline Paint Breaker',
    rivalStyle: 'Slasher',
    briefingTip: 'Berdiri kukuh di mulut Paint. Hentikan serbuan dengan Jump Block atau steal sebelum ia lepas landas.',
    target: {
      kind: 'STEAL_OR_BLOCK',
      label: 'Catat minimal 2 aksi Stop (Block atau Steal)',
      shortLabel: 'Block/Steal 2×',
      threshold: 2,
      retryHint: 'Gabungkan minimal 2 Block atau Steal untuk meredam penetrasi Paint lawan.',
    },
  },
  {
    roundNumber: 33,
    arenaId: 'kroma-district',
    name: 'Guard Pressure',
    focus: 'Kontak fisik terukur & manajemen Guard',
    rivalCharacterId: 'lebron-james',
    rivalTitle: 'Ironclad Forward',
    rivalStyle: 'Lockdown',
    briefingTip: 'Rival ini mengincar Guard Break. Hindari tabrakan frontal dengan Dribble Dash dan rotasi arah.',
    target: {
      kind: 'NO_GUARD_BREAK',
      label: 'Menangkan duel tanpa mengalami Guard Break',
      shortLabel: '0 Guard Break',
      threshold: 0,
      retryHint: 'Gunakan K/C untuk menghindar saat lawan melancarkan Shoulder Check.',
    },
  },
  {
    roundNumber: 34,
    arenaId: 'kroma-district',
    name: 'Rhythm Switch',
    focus: 'Mengubah tempo lewat dash & shot',
    rivalCharacterId: 'anthony-edwards',
    rivalTitle: 'Tempo Disruptor',
    rivalStyle: 'Trickster',
    briefingTip: 'Ciptakan jarak tembak dengan Dribble Dash (K/C) lalu langsung eksekusi tembakan bersih.',
    target: {
      kind: 'SCORE_AFTER_DASH',
      label: 'Cetak poin segera setelah memakai Dribble Dash (K/C)',
      shortLabel: 'Dash → Skor 1×',
      threshold: 1,
      retryHint: 'Tekan K atau C untuk membuka ruang, lalu selesaikan tembakan/dunk dalam 5 detik.',
    },
  },
  {
    roundNumber: 35,
    arenaId: 'kroma-district',
    name: 'Circuit Ace',
    focus: 'Rival unggulan pertama Kroma District',
    rivalCharacterId: 'luka-doncic',
    rivalTitle: 'Circuit Ace I',
    rivalStyle: 'All-Rounder',
    briefingTip: 'Rival unggulan ini menguasai tempo dan Time-Warp. Bangun Overdrive sendiri dan balas momentumnya.',
    target: {
      kind: 'USE_OVERDRIVE',
      label: 'Aktifkan Overdrive (Q) minimal 1× dan menangkan duel',
      shortLabel: 'Overdrive 1×',
      threshold: 1,
      retryHint: 'Isi Overdrive hingga 100% melalui skor & defense, lalu tekan Q.',
    },
    milestoneRewardId: 'badge-circuit-ace',
  },
  {
    roundNumber: 36,
    arenaId: 'kroma-district',
    name: 'Two-Side Game',
    focus: 'Ancaman dari dua zona pada babak Clutch',
    rivalCharacterId: 'lebron-james',
    rivalTitle: 'Two-Way Tactician',
    rivalStyle: 'All-Rounder',
    briefingTip: 'Saat memasuki 30 detik terakhir, cetak skor dari Paint atau luar Arc agar lawan sulit menebak.',
    target: {
      kind: 'CLUTCH_BOTH_ZONES',
      label: 'Cetak minimal 2 poin di Clutch Time (atau kombinasi Paint + Arc)',
      shortLabel: 'Clutch 2+ PT',
      threshold: 2,
      retryHint: 'Simpan agresivitas untuk 30 detik terakhir untuk mencetak minimal 2 poin clutch.',
    },
  },
  {
    roundNumber: 37,
    arenaId: 'kroma-district',
    name: 'Read and React',
    focus: 'Rival membaca pola serangan pemain',
    rivalCharacterId: 'victor-wembanyama',
    rivalTitle: 'Adaptive Guardian',
    rivalStyle: 'Lockdown',
    briefingTip: 'Jangan ulang pola yang sama! Selang-seling antara 2PT Arc, 1PT Jumper, dan Dunk.',
    target: {
      kind: 'SWITCH_ATTACK_APPROACH',
      label: 'Ganti jenis serangan pada skor berikutnya minimal 2×',
      shortLabel: 'Ganti Pola 2×',
      threshold: 2,
      retryHint: 'Variasikan urutan skor kamu (misal 2PT → Paint → 2PT) minimal dua kali pergantian.',
    },
  },
  {
    roundNumber: 38,
    arenaId: 'kroma-district',
    name: 'Sky Rebound',
    focus: 'Perebutan bola pantul berisiko tinggi',
    rivalCharacterId: 'victor-wembanyama',
    rivalTitle: 'Skyline Board Boss',
    rivalStyle: 'Lockdown',
    briefingTip: 'Kontes setiap tembakan dan langsung sprint ke titik jatuh bola di lantai.',
    target: {
      kind: 'LOOSE_BALL_RECOVER',
      label: 'Menangkan minimal 2 Rebound atau Loose Ball',
      shortLabel: 'Reb/Loose 2×',
      threshold: 2,
      retryHint: 'Amankan minimal 2 rebound atau steal dari bola lepas.',
    },
  },
  {
    roundNumber: 39,
    arenaId: 'kroma-district',
    name: 'Closing Window',
    focus: 'Menutup pertandingan pada 30 detik terakhir',
    rivalCharacterId: 'stephen-curry',
    rivalTitle: 'Buzzer Specialist',
    rivalStyle: 'Sniper',
    briefingTip: 'Jangan lengah di akhir laga—cetak poin penentu pada 30 detik terakhir.',
    target: {
      kind: 'CLUTCH_SCORE',
      label: 'Menang setelah mencetak poin pada 30 detik terakhir',
      shortLabel: 'Clutch Skor',
      threshold: 1,
      retryHint: 'Pastikan kamu mencetak minimal 1 poin saat waktu menunjukkan ≤ 00:30.',
    },
  },
  {
    roundNumber: 40,
    arenaId: 'kroma-district',
    name: 'Kroma Pulse II',
    focus: 'Perebutan zona Kroma Pulse & pertahanan blok',
    rivalCharacterId: 'luka-doncic',
    rivalTitle: 'Neon Skyline Sniper',
    rivalStyle: 'Sniper',
    briefingTip: 'Waspadai Kroma Pulse di sayap kanan dan hentikan minimal 1 tembakan lawan dengan Block.',
    target: {
      kind: 'BLOCK_SHOT',
      label: 'Lakukan minimal 1 Aerial Jump Block saat Kroma Pulse aktif/sepanjang laga',
      shortLabel: 'Block 1×',
      threshold: 1,
      retryHint: 'Baca saat lawan berhenti di sayap Kroma Pulse lalu tekan L/E untuk memblok.',
    },
    arenaEvent: KROMA_PULSE_EVENT(74, 'east'),
    milestoneRewardId: 'ball-skyline-emerald',
  },
  {
    roundNumber: 41,
    arenaId: 'kroma-district',
    name: 'Mirror Match',
    focus: 'Duel seimbang menuntut variasi aksi',
    rivalCharacterId: 'anthony-edwards',
    rivalTitle: 'Skyline Mirror',
    rivalStyle: 'All-Rounder',
    briefingTip: 'Lawan ini punya ritme agresif seperti dirimu. Menangkan lewat variasi serangan berbeda.',
    target: {
      kind: 'TWO_ATTACK_TYPES',
      label: 'Menang dengan minimal 2 jenis serangan berbeda',
      shortLabel: '2 Jenis Skor',
      threshold: 2,
      retryHint: 'Gunakan kombinasi minimal dua jenis skor (Paint / 2PT Arc / Dunk).',
    },
  },
  {
    roundNumber: 42,
    arenaId: 'kroma-district',
    name: 'No Repeat',
    focus: 'Mencegah satu strategi dominan',
    rivalCharacterId: 'lebron-james',
    rivalTitle: 'Circuit Strategist',
    rivalStyle: 'All-Rounder',
    briefingTip: 'Tunjukkan kelengkapan skill: gabungkan skor, block/steal, rebound, atau Overdrive.',
    target: {
      kind: 'THREE_EFFECTIVE_ACTIONS',
      label: 'Catat 3 kategori aksi efektif (2PT, Paint/Dunk, Block, Steal, Rebound, Overdrive)',
      shortLabel: '3 Aksi Efektif',
      threshold: 3,
      retryHint: 'Selesaikan minimal 3 kategori berbeda dalam satu duel (misal 2PT + Dunk + Rebound).',
    },
  },
  {
    roundNumber: 43,
    arenaId: 'kroma-district',
    name: 'The Enforcer',
    focus: 'Rival bertahan sangat disiplin',
    rivalCharacterId: 'giannis-antetokounmpo',
    rivalTitle: 'Skyline Enforcer',
    rivalStyle: 'Lockdown',
    briefingTip: 'Rival ini tangguh secara fisik. Cetak minimal 4 poin dan imbangi dengan 1 aksi defensif.',
    target: {
      kind: 'OFFENSE_AND_DEFENSE',
      label: 'Cetak minimal 4 poin dan lakukan 1 Block atau Steal',
      shortLabel: '4+ PT & 1 Def',
      threshold: 4,
      retryHint: 'Main sabar di offense hingga 4+ poin dan catat minimal 1 Block atau Steal.',
    },
  },
  {
    roundNumber: 44,
    arenaId: 'kroma-district',
    name: 'The Closer',
    focus: 'Rival berbahaya di menit akhir',
    rivalCharacterId: 'stephen-curry',
    rivalTitle: 'Skyline Closer',
    rivalStyle: 'Sniper',
    briefingTip: 'Jaga keunggulan skor dan jangan beri ruang tembak terbuka di 30 detik terakhir.',
    target: {
      kind: 'WIN_MARGIN',
      label: 'Menangkan duel dengan selisih minimal +3 poin',
      shortLabel: 'Selisih +3 PT',
      threshold: 3,
      retryHint: 'Bangun keunggulan lebih awal lalu tutup perimeter lawan di Clutch Time.',
    },
  },
  {
    roundNumber: 45,
    arenaId: 'kroma-district',
    name: 'Circuit Ace II',
    focus: 'Rival unggulan kedua Kroma District',
    rivalCharacterId: 'victor-wembanyama',
    rivalTitle: 'Circuit Ace II',
    rivalStyle: 'Lockdown',
    briefingTip: 'Rival jangkung ini menutup area ring. Kelola Guard dengan rapi dan serang dari jarak 2 PT.',
    target: {
      kind: 'NO_GUARD_BREAK',
      label: 'Menangkan duel tanpa mengalami Guard Break',
      shortLabel: '0 Guard Break',
      threshold: 0,
      retryHint: 'Gunakan dash (K/C) dan jarak tembak perimeter agar Guard Bar selalu aman.',
    },
    milestoneRewardId: 'ball-enforcer-crimson',
  },
  {
    roundNumber: 46,
    arenaId: 'kroma-district',
    name: 'Pressure Point',
    focus: 'Keputusan berisiko di zona Kroma Pulse',
    rivalCharacterId: 'anthony-edwards',
    rivalTitle: 'High-Voltage Slasher',
    rivalStyle: 'Trickster',
    briefingTip: 'Manfaatkan Kroma Pulse saat terbuka tanpa mengorbankan kontrol tempo permainan.',
    target: {
      kind: 'USE_HOT_SPOT',
      label: 'Cetak minimal 1 tembakan masuk dari zona Kroma Pulse aktif',
      shortLabel: 'Kroma Pulse 1×',
      threshold: 1,
      retryHint: 'Cermati countdown Kroma Pulse di sayap kiri dan eksekusi tembakan dari dalam zona.',
    },
    arenaEvent: KROMA_PULSE_EVENT(70, 'west'),
  },
  {
    roundNumber: 47,
    arenaId: 'kroma-district',
    name: 'Last Qualifier',
    focus: 'Duel kualifikasi semifinal besar',
    rivalCharacterId: 'luka-doncic',
    rivalTitle: 'Circuit Qualifier',
    rivalStyle: 'All-Rounder',
    briefingTip: 'Kumpulkan Overdrive secepat mungkin dan manfaatkan untuk mematahkan ritme lawan.',
    target: {
      kind: 'USE_OVERDRIVE',
      label: 'Menangkan duel dan aktifkan Overdrive (Q) minimal 1×',
      shortLabel: 'Overdrive 1×',
      threshold: 1,
      retryHint: 'Aktifkan Overdrive dengan tombol Q begitu gauge menyentuh 100%.',
    },
  },
  {
    roundNumber: 48,
    arenaId: 'kroma-district',
    name: 'Skyline Semifinal',
    focus: 'Rival elite gaya campuran',
    rivalCharacterId: 'giannis-antetokounmpo',
    rivalTitle: 'Skyline Semifinalist',
    rivalStyle: 'All-Rounder',
    briefingTip: 'Semifinal Kroma District! Perlihatkan performa serba bisa di offense, blok, dan bola lepas.',
    target: {
      kind: 'ALL_AROUND_TRIO',
      label: 'Catat minimal 1 Skor, 1 Block, dan 1 Rebound/Steal',
      shortLabel: 'Skor+Blk+Reb/Stl',
      threshold: 3,
      retryHint: 'Lengkapi minimal 1 Skor, 1 Block, dan 1 Rebound atau Steal.',
    },
  },
  {
    roundNumber: 49,
    arenaId: 'kroma-district',
    name: 'One More Run',
    focus: 'Ujian murni tanpa event arena sebelum Grand Final',
    rivalCharacterId: 'lebron-james',
    rivalTitle: 'Final Challenger',
    rivalStyle: 'Champion',
    briefingTip: 'Duel murni tanpa event arena! Gunakan seluruh mekanik: shot timing, defense, dash, dan Overdrive.',
    target: {
      kind: 'SCORE_BOTH_ZONES',
      label: 'Cetak poin dari area Paint (+1) dan luar Arc (+2)',
      shortLabel: 'Skor 1PT + 2PT',
      threshold: 2,
      retryHint: 'Buktikan fleksibilitas dengan mencetak angka dari Paint maupun luar garis 2 PT.',
    },
  },
  {
    roundNumber: 50,
    arenaId: 'kroma-district',
    name: 'Kroma Crown',
    focus: 'GRAND FINAL NEOSTREET — Penutup Tur 50 Ronde',
    rivalCharacterId: 'lebron-james',
    rivalTitle: 'NeoStreet Circuit Champion',
    rivalStyle: 'Champion',
    briefingTip:
      'Grand Final Kroma District! Sang juara menguasai serangan dua arah, blok ketat, dan Overdrive. Rebut mahkota NeoStreet!',
    target: {
      kind: 'THREE_EFFECTIVE_ACTIONS',
      label: 'Tunjukkan permainan juara: catat 3+ kategori aksi efektif & menangkan Grand Final',
      shortLabel: '3+ Aksi Juara',
      threshold: 3,
      retryHint: 'Kombinasikan 2PT, Paint/Dunk, Block/Steal, Rebound, atau Overdrive untuk meraih Gold.',
    },
    arenaEvent: KROMA_PULSE_EVENT(62, 'east'),
    milestoneRewardId: 'title-circuit-champion',
  },
];

export const RIVAL_RUN_ROUNDS: RivalRunRoundConfig[] = RAW_ROUNDS.map((r) => ({
  id: `${r.arenaId}-r${String(r.roundNumber).padStart(2, '0')}`,
  roundNumber: r.roundNumber,
  arenaId: r.arenaId,
  chapter: Math.ceil(r.roundNumber / 5),
  name: r.name,
  focus: r.focus,
  rivalCharacterId: r.rivalCharacterId,
  rivalTitle: r.rivalTitle,
  rivalStyle: r.rivalStyle,
  briefingTip: r.briefingTip,
  isFeaturedRival:
    r.roundNumber === 15 ||
    r.roundNumber === 25 ||
    r.roundNumber === 35 ||
    r.roundNumber === 45 ||
    r.roundNumber === 50,
  isArenaFinal: r.roundNumber === 25 || r.roundNumber === 50,
  target: r.target,
  arenaEvent: r.arenaEvent ?? null,
  milestoneRewardId: r.milestoneRewardId,
}));

export function getRoundConfig(roundNumber: number): RivalRunRoundConfig | undefined {
  return RIVAL_RUN_ROUNDS.find((r) => r.roundNumber === roundNumber);
}

export function getArenaRounds(arenaId: CampaignArenaId): RivalRunRoundConfig[] {
  return RIVAL_RUN_ROUNDS.filter((r) => r.arenaId === arenaId);
}

export function getDifficultyMeta(id: CampaignDifficultyId): CampaignDifficultyMeta {
  return CAMPAIGN_DIFFICULTIES.find((d) => d.id === id) ?? CAMPAIGN_DIFFICULTIES[1];
}

export function resolveRivalCharacter(
  round: RivalRunRoundConfig,
  playerCharacterId?: string
): NBACharacterData {
  // For Round 41 ("Mirror Match"), if player picked a valid character we can match same archetype/character safely!
  if (round.roundNumber === 41 && playerCharacterId) {
    const mirror = NBA_CHARACTERS.find((c) => c.id === playerCharacterId);
    if (mirror) return mirror;
  }
  return (
    NBA_CHARACTERS.find((c) => c.id === round.rivalCharacterId) ?? NBA_CHARACTERS[1]
  );
}

export interface TargetProgressEvaluation {
  completed: boolean;
  progressText: string;
}

/**
 * Evaluates a round's optional target purely from real, live match metrics.
 * Never returns a fake constant; every kind maps to genuine gameplay counters.
 */
export function evaluateRoundTarget(
  target: RoundTargetSpec,
  m: MatchRoundMetrics
): TargetProgressEvaluation {
  const paintTotal = m.playerOnePtMade;
  const effectiveCategories = [
    m.playerTwoPtMade > 0,
    m.playerOnePtMade > 0 || m.playerDunks > 0,
    m.playerBlocks > 0,
    m.playerSteals > 0,
    m.playerRebounds > 0,
    m.playerOverdriveUsedCount > 0,
  ].filter(Boolean).length;

  switch (target.kind) {
    case 'SCORE_PAINT':
      return {
        completed: paintTotal >= target.threshold,
        progressText: `${Math.min(paintTotal, target.threshold)}/${target.threshold} Paint`,
      };
    case 'SCORE_TWO_PT':
      return {
        completed: m.playerTwoPtMade >= target.threshold,
        progressText: `${Math.min(m.playerTwoPtMade, target.threshold)}/${target.threshold} 2PT`,
      };
    case 'SCORE_BOTH_ZONES': {
      const doneCount = (paintTotal > 0 ? 1 : 0) + (m.playerTwoPtMade > 0 ? 1 : 0);
      return {
        completed: paintTotal > 0 && m.playerTwoPtMade > 0,
        progressText: `${doneCount}/2 Zona`,
      };
    }
    case 'LOOSE_BALL_RECOVER':
      return {
        completed: m.playerLooseBallRecoveries >= target.threshold,
        progressText: `${Math.min(m.playerLooseBallRecoveries, target.threshold)}/${target.threshold} Bola Lepas`,
      };
    case 'BLOCK_SHOT':
      return {
        completed: m.playerBlocks >= target.threshold,
        progressText: `${Math.min(m.playerBlocks, target.threshold)}/${target.threshold} Block`,
      };
    case 'TWO_ATTACK_TYPES':
      return {
        completed: m.playerDistinctScoreTypes >= target.threshold,
        progressText: `${Math.min(m.playerDistinctScoreTypes, target.threshold)}/${target.threshold} Tipe`,
      };
    case 'LIMIT_AI_TWO_PT':
      return {
        completed: m.aiTwoPtMade <= target.threshold,
        progressText: `AI 2PT: ${m.aiTwoPtMade}/${target.threshold}`,
      };
    case 'PAINT_AFTER_PUSHOFF':
      return {
        completed: m.playerScoredAfterPushOff >= target.threshold,
        progressText: `${Math.min(m.playerScoredAfterPushOff, target.threshold)}/${target.threshold} Push→Paint`,
      };
    case 'SCORE_AFTER_ANKLE_BREAKER':
      return {
        completed: m.playerScoredAfterAnkleBreaker >= target.threshold,
        progressText: `${Math.min(m.playerScoredAfterAnkleBreaker, target.threshold)}/${target.threshold} Counter`,
      };
    case 'USE_HOT_SPOT':
      return {
        completed: m.playerHotSpotMakes >= target.threshold,
        progressText: `${Math.min(m.playerHotSpotMakes, target.threshold)}/${target.threshold} Zona Event`,
      };
    case 'NO_GUARD_BREAK':
      return {
        completed: m.playerGuardBrokenCount === 0,
        progressText:
          m.playerGuardBrokenCount === 0 ? 'Utuh (0 GB)' : `Guard Break ${m.playerGuardBrokenCount}×`,
      };
    case 'STEAL_OR_BLOCK': {
      const total = m.playerSteals + m.playerBlocks;
      return {
        completed: total >= target.threshold,
        progressText: `${Math.min(total, target.threshold)}/${target.threshold} Stop`,
      };
    }
    case 'USE_OVERDRIVE':
      return {
        completed: m.playerOverdriveUsedCount >= target.threshold,
        progressText: `${Math.min(m.playerOverdriveUsedCount, target.threshold)}/${target.threshold} Overdrive`,
      };
    case 'NO_CONSECUTIVE_DASH_SCORE':
      return {
        completed: m.playerScoredWithoutRepeatDash >= target.threshold,
        progressText: `${Math.min(m.playerScoredWithoutRepeatDash, target.threshold)}/${target.threshold} Skor Disiplin`,
      };
    case 'REBOUND_COUNT':
      return {
        completed: m.playerRebounds >= target.threshold,
        progressText: `${Math.min(m.playerRebounds, target.threshold)}/${target.threshold} Rebound`,
      };
    case 'CLUTCH_SCORE':
      return {
        completed: m.playerClutchPoints >= target.threshold,
        progressText: `${Math.min(m.playerClutchPoints, target.threshold)}/${target.threshold} Clutch PT`,
      };
    case 'HOT_SPOT_AND_DEFENSE': {
      const ok = m.playerHotSpotMakes >= 1 || m.playerBlocks + m.playerSteals >= 1;
      return {
        completed: ok,
        progressText: ok ? 'Tercapai' : '0/1 Event/Def',
      };
    }
    case 'SWITCH_ATTACK_APPROACH':
      return {
        completed: m.playerSwitchedAttackCount >= target.threshold,
        progressText: `${Math.min(m.playerSwitchedAttackCount, target.threshold)}/${target.threshold} Variasi`,
      };
    case 'ALL_AROUND_TRIO': {
      const hasScore = m.playerScore > 0 ? 1 : 0;
      const hasBlk = m.playerBlocks > 0 ? 1 : 0;
      const hasLoose = m.playerLooseBallRecoveries > 0 ? 1 : 0;
      const sum = hasScore + hasBlk + hasLoose;
      return {
        completed: sum >= 3,
        progressText: `${sum}/3 Lengkap`,
      };
    }
    case 'CONTESTED_MAKE':
      return {
        completed: m.playerContestedMakes >= target.threshold,
        progressText: `${Math.min(m.playerContestedMakes, target.threshold)}/${target.threshold} Contested`,
      };
    case 'BLOCK_AND_REBOUND': {
      const sum = (m.playerBlocks > 0 ? 1 : 0) + (m.playerRebounds > 0 ? 1 : 0);
      return {
        completed: m.playerBlocks > 0 && m.playerRebounds > 0,
        progressText: `${sum}/2 (Blk+Reb)`,
      };
    }
    case 'SCORE_AFTER_DASH':
      return {
        completed: m.playerScoredAfterDash >= target.threshold,
        progressText: `${Math.min(m.playerScoredAfterDash, target.threshold)}/${target.threshold} Dash→Skor`,
      };
    case 'CLUTCH_BOTH_ZONES': {
      const bothClutch = m.playerClutchPaintMade > 0 && m.playerClutchTwoPtMade > 0;
      const ok = bothClutch || m.playerClutchPoints >= target.threshold;
      return {
        completed: ok,
        progressText: `${Math.min(m.playerClutchPoints, target.threshold)}/${target.threshold} Clutch PT`,
      };
    }
    case 'THREE_EFFECTIVE_ACTIONS':
      return {
        completed: effectiveCategories >= target.threshold,
        progressText: `${Math.min(effectiveCategories, target.threshold)}/${target.threshold} Kategori`,
      };
    case 'OFFENSE_AND_DEFENSE': {
      const minPts = target.threshold >= 3 ? target.threshold : 3;
      const hasPts = m.playerScore >= minPts;
      const hasDef = m.playerBlocks + m.playerSteals >= 1;
      return {
        completed: hasPts && hasDef,
        progressText: `${m.playerScore}/${minPts}PT • ${m.playerBlocks + m.playerSteals}/1 Def`,
      };
    }
    case 'WIN_MARGIN': {
      const margin = m.playerScore - m.aiScore;
      return {
        completed: margin >= target.threshold,
        progressText: `Selisih ${margin >= 0 ? `+${margin}` : margin} (Target +${target.threshold})`,
      };
    }
  }
}

export interface RoundEvaluationSummary {
  won: boolean;
  targetCompleted: boolean;
  targetProgressText: string;
  medal: CampaignMedal;
  performanceScore: number;
  xpEarned: number;
}

const MEDAL_RANK: Record<CampaignMedal, number> = {
  NONE: 0,
  BRONZE: 1,
  SILVER: 2,
  GOLD: 3,
};

export function isBetterMedal(candidate: CampaignMedal, existing: CampaignMedal): boolean {
  return MEDAL_RANK[candidate] > MEDAL_RANK[existing];
}

/**
 * Computes Bronze / Silver / Gold medal fairly across all character archetypes:
 * - Win only => BRONZE
 * - Win + Target => SILVER
 * - Win + Target + Performance Threshold (shooting efficiency + defense + loose balls + variety) => GOLD
 */
export function evaluateCampaignRoundOutcome(
  round: RivalRunRoundConfig,
  won: boolean,
  metrics: MatchRoundMetrics,
  difficulty: CampaignDifficultyId
): RoundEvaluationSummary {
  const targetEval = evaluateRoundTarget(round.target, metrics);
  const totalAtt = metrics.playerOnePtAtt + metrics.playerTwoPtAtt;
  const totalMade = metrics.playerOnePtMade + metrics.playerTwoPtMade;
  const fgPct = totalAtt > 0 ? totalMade / totalAtt : 0;
  const margin = metrics.playerScore - metrics.aiScore;
  const defAndHustle =
    metrics.playerBlocks * 10 +
    metrics.playerSteals * 8 +
    metrics.playerRebounds * 6 +
    metrics.playerGuardBreaksInflicted * 6;
  const varietyBonus =
    metrics.playerDistinctScoreTypes * 6 + (metrics.playerOverdriveUsedCount > 0 ? 8 : 0);

  const performanceScore = Math.round(
    (won ? 35 : 10) +
      Math.max(0, margin) * 4 +
      fgPct * 24 +
      Math.min(28, defAndHustle) +
      Math.min(22, varietyBonus)
  );

  let medal: CampaignMedal = 'NONE';
  if (won) {
    if (targetEval.completed && performanceScore >= 72) {
      medal = 'GOLD';
    } else if (targetEval.completed) {
      medal = 'SILVER';
    } else {
      medal = 'BRONZE';
    }
  }

  const diffMult = difficulty === 'hard' ? 1.35 : difficulty === 'normal' ? 1.15 : 1.0;
  const baseXp = won ? 100 + round.roundNumber * 4 : 35;
  const medalXp = medal === 'GOLD' ? 60 : medal === 'SILVER' ? 35 : 0;
  const xpEarned = Math.round((baseXp + medalXp) * diffMult);

  return {
    won,
    targetCompleted: targetEval.completed,
    targetProgressText: targetEval.progressText,
    medal,
    performanceScore,
    xpEarned,
  };
}

/**
 * Validates integrity of all 50 rounds (1-25 Neon Harbor, 26-50 Kroma District,
 * unique IDs & round numbers, and valid existing NBA_CHARACTERS references).
 */
export function validateRivalRunCatalog(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const validCharIds = new Set(NBA_CHARACTERS.map((c) => c.id));
  const seenIds = new Set<string>();
  const seenNumbers = new Set<number>();

  if (RIVAL_RUN_ROUNDS.length !== 50) {
    errors.push(`Expected 50 rounds, found ${RIVAL_RUN_ROUNDS.length}`);
  }

  for (const round of RIVAL_RUN_ROUNDS) {
    if (seenIds.has(round.id)) {
      errors.push(`Duplicate round id: ${round.id}`);
    }
    seenIds.add(round.id);

    if (seenNumbers.has(round.roundNumber)) {
      errors.push(`Duplicate round number: ${round.roundNumber}`);
    }
    seenNumbers.add(round.roundNumber);

    if (round.roundNumber >= 1 && round.roundNumber <= 25 && round.arenaId !== 'neon-harbor') {
      errors.push(`Round ${round.roundNumber} must belong to neon-harbor`);
    }
    if (round.roundNumber >= 26 && round.roundNumber <= 50 && round.arenaId !== 'kroma-district') {
      errors.push(`Round ${round.roundNumber} must belong to kroma-district`);
    }
    if (!validCharIds.has(round.rivalCharacterId)) {
      errors.push(`Round ${round.roundNumber} references unknown rival ${round.rivalCharacterId}`);
    }
  }

  for (let n = 1; n <= 50; n++) {
    if (!seenNumbers.has(n)) {
      errors.push(`Missing round number: ${n}`);
    }
  }

  return { valid: errors.length === 0, errors };
}
