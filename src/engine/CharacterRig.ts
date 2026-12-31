import * as THREE from 'three';
import type { NBACharacterData } from '../data/characters';

export type CharacterAnimState =
  | 'idle'
  | 'dribble'
  | 'sprint'
  | 'jumpShot'
  | 'dunk'
  | 'dash'
  | 'strike'
  | 'block'
  | 'stagger'
  | 'defensiveStance'
  | 'closeoutSlide'
  | 'whiffStumble';

export interface CharacterLocomotionInput {
  worldVelX: number;
  worldVelZ: number;
  facingYaw: number;
  maxSpeed: number;
  isGrounded: boolean;
  airHeight: number;
  isDefending: boolean;
  lookTargetWorld?: THREE.Vector3 | null;
}

interface JointTargets {
  pelvisXOffset: number;
  pelvisYOffset: number;
  pelvisZOffset: number;
  pelvisRotX: number;
  pelvisRotY: number;
  pelvisRotZ: number;

  spineRotX: number;
  spineRotY: number;
  spineRotZ: number;

  chestRotX: number;
  chestRotY: number;
  chestRotZ: number;

  neckRotX: number;
  neckRotY: number;
  headRotX: number;
  headRotY: number;
  headRotZ: number;

  lClavicleZ: number;
  rClavicleZ: number;

  lShoulderX: number;
  lShoulderY: number;
  lShoulderZ: number;
  lElbowX: number;
  lWristX: number;
  lWristZ: number;

  rShoulderX: number;
  rShoulderY: number;
  rShoulderZ: number;
  rElbowX: number;
  rWristX: number;
  rWristZ: number;

  lHipX: number;
  lHipY: number;
  lHipZ: number;
  lKneeX: number;
  lAnkleX: number;
  lAnkleZ: number;

  rHipX: number;
  rHipY: number;
  rHipZ: number;
  rKneeX: number;
  rAnkleX: number;
  rAnkleZ: number;
}

/**
 * Clean Street Edition (v2.1+) — Sculpted Organic 3D Humanoid & Biomechanical Animator.
 * - Organic contoured athletic anatomy (LatheGeometry muscles, sculpted chest/head/sneakers/hands)
 * - Full human skeletal hierarchy: Pelvis -> Lumbar Spine -> Chest -> Neck/Head, Clavicles -> Shoulders -> Elbows -> Wrists, Hips -> Knees -> Ankles
 * - Speed- & direction-synchronized locomotion (forward stride, defensive lateral shuffle, crossover lean, heel-toe footwork)
 * - Damped landing impact spring, counter-rotating spine/pelvis, gooseneck shot wrist snap, and natural head look-at tracking
 */
export class CharacterRig {
  public readonly root: THREE.Group;
  public readonly characterData: NBACharacterData;
  public state: CharacterAnimState = 'idle';

  // Minimalist thin floor ring
  private floorRingGroup!: THREE.Group;
  private floorRingMesh!: THREE.Mesh;
  private floorRingMat!: THREE.MeshBasicMaterial;
  private overdriveOuterRing!: THREE.Mesh;
  private overdriveOuterMat!: THREE.MeshBasicMaterial;
  private isOverdriveVisual = false;

  // Full Human Skeletal Hierarchy
  private pelvisGroup!: THREE.Group;
  private spineLowerPivot!: THREE.Group;
  private chestPivot!: THREE.Group;
  private neckPivot!: THREE.Group;
  private headPivot!: THREE.Group;

  private lClaviclePivot!: THREE.Group;
  private lShoulderPivot!: THREE.Group;
  private lElbowPivot!: THREE.Group;
  private lWristPivot!: THREE.Group;

  private rClaviclePivot!: THREE.Group;
  private rShoulderPivot!: THREE.Group;
  private rElbowPivot!: THREE.Group;
  private rWristPivot!: THREE.Group;
  public rHandAnchor!: THREE.Group;

  private lHipPivot!: THREE.Group;
  private lKneePivot!: THREE.Group;
  private lAnklePivot!: THREE.Group;

  private rHipPivot!: THREE.Group;
  private rKneePivot!: THREE.Group;
  private rAnklePivot!: THREE.Group;

  // Optional showcase basketball synced to dribble / shot / dunk animations
  private propBallGroup!: THREE.Group;
  private propBallMesh!: THREE.Mesh;
  private showPropBall = false;

  private baseHipY = 1.0;
  private stateTime = 0;
  private joints: JointTargets = this.createNeutralJoints();

  // Biomechanical locomotion & secondary-motion physics state
  private hasLiveLocomotion = false;
  private localForwardSpeed = 0;
  private localStrafeSpeed = 0;
  private normalizedSpeed = 0;
  private smoothedForward = 0;
  private smoothedStrafe = 0;
  private smoothedTurnRate = 0;
  private prevFacingYaw = 0;
  private gaitPhase = 0;
  private wasAirborne = false;
  private peakAirHeight = 0;
  private landingCompression = 0;
  private landingCompressionVel = 0;
  private lookTargetWorld: THREE.Vector3 | null = null;
  private smoothedHeadLookYaw = 0;
  private smoothedHeadLookPitch = 0;
  private tempVecA = new THREE.Vector3();
  private tempVecB = new THREE.Vector3();

  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private textures: THREE.Texture[] = [];

  constructor(characterData: NBACharacterData, options?: { withPropBall?: boolean }) {
    this.characterData = characterData;
    this.showPropBall = Boolean(options?.withPropBall);

    this.root = new THREE.Group();
    this.root.name = `CharacterRig_${characterData.id}`;

    this.buildMinimalistFloorRing();
    this.buildOrganicArticulatedBody();
    this.buildPropBasketball();
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private trackTex<T extends THREE.Texture>(t: T): T {
    this.textures.push(t);
    return t;
  }

  /**
   * Creates an anatomically contoured limb segment oriented downwards from y=0 to y=-length.
   * profile: array of [t (0=top .. 1=bottom), radius]
   */
  private createSculptedLimbGeo(
    length: number,
    profile: [number, number][],
    radialSegments = 14
  ): THREE.BufferGeometry {
    const pts = profile.map(([t, r]) => new THREE.Vector2(Math.max(0.002, r), -t * length));
    const geo = new THREE.LatheGeometry(pts, radialSegments);
    geo.computeVertexNormals();
    return this.trackGeo(geo);
  }

  private createNeutralJoints(): JointTargets {
    return {
      pelvisXOffset: 0,
      pelvisYOffset: 0,
      pelvisZOffset: 0,
      pelvisRotX: 0,
      pelvisRotY: 0,
      pelvisRotZ: 0,
      spineRotX: 0.03,
      spineRotY: 0,
      spineRotZ: 0,
      chestRotX: 0.02,
      chestRotY: 0,
      chestRotZ: 0,
      neckRotX: -0.02,
      neckRotY: 0,
      headRotX: -0.02,
      headRotY: 0,
      headRotZ: 0,
      lClavicleZ: 0,
      rClavicleZ: 0,
      lShoulderX: 0.08,
      lShoulderY: 0.05,
      lShoulderZ: 0.14,
      lElbowX: -0.34,
      lWristX: 0.06,
      lWristZ: 0.04,
      rShoulderX: 0.08,
      rShoulderY: -0.05,
      rShoulderZ: -0.14,
      rElbowX: -0.34,
      rWristX: 0.06,
      rWristZ: -0.04,
      lHipX: -0.06,
      lHipY: 0.05,
      lHipZ: 0.04,
      lKneeX: 0.12,
      lAnkleX: -0.06,
      lAnkleZ: -0.02,
      rHipX: -0.06,
      rHipY: -0.05,
      rHipZ: -0.04,
      rKneeX: 0.12,
      rAnkleX: -0.06,
      rAnkleZ: 0.02,
    };
  }

  public setState(nextState: CharacterAnimState): void {
    if (this.state !== nextState) {
      this.state = nextState;
      this.stateTime = 0;
    }
  }

  public setPropBallVisible(visible: boolean): void {
    this.showPropBall = visible;
    this.propBallGroup.visible = visible;
  }

  /**
   * Feeds real-time match movement velocity, facing orientation, airborne state, and look-at target
   * so strides, defensive slides, body banking, and landing absorption react like a real athlete.
   */
  public setLocomotion(input: CharacterLocomotionInput, dt: number): void {
    this.hasLiveLocomotion = true;

    const sinY = Math.sin(input.facingYaw);
    const cosY = Math.cos(input.facingYaw);

    // Project world XZ velocity onto character-local Forward (+Z) and Right (+X)
    // Note: in Three.js rotation.y = yaw maps local +Z to (sin(yaw), 0, cos(yaw))
    // and local +X to (cos(yaw), 0, -sin(yaw)).
    const forward = input.worldVelX * sinY + input.worldVelZ * cosY;
    const right = input.worldVelX * cosY - input.worldVelZ * sinY;

    this.localForwardSpeed = forward;
    this.localStrafeSpeed = right;

    const speed = Math.hypot(input.worldVelX, input.worldVelZ);
    const safeMax = Math.max(1.5, input.maxSpeed);
    this.normalizedSpeed = THREE.MathUtils.clamp(speed / safeMax, 0, 1.35);

    // Smooth angular velocity for organic torso bank into sharp turns
    let yawDiff = ((input.facingYaw - this.prevFacingYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    const rawTurnRate = dt > 0.0001 ? THREE.MathUtils.clamp(yawDiff / dt, -9, 9) : 0;
    this.smoothedTurnRate += (rawTurnRate - this.smoothedTurnRate) * (1 - Math.exp(-dt * 10));
    this.prevFacingYaw = input.facingYaw;

    // Detect airborne takeoff & landing impact compression
    const currentlyAirborne = !input.isGrounded || input.airHeight > 0.08;
    if (currentlyAirborne) {
      this.wasAirborne = true;
      this.peakAirHeight = Math.max(this.peakAirHeight, input.airHeight);
    } else if (this.wasAirborne) {
      // Trigger damped spring knee-bend impact proportional to fall height
      const impactStrength = THREE.MathUtils.clamp(this.peakAirHeight * 0.22, 0.05, 0.24);
      this.landingCompressionVel -= impactStrength * 16;
      this.wasAirborne = false;
      this.peakAirHeight = 0;
    }

    this.lookTargetWorld = input.lookTargetWorld ?? null;
  }

  private buildMinimalistFloorRing(): void {
    const { auraHex, secondaryHex } = this.characterData.visuals;
    this.floorRingGroup = new THREE.Group();
    this.floorRingGroup.position.y = 0.014;

    const ringGeo = this.trackGeo(new THREE.RingGeometry(0.44, 0.49, 48));
    this.floorRingMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(auraHex),
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.floorRingMesh = new THREE.Mesh(ringGeo, this.floorRingMat);
    this.floorRingMesh.rotation.x = -Math.PI / 2;
    this.floorRingGroup.add(this.floorRingMesh);

    const outerGeo = this.trackGeo(new THREE.RingGeometry(0.54, 0.575, 48));
    this.overdriveOuterMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(secondaryHex),
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.overdriveOuterRing = new THREE.Mesh(outerGeo, this.overdriveOuterMat);
    this.overdriveOuterRing.rotation.x = -Math.PI / 2;
    this.overdriveOuterRing.visible = false;
    this.floorRingGroup.add(this.overdriveOuterRing);

    this.root.add(this.floorRingGroup);
  }

  public setOverdriveAura(active: boolean): void {
    if (this.isOverdriveVisual === active) return;
    this.isOverdriveVisual = active;
    this.overdriveOuterRing.visible = active;
    this.floorRingMat.opacity = active ? 0.88 : 0.55;
    this.floorRingGroup.scale.setScalar(active ? 1.12 : 1.0);
  }

  private buildOrganicArticulatedBody(): void {
    const { proportions, visuals } = this.characterData;
    const hScale = proportions.heightScale;
    const sWidth = proportions.shoulderWidth;
    const aScale = proportions.armLength;
    const bulk = proportions.torsoBulk;

    const shoeH = 0.105 * hScale;
    const calfLen = 0.44 * hScale;
    const thighLen = 0.465 * hScale;
    this.baseHipY = shoeH + calfLen + thighLen;

    const pelvisH = 0.155 * hScale;
    const lumbarH = 0.17 * hScale;
    const chestH = 0.40 * hScale;
    const neckH = 0.075 * hScale;
    const headH = 0.23 * Math.pow(hScale, 0.45);

    const chestW = 0.42 * sWidth;
    const chestD = 0.245 * bulk;
    const waistW = 0.325 * bulk;

    const upperArmLen = 0.325 * aScale;
    const forearmLen = 0.295 * aScale;
    const armRadius = 0.056 * Math.pow(bulk, 0.65);

    // Clean Matte Athletic Materials (roughness: 0.85, metalness: 0.05)
    const skinMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: visuals.skinToneHex,
        roughness: 0.56,
        metalness: 0.02,
      })
    );

    const hairMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: visuals.hairHex,
        roughness: 0.88,
        metalness: 0.02,
      })
    );

    const shortsMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: visuals.shortsHex,
        roughness: 0.86,
        metalness: 0.04,
      })
    );

    const darkFabricMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1E2430',
        roughness: 0.82,
        metalness: 0.08,
      })
    );

    const primaryTrimMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: visuals.primaryHex,
        roughness: 0.78,
        metalness: 0.06,
      })
    );

    const secondaryTrimMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: visuals.secondaryHex,
        roughness: 0.72,
        metalness: 0.1,
      })
    );

    const sockMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#E5E7EB',
        roughness: 0.88,
        metalness: 0.02,
      })
    );

    // =========================================================================
    // 1. PELVIS & ATHLETIC SHORTS (Sculpted rounded hip volume)
    // =========================================================================
    this.pelvisGroup = new THREE.Group();
    this.pelvisGroup.position.set(0, this.baseHipY, 0);
    this.root.add(this.pelvisGroup);

    const pelvisGeo = this.trackGeo(new THREE.SphereGeometry(1, 18, 14));
    pelvisGeo.scale(waistW * 0.56, pelvisH * 0.62, chestD * 0.52);
    const pelvisMesh = new THREE.Mesh(pelvisGeo, shortsMat);
    pelvisMesh.position.y = 0.01;
    pelvisMesh.castShadow = true;
    pelvisMesh.receiveShadow = true;
    this.pelvisGroup.add(pelvisMesh);

    // Rounded elastic waistband
    const waistbandGeo = this.trackGeo(new THREE.CylinderGeometry(waistW * 0.51, waistW * 0.53, 0.042, 20));
    waistbandGeo.scale(1.0, 1.0, (chestD * 0.94) / waistW);
    const waistband = new THREE.Mesh(waistbandGeo, secondaryTrimMat);
    waistband.position.y = pelvisH * 0.44;
    this.pelvisGroup.add(waistband);

    // =========================================================================
    // 2. LUMBAR SPINE (Lower Abdomen — allows organic torso twist & bend!)
    // =========================================================================
    this.spineLowerPivot = new THREE.Group();
    this.spineLowerPivot.position.set(0, pelvisH * 0.44, 0);
    this.pelvisGroup.add(this.spineLowerPivot);

    const jerseyBaseMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: visuals.jerseyBgHex,
        roughness: 0.85,
        metalness: 0.05,
      })
    );

    const lumbarGeo = this.trackGeo(new THREE.CylinderGeometry(waistW * 0.52, waistW * 0.49, lumbarH + 0.04, 18));
    lumbarGeo.scale(1.0, 1.0, (chestD * 0.92) / waistW);
    const lumbarMesh = new THREE.Mesh(lumbarGeo, jerseyBaseMat);
    lumbarMesh.position.y = lumbarH * 0.48;
    lumbarMesh.castShadow = true;
    lumbarMesh.receiveShadow = true;
    this.spineLowerPivot.add(lumbarMesh);

    // =========================================================================
    // 3. UPPER CHEST / SCULPTED ATHLETIC JERSEY TORSO
    // =========================================================================
    this.chestPivot = new THREE.Group();
    this.chestPivot.position.set(0, lumbarH * 0.9, 0);
    this.spineLowerPivot.add(this.chestPivot);

    const frontJerseyTex = this.createMatteJerseyTexture('front');
    const backJerseyTex = this.createMatteJerseyTexture('back');

    const frontJerseyMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: frontJerseyTex,
        roughness: 0.85,
        metalness: 0.05,
      })
    );
    const backJerseyMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: backJerseyTex,
        roughness: 0.85,
        metalness: 0.05,
      })
    );

    // Sculpted organic athletic chest (rounded pectorals, lats, and smooth shoulder slope)
    const totalTorsoMeshH = chestH + 0.08;
    const torsoGeo = this.trackGeo(new THREE.BoxGeometry(chestW, totalTorsoMeshH, chestD, 8, 10, 6));
    const tPos = torsoGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < tPos.count; i++) {
      const vx = tPos.getX(i);
      const vy = tPos.getY(i);
      const vz = tPos.getZ(i);

      const nx = vx / (chestW / 2); // -1..1
      const ny = (vy + totalTorsoMeshH / 2) / totalTorsoMeshH; // 0..1 (bottom..top)
      const nz = vz / (chestD / 2); // -1..1

      // Elliptical cross-section rounding (removes blocky box corners!)
      const radial2D = Math.hypot(nx, nz);
      let rx = nx;
      let rz = nz;
      if (radial2D > 0.0001) {
        const superEllipse = Math.pow(
          Math.pow(Math.abs(nx), 2.5) + Math.pow(Math.abs(nz), 2.5),
          1 / 2.5
        );
        const blend = radial2D / Math.max(superEllipse, 0.0001);
        rx = nx * (0.35 + 0.65 / Math.max(blend, 0.72));
        rz = nz * (0.35 + 0.65 / Math.max(blend, 0.72));
      }

      // Athletic V-taper (narrow waist -> broad chest/lats -> subtle collarbone slope at top)
      const widthCurve = 0.76 + Math.sin(Math.min(1, ny * 1.15) * Math.PI * 0.52) * 0.28 - (ny > 0.85 ? (ny - 0.85) * 0.55 : 0);
      // Pectoral chest projection in front + upper back curve in rear
      const pecBulge = nz > 0 ? Math.sin(Math.max(0, Math.min(1, (ny - 0.25) / 0.65)) * Math.PI) * 0.16 : 0;
      const backBulge = nz < 0 ? Math.sin(Math.max(0, Math.min(1, (ny - 0.35) / 0.6)) * Math.PI) * 0.12 : 0;
      const depthCurve = 0.82 + pecBulge + backBulge - (ny > 0.88 ? (ny - 0.88) * 0.65 : 0);

      tPos.setXYZ(
        i,
        rx * (chestW / 2) * widthCurve,
        vy,
        rz * (chestD / 2) * depthCurve
      );
    }
    torsoGeo.computeVertexNormals();

    const torsoMesh = new THREE.Mesh(torsoGeo, [
      jerseyBaseMat,
      jerseyBaseMat,
      jerseyBaseMat,
      jerseyBaseMat,
      frontJerseyMat,
      backJerseyMat,
    ]);
    torsoMesh.position.y = chestH * 0.44;
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    this.chestPivot.add(torsoMesh);

    // Sculpted trapezius / upper shoulder bridge connecting chest naturally to neck
    const trapsGeo = this.trackGeo(new THREE.SphereGeometry(1, 16, 12));
    trapsGeo.scale(chestW * 0.38, 0.068 * hScale, chestD * 0.38);
    const trapsMesh = new THREE.Mesh(trapsGeo, skinMat);
    trapsMesh.position.set(0, chestH * 0.92, -0.008);
    trapsMesh.castShadow = true;
    this.chestPivot.add(trapsMesh);

    // Jersey shoulder straps smoothly hugging the collarbone
    [-1, 1].forEach((side) => {
      const strapGeo = this.trackGeo(new THREE.CapsuleGeometry(0.032 * bulk, chestD * 0.48, 6, 10));
      strapGeo.rotateX(Math.PI / 2);
      const strap = new THREE.Mesh(strapGeo, primaryTrimMat);
      strap.position.set(side * chestW * 0.31, chestH * 0.93, 0);
      strap.rotation.z = -side * 0.24;
      this.chestPivot.add(strap);
    });

    // =========================================================================
    // 4. NECK & ORGANIC SCULPTED HEAD (Cranium, Jawline, Nose, Ears, Brows)
    // =========================================================================
    this.neckPivot = new THREE.Group();
    this.neckPivot.position.set(0, chestH * 0.95, 0.005);
    this.chestPivot.add(this.neckPivot);

    const neckGeo = this.createSculptedLimbGeo(
      neckH + 0.04,
      [
        [0.0, 0.068 * bulk],
        [0.45, 0.056 * bulk],
        [1.0, 0.058 * bulk],
      ],
      14
    );
    const neckMesh = new THREE.Mesh(neckGeo, skinMat);
    neckMesh.position.y = neckH + 0.015;
    neckMesh.castShadow = true;
    this.neckPivot.add(neckMesh);

    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, neckH * 0.92, 0.006);
    this.neckPivot.add(this.headPivot);

    const headCenterY = headH * 0.54;
    const headW = headH * 0.76;
    const headD = headH * 0.88;

    // Smooth anatomically sculpted skull + jawline (deformed sphere, zero boxy edges)
    const headGeo = this.trackGeo(new THREE.SphereGeometry(0.5, 22, 18));
    const hPos = headGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < hPos.count; i++) {
      let hx = hPos.getX(i) * 2; // -1..1
      let hy = hPos.getY(i) * 2; // -1..1
      let hz = hPos.getZ(i) * 2; // -1..1

      // Narrower tapered chin/jaw below cheeks
      if (hy < 0) {
        const jawT = -hy; // 0..1
        const chinTaper = 1 - jawT * 0.28;
        hx *= chinTaper;
        // Subtle jawline forward contour
        if (hz > 0) hz *= 1 - jawT * 0.12;
      } else {
        // Slightly fuller upper cranium / forehead
        hx *= 1 + Math.sin(hy * Math.PI) * 0.05;
      }

      // Slightly flatten temples on sides
      hx *= 0.96;

      hPos.setXYZ(i, hx * (headW / 2), hy * (headH / 2), hz * (headD / 2));
    }
    headGeo.computeVertexNormals();

    const cranium = new THREE.Mesh(headGeo, skinMat);
    cranium.position.y = headCenterY;
    cranium.castShadow = true;
    this.headPivot.add(cranium);

    // Sculpted Nose
    const nose = new THREE.Mesh(
      this.trackGeo(new THREE.ConeGeometry(headW * 0.1, headH * 0.21, 8)),
      skinMat
    );
    nose.position.set(0, headCenterY - headH * 0.02, headD * 0.49);
    nose.rotation.x = Math.PI * 0.12;
    this.headPivot.add(nose);

    // Ears
    const earGeo = this.trackGeo(new THREE.SphereGeometry(headH * 0.11, 10, 8));
    earGeo.scale(0.42, 1.05, 0.65);
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.position.set(side * headW * 0.48, headCenterY - headH * 0.02, -headD * 0.02);
      this.headPivot.add(ear);
    });

    // Expressive eyes & sculpted brows
    const eyeMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25 }));
    const eyeWhiteMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.45 }));
    [-1, 1].forEach((side) => {
      const eyeWhite = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.017, 10, 8)),
        eyeWhiteMat
      );
      eyeWhite.scale.set(1.25, 0.65, 0.45);
      eyeWhite.position.set(side * headW * 0.22, headCenterY + headH * 0.07, headD * 0.445);
      this.headPivot.add(eyeWhite);

      const pupil = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.0095, 8, 8)),
        eyeMat
      );
      pupil.position.set(side * headW * 0.22, headCenterY + headH * 0.07, headD * 0.462);
      this.headPivot.add(pupil);

      const brow = new THREE.Mesh(
        this.trackGeo(new THREE.CapsuleGeometry(0.0065, 0.03, 4, 6)),
        hairMat
      );
      brow.rotation.z = Math.PI / 2 - side * 0.12;
      brow.position.set(side * headW * 0.22, headCenterY + headH * 0.155, headD * 0.45);
      this.headPivot.add(brow);
    });

    this.buildCharacterHairAndHeadGear(
      headCenterY,
      headW,
      headH,
      headD,
      hairMat,
      primaryTrimMat,
      secondaryTrimMat
    );

    // =========================================================================
    // 5. CLAVICLES + ORGANIC MUSCLED ARMS + ARTICULATED WRISTS & HANDS
    // =========================================================================
    const clavY = chestH * 0.87;
    const clavX = chestW * 0.18;
    const shoulderOffsetFromClav = chestW * 0.36 + armRadius * 0.55;

    this.lClaviclePivot = new THREE.Group();
    this.lClaviclePivot.position.set(-clavX, clavY, 0);
    this.chestPivot.add(this.lClaviclePivot);

    this.lShoulderPivot = this.buildOrganicArmChain(
      'left',
      -shoulderOffsetFromClav,
      0,
      upperArmLen,
      forearmLen,
      armRadius,
      skinMat,
      darkFabricMat,
      primaryTrimMat,
      secondaryTrimMat
    );
    this.lClaviclePivot.add(this.lShoulderPivot);

    this.rClaviclePivot = new THREE.Group();
    this.rClaviclePivot.position.set(clavX, clavY, 0);
    this.chestPivot.add(this.rClaviclePivot);

    this.rShoulderPivot = this.buildOrganicArmChain(
      'right',
      shoulderOffsetFromClav,
      0,
      upperArmLen,
      forearmLen,
      armRadius,
      skinMat,
      darkFabricMat,
      primaryTrimMat,
      secondaryTrimMat
    );
    this.rClaviclePivot.add(this.rShoulderPivot);

    // =========================================================================
    // 6. ORGANIC MUSCLED LEGS + SCULPTED SNEAKERS
    // =========================================================================
    const hipX = waistW * 0.305;

    this.lHipPivot = this.buildOrganicLegChain(
      'left',
      -hipX,
      thighLen,
      calfLen,
      shoeH,
      bulk,
      skinMat,
      shortsMat,
      darkFabricMat,
      sockMat,
      primaryTrimMat,
      secondaryTrimMat
    );
    this.pelvisGroup.add(this.lHipPivot);

    this.rHipPivot = this.buildOrganicLegChain(
      'right',
      hipX,
      thighLen,
      calfLen,
      shoeH,
      bulk,
      skinMat,
      shortsMat,
      darkFabricMat,
      sockMat,
      primaryTrimMat,
      secondaryTrimMat
    );
    this.pelvisGroup.add(this.rHipPivot);
  }

  private buildCharacterHairAndHeadGear(
    headCenterY: number,
    headW: number,
    headH: number,
    headD: number,
    hairMat: THREE.Material,
    primaryTrimMat: THREE.Material,
    secondaryTrimMat: THREE.Material
  ): void {
    const { hairStyle, accessory } = this.characterData.visuals;

    // Fitted cranial hair dome (organic sphere cap, not a flat cube!)
    const capGeo = this.trackGeo(
      new THREE.SphereGeometry(0.515, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)
    );
    const heightBoost = hairStyle === 'tall_fade' ? 1.2 : hairStyle === 'fade_curls' ? 1.12 : 1.04;
    capGeo.scale(headW * 1.02, headH * 0.96 * heightBoost, headD * 1.01);
    const hairCap = new THREE.Mesh(capGeo, hairMat);
    hairCap.position.set(0, headCenterY + headH * 0.04, -headD * 0.03);
    hairCap.castShadow = true;
    this.headPivot.add(hairCap);

    // Textured curl/braid volume for expressive silhouettes
    if (hairStyle === 'fade_curls' || hairStyle === 'braids_fade') {
      const tuftOffsets: [number, number, number][] = [
        [0, 0.52, 0.16],
        [-0.22, 0.49, 0.1],
        [0.22, 0.49, 0.1],
        [-0.18, 0.52, -0.14],
        [0.18, 0.52, -0.14],
        [0, 0.54, -0.04],
      ];
      const tuftGeo = this.trackGeo(new THREE.SphereGeometry(headW * 0.19, 10, 8));
      tuftOffsets.forEach(([ox, oy, oz]) => {
        const tuft = new THREE.Mesh(tuftGeo, hairMat);
        tuft.position.set(ox * headW, headCenterY + oy * headH, oz * headD);
        this.headPivot.add(tuft);
      });
    }

    if (hairStyle === 'short_beard') {
      const beardGeo = this.trackGeo(
        new THREE.SphereGeometry(0.5, 16, 12, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45)
      );
      beardGeo.scale(headW * 0.95, headH * 0.88, headD * 0.92);
      const beard = new THREE.Mesh(beardGeo, hairMat);
      beard.position.set(0, headCenterY - headH * 0.02, headD * 0.08);
      this.headPivot.add(beard);
    } else if (hairStyle === 'fade_curls' || hairStyle === 'braids_fade') {
      const goateeGeo = this.trackGeo(new THREE.SphereGeometry(headW * 0.16, 10, 8));
      goateeGeo.scale(1.15, 0.82, 0.72);
      const goatee = new THREE.Mesh(goateeGeo, hairMat);
      goatee.position.set(0, headCenterY - headH * 0.36, headD * 0.39);
      this.headPivot.add(goatee);
    }

    // LeBron James (#23) Clean Gold Athletic Headband
    if (accessory === 'led_headband') {
      const headband = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(headW * 0.515, headW * 0.52, 0.042, 24, 1, true)),
        secondaryTrimMat
      );
      headband.scale.set(1.0, 1, (headD / headW) * 0.98);
      headband.position.set(0, headCenterY + headH * 0.25, 0);
      this.headPivot.add(headband);

      const emblem = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 12)),
        primaryTrimMat
      );
      emblem.rotation.x = Math.PI / 2;
      emblem.position.set(0, headCenterY + headH * 0.25, headD * 0.49);
      this.headPivot.add(emblem);
    }

    // Victor Wembanyama (#1) Curved Wrap-Around Sport Visor
    if (accessory === 'cyber_visor') {
      const visorMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: this.characterData.visuals.secondaryHex,
          roughness: 0.24,
          metalness: 0.55,
        })
      );
      const visorGeo = this.trackGeo(
        new THREE.CylinderGeometry(
          headW * 0.56,
          headW * 0.56,
          0.04,
          20,
          1,
          true,
          -Math.PI * 0.42,
          Math.PI * 0.84
        )
      );
      visorGeo.scale(1.0, 1.0, (headD / headW) * 0.98);
      const visor = new THREE.Mesh(visorGeo, visorMat);
      visor.position.set(0, headCenterY + headH * 0.075, 0);
      this.headPivot.add(visor);
    }
  }

  private buildOrganicArmChain(
    side: 'left' | 'right',
    xOffset: number,
    yOffset: number,
    upperLen: number,
    foreLen: number,
    radius: number,
    skinMat: THREE.Material,
    darkFabricMat: THREE.Material,
    primaryTrimMat: THREE.Material,
    secondaryTrimMat: THREE.Material
  ): THREE.Group {
    const { accessory } = this.characterData.visuals;
    const isRight = side === 'right';
    const hasFullSleeve = accessory === 'shooting_sleeve' && isRight;

    const sleeveMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: this.characterData.visuals.primaryHex,
        roughness: 0.86,
        metalness: 0.04,
      })
    );
    const armMat = hasFullSleeve ? sleeveMat : skinMat;

    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(xOffset, yOffset, 0);

    // Sculpted Deltoid cap
    const deltoidGeo = this.trackGeo(new THREE.SphereGeometry(radius * 1.24, 14, 12));
    deltoidGeo.scale(1.0, 1.15, 1.04);
    const deltoid = new THREE.Mesh(deltoidGeo, armMat);
    deltoid.position.y = -radius * 0.12;
    deltoid.castShadow = true;
    shoulderPivot.add(deltoid);

    // Sculpted Upper Arm (deltoid -> biceps bulge -> lean elbow taper)
    const upperArmGeo = this.createSculptedLimbGeo(
      upperLen,
      [
        [0.0, radius * 1.12],
        [0.24, radius * 1.14],
        [0.52, radius * 1.06],
        [0.82, radius * 0.90],
        [1.0, radius * 0.84],
      ],
      14
    );
    const upperArm = new THREE.Mesh(upperArmGeo, armMat);
    upperArm.castShadow = true;
    shoulderPivot.add(upperArm);

    if (accessory === 'neon_armband') {
      const armband = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(radius * 1.14, radius * 1.1, 0.052, 16)),
        isRight ? primaryTrimMat : secondaryTrimMat
      );
      armband.position.y = -upperLen * 0.56;
      shoulderPivot.add(armband);
    }

    // Elbow Pivot
    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -upperLen, 0);
    shoulderPivot.add(elbowPivot);

    const elbowJoint = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(radius * 0.85, 12, 10)),
      armMat
    );
    elbowPivot.add(elbowJoint);

    // Sculpted Forearm (muscular upper brachioradialis -> lean wrist taper)
    const forearmGeo = this.createSculptedLimbGeo(
      foreLen,
      [
        [0.0, radius * 0.86],
        [0.22, radius * 0.95],
        [0.52, radius * 0.80],
        [0.84, radius * 0.64],
        [1.0, radius * 0.60],
      ],
      14
    );
    const forearm = new THREE.Mesh(forearmGeo, armMat);
    forearm.castShadow = true;
    elbowPivot.add(forearm);

    if (hasFullSleeve) {
      const goldBand = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(radius * 0.72, radius * 0.68, 0.036, 16)),
        secondaryTrimMat
      );
      goldBand.position.y = -foreLen * 0.86;
      elbowPivot.add(goldBand);
    }

    if (accessory === 'cyber_bracers') {
      const bracer = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(radius * 0.94, radius * 0.74, foreLen * 0.54, 14)),
        darkFabricMat
      );
      bracer.position.y = -foreLen * 0.58;
      elbowPivot.add(bracer);

      const trimBand = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(radius * 0.96, radius * 0.92, 0.025, 14)),
        secondaryTrimMat
      );
      trimBand.position.y = -foreLen * 0.34;
      elbowPivot.add(trimBand);
    } else {
      const wristband = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(radius * 0.72, radius * 0.68, 0.044, 14)),
        isRight ? secondaryTrimMat : primaryTrimMat
      );
      wristband.position.y = -foreLen * 0.88;
      elbowPivot.add(wristband);
    }

    // Articulated Wrist Pivot & Sculpted Hand (palm + thumb + curved fingers)
    const wristPivot = new THREE.Group();
    wristPivot.position.set(0, -foreLen, 0);
    elbowPivot.add(wristPivot);

    const palmGeo = this.trackGeo(new THREE.SphereGeometry(radius * 0.82, 12, 10));
    palmGeo.scale(0.74, 1.12, 1.05);
    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.position.set(0, -0.042, 0.008);
    palm.castShadow = true;
    wristPivot.add(palm);

    // Curved finger mitt silhouette (natural basketball cup shape)
    const fingersGeo = this.trackGeo(new THREE.CapsuleGeometry(radius * 0.44, 0.052, 5, 8));
    fingersGeo.scale(0.78, 1.0, 1.38);
    const fingers = new THREE.Mesh(fingersGeo, skinMat);
    fingers.position.set(0, -0.095, 0.024);
    fingers.rotation.x = 0.24;
    fingers.castShadow = true;
    wristPivot.add(fingers);

    // Opposable thumb
    const thumb = new THREE.Mesh(
      this.trackGeo(new THREE.CapsuleGeometry(radius * 0.24, 0.036, 4, 6)),
      skinMat
    );
    thumb.position.set(isRight ? -radius * 0.56 : radius * 0.56, -0.058, 0.035);
    thumb.rotation.z = isRight ? 0.52 : -0.52;
    thumb.rotation.x = 0.35;
    wristPivot.add(thumb);

    if (isRight) {
      this.rElbowPivot = elbowPivot;
      this.rWristPivot = wristPivot;
      this.rHandAnchor = new THREE.Group();
      this.rHandAnchor.position.set(0, -0.125, 0.065);
      wristPivot.add(this.rHandAnchor);
    } else {
      this.lElbowPivot = elbowPivot;
      this.lWristPivot = wristPivot;
    }

    return shoulderPivot;
  }

  private buildOrganicLegChain(
    side: 'left' | 'right',
    xOffset: number,
    thighLen: number,
    calfLen: number,
    shoeH: number,
    bulk: number,
    skinMat: THREE.Material,
    shortsMat: THREE.Material,
    darkFabricMat: THREE.Material,
    sockMat: THREE.Material,
    primaryTrimMat: THREE.Material,
    secondaryTrimMat: THREE.Material
  ): THREE.Group {
    const isRight = side === 'right';
    const legR = 0.078 * Math.pow(bulk, 0.65);

    const hipPivot = new THREE.Group();
    hipPivot.position.set(xOffset, -0.02, 0);

    // Athletic Basketball Shorts Leg (flared sculpted fabric)
    const shortsLen = thighLen * 0.72;
    const shortsLegGeo = this.createSculptedLimbGeo(
      shortsLen,
      [
        [0.0, legR * 1.38],
        [0.35, legR * 1.44],
        [0.78, legR * 1.54],
        [1.0, legR * 1.58],
      ],
      16
    );
    const shortsLeg = new THREE.Mesh(shortsLegGeo, shortsMat);
    shortsLeg.castShadow = true;
    shortsLeg.receiveShadow = true;
    hipPivot.add(shortsLeg);

    // Crisp shorts hem accent stripe
    const shortsHem = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(legR * 1.56, 0.011, 8, 20)),
      isRight ? primaryTrimMat : secondaryTrimMat
    );
    shortsHem.rotation.x = Math.PI / 2;
    shortsHem.position.y = -shortsLen + 0.008;
    hipPivot.add(shortsHem);

    // Sculpted Thigh (powerful quadriceps -> tapered knee)
    const thighGeo = this.createSculptedLimbGeo(
      thighLen,
      [
        [0.0, legR * 1.18],
        [0.32, legR * 1.14],
        [0.68, legR * 0.98],
        [0.92, legR * 0.85],
        [1.0, legR * 0.82],
      ],
      14
    );
    const thighMesh = new THREE.Mesh(thighGeo, skinMat);
    thighMesh.castShadow = true;
    hipPivot.add(thighMesh);

    // Knee Pivot
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -thighLen, 0);
    hipPivot.add(kneePivot);

    // Rounded Knee joint + athletic compression sleeve/pad
    const kneeJoint = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(legR * 0.83, 12, 10)),
      skinMat
    );
    kneePivot.add(kneeJoint);

    const kneePad = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(legR * 0.90, legR * 0.86, 0.105, 14)),
      darkFabricMat
    );
    kneePad.position.y = 0.005;
    kneePivot.add(kneePad);

    // Sculpted Calf (anatomical gastrocnemius bulge -> slim Achilles tendon)
    const calfGeo = this.createSculptedLimbGeo(
      calfLen,
      [
        [0.0, legR * 0.82],
        [0.24, legR * 0.96],
        [0.44, legR * 0.90],
        [0.72, legR * 0.65],
        [0.92, legR * 0.56],
        [1.0, legR * 0.58],
      ],
      14
    );
    const calfMesh = new THREE.Mesh(calfGeo, skinMat);
    calfMesh.castShadow = true;
    kneePivot.add(calfMesh);

    // Crew Athletic Basketball Sock
    const sockLen = calfLen * 0.36;
    const sockGeo = this.createSculptedLimbGeo(
      sockLen,
      [
        [0.0, legR * 0.72],
        [0.45, legR * 0.64],
        [1.0, legR * 0.63],
      ],
      14
    );
    const sock = new THREE.Mesh(sockGeo, sockMat);
    sock.position.y = -calfLen + sockLen;
    kneePivot.add(sock);

    const sockStripe = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(legR * 0.725, 0.008, 6, 16)),
      primaryTrimMat
    );
    sockStripe.rotation.x = Math.PI / 2;
    sockStripe.position.y = -calfLen + sockLen - 0.018;
    kneePivot.add(sockStripe);

    if (this.characterData.visuals.accessory === 'ankle_lightning') {
      const ankleBand = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(legR * 0.76, 0.011, 8, 18)),
        secondaryTrimMat
      );
      ankleBand.rotation.x = Math.PI / 2;
      ankleBand.position.y = -calfLen + 0.055;
      kneePivot.add(ankleBand);
    }

    // Ankle Pivot & Sculpted Modern Basketball Sneaker (curved aerodynamic silhouette)
    const anklePivot = new THREE.Group();
    anklePivot.position.set(0, -calfLen, 0);
    kneePivot.add(anklePivot);

    const shoeLen = 0.275 * Math.pow(this.characterData.proportions.heightScale, 0.7);
    const shoeW = legR * 1.56;

    // Padded mid-top ankle collar
    const collar = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(shoeW * 0.44, shoeW * 0.5, shoeH * 0.52, 14)),
      darkFabricMat
    );
    collar.position.set(0, -shoeH * 0.22, -shoeLen * 0.06);
    collar.castShadow = true;
    anklePivot.add(collar);

    // Sculpted sneaker body (capsule lengthwise for rounded heel & curved toe box!)
    const upperGeo = this.trackGeo(new THREE.CapsuleGeometry(shoeW * 0.46, shoeLen * 0.56, 6, 12));
    upperGeo.rotateX(Math.PI / 2);
    upperGeo.scale(1.0, 0.74, 1.0);
    const shoeUpper = new THREE.Mesh(upperGeo, darkFabricMat);
    shoeUpper.position.set(0, -shoeH * 0.52, shoeLen * 0.16);
    shoeUpper.castShadow = true;
    anklePivot.add(shoeUpper);

    // Sculpted midsole + grippy outsole
    const soleGeo = this.trackGeo(new THREE.CapsuleGeometry(shoeW * 0.48, shoeLen * 0.6, 5, 12));
    soleGeo.rotateX(Math.PI / 2);
    soleGeo.scale(1.02, 0.34, 1.04);
    const shoeSole = new THREE.Mesh(soleGeo, primaryTrimMat);
    shoeSole.position.set(0, -shoeH * 0.84, shoeLen * 0.16);
    anklePivot.add(shoeSole);

    // Side accent swoosh / wing stripe
    [-1, 1].forEach((sideSign) => {
      const wing = new THREE.Mesh(
        this.trackGeo(new THREE.CapsuleGeometry(0.012, shoeLen * 0.34, 4, 6)),
        secondaryTrimMat
      );
      wing.rotation.x = Math.PI / 2 - 0.14;
      wing.position.set(sideSign * shoeW * 0.45, -shoeH * 0.54, shoeLen * 0.14);
      anklePivot.add(wing);
    });

    if (isRight) {
      this.rKneePivot = kneePivot;
      this.rAnklePivot = anklePivot;
    } else {
      this.lKneePivot = kneePivot;
      this.lAnklePivot = anklePivot;
    }

    return hipPivot;
  }

  private createMatteJerseyTexture(side: 'front' | 'back'): THREE.CanvasTexture {
    const { jerseyNumber, jerseyName, visuals } = this.characterData;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 640;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 0, 640);
    grad.addColorStop(0, visuals.primaryHex);
    grad.addColorStop(1, visuals.jerseyBgHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 640);

    // Breathable micro-mesh knit pattern
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    for (let y = 0; y < 640; y += 10) {
      for (let x = y % 20 === 0 ? 0 : 5; x < 512; x += 10) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // Athletic V-neck rib collar
    ctx.strokeStyle = visuals.secondaryHex;
    ctx.lineWidth = 14;
    ctx.beginPath();
    if (side === 'front') {
      ctx.moveTo(155, 0);
      ctx.lineTo(256, 82);
      ctx.lineTo(357, 0);
    } else {
      ctx.arc(256, -15, 95, 0.15 * Math.PI, 0.85 * Math.PI);
    }
    ctx.stroke();

    // Side piping
    ctx.fillStyle = visuals.secondaryHex;
    ctx.fillRect(0, 0, 14, 640);
    ctx.fillRect(498, 0, 14, 640);

    if (side === 'front') {
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '800 38px "Chakra Petch", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NEO STREET', 256, 158);

      ctx.lineWidth = 10;
      ctx.strokeStyle = '#0F172A';
      ctx.font = '900 218px "Orbitron", "Impact", sans-serif';
      ctx.strokeText(String(jerseyNumber), 256, 355);

      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(String(jerseyNumber), 256, 355);
    } else {
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '800 54px "Chakra Petch", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(jerseyName, 256, 152);

      ctx.lineWidth = 10;
      ctx.strokeStyle = '#0F172A';
      ctx.font = '900 228px "Orbitron", "Impact", sans-serif';
      ctx.strokeText(String(jerseyNumber), 256, 360);

      ctx.fillStyle = visuals.secondaryHex;
      ctx.fillText(String(jerseyNumber), 256, 360);
    }

    const tex = this.trackTex(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  private buildPropBasketball(): void {
    this.propBallGroup = new THREE.Group();
    this.propBallGroup.visible = this.showPropBall;

    const ballGeo = this.trackGeo(new THREE.SphereGeometry(0.125, 24, 24));
    const ballMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#EA580C',
        roughness: 0.72,
        metalness: 0.04,
      })
    );
    this.propBallMesh = new THREE.Mesh(ballGeo, ballMat);
    this.propBallMesh.castShadow = true;
    this.propBallGroup.add(this.propBallMesh);

    const seamMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1E222B',
        roughness: 0.85,
      })
    );
    const seamRing = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(0.1255, 0.005, 8, 28)),
      seamMat
    );
    this.propBallMesh.add(seamRing);

    this.root.add(this.propBallGroup);
  }

  /**
   * Natural Biomechanical Joint Solver:
   * Combines state pose, continuous velocity-driven gait cycles, hip-chest counter-rotation,
   * turn banking, landing spring compression, wrist articulation, and head look-at tracking.
   */
  public update(dt: number, elapsed: number): void {
    this.stateTime += dt;
    const t = this.stateTime;

    if (this.isOverdriveVisual) {
      const pulse = 1.0 + Math.sin(elapsed * 4.5) * 0.04;
      this.overdriveOuterRing.scale.set(pulse, pulse, 1);
    }

    // Smooth locomotion inputs
    const locAlpha = 1 - Math.exp(-dt * 12);
    this.smoothedForward += (this.localForwardSpeed - this.smoothedForward) * locAlpha;
    this.smoothedStrafe += (this.localStrafeSpeed - this.smoothedStrafe) * locAlpha;

    // Advance gait phase smoothly proportional to actual ground speed (prevents foot skating!)
    const groundSpeed = Math.hypot(this.smoothedForward, this.smoothedStrafe);
    if (this.hasLiveLocomotion && groundSpeed > 0.15) {
      const strideRate = 1.65 + this.normalizedSpeed * 1.15;
      this.gaitPhase += dt * groundSpeed * strideRate;
    } else if (this.state === 'sprint') {
      // Turntable showcase sprint preview
      this.gaitPhase += dt * 10.6;
    } else if (this.state === 'closeoutSlide') {
      this.gaitPhase += dt * 9.2;
    }

    // Second-order damped spring for landing impact squash & recovery
    const springK = 140;
    const springDamp = 16;
    const springAccel = -springK * this.landingCompression - springDamp * this.landingCompressionVel;
    this.landingCompressionVel += springAccel * dt;
    this.landingCompression += this.landingCompressionVel * dt;
    this.landingCompression = THREE.MathUtils.clamp(this.landingCompression, -0.24, 0.06);

    const target = this.createNeutralJoints();
    const moveBlend = this.hasLiveLocomotion
      ? THREE.MathUtils.clamp(this.normalizedSpeed * 1.35, 0, 1)
      : 0;
    const turnBank = THREE.MathUtils.clamp(-this.smoothedTurnRate * 0.032, -0.18, 0.18);

    switch (this.state) {
      case 'idle': {
        if (moveBlend > 0.08) {
          // Moving naturally without ball -> real jogging/running stride (never frozen!)
          this.applyRunningGait(target, this.gaitPhase, moveBlend * 0.78, false, turnBank);
        } else {
          // Organic human breathing + subtle weight shift from foot to foot
          const breathe = Math.sin(elapsed * 2.2);
          const weightShift = Math.sin(elapsed * 0.95);
          target.pelvisXOffset = weightShift * 0.028;
          target.pelvisYOffset = breathe * 0.012 - Math.abs(weightShift) * 0.008;
          target.pelvisRotZ = -weightShift * 0.035;
          target.pelvisRotY = weightShift * 0.04;

          target.spineRotX = 0.04 + breathe * 0.018;
          target.spineRotZ = weightShift * 0.022;
          target.chestRotX = 0.02 + breathe * 0.018;
          target.chestRotY = -weightShift * 0.055;
          target.neckRotX = -0.02 - breathe * 0.01;
          target.headRotY = weightShift * 0.04 + Math.sin(elapsed * 0.65) * 0.06;

          target.lClavicleZ = -breathe * 0.025;
          target.rClavicleZ = breathe * 0.025;

          target.lShoulderX = 0.08 + breathe * 0.03 + weightShift * 0.04;
          target.lShoulderZ = 0.15 + Math.abs(breathe) * 0.02;
          target.lElbowX = -0.44 - breathe * 0.04;
          target.lWristX = 0.08;

          target.rShoulderX = 0.10 - breathe * 0.03 - weightShift * 0.04;
          target.rShoulderZ = -0.15 - Math.abs(breathe) * 0.02;
          target.rElbowX = -0.48 + breathe * 0.04;
          target.rWristX = 0.08;

          // Asymmetric relaxed athletic stance (one knee slightly softer as weight shifts)
          target.lHipX = -0.08 - weightShift * 0.04;
          target.lHipY = 0.09;
          target.lHipZ = 0.05;
          target.lKneeX = 0.16 + Math.max(0, weightShift) * 0.09;
          target.lAnkleX = -(target.lHipX + target.lKneeX) * 0.88;

          target.rHipX = -0.06 + weightShift * 0.04;
          target.rHipY = -0.09;
          target.rHipZ = -0.05;
          target.rKneeX = 0.13 + Math.max(0, -weightShift) * 0.09;
          target.rAnkleX = -(target.rHipX + target.rKneeX) * 0.88;
        }
        break;
      }

      case 'dribble': {
        const dribbleFreq = moveBlend > 0.15 ? 7.2 : 6.0;
        const dCycle = elapsed * dribbleFreq;
        const pushDown = Math.sin(dCycle); // +1 pushing ball down, -1 absorbing bounce up
        const bounce = Math.abs(Math.sin(dCycle));

        if (moveBlend > 0.08) {
          // Moving dribble: real running lower-body gait + live dribbling right hand & guard left arm!
          this.applyRunningGait(target, this.gaitPhase, THREE.MathUtils.clamp(moveBlend * 0.92, 0.25, 0.95), true, turnBank);
          // Overlay athletic forward crouch & dribble torso twist
          target.pelvisYOffset -= 0.045;
          target.spineRotX += 0.12;
          target.chestRotX += 0.08;
          target.chestRotY += -0.14 + Math.sin(dCycle * 0.5) * 0.06;

          // Left arm protects ball (active off-arm shield)
          target.lShoulderX = -0.42 + Math.sin(this.gaitPhase) * 0.18;
          target.lShoulderY = 0.18;
          target.lShoulderZ = 0.44;
          target.lElbowX = -0.92;
          target.lWristX = -0.12;

          // Right arm dribbles rhythmically with natural wrist snap!
          target.rShoulderX = -0.36 + pushDown * 0.24;
          target.rShoulderY = -0.12;
          target.rShoulderZ = -0.24;
          target.rElbowX = -0.92 - pushDown * 0.34;
          target.rWristX = 0.15 + pushDown * 0.52;
        } else {
          // Stationary triple-threat / live rhythm dribble (like a real hooper sizing up defender)
          const sway = Math.sin(dCycle * 0.5);
          target.pelvisXOffset = sway * 0.055;
          target.pelvisYOffset = -0.105 + bounce * 0.042;
          target.pelvisRotY = -0.12 + sway * 0.08;
          target.pelvisRotZ = -sway * 0.05;

          target.spineRotX = 0.16;
          target.spineRotY = -0.06 + sway * 0.06;
          target.chestRotX = 0.12;
          target.chestRotY = -0.14 + sway * 0.1;
          target.neckRotX = -0.14;
          target.headRotX = -0.12;
          target.headRotY = 0.18 - sway * 0.08;

          // Off-arm guard bar
          target.lClavicleZ = 0.05;
          target.lShoulderX = -0.48 + sway * 0.08;
          target.lShoulderY = 0.22;
          target.lShoulderZ = 0.46;
          target.lElbowX = -0.98;
          target.lWristX = -0.15;

          // Dribbling arm with crisp elbow pump & wrist flick
          target.rClavicleZ = -0.04 - pushDown * 0.03;
          target.rShoulderX = -0.40 + pushDown * 0.26;
          target.rShoulderY = -0.14;
          target.rShoulderZ = -0.24;
          target.rElbowX = -0.96 - pushDown * 0.38;
          target.rWristX = 0.12 + pushDown * 0.58;

          // Staggered athletic footwork (left foot slightly forward, knees pumping subtly)
          target.lHipX = -0.44 + bounce * 0.07;
          target.lHipY = 0.14;
          target.lHipZ = 0.13;
          target.lKneeX = 0.72 - bounce * 0.11;
          target.lAnkleX = -(target.lHipX + target.lKneeX) * 0.9;

          target.rHipX = -0.22 + bounce * 0.06;
          target.rHipY = -0.16;
          target.rHipZ = -0.15;
          target.rKneeX = 0.52 - bounce * 0.09;
          target.rAnkleX = -(target.rHipX + target.rKneeX) * 0.9;
        }
        break;
      }

      case 'sprint': {
        const intensity = this.hasLiveLocomotion
          ? THREE.MathUtils.clamp(this.normalizedSpeed, 0.55, 1.25)
          : 1.05;
        this.applyRunningGait(target, this.gaitPhase, intensity, false, turnBank);
        break;
      }

      case 'jumpShot': {
        // Real basketball jump-shot form: gather dip -> vertical rise -> high set point -> gooseneck follow-through!
        const phase = this.hasLiveLocomotion
          ? Math.min(1, t / 0.72)
          : (t % 1.85) / 1.85;
        const crouch = phase < 0.2 ? Math.sin((phase / 0.2) * Math.PI) : 0;
        const rise = THREE.MathUtils.smoothstep(phase, 0.14, 0.58);
        const release = THREE.MathUtils.smoothstep(phase, 0.52, 0.76);
        const showcaseAir = this.hasLiveLocomotion
          ? 0
          : Math.sin(Math.min(1, Math.max(0, (phase - 0.16) / 0.66)) * Math.PI) * 0.44;

        target.pelvisYOffset = showcaseAir - crouch * 0.15;
        target.pelvisRotY = -0.14 * rise; // Slight classic shooter hip turn (right shoulder aligned to rim)
        target.spineRotX = crouch * 0.18 - rise * 0.08;
        target.chestRotX = crouch * 0.10 - rise * 0.06;
        target.chestRotY = -0.12 * rise;
        target.neckRotX = -0.12;
        target.headRotX = -0.14;
        target.headRotY = 0.22 * rise;

        // Shooting right arm: gather pocket -> high 90-deg set point -> full extension + GOOSENECK WRIST SNAP
        target.rClavicleZ = -0.12 * rise;
        target.rShoulderX = -0.62 - rise * 1.65 - release * 0.55;
        target.rShoulderY = -0.12 * rise;
        target.rShoulderZ = -0.10 + rise * 0.04;
        target.rElbowX = -1.48 * (1 - release) - 0.12 * release;
        // Crisp gooseneck wrist flick downward at release!
        target.rWristX = -0.62 * rise + release * 1.48;

        // Guide left hand rises with ball then holds cleanly beside temple
        target.lClavicleZ = 0.08 * rise;
        target.lShoulderX = -0.58 - rise * 1.45 - release * 0.15;
        target.lShoulderY = 0.22 * rise;
        target.lShoulderZ = 0.16;
        target.lElbowX = -1.35 + release * 0.45;
        target.lWristX = -0.18 * rise;

        // Athletic jump-shot legs (coil -> slight sway sweep forward in air)
        target.lHipX = -crouch * 0.52 - rise * 0.14;
        target.lKneeX = crouch * 0.94 + rise * 0.18;
        target.lAnkleX = crouch * -0.4 + rise * 0.34; // Pointed toes in mid-air!

        target.rHipX = -crouch * 0.48 - rise * 0.20;
        target.rKneeX = crouch * 0.88 + rise * 0.24;
        target.rAnkleX = crouch * -0.38 + rise * 0.36;
        break;
      }

      case 'dunk': {
        const phase = this.hasLiveLocomotion
          ? Math.min(1, t / 0.58)
          : (t % 1.9) / 1.9;
        const gather = phase < 0.16 ? Math.sin((phase / 0.16) * Math.PI) : 0;
        const flight = Math.sin(Math.min(1, Math.max(0, (phase - 0.12) / 0.74)) * Math.PI);
        const cockBack = THREE.MathUtils.smoothstep(phase, 0.16, 0.52) * (1 - THREE.MathUtils.smoothstep(phase, 0.56, 0.74));
        const slamSnap = THREE.MathUtils.smoothstep(phase, 0.58, 0.78) * (1 - THREE.MathUtils.smoothstep(phase, 0.84, 1.0));
        const showcaseAir = this.hasLiveLocomotion ? 0 : flight * 0.72;

        target.pelvisYOffset = showcaseAir - gather * 0.16;
        target.pelvisRotX = -cockBack * 0.16 + slamSnap * 0.24;
        target.pelvisRotY = -cockBack * 0.24 + slamSnap * 0.16;

        // Arch back dramatically on windup, then crunch forward violently on slam!
        target.spineRotX = gather * 0.22 - cockBack * 0.24 + slamSnap * 0.38;
        target.chestRotX = -cockBack * 0.22 + slamSnap * 0.34;
        target.chestRotY = -cockBack * 0.34 + slamSnap * 0.28;
        target.headRotX = -0.18 + slamSnap * 0.24;

        // Tomahawk right arm cocked high behind head -> explosive rim smash
        target.rClavicleZ = -0.2 * flight;
        target.rShoulderX = -3.15 * cockBack - 2.15 * slamSnap - 0.7 * gather;
        target.rShoulderZ = -0.28 * cockBack - 0.12;
        target.rElbowX = -0.78 * cockBack - 0.18 * slamSnap - 0.9 * gather;
        target.rWristX = -0.45 * cockBack + 0.95 * slamSnap;

        // Counter-balance left arm flared out athletically
        target.lClavicleZ = 0.12 * flight;
        target.lShoulderX = -0.55 * flight + slamSnap * 0.45;
        target.lShoulderZ = 0.78 * flight;
        target.lElbowX = -0.62;

        // Signature mid-air dunk tuck (front knee driven high, trailing leg swept back)
        target.lHipX = -0.78 * flight - gather * 0.45;
        target.lKneeX = 1.38 * flight + gather * 0.85;
        target.lAnkleX = 0.42 * flight;

        target.rHipX = 0.28 * flight - gather * 0.38;
        target.rKneeX = 1.05 * flight + gather * 0.75;
        target.rAnkleX = 0.48 * flight;
        break;
      }

      case 'dash': {
        // Low explosive crossover / first-step burst
        const weave = Math.sin(elapsed * 8.5);
        const burst = Math.sin(this.gaitPhase * 1.15);
        target.pelvisYOffset = -0.20;
        target.pelvisRotX = 0.14;
        target.pelvisRotY = weave * 0.22;
        target.pelvisRotZ = turnBank * 1.4 - weave * 0.12;

        target.spineRotX = 0.28;
        target.spineRotZ = -weave * 0.14;
        target.chestRotX = 0.22;
        target.chestRotY = weave * 0.28;
        target.neckRotX = -0.22;
        target.headRotX = -0.18;

        target.lShoulderX = 0.38 - burst * 0.35;
        target.lShoulderZ = 0.56;
        target.lElbowX = -0.82;

        target.rShoulderX = -0.78 + burst * 0.32;
        target.rShoulderZ = -0.34;
        target.rElbowX = -0.92;
        target.rWristX = 0.35;

        target.lHipX = -0.62 + burst * 0.45;
        target.lKneeX = 1.02 - burst * 0.25;
        target.lAnkleX = -0.32;

        target.rHipX = -0.42 - burst * 0.45;
        target.rKneeX = 0.82 + burst * 0.25;
        target.rAnkleX = -0.28;
        break;
      }

      case 'strike': {
        // Physical shoulder-check / push-off with weight transfer & hip torque
        const phase = this.hasLiveLocomotion
          ? Math.min(1, t / 0.32)
          : (t % 1.2) / 1.2;
        const thrust = phase < 0.5 ? Math.sin((phase / 0.5) * Math.PI) : 0;

        target.pelvisYOffset = -0.12 - thrust * 0.04;
        target.pelvisZOffset = thrust * 0.22;
        target.pelvisRotY = 0.34 * thrust - 0.12;

        target.spineRotX = 0.16 + 0.14 * thrust;
        target.spineRotY = 0.24 * thrust;
        target.chestRotX = 0.12 + 0.12 * thrust;
        target.chestRotY = 0.46 * thrust - 0.14;
        target.headRotY = -0.35 * thrust;

        // Lead shoulder tucked tight like a real screen/box-out check
        target.rClavicleZ = -0.14 * thrust;
        target.rShoulderX = -0.72 * thrust - 0.15;
        target.rShoulderZ = -0.42;
        target.rElbowX = -1.42;

        target.lShoulderX = 0.38;
        target.lShoulderZ = 0.32;
        target.lElbowX = -0.95;

        target.lHipX = -0.52 - thrust * 0.15;
        target.lKneeX = 0.88;
        target.lAnkleX = -0.34;

        target.rHipX = 0.18 + thrust * 0.38;
        target.rKneeX = 0.38;
        target.rAnkleX = 0.22 * thrust;
        break;
      }

      case 'block': {
        const phase = this.hasLiveLocomotion
          ? Math.min(1, t / 0.56)
          : (t % 1.6) / 1.6;
        const leap = Math.sin(Math.min(1, phase / 0.82) * Math.PI);
        const swat =
          phase > 0.32 && phase < 0.68 ? Math.sin(((phase - 0.32) / 0.36) * Math.PI) : 0;
        const showcaseAir = this.hasLiveLocomotion ? 0 : leap * 0.56;

        target.pelvisYOffset = showcaseAir;
        target.spineRotX = -0.12 * leap + swat * 0.18;
        target.chestRotX = -0.10 * leap + swat * 0.16;
        target.chestRotY = -0.18 * swat;

        target.rClavicleZ = -0.22 * leap;
        target.rShoulderX = -3.05 * leap + swat * 0.85;
        target.rShoulderZ = -0.12;
        target.rElbowX = -0.12;
        target.rWristX = -0.22 * leap + swat * 0.72;

        target.lClavicleZ = 0.18 * leap;
        target.lShoulderX = -2.72 * leap;
        target.lShoulderZ = 0.20;
        target.lElbowX = -0.22;
        target.lWristX = -0.18 * leap;

        target.lHipX = -0.22 * leap;
        target.lKneeX = 0.44 * leap;
        target.lAnkleX = 0.35 * leap;

        target.rHipX = -0.12 * leap;
        target.rKneeX = 0.32 * leap;
        target.rAnkleX = 0.35 * leap;
        break;
      }

      case 'stagger': {
        // Off-balance ankle-breaker / guard-break stumble with flailing arms
        const wobble = Math.sin(elapsed * 9.5);
        const wobble2 = Math.cos(elapsed * 6.5);
        target.pelvisXOffset = wobble * 0.08;
        target.pelvisYOffset = -0.11 + Math.abs(wobble2) * 0.03;
        target.pelvisRotZ = wobble * 0.14;

        target.spineRotX = -0.14 + wobble2 * 0.07;
        target.spineRotZ = wobble * 0.14;
        target.chestRotX = -0.14;
        target.chestRotY = wobble * 0.22;
        target.headRotX = -0.22;
        target.headRotY = -wobble * 0.26;
        target.headRotZ = -wobble * 0.14;

        target.lShoulderX = 0.32 + wobble * 0.24;
        target.lShoulderZ = 0.68 + Math.abs(wobble) * 0.22;
        target.lElbowX = -0.45;
        target.lWristX = -0.25;

        target.rShoulderX = 0.32 - wobble * 0.24;
        target.rShoulderZ = -0.68 - Math.abs(wobble) * 0.22;
        target.rElbowX = -0.45;
        target.rWristX = -0.25;

        target.lHipX = -0.26 + wobble * 0.14;
        target.lHipZ = 0.14;
        target.lKneeX = 0.56;
        target.lAnkleX = -0.28;

        target.rHipX = -0.28 - wobble * 0.14;
        target.rHipZ = -0.14;
        target.rKneeX = 0.60;
        target.rAnkleX = -0.28;
        break;
      }

      case 'defensiveStance': {
        // Real basketball lockdown stance: adapts dynamically between stationary crouch & choppy lateral shuffle!
        const shuffleDrive = this.hasLiveLocomotion
          ? THREE.MathUtils.clamp(this.normalizedSpeed * 1.4, 0, 1)
          : 0;
        const sway = Math.sin(elapsed * 3.6);
        const step = Math.sin(this.gaitPhase * 1.35);
        const stepLiftL = Math.max(0, Math.cos(this.gaitPhase * 1.35)) * shuffleDrive;
        const stepLiftR = Math.max(0, -Math.cos(this.gaitPhase * 1.35)) * shuffleDrive;

        const lateralSign = THREE.MathUtils.clamp(this.smoothedStrafe * 0.22, -1, 1);

        target.pelvisXOffset = sway * 0.03 * (1 - shuffleDrive) + step * 0.06 * shuffleDrive;
        target.pelvisYOffset = -0.195 + Math.abs(step) * 0.035 * shuffleDrive + Math.abs(sway) * 0.015;
        target.pelvisRotZ = -lateralSign * 0.07;

        target.spineRotX = 0.16;
        target.chestRotX = 0.14;
        target.chestRotY = sway * 0.08 + lateralSign * 0.12;
        target.chestRotZ = lateralSign * 0.06;
        target.neckRotX = -0.14;
        target.headRotX = -0.14;

        // Active contesting hands: one hand low digging at dribble, one hand high disrupting shot pocket
        target.lClavicleZ = 0.05;
        target.rClavicleZ = -0.05;
        target.lShoulderX = -0.52 + sway * 0.1;
        target.lShoulderY = 0.16;
        target.lShoulderZ = 0.92 + sway * 0.08;
        target.lElbowX = -0.52;
        target.lWristX = -0.22;

        target.rShoulderX = -0.78 - sway * 0.1;
        target.rShoulderY = -0.16;
        target.rShoulderZ = -0.86 - sway * 0.08;
        target.rElbowX = -0.46;
        target.rWristX = -0.26;

        // Deep wide bent-knee defensive footwork with live shuffle steps
        target.lHipX = -0.48 - stepLiftL * 0.24 + step * 0.14 * shuffleDrive;
        target.lHipY = 0.22;
        target.lHipZ = 0.26 + Math.max(0, step) * 0.14 * shuffleDrive;
        target.lKneeX = 0.86 + stepLiftL * 0.34;
        target.lAnkleX = -(target.lHipX + target.lKneeX) * 0.82;

        target.rHipX = -0.48 - stepLiftR * 0.24 - step * 0.14 * shuffleDrive;
        target.rHipY = -0.22;
        target.rHipZ = -0.26 - Math.max(0, -step) * 0.14 * shuffleDrive;
        target.rKneeX = 0.86 + stepLiftR * 0.34;
        target.rAnkleX = -(target.rHipX + target.rKneeX) * 0.82;
        break;
      }

      case 'closeoutSlide': {
        const slide = Math.sin(this.gaitPhase * 1.1);
        const liftL = Math.max(0, Math.cos(this.gaitPhase * 1.1));
        const liftR = Math.max(0, -Math.cos(this.gaitPhase * 1.1));

        target.pelvisYOffset = -0.15 + Math.abs(slide) * 0.03;
        target.spineRotX = 0.10;
        target.chestRotX = 0.08;
        target.chestRotZ = -0.10 + slide * 0.05;
        target.neckRotX = -0.10;
        target.headRotX = -0.10;

        // High hand contesting shooter's vision + wide balance arm
        target.rClavicleZ = -0.14;
        target.rShoulderX = -2.42;
        target.rShoulderZ = -0.20;
        target.rElbowX = -0.16;
        target.rWristX = -0.18;

        target.lShoulderX = -0.38;
        target.lShoulderZ = 0.96;
        target.lElbowX = -0.38;

        target.lHipX = -0.38 - liftL * 0.22 + slide * 0.22;
        target.lHipY = 0.2;
        target.lHipZ = 0.28;
        target.lKneeX = 0.72 + liftL * 0.3;
        target.lAnkleX = -(target.lHipX + target.lKneeX) * 0.82;

        target.rHipX = -0.38 - liftR * 0.22 - slide * 0.22;
        target.rHipY = -0.2;
        target.rHipZ = -0.28;
        target.rKneeX = 0.72 + liftR * 0.3;
        target.rAnkleX = -(target.rHipX + target.rKneeX) * 0.82;
        break;
      }

      case 'whiffStumble': {
        const flail = Math.sin(elapsed * 11.0);
        target.pelvisYOffset = -0.15;
        target.pelvisZOffset = 0.15;
        target.pelvisRotY = 0.18;
        target.spineRotX = 0.24 + flail * 0.05;
        target.chestRotX = 0.22;
        target.chestRotZ = flail * 0.2;
        target.chestRotY = 0.24;
        target.headRotX = -0.28;

        target.rShoulderX = -1.18 + flail * 0.26;
        target.rShoulderZ = -0.44;
        target.rElbowX = -0.24;
        target.lShoulderX = 0.54;
        target.lShoulderZ = 0.70;
        target.lElbowX = -0.48;

        target.lHipX = -0.54;
        target.lKneeX = 0.92;
        target.lAnkleX = -0.35;
        target.rHipX = 0.28;
        target.rKneeX = 0.55;
        target.rAnkleX = 0.2;
        break;
      }
    }

    // Apply damped landing compression spring cleanly onto hips & knees
    if (Math.abs(this.landingCompression) > 0.002) {
      const c = -this.landingCompression; // positive when crouching into landing
      target.pelvisYOffset -= c * 0.95;
      target.spineRotX += c * 0.55;
      target.lHipX -= c * 1.15;
      target.lKneeX += c * 2.15;
      target.lAnkleX -= c * 0.9;
      target.rHipX -= c * 1.15;
      target.rKneeX += c * 2.15;
      target.rAnkleX -= c * 0.9;
    }

    // Natural head look-at tracking toward ball / hoop / opponent (clamped to human neck range)
    this.computeHeadLookOffsets(dt);
    target.neckRotY += this.smoothedHeadLookYaw * 0.42;
    target.headRotY += this.smoothedHeadLookYaw * 0.58;
    target.neckRotX += this.smoothedHeadLookPitch * 0.35;
    target.headRotX += this.smoothedHeadLookPitch * 0.65;

    // Smooth exponential joint blending (slightly snappier during explosive actions)
    const blendRate =
      this.state === 'strike' || this.state === 'dunk' || this.state === 'block' ? 19 : 15;
    const alpha = 1 - Math.exp(-dt * blendRate);
    (Object.keys(target) as (keyof JointTargets)[]).forEach((k) => {
      this.joints[k] += (target[k] - this.joints[k]) * alpha;
    });

    this.applyJointsToHierarchy();
    this.updatePropBasketball(elapsed);
  }

  /**
   * Realistic human running / jogging biomechanics:
   * - Opposite pelvis-to-chest counter-rotation
   * - Double-frequency vertical bounce (peak during flight, dip during mid-stance)
   * - Asymmetric leg swing (high knee drive forward + straighter push-off extension back)
   * - Heel-to-toe ankle articulation & shoulder/elbow counter-swing
   */
  private applyRunningGait(
    target: JointTargets,
    phase: number,
    intensity: number,
    isDribbling: boolean,
    turnBank: number
  ): void {
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    const bounce = Math.abs(c); // 2 bounces per full 2-step stride cycle

    // Vertical & lateral center-of-mass motion
    target.pelvisXOffset = -s * 0.024 * intensity;
    target.pelvisYOffset = (bounce * 0.075 - 0.045) * intensity;
    target.pelvisRotX = 0.08 * intensity;
    // Pelvis rotates forward on the swinging leg side
    target.pelvisRotY = s * 0.16 * intensity;
    target.pelvisRotZ = -s * 0.055 * intensity + turnBank * 0.5;

    // Spine & chest lean forward into sprint and COUNTER-ROTATE against pelvis!
    target.spineRotX = 0.15 * intensity;
    target.spineRotY = -s * 0.12 * intensity;
    target.spineRotZ = turnBank * 0.65;

    target.chestRotX = 0.14 * intensity;
    target.chestRotY = -s * 0.22 * intensity;
    target.chestRotZ = turnBank * 0.65;

    // Head stays naturally level and looking forward
    target.neckRotX = -0.14 * intensity;
    target.headRotX = -0.13 * intensity;
    target.headRotY = s * 0.10 * intensity;

    // Arms pump in opposite phase to legs (unless overridden by dribbling arms)
    if (!isDribbling) {
      target.lClavicleZ = s * 0.04 * intensity;
      target.rClavicleZ = s * 0.04 * intensity;

      // Left arm swings forward when right leg swings forward
      target.lShoulderX = s * 0.92 * intensity - 0.06;
      target.lShoulderY = 0.1 * intensity;
      target.lShoulderZ = 0.16 + Math.abs(s) * 0.05;
      target.lElbowX = -1.18 * intensity - 0.22 + Math.max(0, -s) * 0.28 * intensity;
      target.lWristX = -0.08;

      target.rShoulderX = -s * 0.92 * intensity - 0.06;
      target.rShoulderY = -0.1 * intensity;
      target.rShoulderZ = -0.16 - Math.abs(s) * 0.05;
      target.rElbowX = -1.18 * intensity - 0.22 + Math.max(0, s) * 0.28 * intensity;
      target.rWristX = -0.08;
    }

    // Left Leg Biomechanics (forward drive when s > 0, rear push-off when s < 0)
    const lForward = Math.max(0, s);
    const lBack = Math.max(0, -s);
    const lSwingLift = Math.max(0, c); // Knee bends highest mid-swing recovery

    target.lHipX = (-lForward * 0.92 + lBack * 0.64) * intensity - 0.06;
    target.lHipZ = 0.045;
    target.lKneeX = (0.18 + lSwingLift * 0.98 + lForward * 0.34) * intensity + 0.08;
    // Plantar-flex (toe push-off) at rear, dorsi-flex (heel ready) at front strike
    target.lAnkleX = (lBack * 0.42 - lForward * 0.22 - lSwingLift * 0.18) * intensity;

    // Right Leg Biomechanics (opposite phase)
    const rForward = Math.max(0, -s);
    const rBack = Math.max(0, s);
    const rSwingLift = Math.max(0, -c);

    target.rHipX = (-rForward * 0.92 + rBack * 0.64) * intensity - 0.06;
    target.rHipZ = -0.045;
    target.rKneeX = (0.18 + rSwingLift * 0.98 + rForward * 0.34) * intensity + 0.08;
    target.rAnkleX = (rBack * 0.42 - rForward * 0.22 - rSwingLift * 0.18) * intensity;
  }

  private computeHeadLookOffsets(dt: number): void {
    let desiredYaw = 0;
    let desiredPitch = 0;

    if (this.lookTargetWorld && this.hasLiveLocomotion) {
      this.tempVecA.copy(this.lookTargetWorld);
      this.tempVecB.set(
        this.root.position.x,
        this.root.position.y + this.characterData.proportions.heightMeters * 0.88,
        this.root.position.z
      );

      const dx = this.tempVecA.x - this.tempVecB.x;
      const dy = this.tempVecA.y - this.tempVecB.y;
      const dz = this.tempVecA.z - this.tempVecB.z;
      const horizDist = Math.hypot(dx, dz);

      if (horizDist > 0.35) {
        const targetWorldYaw = Math.atan2(dx, dz);
        let relYaw =
          ((targetWorldYaw - this.root.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (relYaw < -Math.PI) relYaw += Math.PI * 2;

        // Only look naturally if target is generally in front/side hemisphere
        if (Math.abs(relYaw) < Math.PI * 0.68) {
          desiredYaw = THREE.MathUtils.clamp(relYaw * 0.68, -0.58, 0.58);
          desiredPitch = THREE.MathUtils.clamp(-Math.atan2(dy, horizDist) * 0.55, -0.34, 0.26);
        }
      }
    }

    const alpha = 1 - Math.exp(-dt * 9);
    this.smoothedHeadLookYaw += (desiredYaw - this.smoothedHeadLookYaw) * alpha;
    this.smoothedHeadLookPitch += (desiredPitch - this.smoothedHeadLookPitch) * alpha;
  }

  private applyJointsToHierarchy(): void {
    const j = this.joints;

    this.pelvisGroup.position.set(
      j.pelvisXOffset,
      this.baseHipY + j.pelvisYOffset,
      j.pelvisZOffset
    );
    this.pelvisGroup.rotation.set(j.pelvisRotX, j.pelvisRotY, j.pelvisRotZ);

    this.spineLowerPivot.rotation.set(j.spineRotX, j.spineRotY, j.spineRotZ);
    this.chestPivot.rotation.set(j.chestRotX, j.chestRotY, j.chestRotZ);

    this.neckPivot.rotation.set(j.neckRotX, j.neckRotY, 0);
    this.headPivot.rotation.set(j.headRotX, j.headRotY, j.headRotZ);

    this.lClaviclePivot.rotation.z = j.lClavicleZ;
    this.rClaviclePivot.rotation.z = j.rClavicleZ;

    this.lShoulderPivot.rotation.set(j.lShoulderX, j.lShoulderY, j.lShoulderZ);
    this.lElbowPivot.rotation.x = j.lElbowX;
    this.lWristPivot.rotation.set(j.lWristX, 0, j.lWristZ);

    this.rShoulderPivot.rotation.set(j.rShoulderX, j.rShoulderY, j.rShoulderZ);
    this.rElbowPivot.rotation.x = j.rElbowX;
    this.rWristPivot.rotation.set(j.rWristX, 0, j.rWristZ);

    this.lHipPivot.rotation.set(j.lHipX, j.lHipY, j.lHipZ);
    this.lKneePivot.rotation.x = j.lKneeX;
    this.lAnklePivot.rotation.set(j.lAnkleX, 0, j.lAnkleZ);

    this.rHipPivot.rotation.set(j.rHipX, j.rHipY, j.rHipZ);
    this.rKneePivot.rotation.x = j.rKneeX;
    this.rAnklePivot.rotation.set(j.rAnkleX, 0, j.rAnkleZ);
  }

  private updatePropBasketball(elapsed: number): void {
    if (!this.showPropBall) {
      this.propBallGroup.visible = false;
      return;
    }

    const shouldShowBall =
      this.state === 'dribble' ||
      this.state === 'idle' ||
      this.state === 'jumpShot' ||
      this.state === 'dunk' ||
      this.state === 'dash';

    this.propBallGroup.visible = shouldShowBall;
    if (!shouldShowBall) return;

    this.propBallMesh.rotation.x = elapsed * 3.2;
    this.propBallMesh.rotation.y = elapsed * 1.8;

    this.root.updateMatrixWorld(true);
    const handWorld = new THREE.Vector3();
    this.rHandAnchor.getWorldPosition(handWorld);
    const handLocal = this.root.worldToLocal(handWorld.clone());

    if (this.state === 'dribble') {
      const bounce = Math.abs(Math.sin(elapsed * 6.0));
      const ballY = 0.13 + bounce * Math.max(0.15, handLocal.y - 0.18);
      this.propBallGroup.position.set(handLocal.x + 0.04, ballY, handLocal.z + 0.08);
    } else {
      this.propBallGroup.position.copy(handLocal);
    }
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.geometries = [];
    this.materials = [];
    this.textures = [];
  }
}
