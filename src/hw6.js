// =============================================================================
// Computer Graphics - Exercise 6 - Interactive Bowling Game
// Alon Morad (211604871) & Alma Tamir (322818378)
// =============================================================================

import {OrbitControls} from './OrbitControls.js'

// =============================================================================
// SCENE SETUP
// =============================================================================
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
scene.background = new THREE.Color(0x1a1a2e);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.55);
directionalLight.position.set(5, 70, 20);
directionalLight.castShadow = true;
directionalLight.shadow.mapSize.width = 2048;
directionalLight.shadow.mapSize.height = 2048;
directionalLight.shadow.camera.near = 0.5;
directionalLight.shadow.camera.far = 200;
directionalLight.shadow.camera.left = -60;
directionalLight.shadow.camera.right = 60;
directionalLight.shadow.camera.top = 60;
directionalLight.shadow.camera.bottom = -60;
scene.add(directionalLight);

const fillLight = new THREE.DirectionalLight(0xffffff, 0.3);
fillLight.position.set(-5, 10, 10);
scene.add(fillLight);

const LANE_TOP = 0.1;
const BALL_RADIUS = 0.45;
const PIN_RADIUS = 0.22;   // bounding cylinder radius for collision
const LANE_HALF_WIDTH = 1.75; // lane half-width in X

// =============================================================================
// HW05 STATIC SCENE (Lane, approach, gutters, pins, ball)
// =============================================================================
function createLane() {
  const mat = new THREE.MeshPhongMaterial({ color: 0xDEB887, shininess: 80 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.2, 60), mat);
  mesh.position.set(0, 0, -30);
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function createApproachArea() {
  const mat = new THREE.MeshPhongMaterial({ color: 0xC49A4A, shininess: 40 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.2, 15), mat);
  mesh.position.set(0, 0, 7.5);
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function createGutters() {
  const gutterMat = new THREE.MeshPhongMaterial({ color: 0x8B7355, shininess: 20 });
  const wallMat   = new THREE.MeshPhongMaterial({ color: 0x6B5740 });
  const LENGTH = 75;
  const WIDTH  = 0.6;
  const CENTER_Z = -22.5;
  const y = LANE_TOP - 0.06 - 0.075;
  const xCenter = 1.75 + WIDTH / 2;
  const geoGutter = new THREE.BoxGeometry(WIDTH, 0.15, LENGTH);

  const left = new THREE.Mesh(geoGutter, gutterMat);
  left.position.set(-xCenter, y, CENTER_Z);
  left.castShadow = true; left.receiveShadow = true;
  scene.add(left);

  const right = new THREE.Mesh(geoGutter, gutterMat);
  right.position.set(xCenter, y, CENTER_Z);
  right.castShadow = true; right.receiveShadow = true;
  scene.add(right);

  const geoWall = new THREE.BoxGeometry(0.15, 0.4, LENGTH);
  const leftWall = new THREE.Mesh(geoWall, wallMat);
  leftWall.position.set(-(xCenter + WIDTH / 2 + 0.075), 0, CENTER_Z);
  leftWall.castShadow = true; leftWall.receiveShadow = true;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(geoWall, wallMat);
  rightWall.position.set(xCenter + WIDTH / 2 + 0.075, 0, CENTER_Z);
  rightWall.castShadow = true; rightWall.receiveShadow = true;
  scene.add(rightWall);
}

function createFoulLine() {
  const mat = new THREE.MeshPhongMaterial({ color: 0xff2222 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.04, 0.08), mat);
  mesh.position.set(0, LANE_TOP + 0.02, 0);
  mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
}

function createApproachDots() {
  const mat = new THREE.MeshPhongMaterial({ color: 0x333333, shininess: 30 });
  const geo = new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12);
  for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) {
    for (const z of [3.5, 7.0]) {
      const dot = new THREE.Mesh(geo, mat);
      dot.position.set(x, LANE_TOP + 0.02, z);
      dot.castShadow = true; dot.receiveShadow = true;
      scene.add(dot);
    }
  }
}

function createLaneArrows() {
  const mat = new THREE.MeshPhongMaterial({ color: 0x8B4500, side: THREE.DoubleSide });
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.45);
  shape.lineTo(-0.13, 0.15);
  shape.lineTo(0.13, 0.15);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  for (const x of [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2]) {
    const arrow = new THREE.Mesh(geo, mat);
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(x, LANE_TOP + 0.03, -15);
    arrow.castShadow = true; arrow.receiveShadow = true;
    scene.add(arrow);
  }
}

function createPinDeck() {
  const mat = new THREE.MeshPhongMaterial({ color: 0xF0E0A0, shininess: 60 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.21, 6), mat);
  mesh.position.set(0, 0, -57);
  mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
}

// Creates a single pin group and returns it (does NOT add to scene)
function makePinMesh() {
  const group = new THREE.Group();
  const points = [
    new THREE.Vector2(0.01, 0.00),
    new THREE.Vector2(0.18, 0.02),
    new THREE.Vector2(0.19, 0.10),
    new THREE.Vector2(0.21, 0.25),
    new THREE.Vector2(0.22, 0.36),
    new THREE.Vector2(0.20, 0.46),
    new THREE.Vector2(0.14, 0.58),
    new THREE.Vector2(0.09, 0.66),
    new THREE.Vector2(0.095, 0.73),
    new THREE.Vector2(0.13, 0.81),
    new THREE.Vector2(0.135, 0.91),
    new THREE.Vector2(0.12, 1.02),
    new THREE.Vector2(0.09, 1.13),
    new THREE.Vector2(0.05, 1.21),
    new THREE.Vector2(0.01, 1.25),
  ];
  const pinMat = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 100 });
  const pinMesh = new THREE.Mesh(new THREE.LatheGeometry(points, 20), pinMat);
  pinMesh.castShadow = true; pinMesh.receiveShadow = true;
  group.add(pinMesh);

  const stripeMat = new THREE.MeshPhongMaterial({ color: 0xcc0000, shininess: 90 });
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.014, 8, 24), stripeMat);
  stripe.position.y = 0.685;
  stripe.rotation.x = Math.PI / 2;
  stripe.castShadow = true;
  group.add(stripe);
  return group;
}

// =============================================================================
// HW06 GAME STATE
// =============================================================================

// Pin layout: 10 pins, index 0 = head pin, standard formation
const PIN_POSITIONS = [
  [0.0,  -57.000],  // 0 – head pin
  [-0.5, -57.866],  // 1
  [0.5,  -57.866],  // 2
  [-1.0, -58.732],  // 3
  [0.0,  -58.732],  // 4
  [1.0,  -58.732],  // 5
  [-1.5, -59.598],  // 6
  [-0.5, -59.598],  // 7
  [0.5,  -59.598],  // 8
  [1.5,  -59.598],  // 9
];

// Each pin: { mesh, standing, toppling, toppleProgress, toppleAxis, toppleDir }
let pins = [];
// Bowling ball group
let ballGroup = null;
// 3-D aim direction arrow (placed on the lane in front of the ball)
let aimArrowGroup = null;

// Game state machine
// phases: 'aiming' | 'power' | 'rolling' | 'resolving' | 'gameover'
const gameState = {
  phase: 'aiming',
  frame: 1,          // 1..10
  rollInFrame: 1,    // 1 or 2 (or 3 in frame 10)
  // Ball position/velocity
  ballX: 0,          // aim position along foul line
  ballVelX: 0,
  ballVelZ: 0,
  ballInGutter: false,
  // Power meter
  powerValue: 0,     // 0..1
  powerDir: 1,       // oscillation direction
  powerSpeed: 0.8,   // sweeps per second
  // Aim angle offset (left/right arrow keys)
  aimAngle: 0,       // radians from straight ahead
  // Scores: rolls[frame][rollIndex] = pin count
  rolls: [],         // array of frame arrays
  // Pins standing at start of frame (for scoring)
  pinsStandingAtFrameStart: 10,
  pinsStandingAfterRoll1: 0,
  // Toppling animation state
  topplingPins: [],  // pins currently animating
  // Resolve delay
  resolveTimer: 0,
  resolveDelay: 1.8, // seconds to wait after ball stops before advancing
  // Ball-tracking camera
  trackingCamera: false,   // true while ball is rolling
  hitOccurred: false,      // true once ball first touches a pin
  hitHoldTimer: 0,         // how long we've held the close-up view
};

// Initialize rolls array
function initRolls() {
  gameState.rolls = [];
  for (let i = 0; i < 10; i++) {
    gameState.rolls.push([]);
  }
}

// =============================================================================
// PIN MANAGEMENT
// =============================================================================

function spawnPins() {
  // Remove old pins from scene
  for (const p of pins) scene.remove(p.mesh);
  pins = [];

  for (let i = 0; i < 10; i++) {
    const [x, z] = PIN_POSITIONS[i];
    const mesh = makePinMesh();
    mesh.position.set(x, LANE_TOP, z);
    scene.add(mesh);
    pins.push({
      mesh,
      standing: true,
      toppling: false,
      toppleProgress: 0,   // 0 → 1
      toppleAxis: new THREE.Vector3(1, 0, 0),
      originX: x,
      originZ: z,
    });
  }
}

function resetPinsForNewFrame() {
  spawnPins();
  gameState.pinsStandingAtFrameStart = 10;
}

// Called in 10th frame when pins are reset mid-frame (after strike/spare bonus)
function resetPinsForBonusRoll() {
  spawnPins();
  gameState.pinsStandingAtFrameStart = 10;
  gameState.pinsStandingAfterRoll1 = 10;
}

function countStandingPins() {
  return pins.filter(p => p.standing).length;
}

// =============================================================================
// AIM ARROW (3-D arrow on the lane surface showing throw direction)
// =============================================================================

function createAimArrow3D() {
  aimArrowGroup = new THREE.Group();

  const shape = new THREE.Shape();
  shape.moveTo(0,     1.0);   // tip
  shape.lineTo( 0.4,  0.2);   // right wing outer
  shape.lineTo( 0.15, 0.2);   // right wing inner
  shape.lineTo( 0.15, -0.5);  // right shaft base
  shape.lineTo(-0.15, -0.5);  // left shaft base
  shape.lineTo(-0.15, 0.2);   // left wing inner
  shape.lineTo(-0.4,  0.2);   // left wing outer
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  const mat = new THREE.MeshPhongMaterial({
    color: 0xffcc00, side: THREE.DoubleSide,
    transparent: true, opacity: 0.9,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  // Lay flat on lane: shape's +Y becomes world –Z (toward pins)
  mesh.rotation.x = -Math.PI / 2;
  aimArrowGroup.add(mesh);
  scene.add(aimArrowGroup);
}

function updateAimArrow3D() {
  if (!aimArrowGroup || !ballGroup) return;
  const active = gameState.phase === 'aiming' || gameState.phase === 'power';
  aimArrowGroup.visible = active;
  if (!active) return;

  // Place arrow 2.5 units ahead of the ball along the aim direction
  const dist = 2.5;
  aimArrowGroup.position.set(
    ballGroup.position.x + Math.sin(gameState.aimAngle) * dist,
    LANE_TOP + 0.05,
    ballGroup.position.z - Math.cos(gameState.aimAngle) * dist
  );
  // Negate: CCW Y-rotation maps –Z toward –X, so negate to steer correctly
  aimArrowGroup.rotation.y = -gameState.aimAngle;
}

// =============================================================================
// BALL MANAGEMENT
// =============================================================================

function createBallGroup() {
  if (ballGroup) scene.remove(ballGroup);
  const group = new THREE.Group();

  const ballMat = new THREE.MeshPhongMaterial({
    color: 0x1e0066,
    shininess: 250,
    specular: new THREE.Color(0x9999ff),
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_RADIUS, 32, 32), ballMat);
  ball.castShadow = true; ball.receiveShadow = true;
  group.add(ball);

  const BALL_R = BALL_RADIUS;
  const HOLE_DEPTH = 0.20;
  const holeMat = new THREE.MeshPhongMaterial({ color: 0x111111 });
  const holeGeo = new THREE.CylinderGeometry(0.055, 0.055, HOLE_DEPTH, 12);
  const yAxis = new THREE.Vector3(0, 1, 0);

  function addHole(dx, dy, dz) {
    const dir = new THREE.Vector3(dx, dy, dz).normalize();
    const mesh = new THREE.Mesh(holeGeo, holeMat);
    mesh.position.copy(dir.clone().multiplyScalar(BALL_R - HOLE_DEPTH / 2));
    mesh.quaternion.setFromUnitVectors(yAxis, dir);
    group.add(mesh);
  }
  // Holes face toward the bowler's side (+Z, slightly up) so they're visible
  // from the default camera position behind and above the ball.
  addHole(-0.25, 0.55, 0.78);   // ring finger — upper-left face
  addHole( 0.25, 0.55, 0.78);   // middle finger — upper-right face
  addHole( 0.0,  0.20, 0.92);   // thumb — lower center face

  group.position.set(gameState.ballX, LANE_TOP + BALL_RADIUS, 8);
  scene.add(group);
  ballGroup = group;
}

function resetBallToApproach() {
  gameState.ballX = 0;
  gameState.aimAngle = 0;  // reset direction to straight ahead each roll
  gameState.ballVelX = 0;
  gameState.ballVelZ = 0;
  gameState.ballInGutter = false;
  if (ballGroup) {
    ballGroup.position.set(0, LANE_TOP + BALL_RADIUS, 8);
    ballGroup.rotation.set(0, 0, 0);
  }
}

// =============================================================================
// UI
// =============================================================================

function createUI() {
  const style = document.createElement('style');
  style.textContent = `
    #ui-container {
      position: absolute; top: 0; left: 0;
      width: 100%; height: 100%;
      pointer-events: none;
      font-family: Arial, sans-serif;
      color: white;
    }
    #scorecard {
      position: absolute; top: 10px; left: 50%;
      transform: translateX(-50%);
      background: rgba(0,0,0,0.78);
      border: 2px solid #666; border-radius: 6px;
      padding: 8px 14px; pointer-events: auto; white-space: nowrap;
    }
    #scorecard h3 {
      margin: 0 0 6px 0; text-align: center;
      font-size: 13px; color: #ffcc00; letter-spacing: 1px;
    }
    #frames-container { display: flex; gap: 2px; }
    .frame {
      border: 1px solid #666; min-width: 44px;
      background: rgba(255,255,255,0.05);
      border-radius: 3px; overflow: hidden;
    }
    .frame.current-frame { border-color: #ffcc00; }
    .frame-num {
      text-align: center; font-size: 10px; color: #aaa;
      background: rgba(255,255,255,0.05); padding: 1px 0;
    }
    .frame-rolls {
      display: flex; border-bottom: 1px solid #555; height: 22px;
    }
    .frame-roll {
      flex: 1; text-align: center; line-height: 22px;
      font-size: 12px; border-right: 1px solid #555; color: #bbb;
    }
    .frame-roll:last-child { border-right: none; }
    .frame-roll.strike { color: #ffcc00; font-weight: bold; }
    .frame-roll.spare  { color: #44aaff; font-weight: bold; }
    .frame-score {
      text-align: center; min-height: 22px;
      font-size: 13px; font-weight: bold; color: #fff; line-height: 22px;
    }
    #controls-display {
      position: absolute; bottom: 20px; left: 20px;
      background: rgba(0,0,0,0.72); border: 1px solid #555;
      border-radius: 6px; padding: 10px 14px;
    }
    #controls-display h3 {
      margin: 0 0 6px 0; font-size: 13px; color: #ffcc00;
    }
    .ctrl-row { margin: 3px 0; font-size: 12px; color: #ddd; }
    .ctrl-row kbd {
      background: rgba(255,255,255,0.15); border: 1px solid #888;
      border-radius: 3px; padding: 1px 5px;
      font-size: 11px; font-family: monospace;
    }
    #power-meter-container {
      position: absolute; bottom: 20px; right: 20px;
      background: rgba(0,0,0,0.78); border: 2px solid #666;
      border-radius: 6px; padding: 10px 14px;
      display: none;
    }
    #power-meter-container h3 {
      margin: 0 0 6px 0; text-align: center;
      font-size: 13px; color: #ffcc00;
    }
    #power-bar-track {
      width: 180px; height: 22px;
      background: rgba(255,255,255,0.1);
      border: 1px solid #666; border-radius: 3px;
      position: relative; overflow: hidden;
    }
    #power-bar-fill {
      position: absolute; left: 0; top: 0;
      height: 100%; width: 0%;
      background: linear-gradient(90deg, #00ff88, #ffcc00, #ff4444);
      border-radius: 3px; transition: width 0s;
    }
    #power-label {
      text-align: center; font-size: 12px; color: #ddd;
      margin-top: 4px;
    }
    #aim-indicator {
      position: absolute; bottom: 20px; left: 50%;
      transform: translateX(-50%);
      background: rgba(0,0,0,0.72); border: 1px solid #666;
      border-radius: 6px; padding: 6px 14px;
      display: none; font-size: 12px; color: #ffcc00;
    }
    #status-msg {
      position: absolute; top: 120px; left: 50%;
      transform: translateX(-50%);
      background: rgba(0,0,0,0.85); border: 2px solid #ffcc00;
      border-radius: 8px; padding: 10px 24px;
      font-size: 18px; color: #ffcc00; font-weight: bold;
      text-align: center; display: none; white-space: nowrap;
    }
  `;
  document.head.appendChild(style);

  const ui = document.createElement('div');
  ui.id = 'ui-container';
  document.body.appendChild(ui);

  // Scorecard
  const scorecard = document.createElement('div');
  scorecard.id = 'scorecard';
  ui.appendChild(scorecard);
  const scTitle = document.createElement('h3');
  scTitle.textContent = 'BOWLING SCORECARD';
  scorecard.appendChild(scTitle);
  const framesDiv = document.createElement('div');
  framesDiv.id = 'frames-container';
  scorecard.appendChild(framesDiv);

  for (let i = 1; i <= 10; i++) {
    const frame = document.createElement('div');
    frame.className = 'frame';
    frame.id = `frame-${i}`;
    const numDiv = document.createElement('div');
    numDiv.className = 'frame-num';
    numDiv.textContent = i;
    frame.appendChild(numDiv);
    const rollsDiv = document.createElement('div');
    rollsDiv.className = 'frame-rolls';
    const rollCount = i === 10 ? 3 : 2;
    for (let r = 1; r <= rollCount; r++) {
      const roll = document.createElement('div');
      roll.className = 'frame-roll';
      roll.id = `frame-${i}-roll-${r}`;
      rollsDiv.appendChild(roll);
    }
    frame.appendChild(rollsDiv);
    const scoreDiv = document.createElement('div');
    scoreDiv.className = 'frame-score';
    scoreDiv.id = `frame-${i}-score`;
    frame.appendChild(scoreDiv);
    framesDiv.appendChild(frame);
  }

  // Controls panel
  const ctrlPanel = document.createElement('div');
  ctrlPanel.id = 'controls-display';
  ctrlPanel.innerHTML = `
    <h3>Controls</h3>
    <div class="ctrl-row"><kbd>← →</kbd> Move ball left / right</div>
    <div class="ctrl-row"><kbd>↑ ↓</kbd> Aim direction</div>
    <div class="ctrl-row"><kbd>Space</kbd> Start / lock power meter</div>
    <div class="ctrl-row"><kbd>R</kbd> Reset / new game</div>
    <div class="ctrl-row"><kbd>O</kbd> Toggle orbit camera</div>
    <div class="ctrl-row"><kbd>1</kbd> Bowler &nbsp;<kbd>2</kbd> Top &nbsp;<kbd>3</kbd> Side &nbsp;<kbd>4</kbd> Pins &nbsp;<kbd>5</kbd> Ball</div>
  `;
  ui.appendChild(ctrlPanel);

  // Power meter
  const pmContainer = document.createElement('div');
  pmContainer.id = 'power-meter-container';
  pmContainer.innerHTML = `
    <h3>POWER</h3>
    <div id="power-bar-track"><div id="power-bar-fill"></div></div>
    <div id="power-label">Press Space to lock</div>
  `;
  ui.appendChild(pmContainer);

  // Aim indicator
  const aimInd = document.createElement('div');
  aimInd.id = 'aim-indicator';
  aimInd.textContent = '← → to aim, Space to start power';
  ui.appendChild(aimInd);

  // Status message
  const statusMsg = document.createElement('div');
  statusMsg.id = 'status-msg';
  ui.appendChild(statusMsg);
}

function showStatus(msg, durationMs) {
  const el = document.getElementById('status-msg');
  if (!el) return;
  el.textContent = msg;
  el.style.display = 'block';
  if (durationMs) {
    setTimeout(() => { el.style.display = 'none'; }, durationMs);
  }
}

function hideStatus() {
  const el = document.getElementById('status-msg');
  if (el) el.style.display = 'none';
}

function updatePowerMeterUI() {
  const container = document.getElementById('power-meter-container');
  const fill = document.getElementById('power-bar-fill');
  if (!container || !fill) return;
  if (gameState.phase === 'power') {
    container.style.display = 'block';
    fill.style.width = (gameState.powerValue * 100).toFixed(1) + '%';
  } else {
    container.style.display = 'none';
  }
}

function updateAimIndicatorUI() {
  const el = document.getElementById('aim-indicator');
  if (!el) return;
  // Direction is shown by the 3-D arrow in the scene; just show/hide the text hint.
  el.style.display = gameState.phase === 'aiming' ? 'block' : 'none';
}

function updateCurrentFrameHighlight() {
  for (let i = 1; i <= 10; i++) {
    const f = document.getElementById(`frame-${i}`);
    if (f) f.classList.toggle('current-frame', i === gameState.frame);
  }
}

// =============================================================================
// SCORING LOGIC
// =============================================================================

function getRollSymbol(frameIdx, rollIdx) {
  const rolls = gameState.rolls;
  if (frameIdx >= rolls.length) return '';
  const frameRolls = rolls[frameIdx];
  if (rollIdx >= frameRolls.length) return '';
  const val = frameRolls[rollIdx];

  if (frameIdx < 9) {
    // Normal frame
    if (rollIdx === 0 && val === 10) return 'X';
    if (rollIdx === 1 && frameRolls[0] + val === 10) return '/';
    return val === 0 ? '-' : String(val);
  } else {
    // 10th frame
    if (rollIdx === 0) {
      if (val === 10) return 'X';
      return val === 0 ? '-' : String(val);
    }
    if (rollIdx === 1) {
      if (frameRolls[0] === 10 && val === 10) return 'X';
      if (frameRolls[0] !== 10 && frameRolls[0] + val === 10) return '/';
      return val === 0 ? '-' : String(val);
    }
    if (rollIdx === 2) {
      if (val === 10) return 'X';
      if (frameRolls[1] !== 10 && frameRolls[0] !== 10) {
        // spare already claimed at roll 2 with '/'
      }
      const prevTwo = (frameRolls[0] === 10 ? 0 : frameRolls[0]) + frameRolls[1];
      if (frameRolls[1] !== 10 && prevTwo !== 10 && frameRolls[1] + val === 10) return '/';
      return val === 0 ? '-' : String(val);
    }
    return String(val);
  }
}

function computeCumulativeScores() {
  // Returns array of 10 cumulative scores (or null if not yet computable)
  const rolls = gameState.rolls;
  let cumulative = [];
  let total = 0;

  for (let f = 0; f < 10; f++) {
    const fr = rolls[f];
    if (!fr || fr.length === 0) { cumulative.push(null); continue; }

    if (f < 9) {
      // Strike
      if (fr[0] === 10) {
        // Need next 2 bonus rolls
        let b1 = null, b2 = null;
        const nr = rolls[f + 1];
        if (nr && nr.length > 0) b1 = nr[0];
        if (nr && nr.length > 1) b2 = nr[1];
        else if (f + 2 < 10 && rolls[f + 2] && rolls[f + 2].length > 0) b2 = rolls[f + 2][0];
        if (b1 === null || b2 === null) { cumulative.push(null); continue; }
        total += 10 + b1 + b2;
        cumulative.push(total);
      } else if (fr.length >= 2) {
        if (fr[0] + fr[1] === 10) {
          // Spare — need next 1 bonus roll
          const nr = rolls[f + 1];
          if (!nr || nr.length === 0) { cumulative.push(null); continue; }
          total += 10 + nr[0];
          cumulative.push(total);
        } else {
          // Open
          total += fr[0] + fr[1];
          cumulative.push(total);
        }
      } else {
        cumulative.push(null);
      }
    } else {
      // 10th frame: sum up to 3 rolls, no bonus
      if (fr[0] === 10 || (fr.length >= 2 && fr[0] + fr[1] === 10)) {
        if (fr.length < 3) { cumulative.push(null); continue; }
        total += fr[0] + fr[1] + fr[2];
      } else {
        if (fr.length < 2) { cumulative.push(null); continue; }
        total += fr[0] + fr[1];
      }
      cumulative.push(total);
    }
  }
  return cumulative;
}

function updateScorecardUI() {
  const cumScores = computeCumulativeScores();

  for (let f = 0; f < 10; f++) {
    const rollCount = f === 9 ? 3 : 2;

    for (let r = 0; r < rollCount; r++) {
      const el = document.getElementById(`frame-${f+1}-roll-${r+1}`);
      if (!el) continue;
      const sym = getRollSymbol(f, r);
      el.textContent = sym;
      el.className = 'frame-roll';
      if (sym === 'X') el.classList.add('strike');
      else if (sym === '/') el.classList.add('spare');
    }

    const scoreEl = document.getElementById(`frame-${f+1}-score`);
    if (scoreEl) {
      scoreEl.textContent = cumScores[f] !== null ? String(cumScores[f]) : '';
    }
  }
  updateCurrentFrameHighlight();
}

// =============================================================================
// GAME FLOW
// =============================================================================

function startNewGame() {
  initRolls();
  gameState.frame = 1;
  gameState.rollInFrame = 1;
  gameState.phase = 'aiming';
  gameState.powerValue = 0;
  gameState.powerDir = 1;
  gameState.ballInGutter = false;
  gameState.pinsStandingAtFrameStart = 10;
  resetPinsForNewFrame();
  resetBallToApproach();
  updateScorecardUI();
  hideStatus();
  updateAimIndicatorUI();
  updateCurrentFrameHighlight();
}

function recordRoll(pinsDown) {
  const fi = gameState.frame - 1;
  gameState.rolls[fi].push(pinsDown);
}

// After a roll resolves, advance game state
function advanceAfterRoll(pinsDown) {
  recordRoll(pinsDown);
  updateScorecardUI();

  const fi = gameState.frame - 1;
  const fr = gameState.rolls[fi];

  if (gameState.frame < 10) {
    const isStrike = fr.length === 1 && fr[0] === 10;
    if (isStrike) {
      showStatus('STRIKE! 🎳', 1500);
      // Advance to next frame
      gameState.frame++;
      gameState.rollInFrame = 1;
      resetPinsForNewFrame();
      resetBallToApproach();
      gameState.phase = 'aiming';
    } else if (gameState.rollInFrame === 1) {
      gameState.rollInFrame = 2;
      resetBallToApproach();
      gameState.phase = 'aiming';
      updatePinsForRoll2();
    } else {
      // End of frame
      if (fr[0] + fr[1] === 10) showStatus('SPARE! 🎳', 1200);
      gameState.frame++;
      gameState.rollInFrame = 1;
      resetPinsForNewFrame();
      resetBallToApproach();
      gameState.phase = 'aiming';
    }
  } else {
    // 10th frame
    const r1 = fr[0], r2 = fr[1], r3 = fr[2];

    if (fr.length === 1) {
      if (r1 === 10) {
        showStatus('STRIKE! 🎳', 1200);
        // Reset all pins for next sub-roll
        resetPinsForBonusRoll();
      }
      gameState.rollInFrame = 2;
      resetBallToApproach();
      gameState.phase = 'aiming';
      if (r1 !== 10) updatePinsForRoll2();
    } else if (fr.length === 2) {
      if (r1 + r2 === 10 && r1 !== 10) {
        showStatus('SPARE! 🎳', 1200);
        resetPinsForBonusRoll();
        gameState.rollInFrame = 3;
        resetBallToApproach();
        gameState.phase = 'aiming';
      } else if (r1 === 10 && r2 === 10) {
        showStatus('STRIKE! 🎳', 1200);
        resetPinsForBonusRoll();
        gameState.rollInFrame = 3;
        resetBallToApproach();
        gameState.phase = 'aiming';
      } else if (r1 === 10 && r2 !== 10) {
        // second roll after first strike, leave remaining pins for roll 3
        gameState.rollInFrame = 3;
        resetBallToApproach();
        gameState.phase = 'aiming';
        updatePinsForRoll2();
      } else {
        // Open frame, no bonus roll
        endGame();
      }
    } else if (fr.length === 3) {
      if (r3 === 10) showStatus('STRIKE! 🎳', 1200);
      else if (fr.length >= 2 && r2 !== 10 && r2 + r3 === 10) showStatus('SPARE! 🎳', 1200);
      endGame();
    }
  }
}

function updatePinsForRoll2() {
  // Pins already knocked down remain gone — just track standing count
  gameState.pinsStandingAfterRoll1 = countStandingPins();
}

function endGame() {
  const cumScores = computeCumulativeScores();
  const finalScore = cumScores[9];
  gameState.phase = 'gameover';
  showStatus(`GAME OVER! Final Score: ${finalScore ?? '?'}  (Press R to play again)`);
  updateCurrentFrameHighlight();
}

// =============================================================================
// COLLISION DETECTION
// =============================================================================

function checkBallPinCollisions() {
  const bx = ballGroup.position.x;
  const bz = ballGroup.position.z;

  for (let i = 0; i < pins.length; i++) {
    const pin = pins[i];
    if (!pin.standing || pin.toppling) continue;

    const px = pin.mesh.position.x;
    const pz = pin.mesh.position.z;

    const dx = bx - px;
    const dz = bz - pz;
    const dist = Math.sqrt(dx * dx + dz * dz);
    const hitDist = BALL_RADIUS + PIN_RADIUS;

    if (dist < hitDist) {
      // Knock down this pin
      topplePin(pin, dx, dz);
      // Trigger neighbor propagation after a short delay (handled in update loop via toppleProgress)
    }
  }
}

function topplePin(pin, dx, dz) {
  if (!pin.standing || pin.toppling) return;
  pin.toppling = true;
  // Topple axis is perpendicular to knock direction in the XZ plane
  const len = Math.sqrt(dx * dx + dz * dz) || 1;
  // Add tiny random wobble so every pin falls slightly differently
  const wobble = (Math.random() - 0.5) * 0.18;
  pin.toppleAxis = new THREE.Vector3(
    dz / len + wobble * (-dx / len),
    0,
    -dx / len + wobble * (dz / len)
  ).normalize();
  pin.toppleProgress = 0;
  // Random fall speed variation: 0.9 – 1.3x
  pin.toppleSpeed = 2.2 + Math.random() * 0.8;
}

function updateTopplingPins(dt) {
  for (let i = 0; i < pins.length; i++) {
    const pin = pins[i];
    if (!pin.toppling) continue;

    pin.toppleProgress = Math.min(1.0, pin.toppleProgress + dt * pin.toppleSpeed);

    // Ease-in (gravity feel): slow start, fast finish
    // Use a smoothstep-like curve: t^2 * (3 - 2t) inverted gives ease-in,
    // but for gravity we want ease-in: t^2
    const t = pin.toppleProgress;
    const eased = t * t;                       // ease-in — accelerates like gravity
    const angle = eased * (Math.PI / 2);       // 0 → 90°

    // Rotate around the pin base (which sits at LANE_TOP).
    // The pin mesh origin is at its base, so we can rotate around that point directly.
    // We use a quaternion applied around the world-space base position.
    const q = new THREE.Quaternion().setFromAxisAngle(pin.toppleAxis, angle);

    // Reset to upright then apply rotation around base
    pin.mesh.position.set(pin.originX, LANE_TOP, pin.originZ);
    pin.mesh.quaternion.copy(q);

    // Shift the mesh so its base stays on the ground during rotation.
    // When the pin rotates by `angle` around its base, the centre of mass
    // (at height ~0.55) moves: we offset Y by centreHeight*(cos(angle)-1) and
    // in the fall direction by centreHeight*sin(angle).
    const cx = pin.toppleAxis.z;   // fall direction X (perp to axis)
    const cz = -pin.toppleAxis.x;  // fall direction Z
    const h = 0.55;                // approximate centre-of-mass height
    pin.mesh.position.y = LANE_TOP + h * Math.cos(angle);
    pin.mesh.position.x = pin.originX + h * Math.sin(angle) * cx;
    pin.mesh.position.z = pin.originZ + h * Math.sin(angle) * cz;

    if (pin.toppleProgress >= 1.0) {
      pin.standing = false;
      pin.toppling = false;
      propagatePinCollision(pin);
    }
  }
}

function propagatePinCollision(fallenPin) {
  // Use the origin position (before toppling) for distance checks
  const fx = fallenPin.originX;
  const fz = fallenPin.originZ;

  // Derive the fall direction from the topple axis:
  // toppleAxis = perpendicular to fall dir, so fallDir = rotate axis 90° in XZ
  const ax = fallenPin.toppleAxis.x;
  const az = fallenPin.toppleAxis.z;
  const fallDX = az;   // perpendicular to axis in XZ plane
  const fallDZ = -ax;

  for (let i = 0; i < pins.length; i++) {
    const neighbor = pins[i];
    if (!neighbor.standing || neighbor.toppling) continue;

    const nx = neighbor.originX;
    const nz = neighbor.originZ;
    const dx = nx - fx;
    const dz = nz - fz;
    const dist = Math.sqrt(dx * dx + dz * dz);

    // Adjacent pins are ~0.866 units apart
    if (dist < 1.05) {
      // Only propagate if neighbor is roughly in the fall direction
      // (allows lateral scatter but not directly backward)
      const dot = dx * fallDX + dz * fallDZ;
      if (dot > -0.15) {
        topplePin(neighbor, dx, dz);
      }
    }
  }
}

// =============================================================================
// PHYSICS UPDATE
// =============================================================================

function updateGame(dt) {
  if (gameState.phase === 'power') {
    // Oscillate power meter
    gameState.powerValue += gameState.powerDir * gameState.powerSpeed * dt;
    if (gameState.powerValue >= 1.0) { gameState.powerValue = 1.0; gameState.powerDir = -1; }
    if (gameState.powerValue <= 0.0) { gameState.powerValue = 0.0; gameState.powerDir = 1; }
    updatePowerMeterUI();
  }

  if (gameState.phase === 'rolling') {
    if (!ballGroup) return;

    const speed = Math.sqrt(gameState.ballVelX * gameState.ballVelX + gameState.ballVelZ * gameState.ballVelZ);

    // Integrate position
    ballGroup.position.x += gameState.ballVelX * dt;
    ballGroup.position.z += gameState.ballVelZ * dt;

    // Spin the ball visually based on velocity
    if (speed > 0.01) {
      const rollAngle = speed * dt / BALL_RADIUS;
      ballGroup.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), rollAngle);
    }

    // Apply friction — deceleration 4 units/s^2 so a 20-speed ball takes ~5s
    // to stop, traveling ~50 units, just reaching the pins before slowing.
    // A 30-speed ball arrives at the pins with ~18 units/s remaining.
    const DECEL = 4.0;
    const newSpeed = Math.max(0, speed - DECEL * dt);
    if (speed > 0) {
      const factor = newSpeed / speed;
      gameState.ballVelX *= factor;
      gameState.ballVelZ *= factor;
    }

    // Gutter detection
    const GUTTER_CENTER_X = LANE_HALF_WIDTH + 0.3; // centre of the gutter channel (±2.05)
    const GUTTER_Y = LANE_TOP + BALL_RADIUS - 0.15;
    if (!gameState.ballInGutter && Math.abs(ballGroup.position.x) > LANE_HALF_WIDTH + 0.1) {
      gameState.ballInGutter = true;
      gameState.ballVelX = 0; // cancel lateral drift so ball rolls straight down the gutter
      ballGroup.position.x = Math.sign(ballGroup.position.x) * GUTTER_CENTER_X;
      showStatus('GUTTER BALL! 😬', 1000);
    }
    // Lock ball inside gutter channel every frame so it never floats off the side
    if (gameState.ballInGutter) {
      ballGroup.position.x = Math.sign(ballGroup.position.x) * GUTTER_CENTER_X;
      ballGroup.position.y = GUTTER_Y;
    }

    // Check pin collisions (only while on lane)
    if (!gameState.ballInGutter) {
      checkBallPinCollisions();
    }

    // Ball-tracking camera — smooth follow from behind, close-up on hit
    if (gameState.trackingCamera && !isOrbitEnabled) {
      const bx = ballGroup.position.x;
      const bz = ballGroup.position.z;

      // Detect first pin hit
      const firstHit = pins.some(p => p.toppling || !p.standing);
      if (firstHit && !gameState.hitOccurred) {
        gameState.hitOccurred = true;
        gameState.hitHoldTimer = 0;
      }

      let targetCamPos, targetLookAt;

      if (gameState.hitOccurred && gameState.hitHoldTimer < 1.4) {
        // Close-up at the pins: park slightly behind and above the ball
        gameState.hitHoldTimer += dt;
        targetCamPos  = new THREE.Vector3(bx + 1.5, 3.5, bz + 5);
        targetLookAt  = new THREE.Vector3(bx, 0.5, bz - 2);
      } else {
        // Follow cam: stay 8 units behind the ball, 3 units above
        targetCamPos  = new THREE.Vector3(bx, 3.5, bz + 8);
        targetLookAt  = new THREE.Vector3(bx, 0.0, bz - 5);
      }

      // Smooth lerp so the camera glides rather than snapping
      const lerpSpeed = 4.0;
      camera.position.lerp(targetCamPos, lerpSpeed * dt);
      controls.target.lerp(targetLookAt, lerpSpeed * dt);
      controls.update();
    }

    // Check end of roll
    const ballStopped = newSpeed < 0.01;
    const ballPastPins = ballGroup.position.z < -62;
    const ballGutterEnd = gameState.ballInGutter && ballGroup.position.z < -62;

    if (ballStopped || ballPastPins || ballGutterEnd) {
      gameState.phase = 'resolving';
      gameState.resolveTimer = 0;
      // Return camera to the current preset after a short delay
      gameState.trackingCamera = false;
      setTimeout(() => {
        if (!isOrbitEnabled) applyCameraPreset(currentPreset);
      }, 2200);
    }
  }

  if (gameState.phase === 'resolving') {
    gameState.resolveTimer += dt;
    // Wait for topple animations to finish + resolve delay
    const stillToppling = pins.some(p => p.toppling);
    if (gameState.resolveTimer >= gameState.resolveDelay && !stillToppling) {
      let pinsThisRoll;
      if (gameState.rollInFrame === 1) {
        // Count all pins knocked since frame reset
        pinsThisRoll = gameState.pinsStandingAtFrameStart - countStandingPins();
      } else {
        // Count only pins knocked since last roll (pinsStandingAfterRoll1 was set before this roll)
        pinsThisRoll = gameState.pinsStandingAfterRoll1 - countStandingPins();
      }
      advanceAfterRoll(Math.max(0, pinsThisRoll));
    }
  }

  // Update toppling animations
  updateTopplingPins(dt);
}

// =============================================================================
// INPUT HANDLING
// =============================================================================

const AIM_STEP = 0.08;        // units per key press for X position
const AIM_LIMIT = 1.3;        // max X offset from center
const ANGLE_STEP = 0.015;     // radians per key press (~0.86° per press, very gentle)
const ANGLE_LIMIT = 0.30;     // max angle ~17° left or right

document.addEventListener('keydown', (e) => {
  if (e.code === 'KeyO') {
    isOrbitEnabled = !isOrbitEnabled;
    controls.enabled = isOrbitEnabled;
    return;
  }

  if (e.code === 'KeyR') {
    startNewGame();
    return;
  }

  // Camera preset keys 1–5
  if (['Digit1','Digit2','Digit3','Digit4','Digit5'].includes(e.code)) {
    const idx = parseInt(e.code.replace('Digit','')) - 1;
    applyCameraPreset(idx);
    return;
  }

  if (gameState.phase === 'gameover') return;

  if (gameState.phase === 'aiming') {
    if (e.code === 'ArrowLeft') {
      // Move ball position left along foul line
      gameState.ballX = Math.max(-AIM_LIMIT, gameState.ballX - AIM_STEP);
      if (ballGroup) ballGroup.position.x = gameState.ballX;
      updateAimIndicatorUI();
    } else if (e.code === 'ArrowRight') {
      // Move ball position right along foul line
      gameState.ballX = Math.min(AIM_LIMIT, gameState.ballX + AIM_STEP);
      if (ballGroup) ballGroup.position.x = gameState.ballX;
      updateAimIndicatorUI();
    } else if (e.code === 'ArrowUp') {
      // Rotate aim direction left (counter-clockwise)
      gameState.aimAngle = Math.max(-ANGLE_LIMIT, gameState.aimAngle - ANGLE_STEP);
      updateAimIndicatorUI();
    } else if (e.code === 'ArrowDown') {
      // Rotate aim direction right (clockwise)
      gameState.aimAngle = Math.min(ANGLE_LIMIT, gameState.aimAngle + ANGLE_STEP);
      updateAimIndicatorUI();
    } else if (e.code === 'Space') {
      e.preventDefault();
      // Start power meter
      gameState.phase = 'power';
      gameState.powerValue = 0;
      gameState.powerDir = 1;
      updateAimIndicatorUI();
      updatePowerMeterUI();
    }
  } else if (gameState.phase === 'power') {
    if (e.code === 'Space') {
      e.preventDefault();
      // Lock power and release ball
      const power = gameState.powerValue;
      // Speed range: 24 (low) to 35 (max) units/s.
      // With decel=4.0, a 24-speed ball just reaches the pins (65 units away)
      // with 7.5 units/s — weak hit. A 35-speed ball arrives at 26.6 units/s — strong.
      const MIN_SPEED = 24;
      const MAX_SPEED = 35;
      const speed = MIN_SPEED + power * (MAX_SPEED - MIN_SPEED);

      // Use the player-chosen aim angle for direction.
      // aimAngle is in radians: 0 = straight ahead, positive = right, negative = left.
      gameState.ballVelX = Math.sin(gameState.aimAngle) * speed;
      gameState.ballVelZ = -Math.cos(gameState.aimAngle) * speed;

      gameState.phase = 'rolling';
      gameState.ballInGutter = false;
      gameState.trackingCamera = true;
      gameState.hitOccurred = false;
      gameState.hitHoldTimer = 0;
      updatePowerMeterUI();
      hideStatus();
    }
  }

  // Prevent default browser actions for game keys
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
});

// =============================================================================
// CAMERA
// =============================================================================

// =============================================================================
// CAMERA PRESETS
// =============================================================================
// 5 presets: 1=bowler, 2=overhead, 3=side, 4=pin-end, 5=ball close-up
const CAM_PRESETS = [
  { pos: [0,  6,  18], target: [0, 0, -20] },   // 1 — bowler's view (default)
  { pos: [0, 55, -30], target: [0, 0, -30] },   // 2 — top-down overhead
  { pos: [38, 3, -25], target: [0, 0.5, -25] },  // 3 — side view
  { pos: [0,  4, -68], target: [0, 0, -58] },   // 4 — pin-end looking back
  { pos: [0,  3,  12], target: [0, 1,   8] },   // 5 — ball close-up
];
let currentPreset = 0;

function applyCameraPreset(idx) {
  const p = CAM_PRESETS[idx];
  camera.position.set(...p.pos);
  controls.target.set(...p.target);
  controls.update();
  currentPreset = idx;
}

// Initial camera position
camera.position.set(0, 6, 18);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, -20);
controls.update();
let isOrbitEnabled = false; // default off so arrow keys work for aiming

// =============================================================================
// BUILD SCENE
// =============================================================================

createLane();
createApproachArea();
createGutters();
createFoulLine();
createApproachDots();
createLaneArrows();
createPinDeck();
createUI();
createBallGroup();
createAimArrow3D();
initRolls();
spawnPins();
updateScorecardUI();
updateAimIndicatorUI();
updateCurrentFrameHighlight();

// =============================================================================
// ANIMATION LOOP
// =============================================================================

let lastTime = null;

function animate(timestamp) {
  requestAnimationFrame(animate);

  const dt = lastTime !== null ? Math.min((timestamp - lastTime) / 1000, 0.05) : 0;
  lastTime = timestamp;

  if (gameState.phase !== 'gameover') {
    updateGame(dt);
  }

  updateAimArrow3D();
  controls.enabled = isOrbitEnabled;
  controls.update();
  renderer.render(scene, camera);
}

animate();

// =============================================================================
// RESPONSIVENESS
// =============================================================================
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
