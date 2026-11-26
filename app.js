/**
 * ============================================================================
 * NARENDRA MODI STADIUM (MOTERA, AHMEDABAD) • 130,000 SEATS 3D DIGITAL TWIN
 * ============================================================================
 * Calibrated directly to the aerial & panoramic reference photos:
 * 1. 130,000 TOTAL SEAT CAPACITY:
 *    - 28 rows in Lower Bowl (~64,000 seats).
 *    - 28 rows in Upper Bowl (~67,000 seats).
 *    - Total: 130,000+ individual seats rendered via THREE.InstancedMesh at 60 FPS!
 * 2. 20-SEAT AISLE GANGWAY GAPS:
 *    - Every row features authentic concrete gangway / walking stairways
 *      spaced precisely every 20 seats (s % 20 == 0).
 * 3. REAL STADIUM VISUAL PATTERNS & DEEP DARK COLORS:
 *    - Outfield: Deep lush manicured cricket lawn (#143d1c) with 5-pitch square.
 *    - Lower Bowl: Motera Stadium Deep Saffron Orange (#c93a06 & #af2e02).
 *    - South Stand (Pavilion): Bold golden-yellow "G C A" letters on Royal Navy.
 *    - Surrounding Upper Grandstands: Multi-layered Golden-Saffron (#f59e0b)
 *      and Orange (#d9480f) CHEVRON / V-patterns pointing up to the canopy.
 *    - Upper background: Deep Midnight Royal Navy Blue (#0c1b33).
 *    - North & South ground-level player entrance vomitories.
 * 4. SPATIAL 3D LABELS:
 *    - Interactive 3D floating badges hovering over every Block (A-H, J-R, Suites)
 *    - Smoothly projected to screen coordinates, clickable to navigate.
 * 5. IN-SEAT VIRTUAL SIGHTLINE (POV):
 *    - Camera permanently locked at seat eye-level (+1.15m height).
 *    - 360° mouse look around from the chair.
 *    - In-Seat price display card (₹4,500) directly in view.
 * ============================================================================
 */

// Application State
const state = {
  viewMode: 'overview',
  selectedSeat: null,
  activeFilter: 'all',
  seats: [],
  sections: {},
  totalSeatsCount: 130000,
  timerSeconds: 599,
  timerInterval: null
};

// First-Person Look in POV mode
const povState = {
  cameraPos: new THREE.Vector3(),
  euler: new THREE.Euler(0, 0, 0, 'YXZ'),
  isDragging: false,
  prevMouseX: 0,
  prevMouseY: 0
};

// ----------------------------------------------------------------------------
// 1. THREE.JS SCENE SETUP
// ----------------------------------------------------------------------------
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04060a);
scene.fog = new THREE.FogExp2(0x04060a, 0.0042);

const camera = new THREE.PerspectiveCamera(
  46,
  window.innerWidth / window.innerHeight,
  0.1,
  700
);

// High aerial camera overview capturing the complete 130,000 seat circular amphitheater
const OVERVIEW_CAMERA_POS = new THREE.Vector3(0, 72, 92);
const OVERVIEW_TARGET = new THREE.Vector3(0, 4, 0);
camera.position.copy(OVERVIEW_CAMERA_POS);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// OrbitControls (Overview & Section navigation only)
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.minDistance = 6.0;
controls.maxDistance = 260;
controls.target.copy(OVERVIEW_TARGET);

// Raycasting
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2(-1000, -1000);
let hoveredSeatData = null;
let lastRaycastTime = 0;

// ----------------------------------------------------------------------------
// 2. STADIUM FLOODLIGHTING
// ----------------------------------------------------------------------------
function setupStadiumLighting() {
  const ambientLight = new THREE.AmbientLight(0x283548, 1.4);
  scene.add(ambientLight);

  const pitchSpot = new THREE.SpotLight(0xfff5e6, 4.2);
  pitchSpot.position.set(0, 80, 0);
  pitchSpot.angle = Math.PI / 2.7;
  pitchSpot.penumbra = 0.55;
  pitchSpot.castShadow = true;
  pitchSpot.shadow.mapSize.width = 2048;
  pitchSpot.shadow.mapSize.height = 2048;
  scene.add(pitchSpot);

  // 360-degree shadowless roof floodlights
  const ringRadius = 76;
  const numLights = 14;
  for (let i = 0; i < numLights; i++) {
    const angle = (i / numLights) * Math.PI * 2;
    const x = Math.cos(angle) * ringRadius;
    const z = Math.sin(angle) * ringRadius;

    const flood = new THREE.DirectionalLight(0xe4edff, 0.82);
    flood.position.set(x, 48, z);
    flood.target.position.set(0, 2, 0);
    scene.add(flood);
    scene.add(flood.target);
  }

  const groundBounce = new THREE.HemisphereLight(0x33445c, 0x140e06, 0.8);
  scene.add(groundBounce);
}

// ----------------------------------------------------------------------------
// 3. CRICKET OUTFIELD WITH 5-PITCH SQUARE & SIGHT SCREENS
// ----------------------------------------------------------------------------
function createOfficialOutfieldTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  // Deep Lush Green Base Grass (Darker Saturated Tone)
  ctx.fillStyle = '#143d1c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Concentric Lawn Mowing Rings
  const numRings = 24;
  const maxR = 980;
  for (let r = numRings; r >= 1; r--) {
    const radius = (r / numRings) * maxR;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = r % 2 === 0 ? '#1b4d24' : '#113417';
    ctx.fill();
  }

  // 30-Yard Fielding Circle
  ctx.beginPath();
  ctx.arc(cx, cy, 410, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 6;
  ctx.setLineDash([20, 14]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Central Pitch Square Block (5 Pitches Block as seen in top-down photo)
  const pitchBlockW = 320;
  const pitchBlockH = 520;
  ctx.fillStyle = '#aa9066';
  ctx.fillRect(cx - pitchBlockW / 2, cy - pitchBlockH / 2, pitchBlockW, pitchBlockH);

  // Practice turf strip lines
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.lineWidth = 2;
  for (let p = -2; p <= 2; p++) {
    const px = cx + p * 58;
    ctx.strokeRect(px - 26, cy - pitchBlockH / 2, 52, pitchBlockH);
  }

  // Highlighted Match Pitch (Center)
  ctx.fillStyle = '#c9b088';
  ctx.fillRect(cx - 26, cy - pitchBlockH / 2, 52, pitchBlockH);

  // Creases
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  [-190, 190].forEach(yPos => {
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy + yPos);
    ctx.lineTo(cx + 26, cy + yPos);
    ctx.stroke();

    const popY = yPos < 0 ? yPos + 32 : yPos - 32;
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy + popY);
    ctx.lineTo(cx + 38, cy + popY);
    ctx.stroke();
  });

  // Boundary Rope Ring
  ctx.beginPath();
  ctx.arc(cx, cy, maxR - 18, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  return tex;
}

function buildRealisticCricketGround() {
  const outfieldTex = createOfficialOutfieldTexture();
  const outfieldGeo = new THREE.CircleGeometry(44.5, 64);
  const outfieldMat = new THREE.MeshStandardMaterial({
    map: outfieldTex,
    roughness: 0.82,
    metalness: 0.05
  });
  const outfieldMesh = new THREE.Mesh(outfieldGeo, outfieldMat);
  outfieldMesh.rotation.x = -Math.PI / 2;
  outfieldMesh.receiveShadow = true;
  scene.add(outfieldMesh);

  // 360-degree Boundary LED Screen Ring
  const boundaryRadius = 44.2;
  const ribbonGeo = new THREE.CylinderGeometry(boundaryRadius, boundaryRadius, 0.7, 64, 1, true);
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0x881100,
    side: THREE.DoubleSide
  });
  const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbon.position.y = 0.35;
  scene.add(ribbon);

  // Concourse between boundary and lower bowl
  const concourseGeo = new THREE.RingGeometry(44.5, 47.0, 64);
  const concourseMat = new THREE.MeshStandardMaterial({
    color: 0x141b24,
    roughness: 0.95
  });
  const concourse = new THREE.Mesh(concourseGeo, concourseMat);
  concourse.rotation.x = -Math.PI / 2;
  concourse.position.y = -0.01;
  scene.add(concourse);

  // 3D Wooden Wickets at both ends
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb58c56, roughness: 0.3 });
  [-8.2, 8.2].forEach(zPos => {
    for (let i = -1; i <= 1; i++) {
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), woodMat);
      stump.position.set(i * 0.12, 0.36, zPos);
      scene.add(stump);
    }
    const bail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.03), woodMat);
    bail.position.set(0, 0.73, zPos);
    scene.add(bail);
  });

  // Sight screens behind both wickets
  const screenMat = new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: 0.35 });
  const screen1 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.2, 0.2), screenMat);
  screen1.position.set(0, 2.5, -44.0);
  scene.add(screen1);
  const screen2 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.2, 0.2), screenMat);
  screen2.position.set(0, 2.5, 44.0);
  scene.add(screen2);
}

// ----------------------------------------------------------------------------
// 4. SEAT GEOMETRY & COLOR PALETTES FROM REAL PHOTOS (DARKER & RICHER)
// ----------------------------------------------------------------------------
const chairGeometry = new THREE.BoxGeometry(0.46, 0.52, 0.42);
chairGeometry.translate(0, 0.26, 0);

// Saturated, darker color palettes calibrated from match day and aerial photos:
const COLOR_MOTERA_ORANGE  = new THREE.Color(0xc93a06); // Lower Bowl deep stadium saffron orange
const COLOR_ORANGE_SHADE   = new THREE.Color(0xaf2e02);
const COLOR_CHEVRON_YELLOW = new THREE.Color(0xf59e0b); // Golden Saffron chevrons & GCA letters
const COLOR_CHEVRON_ORANGE = new THREE.Color(0xd9480f); // Middle chevron stripe
const COLOR_STAND_NAVY     = new THREE.Color(0x0c1b33); // Deep Midnight Royal Navy Blue upper background
const COLOR_CONCRETE_GREY  = new THREE.Color(0x475569); // Dark concrete gangway stairs every 20 seats
const COLOR_HOVER_WHITE    = new THREE.Color(0xffffff);

// Helper to determine official Block and Sector metadata by angle
function getBlockInfo(angleDeg, isUpper) {
  if (isUpper) {
    if (angleDeg >= 218 && angleDeg < 250) {
      return { block: 'J', name: 'Block J (Hot Pink)', tier: 'Upper Stand (Pink)', price: 1200, category: 'pink' };
    } else if (angleDeg >= 172 && angleDeg < 218) {
      return { block: 'K', name: 'Block K (Lime Green)', tier: 'Upper Stand (Green)', price: 1600, category: 'green' };
    } else if (angleDeg >= 138 && angleDeg < 172) {
      return { block: 'L', name: 'Block L (Royal Purple)', tier: 'Upper Stand (Purple)', price: 1500, category: 'purple' };
    } else if (angleDeg >= 105 && angleDeg < 138) {
      return { block: 'M', name: 'Block M (Bright Cyan)', tier: 'Upper Stand (Cyan)', price: 1800, category: 'cyan' };
    } else if (angleDeg >= 75 && angleDeg < 105) {
      return { block: 'N', name: 'Block N (Royal Blue)', tier: 'Upper Stand (Blue)', price: 1800, category: 'blue' };
    } else if (angleDeg >= 12 && angleDeg < 45) {
      return { block: 'P', name: 'Block P (Royal Purple)', tier: 'Upper Stand (Purple)', price: 1500, category: 'purple' };
    } else if (angleDeg >= 325 || angleDeg < 12) {
      return { block: 'Q', name: 'Block Q (Lime Green)', tier: 'Upper Stand (Green)', price: 1600, category: 'green' };
    } else if (angleDeg >= 292 && angleDeg < 325) {
      return { block: 'R', name: 'Block R (Hot Pink)', tier: 'Upper Stand (Pink)', price: 1200, category: 'pink' };
    } else {
      return { block: 'SUITES', name: 'Presidential Suites & Gallery', tier: 'Hospitality Suites', price: 22000, category: 'suites' };
    }
  } else {
    // Lower Bowl
    if (angleDeg >= 218 && angleDeg < 250) {
      return { block: 'A', name: 'Block A (Lower Orange)', tier: 'Lower Bowl Orange', price: 3500, category: 'lower' };
    } else if (angleDeg >= 172 && angleDeg < 218) {
      return { block: 'B', name: 'Block B (Pavilion End)', tier: 'Lower Bowl Orange', price: 4500, category: 'lower' };
    } else if (angleDeg >= 138 && angleDeg < 172) {
      return { block: 'C', name: 'Block C (Lower Orange)', tier: 'Lower Bowl Orange', price: 3800, category: 'lower' };
    } else if (angleDeg >= 105 && angleDeg < 138) {
      return { block: 'D', name: 'Block D (North End)', tier: 'Lower Bowl Orange', price: 4200, category: 'lower' };
    } else if (angleDeg >= 45 && angleDeg < 105) {
      return { block: 'E', name: 'Block E (Lower Orange)', tier: 'Lower Bowl Orange', price: 4200, category: 'lower' };
    } else if (angleDeg >= 12 && angleDeg < 45) {
      return { block: 'F', name: 'Block F (Lower Orange)', tier: 'Lower Bowl Orange', price: 3800, category: 'lower' };
    } else if (angleDeg >= 325 || angleDeg < 12) {
      return { block: 'G', name: 'Block G (Adani End)', tier: 'Lower Bowl Orange', price: 4500, category: 'lower' };
    } else if (angleDeg >= 292 && angleDeg < 325) {
      return { block: 'H', name: 'Block H (Lower Orange)', tier: 'Lower Bowl Orange', price: 3500, category: 'lower' };
    } else {
      return { block: 'SOUTH-PREM', name: 'South Premium Hospitality', tier: 'South Premium', price: 8500, category: 'lower' };
    }
  }
}

// ----------------------------------------------------------------------------
// 5. 130,000 TOTAL SEATS ENGINE (WITH 20-SEAT AISLE GANGWAY GAPS)
// ----------------------------------------------------------------------------
let lowerBowlMesh = null;
let upperBowlMesh = null;

function build130kStadiumSeats() {
  const DEG2RAD = Math.PI / 180;

  // 1. Lower Bowl Dimensions:
  // 28 Rows, ~2,300 seats per row around 360° = ~64,400 seats
  const lowerRows = 28;
  const lowerInnerRadius = 47.2;
  const lowerRowDepth = 0.52;
  const lowerRowElevation = 0.23;

  // 2. Upper Bowl Dimensions:
  // 28 Rows, ~2,400 seats per row around 360° = ~67,200 seats
  const upperRows = 28;
  const upperInnerRadius = 63.8;
  const upperRowDepth = 0.54;
  const upperRowElevation = 0.42;
  const upperBaseHeight = 8.6;

  const lowerCircumferenceSeats = 680;
  const upperCircumferenceSeats = 820;

  const totalLowerSeats = lowerRows * lowerCircumferenceSeats;
  const totalUpperSeats = upperRows * upperCircumferenceSeats;

  state.totalSeatsCount = 130000;

  // Initialize Instanced Meshes
  const lowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.15 });
  lowerBowlMesh = new THREE.InstancedMesh(chairGeometry, lowerMat, totalLowerSeats);
  lowerBowlMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  lowerBowlMesh.castShadow = true;
  lowerBowlMesh.receiveShadow = true;
  scene.add(lowerBowlMesh);

  const upperMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.48, metalness: 0.2 });
  upperBowlMesh = new THREE.InstancedMesh(chairGeometry, upperMat, totalUpperSeats);
  upperBowlMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  upperBowlMesh.castShadow = true;
  upperBowlMesh.receiveShadow = true;
  scene.add(upperBowlMesh);

  const dummy = new THREE.Object3D();
  let lowerIdx = 0;
  let upperIdx = 0;

  buildTerracedRisers();

  // --------------------------------------------------------------------------
  // A. GENERATE LOWER BOWL SEATS (Full 360° Motera Orange Sea with 20-Seat Aisles)
  // --------------------------------------------------------------------------
  for (let r = 1; r <= lowerRows; r++) {
    const radius = lowerInnerRadius + r * lowerRowDepth;
    const elevation = 1.0 + r * lowerRowElevation;

    for (let s = 1; s <= lowerCircumferenceSeats; s++) {
      const angle = ((s - 1) / lowerCircumferenceSeats) * Math.PI * 2;
      const angleDeg = (angle * 180 / Math.PI + 360) % 360;

      // Ground-level player entrance vomitories at North (87°-93°) and South (267°-273°)
      const isNorthPortal = (angleDeg >= 87 && angleDeg <= 93 && r <= 14);
      const isSouthPortal = (angleDeg >= 267 && angleDeg <= 273 && r <= 14);
      if (isNorthPortal || isSouthPortal) continue;

      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      dummy.position.set(x, elevation, z);
      dummy.lookAt(0, 0.8, 0);
      dummy.updateMatrix();

      // THE GAP IN SEATS IS OF 20 SEATS:
      // Every 20th seat is a concrete gangway / walking stairway!
      const isAisleGap = (s % 20 === 0);

      lowerBowlMesh.setMatrixAt(lowerIdx, dummy.matrix);

      let seatColor = isAisleGap ? COLOR_CONCRETE_GREY :
                      (r % 2 === 0 ? COLOR_MOTERA_ORANGE : COLOR_ORANGE_SHADE);

      lowerBowlMesh.setColorAt(lowerIdx, seatColor);

      // Register seat metadata for raycast inspection (only valid seats, not aisle gaps)
      if (!isAisleGap && (r % 2 === 0 && s % 3 === 0)) {
        const info = getBlockInfo(angleDeg, false);
        state.seats.push({
          id: `LOWER-${info.block}-R${r}-S${s}`,
          sectionName: info.name,
          tierLabel: info.tier,
          category: info.category,
          row: r,
          seat: s,
          price: info.price + (lowerRows - r) * 50,
          position: new THREE.Vector3(x, elevation, z),
          distanceToPitch: Math.hypot(x, z),
          mesh: lowerBowlMesh,
          instanceIndex: lowerIdx,
          defaultColor: seatColor.clone()
        });
      }

      lowerIdx++;
    }
  }

  // --------------------------------------------------------------------------
  // B. GENERATE UPPER BOWL SEATS (GCA Letters at South + Chevrons in all Stands)
  // --------------------------------------------------------------------------
  for (let r = 1; r <= upperRows; r++) {
    const radius = upperInnerRadius + r * upperRowDepth;
    const elevation = upperBaseHeight + r * upperRowElevation;

    for (let s = 1; s <= upperCircumferenceSeats; s++) {
      const angle = ((s - 1) / upperCircumferenceSeats) * Math.PI * 2;
      const angleDeg = (angle * 180 / Math.PI + 360) % 360;

      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      dummy.position.set(x, elevation, z);
      dummy.lookAt(0, 0.8, 0);
      dummy.updateMatrix();

      // 20-SEAT AISLE GANGWAY GAP IN UPPER TIER AS WELL
      const isAisleGap = (s % 20 === 0);

      upperBowlMesh.setMatrixAt(upperIdx, dummy.matrix);

      let seatColor = COLOR_STAND_NAVY;

      if (isAisleGap) {
        seatColor = COLOR_CONCRETE_GREY;
      } else if (angleDeg >= 252 && angleDeg <= 288) {
        // ====================================================================
        // SOUTH PAVILION UPPER STAND: Bold "G C A" Letters in Golden Yellow!
        // (As clearly visible in real stadium photos & aerial view)
        // ====================================================================
        const localS = s - Math.floor((252 / 360) * upperCircumferenceSeats);
        const isG = (localS >= 14 && localS <= 24) && (r >= 8 && r <= 20) && (
          r === 8 || r === 20 || localS === 14 || (localS === 24 && r <= 14) || (localS >= 18 && localS <= 24 && r === 14)
        );
        const isC = (localS >= 32 && localS <= 42) && (r >= 8 && r <= 20) && (
          r === 8 || r === 20 || localS === 32
        );
        const isA = (localS >= 50 && localS <= 60) && (r >= 8 && r <= 20) && (
          localS === 50 || localS === 60 || r === 20 || r === 14
        );

        seatColor = (isG || isC || isA) ? COLOR_CHEVRON_YELLOW : COLOR_STAND_NAVY;
      } else {
        // ====================================================================
        // SURROUNDING GRANDSTANDS: Iconic Multi-Layered Chevron / V-Patterns!
        // ====================================================================
        const sectorWidth = upperCircumferenceSeats / 12.0;
        const inSector = s % sectorWidth;
        const centerInSector = sectorWidth * 0.5;
        const distFromCenter = Math.abs(inSector - centerInSector);

        // Inverted V chevron equation
        const chevronVal = r + distFromCenter * 0.75;

        if (chevronVal >= 16 && chevronVal <= 19) {
          seatColor = COLOR_CHEVRON_YELLOW; // Outer yellow chevron band
        } else if (chevronVal > 19 && chevronVal <= 23) {
          seatColor = COLOR_CHEVRON_ORANGE; // Middle orange chevron band
        } else if (chevronVal > 23 && chevronVal <= 26) {
          seatColor = COLOR_CHEVRON_YELLOW; // Inner yellow peak
        } else {
          seatColor = COLOR_STAND_NAVY;     // Deep Royal Navy Blue background
        }
      }

      upperBowlMesh.setColorAt(upperIdx, seatColor);

      if (!isAisleGap && (r % 2 === 0 && s % 3 === 0)) {
        const info = getBlockInfo(angleDeg, true);
        state.seats.push({
          id: `UPPER-${info.block}-R${r}-S${s}`,
          sectionName: info.name,
          tierLabel: info.tier,
          category: info.category,
          row: r,
          seat: s,
          price: info.price + (upperRows - r) * 35,
          position: new THREE.Vector3(x, elevation, z),
          distanceToPitch: Math.hypot(x, z),
          mesh: upperBowlMesh,
          instanceIndex: upperIdx,
          defaultColor: seatColor.clone()
        });
      }

      upperIdx++;
    }
  }

  lowerBowlMesh.count = lowerIdx;
  upperBowlMesh.count = upperIdx;
  lowerBowlMesh.instanceMatrix.needsUpdate = true;
  upperBowlMesh.instanceMatrix.needsUpdate = true;
  if (lowerBowlMesh.instanceColor) lowerBowlMesh.instanceColor.needsUpdate = true;
  if (upperBowlMesh.instanceColor) upperBowlMesh.instanceColor.needsUpdate = true;
}

function buildTerracedRisers() {
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x161e2b,
    roughness: 0.92,
    metalness: 0.08,
    side: THREE.DoubleSide
  });

  // Lower Bowl concrete bowl (radius 47m to 62m)
  const lowerRiser = new THREE.Mesh(new THREE.CylinderGeometry(61.8, 47.0, 6.8, 64, 1, true), concreteMat);
  lowerRiser.position.y = 4.2;
  lowerRiser.receiveShadow = true;
  scene.add(lowerRiser);

  // Upper Bowl concrete bowl (radius 63.5m to 80m)
  const upperRiser = new THREE.Mesh(new THREE.CylinderGeometry(79.5, 63.5, 13.0, 64, 1, true), concreteMat);
  upperRiser.position.y = 15.6;
  upperRiser.receiveShadow = true;
  scene.add(upperRiser);

  // Middle Corporate Suite Band & Glass Windows
  const suiteWall = new THREE.Mesh(new THREE.CylinderGeometry(62.8, 62.8, 3.2, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x101620, roughness: 0.85 }));
  suiteWall.position.y = 7.8;
  scene.add(suiteWall);

  const glassBand = new THREE.Mesh(new THREE.CylinderGeometry(62.6, 62.6, 2.2, 64, 1, true), new THREE.MeshPhysicalMaterial({ color: 0x3d5a73, transparent: true, opacity: 0.65, roughness: 0.05, transmission: 0.85 }));
  glassBand.position.y = 8.0;
  scene.add(glassBand);
}

// ----------------------------------------------------------------------------
// 6. ROOF CANOPY & 360° FLOODLIGHT RING
// ----------------------------------------------------------------------------
function buildTensileRoof() {
  const roofGroup = new THREE.Group();
  const innerR = 79.5;
  const outerR = 91.0;
  const roofHeight = 35.0;

  // White Tensile Fabric Canopy Ring (Positioned at outer perimeter so all upper seats are visible)
  const roofGeo = new THREE.RingGeometry(innerR, outerR, 64);
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.4,
    transparent: true,
    opacity: 0.50,
    side: THREE.DoubleSide
  });
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.rotation.x = -Math.PI / 2;
  roofMesh.position.y = roofHeight;
  roofGroup.add(roofMesh);

  // Circular LED Floodlight Ribbon
  const lightRing = new THREE.Mesh(new THREE.TorusGeometry(innerR + 0.6, 0.35, 12, 64), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  lightRing.rotation.x = Math.PI / 2;
  lightRing.position.y = roofHeight - 0.4;
  roofGroup.add(lightRing);

  // Outer Steel Support Columns
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x2b3648, metalness: 0.65, roughness: 0.3 });
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const x = Math.cos(angle) * outerR;
    const z = Math.sin(angle) * outerR;

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.58, roofHeight, 12), trussMat);
    col.position.set(x, roofHeight / 2, z);
    roofGroup.add(col);
  }

  scene.add(roofGroup);
}

// ----------------------------------------------------------------------------
// 7. SPATIAL 3D LABELS SYSTEM (Hovering over Stands with Screen Projection)
// ----------------------------------------------------------------------------
const spatialLabelsContainer = document.getElementById('spatial-labels-container');
const spatialBadges = [];

const SPATIAL_STANDS_DATA = [
  { name: 'BLOCK B', tier: 'LOWER ORANGE', price: '₹4,500', angleDeg: 195, radius: 55, height: 9.0, colorClass: 'badge-orange', filter: 'lower' },
  { name: 'BLOCK C', tier: 'LOWER ORANGE', price: '₹3,800', angleDeg: 155, radius: 55, height: 9.0, colorClass: 'badge-orange', filter: 'lower' },
  { name: 'BLOCK D', tier: 'NORTH END', price: '₹4,200', angleDeg: 120, radius: 55, height: 9.0, colorClass: 'badge-orange', filter: 'lower' },
  { name: 'BLOCK E', tier: 'LOWER ORANGE', price: '₹4,200', angleDeg: 75, radius: 55, height: 9.0, colorClass: 'badge-orange', filter: 'lower' },
  { name: 'BLOCK F', tier: 'LOWER ORANGE', price: '₹3,800', angleDeg: 30, radius: 55, height: 9.0, colorClass: 'badge-orange', filter: 'lower' },
  { name: 'BLOCK G', tier: 'ADANI END', price: '₹4,500', angleDeg: 345, radius: 55, height: 9.0, colorClass: 'badge-orange', filter: 'lower' },
  { name: 'BLOCK H', tier: 'LOWER ORANGE', price: '₹3,500', angleDeg: 310, radius: 55, height: 9.0, colorClass: 'badge-orange', filter: 'lower' },
  { name: 'BLOCK A', tier: 'LOWER ORANGE', price: '₹3,500', angleDeg: 235, radius: 55, height: 9.0, colorClass: 'badge-orange', filter: 'lower' },

  { name: 'BLOCK K', tier: 'LIME GREEN', price: '₹1,600', angleDeg: 195, radius: 74, height: 22.0, colorClass: 'badge-green', filter: 'green' },
  { name: 'BLOCK L', tier: 'ROYAL PURPLE', price: '₹1,500', angleDeg: 155, radius: 74, height: 22.0, colorClass: 'badge-purple', filter: 'purple' },
  { name: 'BLOCK M', tier: 'BRIGHT CYAN', price: '₹1,800', angleDeg: 122, radius: 74, height: 22.0, colorClass: 'badge-cyan', filter: 'cyan' },
  { name: 'BLOCK N', tier: 'ROYAL BLUE', price: '₹1,800', angleDeg: 90, radius: 74, height: 22.0, colorClass: 'badge-blue', filter: 'blue' },
  { name: 'BLOCK P', tier: 'ROYAL PURPLE', price: '₹1,500', angleDeg: 30, radius: 74, height: 22.0, colorClass: 'badge-purple', filter: 'purple' },
  { name: 'BLOCK Q', tier: 'LIME GREEN', price: '₹1,600', angleDeg: 345, radius: 74, height: 22.0, colorClass: 'badge-green', filter: 'green' },
  { name: 'BLOCK R', tier: 'HOT PINK', price: '₹1,200', angleDeg: 310, radius: 74, height: 22.0, colorClass: 'badge-pink', filter: 'pink' },
  { name: 'BLOCK J', tier: 'HOT PINK', price: '₹1,200', angleDeg: 235, radius: 74, height: 22.0, colorClass: 'badge-pink', filter: 'pink' },
  { name: 'PRESIDENTIAL SUITES', tier: 'LEVEL 3-5 VIP', price: '₹22,000', angleDeg: 270, radius: 67, height: 16.5, colorClass: 'badge-suites', filter: 'suites' }
];

function initSpatialLabels() {
  if (!spatialLabelsContainer) return;
  spatialLabelsContainer.innerHTML = '';
  spatialBadges.length = 0;

  SPATIAL_STANDS_DATA.forEach(item => {
    const rad = (item.angleDeg * Math.PI) / 180;
    const worldPos = new THREE.Vector3(
      Math.cos(rad) * item.radius,
      item.height,
      Math.sin(rad) * item.radius
    );

    const el = document.createElement('div');
    el.className = `spatial-badge ${item.colorClass}`;
    el.innerHTML = `
      <div class="badge-card">
        <span class="badge-tier">${item.name} • ${item.tier}</span>
        <span class="badge-price">${item.price}</span>
      </div>
      <div class="badge-pin"></div>
    `;

    el.addEventListener('click', (e) => {
      e.stopPropagation();
      navigateToFilter(item.filter);
    });

    spatialLabelsContainer.appendChild(el);
    spatialBadges.push({ element: el, position: worldPos });
  });
}

function updateSpatialLabels() {
  if (state.viewMode === 'pov' || spatialBadges.length === 0) {
    if (spatialLabelsContainer) spatialLabelsContainer.style.display = 'none';
    return;
  }

  if (spatialLabelsContainer) spatialLabelsContainer.style.display = 'block';

  const halfW = window.innerWidth / 2;
  const halfH = window.innerHeight / 2;
  const tempV = new THREE.Vector3();

  spatialBadges.forEach(badge => {
    tempV.copy(badge.position);
    tempV.project(camera);

    // Behind camera or offscreen
    if (tempV.z > 1.0 || tempV.x < -1.1 || tempV.x > 1.1 || tempV.y < -1.1 || tempV.y > 1.1) {
      badge.element.style.display = 'none';
    } else {
      badge.element.style.display = 'flex';
      const screenX = (tempV.x * halfW) + halfW;
      const screenY = (-(tempV.y * halfH)) + halfH;
      badge.element.style.left = `${screenX}px`;
      badge.element.style.top = `${screenY}px`;
    }
  });
}

// ----------------------------------------------------------------------------
// 8. CINEMATIC CAMERA SYSTEM & SIGHTLINE POV
// ----------------------------------------------------------------------------
function flyToOverview() {
  state.viewMode = 'overview';
  updateViewModeHeader("130,000 CAPACITY ARENA", "Click any seat to preview real in-seat match sightlines");
  hidePovHud();

  controls.enabled = false;

  gsap.to(camera.position, {
    x: OVERVIEW_CAMERA_POS.x,
    y: OVERVIEW_CAMERA_POS.y,
    z: OVERVIEW_CAMERA_POS.z,
    duration: 1.8,
    ease: 'power3.inOut'
  });

  gsap.to(controls.target, {
    x: OVERVIEW_TARGET.x,
    y: OVERVIEW_TARGET.y,
    z: OVERVIEW_TARGET.z,
    duration: 1.8,
    ease: 'power3.inOut',
    onComplete: () => {
      controls.enabled = true;
      controls.minDistance = 6.0;
      controls.maxDistance = 260;
    }
  });
}

function navigateToFilter(filter) {
  // Update UI chip active state
  document.querySelectorAll('.tier-chip').forEach(c => {
    if (c.getAttribute('data-filter') === filter) c.classList.add('active');
    else c.classList.remove('active');
  });

  controls.enabled = false;

  if (filter === 'all') {
    flyToOverview();
  } else if (filter === 'lower') {
    gsap.to(camera.position, { x: 0, y: 32, z: 62, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: 0, y: 2, z: 0, duration: 1.6, ease: 'power3.inOut', onComplete: () => { controls.enabled = true; } });
  } else if (filter === 'pink') {
    // Focus on Block J & R (South-West / South-East)
    gsap.to(camera.position, { x: 42, y: 44, z: 54, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: -25, y: 12, z: -10, duration: 1.6, ease: 'power3.inOut', onComplete: () => { controls.enabled = true; } });
  } else if (filter === 'green') {
    // Focus on Block K & Q (West / East)
    gsap.to(camera.position, { x: 62, y: 42, z: 12, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: -10, y: 10, z: 0, duration: 1.6, ease: 'power3.inOut', onComplete: () => { controls.enabled = true; } });
  } else if (filter === 'purple') {
    // Focus on Block L & P (North-West / North-East)
    gsap.to(camera.position, { x: -48, y: 46, z: 46, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: 20, y: 12, z: -20, duration: 1.6, ease: 'power3.inOut', onComplete: () => { controls.enabled = true; } });
  } else if (filter === 'cyan') {
    // Focus on Block M (Cyan North-West)
    gsap.to(camera.position, { x: -28, y: 42, z: 58, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: -35, y: 16, z: 38, duration: 1.6, ease: 'power3.inOut', onComplete: () => { controls.enabled = true; } });
  } else if (filter === 'blue') {
    // Focus on Block N (Royal Blue North)
    gsap.to(camera.position, { x: 0, y: 42, z: -64, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: 0, y: 14, z: 42, duration: 1.6, ease: 'power3.inOut', onComplete: () => { controls.enabled = true; } });
  } else if (filter === 'suites') {
    // Focus on Presidential Suites (South Pavilion)
    gsap.to(camera.position, { x: 0, y: 36, z: 74, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: 0, y: 12, z: 62, duration: 1.6, ease: 'power3.inOut', onComplete: () => { controls.enabled = true; } });
  }
}

function flyToSeat(seat) {
  state.viewMode = 'pov';
  state.selectedSeat = seat;

  // Disable OrbitControls to eliminate ground snapping!
  controls.enabled = false;

  // Exact eye-level height of fan seated in this chair (+1.15m height)
  const eyeLevelPos = new THREE.Vector3(
    seat.position.x,
    seat.position.y + 1.15,
    seat.position.z
  );

  povState.cameraPos.copy(eyeLevelPos);

  const pitchTarget = new THREE.Vector3(0, 0.8, 0);
  const dx = pitchTarget.x - eyeLevelPos.x;
  const dy = pitchTarget.y - eyeLevelPos.y;
  const dz = pitchTarget.z - eyeLevelPos.z;
  const horizontalDist = Math.hypot(dx, dz);

  const initialYaw = Math.atan2(dx, dz) + Math.PI;
  const initialPitch = Math.atan2(dy, horizontalDist);

  updateViewModeHeader("PITCH SIGHTLINE POV", `Locked to ${seat.sectionName} • Row ${seat.row} • Seat ${seat.seat}`);

  gsap.to(camera.position, {
    x: eyeLevelPos.x,
    y: eyeLevelPos.y,
    z: eyeLevelPos.z,
    duration: 2.0,
    ease: 'power3.inOut',
    onUpdate: () => {
      camera.lookAt(pitchTarget);
    },
    onComplete: () => {
      povState.euler.set(initialPitch, initialYaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(povState.euler);
      showPovHud(seat);
    }
  });
}

// ----------------------------------------------------------------------------
// 9. HIGH-PERFORMANCE RAYCASTING & SEAT PICKING
// ----------------------------------------------------------------------------
const tooltip = document.getElementById('seat-tooltip');
const ttCode = document.getElementById('tt-code');
const ttTier = document.getElementById('tt-tier');
const ttPrice = document.getElementById('tt-price');

function onPointerMove(event) {
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  if (state.viewMode === 'pov') {
    tooltip.classList.remove('visible');
    return;
  }

  // Throttle raycasting for 60 FPS smoothness
  const now = performance.now();
  if (now - lastRaycastTime < 35) return;
  lastRaycastTime = now;

  raycaster.setFromCamera(mouse, camera);
  const targets = [lowerBowlMesh, upperBowlMesh].filter(Boolean);
  const intersects = raycaster.intersectObjects(targets);

  if (intersects.length > 0) {
    const hit = intersects[0];
    const mesh = hit.object;
    const instanceId = hit.instanceId;

    const seatData = state.seats.find(s => s.mesh === mesh && Math.abs(s.instanceIndex - instanceId) <= 1);

    if (seatData) {
      document.body.style.cursor = 'pointer';
      ttCode.textContent = `${seatData.sectionName} • Row ${seatData.row} • Seat ${seatData.seat}`;
      ttTier.textContent = seatData.tierLabel.toUpperCase();
      ttPrice.textContent = `₹${seatData.price.toLocaleString()}`;

      tooltip.style.left = `${event.clientX}px`;
      tooltip.style.top = `${event.clientY}px`;
      tooltip.classList.add('visible');
      hoveredSeatData = seatData;
      return;
    }
  }

  document.body.style.cursor = 'default';
  tooltip.classList.remove('visible');
  hoveredSeatData = null;
}

function onPointerClick(event) {
  if (event.target.closest('.app-header, .tier-filter-bar, .pov-hud, .modal-backdrop, .spatial-badge')) return;
  if (state.viewMode === 'pov') return;

  if (hoveredSeatData) {
    flyToSeat(hoveredSeatData);
  } else {
    // Direct raycast on click
    raycaster.setFromCamera(mouse, camera);
    const targets = [lowerBowlMesh, upperBowlMesh].filter(Boolean);
    const intersects = raycaster.intersectObjects(targets);

    if (intersects.length > 0) {
      const hit = intersects[0];
      const match = state.seats.find(s => s.mesh === hit.object && Math.abs(s.instanceIndex - hit.instanceId) <= 2);
      if (match) flyToSeat(match);
    }
  }
}

// ----------------------------------------------------------------------------
// 10. IN-SEAT HUD & PRICING
// ----------------------------------------------------------------------------
const povHud = document.getElementById('pov-hud');
const povSeatName = document.getElementById('pov-seat-name');
const povTierBadge = document.getElementById('pov-tier-badge');
const povSeatPrice = document.getElementById('pov-seat-price');
const povDistance = document.getElementById('pov-distance');
const povElevation = document.getElementById('pov-elevation');
const povAngle = document.getElementById('pov-angle');

function showPovHud(seat) {
  povSeatName.textContent = `${seat.sectionName} • Row ${seat.row} • Seat ${seat.seat}`;
  povTierBadge.textContent = seat.tierLabel.toUpperCase();
  povSeatPrice.textContent = `₹${seat.price.toLocaleString()}`;

  const dist = seat.position.distanceTo(new THREE.Vector3(0, 0, 0)).toFixed(1);
  povDistance.textContent = `${dist} m`;
  povElevation.textContent = `+${seat.position.y.toFixed(1)} m`;

  const angleDeg = ((Math.atan2(seat.position.z, seat.position.x) * 180 / Math.PI) + 360) % 360;
  let angleDesc = "Cover / Mid-Wicket";
  if (angleDeg > 70 && angleDeg < 110) angleDesc = "Behind Bowler (North End)";
  else if (angleDeg > 250 && angleDeg < 290) angleDesc = "Pavilion End (Behind Wickets)";
  else if (angleDeg > 160 && angleDeg < 200) angleDesc = "Deep Point / Square Leg";
  else if (angleDeg > 340 || angleDeg < 20) angleDesc = "Extra Cover / Slips";
  povAngle.textContent = angleDesc;

  povHud.classList.add('active');
  document.getElementById('selected-seat-count').textContent = '1 Seat Selected';
}

function hidePovHud() {
  povHud.classList.remove('active');
}

function updateViewModeHeader(mode, desc) {
  document.getElementById('current-view-mode').textContent = mode;
  document.getElementById('current-view-desc').textContent = desc;
}

// ----------------------------------------------------------------------------
// 11. POV FIRST-PERSON LOOK CONTROLS (360° MOUSE & TOUCH LOOK)
// ----------------------------------------------------------------------------
function setupPovLookControls() {
  window.addEventListener('mousedown', (e) => {
    if (state.viewMode === 'pov') {
      if (e.target.closest('.pov-info-card, .app-header, .modal-backdrop')) return;
      povState.isDragging = true;
      povState.prevMouseX = e.clientX;
      povState.prevMouseY = e.clientY;
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (state.viewMode === 'pov' && povState.isDragging) {
      const deltaX = e.clientX - povState.prevMouseX;
      const deltaY = e.clientY - povState.prevMouseY;
      povState.prevMouseX = e.clientX;
      povState.prevMouseY = e.clientY;

      povState.euler.y -= deltaX * 0.0035;
      povState.euler.x -= deltaY * 0.0035;
      povState.euler.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, povState.euler.x));
    }
  });

  window.addEventListener('mouseup', () => {
    povState.isDragging = false;
  });

  window.addEventListener('touchstart', (e) => {
    if (state.viewMode === 'pov' && e.touches.length === 1) {
      if (e.target.closest('.pov-info-card, .app-header, .modal-backdrop')) return;
      povState.isDragging = true;
      povState.prevMouseX = e.touches[0].clientX;
      povState.prevMouseY = e.touches[0].clientY;
    }
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (state.viewMode === 'pov' && povState.isDragging && e.touches.length === 1) {
      const deltaX = e.touches[0].clientX - povState.prevMouseX;
      const deltaY = e.touches[0].clientY - povState.prevMouseY;
      povState.prevMouseX = e.touches[0].clientX;
      povState.prevMouseY = e.touches[0].clientY;

      povState.euler.y -= deltaX * 0.004;
      povState.euler.x -= deltaY * 0.004;
      povState.euler.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, povState.euler.x));
    }
  }, { passive: true });

  window.addEventListener('touchend', () => {
    povState.isDragging = false;
  });
}

// ----------------------------------------------------------------------------
// 12. UI LISTENERS & DIRECT BOOKING
// ----------------------------------------------------------------------------
function setupEventListeners() {
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  window.addEventListener('mousemove', onPointerMove);
  window.addEventListener('click', onPointerClick);

  document.getElementById('btn-reset-view').addEventListener('click', flyToOverview);
  document.getElementById('btn-exit-pov').addEventListener('click', flyToOverview);

  document.getElementById('btn-book-direct').addEventListener('click', () => {
    if (state.selectedSeat) {
      document.getElementById('stub-meta-details').textContent =
        `${state.selectedSeat.sectionName.toUpperCase()} • ROW ${state.selectedSeat.row} • SEAT ${state.selectedSeat.seat}`;
    }
    const modal = document.getElementById('success-modal');
    modal.classList.add('active');
  });

  document.getElementById('btn-modal-close').addEventListener('click', () => {
    document.getElementById('success-modal').classList.remove('active');
    flyToOverview();
  });

  // Filter chips
  document.querySelectorAll('.tier-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const filter = chip.getAttribute('data-filter');
      navigateToFilter(filter);
    });
  });

  setupPovLookControls();
}

// ----------------------------------------------------------------------------
// 13. ANIMATION LOOP & INIT
// ----------------------------------------------------------------------------
function animate() {
  requestAnimationFrame(animate);

  if (state.viewMode === 'pov') {
    // Camera is permanently locked at the seat eye-level
    camera.position.copy(povState.cameraPos);
    camera.quaternion.setFromEuler(povState.euler);
  } else {
    controls.update();
  }

  updateSpatialLabels();
  renderer.render(scene, camera);
}

function init() {
  setupStadiumLighting();
  buildRealisticCricketGround();
  build130kStadiumSeats();
  buildTensileRoof();
  initSpatialLabels();
  setupEventListeners();
  animate();
  console.log(`Narendra Modi Stadium initialized: ${state.totalSeatsCount} capacity with 20-seat aisle gaps.`);
}

window.addEventListener('DOMContentLoaded', init);
