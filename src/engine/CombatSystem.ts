import * as THREE from 'three';
import type { NBACharacterData } from '../data/characters';

export interface CombatFighterState {
  guard: number;              // 0 - 100 (Guard Break at 0 -> 1.2s stagger + drop ball -> 100% restore)
  stamina: number;            // 0 - 100
  overdrive: number;          // 0 - 100% (Press Q at 100% for Signature Overdrive)
  overdriveActive: boolean;
  overdriveTimer: number;     // Safety max duration cap

  // Crowd-control / status timers
  isStaggered: boolean;
  staggerTimer: number;
  staggerReason: 'NONE' | 'GUARD_BREAK' | 'ANKLE_BROKEN';
  slowTimer: number;          // Luka Dončić Magic Time-Warp (50% slow for 2.5s)

  // Active move timers & cooldowns
  strikeTimer: number;
  strikeCooldown: number;
  strikeHasConnected: boolean;
  strikeDirXZ: THREE.Vector2;
  isOffensivePush: boolean;

  dashTimer: number;
  dashInvulnTimer: number;    // Invincibility frames window for Ankle Breaker!
  dashCooldown: number;
  dashDirXZ: THREE.Vector2;

  blockTimer: number;
  blockCooldown: number;
  blockHasSwatted: boolean;

  // Physical knockback velocity
  knockbackVelXZ: THREE.Vector2;
}

export type StrikeOutcomeType =
  | 'MISS'
  | 'ANKLE_BREAKER_COUNTER'
  | 'HYPER_ARMOR_ABSORBED'
  | 'OFFENSIVE_PUSH'
  | 'DEFENSIVE_HIT'
  | 'DIRECT_STEAL'
  | 'GUARD_BREAK';

export interface StrikeResolutionResult {
  outcome: StrikeOutcomeType;
  guardDamage: number;
}

/**
 * Brawler-Basketball Combat Engine:
 * Manages Guard Bar & Guard Break (1.2s stagger), Kinetic Strike / Shoulder Check (Offense & Defense),
 * Dribble Dash & Ankle Breaker counter (1.0s slip + +25% Overdrive), Aerial Jump Block (height & reach scaled),
 * and all 6 unique NBA Star Signature Kinetic Overdrives!
 */
export class CombatSystem {
  public createInitialState(): CombatFighterState {
    return {
      guard: 100,
      stamina: 100,
      overdrive: 0,
      overdriveActive: false,
      overdriveTimer: 0,

      isStaggered: false,
      staggerTimer: 0,
      staggerReason: 'NONE',
      slowTimer: 0,

      strikeTimer: 0,
      strikeCooldown: 0,
      strikeHasConnected: false,
      strikeDirXZ: new THREE.Vector2(0, -1),
      isOffensivePush: false,

      dashTimer: 0,
      dashInvulnTimer: 0,
      dashCooldown: 0,
      dashDirXZ: new THREE.Vector2(0, -1),

      blockTimer: 0,
      blockCooldown: 0,
      blockHasSwatted: false,

      knockbackVelXZ: new THREE.Vector2(0, 0),
    };
  }

  public addOverdrive(state: CombatFighterState, amount: number): void {
    if (state.overdriveActive) return;
    state.overdrive = Math.min(100, Math.max(0, state.overdrive + amount));
  }

  public canAct(state: CombatFighterState): boolean {
    return !state.isStaggered;
  }

  /**
   * Computes movement speed multiplier factoring in active Overdrives (Anthony Edwards boost)
   * and debuffs (Luka Dončić Magic Time-Warp 50% slow!).
   */
  public getSpeedMultiplier(state: CombatFighterState, char: NBACharacterData): number {
    let mult = 1.0;
    if (state.overdriveActive && char.id === 'anthony-edwards') {
      mult *= 1.3; // Posterizer Thunder max sprint speed
    }
    if (state.slowTimer > 0) {
      mult *= 0.5; // Magic Time-Warp 50% speed reduction
    }
    return mult;
  }

  /**
   * Returns 3D Aerial Jump Block reach radius scaled by NBA height, wingspan, & Defense/Block stat.
   * Victor Wembanyama (2.24m, armLength 1.25, def 99) achieves the largest swat radius in the game!
   */
  public getBlockReachRadius(state: CombatFighterState, char: NBACharacterData): number {
    let radius =
      0.84 +
      (char.proportions.armLength - 0.94) * 1.35 +
      (char.proportions.heightMeters - 1.88) * 0.65 +
      (char.stats.defense / 100) * 0.36;

    if (state.overdriveActive && char.id === 'victor-wembanyama') {
      radius *= 1.42; // Sky-Piercer Slam giant block radius
    }
    return radius;
  }

  /**
   * Returns max dunk take-off distance from rim based on NBA character & active Signature Overdrive.
   */
  public getMaxDunkRange(state: CombatFighterState, char: NBACharacterData): number {
    if (state.overdriveActive) {
      if (char.id === 'lebron-james') return 6.45;          // Tomahawk Shockwave long-range dunk
      if (char.id === 'victor-wembanyama') return 5.85;     // Sky-Piercer Slam
      if (char.id === 'giannis-antetokounmpo') return 5.65; // Thunder Euro-Slam
      if (char.id === 'anthony-edwards') return 5.35;       // Posterizer Thunder
    }
    return 4.55;
  }

  /**
   * Initiates Kinetic Strike / Shoulder Check (J or Right-Click).
   */
  public tryStartStrike(
    state: CombatFighterState,
    dirXZ: THREE.Vector2,
    isBallCarrier: boolean
  ): boolean {
    if (
      state.isStaggered ||
      state.strikeCooldown > 0 ||
      state.strikeTimer > 0 ||
      state.dashTimer > 0 ||
      state.blockTimer > 0
    ) {
      return false;
    }

    const norm = dirXZ.length() > 0.01 ? dirXZ.clone().normalize() : new THREE.Vector2(0, -1);
    state.isOffensivePush = isBallCarrier;
    state.strikeDirXZ.copy(norm);
    state.strikeTimer = isBallCarrier ? 0.22 : 0.26;
    state.strikeCooldown = isBallCarrier ? 0.82 : 0.68;
    state.strikeHasConnected = false;
    return true;
  }

  /**
   * Initiates Dribble Dash / Crossover Evade (K or C) with brief i-frames for Ankle Breaker!
   */
  public tryStartDash(
    state: CombatFighterState,
    char: NBACharacterData,
    dirXZ: THREE.Vector2
  ): boolean {
    const freeStamina = state.overdriveActive && char.id === 'anthony-edwards';
    if (
      state.isStaggered ||
      state.dashCooldown > 0 ||
      state.dashTimer > 0 ||
      state.blockTimer > 0 ||
      (!freeStamina && state.stamina < 14)
    ) {
      return false;
    }

    if (!freeStamina) {
      state.stamina = Math.max(0, state.stamina - 16);
    }

    const norm = dirXZ.length() > 0.01 ? dirXZ.clone().normalize() : new THREE.Vector2(1, 0);
    state.dashDirXZ.copy(norm);
    state.dashTimer = 0.25;
    state.dashInvulnTimer = 0.36; // Crisp i-frame counter window for Ankle Breaker
    // Agile ball-handlers (Curry / Luka / Edwards) recover crossover cooldown slightly faster
    const dribbleFactor = (char.stats.dribble - 80) / 20;
    state.dashCooldown = THREE.MathUtils.clamp(0.84 - dribbleFactor * 0.12, 0.68, 0.88);
    return true;
  }

  /**
   * Initiates Aerial Jump Block (L or E while defending).
   */
  public tryStartBlock(state: CombatFighterState): boolean {
    if (
      state.isStaggered ||
      state.blockCooldown > 0 ||
      state.blockTimer > 0 ||
      state.dashTimer > 0 ||
      state.strikeTimer > 0
    ) {
      return false;
    }

    state.blockTimer = 0.56;
    state.blockCooldown = 0.86;
    state.blockHasSwatted = false;
    return true;
  }

  /**
   * Activates Signature Kinetic Overdrive (Q when Gauge == 100%)!
   * Applies immediate AoE / debuff effects for characters like Luka Dončić & LeBron James.
   */
  public tryActivateOverdrive(
    userState: CombatFighterState,
    userChar: NBACharacterData,
    userPos: THREE.Vector3,
    rivalState: CombatFighterState,
    rivalPos: THREE.Vector3
  ): { activated: boolean; triggeredTimeWarp: boolean; triggeredShockwave: boolean } {
    if (userState.overdrive < 100 || userState.overdriveActive || userState.isStaggered) {
      return { activated: false, triggeredTimeWarp: false, triggeredShockwave: false };
    }

    userState.overdrive = 0;
    userState.overdriveActive = true;
    userState.overdriveTimer = 11.0; // Persists for active possession (capped at 11s)
    userState.guard = 100;
    userState.stamina = 100;

    let triggeredTimeWarp = false;
    let triggeredShockwave = false;

    // Luka Dončić — Magic Time-Warp: Slows opponent movement 50% for 2.5 seconds!
    if (userChar.id === 'luka-doncic') {
      rivalState.slowTimer = 2.5;
      triggeredTimeWarp = true;
    }

    // LeBron James — Initial activation shockwave push if rival is nearby
    if (userChar.id === 'lebron-james') {
      const dx = rivalPos.x - userPos.x;
      const dz = rivalPos.z - userPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 3.6 && dist > 0.01) {
        rivalState.knockbackVelXZ.set((dx / dist) * 7.2, (dz / dist) * 7.2);
        triggeredShockwave = true;
      }
    }

    return { activated: true, triggeredTimeWarp, triggeredShockwave };
  }

  public endOverdriveOnPossessionComplete(state: CombatFighterState): void {
    state.overdriveActive = false;
    state.overdriveTimer = 0;
  }

  /**
   * Resolves hitbox collision when an attacker is mid-Strike against a target fighter!
   */
  public resolveStrikeContact(
    attackerState: CombatFighterState,
    attackerChar: NBACharacterData,
    attackerPos: THREE.Vector3,
    targetState: CombatFighterState,
    targetChar: NBACharacterData,
    targetPos: THREE.Vector3,
    targetInPaintArea: boolean
  ): StrikeResolutionResult {
    if (attackerState.strikeTimer <= 0 || attackerState.strikeHasConnected) {
      return { outcome: 'MISS', guardDamage: 0 };
    }

    const dx = targetPos.x - attackerPos.x;
    const dz = targetPos.z - attackerPos.z;
    const dist = Math.hypot(dx, dz);

    let hitRange = attackerState.isOffensivePush ? 1.68 : 1.55;
    if (attackerState.overdriveActive && attackerChar.id === 'victor-wembanyama') {
      hitRange = 2.15; // Giant steal/strike reach
    }

    if (dist > hitRange) {
      return { outcome: 'MISS', guardDamage: 0 };
    }

    attackerState.strikeHasConnected = true;
    const nx = dist > 0.001 ? dx / dist : attackerState.strikeDirXZ.x;
    const nz = dist > 0.001 ? dz / dist : attackerState.strikeDirXZ.y;

    // 1. CHECK ANKLE BREAKER COUNTER! (Target performed Dribble Dash i-frames right as Strike landed!)
    if (!attackerState.isOffensivePush && targetState.dashInvulnTimer > 0) {
      attackerState.strikeTimer = 0;
      attackerState.isStaggered = true;
      attackerState.staggerTimer = 1.0; // Opponent slips for 1.0s!
      attackerState.staggerReason = 'ANKLE_BROKEN';
      attackerState.knockbackVelXZ.set(-nx * 3.2, -nz * 3.2);

      // +25% Overdrive Gauge bonus to the agile ball-handler!
      this.addOverdrive(targetState, 25);
      return { outcome: 'ANKLE_BREAKER_COUNTER', guardDamage: 0 };
    }

    // 2. OFFENSIVE PUSH-OFF (Ball-carrier creating clean shooting space)
    if (attackerState.isOffensivePush) {
      const pushForce = 5.6 + (attackerChar.stats.power / 100) * 2.8;
      targetState.knockbackVelXZ.set(nx * pushForce, nz * pushForce);
      targetState.guard = Math.max(12, targetState.guard - 15);
      this.addOverdrive(attackerState, 8);
      return { outcome: 'OFFENSIVE_PUSH', guardDamage: 15 };
    }

    // 3. CHECK GIANNIS THUNDER EURO-SLAM HYPER-ARMOR!
    if (
      targetState.overdriveActive &&
      targetChar.id === 'giannis-antetokounmpo' &&
      targetInPaintArea
    ) {
      // Giannis shrugs off the tackle completely and bounces the defender back!
      attackerState.knockbackVelXZ.set(-nx * 5.2, -nz * 5.2);
      return { outcome: 'HYPER_ARMOR_ABSORBED', guardDamage: 0 };
    }

    // 4. DEFENSIVE KINETIC STRIKE / SHOULDER CHECK ON BALL-CARRIER
    // Fragile perimeter guards (e.g. Curry guard 68) take heavier Guard damage than sturdy tanks (Giannis/LeBron/Luka 93-95)
    const powerFactor = attackerChar.stats.power / 100;
    const guardNorm = THREE.MathUtils.clamp((targetChar.stats.guard - 60) / 40, 0, 1);
    const guardMitigation = guardNorm * 19;
    const guardDmg = Math.round(33 + powerFactor * 26 - guardMitigation);

    targetState.guard = Math.max(0, targetState.guard - guardDmg);
    const knockForce = 4.6 + powerFactor * 2.6;
    targetState.knockbackVelXZ.set(nx * knockForce, nz * knockForce);

    // Did Guard reach 0 -> GUARD BREAK! (1.2s stagger + drop ball + 100% guard recovery after!)
    if (targetState.guard <= 0) {
      targetState.guard = 0;
      targetState.isStaggered = true;
      targetState.staggerTimer = 1.2;
      targetState.staggerReason = 'GUARD_BREAK';
      this.addOverdrive(attackerState, 22);
      return { outcome: 'GUARD_BREAK', guardDamage: guardDmg };
    }

    // Small clean Kinetic Steal chance if Wemby Overdrive or target Guard < 28
    const stealChance =
      (attackerState.overdriveActive && attackerChar.id === 'victor-wembanyama' ? 0.35 : 0) +
      (targetState.guard < 28 ? 0.22 : 0.06);

    if (Math.random() < stealChance) {
      this.addOverdrive(attackerState, 16);
      return { outcome: 'DIRECT_STEAL', guardDamage: guardDmg };
    }

    this.addOverdrive(attackerState, 12);
    return { outcome: 'DEFENSIVE_HIT', guardDamage: guardDmg };
  }

  /** Force-shatters opponent's Guard Bar (used by Anthony Edwards' Posterizer Thunder Dunk & LeBron Shockwave) */
  public triggerInstantGuardBreak(targetState: CombatFighterState, pushDirXZ: THREE.Vector2): void {
    targetState.guard = 0;
    targetState.isStaggered = true;
    targetState.staggerTimer = 1.2;
    targetState.staggerReason = 'GUARD_BREAK';
    targetState.knockbackVelXZ.set(pushDirXZ.x * 6.8, pushDirXZ.y * 6.8);
  }

  /** Updates all combat timers, stagger recovery (100% Guard refill), knockback decay, & passive regen */
  public update(state: CombatFighterState, dt: number): void {
    if (state.strikeTimer > 0) state.strikeTimer = Math.max(0, state.strikeTimer - dt);
    if (state.strikeCooldown > 0) state.strikeCooldown = Math.max(0, state.strikeCooldown - dt);

    if (state.dashTimer > 0) state.dashTimer = Math.max(0, state.dashTimer - dt);
    if (state.dashInvulnTimer > 0) state.dashInvulnTimer = Math.max(0, state.dashInvulnTimer - dt);
    if (state.dashCooldown > 0) state.dashCooldown = Math.max(0, state.dashCooldown - dt);

    if (state.blockTimer > 0) state.blockTimer = Math.max(0, state.blockTimer - dt);
    if (state.blockCooldown > 0) state.blockCooldown = Math.max(0, state.blockCooldown - dt);

    if (state.slowTimer > 0) state.slowTimer = Math.max(0, state.slowTimer - dt);

    if (state.overdriveActive) {
      state.overdriveTimer -= dt;
      if (state.overdriveTimer <= 0) {
        state.overdriveActive = false;
        state.overdriveTimer = 0;
      }
    }

    if (state.isStaggered) {
      state.staggerTimer -= dt;
      if (state.staggerTimer <= 0) {
        state.isStaggered = false;
        state.staggerTimer = 0;
        // Guard immediately restores 100% after Guard Break stagger ends!
        if (state.staggerReason === 'GUARD_BREAK') {
          state.guard = 100;
        }
        state.staggerReason = 'NONE';
      }
    } else {
      state.guard = Math.min(100, state.guard + dt * 7.5);
    }

    // Decay knockback velocity smoothly
    state.knockbackVelXZ.multiplyScalar(Math.exp(-dt * 9.5));
    if (state.knockbackVelXZ.lengthSq() < 0.01) {
      state.knockbackVelXZ.set(0, 0);
    }
  }
}
