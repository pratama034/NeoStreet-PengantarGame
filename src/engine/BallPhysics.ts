import * as THREE from 'three';
import { COURT_DIMENSIONS, type CourtDimensions } from '../data/arenaConfig';

export type BallStateMode = 'SHOWCASE' | 'DRIBBLE' | 'HELD' | 'FLIGHT' | 'SWISH_DROP' | 'LOOSE';
export type HoopSide = 'north' | 'south';
export type MatchActorId = 'player' | 'ai';

export interface ScoreEventPayload {
  shooter: MatchActorId;
  points: 1 | 2;
  hoopSide: HoopSide;
  isDunk: boolean;
  isPerfectGreen: boolean;
}

export interface BallPhysicsCallbacks {
  onScore?: (event: ScoreEventPayload) => void;
  onRimClank?: (hoopSide: HoopSide) => void;
  onDribbleBounce?: () => void;
  onOutOfBoundsReturn?: (resetPos: THREE.Vector3) => void;
}

export interface LaunchShotParams {
  startPos: THREE.Vector3;
  targetHoopSide: HoopSide;
  willMake: boolean;
  shotPoints: 1 | 2;
  shooter: MatchActorId;
  isPerfectGreen: boolean;
  isOverdrive?: boolean;
  shooterPrimaryHex?: string;
  missBias?: 'short' | 'long' | 'left' | 'right';
}

/**
 * 3D Basketball Mesh + Dribble Sync + Parabolic Shot Trajectory + Rim/Backboard Rebound + Out-of-Bounds Safety.
 */
export class BallPhysics {
  public static readonly BALL_RADIUS = 0.145;

  public readonly mesh: THREE.Group;
  public readonly position = new THREE.Vector3(0, 0.25, 0);
  public readonly velocity = new THREE.Vector3(0, 0, 0);
  public mode: BallStateMode = 'SHOWCASE';

  private readonly dims: CourtDimensions;
  private callbacks: BallPhysicsCallbacks = {};

  // Visual components
  private ballCore: THREE.Mesh;
  private ballMaterial: THREE.MeshStandardMaterial;
  private floorRing: THREE.Mesh;
  private floorRingMat: THREE.MeshStandardMaterial;
  private trailLine: THREE.Line;
  private trailGeo: THREE.BufferGeometry;
  private trailMat: THREE.LineBasicMaterial;
  private trailHistory: THREE.Vector3[] = [];
  private readonly maxTrailPoints = 28;

  // Dribble bounce detection
  private prevDribbleSin = 0;

  // Flight parabolic state
  private flightStart = new THREE.Vector3();
  private flightEnd = new THREE.Vector3();
  private flightElapsed = 0;
  private flightDuration = 0.9;
  private flightArcBoost = 1.8;
  private flightWillMake = true;
  private flightPoints: 1 | 2 = 1;
  private flightShooter: MatchActorId = 'player';
  private flightHoopSide: HoopSide = 'north';
  private flightPerfectGreen = false;
  private flightOverdrive = false;
  private flightMissBias: 'short' | 'long' | 'left' | 'right' = 'short';

  // Loose / Swish timers & anti-double-score lock
  private looseTimer = 0;
  private pickupCooldown = 0;
  private lastTouchActor: MatchActorId = 'player';
  private hasScoredCurrentPlay = false;
  private cosmeticOverrideHex: string | null = null;

  constructor(accentHex = '#00f0ff', dims: CourtDimensions = COURT_DIMENSIONS) {
    this.dims = dims;
    this.mesh = new THREE.Group();
    this.mesh.name = 'KineticBasketballRoot';

    const { albedoTex, seamEmissiveTex } = this.createBasketballTextures();

    const ballGeo = new THREE.SphereGeometry(BallPhysics.BALL_RADIUS, 32, 32);
    this.ballMaterial = new THREE.MeshStandardMaterial({
      map: albedoTex,
      roughness: 0.72,
      metalness: 0.04,
      emissive: new THREE.Color(accentHex),
      emissiveMap: seamEmissiveTex,
      emissiveIntensity: 0.14,
    });

    this.ballCore = new THREE.Mesh(ballGeo, this.ballMaterial);
    this.ballCore.castShadow = true;
    this.ballCore.receiveShadow = true;
    this.mesh.add(this.ballCore);

    // Subtle ground target ring projected onto concrete directly below ball
    const ringGeo = new THREE.RingGeometry(0.16, 0.21, 32);
    this.floorRingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E5E7EB'),
      roughness: 0.9,
      metalness: 0.02,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.floorRing = new THREE.Mesh(ringGeo, this.floorRingMat);
    this.floorRing.rotation.x = -Math.PI / 2;
    this.floorRing.position.set(0, 0.014, 0);
    this.mesh.add(this.floorRing);

    // 3D Glowing Flight Trail Ribbon
    this.trailGeo = new THREE.BufferGeometry();
    const initialTrail = new Float32Array(this.maxTrailPoints * 3);
    this.trailGeo.setAttribute('position', new THREE.BufferAttribute(initialTrail, 3));
    this.trailMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(accentHex),
      transparent: true,
      opacity: 0.82,
    });
    this.trailLine = new THREE.Line(this.trailGeo, this.trailMat);
    this.trailLine.frustumCulled = false;
    this.trailLine.visible = false;
    this.mesh.add(this.trailLine);

    this.setPosition(0, 0.25, 0);
  }

  public setCallbacks(cb: BallPhysicsCallbacks): void {
    this.callbacks = cb;
  }

  /**
   * Generates classic 8-panel pebbled orange basketball albedo CanvasTexture
   * PLUS a dedicated white-on-black seam mask so panel lines glow dynamically in the holder's neon color!
   */
  private createBasketballTextures(): {
    albedoTex: THREE.CanvasTexture;
    seamEmissiveTex: THREE.CanvasTexture;
  } {
    // 1. Albedo Texture
    const cCanvas = document.createElement('canvas');
    cCanvas.width = 512;
    cCanvas.height = 256;
    const ctx = cCanvas.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#e8590c');
    grad.addColorStop(0.5, '#ea580c');
    grad.addColorStop(1, '#9a3412');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Leather pebble grain
    ctx.fillStyle = 'rgba(20, 8, 4, 0.26)';
    for (let i = 0; i < 2600; i++) {
      const x = (i * 73) % 512;
      const y = (i * 137) % 256;
      ctx.fillRect(x, y, 2, 2);
    }

    // Classic black panel channels
    ctx.strokeStyle = '#10131c';
    ctx.lineWidth = 11;
    this.strokeClassicBasketballSeams(ctx);

    // 2. Seam Neon Emissive Mask (White seams on pure black)
    const eCanvas = document.createElement('canvas');
    eCanvas.width = 512;
    eCanvas.height = 256;
    const eCtx = eCanvas.getContext('2d')!;
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, 512, 256);

    eCtx.strokeStyle = '#ffffff';
    eCtx.lineWidth = 4.5;
    this.strokeClassicBasketballSeams(eCtx);

    const albedoTex = new THREE.CanvasTexture(cCanvas);
    albedoTex.colorSpace = THREE.SRGBColorSpace;
    albedoTex.needsUpdate = true;

    const seamEmissiveTex = new THREE.CanvasTexture(eCanvas);
    seamEmissiveTex.needsUpdate = true;

    return { albedoTex, seamEmissiveTex };
  }

  private strokeClassicBasketballSeams(ctx: CanvasRenderingContext2D): void {
    ctx.beginPath();
    // Equatorial & Meridian seams
    ctx.moveTo(0, 128);
    ctx.lineTo(512, 128);
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 256);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 256);
    ctx.moveTo(512, 0);
    ctx.lineTo(512, 256);
    ctx.stroke();

    // Two classic curved side panel ellipses
    ctx.beginPath();
    ctx.ellipse(128, 128, 74, 118, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(384, 128, 74, 118, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  /** Optional purely cosmetic ball seam & flight trail tint earned in Rival Run */
  public setCosmeticTint(hex: string | null): void {
    this.cosmeticOverrideHex = hex;
    if (hex) {
      this.ballMaterial.emissive.set(hex);
      this.ballMaterial.emissiveIntensity = 0.24;
      this.trailMat.color.set(hex);
    } else {
      this.ballMaterial.emissiveIntensity = 0.14;
    }
  }

  /** Subtly updates ball seam accent & flight trail without glaring emissive floor light */
  public setAccentColor(hex: string): void {
    const activeHex = this.cosmeticOverrideHex ?? hex;
    this.ballMaterial.emissive.set(activeHex);
    this.floorRingMat.color.set('#E5E7EB');
    this.trailMat.color.set(activeHex);
  }

  public setPosition(x: number, y: number, z: number): void {
    this.position.set(x, y, z);
    this.ballCore.position.copy(this.position);
    this.floorRing.position.set(x, 0.014, z);
  }

  public getHoopRimCenter(hoopSide: HoopSide): THREE.Vector3 {
    const hoopZ =
      (hoopSide === 'north' ? -1 : 1) * (this.dims.length / 2 - this.dims.rimOffsetFromBaseline);
    return new THREE.Vector3(0, this.dims.rimHeight, hoopZ);
  }

  public canBePickedUp(): boolean {
    return this.mode === 'LOOSE' && this.pickupCooldown <= 0;
  }

  public attachToCarrier(actor: MatchActorId, accentHex: string): void {
    this.mode = 'DRIBBLE';
    this.lastTouchActor = actor;
    this.hasScoredCurrentPlay = false;
    this.velocity.set(0, 0, 0);
    this.looseTimer = 0;
    this.pickupCooldown = 0;
    this.trailHistory = [];
    this.trailLine.visible = false;
    this.setAccentColor(accentHex);
  }

  /** Locks ball directly in shooter/dunker hand during jump gather or dunk flight */
  public updateHeldInHand(handWorldPos: THREE.Vector3, dt: number): void {
    this.mode = 'HELD';
    this.setPosition(handWorldPos.x, handWorldPos.y, handWorldPos.z);
    this.ballCore.rotation.x += dt * 2.5;
    this.pushTrailPoint(this.position);
    this.trailLine.visible = true;
    this.updateFloorIndicator();
  }

  /**
   * Synchronizes ball bounce between asphalt floor and carrier's dribbling hand!
   */
  public updateDribble(
    handWorldPos: THREE.Vector3,
    carrierForwardDir: THREE.Vector3,
    elapsed: number,
    isSprinting: boolean
  ): void {
    this.mode = 'DRIBBLE';
    this.trailLine.visible = false;
    this.trailHistory = [];

    const freq = isSprinting ? 8.8 : 6.2;
    const rawSin = Math.sin(elapsed * freq);
    const bounce = Math.abs(rawSin);

    // Detect floor impact trough (rawSin crosses 0) to trigger dribble thump audio
    if ((this.prevDribbleSin < 0 && rawSin >= 0) || (this.prevDribbleSin > 0 && rawSin <= 0)) {
      this.callbacks.onDribbleBounce?.();
    }
    this.prevDribbleSin = rawSin;

    const minFloorY = BallPhysics.BALL_RADIUS;
    const maxHandY = Math.max(minFloorY + 0.25, handWorldPos.y - 0.04);
    const ballY = minFloorY + Math.pow(bounce, 0.78) * (maxHandY - minFloorY);

    // Lead slightly ahead when sprinting
    const leadOffset = isSprinting ? 0.16 : 0.06;
    const bx = handWorldPos.x + carrierForwardDir.x * leadOffset;
    const bz = handWorldPos.z + carrierForwardDir.z * leadOffset;

    this.setPosition(bx, ballY, bz);
    this.ballCore.rotation.x = elapsed * (isSprinting ? 9 : 5);
    this.ballCore.rotation.z = elapsed * 2.2;
    this.updateFloorIndicator();
  }

  /**
   * Launches 3D parabolic basketball trajectory toward target hoop!
   */
  public launchShot(params: LaunchShotParams): void {
    this.mode = 'FLIGHT';
    this.hasScoredCurrentPlay = false;
    this.lastTouchActor = params.shooter;
    this.flightShooter = params.shooter;
    this.flightHoopSide = params.targetHoopSide;
    this.flightWillMake = params.willMake;
    this.flightPoints = params.shotPoints;
    this.flightPerfectGreen = params.isPerfectGreen;
    this.flightOverdrive = Boolean(params.isOverdrive);
    this.flightMissBias = params.missBias ?? 'short';

    this.flightStart.copy(params.startPos);

    const rimCenter = this.getHoopRimCenter(params.targetHoopSide);
    const inwardSign = params.targetHoopSide === 'north' ? 1 : -1;

    if (params.willMake) {
      // Dead-center swish target
      this.flightEnd.set(rimCenter.x, rimCenter.y + 0.04, rimCenter.z);
    } else {
      // Realistic rim iron or acrylic backboard impact coordinates
      const r = this.dims.rimRadius;
      if (this.flightMissBias === 'short') {
        this.flightEnd.set((Math.random() - 0.5) * 0.16, rimCenter.y + 0.02, rimCenter.z + inwardSign * r);
      } else if (this.flightMissBias === 'long') {
        // Hits high off backboard glass or back iron
        this.flightEnd.set((Math.random() - 0.5) * 0.25, rimCenter.y + 0.28, rimCenter.z - inwardSign * (r + 0.1));
      } else if (this.flightMissBias === 'left') {
        this.flightEnd.set(-r * 1.02, rimCenter.y + 0.03, rimCenter.z + inwardSign * 0.06);
      } else {
        this.flightEnd.set(r * 1.02, rimCenter.y + 0.03, rimCenter.z + inwardSign * 0.06);
      }
    }

    const horizDist = Math.hypot(
      this.flightEnd.x - this.flightStart.x,
      this.flightEnd.z - this.flightStart.z
    );

    this.flightDuration = THREE.MathUtils.clamp(0.68 + horizDist * 0.056, 0.7, 1.36);
    this.flightArcBoost = THREE.MathUtils.clamp(1.05 + horizDist * 0.21, 1.15, 2.95);
    this.flightElapsed = 0;

    if (params.isOverdrive && params.shooterPrimaryHex) {
      this.setAccentColor(params.shooterPrimaryHex);
    } else if (params.isPerfectGreen) {
      this.setAccentColor('#00ffa3');
    }

    this.trailHistory = [];
    this.pushTrailPoint(this.flightStart);
    this.trailLine.visible = true;
  }

  public isEnergizedFlight(): boolean {
    return this.mode === 'FLIGHT' && (this.flightPerfectGreen || this.flightOverdrive);
  }

  public isOverdriveFlight(): boolean {
    return this.mode === 'FLIGHT' && this.flightOverdrive;
  }

  /**
   * Executes an explosive Kinetic Slam Dunk directly through the target rim!
   */
  public executeDunkSlam(shooter: MatchActorId, targetHoopSide: HoopSide): void {
    if (this.hasScoredCurrentPlay) return;
    this.hasScoredCurrentPlay = true;

    const rimCenter = this.getHoopRimCenter(targetHoopSide);
    this.lastTouchActor = shooter;
    this.setPosition(rimCenter.x, rimCenter.y - 0.04, rimCenter.z);
    this.velocity.set((Math.random() - 0.5) * 0.4, -8.8, (targetHoopSide === 'north' ? 1 : -1) * 0.5);
    this.mode = 'SWISH_DROP';
    this.pickupCooldown = 1.3;
    this.trailLine.visible = true;

    this.callbacks.onScore?.({
      shooter,
      points: 1,
      hoopSide: targetHoopSide,
      isDunk: true,
      isPerfectGreen: true,
    });
  }

  /** Returns normalized 0..1 progress along parabolic shot flight */
  public getFlightProgress(): number {
    if (this.mode !== 'FLIGHT' || this.flightDuration <= 0) return 0;
    return THREE.MathUtils.clamp(this.flightElapsed / this.flightDuration, 0, 1);
  }

  public getFlightShooter(): MatchActorId {
    return this.flightShooter;
  }

  /**
   * Pops the ball loose when a ball-carrier suffers a GUARD BREAK or Direct Kinetic Steal!
   */
  public popLooseFromStrip(origin: THREE.Vector3, towardDefenderDirXZ: THREE.Vector2): void {
    this.mode = 'LOOSE';
    this.looseTimer = 0;
    this.pickupCooldown = 0.08;
    this.setPosition(origin.x, Math.max(0.85, origin.y), origin.z);
    this.velocity.set(
      towardDefenderDirXZ.x * 2.6 + (Math.random() - 0.5) * 0.8,
      2.1,
      towardDefenderDirXZ.y * 2.6 + (Math.random() - 0.5) * 0.8
    );
    this.setAccentColor('#ff7b00');
  }

  /**
   * Violently swats an airborne shot or dunk downward to the asphalt floor on an Aerial Jump Block!
   */
  public swatBlockedBall(swatOrigin: THREE.Vector3, swatDirXZ: THREE.Vector2): void {
    this.mode = 'LOOSE';
    this.looseTimer = 0;
    this.pickupCooldown = 0.14;
    this.setPosition(swatOrigin.x, Math.max(1.2, swatOrigin.y), swatOrigin.z);
    this.velocity.set(
      swatDirXZ.x * 5.8 + (Math.random() - 0.5) * 1.4,
      -6.2,
      swatDirXZ.y * 5.8 + (Math.random() - 0.5) * 1.4
    );
    this.trailLine.visible = true;
    this.setAccentColor('#ff2a85');
  }

  /** Updates FLIGHT, SWISH_DROP, and LOOSE rebound physics per frame */
  public updatePhysics(dt: number): void {
    if (this.pickupCooldown > 0) {
      this.pickupCooldown = Math.max(0, this.pickupCooldown - dt);
    }

    if (this.mode === 'FLIGHT') {
      this.flightElapsed += dt;
      const u = Math.min(1, this.flightElapsed / this.flightDuration);

      // Exact constant-gravity Newtonian parabola from startPos to flightEnd
      const x = THREE.MathUtils.lerp(this.flightStart.x, this.flightEnd.x, u);
      const z = THREE.MathUtils.lerp(this.flightStart.z, this.flightEnd.z, u);
      const y =
        (1 - u) * this.flightStart.y +
        u * this.flightEnd.y +
        4 * this.flightArcBoost * u * (1 - u);

      this.setPosition(x, y, z);

      // Crisp shooter backspin
      this.ballCore.rotation.x -= dt * 13.5;
      this.pushTrailPoint(this.position);
      this.updateFloorIndicator();

      if (u >= 1) {
        if (this.flightWillMake) {
          // Swish cleanly down through the 3D mesh net! (Guarded against double-scoring)
          this.mode = 'SWISH_DROP';
          this.velocity.set(0, -3.9, (this.flightHoopSide === 'north' ? 1 : -1) * 0.35);
          this.pickupCooldown = 1.35;
          if (!this.hasScoredCurrentPlay) {
            this.hasScoredCurrentPlay = true;
            this.callbacks.onScore?.({
              shooter: this.flightShooter,
              points: this.flightPoints,
              hoopSide: this.flightHoopSide,
              isDunk: false,
              isPerfectGreen: this.flightPerfectGreen,
            });
          }
        } else {
          // Missed shot! Realistic clank & 3D rebound bounce into LOOSE ball!
          this.callbacks.onRimClank?.(this.flightHoopSide);
          const inward = this.flightHoopSide === 'north' ? 1 : -1;
          const biasVx =
            this.flightMissBias === 'left'
              ? -2.2
              : this.flightMissBias === 'right'
              ? 2.2
              : (Math.random() - 0.5) * 3.8;
          const popVy = this.flightMissBias === 'long' ? 2.2 + Math.random() * 1.4 : 2.9 + Math.random() * 1.8;
          const bounceVz = inward * (2.1 + Math.random() * 2.9);

          this.velocity.set(biasVx, popVy, bounceVz);
          this.mode = 'LOOSE';
          this.looseTimer = 0;
          this.pickupCooldown = 0.16;
          this.setAccentColor('#ff7b00');
        }
      }
      return;
    }

    if (this.mode === 'SWISH_DROP' || this.mode === 'LOOSE') {
      const gravity = -16.8;
      this.velocity.y += gravity * dt;

      const nextX = this.position.x + this.velocity.x * dt;
      let nextY = this.position.y + this.velocity.y * dt;
      let nextZ = this.position.z + this.velocity.z * dt;

      // Floor collision & realistic bounce damping
      if (nextY <= BallPhysics.BALL_RADIUS) {
        nextY = BallPhysics.BALL_RADIUS;
        if (Math.abs(this.velocity.y) > 0.48) {
          this.velocity.y = Math.abs(this.velocity.y) * 0.64;
          if (this.mode === 'LOOSE') {
            this.callbacks.onDribbleBounce?.();
          }
        } else {
          this.velocity.y = 0;
        }
        this.velocity.x *= Math.pow(0.45, dt);
        this.velocity.z *= Math.pow(0.45, dt);
      }

      // Backboard plane reflection so loose rebounds never phase behind the glass
      const halfL = this.dims.length / 2;
      const boardZAbs = halfL - this.dims.rimOffsetFromBaseline + this.dims.rimRadius + 0.13; // ~12.795
      if (
        Math.abs(nextX) <= this.dims.backboardWidth / 2 + BallPhysics.BALL_RADIUS &&
        nextY >= 2.75 &&
        nextY <= 4.1
      ) {
        if (nextZ < -boardZAbs + BallPhysics.BALL_RADIUS && this.velocity.z < 0) {
          nextZ = -boardZAbs + BallPhysics.BALL_RADIUS;
          this.velocity.z = Math.abs(this.velocity.z) * 0.7;
        } else if (nextZ > boardZAbs - BallPhysics.BALL_RADIUS && this.velocity.z > 0) {
          nextZ = boardZAbs - BallPhysics.BALL_RADIUS;
          this.velocity.z = -Math.abs(this.velocity.z) * 0.7;
        }
      }

      this.setPosition(nextX, nextY, nextZ);
      this.ballCore.rotation.x += this.velocity.z * dt * 3.2;
      this.ballCore.rotation.z -= this.velocity.x * dt * 3.2;

      if (this.mode === 'SWISH_DROP') {
        this.pushTrailPoint(this.position);
      } else {
        this.looseTimer += dt;
        if (this.trailHistory.length > 0) {
          this.trailHistory.shift();
          this.refreshTrailGeometry();
        } else {
          this.trailLine.visible = false;
        }

        // OUT-OF-BOUNDS & ANTI-STUCK SAFETY SYSTEM
        this.enforceOutOfBoundsSafety();
      }

      this.updateFloorIndicator();
    }
  }

  /**
   * Guarantees a LOOSE ball NEVER gets stuck in corners/stanchions or leaves the playable court!
   */
  private enforceOutOfBoundsSafety(): void {
    // Soft playable court walls inside character reach (characters clamp at ±7.25m x ±13.75m)
    const softMaxX = this.dims.width / 2 - 0.32;  // 7.18m
    const softMaxZ = this.dims.length / 2 - 0.32; // 13.68m

    const isInvalid =
      Number.isNaN(this.position.x) ||
      Number.isNaN(this.position.y) ||
      Number.isNaN(this.position.z);

    if (isInvalid || this.position.y < -0.5 || this.position.y > 18 || this.looseTimer > 6.5) {
      const safeX = isInvalid ? 0 : THREE.MathUtils.clamp(this.position.x * 0.72, -5.0, 5.0);
      const safeZ = isInvalid ? 0 : THREE.MathUtils.clamp(this.position.z * 0.75, -9.6, 9.6);
      this.setPosition(safeX, 1.15, safeZ);
      this.velocity.set(-safeX * 0.25, 1.8, -safeZ * 0.2);
      this.looseTimer = 0;
      this.pickupCooldown = 0.08;
      this.callbacks.onOutOfBoundsReturn?.(this.position.clone());
      return;
    }

    let bouncedInward = false;

    if (Math.abs(this.position.x) > softMaxX) {
      const signX = Math.sign(this.position.x) || 1;
      this.position.x = signX * (softMaxX - 0.04);
      this.velocity.x = -signX * Math.max(1.85, Math.abs(this.velocity.x) * 0.65);
      bouncedInward = true;
    }

    if (Math.abs(this.position.z) > softMaxZ) {
      const signZ = Math.sign(this.position.z) || 1;
      this.position.z = signZ * (softMaxZ - 0.04);
      this.velocity.z = -signZ * Math.max(1.85, Math.abs(this.velocity.z) * 0.65);
      bouncedInward = true;
    }

    // Prevent ball from resting directly under the hoop stanchion behind the backboard
    if (Math.abs(this.position.z) > 12.65 && Math.abs(this.position.x) < 1.15 && this.position.y < 1.6) {
      const signZ = Math.sign(this.position.z) || 1;
      this.velocity.z = -signZ * Math.max(2.1, Math.abs(this.velocity.z));
      bouncedInward = true;
    }

    if (bouncedInward) {
      this.setPosition(this.position.x, this.position.y, this.position.z);
    }
  }

  public getLastTouchActor(): MatchActorId {
    return this.lastTouchActor;
  }

  private pushTrailPoint(pt: THREE.Vector3): void {
    this.trailHistory.push(pt.clone());
    if (this.trailHistory.length > this.maxTrailPoints) {
      this.trailHistory.shift();
    }
    this.refreshTrailGeometry();
  }

  private refreshTrailGeometry(): void {
    if (this.trailHistory.length < 2) {
      this.trailLine.visible = false;
      return;
    }
    this.trailLine.visible = true;
    const posAttr = this.trailGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < this.maxTrailPoints; i++) {
      const src = this.trailHistory[Math.min(i, this.trailHistory.length - 1)];
      arr[i * 3] = src.x;
      arr[i * 3 + 1] = src.y;
      arr[i * 3 + 2] = src.z;
    }
    posAttr.needsUpdate = true;
  }

  private updateFloorIndicator(): void {
    const heightAboveFloor = Math.max(0, this.position.y - BallPhysics.BALL_RADIUS);
    const scale = THREE.MathUtils.clamp(1.2 - heightAboveFloor * 0.14, 0.48, 1.25);
    this.floorRing.scale.set(scale, scale, 1);
    this.floorRingMat.opacity = THREE.MathUtils.clamp(0.85 - heightAboveFloor * 0.12, 0.25, 0.85);
  }

  /** Idle rhythmic kinetic hover/bounce for menu arena showcase */
  public updateShowcase(elapsed: number): void {
    this.mode = 'SHOWCASE';
    this.trailLine.visible = false;
    const bounce = Math.abs(Math.sin(elapsed * 2.6));
    this.setPosition(0, 0.15 + bounce * 0.42, 0);
    this.ballCore.rotation.y = elapsed * 1.4;
    this.ballCore.rotation.x = elapsed * 0.7;
    this.updateFloorIndicator();
  }

  public dispose(): void {
    this.mesh.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mat = obj.material as THREE.MeshStandardMaterial;
        mat.map?.dispose();
        mat.emissiveMap?.dispose();
        mat.dispose();
      }
    });
    this.trailGeo.dispose();
    this.trailMat.dispose();
  }
}
