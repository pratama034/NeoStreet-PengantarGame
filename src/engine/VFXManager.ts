import * as THREE from 'three';

interface PooledSpark {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  baseScale: number;
  active: boolean;
}

interface PooledShockwave {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  maxScale: number;
  riseSpeed: number;
  active: boolean;
}

/**
 * AAA Game Feel & Zero-GC Pooled 3D Neon VFX Manager:
 * - Hitstop (45-65ms impact freeze) & damped 3D Camera Shake
 * - Pre-allocated 3D Neon Particle Pool (Swish rim burst, Dunk floor shockwaves,
 *   curved Perfect Green / Overdrive ball comet trail, Dribble Dash trail, & Kinetic Strike sparks)
 */
export class VFXManager {
  public readonly group: THREE.Group;

  // Ambient rooftop floating cyber-dust
  private particles: THREE.Points;
  private particleGeo: THREE.BufferGeometry;
  private particleMat: THREE.PointsMaterial;
  private velocities: Float32Array;
  private readonly ambientCount = 64;

  // Pre-allocated zero-GC object pools for locked 60 FPS
  private sparkPool: PooledSpark[] = [];
  private shockwavePool: PooledShockwave[] = [];
  private sparkCursor = 0;
  private shockwaveCursor = 0;
  private readonly sparkPoolSize = 160;
  private readonly shockwavePoolSize = 14;

  private sparkSharedGeo: THREE.SphereGeometry;
  private ringSharedGeo: THREE.RingGeometry;

  // Game Feel Juice: Hitstop (seconds) & Damped Camera Shake
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private shakeDuration = 0;
  private shakeTimer = 0;
  private readonly shakeOffset = new THREE.Vector3();

  // Accessibility options (Rival Run / Global)
  private reduceCameraShake = false;
  private reduceFlashEffects = false;

  constructor(primaryColor = '#00f0ff') {
    this.group = new THREE.Group();
    this.group.name = 'VFXManagerGroup';

    const positions = new Float32Array(this.ambientCount * 3);
    this.velocities = new Float32Array(this.ambientCount * 3);

    for (let i = 0; i < this.ambientCount; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 34;
      positions[i3 + 1] = Math.random() * 14 + 0.2;
      positions[i3 + 2] = (Math.random() - 0.5) * 44;

      this.velocities[i3] = (Math.random() - 0.5) * 0.25;
      this.velocities[i3 + 1] = 0.25 + Math.random() * 0.55;
      this.velocities[i3 + 2] = (Math.random() - 0.5) * 0.25;
    }

    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    this.particleMat = new THREE.PointsMaterial({
      color: new THREE.Color(primaryColor),
      size: 0.065,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });

    this.particles = new THREE.Points(this.particleGeo, this.particleMat);
    this.group.add(this.particles);

    this.sparkSharedGeo = new THREE.SphereGeometry(0.056, 8, 8);
    this.ringSharedGeo = new THREE.RingGeometry(0.4, 0.55, 42);

    this.initPools();
  }

  private initPools(): void {
    for (let i = 0; i < this.sparkPoolSize; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.sparkSharedGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.sparkPool.push({
        mesh,
        mat,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.4,
        gravity: 10,
        baseScale: 1,
        active: false,
      });
    }

    for (let i = 0; i < this.shockwavePoolSize; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.ringSharedGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.shockwavePool.push({
        mesh,
        mat,
        life: 0,
        maxLife: 0.5,
        maxScale: 6,
        riseSpeed: 0,
        active: false,
      });
    }
  }

  private acquireSpark(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: string,
    maxLife: number,
    gravity: number,
    baseScale = 1.0
  ): void {
    const sp = this.sparkPool[this.sparkCursor];
    this.sparkCursor = (this.sparkCursor + 1) % this.sparkPoolSize;

    sp.mesh.position.set(x, y, z);
    sp.mesh.scale.setScalar(this.reduceFlashEffects ? baseScale * 0.72 : baseScale);
    sp.mesh.visible = true;
    sp.mat.color.set(colorHex);
    sp.mat.opacity = this.reduceFlashEffects ? 0.45 : 1;
    sp.vel.set(vx, vy, vz);
    sp.life = maxLife;
    sp.maxLife = maxLife;
    sp.gravity = gravity;
    sp.baseScale = baseScale;
    sp.active = true;
  }

  private acquireShockwave(
    x: number,
    y: number,
    z: number,
    colorHex: string,
    maxScale: number,
    maxLife = 0.5,
    riseSpeed = 0
  ): void {
    const sw = this.shockwavePool[this.shockwaveCursor];
    this.shockwaveCursor = (this.shockwaveCursor + 1) % this.shockwavePoolSize;

    sw.mesh.position.set(x, y, z);
    sw.mesh.scale.set(1, 1, 1);
    sw.mesh.visible = true;
    sw.mat.color.set(colorHex);
    sw.mat.opacity = this.reduceFlashEffects ? 0.35 : 0.95;
    sw.life = maxLife;
    sw.maxLife = maxLife;
    sw.maxScale = maxScale;
    sw.riseSpeed = riseSpeed;
    sw.active = true;
  }

  // ============================================================================
  // AAA GAME FEEL JUICE: HITSTOP (45-65ms) & DYNAMIC CAMERA SHAKE
  // ============================================================================

  /** Triggers brief impact freeze-frame (e.g. 0.048s - 0.065s) for Dunk, Guard Break, & Jump Block */
  public triggerHitstop(durationSec = 0.055): void {
    this.hitstopTimer = Math.max(this.hitstopTimer, durationSec);
  }

  /** Consumes hitstop time and returns true while gameplay physics should pause on impact frame */
  public consumeHitstop(dt: number): boolean {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return true;
    }
    return false;
  }

  public setAccessibilityOptions(opts: {
    reduceCameraShake?: boolean;
    reduceFlashEffects?: boolean;
  }): void {
    if (typeof opts.reduceCameraShake === 'boolean') {
      this.reduceCameraShake = opts.reduceCameraShake;
    }
    if (typeof opts.reduceFlashEffects === 'boolean') {
      this.reduceFlashEffects = opts.reduceFlashEffects;
    }
  }

  /** Triggers damped directional/multi-axis camera shake */
  public triggerCameraShake(intensity: number, durationSec = 0.28): void {
    const scaledIntensity = this.reduceCameraShake ? intensity * 0.18 : intensity;
    if (scaledIntensity >= this.shakeIntensity * 0.85 || this.shakeTimer <= 0) {
      this.shakeIntensity = Math.max(this.shakeIntensity, scaledIntensity);
      this.shakeDuration = Math.max(0.08, durationSec);
      this.shakeTimer = this.shakeDuration;
    }
  }

  public getCameraShakeOffset(dt: number, elapsed: number): THREE.Vector3 {
    if (this.shakeTimer <= 0) {
      this.shakeOffset.set(0, 0, 0);
      this.shakeIntensity = 0;
      return this.shakeOffset;
    }

    this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    const decay = Math.pow(this.shakeTimer / this.shakeDuration, 1.4);
    const amp = this.shakeIntensity * decay;

    // High-frequency organic multi-sine shake (smooth & crisp, never nauseating)
    this.shakeOffset.set(
      Math.sin(elapsed * 58.0) * amp + (Math.random() - 0.5) * amp * 0.35,
      Math.cos(elapsed * 64.0) * amp * 0.85 + (Math.random() - 0.5) * amp * 0.35,
      Math.sin(elapsed * 47.0) * amp * 0.4
    );
    return this.shakeOffset;
  }

  public setAccentColor(hex: string): void {
    this.particleMat.color.set(hex);
  }

  public setAmbientColor(color: THREE.Color): void {
    this.particleMat.color.copy(color);
  }

  // ============================================================================
  // 3D NEON PARTICLE EFFECTS
  // ============================================================================

  /** Radiant 3D spark explosion at the rim on Swish or Slam Dunk + shockwave rings! */
  public spawnRimBurst(
    origin: THREE.Vector3,
    primaryHex: string,
    isDunk = false,
    secondaryHex = '#ffffff'
  ): void {
    const sparkCount = isDunk ? 32 : 20;
    const speedScale = isDunk ? 7.2 : 4.2;

    for (let i = 0; i < sparkCount; i++) {
      const theta = (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const up = (Math.random() - 0.22) * speedScale;
      const radial = (0.35 + Math.random() * 0.78) * speedScale;
      const col = i % 3 === 0 ? secondaryHex : primaryHex;

      this.acquireSpark(
        origin.x,
        origin.y,
        origin.z,
        Math.cos(theta) * radial,
        up,
        Math.sin(theta) * radial,
        col,
        isDunk ? 0.66 : 0.48,
        12.5,
        isDunk ? 1.4 : 1.15
      );
    }

    // Elevated halo ring around the rim on every swish!
    this.acquireShockwave(origin.x, origin.y, origin.z, primaryHex, isDunk ? 4.8 : 2.8, 0.42, 0.6);

    // Dual concentric floor shockwave rings underneath the hoop on Slam Dunk!
    if (isDunk) {
      this.acquireShockwave(origin.x, 0.028, origin.z, primaryHex, 7.5, 0.54, 0);
      this.acquireShockwave(origin.x, 0.032, origin.z, secondaryHex, 5.0, 0.42, 0);
    }
  }

  /** Emits curved neon comet trail particles behind the ball during Perfect Green or Overdrive shots! */
  public spawnBallCometTrail(
    ballPos: THREE.Vector3,
    primaryHex: string,
    secondaryHex: string,
    isOverdrive: boolean
  ): void {
    const count = isOverdrive ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const col = i % 2 === 0 ? primaryHex : secondaryHex;
      this.acquireSpark(
        ballPos.x + (Math.random() - 0.5) * 0.12,
        ballPos.y + (Math.random() - 0.5) * 0.12,
        ballPos.z + (Math.random() - 0.5) * 0.12,
        (Math.random() - 0.5) * 0.45,
        (Math.random() - 0.5) * 0.45,
        (Math.random() - 0.5) * 0.45,
        col,
        isOverdrive ? 0.42 : 0.32,
        0,
        isOverdrive ? 1.45 : 1.15
      );
    }
  }

  /** Leaves glowing character-themed neon particles along a Dribble Dash path */
  public spawnDashTrail(origin: THREE.Vector3, primaryHex: string, secondaryHex: string): void {
    for (let i = 0; i < 4; i++) {
      const col = i % 2 === 0 ? primaryHex : secondaryHex;
      this.acquireSpark(
        origin.x + (Math.random() - 0.5) * 0.42,
        0.35 + Math.random() * 1.15,
        origin.z + (Math.random() - 0.5) * 0.42,
        (Math.random() - 0.5) * 1.1,
        0.55 + Math.random() * 1.0,
        (Math.random() - 0.5) * 1.1,
        col,
        0.34,
        0,
        1.3
      );
    }
  }

  /** Spawns kinetic collision sparks on Strike, Guard Break, Ankle Breaker, or Jump Block */
  public spawnCombatImpact(origin: THREE.Vector3, colorHex: string, heavy = false): void {
    const count = heavy ? 26 : 14;
    const speed = heavy ? 6.2 : 3.8;

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const radial = (0.3 + Math.random() * 0.8) * speed;
      this.acquireSpark(
        origin.x,
        origin.y,
        origin.z,
        Math.cos(theta) * radial,
        1.2 + Math.random() * speed * 0.65,
        Math.sin(theta) * radial,
        colorHex,
        heavy ? 0.52 : 0.34,
        11.5,
        heavy ? 1.35 : 1.05
      );
    }
  }

  /** Spawns an expanding 3D horizontal neon shockwave ring on the asphalt floor */
  public spawnFloorShockwave(originXZ: THREE.Vector3, colorHex: string, maxScale = 6.5): void {
    this.acquireShockwave(originXZ.x, 0.026, originXZ.z, colorHex, maxScale, 0.48, 0);
  }

  public update(dt: number): void {
    const posAttr = this.particleGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    for (let i = 0; i < this.ambientCount; i++) {
      const i3 = i * 3;
      arr[i3] += this.velocities[i3] * dt;
      arr[i3 + 1] += this.velocities[i3 + 1] * dt;
      arr[i3 + 2] += this.velocities[i3 + 2] * dt;

      if (arr[i3 + 1] > 15) {
        arr[i3] = (Math.random() - 0.5) * 34;
        arr[i3 + 1] = 0.15;
        arr[i3 + 2] = (Math.random() - 0.5) * 44;
      }
    }
    posAttr.needsUpdate = true;

    // Update pooled sparks with zero allocations
    for (let i = 0; i < this.sparkPoolSize; i++) {
      const sp = this.sparkPool[i];
      if (!sp.active) continue;

      sp.life -= dt;
      if (sp.life <= 0) {
        sp.active = false;
        sp.mesh.visible = false;
        continue;
      }

      sp.vel.y -= sp.gravity * dt;
      sp.mesh.position.addScaledVector(sp.vel, dt);
      const ratio = sp.life / sp.maxLife;
      sp.mesh.scale.setScalar(sp.baseScale * (0.35 + ratio * 0.85));
      sp.mat.opacity = ratio;
    }

    // Update pooled shockwave rings with zero allocations
    for (let i = 0; i < this.shockwavePoolSize; i++) {
      const sw = this.shockwavePool[i];
      if (!sw.active) continue;

      sw.life -= dt;
      if (sw.life <= 0) {
        sw.active = false;
        sw.mesh.visible = false;
        continue;
      }

      const progress = 1 - sw.life / sw.maxLife;
      const scale = 1 + progress * sw.maxScale;
      sw.mesh.scale.set(scale, scale, 1);
      if (sw.riseSpeed !== 0) {
        sw.mesh.position.y += sw.riseSpeed * dt;
      }
      sw.mat.opacity = (1 - progress) * 0.92;
    }
  }

  public dispose(): void {
    this.sparkPool.forEach((sp) => sp.mat.dispose());
    this.shockwavePool.forEach((sw) => sw.mat.dispose());
    this.sparkPool = [];
    this.shockwavePool = [];
    this.sparkSharedGeo.dispose();
    this.ringSharedGeo.dispose();
    this.particleGeo.dispose();
    this.particleMat.dispose();
  }
}
