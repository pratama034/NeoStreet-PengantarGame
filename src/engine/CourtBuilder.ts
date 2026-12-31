import * as THREE from 'three';
import {
  CLEAN_TWILIGHT_PALETTE,
  COURT_DIMENSIONS,
  type ArenaLightingTheme,
  type CourtDimensions,
  type ShotScoreZone,
} from '../data/arenaConfig';

/**
 * Clean Street Edition (v2.1) — Clean Urban Twilight 3D Rooftop Basketball Court Builder.
 * - Matte concrete/asphalt floor (#2E343E, roughness: 0.92, metalness: 0.05) with fine procedural grain
 * - Muted Slate Blue (#3B526B) matte Paint Area (1 PT Zone, zero emissive)
 * - Solid ivory white (#E5E7EB) court lines & Three-Point Arc (2 PT Zone) with subtle #FBBF24 low-opacity active tint
 * - Clean transparent basketball backboards with metallic grey frame, matte orange (#EA580C) rim, natural white 3D net
 * - Simplified twilight rooftop: dark chain-link fence, minimalist urban benches, 2 warm floodlight poles, dim warm city silhouettes
 */
export class CourtBuilder {
  public readonly root: THREE.Group;
  public readonly dims: CourtDimensions;

  // Court surface & zone line materials (clean matte, zero emissive glare)
  private courtLineMat!: THREE.MeshStandardMaterial;
  private paintMat!: THREE.MeshStandardMaterial;
  private twoPointOverlayMat!: THREE.MeshBasicMaterial;

  // Active zone state (smooth, subtle non-blinking #FBBF24 overlay on 2PT arc)
  private activeZoneHighlight: 'NONE' | ShotScoreZone = 'NONE';
  private currentTwoPtHighlightOpacity = 0;

  // Non-obstructive Rival Run Arena Event floor indicator (Docklight Hot Spot / Kroma Pulse)
  private eventZoneGroup!: THREE.Group;
  private eventZoneRingMat!: THREE.MeshBasicMaterial;
  private eventZoneFillMat!: THREE.MeshBasicMaterial;
  private eventZonePhase: 'HIDDEN' | 'WARNING' | 'ACTIVE' = 'HIDDEN';
  private eventZoneReduceFlash = false;

  // Interactive hoop net swish & breakaway rim flex
  private netMeshes: THREE.Object3D[] = [];
  private rimMeshes: THREE.Object3D[] = [];
  private netSwishImpulse: [number, number] = [0, 0]; // [north, south]
  private rimFlexImpulse: [number, number] = [0, 0];  // [north, south]

  // Track resources for spotless WebGL disposal
  private disposableTextures: THREE.Texture[] = [];
  private disposableGeometries: THREE.BufferGeometry[] = [];
  private disposableMaterials: THREE.Material[] = [];

  constructor(dims: CourtDimensions = COURT_DIMENSIONS) {
    this.dims = dims;
    this.root = new THREE.Group();
    this.root.name = 'CleanUrbanTwilightCourt';

    this.initSharedMaterials();
    this.buildMatteConcreteFloor();
    this.buildCleanCourtLinesAndPaint();
    this.buildBothBasketballHoops();
    this.buildRooftopFenceAndBenches();
    this.buildTwoWarmFloodlightPoles();
    this.buildTwilightCitySkyline();
    this.buildArenaEventFloorZone();
  }

  private trackTex<T extends THREE.Texture>(tex: T): T {
    this.disposableTextures.push(tex);
    return tex;
  }

  private trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.disposableGeometries.push(geo);
    return geo;
  }

  private trackMat<T extends THREE.Material>(mat: T): T {
    this.disposableMaterials.push(mat);
    return mat;
  }

  private initSharedMaterials(): void {
    // Solid ivory white (#E5E7EB) matte court paint lines — crisp, zero emissive glare
    this.courtLineMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(CLEAN_TWILIGHT_PALETTE.courtLinesIvory),
        roughness: 0.86,
        metalness: 0.02,
      })
    );

    // Muted Slate Blue (#3B526B) matte Paint Area (1-Point Zone) — zero emissive
    this.paintMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(CLEAN_TWILIGHT_PALETTE.paintSlateBlue),
        roughness: 0.91,
        metalness: 0.04,
      })
    );

    // Very subtle, calm low-opacity warm amber (#FBBF24) tint overlaid on Three-Point Arc when ball-carrier is in 2PT zone
    this.twoPointOverlayMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(CLEAN_TWILIGHT_PALETTE.twoPointSubtleHighlight),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
  }

  /**
   * Matte concrete/asphalt floor (#2E343E) with fine procedural concrete grain CanvasTexture.
   * roughness: 0.92, metalness: 0.05 — completely free of wet specular glare.
   */
  private buildMatteConcreteFloor(): void {
    const totalW = this.dims.width + this.dims.apronMargin * 2;
    const totalL = this.dims.length + this.dims.apronMargin * 2;

    const concreteMap = this.createMatteConcreteTexture();

    const floorGeo = this.trackGeo(new THREE.PlaneGeometry(totalW, totalL, 1, 1));
    const floorMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: concreteMap,
        roughness: 0.92,
        metalness: 0.05,
      })
    );

    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    floorMesh.name = 'MatteConcreteCourtFloor';
    this.root.add(floorMesh);

    // Clean concrete rooftop slab plinth underneath
    const slabGeo = this.trackGeo(new THREE.BoxGeometry(totalW + 0.9, 1.4, totalL + 0.9));
    const slabMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#202630',
        roughness: 0.95,
        metalness: 0.04,
      })
    );
    const slabMesh = new THREE.Mesh(slabGeo, slabMat);
    slabMesh.position.y = -0.71;
    slabMesh.receiveShadow = true;
    this.root.add(slabMesh);
  }

  private createMatteConcreteTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1536;
    const ctx = canvas.getContext('2d')!;

    // Base Clean Street matte concrete/asphalt #2E343E
    ctx.fillStyle = CLEAN_TWILIGHT_PALETTE.courtMatte;
    ctx.fillRect(0, 0, 1024, 1536);

    // Subtle organic concrete tonal variation (very soft, calm)
    let seed = 7319;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 28; i++) {
      const px = rand() * 1024;
      const py = rand() * 1536;
      const rad = 80 + rand() * 180;
      const g = ctx.createRadialGradient(px, py, 10, px, py, rad);
      const lighter = rand() > 0.5;
      g.addColorStop(0, lighter ? 'rgba(66, 75, 89, 0.14)' : 'rgba(32, 37, 45, 0.16)');
      g.addColorStop(1, 'rgba(46, 52, 62, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }

    // Fine mineral concrete grain noise
    for (let i = 0; i < 28000; i++) {
      const x = rand() * 1024;
      const y = rand() * 1536;
      const delta = Math.floor((rand() - 0.5) * 22);
      const r = 46 + delta;
      const g = 52 + delta;
      const b = 62 + delta;
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Clean, subtle concrete expansion joint lines
    ctx.strokeStyle = 'rgba(24, 29, 37, 0.32)';
    ctx.lineWidth = 1.5;
    for (let x = 128; x < 1024; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1536);
      ctx.stroke();
    }
    for (let y = 128; y < 1536; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    const tex = this.trackTex(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  /**
   * Builds crisp matte Ivory White (#E5E7EB) court lines, Muted Slate Blue (#3B526B) Paint Areas,
   * and Three-Point Arcs with a subtle, non-blinking #FBBF24 active highlight overlay.
   */
  private buildCleanCourtLinesAndPaint(): void {
    const linesGroup = new THREE.Group();
    linesGroup.name = 'CleanCourtLinesAndPaint';

    const halfW = this.dims.width / 2;   // 7.5
    const halfL = this.dims.length / 2;  // 14.0
    const lineW = 0.08;

    // 1. Outer Court Perimeter & Half-Court Line (Ivory White #E5E7EB)
    this.addFloorStrip(linesGroup, 0, -halfL, this.dims.width + lineW, lineW, this.courtLineMat, 0.008);
    this.addFloorStrip(linesGroup, 0, halfL, this.dims.width + lineW, lineW, this.courtLineMat, 0.008);
    this.addFloorStrip(linesGroup, -halfW, 0, lineW, this.dims.length, this.courtLineMat, 0.008);
    this.addFloorStrip(linesGroup, halfW, 0, lineW, this.dims.length, this.courtLineMat, 0.008);
    this.addFloorStrip(linesGroup, 0, 0, this.dims.width, lineW, this.courtLineMat, 0.008);

    // 2. Clean Center Circle (Muted Slate Blue fill + Ivory White rings)
    const centerFill = new THREE.Mesh(
      this.trackGeo(new THREE.CircleGeometry(this.dims.centerCircleRadius, 56)),
      this.paintMat
    );
    centerFill.rotation.x = -Math.PI / 2;
    centerFill.position.y = 0.005;
    centerFill.receiveShadow = true;
    linesGroup.add(centerFill);

    const outerCenterRing = new THREE.Mesh(
      this.trackGeo(
        new THREE.RingGeometry(
          this.dims.centerCircleRadius - 0.04,
          this.dims.centerCircleRadius + 0.04,
          64
        )
      ),
      this.courtLineMat
    );
    outerCenterRing.rotation.x = -Math.PI / 2;
    outerCenterRing.position.y = 0.01;
    linesGroup.add(outerCenterRing);

    const innerCenterRing = new THREE.Mesh(
      this.trackGeo(new THREE.RingGeometry(0.52, 0.58, 48)),
      this.courtLineMat
    );
    innerCenterRing.rotation.x = -Math.PI / 2;
    innerCenterRing.position.y = 0.01;
    linesGroup.add(innerCenterRing);

    // 3. Build North (-1) & South (+1) Half-Court Paint Areas & Three-Point Arcs
    this.buildHalfCourtMarkings(linesGroup, -1);
    this.buildHalfCourtMarkings(linesGroup, 1);

    this.root.add(linesGroup);
  }

  private buildHalfCourtMarkings(parent: THREE.Group, dir: -1 | 1): void {
    const halfL = this.dims.length / 2;
    const baselineZ = dir * halfL;
    const hoopZ = dir * (halfL - this.dims.rimOffsetFromBaseline); // ±12.425
    const inward = -dir;

    const R = this.dims.threePointRadius;      // 6.75
    const cx = this.dims.threePointCornerX;    // 6.6
    const dzJoin = Math.sqrt(R * R - cx * cx); // ~1.4151
    const maxPhi = Math.asin(cx / R);          // ~1.3604 rad

    // --- A. Muted Slate Blue (#3B526B) Matte Paint Area (1-Point Zone) ---
    const paintW = this.dims.paintWidth;  // 4.9
    const paintL = this.dims.paintLength; // 5.8
    const paintCenterZ = baselineZ + inward * (paintL / 2);
    const freeThrowZ = baselineZ + inward * paintL;

    const paintMesh = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(paintW, paintL)),
      this.paintMat
    );
    paintMesh.rotation.x = -Math.PI / 2;
    paintMesh.position.set(0, 0.005, paintCenterZ);
    paintMesh.receiveShadow = true;
    parent.add(paintMesh);

    // Ivory white borders around Paint Box (Free-throw line & lane lines)
    this.addFloorStrip(parent, 0, freeThrowZ, paintW + 0.075, 0.075, this.courtLineMat, 0.009);
    this.addFloorStrip(parent, -paintW / 2, paintCenterZ, 0.075, paintL, this.courtLineMat, 0.009);
    this.addFloorStrip(parent, paintW / 2, paintCenterZ, 0.075, paintL, this.courtLineMat, 0.009);

    // Subtle lane hash marks
    [1.75, 2.65, 3.55, 4.45].forEach((offsetFromBase) => {
      const hz = baselineZ + inward * offsetFromBase;
      this.addFloorStrip(parent, -paintW / 2 - 0.16, hz, 0.24, 0.055, this.courtLineMat, 0.009);
      this.addFloorStrip(parent, paintW / 2 + 0.16, hz, 0.24, 0.055, this.courtLineMat, 0.009);
    });

    // Free-throw top semicircle (solid ivory)
    const ftArcPoints: [number, number][] = [];
    const ftR = 1.8;
    for (let i = 0; i <= 32; i++) {
      const phi = -Math.PI / 2 + (i / 32) * Math.PI;
      ftArcPoints.push([ftR * Math.sin(phi), freeThrowZ + inward * ftR * Math.cos(phi)]);
    }
    const ftMesh = new THREE.Mesh(this.buildFloorRibbonXZ(ftArcPoints, 0.065), this.courtLineMat);
    ftMesh.position.y = 0.009;
    parent.add(ftMesh);

    // Restricted Area Smile Arc under rim (radius 1.25m)
    const smilePoints: [number, number][] = [];
    for (let i = 0; i <= 24; i++) {
      const phi = -Math.PI / 2 + (i / 24) * Math.PI;
      smilePoints.push([1.25 * Math.sin(phi), hoopZ + inward * 1.25 * Math.cos(phi)]);
    }
    const smileMesh = new THREE.Mesh(this.buildFloorRibbonXZ(smilePoints, 0.055), this.courtLineMat);
    smileMesh.position.y = 0.009;
    parent.add(smileMesh);

    // --- B. Solid Ivory White (#E5E7EB) Three-Point Arc (2-Point Zone Boundary) ---
    const arcSegments = 56;
    const arcPathXZ: [number, number][] = [];
    arcPathXZ.push([-cx, baselineZ]);
    arcPathXZ.push([-cx, hoopZ + inward * dzJoin]);
    for (let i = 1; i < arcSegments; i++) {
      const t = i / arcSegments;
      const phi = -maxPhi + t * (2 * maxPhi);
      arcPathXZ.push([R * Math.sin(phi), hoopZ + inward * R * Math.cos(phi)]);
    }
    arcPathXZ.push([cx, hoopZ + inward * dzJoin]);
    arcPathXZ.push([cx, baselineZ]);

    const arcRibbonGeo = this.buildFloorRibbonXZ(arcPathXZ, 0.095);
    const arcRibbonMesh = new THREE.Mesh(arcRibbonGeo, this.courtLineMat);
    arcRibbonMesh.position.y = 0.011;
    arcRibbonMesh.receiveShadow = true;
    arcRibbonMesh.name = `ThreePointArc_${dir === -1 ? 'North' : 'South'}`;
    parent.add(arcRibbonMesh);

    // Subtle low-opacity warm gold (#FBBF24) active highlight overlay (never bright/blinking!)
    const arcHighlightGeo = this.buildFloorRibbonXZ(arcPathXZ, 0.145);
    const arcHighlightMesh = new THREE.Mesh(arcHighlightGeo, this.twoPointOverlayMat);
    arcHighlightMesh.position.y = 0.013;
    parent.add(arcHighlightMesh);

    // Clean, minimal matte painted stencil numbers ("1 PT" inside paint, "2 PT" outside arc)
    const onePtStencil = this.createSubtlePaintedStencil('1 PT', 1.7, 0.68);
    onePtStencil.position.set(0, 0.009, baselineZ + inward * 3.1);
    if (dir === -1) onePtStencil.rotation.z = Math.PI;
    parent.add(onePtStencil);

    const twoPtStencil = this.createSubtlePaintedStencil('2 PT', 1.85, 0.72);
    twoPtStencil.position.set(0, 0.009, hoopZ + inward * (R + 0.82));
    if (dir === -1) twoPtStencil.rotation.z = Math.PI;
    parent.add(twoPtStencil);
  }

  private createSubtlePaintedStencil(text: string, width: number, height: number): THREE.Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 104;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 104);

    ctx.fillStyle = CLEAN_TWILIGHT_PALETTE.courtLinesIvory;
    ctx.globalAlpha = 0.42;
    ctx.font = '800 58px "Chakra Petch", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 54);

    const tex = this.trackTex(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;

    const mesh = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(width, height)),
      this.trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          opacity: 0.75,
          roughness: 0.92,
          metalness: 0.02,
          depthWrite: false,
        })
      )
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    return mesh;
  }

  private buildFloorRibbonXZ(pointsXZ: [number, number][], width: number): THREE.BufferGeometry {
    const half = width / 2;
    const positions: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i < pointsXZ.length; i++) {
      const [cx, cz] = pointsXZ[i];
      let tx = 0;
      let tz = 0;

      if (i < pointsXZ.length - 1) {
        const dx = pointsXZ[i + 1][0] - cx;
        const dz = pointsXZ[i + 1][1] - cz;
        const len = Math.hypot(dx, dz) || 1;
        tx += dx / len;
        tz += dz / len;
      }
      if (i > 0) {
        const dx = cx - pointsXZ[i - 1][0];
        const dz = cz - pointsXZ[i - 1][1];
        const len = Math.hypot(dx, dz) || 1;
        tx += dx / len;
        tz += dz / len;
      }

      const tLen = Math.hypot(tx, tz) || 1;
      tx /= tLen;
      tz /= tLen;

      const nx = -tz;
      const nz = tx;

      positions.push(cx - nx * half, 0, cz - nz * half);
      positions.push(cx + nx * half, 0, cz + nz * half);

      if (i < pointsXZ.length - 1) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return this.trackGeo(geo);
  }

  private addFloorStrip(
    parent: THREE.Group,
    x: number,
    z: number,
    w: number,
    l: number,
    mat: THREE.Material,
    y: number
  ): void {
    const mesh = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(w, l)), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    parent.add(mesh);
  }

  /**
   * Builds 2 Clean Architectural Streetball Hoops:
   * - Dark matte steel pole + protective base pad (no LEDs)
   * - Transparent glass backboard with metallic grey (#94A3B8) frame & ivory target box
   * - Matte basketball orange (#EA580C) steel rim + 12 hooks
   * - Natural white (#F3F4F6) 3D diamond-weave net
   */
  private buildBothBasketballHoops(): void {
    const northHoop = this.createCleanBasketballHoop('North');
    northHoop.position.set(0, 0, -this.dims.length / 2);
    this.root.add(northHoop);

    const southHoop = this.createCleanBasketballHoop('South');
    southHoop.position.set(0, 0, this.dims.length / 2);
    southHoop.rotation.y = Math.PI;
    this.root.add(southHoop);
  }

  private createCleanBasketballHoop(label: string): THREE.Group {
    const hoopGroup = new THREE.Group();
    hoopGroup.name = `BasketballHoop_${label}`;

    const rimZ = this.dims.rimOffsetFromBaseline;
    const rimY = this.dims.rimHeight;
    const boardZ = rimZ - this.dims.rimRadius - 0.13;
    const boardCenterY = rimY + 0.34;
    const poleZ = -1.15;

    const steelMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#252E3C',
        metalness: 0.55,
        roughness: 0.48,
      })
    );

    const padMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1A212D',
        roughness: 0.88,
        metalness: 0.08,
      })
    );

    const metallicFrameMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: CLEAN_TWILIGHT_PALETTE.backboardFrameGrey,
        metalness: 0.68,
        roughness: 0.34,
      })
    );

    const targetBoxMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: CLEAN_TWILIGHT_PALETTE.courtLinesIvory,
        roughness: 0.65,
        metalness: 0.1,
      })
    );

    // 1. Clean Architectural Support Pole & Cantilever Boom
    const basePad = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.92, 0.22, 1.1)),
      steelMat
    );
    basePad.position.set(0, 0.11, poleZ);
    basePad.castShadow = true;
    basePad.receiveShadow = true;
    hoopGroup.add(basePad);

    const mainPole = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.24, 3.62, 0.24)),
      steelMat
    );
    mainPole.position.set(0, 1.81, poleZ);
    mainPole.castShadow = true;
    hoopGroup.add(mainPole);

    const safetyPad = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.38, 1.95, 0.38)),
      padMat
    );
    safetyPad.position.set(0, 1.08, poleZ);
    safetyPad.castShadow = true;
    hoopGroup.add(safetyPad);

    const armSpan = boardZ - poleZ - 0.06;
    const armMidZ = (poleZ + boardZ) / 2;

    [-0.22, 0.22].forEach((offsetX) => {
      const upperBoom = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.085, 0.11, armSpan)),
        steelMat
      );
      upperBoom.position.set(offsetX, 3.46, armMidZ);
      upperBoom.castShadow = true;
      hoopGroup.add(upperBoom);

      const strutLen = Math.hypot(armSpan, 1.0);
      const strut = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.065, 0.085, strutLen)),
        steelMat
      );
      strut.position.set(offsetX, 2.95, armMidZ);
      strut.rotation.x = -Math.atan2(1.0, armSpan);
      strut.castShadow = true;
      hoopGroup.add(strut);
    });

    // 2. Transparent Backboard with Metallic Grey Frame (#94A3B8)
    const bw = this.dims.backboardWidth;
    const bh = this.dims.backboardHeight;
    const bt = 0.042;

    const glassMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#E2E8F0',
        transparent: true,
        opacity: 0.28,
        roughness: 0.14,
        metalness: 0.1,
        reflectivity: 0.6,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );

    const glassPanel = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(bw, bh, bt)),
      glassMat
    );
    glassPanel.position.set(0, boardCenterY, boardZ);
    hoopGroup.add(glassPanel);

    const frameThick = 0.042;
    const topBar = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(bw + frameThick * 2, frameThick, bt + 0.018)),
      metallicFrameMat
    );
    topBar.position.set(0, boardCenterY + bh / 2 + frameThick / 2, boardZ);
    hoopGroup.add(topBar);

    const bottomBar = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(bw + frameThick * 2, frameThick, bt + 0.018)),
      metallicFrameMat
    );
    bottomBar.position.set(0, boardCenterY - bh / 2 - frameThick / 2, boardZ);
    hoopGroup.add(bottomBar);

    [-bw / 2 - frameThick / 2, bw / 2 + frameThick / 2].forEach((fx) => {
      const sideBar = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(frameThick, bh, bt + 0.018)),
        metallicFrameMat
      );
      sideBar.position.set(fx, boardCenterY, boardZ);
      hoopGroup.add(sideBar);
    });

    // Clean Painted Ivory Shooter's Target Square
    const sqW = 0.59;
    const sqH = 0.45;
    const sqT = 0.024;
    const sqCenterY = rimY + sqH / 2 + 0.03;
    const sqZ = boardZ + bt / 2 + 0.004;

    const sqTop = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(sqW, sqT, 0.008)), targetBoxMat);
    sqTop.position.set(0, sqCenterY + sqH / 2, sqZ);
    hoopGroup.add(sqTop);

    const sqBot = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(sqW, sqT, 0.008)), targetBoxMat);
    sqBot.position.set(0, sqCenterY - sqH / 2, sqZ);
    hoopGroup.add(sqBot);

    [-sqW / 2, sqW / 2].forEach((sx) => {
      const sqSide = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(sqT, sqH, 0.008)), targetBoxMat);
      sqSide.position.set(sx, sqCenterY, sqZ);
      hoopGroup.add(sqSide);
    });

    // 3. Matte Basketball Orange Rim (#EA580C — zero emissive!)
    const rimMatteMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: CLEAN_TWILIGHT_PALETTE.rimMatteOrange,
        roughness: 0.58,
        metalness: 0.25,
      })
    );

    const bracket = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.16, 0.12, 0.14)),
      rimMatteMat
    );
    bracket.position.set(0, rimY - 0.02, boardZ + 0.08);
    hoopGroup.add(bracket);

    const rimGeo = this.trackGeo(new THREE.TorusGeometry(this.dims.rimRadius, 0.019, 16, 48));
    const rimMesh = new THREE.Mesh(rimGeo, rimMatteMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.set(0, rimY, rimZ);
    rimMesh.castShadow = true;
    hoopGroup.add(rimMesh);
    this.rimMeshes.push(rimMesh);

    const hookGeo = this.trackGeo(new THREE.TorusGeometry(0.014, 0.004, 8, 12));
    for (let h = 0; h < 12; h++) {
      const ang = (h / 12) * Math.PI * 2;
      const hook = new THREE.Mesh(hookGeo, rimMatteMat);
      hook.position.set(
        Math.cos(ang) * this.dims.rimRadius,
        rimY - 0.022,
        rimZ + Math.sin(ang) * this.dims.rimRadius
      );
      hook.rotation.y = -ang;
      hoopGroup.add(hook);
    }

    // 4. Natural White 3D Net (#F3F4F6)
    const netHolder = this.createNaturalWhiteNet();
    netHolder.position.set(0, rimY - 0.02, rimZ);
    hoopGroup.add(netHolder);
    this.netMeshes.push(netHolder);

    return hoopGroup;
  }

  private createNaturalWhiteNet(): THREE.Group {
    const netGroup = new THREE.Group();
    const netHeight = 0.46;
    const topR = this.dims.rimRadius * 0.97;
    const botR = this.dims.rimRadius * 0.58;

    const netCanvas = document.createElement('canvas');
    netCanvas.width = 512;
    netCanvas.height = 256;
    const ctx = netCanvas.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 256);

    ctx.strokeStyle = CLEAN_TWILIGHT_PALETTE.netNaturalWhite;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';

    const cols = 12;
    const rows = 6;
    const cellW = 512 / cols;
    const cellH = 256 / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = -1; c <= cols; c++) {
        const x0 = c * cellW + (r % 2 === 0 ? 0 : cellW / 2);
        const y0 = r * cellH;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + cellW / 2, y0 + cellH);
        ctx.moveTo(x0 + cellW, y0);
        ctx.lineTo(x0 + cellW / 2, y0 + cellH);
        ctx.stroke();
      }
    }

    const netTex = this.trackTex(new THREE.CanvasTexture(netCanvas));
    netTex.colorSpace = THREE.SRGBColorSpace;
    netTex.wrapS = THREE.RepeatWrapping;

    const cylGeo = this.trackGeo(new THREE.CylinderGeometry(topR, botR, netHeight, 24, 6, true));
    const pos = cylGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vy = pos.getY(i);
      const normT = (netHeight / 2 - vy) / netHeight;
      const waistPinch = 1 - Math.sin(normT * Math.PI) * 0.14;
      pos.setX(i, pos.getX(i) * waistPinch);
      pos.setZ(i, pos.getZ(i) * waistPinch);
    }
    cylGeo.computeVertexNormals();

    const cylMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: netTex,
        color: '#F8FAFC',
        transparent: true,
        alphaTest: 0.16,
        side: THREE.DoubleSide,
        roughness: 0.85,
        metalness: 0.0,
      })
    );

    const cylMesh = new THREE.Mesh(cylGeo, cylMat);
    cylMesh.position.y = -netHeight / 2;
    netGroup.add(cylMesh);

    const lineVertices: number[] = [];
    const ringLevels = 6;
    const hooks = 12;

    const getNetPoint = (level: number, idx: number): [number, number, number] => {
      const t = level / ringLevels;
      const pinch = 1 - Math.sin(t * Math.PI) * 0.14;
      const r = (topR * (1 - t) + botR * t) * pinch;
      const angle = ((idx + (level % 2) * 0.5) / hooks) * Math.PI * 2;
      return [Math.cos(angle) * r, -t * netHeight, Math.sin(angle) * r];
    };

    for (let lv = 0; lv < ringLevels; lv++) {
      for (let h = 0; h < hooks; h++) {
        const p0 = getNetPoint(lv, h);
        const pLeft = getNetPoint(lv + 1, lv % 2 === 0 ? h : (h + 1) % hooks);
        const pRight = getNetPoint(lv + 1, lv % 2 === 0 ? (h - 1 + hooks) % hooks : h);
        lineVertices.push(...p0, ...pLeft);
        lineVertices.push(...p0, ...pRight);
      }
    }

    const lineGeo = this.trackGeo(new THREE.BufferGeometry());
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVertices, 3));
    const lineMat = this.trackMat(
      new THREE.LineBasicMaterial({
        color: '#F1F5F9',
        transparent: true,
        opacity: 0.65,
      })
    );
    netGroup.add(new THREE.LineSegments(lineGeo, lineMat));

    return netGroup;
  }

  /**
   * Simplified Rooftop Environment:
   * - Dark perimeter chain-link wire fences with clean concrete curbs
   * - Minimalist urban rooftop benches along East & West sidelines
   */
  private buildRooftopFenceAndBenches(): void {
    const envGroup = new THREE.Group();
    envGroup.name = 'RooftopFenceAndBenches';

    const halfApronW = this.dims.width / 2 + this.dims.apronMargin - 0.15;
    const halfApronL = this.dims.length / 2 + this.dims.apronMargin - 0.15;
    const fenceHeight = 3.2;
    const curbHeight = 0.36;

    const wireTex = this.createDarkChainLinkTexture();

    const curbMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#222834',
        roughness: 0.92,
        metalness: 0.05,
      })
    );

    const postMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1D2430',
        metalness: 0.55,
        roughness: 0.52,
      })
    );

    const buildFenceWall = (
      x1: number,
      z1: number,
      x2: number,
      z2: number,
      repeatsX: number
    ) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const length = Math.hypot(dx, dz);
      const midX = (x1 + x2) / 2;
      const midZ = (z1 + z2) / 2;
      const angle = Math.atan2(dx, dz);

      const wall = new THREE.Group();
      wall.position.set(midX, 0, midZ);
      wall.rotation.y = angle;

      const curb = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.24, curbHeight, length)),
        curbMat
      );
      curb.position.y = curbHeight / 2;
      curb.receiveShadow = true;
      wall.add(curb);

      const panelTex = this.trackTex(wireTex.clone());
      panelTex.needsUpdate = true;
      panelTex.wrapS = THREE.RepeatWrapping;
      panelTex.wrapT = THREE.RepeatWrapping;
      panelTex.repeat.set(repeatsX, 4.2);

      const meshH = fenceHeight - curbHeight;
      const wireMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: panelTex,
          transparent: true,
          alphaTest: 0.16,
          opacity: 0.62,
          side: THREE.DoubleSide,
          metalness: 0.45,
          roughness: 0.58,
          color: '#64748B',
        })
      );

      const wirePanel = new THREE.Mesh(
        this.trackGeo(new THREE.PlaneGeometry(length, meshH)),
        wireMat
      );
      wirePanel.rotation.y = Math.PI / 2;
      wirePanel.position.y = curbHeight + meshH / 2;
      wall.add(wirePanel);

      [fenceHeight, curbHeight + meshH * 0.52].forEach((ry) => {
        const rail = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(0.03, 0.03, length, 8)),
          postMat
        );
        rail.rotation.x = Math.PI / 2;
        rail.position.y = ry;
        wall.add(rail);
      });

      const postCount = Math.max(2, Math.round(length / 3.6) + 1);
      const postGeo = this.trackGeo(new THREE.CylinderGeometry(0.044, 0.048, fenceHeight + 0.08, 8));
      for (let i = 0; i < postCount; i++) {
        const pz = -length / 2 + (i / (postCount - 1)) * length;
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(0, (fenceHeight + 0.08) / 2, pz);
        wall.add(post);
      }

      envGroup.add(wall);
    };

    const gateHalf = 1.1;
    buildFenceWall(-halfApronW, -halfApronL, -halfApronW, -gateHalf, 16);
    buildFenceWall(-halfApronW, gateHalf, -halfApronW, halfApronL, 16);
    buildFenceWall(halfApronW, -halfApronL, halfApronW, -gateHalf, 16);
    buildFenceWall(halfApronW, gateHalf, halfApronW, halfApronL, 16);
    buildFenceWall(-halfApronW, -halfApronL, halfApronW, -halfApronL, 22);
    buildFenceWall(-halfApronW, halfApronL, halfApronW, halfApronL, 22);

    // Minimalist Urban Sideline Benches (slatted warm cedar wood + dark matte steel frame)
    const benchWoodMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#6B5344',
        roughness: 0.85,
        metalness: 0.04,
      })
    );
    const benchFrameMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1E2530',
        roughness: 0.6,
        metalness: 0.5,
      })
    );

    const benchSpots: { x: number; z: number; rotY: number }[] = [
      { x: -(this.dims.width / 2 + 1.85), z: -4.2, rotY: Math.PI / 2 },
      { x: -(this.dims.width / 2 + 1.85), z: 4.2, rotY: Math.PI / 2 },
      { x: this.dims.width / 2 + 1.85, z: -4.2, rotY: -Math.PI / 2 },
      { x: this.dims.width / 2 + 1.85, z: 4.2, rotY: -Math.PI / 2 },
    ];

    benchSpots.forEach((spot) => {
      const bench = this.createMinimalistUrbanBench(benchWoodMat, benchFrameMat);
      bench.position.set(spot.x, 0, spot.z);
      bench.rotation.y = spot.rotY;
      envGroup.add(bench);
    });

    this.root.add(envGroup);
  }

  private createMinimalistUrbanBench(
    woodMat: THREE.Material,
    frameMat: THREE.Material
  ): THREE.Group {
    const bench = new THREE.Group();
    const benchLen = 2.6;

    // 3 sleek wooden seat slats
    [-0.14, 0, 0.14].forEach((sz) => {
      const slat = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(benchLen, 0.045, 0.11)),
        woodMat
      );
      slat.position.set(0, 0.46, sz);
      slat.castShadow = true;
      slat.receiveShadow = true;
      bench.add(slat);
    });

    // Minimalist steel legs
    [-benchLen * 0.4, benchLen * 0.4].forEach((lx) => {
      const leg = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.08, 0.44, 0.42)),
        frameMat
      );
      leg.position.set(lx, 0.22, 0);
      leg.castShadow = true;
      leg.receiveShadow = true;
      bench.add(leg);
    });

    return bench;
  }

  private createDarkChainLinkTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 128, 128);

    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 3.5;

    const step = 32;
    for (let x = -128; x <= 256; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 128, 128);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x + 128, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }

    const tex = this.trackTex(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * 2 Clean Architectural Floodlight Poles flanking the court (matching the 2 static warm #FFE4B5 PointLights in GameEngine)
   */
  private buildTwoWarmFloodlightPoles(): void {
    const poleMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#202836',
        metalness: 0.6,
        roughness: 0.45,
      })
    );

    const warmBulbMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: CLEAN_TWILIGHT_PALETTE.floodlightWarm,
        emissive: new THREE.Color(CLEAN_TWILIGHT_PALETTE.floodlightWarm),
        emissiveIntensity: 0.72,
        roughness: 0.3,
      })
    );

    const halfApronW = this.dims.width / 2 + this.dims.apronMargin - 0.35; // ~10.55m
    const poleSpecs: [number, number, number][] = [
      [-halfApronW, 0, Math.PI / 2],
      [halfApronW, 0, -Math.PI / 2],
    ];

    const poleGeo = this.trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 9.0, 12));
    const headGeo = this.trackGeo(new THREE.BoxGeometry(1.45, 0.24, 0.42));
    const bulbGeo = this.trackGeo(new THREE.PlaneGeometry(1.25, 0.22));

    poleSpecs.forEach(([x, z, rotY]) => {
      const rig = new THREE.Group();
      rig.position.set(x, 0, z);
      rig.rotation.y = rotY;

      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = 4.5;
      pole.castShadow = true;
      rig.add(pole);

      const arm = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.12, 0.12, 1.15)),
        poleMat
      );
      arm.position.set(0, 8.95, 0.52);
      rig.add(arm);

      const lampHead = new THREE.Mesh(headGeo, poleMat);
      lampHead.position.set(0, 8.88, 1.05);
      lampHead.rotation.x = 0.48;
      rig.add(lampHead);

      const emitter = new THREE.Mesh(bulbGeo, warmBulbMat);
      emitter.position.set(0, 8.76, 1.12);
      emitter.rotation.x = Math.PI / 2 + 0.48;
      rig.add(emitter);

      this.root.add(rig);
    });
  }

  /**
   * Calm Twilight Urban Skyline Silhouettes with dim warm apartment windows.
   * All loud colorful neon billboards and blinking beacons have been removed.
   */
  private buildTwilightCitySkyline(): void {
    const cityGroup = new THREE.Group();
    cityGroup.name = 'TwilightCitySkyline';

    const warmWindowTexA = this.createDimWarmWindowTexture(101);
    const warmWindowTexB = this.createDimWarmWindowTexture(277);

    const towerSpecs: {
      x: number;
      z: number;
      w: number;
      d: number;
      h: number;
      texIdx: 0 | 1;
    }[] = [
      // West horizon
      { x: -30, z: -26, w: 11, d: 11, h: 36, texIdx: 0 },
      { x: -35, z: -6, w: 13, d: 13, h: 48, texIdx: 1 },
      { x: -29, z: 12, w: 10, d: 11, h: 32, texIdx: 0 },
      { x: -34, z: 28, w: 12, d: 12, h: 42, texIdx: 1 },
      // East horizon
      { x: 31, z: -25, w: 12, d: 11, h: 40, texIdx: 1 },
      { x: 36, z: -5, w: 13, d: 13, h: 52, texIdx: 0 },
      { x: 30, z: 13, w: 11, d: 10, h: 34, texIdx: 1 },
      { x: 33, z: 29, w: 12, d: 12, h: 39, texIdx: 0 },
      // North backdrop
      { x: -17, z: -38, w: 12, d: 11, h: 44, texIdx: 0 },
      { x: 0, z: -43, w: 16, d: 12, h: 56, texIdx: 1 },
      { x: 18, z: -37, w: 12, d: 11, h: 42, texIdx: 0 },
      // South backdrop
      { x: -18, z: 38, w: 12, d: 11, h: 40, texIdx: 1 },
      { x: 0, z: 44, w: 16, d: 12, h: 52, texIdx: 0 },
      { x: 19, z: 37, w: 11, d: 11, h: 43, texIdx: 1 },
      // Deep horizon silhouettes
      { x: -49, z: -42, w: 16, d: 16, h: 62, texIdx: 0 },
      { x: 49, z: -40, w: 17, d: 15, h: 65, texIdx: 1 },
      { x: -51, z: 40, w: 16, d: 16, h: 58, texIdx: 1 },
      { x: 50, z: 43, w: 16, d: 16, h: 60, texIdx: 0 },
    ];

    const roofMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#141A24',
        roughness: 0.95,
      })
    );

    const facadeMats = [warmWindowTexA, warmWindowTexB].map((tex) =>
      this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#171E2B',
          emissive: new THREE.Color('#FDE68A'),
          emissiveMap: tex,
          emissiveIntensity: 0.34,
          roughness: 0.92,
          metalness: 0.06,
        })
      )
    );

    towerSpecs.forEach((spec) => {
      const baseY = -16;
      const totalH = spec.h + 16;
      const fMat = facadeMats[spec.texIdx];

      const boxGeo = this.trackGeo(new THREE.BoxGeometry(spec.w, totalH, spec.d));
      const tower = new THREE.Mesh(boxGeo, [fMat, fMat, roofMat, roofMat, fMat, fMat]);
      tower.position.set(spec.x, baseY + totalH / 2, spec.z);
      cityGroup.add(tower);
    });

    this.root.add(cityGroup);
  }

  private createDimWarmWindowTexture(seedInit: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 256, 512);

    let s = seedInit * 97;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    const cols = 12;
    const rows = 34;
    const padX = 6;
    const padY = 6;
    const cellW = 256 / cols;
    const cellH = 512 / rows;

    for (let r = 2; r < rows - 2; r++) {
      const floorLitChance = rnd() > 0.35 ? 0.24 : 0.06;
      for (let c = 1; c < cols - 1; c++) {
        if (rnd() < floorLitChance) {
          ctx.fillStyle = rnd() > 0.35 ? '#FDE68A' : '#FDBA74';
          ctx.globalAlpha = 0.25 + rnd() * 0.45;
          ctx.fillRect(
            c * cellW + padX * 0.5,
            r * cellH + padY * 0.5,
            cellW - padX,
            cellH - padY
          );
        }
      }
    }

    ctx.globalAlpha = 1;
    const tex = this.trackTex(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * Preserved interface hooks (no-op for colorful disco shifts in Clean Street Edition v2.1)
   */
  public setDynamicNeonColors(_primaryHex: string, _secondaryHex?: string): void {
    // Clean Street Edition v2.1 keeps court lighting calm & static
  }

  public setDynamicNeonColorObjects(_primary: THREE.Color, _secondary: THREE.Color): void {
    // Clean Street Edition v2.1 keeps court lighting calm & static
  }

  public applyArenaTheme(_theme: ArenaLightingTheme): void {
    // Static Clean Urban Twilight palette
  }

  private buildArenaEventFloorZone(): void {
    this.eventZoneGroup = new THREE.Group();
    this.eventZoneGroup.name = 'RivalRunArenaEventZone';
    this.eventZoneGroup.visible = false;
    this.eventZoneGroup.position.set(0, 0.017, -6.0);

    // Subtle translucent interior disc (never obscures ball, players, or court markings)
    const fillGeo = this.trackGeo(new THREE.CircleGeometry(1.0, 48));
    this.eventZoneFillMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#38BDF8'),
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const fillMesh = new THREE.Mesh(fillGeo, this.eventZoneFillMat);
    fillMesh.rotation.x = -Math.PI / 2;
    this.eventZoneGroup.add(fillMesh);

    // Crisp outer boundary ring for clear spatial readability
    const ringGeo = this.trackGeo(new THREE.RingGeometry(0.92, 1.0, 48));
    this.eventZoneRingMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#38BDF8'),
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const ringMesh = new THREE.Mesh(ringGeo, this.eventZoneRingMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.002;
    this.eventZoneGroup.add(ringMesh);

    this.root.add(this.eventZoneGroup);
  }

  /**
   * Configures the non-obstructive floor zone marker for Rival Run arena events
   * (Docklight Hot Spot / Kroma Pulse). Safe no-op when hidden in Classic mode.
   */
  public setArenaEventVisual(opts: {
    visible: boolean;
    x?: number;
    z?: number;
    radius?: number;
    colorHex?: string;
    phase?: 'WARNING' | 'ACTIVE';
    reduceFlash?: boolean;
  }): void {
    if (!opts.visible) {
      this.eventZoneGroup.visible = false;
      this.eventZonePhase = 'HIDDEN';
      return;
    }

    this.eventZoneGroup.visible = true;
    this.eventZoneGroup.position.set(opts.x ?? 0, 0.017, opts.z ?? -6.0);
    const r = opts.radius ?? 2.2;
    this.eventZoneGroup.scale.set(r, 1, r);

    if (opts.colorHex) {
      this.eventZoneFillMat.color.set(opts.colorHex);
      this.eventZoneRingMat.color.set(opts.colorHex);
    }
    this.eventZonePhase = opts.phase ?? 'ACTIVE';
    this.eventZoneReduceFlash = Boolean(opts.reduceFlash);
  }

  /**
   * Sets subtle, calm Three-Point Arc highlight when ball-carrier is in 2PT zone.
   */
  public setZoneHighlight(zone: 'NONE' | ShotScoreZone): void {
    this.activeZoneHighlight = zone;
  }

  public triggerNetSwish(hoopSide: 'north' | 'south', isDunk = false): void {
    const idx = hoopSide === 'north' ? 0 : 1;
    this.netSwishImpulse[idx] = isDunk ? 1.45 : 1.0;
    if (isDunk) {
      this.rimFlexImpulse[idx] = 1.0;
    }
  }

  public triggerRimClank(hoopSide: 'north' | 'south'): void {
    const idx = hoopSide === 'north' ? 0 : 1;
    this.netSwishImpulse[idx] = Math.max(this.netSwishImpulse[idx], 0.35);
    this.rimFlexImpulse[idx] = Math.max(this.rimFlexImpulse[idx], 0.45);
  }

  public update(elapsed: number, dt = 0.016): void {
    // Gentle breeze + Swish / Dunk net whip & rim flex
    const sway = Math.sin(elapsed * 1.6) * 0.02;
    this.netMeshes.forEach((net, idx) => {
      const swish = this.netSwishImpulse[idx];
      if (swish > 0.001) {
        const wave = Math.sin(elapsed * 26) * swish;
        net.rotation.z = wave * 0.34;
        net.rotation.x = -Math.abs(Math.cos(elapsed * 22)) * swish * 0.38;
        const flareXZ = 1 + swish * 0.36;
        const squashY = Math.max(0.62, 1 - swish * 0.28);
        net.scale.set(flareXZ, squashY, flareXZ);
        this.netSwishImpulse[idx] = Math.max(0, swish - dt * 1.85);
      } else {
        net.scale.set(1, 1, 1);
        net.rotation.z = idx % 2 === 0 ? sway : -sway;
        net.rotation.x = Math.cos(elapsed * 1.3 + idx) * 0.014;
      }
    });

    this.rimMeshes.forEach((rim, idx) => {
      const flex = this.rimFlexImpulse[idx];
      if (flex > 0.001) {
        rim.rotation.x = Math.PI / 2 + Math.sin(elapsed * 34) * flex * 0.22;
        this.rimFlexImpulse[idx] = Math.max(0, flex - dt * 2.8);
      } else {
        rim.rotation.x = Math.PI / 2;
      }
    });

    // Calm, steady, non-blinking #FBBF24 low-opacity tint on Three-Point Arc when in 2PT Zone
    const targetOpacity = this.activeZoneHighlight === 'ARC_2PT' ? 0.38 : 0.0;
    const alpha = 1 - Math.exp(-dt * 8);
    this.currentTwoPtHighlightOpacity +=
      (targetOpacity - this.currentTwoPtHighlightOpacity) * alpha;
    this.twoPointOverlayMat.opacity = this.currentTwoPtHighlightOpacity;

    // Gentle non-blinding pulse on Rival Run arena event zone when visible
    if (this.eventZoneGroup.visible && this.eventZonePhase !== 'HIDDEN') {
      const pulse = this.eventZoneReduceFlash
        ? 0.5
        : 0.5 + 0.5 * Math.sin(elapsed * (this.eventZonePhase === 'WARNING' ? 6.5 : 3.2));
      if (this.eventZonePhase === 'WARNING') {
        this.eventZoneFillMat.opacity = 0.05 + pulse * 0.06;
        this.eventZoneRingMat.opacity = 0.28 + pulse * 0.32;
      } else {
        this.eventZoneFillMat.opacity = 0.12 + pulse * 0.08;
        this.eventZoneRingMat.opacity = 0.52 + pulse * 0.24;
      }
    }
  }

  public dispose(): void {
    this.disposableGeometries.forEach((g) => g.dispose());
    this.disposableMaterials.forEach((m) => m.dispose());
    this.disposableTextures.forEach((t) => t.dispose());
    this.disposableGeometries = [];
    this.disposableMaterials = [];
    this.disposableTextures = [];
  }
}
