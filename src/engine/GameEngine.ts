import * as THREE from 'three';

import {
  ARENA_THEMES,
  CLEAN_TWILIGHT_PALETTE,
  COURT_DIMENSIONS,
  evaluateShotZone,
  type ArenaLightingTheme,
  type ShotScoreZone,
} from '../data/arenaConfig';
import type { NBACharacterData } from '../data/characters';
import {
  createEmptyRoundMetrics,
  type ArenaEventSpec,
  type ArenaEventType,
  type MatchRoundMetrics,
} from '../data/rivalRunData';
import { CourtBuilder } from './CourtBuilder';
import { BallPhysics, type MatchActorId, type ScoreEventPayload } from './BallPhysics';
import { VFXManager } from './VFXManager';
import { CharacterRig, type CharacterAnimState } from './CharacterRig';
import { AIOpponent, type AIDifficultyTier } from './AIOpponent';
import { CombatSystem, type CombatFighterState } from './CombatSystem';
import { audioManager } from '../audio/AudioManager';

export type CameraShowcaseView = 'orbit' | 'paint_1pt' | 'arc_2pt' | 'hoop_closeup';
export type EngineSceneMode = 'TITLE' | 'CHARACTER_SELECT' | 'MATCH';
export type MatchPhase = 'TIPOFF_READY' | 'LIVE' | 'CELEBRATION' | 'FINISHED';
export type ShotReleaseGrade =
  | 'GREEN PERFECT'
  | 'SLIGHTLY EARLY'
  | 'SLIGHTLY LATE'
  | 'TOO EARLY'
  | 'TOO LATE';
export type ShotContestLevel = 'OPEN' | 'CONTESTED' | 'SMOTHERED';

export interface FighterBoxStats {
  score: number;
  onePtMade: number;
  onePtAtt: number;
  twoPtMade: number;
  twoPtAtt: number;
  dunks: number;
  rebounds: number;
  steals: number;
  blocks: number;
  guardBreaks: number;
}

export interface FighterCombatHUDSnapshot {
  guard: number;
  stamina: number;
  overdrive: number;
  overdriveActive: boolean;
  isStaggered: boolean;
  staggerReason: 'NONE' | 'GUARD_BREAK' | 'ANKLE_BROKEN';
  isSlowed: boolean;
}

export interface ShotMeterHUDState {
  visible: boolean;
  value: number;
  greenStart: number;
  greenEnd: number;
  screenX: number;
  screenY: number;
  shotPoints: 1 | 2;
  contestLevel: ShotContestLevel;
  lastGrade: ShotReleaseGrade | null;
  lastGradeTimer: number;
}

export interface MatchCalloutBanner {
  id: number;
  title: string;
  subtitle?: string;
  accentHex: string;
}

export interface ActiveArenaEventHUD {
  type: ArenaEventType;
  label: string;
  phase: 'WARNING' | 'ACTIVE';
  remainingSeconds: number;
  playerInsideZone: boolean;
  accentHex: string;
}

export interface PlayableMatchOptions {
  arenaEvent?: ArenaEventSpec | null;
  ballCosmeticHex?: string | null;
  reduceFlashEffects?: boolean;
}

export interface MatchHUDStateSnapshot {
  phase: MatchPhase;
  remainingSeconds: number;
  isOvertime: boolean;
  isClutchTime: boolean;
  possession: MatchActorId | null;
  playerZone: ShotScoreZone;
  playerPointsValue: 1 | 2;
  canDunkNow: boolean;
  playerCombat: FighterCombatHUDSnapshot;
  aiCombat: FighterCombatHUDSnapshot;
  playerStats: FighterBoxStats;
  aiStats: FighterBoxStats;
  shotMeter: ShotMeterHUDState;
  callout: MatchCalloutBanner | null;
  winner: MatchActorId | null;
  roundMetrics: MatchRoundMetrics;
  arenaEvent: ActiveArenaEventHUD | null;
}

export interface EngineTelemetry {
  fps: number;
  activeThemeName: string;
}

interface DunkExecutionState {
  active: boolean;
  elapsed: number;
  duration: number;
  startPos: THREE.Vector3;
  slammed: boolean;
  unblockable: boolean;
}

export class GameEngine {
  private container: HTMLElement;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;

  public readonly court: CourtBuilder;
  public readonly ball: BallPhysics;
  public readonly vfx: VFXManager;

  // 3D Character Select Turntable Showcase Stage
  private sceneMode: EngineSceneMode = 'TITLE';
  private showcaseGroup!: THREE.Group;
  private turntablePivot!: THREE.Group;
  private stageOuterRingMat!: THREE.MeshStandardMaterial;
  private stageInnerRingMat!: THREE.MeshStandardMaterial;
  private stageSpotLight!: THREE.SpotLight;
  private stageRimLight!: THREE.PointLight;
  private stageFrontLight!: THREE.PointLight;
  private rulerMat!: THREE.MeshStandardMaterial;
  private stageGeometries: THREE.BufferGeometry[] = [];
  private stageMaterials: THREE.Material[] = [];
  private stageTextures: THREE.Texture[] = [];
  private activeShowcaseRig: CharacterRig | null = null;

  private turntableAngle = 0.28;
  private userSpinVelocity = 0;
  private isTurntableAutoRotate = true;
  private rigPopScale = 1;

  // Core Match & Brawler Combat Entities (Player attacks North -Z, AI attacks South +Z)
  private matchGroup!: THREE.Group;
  private playerRig: CharacterRig | null = null;
  private aiRig: CharacterRig | null = null;
  private playerChar: NBACharacterData | null = null;
  private aiChar: NBACharacterData | null = null;
  private aiController = new AIOpponent('pro');
  private combat = new CombatSystem();

  private playerCombatState: CombatFighterState = this.combat.createInitialState();
  private aiCombatState: CombatFighterState = this.combat.createInitialState();

  private playerPos = new THREE.Vector3(0, 0, 2.5);
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI;

  private aiPos = new THREE.Vector3(0, 0, -2.5);
  private aiVel = new THREE.Vector3();
  private aiYaw = 0;
  private aiJumpTimer = 0;

  private dashTrailAccum = 0;
  private ballCometAccum = 0;
  private activeFlightUnblockable = false;

  // Jump Shot & Kinetic Slam Dunk states
  private keysPressed = new Set<string>();
  private shotCharging = false;
  private shotMeterValue = 0;
  private shotGreenCenter = 0.74;
  private shotGreenHalfWidth = 0.09;
  private shotGatherZonePoints: 1 | 2 = 1;
  private shotJumpElapsed = 0;
  private lastShotGrade: ShotReleaseGrade | null = null;
  private lastShotGradeTimer = 0;
  private activeShotContestLevel: ShotContestLevel = 'OPEN';

  private playerDunkState: DunkExecutionState = {
    active: false,
    elapsed: 0,
    duration: 0.58,
    startPos: new THREE.Vector3(),
    slammed: false,
    unblockable: false,
  };

  private aiDunkState: DunkExecutionState = {
    active: false,
    elapsed: 0,
    duration: 0.56,
    startPos: new THREE.Vector3(),
    slammed: false,
    unblockable: false,
  };

  // Match Rules, Scoring (1PT Paint / 2PT Arc), Timer (2:00 + Sudden Death OT), & Check-Ball
  private matchPhase: MatchPhase = 'TIPOFF_READY';
  private isPaused = false;
  private hasScoredCurrentPossession = false;
  private remainingTime = 120.0;
  private isOvertime = false;
  private clutchAnnounced = false;
  private possession: MatchActorId | null = 'player';
  private lastStripper: MatchActorId | null = null;
  private celebrationTimer = 0;
  private nextCheckBallOwner: MatchActorId = 'player';
  private tipoffTimer = 0;

  private playerBoxStats: FighterBoxStats = this.createEmptyBoxStats();
  private aiBoxStats: FighterBoxStats = this.createEmptyBoxStats();
  private matchWinner: MatchActorId | null = null;

  // Rival Run optional match telemetry & non-score arena event state
  private lastMatchOptions: PlayableMatchOptions | undefined = undefined;
  private roundMetrics: MatchRoundMetrics = createEmptyRoundMetrics();
  private playerScoreTypesUsed = new Set<'PAINT' | 'ARC' | 'DUNK'>();
  private lastPlayerScoreType: 'PAINT' | 'ARC' | 'DUNK' | null = null;
  private playerAnkleBreakerWindow = 0;
  private playerPushOffWindow = 0;
  private playerDashWindow = 0;
  private playerConsecutiveDashCount = 0;
  private lastPlayerShotContested = false;
  private lastPlayerShotInEventZone = false;

  private activeArenaEventSpec: ArenaEventSpec | null = null;
  private arenaEventHasTriggered = false;
  private arenaEventPhase: 'IDLE' | 'WARNING' | 'ACTIVE' | 'DONE' = 'IDLE';
  private arenaEventTimer = 0;
  private arenaEventZonePos = new THREE.Vector2(0, -6.2);
  private arenaEventZoneRadius = 2.4;
  private arenaEventAccentHex = '#38BDF8';
  private reduceFlashEffects = false;

  private activeCallout: MatchCalloutBanner | null = null;
  private calloutTimer = 0;
  private calloutSeq = 1;

  private onTelemetry?: (telemetry: EngineTelemetry) => void;
  private onMatchHUDUpdate?: (snapshot: MatchHUDStateSnapshot) => void;
  private hudSyncAccumulator = 0;

  private clock = new THREE.Clock();
  private rafId: number | null = null;
  private isDisposed = false;

  // Cinematic camera state
  private cameraView: CameraShowcaseView = 'orbit';
  private orbitAngle = 0.58;
  private currentLookAt = new THREE.Vector3(0, 1.4, 0);
  private targetCameraPos = new THREE.Vector3(17, 7.5, 16);
  private targetLookAt = new THREE.Vector3(0, 1.4, 0);
  private pointerParallax = new THREE.Vector2(0, 0);
  private activeTheme: ArenaLightingTheme = ARENA_THEMES[0];

  private frameCounter = 0;
  private fpsAccumulator = 0;

  private readonly northHoopZ = -(COURT_DIMENSIONS.length / 2 - COURT_DIMENSIONS.rimOffsetFromBaseline); // -12.425
  private readonly southHoopZ = COURT_DIMENSIONS.length / 2 - COURT_DIMENSIONS.rimOffsetFromBaseline;   // +12.425
  private readonly northHoopLookTarget = new THREE.Vector3(0, COURT_DIMENSIONS.rimHeight, -(COURT_DIMENSIONS.length / 2 - COURT_DIMENSIONS.rimOffsetFromBaseline));
  private readonly southHoopLookTarget = new THREE.Vector3(0, COURT_DIMENSIONS.rimHeight, COURT_DIMENSIONS.length / 2 - COURT_DIMENSIONS.rimOffsetFromBaseline);

  constructor(
    container: HTMLElement,
    options?: {
      onTelemetry?: (telemetry: EngineTelemetry) => void;
      onMatchHUDUpdate?: (snapshot: MatchHUDStateSnapshot) => void;
    }
  ) {
    this.container = container;
    this.onTelemetry = options?.onTelemetry;
    this.onMatchHUDUpdate = options?.onMatchHUDUpdate;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

    // Clean Urban Twilight Atmosphere (#1E2532 sky + FogExp2)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1e2532);
    this.scene.fog = new THREE.FogExp2(0x1e2532, 0.014);

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 180);
    this.camera.position.copy(this.targetCameraPos);
    this.camera.lookAt(this.currentLookAt);

    // Direct WebGLRenderer (no heavy UnrealBloomPass) — crisp, eye-friendly, GPU-light
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.setupNaturalTwilightLighting();

    this.court = new CourtBuilder();
    this.scene.add(this.court.root);

    this.ball = new BallPhysics(CLEAN_TWILIGHT_PALETTE.twoPointSubtleHighlight);
    this.bindBallCallbacks();
    this.scene.add(this.ball.mesh);

    this.vfx = new VFXManager('#CBD5E1');
    this.scene.add(this.vfx.group);

    this.buildCharacterShowcaseTurntable();

    this.matchGroup = new THREE.Group();
    this.matchGroup.name = 'CoreMatchActorsGroup';
    this.matchGroup.visible = false;
    this.scene.add(this.matchGroup);

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('contextmenu', this.handleContextMenu);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.start();
  }

  /**
   * Clean Urban Twilight static natural lighting rig:
   * - HemisphereLight(0xCBD5E1, 0x1E293B, 0.85)
   * - DirectionalLight(0xFFF3E0, 1.35) with 1024x1024 PCFSoftShadowMap
   * - 2 static warm floodlight PointLights (0xFFE4B5) mounted on the court light poles
   */
  private setupNaturalTwilightLighting(): void {
    const lightGroup = new THREE.Group();
    lightGroup.name = 'CleanUrbanTwilightLighting';

    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x1e293b, 0.85);
    hemiLight.position.set(0, 26, 0);
    lightGroup.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff3e0, 1.35);
    dirLight.position.set(14, 24, 12);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 65;
    const d = 20;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0006;
    lightGroup.add(dirLight);

    // 2 static warm floodlight poles flanking midcourt (zero colorful mid-match shifts)
    const floodPositions: [number, number, number][] = [
      [-9.5, 8.6, 0],
      [9.5, 8.6, 0],
    ];
    floodPositions.forEach(([x, y, z]) => {
      const warmLamp = new THREE.PointLight(0xffe4b5, 42, 34, 1.35);
      warmLamp.position.set(x, y, z);
      lightGroup.add(warmLamp);
    });

    this.scene.add(lightGroup);
  }

  private createEmptyBoxStats(): FighterBoxStats {
    return {
      score: 0,
      onePtMade: 0,
      onePtAtt: 0,
      twoPtMade: 0,
      twoPtAtt: 0,
      dunks: 0,
      rebounds: 0,
      steals: 0,
      blocks: 0,
      guardBreaks: 0,
    };
  }

  private bindBallCallbacks(): void {
    this.ball.setCallbacks({
      onDribbleBounce: () => {
        if (this.sceneMode === 'MATCH') {
          audioManager.playDribbleBounce(0.85);
        }
      },
      onRimClank: (hoopSide) => {
        this.activeFlightUnblockable = false;
        this.court.triggerRimClank(hoopSide);
        audioManager.playRimClank();
      },
      onOutOfBoundsReturn: () => {
        if (this.sceneMode === 'MATCH' && this.matchPhase === 'LIVE') {
          this.triggerCallout('OUT OF BOUNDS', 'AUTO COURT BALL RESET', '#38bdf8', 1.2);
        }
      },
      onScore: (event) => {
        this.activeFlightUnblockable = false;
        this.handleBasketScored(event);
      },
    });
  }

  private buildCharacterShowcaseTurntable(): void {
    this.showcaseGroup = new THREE.Group();
    this.showcaseGroup.name = 'CharacterSelectTurntableStage';
    this.showcaseGroup.visible = false;

    const pedestalHeight = 0.11;

    // Dark matte concrete studio pedestal (no shiny neon metal)
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#252B36',
      metalness: 0.06,
      roughness: 0.9,
    });
    const baseGeo = new THREE.CylinderGeometry(1.18, 1.32, pedestalHeight, 48);
    this.stageMaterials.push(baseMat);
    this.stageGeometries.push(baseGeo);
    const baseDisc = new THREE.Mesh(baseGeo, baseMat);
    baseDisc.position.y = pedestalHeight / 2;
    baseDisc.receiveShadow = true;
    baseDisc.castShadow = true;
    this.showcaseGroup.add(baseDisc);

    // Subtle thin bevel trim ring (matte accent, zero emissive glare)
    this.stageOuterRingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#94A3B8'),
      roughness: 0.65,
      metalness: 0.2,
    });
    const outerGeo = new THREE.TorusGeometry(1.2, 0.016, 12, 64);
    this.stageMaterials.push(this.stageOuterRingMat);
    this.stageGeometries.push(outerGeo);
    const outerTorus = new THREE.Mesh(outerGeo, this.stageOuterRingMat);
    outerTorus.rotation.x = Math.PI / 2;
    outerTorus.position.y = pedestalHeight - 0.005;
    this.showcaseGroup.add(outerTorus);

    // Minimalist inner reference ring
    this.stageInnerRingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#475569'),
      roughness: 0.78,
      metalness: 0.1,
    });
    const innerGeo = new THREE.TorusGeometry(0.84, 0.01, 10, 48);
    this.stageMaterials.push(this.stageInnerRingMat);
    this.stageGeometries.push(innerGeo);
    const innerTorus = new THREE.Mesh(innerGeo, this.stageInnerRingMat);
    innerTorus.rotation.x = Math.PI / 2;
    innerTorus.position.y = pedestalHeight + 0.003;
    this.showcaseGroup.add(innerTorus);

    // Clean matte architectural height gauge
    const rulerTex = this.createHeightCalibrationTexture();
    this.stageTextures.push(rulerTex);
    this.rulerMat = new THREE.MeshStandardMaterial({
      map: rulerTex,
      color: new THREE.Color('#E5E7EB'),
      transparent: true,
      opacity: 0.48,
      roughness: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rulerGeo = new THREE.PlaneGeometry(0.62, 2.45);
    this.stageMaterials.push(this.rulerMat);
    this.stageGeometries.push(rulerGeo);
    const rulerPlane = new THREE.Mesh(rulerGeo, this.rulerMat);
    rulerPlane.position.set(-1.18, pedestalHeight + 1.225, -0.15);
    rulerPlane.rotation.y = 0.22;
    this.showcaseGroup.add(rulerPlane);

    this.turntablePivot = new THREE.Group();
    this.turntablePivot.position.y = pedestalHeight;
    this.showcaseGroup.add(this.turntablePivot);

    // Studio Lighting: 1 warm overhead studio spotlight + 1 crisp subtle cool-white rim light
    this.stageSpotLight = new THREE.SpotLight(0xfff3e0, 32, 14, Math.PI / 4.4, 0.72, 1.25);
    this.stageSpotLight.position.set(0.6, 5.5, 2.2);
    this.stageSpotLight.target.position.set(0, 1.25, 0);
    this.stageSpotLight.castShadow = false;
    this.showcaseGroup.add(this.stageSpotLight);
    this.showcaseGroup.add(this.stageSpotLight.target);

    this.stageRimLight = new THREE.PointLight(0xe2e8f0, 11, 9, 1.5);
    this.stageRimLight.position.set(-1.4, 2.45, -2.1);
    this.showcaseGroup.add(this.stageRimLight);

    this.stageFrontLight = new THREE.PointLight(0xf8fafc, 6, 8, 1.5);
    this.stageFrontLight.position.set(-0.5, 1.9, 2.8);
    this.showcaseGroup.add(this.stageFrontLight);

    this.scene.add(this.showcaseGroup);
  }

  private createHeightCalibrationTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 1024);

    const meterToY = (m: number) => 1024 - (m / 2.45) * 1024;

    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 3;

    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(215, meterToY(0.1));
    ctx.lineTo(215, meterToY(2.38));
    ctx.stroke();

    const marks = [1.8, 1.9, 2.0, 2.1, 2.2, 2.3];
    ctx.font = '700 28px "Chakra Petch", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    marks.forEach((m) => {
      const y = meterToY(m);
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(155, y);
      ctx.lineTo(228, y);
      ctx.stroke();
      ctx.fillText(`${m.toFixed(2)}m`, 145, y);
    });

    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    for (let m = 0.5; m <= 2.35; m += 0.05) {
      const y = meterToY(m);
      ctx.beginPath();
      ctx.moveTo(192, y);
      ctx.lineTo(215, y);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private handleResize = (): void => {
    if (this.isDisposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    this.pointerParallax.set(nx, ny);
  };

  private handleContextMenu = (e: MouseEvent): void => {
    if (this.sceneMode === 'MATCH') {
      e.preventDefault();
    }
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (this.sceneMode !== 'MATCH' || this.matchPhase !== 'LIVE' || this.isPaused) return;
    if ((e.target as HTMLElement)?.closest('button')) return;

    if (e.button === 2) {
      e.preventDefault();
      this.triggerPlayerKineticStrike();
    }
  };

  private handleVisibilityChange = (): void => {
    this.keysPressed.clear();
    // Reset elapsed delta accumulator so reopening tab never causes a physics jump
    this.clock.getDelta();
  };

  private handleWindowBlur = (): void => {
    this.keysPressed.clear();
    if (this.shotCharging && !this.isPaused) {
      this.releasePlayerJumpShot();
    }
  };

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    this.keysPressed.clear();
    this.clock.getDelta();
    audioManager.setPaused(paused);
  }

  public setAccessibilityOptions(opts: {
    reduceCameraShake?: boolean;
    reduceFlashEffects?: boolean;
    audioIntensity?: number;
  }): void {
    if (typeof opts.reduceFlashEffects === 'boolean') {
      this.reduceFlashEffects = opts.reduceFlashEffects;
    }
    this.vfx.setAccessibilityOptions({
      reduceCameraShake: opts.reduceCameraShake,
      reduceFlashEffects: opts.reduceFlashEffects,
    });
    if (typeof opts.audioIntensity === 'number') {
      audioManager.setVolumeScale(opts.audioIntensity);
    }
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.sceneMode !== 'MATCH' || this.isPaused) return;

    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (e.repeat) {
      this.keysPressed.add(code);
      return;
    }

    this.keysPressed.add(code);

    if (this.matchPhase !== 'LIVE' || this.playerCombatState.isStaggered) return;

    if (code === 'Space' && this.possession === 'player') {
      if (!this.playerDunkState.active && !this.shotCharging) {
        this.initiatePlayerShootOrDunk();
      }
      return;
    }

    if (code === 'KeyJ') {
      this.triggerPlayerKineticStrike();
      return;
    }

    if (code === 'KeyK' || code === 'KeyC') {
      this.triggerPlayerDribbleDash();
      return;
    }

    if ((code === 'KeyL' || code === 'KeyE') && this.possession !== 'player') {
      this.triggerPlayerJumpBlock();
      return;
    }

    if (code === 'KeyQ' || code === 'KeyR') {
      this.triggerActorOverdrive('player');
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysPressed.delete(e.code);

    if (this.sceneMode !== 'MATCH') return;

    if (e.code === 'Space' && this.shotCharging) {
      this.releasePlayerJumpShot();
    }
  };

  public setMatchHUDCallback(cb: (snapshot: MatchHUDStateSnapshot) => void): void {
    this.onMatchHUDUpdate = cb;
  }

  private clearShowcaseRig(): void {
    if (this.activeShowcaseRig) {
      this.turntablePivot.remove(this.activeShowcaseRig.root);
      this.activeShowcaseRig.dispose();
      this.activeShowcaseRig = null;
    }
  }

  public setSceneMode(mode: EngineSceneMode): void {
    this.sceneMode = mode;
    this.isPaused = false;
    audioManager.setPaused(false);
    this.keysPressed.clear();
    this.shotCharging = false;

    if (mode === 'TITLE') {
      audioManager.stopMatchBGM();
      this.showcaseGroup.visible = false;
      this.matchGroup.visible = false;
      this.ball.mesh.visible = true;
      this.ball.setCosmeticTint(null);
      this.court.setZoneHighlight('NONE');
      this.court.setArenaEventVisual({ visible: false });
      this.activeArenaEventSpec = null;
      this.arenaEventPhase = 'IDLE';
      this.clearShowcaseRig();
      this.clearMatchRigs();
    } else if (mode === 'CHARACTER_SELECT') {
      audioManager.stopMatchBGM();
      this.showcaseGroup.visible = true;
      this.matchGroup.visible = false;
      this.ball.mesh.visible = false;
      this.ball.setCosmeticTint(null);
      this.court.setZoneHighlight('NONE');
      this.court.setArenaEventVisual({ visible: false });
      this.activeArenaEventSpec = null;
      this.arenaEventPhase = 'IDLE';
      this.clearMatchRigs();
    } else if (mode === 'MATCH') {
      this.showcaseGroup.visible = false;
      this.matchGroup.visible = true;
      this.ball.mesh.visible = true;
      this.clearShowcaseRig();
    }
  }

  public setShowcaseCharacter(
    character: NBACharacterData,
    animState: CharacterAnimState = 'dribble'
  ): void {
    this.clearShowcaseRig();

    const rig = new CharacterRig(character, { withPropBall: true });
    rig.setState(animState);
    this.turntablePivot.add(rig.root);
    this.activeShowcaseRig = rig;

    this.rigPopScale = 0.86;
    this.turntablePivot.scale.setScalar(this.rigPopScale);

    const primary = new THREE.Color(character.visuals.primaryHex);
    const secondary = new THREE.Color(character.visuals.secondaryHex);

    // Subtle matte accent on turntable bevel rings only — studio lighting remains calm & warm
    this.stageOuterRingMat.color.copy(primary);
    this.stageInnerRingMat.color.copy(secondary);
  }

  public setShowcaseAnimation(state: CharacterAnimState): void {
    this.activeShowcaseRig?.setState(state);
  }

  public rotateTurntableBy(deltaRadians: number): void {
    this.turntableAngle += deltaRadians;
    this.userSpinVelocity = deltaRadians * 12;
  }

  public setTurntableAutoRotate(auto: boolean): void {
    this.isTurntableAutoRotate = auto;
  }

  // ============================================================================
  // BRAWLER + BASKETBALL CORE MATCH ENGINE (TAHAP 3, 4, & 5)
  // ============================================================================

  public startPlayableMatch(
    player: NBACharacterData,
    opponent: NBACharacterData,
    difficulty: AIDifficultyTier,
    options?: PlayableMatchOptions
  ): void {
    this.clearMatchRigs();

    this.playerChar = player;
    this.aiChar = opponent;
    this.lastMatchOptions = options;
    this.aiController.setDifficulty(difficulty);

    this.playerRig = new CharacterRig(player, { withPropBall: false });
    this.aiRig = new CharacterRig(opponent, { withPropBall: false });

    this.matchGroup.add(this.playerRig.root);
    this.matchGroup.add(this.aiRig.root);

    this.playerBoxStats = this.createEmptyBoxStats();
    this.aiBoxStats = this.createEmptyBoxStats();
    this.playerCombatState = this.combat.createInitialState();
    this.aiCombatState = this.combat.createInitialState();

    // Reset Rival Run round telemetry & arena event cleanly
    this.roundMetrics = createEmptyRoundMetrics();
    this.playerScoreTypesUsed.clear();
    this.lastPlayerScoreType = null;
    this.playerAnkleBreakerWindow = 0;
    this.playerPushOffWindow = 0;
    this.playerDashWindow = 0;
    this.playerConsecutiveDashCount = 0;
    this.lastPlayerShotContested = false;
    this.lastPlayerShotInEventZone = false;

    this.activeArenaEventSpec = options?.arenaEvent ?? null;
    this.arenaEventHasTriggered = false;
    this.arenaEventPhase = 'IDLE';
    this.arenaEventTimer = 0;
    this.court.setArenaEventVisual({ visible: false });
    this.ball.setCosmeticTint(options?.ballCosmeticHex ?? null);
    if (typeof options?.reduceFlashEffects === 'boolean') {
      this.reduceFlashEffects = options.reduceFlashEffects;
    }

    this.remainingTime = 120.0;
    this.isOvertime = false;
    this.clutchAnnounced = false;
    this.matchWinner = null;
    this.lastShotGrade = null;
    this.lastShotGradeTimer = 0;
    this.lastStripper = null;
    this.activeFlightUnblockable = false;

    this.setSceneMode('MATCH');
    audioManager.startMatchBGM();
    this.setupCheckBallPossession('player', true);

    this.camera.position.set(0, 7.8, 12.2);
    this.currentLookAt.set(0, 1.5, -5.0);
    this.camera.lookAt(this.currentLookAt);

    this.emitMatchHUDSnapshot();
  }

  public rematchCurrent(): void {
    if (this.playerChar && this.aiChar) {
      this.startPlayableMatch(
        this.playerChar,
        this.aiChar,
        this.aiController.config.tier,
        this.lastMatchOptions
      );
    }
  }

  private setupCheckBallPossession(owner: MatchActorId, isInitialTipoff = false): void {
    this.shotCharging = false;
    this.hasScoredCurrentPossession = false;
    this.playerDunkState.active = false;
    this.aiDunkState.active = false;
    this.aiJumpTimer = 0;
    this.lastStripper = null;
    this.activeFlightUnblockable = false;
    this.playerVel.set(0, 0, 0);
    this.aiVel.set(0, 0, 0);

    this.playerCombatState.isStaggered = false;
    this.playerCombatState.staggerTimer = 0;
    this.playerCombatState.knockbackVelXZ.set(0, 0);
    this.playerCombatState.guard = 100;

    this.aiCombatState.isStaggered = false;
    this.aiCombatState.staggerTimer = 0;
    this.aiCombatState.knockbackVelXZ.set(0, 0);
    this.aiCombatState.guard = 100;

    if (owner === 'player') {
      this.playerPos.set(0, 0, 1.8);
      this.playerYaw = Math.PI;
      this.aiPos.set(0, 0, -2.4);
      this.aiYaw = 0;
      this.possession = 'player';
      this.ball.attachToCarrier('player', this.playerChar?.visuals.primaryHex ?? '#00A8FF');
    } else {
      this.aiPos.set(0, 0, -1.8);
      this.aiYaw = 0;
      this.playerPos.set(0, 0, 2.4);
      this.playerYaw = Math.PI;
      this.possession = 'ai';
      this.ball.attachToCarrier('ai', this.aiChar?.visuals.primaryHex ?? '#FF2E54');
      if (this.aiChar) {
        this.aiController.resetPossessionPlan(this.aiChar);
      }
    }

    this.syncActorTransforms();

    if (isInitialTipoff) {
      this.matchPhase = 'TIPOFF_READY';
      this.tipoffTimer = 1.1;
      this.triggerCallout(
        'TIP-OFF // BRAWL TO SCORE!',
        'PAINT = +1 PT • THREE-POINT ARC = +2 PTS',
        this.playerChar?.visuals.primaryHex ?? '#00f0ff',
        1.4
      );
    } else {
      this.matchPhase = 'LIVE';
      this.triggerCallout(
        owner === 'player' ? 'CHECK BALL — YOUR BALL' : 'CHECK BALL — CPU BALL',
        this.isOvertime ? 'SUDDEN DEATH OVERTIME!' : undefined,
        owner === 'player'
          ? this.playerChar?.visuals.primaryHex ?? '#00f0ff'
          : this.aiChar?.visuals.primaryHex ?? '#ff2e54',
        1.1
      );
    }
  }

  private clearMatchRigs(): void {
    if (this.playerRig) {
      this.matchGroup.remove(this.playerRig.root);
      this.playerRig.dispose();
      this.playerRig = null;
    }
    if (this.aiRig) {
      this.matchGroup.remove(this.aiRig.root);
      this.aiRig.dispose();
      this.aiRig = null;
    }
  }

  private triggerCallout(
    title: string,
    subtitle: string | undefined,
    accentHex: string,
    duration = 1.4
  ): void {
    this.activeCallout = {
      id: this.calloutSeq++,
      title,
      subtitle,
      accentHex,
    };
    this.calloutTimer = duration;
  }

  // ============================================================================
  // BRAWLER ACTION TRIGGERS (STRIKE, DASH, BLOCK, OVERDRIVE)
  // ============================================================================

  private triggerPlayerKineticStrike(): void {
    if (!this.playerChar || !this.playerRig || this.shotCharging || this.playerDunkState.active) {
      return;
    }

    const dx = this.aiPos.x - this.playerPos.x;
    const dz = this.aiPos.z - this.playerPos.z;
    const dist = Math.hypot(dx, dz);
    const dir =
      dist < 3.8 && dist > 0.01
        ? new THREE.Vector2(dx / dist, dz / dist)
        : new THREE.Vector2(Math.sin(this.playerYaw), Math.cos(this.playerYaw));

    const isCarrier = this.possession === 'player';
    if (this.combat.tryStartStrike(this.playerCombatState, dir, isCarrier)) {
      this.playerYaw = Math.atan2(dir.x, dir.y);
      this.playerRig.setState('strike');
      audioManager.playDashWhoosh();
    }
  }

  private triggerPlayerDribbleDash(): void {
    if (!this.playerChar || !this.playerRig || this.shotCharging || this.playerDunkState.active) {
      return;
    }

    let dir = this.computePlayerWorldMoveVector();
    if (dir.lengthSq() < 0.01) {
      const side = this.playerPos.x > 1.8 ? -1 : this.playerPos.x < -1.8 ? 1 : 1;
      dir = new THREE.Vector2(side * 0.82, -0.57).normalize();
    }

    if (this.combat.tryStartDash(this.playerCombatState, this.playerChar, dir)) {
      this.playerYaw = Math.atan2(dir.x, dir.y);
      this.playerRig.setState('dash');
      this.playerDashWindow = 5.0;
      this.playerConsecutiveDashCount += 1;
      audioManager.playDashWhoosh();
      this.vfx.spawnDashTrail(
        this.playerPos,
        this.playerChar.visuals.primaryHex,
        this.playerChar.visuals.secondaryHex
      );
    }
  }

  private triggerPlayerJumpBlock(): void {
    if (!this.playerChar || !this.playerRig || this.shotCharging || this.playerDunkState.active) {
      return;
    }

    if (this.combat.tryStartBlock(this.playerCombatState)) {
      const dx = this.ball.position.x - this.playerPos.x;
      const dz = this.ball.position.z - this.playerPos.z;
      if (Math.hypot(dx, dz) > 0.05) {
        this.playerYaw = Math.atan2(dx, dz);
      }
      this.playerRig.setState('block');
      audioManager.playDashWhoosh();
    }
  }

  private triggerActorOverdrive(actor: MatchActorId): void {
    const isPlayer = actor === 'player';
    const userState = isPlayer ? this.playerCombatState : this.aiCombatState;
    const userChar = isPlayer ? this.playerChar : this.aiChar;
    const userRig = isPlayer ? this.playerRig : this.aiRig;
    const userPos = isPlayer ? this.playerPos : this.aiPos;
    const rivalState = isPlayer ? this.aiCombatState : this.playerCombatState;
    const rivalPos = isPlayer ? this.aiPos : this.playerPos;

    if (!userChar || !userRig) return;

    const res = this.combat.tryActivateOverdrive(
      userState,
      userChar,
      userPos,
      rivalState,
      rivalPos
    );

    if (!res.activated) return;

    if (isPlayer) {
      this.roundMetrics.playerOverdriveUsedCount += 1;
    }

    userRig.setOverdriveAura(true);
    audioManager.playOverdriveActivate();
    this.vfx.triggerHitstop(0.048);
    this.vfx.triggerCameraShake(0.28, 0.28);
    this.vfx.spawnFloorShockwave(userPos, userChar.visuals.primaryHex, 7.2);
    this.vfx.spawnCombatImpact(
      new THREE.Vector3(userPos.x, 1.1, userPos.z),
      userChar.visuals.secondaryHex,
      true
    );

    const subtitle = res.triggeredTimeWarp
      ? `${userChar.shortName.toUpperCase()} • LAWAN MELAMBAT 50% (2.5s)!`
      : `${userChar.signatureOverdrive.name.toUpperCase()} ACTIVATED!`;

    this.triggerCallout(
      'OVERDRIVE!',
      subtitle,
      userChar.visuals.secondaryHex,
      1.8
    );

    this.emitMatchHUDSnapshot();
  }

  private processCombatHitboxes(): void {
    if (!this.playerChar || !this.aiChar || !this.playerRig || !this.aiRig) return;

    if (this.playerCombatState.strikeTimer > 0 && !this.playerCombatState.strikeHasConnected) {
      const aiInPaint =
        evaluateShotZone(this.aiPos.x, this.aiPos.z, this.southHoopZ).zone === 'PAINT_1PT';
      const res = this.combat.resolveStrikeContact(
        this.playerCombatState,
        this.playerChar,
        this.playerPos,
        this.aiCombatState,
        this.aiChar,
        this.aiPos,
        aiInPaint
      );
      if (res.outcome !== 'MISS') {
        this.applyStrikeOutcomeEffects('player', 'ai', res.outcome);
      }
    }

    if (this.aiCombatState.strikeTimer > 0 && !this.aiCombatState.strikeHasConnected) {
      const playerInPaint =
        evaluateShotZone(this.playerPos.x, this.playerPos.z, this.northHoopZ).zone === 'PAINT_1PT';
      const res = this.combat.resolveStrikeContact(
        this.aiCombatState,
        this.aiChar,
        this.aiPos,
        this.playerCombatState,
        this.playerChar,
        this.playerPos,
        playerInPaint
      );
      if (res.outcome !== 'MISS') {
        this.applyStrikeOutcomeEffects('ai', 'player', res.outcome);
      }
    }

    this.checkAerialJumpBlock('player');
    this.checkAerialJumpBlock('ai');
  }

  private applyStrikeOutcomeEffects(
    attacker: MatchActorId,
    target: MatchActorId,
    outcome: string
  ): void {
    const attChar = attacker === 'player' ? this.playerChar! : this.aiChar!;
    const tgtChar = target === 'player' ? this.playerChar! : this.aiChar!;
    const attPos = attacker === 'player' ? this.playerPos : this.aiPos;
    const tgtPos = target === 'player' ? this.playerPos : this.aiPos;
    const attStats = attacker === 'player' ? this.playerBoxStats : this.aiBoxStats;

    const midImpact = new THREE.Vector3(
      (attPos.x + tgtPos.x) * 0.5,
      1.15,
      (attPos.z + tgtPos.z) * 0.5
    );

    if (outcome === 'ANKLE_BREAKER_COUNTER') {
      audioManager.playAnkleBreaker();
      this.vfx.triggerHitstop(0.048);
      this.vfx.triggerCameraShake(0.24, 0.24);
      this.vfx.spawnFloorShockwave(tgtPos, tgtChar.visuals.primaryHex, 5.4);
      this.vfx.spawnCombatImpact(midImpact, tgtChar.visuals.secondaryHex, true);
      const tgtStats = target === 'player' ? this.playerBoxStats : this.aiBoxStats;
      tgtStats.guardBreaks += 1;
      if (target === 'player') {
        this.roundMetrics.playerAnkleBreakersCount += 1;
        this.playerAnkleBreakerWindow = 6.0;
      }

      this.triggerCallout(
        'ANKLE BREAKER!',
        `${tgtChar.shortName.toUpperCase()} CROSSOVER • +25% OVERDRIVE!`,
        tgtChar.visuals.secondaryHex,
        1.45
      );
      return;
    }

    if (outcome === 'HYPER_ARMOR_ABSORBED') {
      audioManager.playKineticStrike();
      this.vfx.spawnCombatImpact(midImpact, '#facc15', false);
      this.triggerCallout(
        'EURO-SLAM HYPER ARMOR!',
        `${tgtChar.shortName.toUpperCase()} UNSTOPPABLE IN THE PAINT`,
        '#facc15',
        1.15
      );
      return;
    }

    if (outcome === 'OFFENSIVE_PUSH') {
      if (attacker === 'player') {
        this.playerPushOffWindow = 5.0;
      }
      audioManager.playKineticStrike();
      this.vfx.triggerCameraShake(0.11, 0.14);
      this.vfx.spawnCombatImpact(midImpact, attChar.visuals.primaryHex, false);
      return;
    }

    if (outcome === 'GUARD_BREAK') {
      audioManager.playGuardBreak();
      this.vfx.triggerHitstop(0.058); // 58ms AAA Guard Break Hitstop!
      this.vfx.triggerCameraShake(0.36, 0.32);
      attStats.guardBreaks += 1;
      if (target === 'player') {
        this.roundMetrics.playerGuardBrokenCount += 1;
      }
      this.vfx.spawnFloorShockwave(tgtPos, '#ff2e54', 6.2);
      this.vfx.spawnCombatImpact(midImpact, '#ff2e54', true);

      if (this.possession === target) {
        this.dislodgeBallForSteal(attacker, attPos, tgtPos);
      }

      this.triggerCallout(
        'GUARD BREAK!',
        `${tgtChar.shortName.toUpperCase()} STAGGERED (1.2s) — BALL LOOSE!`,
        '#ff2e54',
        1.45
      );
      return;
    }

    if (outcome === 'DIRECT_STEAL') {
      audioManager.playKineticStrike();
      this.vfx.triggerHitstop(0.045);
      this.vfx.triggerCameraShake(0.2, 0.2);
      this.vfx.spawnCombatImpact(midImpact, attChar.visuals.primaryHex, true);
      if (this.possession === target) {
        this.dislodgeBallForSteal(attacker, attPos, tgtPos);
        this.triggerCallout(
          'KINETIC STEAL!',
          `${attChar.shortName.toUpperCase()} RIPS THE BALL LOOSE!`,
          attChar.visuals.primaryHex,
          1.25
        );
      }
      return;
    }

    audioManager.playKineticStrike();
    this.vfx.triggerCameraShake(0.14, 0.16);
    this.vfx.spawnCombatImpact(midImpact, attChar.visuals.primaryHex, false);
  }

  private dislodgeBallForSteal(
    stripper: MatchActorId,
    stripperPos: THREE.Vector3,
    victimPos: THREE.Vector3
  ): void {
    if (victimPos === this.playerPos) {
      this.shotCharging = false;
      this.playerDunkState.active = false;
    } else {
      this.aiDunkState.active = false;
      this.aiJumpTimer = 0;
    }

    this.possession = null;
    this.lastStripper = stripper;

    const dir = new THREE.Vector2(
      stripperPos.x - victimPos.x,
      stripperPos.z - victimPos.z
    ).normalize();
    this.ball.popLooseFromStrip(
      new THREE.Vector3(victimPos.x, 1.05, victimPos.z),
      dir
    );
  }

  private checkAerialJumpBlock(blocker: MatchActorId): void {
    const isPlayerBlocker = blocker === 'player';
    const bState = isPlayerBlocker ? this.playerCombatState : this.aiCombatState;
    const bChar = isPlayerBlocker ? this.playerChar : this.aiChar;
    const bPos = isPlayerBlocker ? this.playerPos : this.aiPos;
    const bStats = isPlayerBlocker ? this.playerBoxStats : this.aiBoxStats;

    if (!bChar || bState.blockTimer <= 0.08 || bState.blockHasSwatted) return;

    const reachRadius = this.combat.getBlockReachRadius(bState, bChar);
    const swatHandPos = new THREE.Vector3(
      bPos.x,
      bPos.y + bChar.proportions.heightMeters + 0.28,
      bPos.z
    );

    const opponentId: MatchActorId = isPlayerBlocker ? 'ai' : 'player';
    const oppDunk = isPlayerBlocker ? this.aiDunkState : this.playerDunkState;
    const oppPos = isPlayerBlocker ? this.aiPos : this.playerPos;

    if (
      this.ball.mode === 'FLIGHT' &&
      this.ball.getFlightShooter() === opponentId &&
      this.ball.getFlightProgress() <= 0.5 &&
      !this.activeFlightUnblockable
    ) {
      const dist3D = swatHandPos.distanceTo(this.ball.position);
      if (dist3D <= reachRadius) {
        bState.blockHasSwatted = true;
        bStats.blocks += 1;
        this.combat.addOverdrive(bState, 28);

        const swatDir = new THREE.Vector2(
          bPos.x * 0.3 + (Math.random() - 0.5),
          isPlayerBlocker ? -1 : 1
        ).normalize();
        this.ball.swatBlockedBall(this.ball.position.clone(), swatDir);

        audioManager.playJumpBlockSwat();
        this.vfx.triggerHitstop(0.058); // 58ms AAA Jump Block Hitstop!
        this.vfx.triggerCameraShake(0.34, 0.28);
        this.vfx.spawnCombatImpact(swatHandPos, bChar.visuals.primaryHex, true);
        this.triggerCallout(
          'BLOCKED!',
          `${bChar.shortName.toUpperCase()} SWATS IT OUT OF THE SKY!`,
          bChar.visuals.primaryHex,
          1.4
        );
        return;
      }
    }

    if (
      oppDunk.active &&
      !oppDunk.slammed &&
      !oppDunk.unblockable &&
      this.possession === opponentId
    ) {
      const horizDist = Math.hypot(bPos.x - oppPos.x, bPos.z - oppPos.z);
      if (horizDist <= reachRadius * 1.05) {
        bState.blockHasSwatted = true;
        oppDunk.active = false;
        this.possession = null;
        bStats.blocks += 1;
        this.combat.addOverdrive(bState, 30);

        const swatDir = new THREE.Vector2(
          oppPos.x - bPos.x + (Math.random() - 0.5) * 0.6,
          isPlayerBlocker ? -1 : 1
        ).normalize();
        this.ball.swatBlockedBall(swatHandPos, swatDir);

        audioManager.playJumpBlockSwat();
        this.vfx.triggerHitstop(0.062); // 62ms Mid-Air Dunk Block Hitstop!
        this.vfx.triggerCameraShake(0.38, 0.32);
        this.vfx.spawnCombatImpact(swatHandPos, bChar.visuals.secondaryHex, true);
        this.vfx.spawnFloorShockwave(bPos, bChar.visuals.primaryHex, 5.5);
        this.triggerCallout(
          'BLOCKED!',
          `${bChar.shortName.toUpperCase()} REJECTS THE SLAM DUNK!`,
          bChar.visuals.secondaryHex,
          1.5
        );
      }
    }
  }

  // ============================================================================
  // SHOOTING, KINETIC SLAM DUNK & SIGNATURE OVERDRIVE EFFECTS
  // ============================================================================

  private initiatePlayerShootOrDunk(): void {
    if (!this.playerChar || !this.playerRig) return;

    const zoneEval = evaluateShotZone(this.playerPos.x, this.playerPos.z, this.northHoopZ);
    const moveInput = this.computePlayerWorldMoveVector();

    const toRimX = 0 - this.playerPos.x;
    const toRimZ = this.northHoopZ - this.playerPos.z;
    const toRimLen = Math.hypot(toRimX, toRimZ) || 1;
    const forwardDot = (moveInput.x * toRimX + moveInput.y * toRimZ) / toRimLen;

    const maxDunkDist = this.combat.getMaxDunkRange(this.playerCombatState, this.playerChar);
    const isDunkRange =
      zoneEval.distanceToRim <= maxDunkDist && zoneEval.distanceToRim >= 0.45;
    const isDrivingTowardRim =
      forwardDot > 0.18 ||
      (zoneEval.distanceToRim <= 1.9 && moveInput.lengthSq() > 0.01) ||
      (this.playerCombatState.overdriveActive &&
        maxDunkDist > 5.0 &&
        forwardDot >= 0);

    if (isDunkRange && isDrivingTowardRim) {
      const isWembyOverdrive =
        this.playerCombatState.overdriveActive &&
        this.playerChar.id === 'victor-wembanyama';

      this.lastPlayerShotContested = false;
      this.lastPlayerShotInEventZone = this.isPlayerInsideActiveEventZone(false);

      this.playerDunkState = {
        active: true,
        elapsed: 0,
        duration: isWembyOverdrive ? 0.64 : 0.56,
        startPos: this.playerPos.clone(),
        slammed: false,
        unblockable: isWembyOverdrive,
      };
      this.playerBoxStats.onePtAtt += 1;
      this.playerYaw = Math.atan2(toRimX, toRimZ);
      this.playerRig.setState('dunk');
      return;
    }

    this.shotCharging = true;
    this.shotMeterValue = 0;
    this.shotJumpElapsed = 0;
    this.shotGatherZonePoints = zoneEval.points;

    this.playerYaw = Math.atan2(toRimX, toRimZ);
    this.playerRig.setState('jumpShot');

    const relevantStat =
      zoneEval.points === 2 ? this.playerChar.stats.twoPointArc : this.playerChar.stats.paintDunk;

    const defenderDist = Math.hypot(
      this.aiPos.x - this.playerPos.x,
      this.aiPos.z - this.playerPos.z
    );
    const aiReachFactor = this.aiChar ? this.aiChar.proportions.armLength : 1.0;
    const isDefenderStaggered = this.aiCombatState.isStaggered;
    this.activeShotContestLevel = isDefenderStaggered
      ? 'OPEN'
      : defenderDist < 1.55 * aiReachFactor
      ? 'SMOTHERED'
      : defenderDist < 2.45 * aiReachFactor
      ? 'CONTESTED'
      : 'OPEN';

    const contestFactor =
      this.activeShotContestLevel === 'SMOTHERED'
        ? 0.72
        : this.activeShotContestLevel === 'CONTESTED'
        ? 0.88
        : isDefenderStaggered
        ? 1.15
        : 1.04;

    // Archetype-balanced Green Zone: Snipers (Curry 98, Luka 95) get wide 2PT green zones;
    // Paint bruisers (Giannis 68, LeBron 79) have tighter 2PT green zones & generous Paint zones!
    let halfWidth: number;
    if (zoneEval.points === 2) {
      const twoPtNorm = THREE.MathUtils.clamp((relevantStat - 64) / 36, 0, 1);
      halfWidth = (0.043 + Math.pow(twoPtNorm, 1.35) * 0.081) * contestFactor;
    } else {
      const paintNorm = THREE.MathUtils.clamp((relevantStat - 60) / 40, 0, 1);
      halfWidth = (0.062 + paintNorm * 0.058) * contestFactor;
    }

    if (
      this.playerCombatState.overdriveActive &&
      this.playerChar.id === 'stephen-curry'
    ) {
      halfWidth *= 2.0;
    }

    this.shotGreenCenter = 0.74;
    this.shotGreenHalfWidth = THREE.MathUtils.clamp(halfWidth, 0.042, 0.24);
  }

  private releasePlayerJumpShot(): void {
    if (!this.shotCharging || !this.playerChar || !this.playerRig) return;
    this.shotCharging = false;

    const releaseZone = evaluateShotZone(this.playerPos.x, this.playerPos.z, this.northHoopZ);
    const shotPoints = releaseZone.points;

    if (shotPoints === 2) {
      this.playerBoxStats.twoPtAtt += 1;
    } else {
      this.playerBoxStats.onePtAtt += 1;
    }

    const err = Math.abs(this.shotMeterValue - this.shotGreenCenter);
    const isEarly = this.shotMeterValue < this.shotGreenCenter;

    let grade: ShotReleaseGrade;
    let timingAccuracy: number;

    if (err <= this.shotGreenHalfWidth) {
      grade = 'GREEN PERFECT';
      timingAccuracy = 1.0;
      audioManager.playPerfectGreenRelease();
    } else if (err <= this.shotGreenHalfWidth + 0.14) {
      grade = isEarly ? 'SLIGHTLY EARLY' : 'SLIGHTLY LATE';
      const subErr = (err - this.shotGreenHalfWidth) / 0.14;
      timingAccuracy = THREE.MathUtils.lerp(0.76, 0.44, subErr);
    } else {
      grade = isEarly ? 'TOO EARLY' : 'TOO LATE';
      timingAccuracy = 0.14;
    }

    this.lastShotGrade = grade;
    this.lastShotGradeTimer = 1.45;

    const relevantStat =
      shotPoints === 2 ? this.playerChar.stats.twoPointArc : this.playerChar.stats.paintDunk;
    const statBonus = (relevantStat / 100) * 0.25;

    const defenderDist = Math.hypot(
      this.aiPos.x - this.playerPos.x,
      this.aiPos.z - this.playerPos.z
    );
    const contestPenalty = this.aiCombatState.isStaggered
      ? 0
      : defenderDist < 1.35
      ? 0.24
      : defenderDist < 2.2
      ? 0.11
      : 0;

    const isCurryOverdrive =
      this.playerCombatState.overdriveActive && this.playerChar.id === 'stephen-curry';

    const deepRangePenalty =
      isCurryOverdrive
        ? 0
        : releaseZone.distanceToRim > 10.2
        ? (releaseZone.distanceToRim - 10.2) * (grade === 'GREEN PERFECT' ? 0.035 : 0.09)
        : 0;

    let makeProbability: number;
    if (grade === 'GREEN PERFECT') {
      makeProbability = THREE.MathUtils.clamp(
        0.97 - contestPenalty * 0.45 - deepRangePenalty + (isCurryOverdrive ? 0.1 : 0),
        0.75,
        0.995
      );
    } else {
      makeProbability = THREE.MathUtils.clamp(
        timingAccuracy * 0.78 + statBonus - contestPenalty - deepRangePenalty + (isCurryOverdrive ? 0.15 : 0),
        0.06,
        0.86
      );
    }

    const willMake = Math.random() < makeProbability;
    const missBias: 'short' | 'long' | 'left' | 'right' =
      grade === 'TOO EARLY'
        ? 'short'
        : grade === 'TOO LATE'
        ? 'long'
        : Math.random() < 0.5
        ? 'left'
        : 'right';

    this.playerRig.root.updateMatrixWorld(true);
    const handWorld = new THREE.Vector3();
    this.playerRig.rHandAnchor.getWorldPosition(handWorld);
    handWorld.y = Math.max(handWorld.y, this.playerChar.proportions.heightMeters + 0.25);

    this.activeFlightUnblockable =
      this.playerCombatState.overdriveActive &&
      this.playerChar.id === 'victor-wembanyama';

    this.lastPlayerShotContested = this.activeShotContestLevel !== 'OPEN';
    this.lastPlayerShotInEventZone = this.isPlayerInsideActiveEventZone(shotPoints === 2);

    this.possession = null;
    this.ball.launchShot({
      startPos: handWorld,
      targetHoopSide: 'north',
      willMake,
      shotPoints,
      shooter: 'player',
      isPerfectGreen: grade === 'GREEN PERFECT',
      isOverdrive: this.playerCombatState.overdriveActive,
      shooterPrimaryHex: this.playerChar.visuals.primaryHex,
      missBias,
    });
  }

  private executeAIJumpShot(precision: number): void {
    if (!this.aiChar || !this.aiRig) return;

    const releaseZone = evaluateShotZone(this.aiPos.x, this.aiPos.z, this.southHoopZ);
    const shotPoints = releaseZone.points;

    if (shotPoints === 2) {
      this.aiBoxStats.twoPtAtt += 1;
    } else {
      this.aiBoxStats.onePtAtt += 1;
    }

    this.aiYaw = Math.atan2(0 - this.aiPos.x, this.southHoopZ - this.aiPos.z);
    this.aiRig.setState('jumpShot');
    this.aiJumpTimer = 0.52;

    const relevantStat =
      shotPoints === 2 ? this.aiChar.stats.twoPointArc : this.aiChar.stats.paintDunk;
    const defenderDist = Math.hypot(
      this.playerPos.x - this.aiPos.x,
      this.playerPos.z - this.aiPos.z
    );
    const contestPenalty = this.playerCombatState.isStaggered
      ? 0
      : defenderDist < 1.5
      ? 0.22
      : defenderDist < 2.4
      ? 0.1
      : 0;

    const isCurryOverdrive =
      this.aiCombatState.overdriveActive && this.aiChar.id === 'stephen-curry';

    const makeProb = THREE.MathUtils.clamp(
      precision * 0.62 + (relevantStat / 100) * 0.28 - contestPenalty + (isCurryOverdrive ? 0.16 : 0),
      0.15,
      0.92
    );
    const willMake = Math.random() < makeProb;

    this.aiRig.root.updateMatrixWorld(true);
    const handWorld = new THREE.Vector3();
    this.aiRig.rHandAnchor.getWorldPosition(handWorld);
    handWorld.y = Math.max(handWorld.y, this.aiChar.proportions.heightMeters + 0.22);

    this.activeFlightUnblockable =
      this.aiCombatState.overdriveActive && this.aiChar.id === 'victor-wembanyama';

    this.possession = null;
    this.ball.launchShot({
      startPos: handWorld,
      targetHoopSide: 'south',
      willMake,
      shotPoints,
      shooter: 'ai',
      isPerfectGreen: precision > 0.88 || isCurryOverdrive,
      isOverdrive: this.aiCombatState.overdriveActive,
      shooterPrimaryHex: this.aiChar.visuals.primaryHex,
      missBias: Math.random() < 0.5 ? 'short' : 'right',
    });
  }

  private initiateAISlamDunk(): void {
    if (!this.aiChar || !this.aiRig) return;
    const isWembyOverdrive =
      this.aiCombatState.overdriveActive && this.aiChar.id === 'victor-wembanyama';

    this.aiDunkState = {
      active: true,
      elapsed: 0,
      duration: isWembyOverdrive ? 0.64 : 0.56,
      startPos: this.aiPos.clone(),
      slammed: false,
      unblockable: isWembyOverdrive,
    };
    this.aiBoxStats.onePtAtt += 1;
    this.aiYaw = Math.atan2(0 - this.aiPos.x, this.southHoopZ - this.aiPos.z);
    this.aiRig.setState('dunk');
  }

  private applyOverdriveDunkSlamImpact(dunker: MatchActorId): void {
    const isPlayer = dunker === 'player';
    const dState = isPlayer ? this.playerCombatState : this.aiCombatState;
    const dChar = isPlayer ? this.playerChar : this.aiChar;
    const dPos = isPlayer ? this.playerPos : this.aiPos;
    const defState = isPlayer ? this.aiCombatState : this.playerCombatState;
    const defPos = isPlayer ? this.aiPos : this.playerPos;
    const dStats = isPlayer ? this.playerBoxStats : this.aiBoxStats;

    if (!dChar || !dState.overdriveActive) return;

    const dx = defPos.x - dPos.x;
    const dz = defPos.z - dPos.z;
    const dist = Math.hypot(dx, dz) || 1;
    const pushDir = new THREE.Vector2(dx / dist, dz / dist);

    if (dChar.id === 'lebron-james' || dChar.id === 'giannis-antetokounmpo') {
      this.vfx.spawnFloorShockwave(dPos, dChar.visuals.secondaryHex, 8.5);
      if (dist < 4.5) {
        defState.knockbackVelXZ.set(pushDir.x * 8.5, pushDir.y * 8.5);
        defState.guard = Math.max(0, defState.guard - 40);
      }
    }

    if (dChar.id === 'anthony-edwards') {
      this.vfx.spawnFloorShockwave(dPos, dChar.visuals.secondaryHex, 7.5);
      if (dist < 4.0) {
        this.combat.triggerInstantGuardBreak(defState, pushDir);
        dStats.guardBreaks += 1;
        if (!isPlayer) {
          this.roundMetrics.playerGuardBrokenCount += 1;
        }
        audioManager.playGuardBreak();
      }
    }
  }

  private handleBasketScored(event: ScoreEventPayload): void {
    // Strict anti-double-score guard: ignore duplicate score triggers within the same play
    if (this.hasScoredCurrentPossession || this.matchPhase !== 'LIVE') return;
    this.hasScoredCurrentPossession = true;

    const isPlayer = event.shooter === 'player';
    const stats = isPlayer ? this.playerBoxStats : this.aiBoxStats;
    const scorerCombat = isPlayer ? this.playerCombatState : this.aiCombatState;
    const scorerRig = isPlayer ? this.playerRig : this.aiRig;
    const scorerChar = isPlayer ? this.playerChar : this.aiChar;
    const accent = scorerChar?.visuals.primaryHex ?? '#00f0ff';
    const secondary = scorerChar?.visuals.secondaryHex ?? '#ffffff';

    stats.score += event.points;
    if (event.points === 2) {
      stats.twoPtMade += 1;
      this.combat.addOverdrive(scorerCombat, event.isPerfectGreen ? 24 : 18);
    } else {
      stats.onePtMade += 1;
      if (event.isDunk) {
        stats.dunks += 1;
        this.combat.addOverdrive(scorerCombat, 24);
      } else {
        this.combat.addOverdrive(scorerCombat, 15);
      }
    }

    // Record real Rival Run round metrics & optional non-score Arena Event bonus (+25% Overdrive)
    let triggeredEventZoneBonus = false;
    if (isPlayer) {
      const scoreKind: 'PAINT' | 'ARC' | 'DUNK' = event.isDunk
        ? 'DUNK'
        : event.points === 2
        ? 'ARC'
        : 'PAINT';
      this.playerScoreTypesUsed.add(scoreKind);
      this.roundMetrics.playerDistinctScoreTypes = this.playerScoreTypesUsed.size;

      if (this.lastPlayerScoreType !== null && this.lastPlayerScoreType !== scoreKind) {
        this.roundMetrics.playerSwitchedAttackCount += 1;
      }
      this.lastPlayerScoreType = scoreKind;

      if (this.playerAnkleBreakerWindow > 0) {
        this.roundMetrics.playerScoredAfterAnkleBreaker += 1;
        this.playerAnkleBreakerWindow = 0;
      }
      if (this.playerPushOffWindow > 0 && event.points === 1) {
        this.roundMetrics.playerScoredAfterPushOff += 1;
        this.playerPushOffWindow = 0;
      }
      if (this.playerDashWindow > 0) {
        this.roundMetrics.playerScoredAfterDash += 1;
        this.playerDashWindow = 0;
      }
      if (this.playerConsecutiveDashCount <= 1) {
        this.roundMetrics.playerScoredWithoutRepeatDash += 1;
      }
      this.playerConsecutiveDashCount = 0;

      if (this.lastPlayerShotContested) {
        this.roundMetrics.playerContestedMakes += 1;
        this.lastPlayerShotContested = false;
      }

      const isClutchScore = this.isOvertime || this.remainingTime <= 30.0;
      if (isClutchScore) {
        this.roundMetrics.playerClutchPoints += event.points;
        if (event.points === 2) {
          this.roundMetrics.playerClutchTwoPtMade += 1;
        } else {
          this.roundMetrics.playerClutchPaintMade += 1;
        }
      }

      if (this.lastPlayerShotInEventZone) {
        this.roundMetrics.playerHotSpotMakes += 1;
        this.lastPlayerShotInEventZone = false;
        triggeredEventZoneBonus = true;
        this.combat.addOverdrive(scorerCombat, 25);
      }
    }

    if (scorerCombat.overdriveActive) {
      this.combat.endOverdriveOnPossessionComplete(scorerCombat);
      scorerRig?.setOverdriveAura(false);
    }

    this.court.triggerNetSwish(event.hoopSide, event.isDunk);
    const rimPos = this.ball.getHoopRimCenter(event.hoopSide);
    this.vfx.spawnRimBurst(rimPos, accent, event.isDunk, secondary);

    if (event.isDunk) {
      this.vfx.triggerHitstop(0.062); // 62ms AAA Slam Dunk Hitstop!
      this.vfx.triggerCameraShake(0.4, 0.36);
      audioManager.playSlamDunkBoom();
    } else {
      this.vfx.triggerCameraShake(event.points === 2 ? 0.18 : 0.1, 0.22);
      audioManager.playNetSwish(event.points);
    }

    const whoLabel = isPlayer
      ? `${this.playerChar?.shortName.toUpperCase() ?? 'PLAYER'}`
      : `CPU ${this.aiChar?.shortName.toUpperCase() ?? 'AI'}`;

    if (triggeredEventZoneBonus && this.activeArenaEventSpec) {
      this.triggerCallout(
        `${this.activeArenaEventSpec.type === 'KROMA_PULSE' ? 'KROMA PULSE' : 'HOT SPOT'} +${event.points}!`,
        `ZONA BONUS AKTIF • +25% KINETIC OVERDRIVE`,
        this.arenaEventAccentHex,
        1.35
      );
    } else if (event.isDunk) {
      this.triggerCallout(
        `KINETIC DUNK +1!`,
        `${whoLabel} SHATTERS THE PAINT`,
        accent,
        1.25
      );
    } else if (event.points === 2) {
      this.triggerCallout(
        `SWISH +2!`,
        event.isPerfectGreen ? `${whoLabel} • FROM DOWNTOWN (GREEN!)` : `${whoLabel} • THREE-POINT ARC`,
        accent,
        1.25
      );
    } else {
      this.triggerCallout(
        `SWISH +1!`,
        `${whoLabel} • INSIDE ARC SCORE`,
        accent,
        1.25
      );
    }

    this.possession = null;
    this.matchPhase = 'CELEBRATION';
    this.celebrationTimer = 1.2;
    this.nextCheckBallOwner = isPlayer ? 'ai' : 'player';

    this.emitMatchHUDSnapshot();
  }

  private computePlayerWorldMoveVector(): THREE.Vector2 {
    let inputRight = 0;
    let inputForward = 0;

    if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) inputForward += 1;
    if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) inputForward -= 1;
    if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) inputRight += 1;
    if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) inputRight -= 1;

    if (inputRight === 0 && inputForward === 0) {
      return new THREE.Vector2(0, 0);
    }

    const camFwdX = this.currentLookAt.x - this.camera.position.x;
    const camFwdZ = this.currentLookAt.z - this.camera.position.z;
    const fwdLen = Math.hypot(camFwdX, camFwdZ) || 1;
    const fx = camFwdX / fwdLen;
    const fz = camFwdZ / fwdLen;

    const rx = -fz;
    const rz = fx;

    const worldX = fx * inputForward + rx * inputRight;
    const worldZ = fz * inputForward + rz * inputRight;
    const len = Math.hypot(worldX, worldZ) || 1;

    return new THREE.Vector2(worldX / len, worldZ / len);
  }

  private updateCoreMatchLoop(dt: number, elapsed: number): void {
    if (!this.playerRig || !this.aiRig || !this.playerChar || !this.aiChar) return;

    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - dt);
      if (this.calloutTimer <= 0) this.activeCallout = null;
    }
    if (this.lastShotGradeTimer > 0) {
      this.lastShotGradeTimer = Math.max(0, this.lastShotGradeTimer - dt);
      if (this.lastShotGradeTimer <= 0) this.lastShotGrade = null;
    }

    this.combat.update(this.playerCombatState, dt);
    this.combat.update(this.aiCombatState, dt);
    this.playerRig.setOverdriveAura(this.playerCombatState.overdriveActive);
    this.aiRig.setOverdriveAura(this.aiCombatState.overdriveActive);

    if (this.matchPhase === 'TIPOFF_READY') {
      this.tipoffTimer -= dt;
      this.playerRig.setState('dribble');
      this.aiRig.setState('defensiveStance');
      this.feedActorLocomotion(dt);
      this.playerRig.update(dt, elapsed);
      this.aiRig.update(dt, elapsed);
      this.syncDribbleBallToCarrier(elapsed, false);
      if (this.tipoffTimer <= 0) {
        this.matchPhase = 'LIVE';
      }
      return;
    }

    if (this.matchPhase === 'CELEBRATION') {
      this.celebrationTimer -= dt;
      this.ball.updatePhysics(dt);
      this.playerRig.setState('idle');
      this.aiRig.setState('idle');
      this.playerPos.y = 0;
      this.aiPos.y = 0;
      this.playerVel.set(0, 0, 0);
      this.aiVel.set(0, 0, 0);
      this.syncActorTransforms();
      this.feedActorLocomotion(dt);
      this.playerRig.update(dt, elapsed);
      this.aiRig.update(dt, elapsed);

      if (this.celebrationTimer <= 0) {
        if (this.isOvertime && this.playerBoxStats.score !== this.aiBoxStats.score) {
          this.finishMatch();
          return;
        }
        if (!this.isOvertime && this.remainingTime <= 0) {
          this.evaluateEndOfRegulation();
          return;
        }
        this.setupCheckBallPossession(this.nextCheckBallOwner, false);
      }
      return;
    }

    if (this.matchPhase === 'FINISHED') {
      this.ball.updatePhysics(dt);
      this.playerRig.setState('idle');
      this.aiRig.setState('idle');
      this.playerRig.update(dt, elapsed);
      this.aiRig.update(dt, elapsed);
      return;
    }

    // LIVE MATCH CLOCK & CLUTCH TIME BGM ESCALATION (Final 30s / Overtime)
    if (!this.isOvertime && this.remainingTime > 0) {
      this.remainingTime = Math.max(0, this.remainingTime - dt);
    }

    const isClutch = this.isOvertime || this.remainingTime <= 30.0;
    audioManager.setClutchMode(isClutch);
    if (!this.clutchAnnounced && !this.isOvertime && this.remainingTime <= 30.0) {
      this.clutchAnnounced = true;
      this.triggerCallout(
        'CLUTCH TIME! // 00:30',
        'TEMPO MENINGKAT — PEREBUTAN SKOR TERAKHIR!',
        '#f43f5e',
        1.7
      );
    }

    if (
      !this.isOvertime &&
      this.remainingTime <= 0 &&
      this.ball.mode !== 'FLIGHT' &&
      !this.playerDunkState.active &&
      !this.aiDunkState.active
    ) {
      this.evaluateEndOfRegulation();
      if (this.matchPhase !== 'LIVE') return;
    }

    this.updatePlayerActor(dt, elapsed);
    this.updateAIActor(dt, elapsed);
    this.processCombatHitboxes();
    this.applyKnockbackAndBounds(dt);
    this.updateBallAndRebounds(dt, elapsed);
    this.updateFloorZoneHighlight();
    this.updateArenaEvent(dt);

    if (this.playerAnkleBreakerWindow > 0) {
      this.playerAnkleBreakerWindow = Math.max(0, this.playerAnkleBreakerWindow - dt);
    }
    if (this.playerPushOffWindow > 0) {
      this.playerPushOffWindow = Math.max(0, this.playerPushOffWindow - dt);
    }
    if (this.playerDashWindow > 0) {
      this.playerDashWindow = Math.max(0, this.playerDashWindow - dt);
    }

    this.syncActorTransforms();
    this.feedActorLocomotion(dt);
    this.playerRig.update(dt, elapsed);
    this.aiRig.update(dt, elapsed);
  }

  private isPlayerInsideActiveEventZone(isTwoPointArcShot: boolean): boolean {
    if (this.arenaEventPhase !== 'ACTIVE' || !this.activeArenaEventSpec) return false;
    if (this.activeArenaEventSpec.type === 'KROMA_PULSE' && !isTwoPointArcShot) {
      return false;
    }
    const dist = Math.hypot(
      this.playerPos.x - this.arenaEventZonePos.x,
      this.playerPos.z - this.arenaEventZonePos.y
    );
    return dist <= this.arenaEventZoneRadius + 0.35;
  }

  /**
   * Non-obstructive Rival Run arena event controller (Docklight Hot Spot / Kroma Pulse).
   * Fires at most once per round, never alters base 1/2 PT scoring or ball physics.
   */
  private updateArenaEvent(dt: number): void {
    const spec = this.activeArenaEventSpec;
    if (!spec) return;

    if (
      this.arenaEventPhase === 'IDLE' &&
      !this.arenaEventHasTriggered &&
      !this.isOvertime &&
      this.remainingTime <= spec.triggerAtRemainingSec
    ) {
      this.arenaEventHasTriggered = true;
      this.arenaEventPhase = 'WARNING';
      this.arenaEventTimer = spec.warningSec;

      if (spec.type === 'DOCKLIGHT_HOT_SPOT') {
        this.arenaEventZonePos.set(0, -6.2);
        this.arenaEventZoneRadius = 2.45;
        this.arenaEventAccentHex = '#38BDF8';
      } else {
        const xSign = spec.side === 'east' ? 1 : -1;
        this.arenaEventZonePos.set(xSign * 4.5, -7.0);
        this.arenaEventZoneRadius = 2.65;
        this.arenaEventAccentHex = '#C084FC';
      }

      this.court.setArenaEventVisual({
        visible: true,
        x: this.arenaEventZonePos.x,
        z: this.arenaEventZonePos.y,
        radius: this.arenaEventZoneRadius,
        colorHex: this.arenaEventAccentHex,
        phase: 'WARNING',
        reduceFlash: this.reduceFlashEffects,
      });

      this.triggerCallout(
        `${spec.label.toUpperCase()} SEGERA AKTIF`,
        'SIAPKAN POSISI — BONUS +25% OVERDRIVE',
        this.arenaEventAccentHex,
        1.5
      );
      return;
    }

    if (this.arenaEventPhase === 'WARNING') {
      this.arenaEventTimer -= dt;
      if (this.arenaEventTimer <= 0) {
        this.arenaEventPhase = 'ACTIVE';
        this.arenaEventTimer = spec.durationSec;
        this.court.setArenaEventVisual({
          visible: true,
          x: this.arenaEventZonePos.x,
          z: this.arenaEventZonePos.y,
          radius: this.arenaEventZoneRadius,
          colorHex: this.arenaEventAccentHex,
          phase: 'ACTIVE',
          reduceFlash: this.reduceFlashEffects,
        });
        this.triggerCallout(
          `${spec.label.toUpperCase()} AKTIF!`,
          'CETAK SKOR DARI ZONA UNTUK +25% OVERDRIVE',
          this.arenaEventAccentHex,
          1.4
        );
      }
      return;
    }

    if (this.arenaEventPhase === 'ACTIVE') {
      this.arenaEventTimer -= dt;
      if (this.arenaEventTimer <= 0) {
        this.arenaEventPhase = 'DONE';
        this.arenaEventTimer = 0;
        this.court.setArenaEventVisual({ visible: false });
      }
    }
  }

  private feedActorLocomotion(dt: number): void {
    if (this.playerRig && this.playerChar) {
      const pMaxSpeed = 4.5 + (this.playerChar.stats.speed / 100) * 1.85;
      const pLook =
        this.possession === 'player'
          ? this.northHoopLookTarget
          : this.ball.position;
      this.playerRig.setLocomotion(
        {
          worldVelX: this.playerVel.x,
          worldVelZ: this.playerVel.z,
          facingYaw: this.playerYaw,
          maxSpeed: pMaxSpeed,
          isGrounded: this.playerPos.y <= 0.04,
          airHeight: this.playerPos.y,
          isDefending: this.possession === 'ai',
          lookTargetWorld: pLook,
        },
        dt
      );
    }

    if (this.aiRig && this.aiChar) {
      const aMaxSpeed = 4.35 + (this.aiChar.stats.speed / 100) * 1.75;
      const aLook =
        this.possession === 'ai'
          ? this.southHoopLookTarget
          : this.ball.position;
      this.aiRig.setLocomotion(
        {
          worldVelX: this.aiVel.x,
          worldVelZ: this.aiVel.z,
          facingYaw: this.aiYaw,
          maxSpeed: aMaxSpeed,
          isGrounded: this.aiPos.y <= 0.04,
          airHeight: this.aiPos.y,
          isDefending: this.possession === 'player',
          lookTargetWorld: aLook,
        },
        dt
      );
    }
  }

  private evaluateEndOfRegulation(): void {
    audioManager.playBuzzer();
    if (this.playerBoxStats.score !== this.aiBoxStats.score) {
      this.finishMatch();
    } else {
      this.isOvertime = true;
      audioManager.setClutchMode(true);
      if (this.possession === null) {
        this.setupCheckBallPossession('player', false);
      }
      this.triggerCallout(
        'OVERTIME // SUDDEN DEATH!',
        'SKOR IMBANG — POIN PERTAMA LANGSUNG MENANG!',
        '#fbbf24',
        2.5
      );
    }
  }

  private finishMatch(): void {
    this.matchPhase = 'FINISHED';
    this.shotCharging = false;
    this.playerDunkState.active = false;
    this.aiDunkState.active = false;
    this.matchWinner =
      this.playerBoxStats.score >= this.aiBoxStats.score ? 'player' : 'ai';

    audioManager.stopMatchBGM();
    audioManager.playBuzzer();
    if (this.matchWinner === 'player') {
      audioManager.playCrowdCheer(1.25);
    }
    this.emitMatchHUDSnapshot();
  }

  private updatePlayerActor(dt: number, _elapsed: number): void {
    if (!this.playerChar || !this.playerRig) return;
    const cs = this.playerCombatState;

    if (cs.isStaggered) {
      this.playerPos.y = 0;
      this.playerVel.set(0, 0, 0);
      this.playerRig.setState('stagger');
      return;
    }

    if (this.playerDunkState.active) {
      this.playerDunkState.elapsed += dt;
      const u = Math.min(1, this.playerDunkState.elapsed / this.playerDunkState.duration);

      const targetZ = this.northHoopZ + 0.52;
      this.playerPos.x = THREE.MathUtils.lerp(this.playerDunkState.startPos.x, 0, u);
      this.playerPos.z = THREE.MathUtils.lerp(this.playerDunkState.startPos.z, targetZ, u);
      const jumpPeak = this.playerDunkState.unblockable ? 1.82 : 1.28;
      this.playerPos.y = Math.sin(u * Math.PI) * jumpPeak;

      this.playerRig.setState('dunk');

      if (!this.playerDunkState.slammed && u >= 0.75) {
        this.playerDunkState.slammed = true;
        this.applyOverdriveDunkSlamImpact('player');
        this.possession = null;
        this.ball.executeDunkSlam('player', 'north');
      }

      if (u >= 1) {
        this.playerDunkState.active = false;
        this.playerPos.y = 0;
      }
      return;
    }

    if (cs.blockTimer > 0) {
      const u = 1 - cs.blockTimer / 0.56;
      const leapHeight = 0.76 + (this.playerChar.stats.defense / 100) * 0.3;
      this.playerPos.y = Math.sin(u * Math.PI) * leapHeight;
      this.playerRig.setState('block');
      return;
    }

    if (cs.dashTimer > 0) {
      const dashSpeed = 12.0 * this.combat.getSpeedMultiplier(cs, this.playerChar);
      this.playerVel.set(cs.dashDirXZ.x * dashSpeed, 0, cs.dashDirXZ.y * dashSpeed);
      this.playerPos.x += this.playerVel.x * dt;
      this.playerPos.z += this.playerVel.z * dt;
      this.playerPos.y = 0;
      this.playerRig.setState('dash');

      this.dashTrailAccum += dt;
      if (this.dashTrailAccum >= 0.045) {
        this.dashTrailAccum = 0;
        this.vfx.spawnDashTrail(
          this.playerPos,
          this.playerChar.visuals.primaryHex,
          this.playerChar.visuals.secondaryHex
        );
      }
      return;
    }

    if (cs.strikeTimer > 0) {
      const lungeSpeed = cs.isOffensivePush ? 5.0 : 8.6;
      this.playerVel.set(cs.strikeDirXZ.x * lungeSpeed, 0, cs.strikeDirXZ.y * lungeSpeed);
      this.playerPos.x += this.playerVel.x * dt;
      this.playerPos.z += this.playerVel.z * dt;
      this.playerPos.y = 0;
      this.playerRig.setState('strike');
      return;
    }

    if (this.shotCharging) {
      this.shotJumpElapsed += dt;
      this.shotMeterValue = Math.min(1, this.shotMeterValue + dt * 1.42);
      const jumpPhase = Math.min(1, this.shotJumpElapsed / 0.72);
      this.playerPos.y = Math.sin(jumpPhase * Math.PI) * 0.42;
      this.playerRig.setState('jumpShot');

      if (this.shotMeterValue >= 1) {
        this.releasePlayerJumpShot();
      }
      return;
    }

    if (this.playerPos.y > 0) {
      this.playerPos.y = Math.max(0, this.playerPos.y - dt * 3.8);
    }

    const moveDir = this.computePlayerWorldMoveVector();
    const isMoving = moveDir.lengthSq() > 0.001;
    const shiftHeld =
      this.keysPressed.has('ShiftLeft') || this.keysPressed.has('ShiftRight');
    const freeStamina = cs.overdriveActive && this.playerChar.id === 'anthony-edwards';
    const isSprinting = isMoving && shiftHeld && (freeStamina || cs.stamina > 4);

    if (isSprinting && !freeStamina) {
      cs.stamina = Math.max(0, cs.stamina - dt * 26);
    } else {
      cs.stamina = Math.min(100, cs.stamina + dt * 20);
    }

    const baseSpeed =
      (4.5 + (this.playerChar.stats.speed / 100) * 1.85) *
      this.combat.getSpeedMultiplier(cs, this.playerChar);
    // Agile guards sprint faster than 2.24m titans (balancing Wembanyama's massive block reach)
    const sprintMult =
      1.37 - Math.max(0, this.playerChar.proportions.heightMeters - 1.95) * 0.36;
    const currentSpeed = isSprinting ? baseSpeed * sprintMult : baseSpeed;

    if (isMoving) {
      this.playerVel.set(moveDir.x * currentSpeed, 0, moveDir.y * currentSpeed);
      this.playerPos.x += this.playerVel.x * dt;
      this.playerPos.z += this.playerVel.z * dt;

      const isGuardShuffling = this.possession === 'ai' && !isSprinting;
      if (isGuardShuffling) {
        // Stay squared up facing the ball-handler while executing a real basketball defensive lateral shuffle!
        const guardYaw = Math.atan2(
          this.aiPos.x - this.playerPos.x,
          this.aiPos.z - this.playerPos.z
        );
        this.playerYaw = this.lerpAngle(this.playerYaw, guardYaw, 1 - Math.exp(-dt * 13));
        this.playerRig.setState('defensiveStance');
      } else {
        const targetYaw = Math.atan2(moveDir.x, moveDir.y);
        this.playerYaw = this.lerpAngle(this.playerYaw, targetYaw, 1 - Math.exp(-dt * 14));
        this.playerRig.setState(
          this.possession === 'player'
            ? isSprinting
              ? 'sprint'
              : 'dribble'
            : isSprinting
            ? 'sprint'
            : 'idle'
        );
      }
    } else {
      this.playerVel.set(0, 0, 0);
      if (this.possession === 'player') {
        const hoopYaw = Math.atan2(0 - this.playerPos.x, this.northHoopZ - this.playerPos.z);
        this.playerYaw = this.lerpAngle(this.playerYaw, hoopYaw, 1 - Math.exp(-dt * 6));
        this.playerRig.setState('dribble');
      } else {
        const ballYaw = Math.atan2(
          this.ball.position.x - this.playerPos.x,
          this.ball.position.z - this.playerPos.z
        );
        this.playerYaw = this.lerpAngle(this.playerYaw, ballYaw, 1 - Math.exp(-dt * 8));
        this.playerRig.setState(this.possession === 'ai' ? 'defensiveStance' : 'idle');
      }
    }
  }

  private updateAIActor(dt: number, elapsed: number): void {
    if (!this.aiChar || !this.aiRig) return;
    const cs = this.aiCombatState;

    if (cs.isStaggered) {
      this.aiPos.y = 0;
      this.aiVel.set(0, 0, 0);
      this.aiRig.setState('stagger');
      return;
    }

    if (this.aiDunkState.active) {
      this.aiDunkState.elapsed += dt;
      const u = Math.min(1, this.aiDunkState.elapsed / this.aiDunkState.duration);

      const targetZ = this.southHoopZ - 0.52;
      this.aiPos.x = THREE.MathUtils.lerp(this.aiDunkState.startPos.x, 0, u);
      this.aiPos.z = THREE.MathUtils.lerp(this.aiDunkState.startPos.z, targetZ, u);
      const jumpPeak = this.aiDunkState.unblockable ? 1.82 : 1.25;
      this.aiPos.y = Math.sin(u * Math.PI) * jumpPeak;
      this.aiRig.setState('dunk');

      if (!this.aiDunkState.slammed && u >= 0.75) {
        this.aiDunkState.slammed = true;
        this.applyOverdriveDunkSlamImpact('ai');
        this.possession = null;
        this.ball.executeDunkSlam('ai', 'south');
      }

      if (u >= 1) {
        this.aiDunkState.active = false;
        this.aiPos.y = 0;
      }
      return;
    }

    if (cs.blockTimer > 0) {
      const u = 1 - cs.blockTimer / 0.56;
      const leapHeight = 0.76 + (this.aiChar.stats.defense / 100) * 0.3;
      this.aiPos.y = Math.sin(u * Math.PI) * leapHeight;
      this.aiRig.setState('block');
      return;
    }

    if (cs.dashTimer > 0) {
      const dashSpeed = 11.6 * this.combat.getSpeedMultiplier(cs, this.aiChar);
      this.aiVel.set(cs.dashDirXZ.x * dashSpeed, 0, cs.dashDirXZ.y * dashSpeed);
      this.aiPos.x += this.aiVel.x * dt;
      this.aiPos.z += this.aiVel.z * dt;
      this.aiPos.y = 0;
      this.aiRig.setState('dash');
      if (Math.random() < 0.45) {
        this.vfx.spawnDashTrail(
          this.aiPos,
          this.aiChar.visuals.primaryHex,
          this.aiChar.visuals.secondaryHex
        );
      }
      return;
    }

    if (cs.strikeTimer > 0) {
      const lungeSpeed = cs.isOffensivePush ? 4.8 : 8.2;
      this.aiVel.set(cs.strikeDirXZ.x * lungeSpeed, 0, cs.strikeDirXZ.y * lungeSpeed);
      this.aiPos.x += this.aiVel.x * dt;
      this.aiPos.z += this.aiVel.z * dt;
      this.aiPos.y = 0;
      this.aiRig.setState('strike');
      return;
    }

    if (this.aiJumpTimer > 0) {
      this.aiJumpTimer = Math.max(0, this.aiJumpTimer - dt);
      this.aiPos.y = Math.sin((this.aiJumpTimer / 0.52) * Math.PI) * 0.36;
      this.aiRig.setState('jumpShot');
      return;
    }
    this.aiPos.y = 0;

    const decision = this.aiController.update({
      dt,
      elapsed,
      aiPos: this.aiPos,
      aiCharacter: this.aiChar,
      aiCombat: cs,
      playerPos: this.playerPos,
      playerCombat: this.playerCombatState,
      playerIsShootingOrDunking: this.shotCharging || this.playerDunkState.active,
      ballPos: this.ball.position,
      ballMode: this.ball.mode,
      possession: this.possession,
      aiAttackHoopZ: this.southHoopZ,
      playerAttackHoopZ: this.northHoopZ,
      maxDunkRange: this.combat.getMaxDunkRange(cs, this.aiChar),
    });

    if (decision.wantsOverdrive) {
      this.triggerActorOverdrive('ai');
    }

    if (decision.wantsBlock && this.possession !== 'ai') {
      if (this.combat.tryStartBlock(cs)) {
        this.aiRig.setState('block');
        audioManager.playDashWhoosh();
        return;
      }
    }

    if (decision.wantsDash) {
      if (this.combat.tryStartDash(cs, this.aiChar, decision.dashDirXZ)) {
        this.aiYaw = Math.atan2(decision.dashDirXZ.x, decision.dashDirXZ.y);
        this.aiRig.setState('dash');
        audioManager.playDashWhoosh();
        this.vfx.spawnDashTrail(
          this.aiPos,
          this.aiChar.visuals.primaryHex,
          this.aiChar.visuals.secondaryHex
        );
        return;
      }
    }

    if (decision.wantsStrike) {
      const dx = this.playerPos.x - this.aiPos.x;
      const dz = this.playerPos.z - this.aiPos.z;
      const dir = new THREE.Vector2(dx, dz).normalize();
      if (this.combat.tryStartStrike(cs, dir, this.possession === 'ai')) {
        this.aiYaw = Math.atan2(dir.x, dir.y);
        this.aiRig.setState('strike');
        audioManager.playDashWhoosh();
        return;
      }
    }

    if (this.possession === 'ai') {
      if (decision.wantsDunk) {
        this.initiateAISlamDunk();
        return;
      }
      if (decision.wantsShoot) {
        this.executeAIJumpShot(decision.simulatedMeterPrecision);
        return;
      }
    }

    const isMoving = decision.moveDirXZ.lengthSq() > 0.001;
    const baseSpeed =
      (4.35 + (this.aiChar.stats.speed / 100) * 1.75) *
      this.aiController.config.speedMultiplier *
      this.combat.getSpeedMultiplier(cs, this.aiChar);
    const aiSprintMult =
      1.31 - Math.max(0, this.aiChar.proportions.heightMeters - 1.95) * 0.32;
    const speed = decision.wantsSprint ? baseSpeed * aiSprintMult : baseSpeed;

    if (isMoving) {
      this.aiVel.set(decision.moveDirXZ.x * speed, 0, decision.moveDirXZ.y * speed);
      this.aiPos.x += this.aiVel.x * dt;
      this.aiPos.z += this.aiVel.z * dt;

      const isGuardShuffling = this.possession === 'player' && !decision.wantsSprint;
      if (isGuardShuffling) {
        const guardYaw = Math.atan2(
          this.playerPos.x - this.aiPos.x,
          this.playerPos.z - this.aiPos.z
        );
        this.aiYaw = this.lerpAngle(this.aiYaw, guardYaw, 1 - Math.exp(-dt * 12));
        this.aiRig.setState('defensiveStance');
      } else {
        const targetYaw = Math.atan2(decision.moveDirXZ.x, decision.moveDirXZ.y);
        this.aiYaw = this.lerpAngle(this.aiYaw, targetYaw, 1 - Math.exp(-dt * 12));
        this.aiRig.setState(
          this.possession === 'ai'
            ? decision.wantsSprint
              ? 'sprint'
              : 'dribble'
            : decision.wantsSprint
            ? 'sprint'
            : 'idle'
        );
      }
    } else {
      this.aiVel.set(0, 0, 0);
      const lookTargetX = this.possession === 'ai' ? 0 : this.playerPos.x;
      const lookTargetZ = this.possession === 'ai' ? this.southHoopZ : this.playerPos.z;
      const targetYaw = Math.atan2(lookTargetX - this.aiPos.x, lookTargetZ - this.aiPos.z);
      this.aiYaw = this.lerpAngle(this.aiYaw, targetYaw, 1 - Math.exp(-dt * 8));
      this.aiRig.setState(
        this.possession === 'ai'
          ? 'dribble'
          : this.possession === 'player'
          ? 'defensiveStance'
          : 'idle'
      );
    }
  }

  private applyKnockbackAndBounds(dt: number): void {
    this.playerPos.x += this.playerCombatState.knockbackVelXZ.x * dt;
    this.playerPos.z += this.playerCombatState.knockbackVelXZ.y * dt;

    this.aiPos.x += this.aiCombatState.knockbackVelXZ.x * dt;
    this.aiPos.z += this.aiCombatState.knockbackVelXZ.y * dt;

    const someonePhasing =
      this.playerDunkState.active ||
      this.aiDunkState.active ||
      this.playerCombatState.dashInvulnTimer > 0 ||
      this.aiCombatState.dashInvulnTimer > 0;

    if (!someonePhasing) {
      const dx = this.playerPos.x - this.aiPos.x;
      const dz = this.playerPos.z - this.aiPos.z;
      const dist = Math.hypot(dx, dz);
      const minSep = 0.72;
      if (dist < minSep && dist > 0.0001) {
        const push = (minSep - dist) * 0.5;
        const nx = dx / dist;
        const nz = dz / dist;
        this.playerPos.x += nx * push;
        this.playerPos.z += nz * push;
        this.aiPos.x -= nx * push;
        this.aiPos.z -= nz * push;
      }
    }

    const maxX = COURT_DIMENSIONS.width / 2 - 0.25;
    const maxZ = COURT_DIMENSIONS.length / 2 - 0.25;

    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -maxX, maxX);
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -maxZ, maxZ);
    this.aiPos.x = THREE.MathUtils.clamp(this.aiPos.x, -maxX, maxX);
    this.aiPos.z = THREE.MathUtils.clamp(this.aiPos.z, -maxZ, maxZ);
  }

  private updateBallAndRebounds(dt: number, elapsed: number): void {
    if (this.possession === 'player') {
      const isAirborne = this.shotCharging || this.playerDunkState.active;
      this.syncDribbleBallToCarrier(elapsed, isAirborne, dt);
      if (this.playerDunkState.active && this.playerChar) {
        this.vfx.spawnBallCometTrail(
          this.ball.position,
          this.playerChar.visuals.primaryHex,
          this.playerChar.visuals.secondaryHex,
          this.playerCombatState.overdriveActive
        );
      }
      return;
    }

    if (this.possession === 'ai') {
      const isAirborne = this.aiDunkState.active || this.aiJumpTimer > 0;
      this.syncDribbleBallToCarrier(elapsed, isAirborne, dt);
      if (this.aiDunkState.active && this.aiChar) {
        this.vfx.spawnBallCometTrail(
          this.ball.position,
          this.aiChar.visuals.primaryHex,
          this.aiChar.visuals.secondaryHex,
          this.aiCombatState.overdriveActive
        );
      }
      return;
    }

    this.ball.updatePhysics(dt);

    // Emit curved neon comet trail behind Perfect Green or Overdrive parabolic shots!
    if (this.ball.isEnergizedFlight()) {
      this.ballCometAccum += dt;
      if (this.ballCometAccum >= 0.024) {
        this.ballCometAccum = 0;
        const shooterChar =
          this.ball.getFlightShooter() === 'player' ? this.playerChar : this.aiChar;
        this.vfx.spawnBallCometTrail(
          this.ball.position,
          this.ball.isOverdriveFlight()
            ? shooterChar?.visuals.primaryHex ?? '#00ffa3'
            : '#00ffa3',
          shooterChar?.visuals.secondaryHex ?? '#ffffff',
          this.ball.isOverdriveFlight()
        );
      }
    }

    if (this.ball.canBePickedUp() && this.playerChar && this.aiChar) {
      const pHoriz = Math.hypot(
        this.ball.position.x - this.playerPos.x,
        this.ball.position.z - this.playerPos.z
      );
      const pReachY = this.playerChar.proportions.heightMeters + 0.48;
      const playerCanGrab =
        !this.playerCombatState.isStaggered &&
        pHoriz <= 1.02 &&
        this.ball.position.y <= pReachY;

      const aiHoriz = Math.hypot(
        this.ball.position.x - this.aiPos.x,
        this.ball.position.z - this.aiPos.z
      );
      const aiReachY = this.aiChar.proportions.heightMeters + 0.48;
      const aiCanGrab =
        !this.aiCombatState.isStaggered &&
        aiHoriz <= 0.98 &&
        this.ball.position.y <= aiReachY;

      if (playerCanGrab && (!aiCanGrab || pHoriz <= aiHoriz)) {
        this.possession = 'player';
        this.hasScoredCurrentPossession = false;
        const isStealPickup = this.lastStripper === 'player';
        this.lastStripper = null;

        if (isStealPickup) {
          this.playerBoxStats.steals += 1;
          this.combat.addOverdrive(this.playerCombatState, 14);
          this.triggerCallout(
            'STEAL SECURED!',
            `${this.playerChar.shortName.toUpperCase()} FAST BREAK!`,
            this.playerChar.visuals.primaryHex,
            1.1
          );
        } else {
          this.playerBoxStats.rebounds += 1;
          this.combat.addOverdrive(this.playerCombatState, 10);
          this.triggerCallout(
            'REBOUND!',
            `${this.playerChar.shortName.toUpperCase()} SECURES POSSESSION`,
            this.playerChar.visuals.primaryHex,
            1.0
          );
        }
        this.ball.attachToCarrier('player', this.playerChar.visuals.primaryHex);
        audioManager.playDribbleBounce(1.1);
      } else if (aiCanGrab) {
        this.possession = 'ai';
        this.hasScoredCurrentPossession = false;
        const isStealPickup = this.lastStripper === 'ai';
        this.lastStripper = null;

        if (isStealPickup) {
          this.aiBoxStats.steals += 1;
          this.combat.addOverdrive(this.aiCombatState, 14);
          this.triggerCallout(
            'CPU STEAL!',
            `${this.aiChar.shortName.toUpperCase()} TAKES OVER`,
            this.aiChar.visuals.primaryHex,
            1.1
          );
        } else {
          this.aiBoxStats.rebounds += 1;
          this.combat.addOverdrive(this.aiCombatState, 10);
          this.triggerCallout(
            'CPU REBOUND',
            `${this.aiChar.shortName.toUpperCase()} PUSHES TRANSITION`,
            this.aiChar.visuals.primaryHex,
            1.0
          );
        }
        this.ball.attachToCarrier('ai', this.aiChar.visuals.primaryHex);
        this.aiController.resetPossessionPlan(this.aiChar);
        audioManager.playDribbleBounce(1.0);
      }
    }
  }

  private syncDribbleBallToCarrier(elapsed: number, isAirborneHeld: boolean, dt = 0.016): void {
    const carrierRig = this.possession === 'ai' ? this.aiRig : this.playerRig;
    const carrierYaw = this.possession === 'ai' ? this.aiYaw : this.playerYaw;
    const carrierVel = this.possession === 'ai' ? this.aiVel : this.playerVel;
    if (!carrierRig) return;

    this.syncActorTransforms();
    carrierRig.root.updateMatrixWorld(true);

    const handWorld = new THREE.Vector3();
    carrierRig.rHandAnchor.getWorldPosition(handWorld);

    if (isAirborneHeld) {
      this.ball.updateHeldInHand(handWorld, dt);
    } else {
      const fwd = new THREE.Vector3(Math.sin(carrierYaw), 0, Math.cos(carrierYaw));
      const sprinting = carrierVel.lengthSq() > 42;
      this.ball.updateDribble(handWorld, fwd, elapsed, sprinting);
    }
  }

  private updateFloorZoneHighlight(): void {
    if (this.possession === 'player') {
      const zInfo = evaluateShotZone(this.playerPos.x, this.playerPos.z, this.northHoopZ);
      this.court.setZoneHighlight(zInfo.zone);
    } else if (this.possession === 'ai') {
      const zInfo = evaluateShotZone(this.aiPos.x, this.aiPos.z, this.southHoopZ);
      this.court.setZoneHighlight(zInfo.zone);
    } else {
      this.court.setZoneHighlight('NONE');
    }
  }

  private syncActorTransforms(): void {
    if (this.playerRig) {
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.y = this.playerYaw;
    }
    if (this.aiRig) {
      this.aiRig.root.position.copy(this.aiPos);
      this.aiRig.root.rotation.y = this.aiYaw;
    }
  }

  private lerpAngle(current: number, target: number, alpha: number): number {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * alpha;
  }

  private getPlayerProjectedMeterPos(): { x: number; y: number } {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const anchor = new THREE.Vector3(
      this.playerPos.x + 0.55,
      this.playerPos.y + (this.playerChar?.proportions.heightMeters ?? 2.0) * 0.78,
      this.playerPos.z
    );
    anchor.project(this.camera);

    const sx = THREE.MathUtils.clamp((anchor.x * 0.5 + 0.5) * width, 90, width - 110);
    const sy = THREE.MathUtils.clamp((-anchor.y * 0.5 + 0.5) * height, 100, height - 120);
    return { x: sx, y: sy };
  }

  private snapshotFighterCombat(cs: CombatFighterState): FighterCombatHUDSnapshot {
    return {
      guard: Math.round(cs.guard),
      stamina: Math.round(cs.stamina),
      overdrive: Math.round(cs.overdrive),
      overdriveActive: cs.overdriveActive,
      isStaggered: cs.isStaggered,
      staggerReason: cs.staggerReason,
      isSlowed: cs.slowTimer > 0,
    };
  }

  private buildCurrentRoundMetrics(): MatchRoundMetrics {
    return {
      ...this.roundMetrics,
      playerScore: this.playerBoxStats.score,
      aiScore: this.aiBoxStats.score,
      playerOnePtMade: this.playerBoxStats.onePtMade,
      playerOnePtAtt: this.playerBoxStats.onePtAtt,
      playerTwoPtMade: this.playerBoxStats.twoPtMade,
      playerTwoPtAtt: this.playerBoxStats.twoPtAtt,
      aiTwoPtMade: this.aiBoxStats.twoPtMade,
      playerDunks: this.playerBoxStats.dunks,
      playerRebounds: this.playerBoxStats.rebounds,
      playerSteals: this.playerBoxStats.steals,
      playerBlocks: this.playerBoxStats.blocks,
      playerGuardBreaksInflicted: this.playerBoxStats.guardBreaks,
      playerLooseBallRecoveries: this.playerBoxStats.rebounds + this.playerBoxStats.steals,
    };
  }

  private emitMatchHUDSnapshot(): void {
    if (!this.onMatchHUDUpdate) return;

    const pZone = evaluateShotZone(this.playerPos.x, this.playerPos.z, this.northHoopZ);
    const maxDunkDist = this.playerChar
      ? this.combat.getMaxDunkRange(this.playerCombatState, this.playerChar)
      : 4.55;
    const canDunkNow =
      this.possession === 'player' &&
      pZone.distanceToRim <= maxDunkDist &&
      pZone.distanceToRim >= 0.45;

    const showMeter = this.shotCharging || this.lastShotGradeTimer > 0;
    const screenPt = showMeter ? this.getPlayerProjectedMeterPos() : { x: 0, y: 0 };

    const activeEventHUD: ActiveArenaEventHUD | null =
      this.activeArenaEventSpec &&
      (this.arenaEventPhase === 'WARNING' || this.arenaEventPhase === 'ACTIVE')
        ? {
            type: this.activeArenaEventSpec.type,
            label: this.activeArenaEventSpec.label,
            phase: this.arenaEventPhase,
            remainingSeconds: Math.max(0, Math.ceil(this.arenaEventTimer)),
            playerInsideZone: this.isPlayerInsideActiveEventZone(pZone.zone === 'ARC_2PT'),
            accentHex: this.arenaEventAccentHex,
          }
        : null;

    this.onMatchHUDUpdate({
      phase: this.matchPhase,
      remainingSeconds: Math.ceil(this.remainingTime),
      isOvertime: this.isOvertime,
      isClutchTime: !this.isOvertime && this.remainingTime <= 30.0,
      possession: this.possession,
      playerZone: pZone.zone,
      playerPointsValue: pZone.points,
      canDunkNow,
      playerCombat: this.snapshotFighterCombat(this.playerCombatState),
      aiCombat: this.snapshotFighterCombat(this.aiCombatState),
      playerStats: { ...this.playerBoxStats },
      aiStats: { ...this.aiBoxStats },
      shotMeter: {
        visible: showMeter,
        value: this.shotMeterValue,
        greenStart: Math.max(0, this.shotGreenCenter - this.shotGreenHalfWidth),
        greenEnd: Math.min(1, this.shotGreenCenter + this.shotGreenHalfWidth),
        screenX: screenPt.x,
        screenY: screenPt.y,
        shotPoints: this.shotCharging ? this.shotGatherZonePoints : pZone.points,
        contestLevel: this.activeShotContestLevel,
        lastGrade: this.lastShotGrade,
        lastGradeTimer: this.lastShotGradeTimer,
      },
      callout: this.activeCallout ? { ...this.activeCallout } : null,
      winner: this.matchWinner,
      roundMetrics: this.buildCurrentRoundMetrics(),
      arenaEvent: activeEventHUD,
    });
  }

  public setArenaTheme(theme: ArenaLightingTheme): void {
    this.activeTheme = theme;
    this.scene.background = new THREE.Color(0x1e2532);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(0x1e2532);
    }
    this.court.applyArenaTheme(theme);
  }

  public setCustomNeonPalette(_primaryHex: string, _secondaryHex: string, label?: string): void {
    if (label) {
      this.activeTheme = {
        ...this.activeTheme,
        name: label,
      };
    }
  }

  public setCameraShowcaseView(view: CameraShowcaseView): void {
    this.cameraView = view;
    if (view === 'paint_1pt') {
      this.court.setZoneHighlight('PAINT_1PT');
    } else if (view === 'arc_2pt') {
      this.court.setZoneHighlight('ARC_2PT');
    } else {
      this.court.setZoneHighlight('NONE');
    }
  }

  public setZoneHighlight(zone: 'NONE' | ShotScoreZone): void {
    this.court.setZoneHighlight(zone);
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.clock.start();
    this.loop();
  }

  private loop = (): void => {
    if (this.isDisposed) return;
    this.rafId = window.requestAnimationFrame(this.loop);

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.court.update(elapsed, dt);

    if (this.sceneMode === 'CHARACTER_SELECT') {
      if (this.isTurntableAutoRotate && Math.abs(this.userSpinVelocity) < 0.05) {
        this.turntableAngle += dt * 0.48;
      } else {
        this.turntableAngle += this.userSpinVelocity * dt;
        this.userSpinVelocity *= Math.exp(-dt * 5.5);
      }
      this.turntablePivot.rotation.y = this.turntableAngle;

      if (this.rigPopScale < 0.999) {
        this.rigPopScale += (1 - this.rigPopScale) * (1 - Math.exp(-dt * 14));
        this.turntablePivot.scale.setScalar(this.rigPopScale);
      }

      this.activeShowcaseRig?.update(dt, elapsed);
    } else if (this.sceneMode === 'MATCH') {
      if (!this.isPaused) {
        const inHitstop = this.vfx.consumeHitstop(dt);
        if (!inHitstop) {
          this.updateCoreMatchLoop(dt, elapsed);
        }

        this.hudSyncAccumulator += dt;
        const syncInterval = this.shotCharging ? 0.016 : 0.045;
        if (this.hudSyncAccumulator >= syncInterval) {
          this.hudSyncAccumulator = 0;
          this.emitMatchHUDSnapshot();
        }
      }
    } else {
      this.ball.updateShowcase(elapsed);
    }

    if (!this.isPaused) {
      this.updateCamera(dt, elapsed);
      this.vfx.update(dt);
    }
    this.renderer.render(this.scene, this.camera);

    this.frameCounter++;
    this.fpsAccumulator += dt;
    if (this.fpsAccumulator >= 0.6) {
      const fps = Math.round(this.frameCounter / this.fpsAccumulator);
      this.frameCounter = 0;
      this.fpsAccumulator = 0;
      this.onTelemetry?.({
        fps,
        activeThemeName: this.activeTheme.name,
      });
    }
  };

  private updateCamera(dt: number, elapsed: number): void {
    const px = this.pointerParallax.x * 0.9;
    const py = -this.pointerParallax.y * 0.55;

    if (this.sceneMode === 'CHARACTER_SELECT') {
      this.targetCameraPos.set(px * 0.22, 1.54 + py * 0.14, 4.55);
      this.targetLookAt.set(0, 1.24, 0);
    } else if (this.sceneMode === 'MATCH') {
      const midPlayersX = (this.playerPos.x + this.aiPos.x) * 0.5;
      const midPlayersZ = (this.playerPos.z + this.aiPos.z) * 0.5;
      const focusX = THREE.MathUtils.lerp(midPlayersX, this.ball.position.x, 0.45);
      const focusZ = THREE.MathUtils.lerp(midPlayersZ, this.ball.position.z, 0.45);

      const attackingSouth =
        this.possession === 'ai' || (this.possession === null && focusZ > 2.2);

      if (!attackingSouth) {
        const camZ = THREE.MathUtils.clamp(Math.max(this.playerPos.z, focusZ) + 9.6, -2.2, 18.5);
        const camX = focusX * 0.55 + 1.1;
        const dunkZoom = this.playerDunkState.active ? -1.8 : 0;

        this.targetCameraPos.set(camX, 7.35 + dunkZoom * 0.4, camZ + dunkZoom);
        this.targetLookAt.set(
          focusX * 0.42,
          1.75 + (this.ball.mode === 'FLIGHT' ? 0.55 : 0),
          THREE.MathUtils.clamp(Math.min(focusZ - 3.8, -7.8), -12.6, 4.0)
        );
      } else {
        const camZ = THREE.MathUtils.clamp(Math.max(this.aiPos.z, focusZ) + 7.6, 5.5, 19.8);
        this.targetCameraPos.set(8.6 + focusX * 0.25, 8.15, camZ);
        this.targetLookAt.set(
          focusX * 0.45,
          1.75 + (this.ball.mode === 'FLIGHT' ? 0.55 : 0),
          THREE.MathUtils.clamp(Math.max(focusZ + 2.6, 7.5), -2.0, 12.6)
        );
      }
    } else if (this.cameraView === 'orbit') {
      this.orbitAngle += dt * 0.145;
      const radius = 20.5 + Math.sin(elapsed * 0.35) * 2.4;
      const elevation = 7.4 + Math.sin(elapsed * 0.28 + 0.8) * 2.3;

      this.targetCameraPos.set(
        Math.cos(this.orbitAngle) * radius + px,
        Math.max(3.6, elevation + py),
        Math.sin(this.orbitAngle) * radius
      );
      this.targetLookAt.set(
        0,
        1.55 + Math.sin(elapsed * 0.4) * 0.35,
        Math.sin(this.orbitAngle * 0.5) * 2.2
      );
    } else if (this.cameraView === 'paint_1pt') {
      const sway = Math.sin(elapsed * 0.55) * 1.4;
      this.targetCameraPos.set(6.8 + sway + px * 0.6, 5.8 + py * 0.4, -3.2);
      this.targetLookAt.set(0, 1.35, -11.2);
    } else if (this.cameraView === 'arc_2pt') {
      const sway = Math.sin(elapsed * 0.45) * 2.1;
      this.targetCameraPos.set(-8.2 + sway + px * 0.7, 7.6 + py * 0.5, 0.8);
      this.targetLookAt.set(0, 1.4, -9.6);
    } else if (this.cameraView === 'hoop_closeup') {
      const sway = Math.sin(elapsed * 0.6) * 1.1;
      this.targetCameraPos.set(2.8 + sway + px * 0.4, 3.65 + py * 0.3, -8.8);
      this.targetLookAt.set(0, 2.95, -12.425);
    }

    const lerpSpeed = this.sceneMode === 'MATCH' ? 5.4 : 4.2;
    const lerpAlpha = 1 - Math.exp(-dt * lerpSpeed);
    this.camera.position.lerp(this.targetCameraPos, lerpAlpha);
    this.currentLookAt.lerp(this.targetLookAt, lerpAlpha);

    // Apply damped 3D Camera Shake offset directly onto final camera pose for crisp impact punch!
    const shake = this.vfx.getCameraShakeOffset(dt, elapsed);
    this.camera.position.add(shake);
    this.camera.lookAt(this.currentLookAt);
  }

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;

    audioManager.stopMatchBGM();

    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('contextmenu', this.handleContextMenu);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    this.clearShowcaseRig();
    this.clearMatchRigs();

    this.stageGeometries.forEach((g) => g.dispose());
    this.stageMaterials.forEach((m) => m.dispose());
    this.stageTextures.forEach((t) => t.dispose());
    this.stageGeometries = [];
    this.stageMaterials = [];
    this.stageTextures = [];

    this.court.dispose();
    this.ball.dispose();
    this.vfx.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
