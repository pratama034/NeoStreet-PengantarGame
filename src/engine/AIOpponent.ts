import * as THREE from 'three';
import { COURT_DIMENSIONS } from '../data/arenaConfig';
import type { NBACharacterData } from '../data/characters';
import type { BallStateMode } from './BallPhysics';
import type { CombatFighterState } from './CombatSystem';

export type AIDifficultyTier = 'rookie' | 'pro' | 'neo-legend';

export interface AIDifficultyConfig {
  tier: AIDifficultyTier;
  reactionDelaySec: number;
  shotTimingPrecision: number;
  defenseTightness: number;
  speedMultiplier: number;
  strikeFrequency: number; // probability of initiating Kinetic Strike when in range
  dashReflex: number;      // probability of Dribble-Dashing to evade incoming pressure
  blockReflex: number;     // probability of leaping for Aerial Jump Block on player shot/dunk
}

export const AI_DIFFICULTY_PRESETS: Record<AIDifficultyTier, AIDifficultyConfig> = {
  rookie: {
    tier: 'rookie',
    reactionDelaySec: 0.46,
    shotTimingPrecision: 0.66,
    defenseTightness: 2.0,
    speedMultiplier: 0.85,
    strikeFrequency: 0.22,
    dashReflex: 0.22,
    blockReflex: 0.18,
  },
  pro: {
    tier: 'pro',
    reactionDelaySec: 0.24,
    shotTimingPrecision: 0.81,
    defenseTightness: 1.45,
    speedMultiplier: 0.97,
    strikeFrequency: 0.54,
    dashReflex: 0.58,
    blockReflex: 0.52,
  },
  'neo-legend': {
    tier: 'neo-legend',
    reactionDelaySec: 0.11,
    shotTimingPrecision: 0.92,
    defenseTightness: 1.15,
    speedMultiplier: 1.06,
    strikeFrequency: 0.82,
    dashReflex: 0.86,
    blockReflex: 0.82,
  },
};

export interface AIContextInput {
  dt: number;
  elapsed: number;
  aiPos: THREE.Vector3;
  aiCharacter: NBACharacterData;
  aiCombat: CombatFighterState;
  playerPos: THREE.Vector3;
  playerCombat: CombatFighterState;
  playerIsShootingOrDunking: boolean;
  ballPos: THREE.Vector3;
  ballMode: BallStateMode;
  possession: 'player' | 'ai' | null;
  aiAttackHoopZ: number;     // South Hoop (+12.425)
  playerAttackHoopZ: number; // North Hoop (-12.425)
  maxDunkRange: number;
}

export interface AIDecisionOutput {
  moveDirXZ: THREE.Vector2;
  wantsSprint: boolean;
  wantsShoot: boolean;
  wantsDunk: boolean;
  wantsStrike: boolean;
  wantsDash: boolean;
  dashDirXZ: THREE.Vector2;
  wantsBlock: boolean;
  wantsOverdrive: boolean;
  simulatedMeterPrecision: number;
}

/**
 * Archetype-Aware Finite State Machine AI Opponent:
 * - Perimeter Snipers (Curry #30, Luka #77): Relocate along 2PT Three-Point Arc for open +2 PT shots;
 *   use Dribble Dash or Push-Off Strike if crowded!
 * - Paint Slashers & Titans (Giannis #34, LeBron #23, Edwards #5, Wembanyama #1): Attack downhill into
 *   Paint Area for Kinetic Slam Dunks / +1 PT finishes, weaving with Dribble Dash when approached!
 * - Defense: Shades ball-carrier, challenges with Kinetic Strike when close, and times Aerial Jump Blocks!
 */
export class AIOpponent {
  public config: AIDifficultyConfig;
  private shotDecisionCooldown = 0.6;
  private brawlerCheckTimer = 0.35;
  private blockReactionTimer = -1;
  private wasPlayerShootingLastFrame = false;

  private offenseTargetXZ = new THREE.Vector2(0, 5.2);
  private planStyle: 'ARC_2PT' | 'DRIVE_PAINT' = 'DRIVE_PAINT';
  private strafeSeed = 0;

  constructor(tier: AIDifficultyTier = 'pro') {
    this.config = AI_DIFFICULTY_PRESETS[tier];
  }

  public setDifficulty(tier: AIDifficultyTier): void {
    this.config = AI_DIFFICULTY_PRESETS[tier];
  }

  private isSniperArchetype(char: NBACharacterData): boolean {
    return char.id === 'stephen-curry' || char.id === 'luka-doncic' || char.stats.twoPointArc >= 92;
  }

  public resetPossessionPlan(aiCharacter: NBACharacterData): void {
    const isSniper = this.isSniperArchetype(aiCharacter);
    const twoPtTendency = isSniper
      ? 0.78
      : aiCharacter.stats.twoPointArc >= 85
      ? 0.34
      : 0.14;

    this.planStyle = Math.random() < twoPtTendency ? 'ARC_2PT' : 'DRIVE_PAINT';
    this.strafeSeed = (Math.random() - 0.5) * 2.2;
    this.pickNewOffenseSpot(aiCharacter, 0);
    this.shotDecisionCooldown = 0.6 + this.config.reactionDelaySec;
  }

  private pickNewOffenseSpot(aiCharacter: NBACharacterData, avoidPlayerX: number): void {
    const southHoopZ = COURT_DIMENSIONS.length / 2 - COURT_DIMENSIONS.rimOffsetFromBaseline; // +12.425

    if (this.planStyle === 'ARC_2PT') {
      // Pick wing or top of arc opposite to where Player defender is shading!
      const preferredSign = avoidPlayerX > 0.6 ? -1 : avoidPlayerX < -0.6 ? 1 : Math.random() < 0.5 ? -1 : 1;
      const angle = preferredSign * (0.28 + Math.random() * 0.72);
      const extraCurryRange =
        aiCharacter.id === 'stephen-curry' ? 0.85 : 0.55;
      const r = COURT_DIMENSIONS.threePointRadius + extraCurryRange;
      const tx = THREE.MathUtils.clamp(Math.sin(angle) * r, -6.1, 6.1);
      const tz = southHoopZ - Math.cos(angle) * r;
      this.offenseTargetXZ.set(tx, tz);
    } else {
      const tx = (Math.random() - 0.5) * 2.0;
      const tz = southHoopZ - 2.3;
      this.offenseTargetXZ.set(tx, tz);
    }
  }

  public update(ctx: AIContextInput): AIDecisionOutput {
    const out: AIDecisionOutput = {
      moveDirXZ: new THREE.Vector2(0, 0),
      wantsSprint: false,
      wantsShoot: false,
      wantsDunk: false,
      wantsStrike: false,
      wantsDash: false,
      dashDirXZ: new THREE.Vector2(0, 1),
      wantsBlock: false,
      wantsOverdrive: false,
      simulatedMeterPrecision: this.config.shotTimingPrecision,
    };

    if (ctx.aiCombat.isStaggered) {
      return out;
    }

    if (this.shotDecisionCooldown > 0) {
      this.shotDecisionCooldown = Math.max(0, this.shotDecisionCooldown - ctx.dt);
    }
    if (this.brawlerCheckTimer > 0) {
      this.brawlerCheckTimer = Math.max(0, this.brawlerCheckTimer - ctx.dt);
    }

    const distToPlayer = Math.hypot(
      ctx.playerPos.x - ctx.aiPos.x,
      ctx.playerPos.z - ctx.aiPos.z
    );

    // 1. LOOSE BALL -> Sprint to win Rebound / Steal!
    if (ctx.possession === null && ctx.ballMode === 'LOOSE') {
      const dx = ctx.ballPos.x - ctx.aiPos.x;
      const dz = ctx.ballPos.z - ctx.aiPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.1) {
        out.moveDirXZ.set(dx / dist, dz / dist);
        out.wantsSprint = dist > 1.0;
      }
      return out;
    }

    // =========================================================================
    // 2. AI ON OFFENSE (Attacks South Hoop +12.425)
    // =========================================================================
    if (ctx.possession === 'ai') {
      const distToRim = Math.hypot(ctx.aiPos.x, ctx.aiPos.z - ctx.aiAttackHoopZ);

      // Activate Kinetic Overdrive tactically when Gauge hits 100%!
      if (ctx.aiCombat.overdrive >= 100 && !ctx.aiCombat.overdriveActive && distToRim < 10.5) {
        out.wantsOverdrive = true;
      }

      // Evade incoming Player Kinetic Strike (Ankle-Breaker counter!) or tight pressure via Dribble Dash!
      if (ctx.aiCombat.dashCooldown <= 0) {
        const playerLunging = ctx.playerCombat.strikeTimer > 0 && distToPlayer < 2.35;
        const tightPressureOnDrive =
          this.planStyle === 'DRIVE_PAINT' && distToPlayer < 1.85 && this.brawlerCheckTimer <= 0;
        const sniperCrowded =
          this.planStyle === 'ARC_2PT' && distToPlayer < 1.75 && this.brawlerCheckTimer <= 0;

        if (playerLunging && Math.random() < this.config.dashReflex) {
          // Sidestep juke perpendicular to defender!
          const sideSign = ctx.aiPos.x > 1.5 ? -1 : ctx.aiPos.x < -1.5 ? 1 : Math.random() < 0.5 ? 1 : -1;
          out.wantsDash = true;
          out.dashDirXZ.set(sideSign * 0.85, 0.52).normalize();
          this.brawlerCheckTimer = 0.55;
          return out;
        }

        if ((tightPressureOnDrive || sniperCrowded) && Math.random() < this.config.dashReflex * 0.75) {
          this.brawlerCheckTimer = 0.65;
          if (sniperCrowded) {
            // Relocate to open wing along the 2PT Arc!
            this.pickNewOffenseSpot(ctx.aiCharacter, ctx.playerPos.x);
            const dx = this.offenseTargetXZ.x - ctx.aiPos.x;
            const dz = this.offenseTargetXZ.y - ctx.aiPos.z;
            out.wantsDash = true;
            out.dashDirXZ.set(dx, dz).normalize();
            return out;
          } else {
            // Slasher burst toward rim!
            const sideJuke = ctx.playerPos.x >= ctx.aiPos.x ? -0.7 : 0.7;
            out.wantsDash = true;
            out.dashDirXZ.set(sideJuke, 0.72).normalize();
            return out;
          }
        }
      }

      // Occasional Offensive Push-Off if defender smothers AI ball-handler
      if (
        distToPlayer < 1.35 &&
        ctx.aiCombat.strikeCooldown <= 0 &&
        this.brawlerCheckTimer <= 0 &&
        Math.random() < this.config.strikeFrequency * 0.65
      ) {
        this.brawlerCheckTimer = 0.7;
        out.wantsStrike = true;
        return out;
      }

      // Navigate toward offensive target spot
      let tx = this.offenseTargetXZ.x;
      const tz = this.offenseTargetXZ.y;

      if (this.planStyle === 'DRIVE_PAINT' && distToPlayer < 2.3) {
        tx += Math.sin(ctx.elapsed * 3.4 + this.strafeSeed) * 1.85;
        tx = THREE.MathUtils.clamp(tx, -5.8, 5.8);
      }

      const dx = tx - ctx.aiPos.x;
      const dz = tz - ctx.aiPos.z;
      const distToTarget = Math.hypot(dx, dz);

      if (distToTarget > 0.32) {
        out.moveDirXZ.set(dx / distToTarget, dz / distToTarget);
        out.wantsSprint = this.planStyle === 'DRIVE_PAINT' || distToTarget > 3.0;
      }

      if (this.shotDecisionCooldown <= 0) {
        // 1. Kinetic Slam Dunk check (uses Overdrive extended dunk range if active!)
        if (
          distToRim <= ctx.maxDunkRange &&
          distToRim >= 0.85 &&
          (this.planStyle === 'DRIVE_PAINT' || ctx.aiCombat.overdriveActive) &&
          ctx.aiCharacter.stats.paintDunk >= 80
        ) {
          out.wantsDunk = true;
          out.wantsSprint = true;
          this.shotDecisionCooldown = 1.4;
          return out;
        }

        // 2. Sniper 2PT Arc Shot OR Open Mid-Range Pull-Up
        const isCurryOverdrive =
          ctx.aiCombat.overdriveActive && ctx.aiCharacter.id === 'stephen-curry';
        const maxShootRange = isCurryOverdrive ? 11.2 : 8.6;

        const arrivedAndOpen = distToTarget < 0.85 && distToPlayer > 1.55;
        const wideOpenLook = distToRim <= maxShootRange && distToPlayer > 2.55;

        // If sniper is heavily contested at current 2PT spot, relocate along arc first!
        if (this.planStyle === 'ARC_2PT' && distToTarget < 0.9 && distToPlayer <= 1.55) {
          this.pickNewOffenseSpot(ctx.aiCharacter, ctx.playerPos.x);
          this.shotDecisionCooldown = 0.45;
          return out;
        }

        if (arrivedAndOpen || wideOpenLook) {
          out.wantsShoot = true;
          const jitter = (Math.random() - 0.5) * 0.22;
          out.simulatedMeterPrecision = THREE.MathUtils.clamp(
            this.config.shotTimingPrecision + (ctx.aiCombat.overdriveActive ? 0.12 : 0) + jitter,
            0.38,
            0.99
          );
          this.shotDecisionCooldown = 1.5;
          return out;
        }
      }

      return out;
    }

    // =========================================================================
    // 3. AI ON DEFENSE (Guards Player attacking North Hoop -12.425)
    // =========================================================================
    // Detect Player jumping to shoot or dunk -> Queue Aerial Jump Block reaction!
    if (ctx.playerIsShootingOrDunking && !this.wasPlayerShootingLastFrame) {
      if (distToPlayer < 2.65 && Math.random() < this.config.blockReflex) {
        this.blockReactionTimer = this.config.reactionDelaySec * 0.65;
      }
    }
    this.wasPlayerShootingLastFrame = ctx.playerIsShootingOrDunking;

    if (this.blockReactionTimer >= 0) {
      this.blockReactionTimer -= ctx.dt;
      if (this.blockReactionTimer <= 0) {
        this.blockReactionTimer = -1;
        if (distToPlayer < 2.75) {
          out.wantsBlock = true;
          return out;
        }
      }
    }

    // Defensive Overdrive activation for Victor Wembanyama (giant block/steal aura) or Luka (slow driving player!)
    if (
      ctx.aiCombat.overdrive >= 100 &&
      !ctx.aiCombat.overdriveActive &&
      (ctx.aiCharacter.id === 'victor-wembanyama' || ctx.aiCharacter.id === 'luka-doncic') &&
      distToPlayer < 3.2
    ) {
      out.wantsOverdrive = true;
    }

    // Defensive Kinetic Strike / Shoulder Check attempt when close to ball-carrier
    if (
      ctx.possession === 'player' &&
      !ctx.playerIsShootingOrDunking &&
      distToPlayer <= 1.52 &&
      ctx.aiCombat.strikeCooldown <= 0 &&
      this.brawlerCheckTimer <= 0
    ) {
      this.brawlerCheckTimer = 0.52 + this.config.reactionDelaySec;
      if (Math.random() < this.config.strikeFrequency) {
        out.wantsStrike = true;
        return out;
      }
    }

    // Shade between Player and North Rim at tactical contest distance
    const toRimX = 0 - ctx.playerPos.x;
    const toRimZ = ctx.playerAttackHoopZ - ctx.playerPos.z;
    const toRimDist = Math.hypot(toRimX, toRimZ) || 1;

    const cushion = Math.min(this.config.defenseTightness, toRimDist * 0.52);
    const guardX = ctx.playerPos.x + (toRimX / toRimDist) * cushion;
    const guardZ = ctx.playerPos.z + (toRimZ / toRimDist) * cushion;

    const dx = guardX - ctx.aiPos.x;
    const dz = guardZ - ctx.aiPos.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.16) {
      out.moveDirXZ.set(dx / dist, dz / dist);
      out.wantsSprint = dist > 2.0;
    }

    return out;
  }
}
