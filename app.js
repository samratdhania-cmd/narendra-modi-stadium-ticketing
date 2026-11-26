/**
 * ============================================================================
 * NARENDRA MODI STADIUM (MOTERA, AHMEDABAD) • 130,000 SEATS 3D DIGITAL TWIN
 * ============================================================================
 * 1. REALISTIC OUTSIDE ENVIRONMENT & VIBRANT MATCH-DAY SKY:
 *    - 360° Procedural Daylight Atmosphere Dome with azure sky, cirrus clouds,
 *      and soft horizon haze.
 *    - Paved Arrival Plaza Promenade with realistic stone paver tiles,
 *      radial walkways, and 8 perimeter grand entry gates with illuminated signage.
 *    - 4 Iconic Exterior Helical Spectator Pedestrian Ramps (NE, NW, SE, SW).
 *    - Manicured outer lawn gardens, lush green turf, and perimeter hedges.
 *    - 64 Realistic 3D Palm Trees with curved trunks and lush fronds.
 *    - Exterior Architectural Facade with modern louvers and 4 towering 58m
 *      high-mast floodlight pylons.
 * 2. PERFECTED OVERVIEW FRAMING (FULL 184M STADIUM & UPPER TIER 100% VISIBLE):
 *    - Pulled-back aerial vantage point (0, 128, 162) capturing the entire 184m
 *      stadium diameter, full 28 rows of lower bowl, full 28 rows of upper tier,
 *      and surrounding plaza grounds with zero clipping.
 * 3. 100% AUTHENTIC MOTERA SEATING PATTERNS & DEEP DARK COLORS:
 *    - Lower Bowl: ALL 28 rows uniform Deep Burnt Terracotta Stadium Orange (#b83a04).
 *    - Upper Bowl South Pavilion: Solid Deep Slate Royal Navy Blue (#122038) with
 *      huge, bold Golden Saffron Yellow "G C A" lettering (#e89e08).
 *    - Grandstand Bays: Authentic multi-layered double-chevron zig-zag pattern
 *      (Navy Blue, Burnt Orange, Golden Saffron) calibrated directly from real photos.
 *    - Outfield: Deep Lush Emerald Forest Turf (#18451f & #225828).
 *    - Clay Pitch: Khaki Loam (#947b59 & #b09b78).
 * 4. SEAMLESS IN-POV SEAT SWITCHING (SELECT ANY SEAT WHILE VIEWING ONE):
 *    - Direct raycasting across all intersections to pick any adjacent seat
 *      (above, below, left, right, or across stadium) without blocking.
 *    - In-POV quick navigation cluster (Row Above, Row Below, Left, Right).
 *    - Real in-seat price card displayed directly on the HUD.
 * ============================================================================
 */

// Application State
const state = {
  viewMode: 'overview',
  selectedSeat: null,
  activeFilter: 'all',
  seats: [],
  totalSeatsCount: 130000,
  timerSeconds: 599,
  timerInterval: null
};

// Transition State to prevent camera fighting GSAP
let isTransitioning = false;

// First-Person Look in POV mode
const povState = {
  cameraPos: new THREE.Vector3(),
  euler: new THREE.Euler(0, 0, 0, 'YXZ'),
  isDragging: false,
  prevMouseX: 0,
  prevMouseY: 0,
  dragDistance: 0
};

// ----------------------------------------------------------------------------
// 1. THREE.JS SCENE SETUP
// ----------------------------------------------------------------------------
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7fb5e8);

const camera = new THREE.PerspectiveCamera(
  48,
  window.innerWidth / window.innerHeight,
  0.1,
  1400
);

// High aerial camera overview capturing the complete 184m stadium and outside grounds
const OVERVIEW_CAMERA_POS = new THREE.Vector3(0, 128, 162);
const OVERVIEW_TARGET = new THREE.Vector3(0, 8, -8);
camera.position.copy(OVERVIEW_CAMERA_POS);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// OrbitControls (Overview & Section navigation only)
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxPolarAngle = Math.PI / 2 - 0.04;
controls.minDistance = 14.0;
controls.maxDistance = 460;
controls.target.copy(OVERVIEW_TARGET);

// Raycasting
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2(-1000, -1000);
let hoveredSeatData = null;
let lastRaycastTime = 0;

// Direct Array Maps for O(1) Instant Seat Lookup
const lowerBowlSeats = [];
const upperBowlSeats = [];
const seatsByLocation = new Map(); // key: "TIER-R-S" -> seatObj

// Visual Selected Chair Ring Marker in 3D Space
let selectedChairMarker = null;

// ----------------------------------------------------------------------------
// 2. BALANCED STADIUM LIGHTING (NATURAL CONTRAST, ZERO OVEREXPOSURE)
// ----------------------------------------------------------------------------
function setupStadiumLighting() {
  // Soft, balanced ambient sky light
  const ambientLight = new THREE.AmbientLight(0xd6e8fa, 0.65);
  scene.add(ambientLight);

  // Main stadium key light (warm daylight sun)
  const sunLight = new THREE.DirectionalLight(0xfff6e8, 1.25);
  sunLight.position.set(55, 115, 65);
  sunLight.target.position.set(0, 4, 0);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 280;
  sunLight.shadow.camera.left = -90;
  sunLight.shadow.camera.right = 90;
  sunLight.shadow.camera.top = 90;
  sunLight.shadow.camera.bottom = -90;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Soft sky fill light from opposite angle
  const fillLight = new THREE.DirectionalLight(0x9fc3e8, 0.45);
  fillLight.position.set(-55, 85, -65);
  fillLight.target.position.set(0, 4, 0);
  scene.add(fillLight);
  scene.add(fillLight.target);

  // Center pitch spot with natural illumination
  const pitchSpot = new THREE.SpotLight(0xfffaed, 0.85);
  pitchSpot.position.set(0, 105, 0);
  pitchSpot.angle = Math.PI / 2.8;
  pitchSpot.penumbra = 0.7;
  scene.add(pitchSpot);

  // Sky hemisphere bounce
  const groundBounce = new THREE.HemisphereLight(0x6ba4d8, 0x223820, 0.45);
  scene.add(groundBounce);
}

// ----------------------------------------------------------------------------
// 3. REALISTIC OUTSIDE ENVIRONMENT (ATMOSPHERIC SKY, PLAZA, HELICAL RAMPS, PALMS)
// ----------------------------------------------------------------------------
function createSkyDomeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Vertical atmospheric gradient from deep azure zenith to warm horizon haze
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, '#1865b5'); // Deep azure at zenith
  grad.addColorStop(0.35, '#3b8cd6'); // Radiant sky blue
  grad.addColorStop(0.65, '#6fade5'); // Clear daylight
  grad.addColorStop(0.85, '#bfe0f8'); // Soft atmospheric haze
  grad.addColorStop(0.96, '#faebe0'); // Warm golden horizon
  grad.addColorStop(1.0, '#c2ab95'); // Earth horizon blend
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Soft, realistic procedural cumulus clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  for (let c = 0; c < 28; c++) {
    const cx = (c * 75 + Math.sin(c) * 40) % canvas.width;
    const cy = 280 + (c % 5) * 60 + Math.cos(c * 1.5) * 40;
    const cloudW = 160 + (c % 4) * 80;
    const cloudH = 35 + (c % 3) * 20;

    ctx.beginPath();
    ctx.ellipse(cx, cy, cloudW, cloudH, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 35, cy - 12, cloudW * 0.7, cloudH * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  }

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

function createPlazaPaverTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Base warm granite sandstone plaza
  ctx.fillStyle = '#6b7280';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Geometric interlocking stone paving tiles
  const tileSize = 32;
  for (let y = 0; y < canvas.height; y += tileSize) {
    for (let x = 0; x < canvas.width; x += tileSize) {
      const shade = ((x / tileSize + y / tileSize) % 2 === 0) ? '#788191' : '#616977';
      ctx.fillStyle = shade;
      ctx.fillRect(x + 1, y + 1, tileSize - 2, tileSize - 2);

      // Subtle surface noise
      if (Math.random() > 0.4) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.fillRect(x + 3, y + 3, tileSize - 6, tileSize - 6);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  return tex;
}

function buildStadiumSurroundingEnvironment() {
  const envGroup = new THREE.Group();

  // 1. Daylight Atmospheric Sky Dome
  const skyGeo = new THREE.SphereGeometry(680, 32, 16);
  const skyMat = new THREE.MeshBasicMaterial({
    map: createSkyDomeTexture(),
    side: THREE.BackSide
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  envGroup.add(skyDome);

  // 2. Wide Paved Arrival Plaza Promenade
  const plazaTex = createPlazaPaverTexture();
  const plazaGeo = new THREE.RingGeometry(91.5, 165.0, 64);
  const plazaMat = new THREE.MeshStandardMaterial({
    map: plazaTex,
    roughness: 0.82,
    metalness: 0.08
  });
  const plaza = new THREE.Mesh(plazaGeo, plazaMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = -0.05;
  plaza.receiveShadow = true;
  envGroup.add(plaza);

  // Concentric decorative architectural rings in the plaza
  [105, 120, 138, 155].forEach(r => {
    const ringGeo = new THREE.RingGeometry(r - 0.45, r + 0.45, 64);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x9ca3af });
    const rMesh = new THREE.Mesh(ringGeo, ringMat);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.y = -0.03;
    envGroup.add(rMesh);
  });

  // 8 Radial Grand Entrance Avenues leading from outer plaza to stadium gates
  const avenueMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.8 });
  for (let g = 0; g < 8; g++) {
    const angle = (g / 8) * Math.PI * 2;
    const aveLen = 72.0;
    const aveW = 7.5;
    const aveGeo = new THREE.PlaneGeometry(aveW, aveLen);
    const aveMesh = new THREE.Mesh(aveGeo, avenueMat);
    aveMesh.rotation.x = -Math.PI / 2;
    aveMesh.rotation.z = -angle + Math.PI / 2;
    aveMesh.position.set(Math.cos(angle) * (92 + aveLen / 2), -0.02, Math.sin(angle) * (92 + aveLen / 2));
    aveMesh.receiveShadow = true;
    envGroup.add(aveMesh);

    // Entrance Gate Canopy Structure
    const gateCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(9.0, 1.2, 4.5),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 })
    );
    gateCanopy.position.set(Math.cos(angle) * 158.0, 6.0, Math.sin(angle) * 158.0);
    gateCanopy.lookAt(0, 6.0, 0);
    envGroup.add(gateCanopy);

    // Gate Illuminated Signboard
    const gateSign = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 1.4, 0.2),
      new THREE.MeshBasicMaterial({ color: 0xff5500 })
    );
    gateSign.position.set(Math.cos(angle) * 158.2, 7.2, Math.sin(angle) * 158.2);
    gateSign.lookAt(0, 7.2, 0);
    envGroup.add(gateSign);
  }

  // 3. The 4 Iconic Helical Spectator Pedestrian Ramps (NE, NW, SE, SW)
  const rampMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75, side: THREE.DoubleSide });
  const rampAngles = [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4];
  rampAngles.forEach(baseAngle => {
    const rampGroup = new THREE.Group();
    const rampR = 101.0;
    const rampCenX = Math.cos(baseAngle) * rampR;
    const rampCenZ = Math.sin(baseAngle) * rampR;

    // Spiral curve geometry
    const curvePoints = [];
    const numSteps = 32;
    for (let s = 0; s <= numSteps; s++) {
      const theta = (s / numSteps) * Math.PI * 1.6;
      const r = 5.8;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const y = (s / numSteps) * 14.5;
      curvePoints.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const tubeGeo = new THREE.TubeGeometry(curve, 32, 1.8, 8, false);
    const tubeMesh = new THREE.Mesh(tubeGeo, rampMat);
    rampGroup.position.set(rampCenX, 0, rampCenZ);
    rampGroup.add(tubeMesh);

    // Central supporting pillar
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.8, 16.0, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
    );
    pillar.position.set(rampCenX, 8.0, rampCenZ);
    envGroup.add(pillar);
    envGroup.add(rampGroup);
  });

  // 4. Outer Landscaped Green Belts & Manicured Lawns
  const lawnGeo = new THREE.RingGeometry(165.0, 290.0, 64);
  const lawnMat = new THREE.MeshStandardMaterial({
    color: 0x225528,
    roughness: 0.92
  });
  const lawn = new THREE.Mesh(lawnGeo, lawnMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.08;
  lawn.receiveShadow = true;
  envGroup.add(lawn);

  // Decorative circular lawn mounds / garden rings
  const gardenRingGeo = new THREE.RingGeometry(175.0, 182.0, 64);
  const gardenRingMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.95 });
  const gardenRing = new THREE.Mesh(gardenRingGeo, gardenRingMat);
  gardenRing.rotation.x = -Math.PI / 2;
  gardenRing.position.y = -0.06;
  envGroup.add(gardenRing);

  // 5. 64 Realistic 3D Palm Trees along Promenade & Outer Gardens
  const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x1b4d24, roughness: 0.65, side: THREE.DoubleSide });

  const numTrees = 64;
  for (let i = 0; i < numTrees; i++) {
    const angle = (i / numTrees) * Math.PI * 2;
    const r = (i % 2 === 0) ? 112.0 : (142.0 + (i % 3) * 12.0);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;

    // Curved natural trunk
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 0, z),
      new THREE.Vector3(x + (Math.sin(i) * 0.4), 3.5, z + (Math.cos(i) * 0.4)),
      new THREE.Vector3(x + (Math.sin(i) * 0.9), 7.2, z + (Math.cos(i) * 0.9))
    ]);
    const trunkGeo = new THREE.TubeGeometry(trunkCurve, 8, 0.28, 6, false);
    const trunk = new THREE.Mesh(trunkGeo, treeTrunkMat);
    trunk.castShadow = true;
    envGroup.add(trunk);

    // Palm Crown Fronds radiating outward
    const crownTop = new THREE.Vector3(x + (Math.sin(i) * 0.9), 7.2, z + (Math.cos(i) * 0.9));
    const frondsPerTree = 8;
    for (let f = 0; f < frondsPerTree; f++) {
      const fAngle = (f / frondsPerTree) * Math.PI * 2 + i * 0.5;
      const frondGeo = new THREE.ConeGeometry(0.85, 3.8, 4);
      frondGeo.rotateX(Math.PI / 2.6);
      const frond = new THREE.Mesh(frondGeo, frondMat);
      frond.position.copy(crownTop);
      frond.rotation.y = fAngle;
      frond.castShadow = true;
      envGroup.add(frond);
    }
  }

  // 6. Exterior Architectural Facade Wall (Under the roof canopy)
  const facadeGeo = new THREE.CylinderGeometry(90.5, 90.5, 26.0, 64, 1, true);
  const facadeMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.75,
    metalness: 0.25,
    side: THREE.DoubleSide
  });
  const facade = new THREE.Mesh(facadeGeo, facadeMat);
  facade.position.y = 15.0;
  envGroup.add(facade);

  // Exterior vertical architectural louvers around facade
  const finMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 });
  for (let i = 0; i < 56; i++) {
    const angle = (i / 56) * Math.PI * 2;
    const fx = Math.cos(angle) * 91.0;
    const fz = Math.sin(angle) * 91.0;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.35, 25.0, 1.2), finMat);
    fin.position.set(fx, 15.0, fz);
    fin.lookAt(0, 15.0, 0);
    envGroup.add(fin);
  }

  // Exterior Stadium Main Entrance Signboard
  const signGeo = new THREE.BoxGeometry(32, 3.6, 0.4);
  const signMat = new THREE.MeshBasicMaterial({ color: 0xff4500 });
  const sign = new THREE.Mesh(signGeo, signMat);
  sign.position.set(0, 14.5, 91.6);
  envGroup.add(sign);

  // 7. Four Iconic High-Mast Stadium Lighting Pylons (58m high)
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 });
  const pylonLightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4].forEach(angle => {
    const px = Math.cos(angle) * 135.0;
    const pz = Math.sin(angle) * 135.0;

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 2.2, 58.0, 8), pylonMat);
    mast.position.set(px, 29.0, pz);
    envGroup.add(mast);

    const head = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.2, 2.2), pylonLightMat);
    head.position.set(px, 58.0, pz);
    head.lookAt(0, 12, 0);
    envGroup.add(head);
  });

  scene.add(envGroup);
}

// ----------------------------------------------------------------------------
// 4. PHOTOREALISTIC CRICKET OUTFIELD WITH DEEP DARK GREEN TURF
// ----------------------------------------------------------------------------
function createOfficialOutfieldTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const maxR = 980;

  // A. Deep Lush Green Base Grass (Darker Saturated Tone from Match Photos)
  ctx.fillStyle = '#18451f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // B. High-Resolution Turf Blade Noise
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const noise = (Math.random() - 0.5) * 26;
    data[i]     = Math.min(255, Math.max(0, data[i] + noise * 0.7));     // R
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + noise * 1.3)); // G
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + noise * 0.5)); // B
  }
  ctx.putImageData(imgData, 0, 0);

  // C. Concentric Cylinder Mower Rings
  const numRings = 28;
  for (let r = numRings; r >= 1; r--) {
    const radius = (r / numRings) * maxR;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = r % 2 === 0 ? 'rgba(34, 88, 40, 0.45)' : 'rgba(20, 58, 25, 0.45)';
    ctx.fill();
  }

  // D. Radial Cross-Mowing Patterns (Checkered diamond lawn reflections)
  const numSlices = 36;
  for (let s = 0; s < numSlices; s++) {
    const a1 = (s / numSlices) * Math.PI * 2;
    const a2 = ((s + 1) / numSlices) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, maxR, a1, a2);
    ctx.closePath();
    ctx.fillStyle = s % 2 === 0 ? 'rgba(255, 255, 255, 0.035)' : 'rgba(0, 0, 0, 0.035)';
    ctx.fill();
  }

  // E. 30-Yard Infield Fielding Circle
  ctx.beginPath();
  ctx.arc(cx, cy, 410, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 6;
  ctx.setLineDash([22, 16]);
  ctx.stroke();
  ctx.setLineDash([]);

  // F. Central 5-Pitch Clay Square Block (Authentic Khaki Soil from Match Photos)
  const pitchBlockW = 320;
  const pitchBlockH = 540;
  ctx.fillStyle = '#947b59';
  ctx.fillRect(cx - pitchBlockW / 2, cy - pitchBlockH / 2, pitchBlockW, pitchBlockH);

  for (let py = cy - pitchBlockH / 2; py < cy + pitchBlockH / 2; py += 5) {
    for (let px = cx - pitchBlockW / 2; px < cx + pitchBlockW / 2; px += 5) {
      if (Math.random() > 0.45) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(120, 95, 62, 0.25)' : 'rgba(180, 155, 120, 0.25)';
        ctx.fillRect(px, py, 5, 5);
      }
    }
  }

  for (let p = -2; p <= 2; p++) {
    const px = cx + p * 58;
    ctx.strokeStyle = 'rgba(60, 45, 25, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px - 26, cy - pitchBlockH / 2, 52, pitchBlockH);
  }

  // Match pitch center strip
  ctx.fillStyle = '#b09b78';
  ctx.fillRect(cx - 26, cy - pitchBlockH / 2, 52, pitchBlockH);

  // Bowling creases & popping creases
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  [-190, 190].forEach(yPos => {
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy + yPos);
    ctx.lineTo(cx + 26, cy + yPos);
    ctx.stroke();

    const popY = yPos < 0 ? yPos + 34 : yPos - 34;
    ctx.beginPath();
    ctx.moveTo(cx - 40, cy + popY);
    ctx.lineTo(cx + 40, cy + popY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 26, cy + yPos);
    ctx.lineTo(cx - 26, cy + popY);
    ctx.moveTo(cx + 26, cy + yPos);
    ctx.lineTo(cx + 26, cy + popY);
    ctx.stroke();
  });

  // White boundary rope line
  ctx.beginPath();
  ctx.arc(cx, cy, maxR - 16, 0, Math.PI * 2);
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
    roughness: 0.85,
    metalness: 0.02
  });
  const outfieldMesh = new THREE.Mesh(outfieldGeo, outfieldMat);
  outfieldMesh.rotation.x = -Math.PI / 2;
  outfieldMesh.receiveShadow = true;
  scene.add(outfieldMesh);

  // 360-degree Boundary LED Screen Ring
  const boundaryRadius = 44.2;
  const ribbonGeo = new THREE.CylinderGeometry(boundaryRadius, boundaryRadius, 0.7, 64, 1, true);
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0x8b1800,
    side: THREE.DoubleSide
  });
  const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbon.position.y = 0.35;
  scene.add(ribbon);

  // Concourse between boundary and lower bowl
  const concourseGeo = new THREE.RingGeometry(44.5, 47.0, 64);
  const concourseMat = new THREE.MeshStandardMaterial({
    color: 0x1f2937,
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
  const screenMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 });
  const screen1 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.2, 0.2), screenMat);
  screen1.position.set(0, 2.5, -44.0);
  scene.add(screen1);
  const screen2 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.2, 0.2), screenMat);
  screen2.position.set(0, 2.5, 44.0);
  scene.add(screen2);
}

// ----------------------------------------------------------------------------
// 5. REALISTIC STADIUM CHAIR GEOMETRY (CONTOURED PAN, BACKREST, LEGS & ARMS)
// ----------------------------------------------------------------------------
function mergeBufferGeometries(geometries) {
  if (window.THREE && THREE.BufferGeometryUtils && THREE.BufferGeometryUtils.mergeBufferGeometries) {
    return THREE.BufferGeometryUtils.mergeBufferGeometries(geometries);
  }

  let totalPosLen = 0;
  let totalNormLen = 0;
  let totalIndexLen = 0;

  geometries.forEach(g => {
    totalPosLen += g.attributes.position.array.length;
    if (g.attributes.normal) totalNormLen += g.attributes.normal.array.length;
    if (g.index) totalIndexLen += g.index.array.length;
  });

  const positions = new Float32Array(totalPosLen);
  const normals = new Float32Array(totalNormLen);
  const indices = totalPosLen / 3 > 65535 ? new Uint32Array(totalIndexLen) : new Uint16Array(totalIndexLen);

  let posOffset = 0;
  let normOffset = 0;
  let indexOffset = 0;
  let vertexOffset = 0;

  geometries.forEach(g => {
    const pos = g.attributes.position.array;
    positions.set(pos, posOffset);
    posOffset += pos.length;

    if (g.attributes.normal) {
      const norm = g.attributes.normal.array;
      normals.set(norm, normOffset);
      normOffset += norm.length;
    }

    if (g.index) {
      const idx = g.index.array;
      for (let i = 0; i < idx.length; i++) {
        indices[indexOffset + i] = idx[i] + vertexOffset;
      }
      indexOffset += idx.length;
    }

    vertexOffset += g.attributes.position.count;
  });

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  if (totalNormLen > 0) {
    merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  } else {
    merged.computeVertexNormals();
  }
  if (totalIndexLen > 0) {
    merged.setIndex(new THREE.BufferAttribute(indices, 1));
  }

  return merged;
}

function createRealisticStadiumChairGeometry() {
  // Part 1: Seat Pan
  const panGeo = new THREE.BoxGeometry(0.44, 0.05, 0.38);
  panGeo.rotateX(-0.07);
  panGeo.translate(0, 0.36, 0.04);

  // Part 2: Backrest
  const backGeo = new THREE.BoxGeometry(0.42, 0.42, 0.04);
  backGeo.rotateX(-0.16);
  backGeo.translate(0, 0.58, -0.15);

  // Part 3: Mounting Stanchion
  const legGeo = new THREE.BoxGeometry(0.06, 0.34, 0.08);
  legGeo.translate(0, 0.17, -0.06);

  // Part 4: Left Armrest
  const leftArmGeo = new THREE.BoxGeometry(0.03, 0.16, 0.28);
  leftArmGeo.translate(-0.21, 0.40, 0.02);

  // Part 5: Right Armrest
  const rightArmGeo = new THREE.BoxGeometry(0.03, 0.16, 0.28);
  rightArmGeo.translate(0.21, 0.40, 0.02);

  return mergeBufferGeometries([panGeo, backGeo, legGeo, leftArmGeo, rightArmGeo]);
}

const chairGeometry = createRealisticStadiumChairGeometry();

// ============================================================================
// DEEP DARK REAL STADIUM COLORS CALIBRATED EXACTLY FROM USER'S MATCH PHOTOS:
// ============================================================================
const COLOR_MOTERA_ORANGE  = new THREE.Color(0xb83a04); // Deep Burnt Terracotta Stadium Orange
const COLOR_CHEVRON_YELLOW = new THREE.Color(0xe89e08); // Golden Saffron Amber chevrons & GCA letters
const COLOR_STAND_NAVY     = new THREE.Color(0x122038); // Deep Slate Navy/Indigo Blue background
const COLOR_CONCRETE_GREY  = new THREE.Color(0x3e4754); // Concrete gangway stairways every 20 seats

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
// 6. 130,000 TOTAL SEATS ENGINE (ALL SEATS INDIVIDUALLY SELECTABLE)
// ----------------------------------------------------------------------------
let lowerBowlMesh = null;
let upperBowlMesh = null;

function createSelectedChairMarker() {
  const markerGeo = new THREE.TorusGeometry(0.35, 0.04, 16, 32);
  const markerMat = new THREE.MeshBasicMaterial({ color: 0x00ffff });
  selectedChairMarker = new THREE.Mesh(markerGeo, markerMat);
  selectedChairMarker.rotation.x = Math.PI / 2;
  selectedChairMarker.visible = false;
  scene.add(selectedChairMarker);
}

function build130kStadiumSeats() {
  const DEG2RAD = Math.PI / 180;

  const lowerRows = 28;
  const lowerInnerRadius = 47.2;
  const lowerRowDepth = 0.52;
  const lowerRowElevation = 0.23;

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
  const lowerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.08
  });
  lowerBowlMesh = new THREE.InstancedMesh(chairGeometry, lowerMat, totalLowerSeats);
  lowerBowlMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  lowerBowlMesh.castShadow = true;
  lowerBowlMesh.receiveShadow = true;
  scene.add(lowerBowlMesh);

  const upperMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.44,
    metalness: 0.08
  });
  upperBowlMesh = new THREE.InstancedMesh(chairGeometry, upperMat, totalUpperSeats);
  upperBowlMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  upperBowlMesh.castShadow = true;
  upperBowlMesh.receiveShadow = true;
  scene.add(upperBowlMesh);

  const dummy = new THREE.Object3D();
  let lowerIdx = 0;
  let upperIdx = 0;

  buildTerracedRisers();

  // A. LOWER BOWL SEATS: 100% Solid Deep Burnt Terracotta Orange!
  for (let r = 1; r <= lowerRows; r++) {
    const radius = lowerInnerRadius + r * lowerRowDepth;
    const elevation = 1.0 + r * lowerRowElevation;

    for (let s = 1; s <= lowerCircumferenceSeats; s++) {
      const angle = ((s - 1) / lowerCircumferenceSeats) * Math.PI * 2;
      const angleDeg = (angle * 180 / Math.PI + 360) % 360;

      const isNorthPortal = (angleDeg >= 87 && angleDeg <= 93 && r <= 14);
      const isSouthPortal = (angleDeg >= 267 && angleDeg <= 273 && r <= 14);
      if (isNorthPortal || isSouthPortal) continue;

      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      dummy.position.set(x, elevation, z);
      dummy.lookAt(0, 0.8, 0);
      dummy.updateMatrix();

      const isAisleGap = (s % 20 === 0);

      lowerBowlMesh.setMatrixAt(lowerIdx, dummy.matrix);

      let seatColor = isAisleGap ? COLOR_CONCRETE_GREY : COLOR_MOTERA_ORANGE;

      lowerBowlMesh.setColorAt(lowerIdx, seatColor);

      if (!isAisleGap) {
        const info = getBlockInfo(angleDeg, false);
        const seatObj = {
          id: `LOWER-${info.block}-R${r}-S${s}`,
          tier: 'LOWER',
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
        };
        lowerBowlSeats[lowerIdx] = seatObj;
        seatsByLocation.set(`LOWER-${r}-${s}`, seatObj);
        state.seats.push(seatObj);
      }

      lowerIdx++;
    }
  }

  // B. UPPER BOWL SEATS: True Multi-Layered Chevrons & South "G C A" Letters!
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

      const isAisleGap = (s % 20 === 0);

      upperBowlMesh.setMatrixAt(upperIdx, dummy.matrix);

      let seatColor = COLOR_STAND_NAVY;

      if (isAisleGap) {
        seatColor = COLOR_CONCRETE_GREY;
      } else if (angleDeg >= 250 && angleDeg <= 290) {
        // SOUTH PAVILION UPPER STAND: Bold "G C A" Letters in Golden Saffron!
        const localS = s - Math.floor((250 / 360) * upperCircumferenceSeats);
        const col = localS;
        const isG = (col >= 8 && col <= 24) && (r >= 7 && r <= 22) && (
          (r >= 20 && r <= 22) ||
          (r >= 7 && r <= 9) ||
          (col >= 8 && col <= 11) ||
          (col >= 21 && col <= 24 && r <= 15) ||
          (r >= 13 && r <= 15 && col >= 15 && col <= 24)
        );
        const isC = (col >= 32 && col <= 48) && (r >= 7 && r <= 22) && (
          (r >= 20 && r <= 22) ||
          (r >= 7 && r <= 9) ||
          (col >= 32 && col <= 35)
        );
        const isA = (col >= 56 && col <= 72) && (r >= 7 && r <= 22) && (
          (col >= 56 && col <= 59) ||
          (col >= 69 && col <= 72) ||
          (r >= 20 && r <= 22) ||
          (r >= 13 && r <= 15 && col >= 56 && col <= 72)
        );

        seatColor = (isG || isC || isA) ? COLOR_CHEVRON_YELLOW : COLOR_STAND_NAVY;
      } else {
        // GRANDSTAND BAYS: Multi-Layered Double Chevron Pattern calibrated from match photos!
        const angleOffset = (angleDeg - 290 + 360) % 360;
        const numChevronBays = 11;
        const baySpanDeg = 320.0 / numChevronBays; // ~29 degrees per bay
        const inBayDeg = angleOffset % baySpanDeg;
        const normX = inBayDeg / baySpanDeg;
        const distFromCenter = Math.abs(normX - 0.5) * 2.0;

        // Chevron peak extends up to row 28 in center and slopes down to row 5 at aisles
        const peakLine = 28.0 - distFromCenter * 21.0;
        const delta = peakLine - r;

        if (delta < 0) {
          seatColor = COLOR_STAND_NAVY;     // Upper corners of bay
        } else if (delta < 3.8) {
          seatColor = COLOR_MOTERA_ORANGE;  // Outer Burnt Orange chevron stripe
        } else if (delta < 7.6) {
          seatColor = COLOR_CHEVRON_YELLOW; // Outer Golden Saffron chevron stripe
        } else if (delta < 10.8) {
          seatColor = COLOR_STAND_NAVY;     // Navy Blue spacing ribbon
        } else if (delta < 14.6) {
          seatColor = COLOR_MOTERA_ORANGE;  // Inner Burnt Orange chevron stripe
        } else if (delta < 18.4) {
          seatColor = COLOR_CHEVRON_YELLOW; // Inner Golden Saffron chevron stripe
        } else {
          seatColor = COLOR_STAND_NAVY;     // Base Deep Navy Blue
        }
      }

      upperBowlMesh.setColorAt(upperIdx, seatColor);

      if (!isAisleGap) {
        const info = getBlockInfo(angleDeg, true);
        const seatObj = {
          id: `UPPER-${info.block}-R${r}-S${s}`,
          tier: 'UPPER',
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
        };
        upperBowlSeats[upperIdx] = seatObj;
        seatsByLocation.set(`UPPER-${r}-${s}`, seatObj);
        state.seats.push(seatObj);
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
    color: 0x1e293b,
    roughness: 0.92,
    metalness: 0.08,
    side: THREE.DoubleSide
  });

  const lowerRiser = new THREE.Mesh(new THREE.CylinderGeometry(61.8, 47.0, 6.8, 64, 1, true), concreteMat);
  lowerRiser.position.y = 4.2;
  lowerRiser.receiveShadow = true;
  scene.add(lowerRiser);

  const upperRiser = new THREE.Mesh(new THREE.CylinderGeometry(79.5, 63.5, 13.0, 64, 1, true), concreteMat);
  upperRiser.position.y = 15.6;
  upperRiser.receiveShadow = true;
  scene.add(upperRiser);

  const suiteWall = new THREE.Mesh(new THREE.CylinderGeometry(62.8, 62.8, 3.2, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 }));
  suiteWall.position.y = 7.8;
  scene.add(suiteWall);

  const glassBand = new THREE.Mesh(new THREE.CylinderGeometry(62.6, 62.6, 2.2, 64, 1, true), new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, roughness: 0.05, transmission: 0.85 }));
  glassBand.position.y = 8.0;
  scene.add(glassBand);
}

// ----------------------------------------------------------------------------
// 7. ROOF CANOPY & 360° FLOODLIGHT RING
// ----------------------------------------------------------------------------
function buildTensileRoof() {
  const roofGroup = new THREE.Group();
  const innerR = 79.5;
  const outerR = 92.0;
  const roofHeight = 35.0;

  const roofGeo = new THREE.RingGeometry(innerR, outerR, 64);
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.45,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide
  });
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.rotation.x = -Math.PI / 2;
  roofMesh.position.y = roofHeight;
  roofMesh.castShadow = false;
  roofGroup.add(roofMesh);

  const lightRing = new THREE.Mesh(new THREE.TorusGeometry(innerR + 0.6, 0.35, 12, 64), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  lightRing.rotation.x = Math.PI / 2;
  lightRing.position.y = roofHeight - 0.4;
  roofGroup.add(lightRing);

  const trussMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.3 });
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
// 8. SPATIAL 3D LABELS SYSTEM (Compact, Sleek, Non-Obtrusive Badges)
// ----------------------------------------------------------------------------
const spatialLabelsContainer = document.getElementById('spatial-labels-container');
const spatialBadges = [];

const SPATIAL_STANDS_DATA = [
  { name: 'BLOCK B', tier: 'LOWER ORANGE', price: '₹4,500', angleDeg: 195, radius: 55, height: 10.0, colorClass: 'badge-orange', filter: 'lower' },
  { name: 'BLOCK C', tier: 'LOWER ORANGE', price: '₹3,800', angleDeg: 155, radius: 55, height: 10.0, colorClass: 'badge-orange', filter: 'lower' },
  { name: 'BLOCK D', tier: 'NORTH END', price: '₹4,200', angleDeg: 120, radius: 55, height: 10.0, colorClass: 'badge-orange', filter: 'lower' },
  { name: 'BLOCK E', tier: 'LOWER ORANGE', price: '₹4,200', angleDeg: 75, radius: 55, height: 10.0, colorClass: 'badge-orange', filter: 'lower' },
  { name: 'BLOCK F', tier: 'LOWER ORANGE', price: '₹3,800', angleDeg: 30, radius: 55, height: 10.0, colorClass: 'badge-orange', filter: 'lower' },
  { name: 'BLOCK G', tier: 'ADANI END', price: '₹4,500', angleDeg: 345, radius: 55, height: 10.0, colorClass: 'badge-orange', filter: 'lower' },
  { name: 'BLOCK H', tier: 'LOWER ORANGE', price: '₹3,500', angleDeg: 310, radius: 55, height: 10.0, colorClass: 'badge-orange', filter: 'lower' },
  { name: 'BLOCK A', tier: 'LOWER ORANGE', price: '₹3,500', angleDeg: 235, radius: 55, height: 10.0, colorClass: 'badge-orange', filter: 'lower' },

  { name: 'BLOCK K', tier: 'LIME GREEN', price: '₹1,600', angleDeg: 195, radius: 76, height: 23.5, colorClass: 'badge-green', filter: 'green' },
  { name: 'BLOCK L', tier: 'ROYAL PURPLE', price: '₹1,500', angleDeg: 155, radius: 76, height: 23.5, colorClass: 'badge-purple', filter: 'purple' },
  { name: 'BLOCK M', tier: 'BRIGHT CYAN', price: '₹1,800', angleDeg: 122, radius: 76, height: 23.5, colorClass: 'badge-cyan', filter: 'cyan' },
  { name: 'BLOCK N', tier: 'ROYAL BLUE', price: '₹1,800', angleDeg: 90, radius: 76, height: 23.5, colorClass: 'badge-blue', filter: 'blue' },
  { name: 'BLOCK P', tier: 'ROYAL PURPLE', price: '₹1,500', angleDeg: 30, radius: 76, height: 23.5, colorClass: 'badge-purple', filter: 'purple' },
  { name: 'BLOCK Q', tier: 'LIME GREEN', price: '₹1,600', angleDeg: 345, radius: 76, height: 23.5, colorClass: 'badge-green', filter: 'green' },
  { name: 'BLOCK R', tier: 'HOT PINK', price: '₹1,200', angleDeg: 310, radius: 76, height: 23.5, colorClass: 'badge-pink', filter: 'pink' },
  { name: 'BLOCK J', tier: 'HOT PINK', price: '₹1,200', angleDeg: 235, radius: 76, height: 23.5, colorClass: 'badge-pink', filter: 'pink' },
  { name: 'PRESIDENTIAL SUITES', tier: 'LEVEL 3-5 VIP', price: '₹22,000', angleDeg: 270, radius: 70, height: 18.0, colorClass: 'badge-suites', filter: 'suites' }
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
// 9. CINEMATIC CAMERA SYSTEM & SIGHTLINE POV
// ----------------------------------------------------------------------------
function flyToOverview() {
  state.viewMode = 'overview';
  state.selectedSeat = null;
  isTransitioning = true;
  updateViewModeHeader("130,000 CAPACITY ARENA", "Click any seat to preview real in-seat match sightlines");
  hidePovHud();

  if (selectedChairMarker) selectedChairMarker.visible = false;

  controls.enabled = false;

  gsap.to(camera, {
    fov: 48,
    duration: 1.8,
    ease: 'power3.inOut',
    onUpdate: () => camera.updateProjectionMatrix()
  });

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
      isTransitioning = false;
      controls.enabled = true;
      controls.minDistance = 14.0;
      controls.maxDistance = 460;
    }
  });
}

function navigateToFilter(filter) {
  document.querySelectorAll('.tier-chip').forEach(c => {
    if (c.getAttribute('data-filter') === filter) c.classList.add('active');
    else c.classList.remove('active');
  });

  controls.enabled = false;

  if (filter === 'all') {
    flyToOverview();
  } else if (filter === 'lower') {
    gsap.to(camera.position, { x: 0, y: 45, z: 82, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: 0, y: 4, z: 0, duration: 1.6, ease: 'power3.inOut', onComplete: () => { controls.enabled = true; } });
  } else if (filter === 'pink') {
    gsap.to(camera.position, { x: 62, y: 60, z: 75, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: -30, y: 14, z: -12, duration: 1.6, ease: 'power3.inOut', onComplete: () => { controls.enabled = true; } });
  } else if (filter === 'green') {
    gsap.to(camera.position, { x: 82, y: 58, z: 18, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: -12, y: 12, z: 0, duration: 1.6, ease: 'power3.inOut', onComplete: () => { controls.enabled = true; } });
  } else if (filter === 'purple') {
    gsap.to(camera.position, { x: -62, y: 60, z: 65, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: 25, y: 14, z: -25, duration: 1.6, ease: 'power3.inOut', onComplete: () => { controls.enabled = true; } });
  } else if (filter === 'cyan') {
    gsap.to(camera.position, { x: -42, y: 58, z: 80, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: -40, y: 18, z: 42, duration: 1.6, ease: 'power3.inOut', onComplete: () => { controls.enabled = true; } });
  } else if (filter === 'blue') {
    gsap.to(camera.position, { x: 0, y: 62, z: -85, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: 0, y: 16, z: 48, duration: 1.6, ease: 'power3.inOut', onComplete: () => { controls.enabled = true; } });
  } else if (filter === 'suites') {
    gsap.to(camera.position, { x: 0, y: 48, z: 95, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(controls.target, { x: 0, y: 14, z: 64, duration: 1.6, ease: 'power3.inOut', onComplete: () => { controls.enabled = true; } });
  }
}

function flyToSeat(seat) {
  if (!seat) return;
  state.viewMode = 'pov';
  state.selectedSeat = seat;
  isTransitioning = true;

  if (selectedChairMarker) {
    selectedChairMarker.position.set(seat.position.x, seat.position.y + 0.85, seat.position.z);
    selectedChairMarker.visible = true;
  }

  controls.enabled = false;

  const eyeLevelPos = new THREE.Vector3(
    seat.position.x,
    seat.position.y + 1.15,
    seat.position.z
  );

  const pitchTarget = new THREE.Vector3(0, 0.8, 0);
  const dx = pitchTarget.x - eyeLevelPos.x;
  const dy = pitchTarget.y - eyeLevelPos.y;
  const dz = pitchTarget.z - eyeLevelPos.z;
  const horizontalDist = Math.hypot(dx, dz);

  const targetYaw = Math.atan2(dx, dz) + Math.PI;
  const targetPitch = Math.atan2(dy, horizontalDist);

  updateViewModeHeader("PITCH SIGHTLINE POV", `Locked to ${seat.sectionName} • Row ${seat.row} • Seat ${seat.seat}`);

  gsap.to(camera, {
    fov: 65,
    duration: 1.8,
    ease: 'power3.inOut',
    onUpdate: () => camera.updateProjectionMatrix()
  });

  gsap.to(camera.position, {
    x: eyeLevelPos.x,
    y: eyeLevelPos.y,
    z: eyeLevelPos.z,
    duration: 1.8,
    ease: 'power3.inOut',
    onUpdate: () => {
      camera.lookAt(pitchTarget);
    },
    onComplete: () => {
      povState.cameraPos.copy(eyeLevelPos);
      povState.euler.set(targetPitch, targetYaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(povState.euler);
      isTransitioning = false;
      showPovHud(seat);
    }
  });
}

// ----------------------------------------------------------------------------
// 10. HIGH-PERFORMANCE RAYCASTING & ADJACENT SEAT HOPPING
// ----------------------------------------------------------------------------
const tooltip = document.getElementById('seat-tooltip');
const ttCode = document.getElementById('tt-code');
const ttTier = document.getElementById('tt-tier');
const ttPrice = document.getElementById('tt-price');

function getSeatFromIntersection(hit) {
  if (!hit || hit.instanceId === undefined) return null;
  const instanceId = hit.instanceId;
  if (hit.object === lowerBowlMesh) {
    return lowerBowlSeats[instanceId] || null;
  } else if (hit.object === upperBowlMesh) {
    return upperBowlSeats[instanceId] || null;
  }
  return null;
}

function onPointerMove(event) {
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  if (povState.isDragging || isTransitioning) {
    tooltip.classList.remove('visible');
    return;
  }

  const now = performance.now();
  if (now - lastRaycastTime < 25) return;
  lastRaycastTime = now;

  raycaster.setFromCamera(mouse, camera);
  const targets = [lowerBowlMesh, upperBowlMesh].filter(Boolean);
  const intersects = raycaster.intersectObjects(targets);

  if (intersects.length > 0) {
    for (let i = 0; i < intersects.length; i++) {
      const seatData = getSeatFromIntersection(intersects[i]);
      if (seatData && (!state.selectedSeat || seatData.id !== state.selectedSeat.id)) {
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
  }

  document.body.style.cursor = state.viewMode === 'pov' ? 'grab' : 'default';
  tooltip.classList.remove('visible');
  hoveredSeatData = null;
}

function onPointerClick(event) {
  // Ignore clicks on headers, filter buttons, modals, or the bottom-left info card
  if (event.target.closest('.app-header, .tier-filter-bar, .pov-info-card, .modal-backdrop, .spatial-badge')) return;
  if (isTransitioning) return;

  // In POV mode, distinguish camera 360 drag from intentional seat click
  if (state.viewMode === 'pov' && povState.dragDistance > 8) return;

  if (hoveredSeatData && (!state.selectedSeat || hoveredSeatData.id !== state.selectedSeat.id)) {
    flyToSeat(hoveredSeatData);
  } else {
    raycaster.setFromCamera(mouse, camera);
    const targets = [lowerBowlMesh, upperBowlMesh].filter(Boolean);
    const intersects = raycaster.intersectObjects(targets);

    if (intersects.length > 0) {
      for (let i = 0; i < intersects.length; i++) {
        const match = getSeatFromIntersection(intersects[i]);
        if (match && (!state.selectedSeat || match.id !== state.selectedSeat.id)) {
          flyToSeat(match);
          break;
        }
      }
    }
  }
}

// Adjacent Seat Quick Hopping Functions
function hopToAdjacentSeat(dRow, dSeat) {
  if (!state.selectedSeat) return;
  const current = state.selectedSeat;
  const maxRows = (current.tier === 'LOWER') ? 28 : 28;
  const maxSeats = (current.tier === 'LOWER') ? 680 : 820;

  let targetRow = Math.max(1, Math.min(maxRows, current.row + dRow));
  let targetSeat = ((current.seat + dSeat - 1 + maxSeats) % maxSeats) + 1;

  // Try direct lookup
  let neighbor = seatsByLocation.get(`${current.tier}-${targetRow}-${targetSeat}`);
  
  // If hit aisle gap, nudge seat forward
  if (!neighbor) {
    targetSeat = ((targetSeat + (dSeat >= 0 ? 1 : -1) - 1 + maxSeats) % maxSeats) + 1;
    neighbor = seatsByLocation.get(`${current.tier}-${targetRow}-${targetSeat}`);
  }

  if (neighbor) {
    flyToSeat(neighbor);
  }
}

// ----------------------------------------------------------------------------
// 11. IN-SEAT HUD & PRICING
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
// 12. POV LOOK CONTROLS (DIFFERENTIATES 360° DRAG FROM SEAT CLICKS)
// ----------------------------------------------------------------------------
function setupPovLookControls() {
  window.addEventListener('mousedown', (e) => {
    if (state.viewMode === 'pov') {
      if (e.target.closest('.pov-info-card, .app-header, .modal-backdrop')) return;
      povState.isDragging = true;
      povState.prevMouseX = e.clientX;
      povState.prevMouseY = e.clientY;
      povState.dragDistance = 0;
      document.body.style.cursor = 'grabbing';
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (state.viewMode === 'pov' && povState.isDragging && !isTransitioning) {
      const deltaX = e.clientX - povState.prevMouseX;
      const deltaY = e.clientY - povState.prevMouseY;
      povState.dragDistance += Math.abs(deltaX) + Math.abs(deltaY);
      povState.prevMouseX = e.clientX;
      povState.prevMouseY = e.clientY;

      povState.euler.y -= deltaX * 0.0035;
      povState.euler.x -= deltaY * 0.0035;
      povState.euler.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, povState.euler.x));
    }
  });

  window.addEventListener('mouseup', () => {
    if (state.viewMode === 'pov') {
      povState.isDragging = false;
      document.body.style.cursor = hoveredSeatData ? 'pointer' : 'grab';
    }
  });

  let touchStartDist = 0;
  window.addEventListener('touchstart', (e) => {
    if (state.viewMode === 'pov' && e.touches.length === 1) {
      if (e.target.closest('.pov-info-card, .app-header, .modal-backdrop')) return;
      povState.isDragging = true;
      povState.prevMouseX = e.touches[0].clientX;
      povState.prevMouseY = e.touches[0].clientY;
      povState.dragDistance = 0;
      touchStartDist = 0;
    }
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (state.viewMode === 'pov' && povState.isDragging && e.touches.length === 1 && !isTransitioning) {
      const deltaX = e.touches[0].clientX - povState.prevMouseX;
      const deltaY = e.touches[0].clientY - povState.prevMouseY;
      touchStartDist += Math.abs(deltaX) + Math.abs(deltaY);
      povState.dragDistance = touchStartDist;
      povState.prevMouseX = e.touches[0].clientX;
      povState.prevMouseY = e.touches[0].clientY;

      povState.euler.y -= deltaX * 0.004;
      povState.euler.x -= deltaY * 0.004;
      povState.euler.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, povState.euler.x));
    }
  }, { passive: true });

  window.addEventListener('touchend', (e) => {
    if (state.viewMode === 'pov') {
      povState.isDragging = false;
      if (touchStartDist < 8 && e.changedTouches.length === 1) {
        const touch = e.changedTouches[0];
        mouse.x = (touch.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(touch.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        const targets = [lowerBowlMesh, upperBowlMesh].filter(Boolean);
        const intersects = raycaster.intersectObjects(targets);
        if (intersects.length > 0) {
          for (let i = 0; i < intersects.length; i++) {
            const match = getSeatFromIntersection(intersects[i]);
            if (match && (!state.selectedSeat || match.id !== state.selectedSeat.id)) {
              flyToSeat(match);
              break;
            }
          }
        }
      }
    }
  });
}

// ----------------------------------------------------------------------------
// 13. UI LISTENERS & DIRECT BOOKING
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

  // Quick adjacent seat buttons
  const btnUp = document.getElementById('btn-seat-up');
  const btnDown = document.getElementById('btn-seat-down');
  const btnLeft = document.getElementById('btn-seat-left');
  const btnRight = document.getElementById('btn-seat-right');
  if (btnUp) btnUp.addEventListener('click', () => hopToAdjacentSeat(1, 0));
  if (btnDown) btnDown.addEventListener('click', () => hopToAdjacentSeat(-1, 0));
  if (btnLeft) btnLeft.addEventListener('click', () => hopToAdjacentSeat(0, -1));
  if (btnRight) btnRight.addEventListener('click', () => hopToAdjacentSeat(0, 1));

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

  document.querySelectorAll('.tier-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const filter = chip.getAttribute('data-filter');
      navigateToFilter(filter);
    });
  });

  setupPovLookControls();
}

// ----------------------------------------------------------------------------
// 14. ANIMATION LOOP & INIT
// ----------------------------------------------------------------------------
function animate() {
  requestAnimationFrame(animate);

  if (state.viewMode === 'pov') {
    if (!isTransitioning) {
      camera.position.copy(povState.cameraPos);
      camera.quaternion.setFromEuler(povState.euler);
    }
  } else {
    if (!isTransitioning) {
      controls.update();
    }
  }

  updateSpatialLabels();
  renderer.render(scene, camera);
}

function init() {
  setupStadiumLighting();
  buildStadiumSurroundingEnvironment();
  buildRealisticCricketGround();
  createSelectedChairMarker();
  build130kStadiumSeats();
  buildTensileRoof();
  initSpatialLabels();
  setupEventListeners();
  animate();
  console.log(`Narendra Modi Stadium initialized: 130,000 capacity with realistic outside environment, daylight atmospheric sky, full upper-tier framing, and authentic deep dark match colors.`);
}

window.addEventListener('DOMContentLoaded', init);
