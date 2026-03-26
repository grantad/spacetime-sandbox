/**
 * Spacetime Sandbox — General Relativity Visualizer
 *
 * Visualizes how mass curves a spacetime fabric mesh.
 * Students place objects, launch test particles, and compare
 * GR geodesic motion with Newtonian force-based trajectories.
 */

// ── Scene Setup ──────────────────────────────────────────────

const canvas = document.getElementById('canvas');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x0a0a1a);

camera.position.set(0, 18, 22);
camera.lookAt(0, 0, 0);

const controls = new THREE.OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.48;
controls.minDistance = 8;
controls.maxDistance = 60;

// ── Lighting ─────────────────────────────────────────────────

scene.add(new THREE.AmbientLight(0x334466, 0.6));
const dirLight = new THREE.DirectionalLight(0x88aaff, 0.8);
dirLight.position.set(5, 15, 10);
scene.add(dirLight);

// ── Starfield Background ─────────────────────────────────────

function createStarfield() {
  const starGeo = new THREE.BufferGeometry();
  const count = 2000;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i++) {
    positions[i] = (Math.random() - 0.5) * 200;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.15, sizeAttenuation: true });
  scene.add(new THREE.Points(starGeo, starMat));
}
createStarfield();

// ── State ────────────────────────────────────────────────────

const state = {
  masses: [],          // { position: Vector3, mass: number, mesh: Mesh, type: string }
  particles: [],       // { position: Vector3, velocity: Vector3, mesh: Mesh, trail: [], trailLine: Line, type: string }
  selectedTool: 'planet',
  selectedMass: 1.0,
  gridSegments: 80,
  mode: 'gr',          // 'gr' or 'newton'
  paused: false,
  gridSize: 30,
  meshNeedsRebuild: false,
};

// ── Spacetime Fabric Mesh ────────────────────────────────────

let fabricMesh = null;
let fabricGeo = null;
let wireframeMesh = null;

function buildFabric() {
  if (fabricMesh) {
    scene.remove(fabricMesh);
    scene.remove(wireframeMesh);
    fabricGeo.dispose();
  }

  const seg = state.gridSegments;
  const size = state.gridSize;
  fabricGeo = new THREE.PlaneGeometry(size, size, seg, seg);
  fabricGeo.rotateX(-Math.PI / 2);

  // Store original Y positions
  const pos = fabricGeo.attributes.position;
  fabricGeo.userData.originalY = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    fabricGeo.userData.originalY[i] = pos.getY(i);
  }

  const fabricMat = new THREE.MeshPhongMaterial({
    color: 0x1a3a6a,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    shininess: 30,
  });

  fabricMesh = new THREE.Mesh(fabricGeo, fabricMat);
  scene.add(fabricMesh);

  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x4a9eff,
    wireframe: true,
    transparent: true,
    opacity: 0.3,
  });
  wireframeMesh = new THREE.Mesh(fabricGeo, wireMat);
  scene.add(wireframeMesh);
}

buildFabric();

// ── Curvature Calculation ────────────────────────────────────

function curveFabric() {
  const pos = fabricGeo.attributes.position;
  const origY = fabricGeo.userData.originalY;
  const isGR = state.mode === 'gr';

  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const pz = pos.getZ(i);
    let deformation = 0;

    if (isGR) {
      // GR mode: spacetime curvature — Schwarzschild-inspired metric deformation
      for (const m of state.masses) {
        const dx = px - m.position.x;
        const dz = pz - m.position.z;
        const distSq = dx * dx + dz * dz;
        const dist = Math.sqrt(distSq) + 0.3; // softening
        // Deeper, narrower well for larger masses (mimics Schwarzschild geometry)
        const rs = m.mass * 0.4; // pseudo Schwarzschild radius
        deformation -= (m.mass * 2.5) / (dist + rs * 0.5);
      }
    }
    // Newton mode: flat grid (no deformation)

    pos.setY(i, origY[i] + deformation);
  }

  pos.needsUpdate = true;
  fabricGeo.computeVertexNormals();
}

// ── Mass Object Visuals ──────────────────────────────────────

const massColors = {
  planet: 0x44aa88,
  star: 0xffcc44,
  blackhole: 0x111122,
};

const glowColors = {
  planet: 0x44aa88,
  star: 0xffcc44,
  blackhole: 0x8844ff,
};

function createMassVisual(type, mass, position) {
  const radius = Math.pow(mass, 0.33) * 0.2 + 0.15;
  const geo = new THREE.SphereGeometry(radius, 24, 24);
  const mat = new THREE.MeshPhongMaterial({
    color: massColors[type],
    emissive: type === 'blackhole' ? 0x220044 : massColors[type],
    emissiveIntensity: type === 'blackhole' ? 0.3 : 0.15,
    shininess: 60,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(position);
  mesh.position.y = 0.3;
  scene.add(mesh);

  // Glow ring
  const ringGeo = new THREE.RingGeometry(radius * 1.3, radius * 1.8, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: glowColors[type],
    transparent: true,
    opacity: type === 'blackhole' ? 0.5 : 0.15,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(mesh.position);
  ring.position.y = 0.05;
  scene.add(ring);

  // For black holes, add accretion disk
  if (type === 'blackhole') {
    const diskGeo = new THREE.TorusGeometry(radius * 2.5, radius * 0.5, 8, 32);
    const diskMat = new THREE.MeshPhongMaterial({
      color: 0xff6600,
      emissive: 0xff4400,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.6,
    });
    const disk = new THREE.Mesh(diskGeo, diskMat);
    disk.rotation.x = Math.PI / 2;
    disk.position.copy(mesh.position);
    scene.add(disk);
    mesh.userData.disk = disk;
  }

  mesh.userData.ring = ring;
  return mesh;
}

// ── Particle Physics ─────────────────────────────────────────

function createParticle(type, position, direction) {
  const isPhoton = type === 'photon';
  const radius = isPhoton ? 0.08 : 0.12;
  const color = isPhoton ? 0xffff88 : 0x88ffaa;
  const speed = isPhoton ? 0.15 : 0.08;

  const geo = new THREE.SphereGeometry(radius, 12, 12);
  const mat = new THREE.MeshBasicMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(position);
  mesh.position.y = 0.4;
  scene.add(mesh);

  // Trail
  const trailMax = 200;
  const trailGeo = new THREE.BufferGeometry();
  const trailPositions = new Float32Array(trailMax * 3);
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeo.setDrawRange(0, 0);
  const trailMat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.6,
  });
  const trailLine = new THREE.Line(trailGeo, trailMat);
  scene.add(trailLine);

  const velocity = direction.clone().normalize().multiplyScalar(speed);

  return {
    position: mesh.position.clone(),
    velocity,
    mesh,
    trail: [],
    trailLine,
    trailGeo,
    trailMax,
    type,
    age: 0,
    maxAge: 800,
  };
}

function updateParticles(dt) {
  const G = 1.5; // gravitational coupling constant (tuned for visuals)

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.age++;

    if (p.age > p.maxAge) {
      scene.remove(p.mesh);
      scene.remove(p.trailLine);
      state.particles.splice(i, 1);
      continue;
    }

    // Compute gravitational acceleration
    const accel = new THREE.Vector3(0, 0, 0);
    for (const m of state.masses) {
      const dx = m.position.x - p.position.x;
      const dz = m.position.z - p.position.z;
      const distSq = dx * dx + dz * dz;
      const dist = Math.sqrt(distSq) + 0.2;

      let forceMag;
      if (state.mode === 'gr') {
        // GR-like: stronger at close range (pseudo-Schwarzschild effective potential)
        const rs = m.mass * 0.4;
        forceMag = (G * m.mass) / (dist * dist) * (1 + 3 * rs / (2 * dist));
      } else {
        // Newtonian: 1/r^2
        forceMag = (G * m.mass) / (dist * dist);
      }

      accel.x += forceMag * (dx / dist);
      accel.z += forceMag * (dz / dist);

      // Remove if it falls into a mass
      if (dist < m.mass * 0.2 + 0.3) {
        scene.remove(p.mesh);
        scene.remove(p.trailLine);
        state.particles.splice(i, 1);
        break;
      }
    }

    if (!state.particles.includes(p)) continue;

    // For photons in GR, maintain constant speed (null geodesic) but deflect direction
    if (p.type === 'photon') {
      const speed = p.velocity.length();
      p.velocity.add(accel.multiplyScalar(dt));
      p.velocity.normalize().multiplyScalar(speed);
    } else {
      p.velocity.add(accel.multiplyScalar(dt));
    }

    p.position.x += p.velocity.x;
    p.position.z += p.velocity.z;
    p.mesh.position.set(p.position.x, 0.4, p.position.z);

    // Remove if out of bounds
    const halfGrid = state.gridSize / 2;
    if (Math.abs(p.position.x) > halfGrid || Math.abs(p.position.z) > halfGrid) {
      scene.remove(p.mesh);
      scene.remove(p.trailLine);
      state.particles.splice(i, 1);
      continue;
    }

    // Update trail
    p.trail.push(p.position.x, 0.35, p.position.z);
    if (p.trail.length > p.trailMax * 3) {
      p.trail.splice(0, 3);
    }
    const tPos = p.trailGeo.attributes.position;
    for (let j = 0; j < p.trail.length; j++) {
      tPos.array[j] = p.trail[j];
    }
    tPos.needsUpdate = true;
    p.trailGeo.setDrawRange(0, p.trail.length / 3);
  }
}

// ── Raycasting for Placement ─────────────────────────────────

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const placementPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function getGridIntersection(event) {
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const target = new THREE.Vector3();
  raycaster.ray.intersectPlane(placementPlane, target);
  return target;
}

// ── Particle Launch State ────────────────────────────────────

let launchStart = null;
let launchArrow = null;

function createLaunchArrow(start) {
  const dir = new THREE.Vector3(1, 0, 0);
  launchArrow = new THREE.ArrowHelper(dir, start.clone().setY(0.5), 1, 0xffff88, 0.3, 0.15);
  scene.add(launchArrow);
}

function updateLaunchArrow(start, end) {
  if (!launchArrow) return;
  const dir = end.clone().sub(start);
  const len = dir.length();
  if (len < 0.01) return;
  dir.normalize();
  launchArrow.setDirection(dir);
  launchArrow.setLength(Math.min(len, 5), 0.3, 0.15);
  launchArrow.position.copy(start).setY(0.5);
}

// ── Event Handlers ───────────────────────────────────────────

let isPlacingParticle = false;
let mouseDownPos = null;
let mouseDownTime = 0;

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  mouseDownPos = { x: e.clientX, y: e.clientY };
  mouseDownTime = Date.now();

  const point = getGridIntersection(e);
  if (!point) return;

  const halfGrid = state.gridSize / 2;
  if (Math.abs(point.x) > halfGrid || Math.abs(point.z) > halfGrid) return;

  if (state.selectedTool === 'photon' || state.selectedTool === 'asteroid') {
    isPlacingParticle = true;
    launchStart = new THREE.Vector3(point.x, 0, point.z);
    createLaunchArrow(launchStart);
    controls.enabled = false;
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!isPlacingParticle || !launchStart) return;
  const point = getGridIntersection(e);
  if (!point) return;
  const end = new THREE.Vector3(point.x, 0, point.z);
  updateLaunchArrow(launchStart, end);
});

canvas.addEventListener('pointerup', (e) => {
  if (e.button !== 0) return;

  // Handle particle launch completion
  if (isPlacingParticle && launchStart) {
    const point = getGridIntersection(e);
    if (point) {
      const end = new THREE.Vector3(point.x, 0, point.z);
      const dir = end.clone().sub(launchStart);
      if (dir.length() > 0.2) {
        const p = createParticle(state.selectedTool, launchStart, dir);
        state.particles.push(p);
        updateInfoPanel(state.selectedTool === 'photon'
          ? 'Photon launched! Light follows the shortest path through curved spacetime (null geodesic). In GR, massive objects bend light.'
          : 'Test mass launched! It follows a geodesic — the straightest possible path through curved spacetime. No force pulls it; it simply follows the curvature.'
        );
      }
    }
    if (launchArrow) {
      scene.remove(launchArrow);
      launchArrow = null;
    }
    launchStart = null;
    isPlacingParticle = false;
    controls.enabled = true;
    mouseDownPos = null;
    return;
  }

  // Detect a short, stationary click (not an orbit drag)
  if (!mouseDownPos) return;
  const dx = e.clientX - mouseDownPos.x;
  const dy = e.clientY - mouseDownPos.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const elapsed = Date.now() - mouseDownTime;
  mouseDownPos = null;

  // Only place mass if the mouse barely moved and click was quick (not an orbit gesture)
  if (dist > 5 || elapsed > 400) return;

  // Place a mass
  if (state.selectedTool === 'planet' || state.selectedTool === 'star' || state.selectedTool === 'blackhole') {
    const point = getGridIntersection(e);
    if (!point) return;

    const halfGrid = state.gridSize / 2;
    if (Math.abs(point.x) > halfGrid || Math.abs(point.z) > halfGrid) return;

    const pos = new THREE.Vector3(point.x, 0, point.z);
    const mesh = createMassVisual(state.selectedTool, state.selectedMass, pos);

    state.masses.push({
      position: pos,
      mass: state.selectedMass,
      mesh,
      type: state.selectedTool,
    });

    const descriptions = {
      planet: `Planet placed (${state.selectedMass.toFixed(1)}x solar mass). Notice the gentle curvature in spacetime around it.`,
      star: `Star placed (${state.selectedMass.toFixed(1)}x solar mass). The deeper gravity well bends spacetime more dramatically.`,
      blackhole: `Black hole placed (${state.selectedMass.toFixed(1)}x solar mass). Extreme curvature! In real GR, at the Schwarzschild radius (r = 2GM/c\u00B2), spacetime curvature becomes so extreme that nothing can escape.`,
    };
    updateInfoPanel(descriptions[state.selectedTool]);
  }
});

// ── UI Controls ──────────────────────────────────────────────

// Tool buttons
document.querySelectorAll('.tool-btn[data-mass]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tool-btn[data-mass], #btn-photon, #btn-asteroid').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.selectedTool = btn.id.replace('btn-', '');
    const defaultMass = parseFloat(btn.dataset.mass);
    state.selectedMass = defaultMass;
    document.getElementById('mass-slider').value = defaultMass;
    document.getElementById('mass-value').textContent = defaultMass.toFixed(1);
  });
});

document.getElementById('btn-photon').addEventListener('click', () => {
  document.querySelectorAll('.tool-btn[data-mass], #btn-photon, #btn-asteroid').forEach(b => b.classList.remove('active'));
  document.getElementById('btn-photon').classList.add('active');
  state.selectedTool = 'photon';
  updateInfoPanel('Click and drag on the grid to launch a photon. The arrow shows its direction. Photons travel at constant speed but their path bends near massive objects.');
});

document.getElementById('btn-asteroid').addEventListener('click', () => {
  document.querySelectorAll('.tool-btn[data-mass], #btn-photon, #btn-asteroid').forEach(b => b.classList.remove('active'));
  document.getElementById('btn-asteroid').classList.add('active');
  state.selectedTool = 'asteroid';
  updateInfoPanel('Click and drag on the grid to launch a test mass. Unlike photons, test masses can slow down, speed up, and orbit. They follow timelike geodesics.');
});

// Mode buttons
document.getElementById('btn-gr').addEventListener('click', () => {
  state.mode = 'gr';
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('btn-gr').classList.add('active');
  updateInfoPanel('General Relativity mode: Mass curves the spacetime fabric. Objects follow geodesics (curved paths). Gravity is geometry, not a force. Notice the deeper wells around massive objects.');
});

document.getElementById('btn-newton').addEventListener('click', () => {
  state.mode = 'newton';
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('btn-newton').classList.add('active');
  updateInfoPanel('Newtonian mode: Space is flat (no curvature). Gravity is an invisible force acting at a distance (F = GMm/r\u00B2). Notice how the grid stays flat, but particles still deflect \u2014 pulled by force rather than following curved geometry.');
});

// Mass slider
document.getElementById('mass-slider').addEventListener('input', (e) => {
  state.selectedMass = parseFloat(e.target.value);
  document.getElementById('mass-value').textContent = state.selectedMass.toFixed(1);
});

// Grid density slider
document.getElementById('grid-density').addEventListener('input', (e) => {
  state.gridSegments = parseInt(e.target.value);
  document.getElementById('grid-value').textContent = state.gridSegments;
  buildFabric();
});

// Clear
document.getElementById('btn-clear').addEventListener('click', () => {
  state.masses.forEach(m => {
    scene.remove(m.mesh);
    if (m.mesh.userData.ring) scene.remove(m.mesh.userData.ring);
    if (m.mesh.userData.disk) scene.remove(m.mesh.userData.disk);
  });
  state.masses = [];
  state.particles.forEach(p => {
    scene.remove(p.mesh);
    scene.remove(p.trailLine);
  });
  state.particles = [];
  updateInfoPanel('Cleared! Click on the grid to place massive objects. Launch photons or test masses to see them follow geodesics.');
});

// Pause
document.getElementById('btn-pause').addEventListener('click', () => {
  state.paused = !state.paused;
  document.getElementById('btn-pause').textContent = state.paused ? 'Resume' : 'Pause';
});

// Info panel
function updateInfoPanel(text) {
  document.getElementById('info-content').innerHTML = `<p>${text}</p>`;
}

// ── Animate Mass Positions on Fabric ─────────────────────────

function updateMassPositionsOnFabric() {
  for (const m of state.masses) {
    if (state.mode === 'gr') {
      // Lower the mass visual into the well
      let wellDepth = 0;
      for (const other of state.masses) {
        if (other === m) {
          wellDepth -= (m.mass * 2.5) / (0.3 + m.mass * 0.2);
          continue;
        }
        const dx = m.position.x - other.position.x;
        const dz = m.position.z - other.position.z;
        const dist = Math.sqrt(dx * dx + dz * dz) + 0.3;
        wellDepth -= (other.mass * 2.5) / (dist + other.mass * 0.2);
      }
      m.mesh.position.y = Math.max(wellDepth + 0.3, -8);
    } else {
      m.mesh.position.y = 0.3;
    }
    if (m.mesh.userData.ring) {
      m.mesh.userData.ring.position.y = m.mesh.position.y - 0.2;
    }
    if (m.mesh.userData.disk) {
      m.mesh.userData.disk.position.y = m.mesh.position.y;
    }
  }
}

// ── Animation Loop ───────────────────────────────────────────

function animate() {
  requestAnimationFrame(animate);

  controls.update();
  curveFabric();
  updateMassPositionsOnFabric();

  if (!state.paused) {
    updateParticles(1.0);
  }

  // Rotate black hole accretion disks
  for (const m of state.masses) {
    if (m.type === 'blackhole' && m.mesh.userData.disk) {
      m.mesh.userData.disk.rotation.z += 0.02;
    }
  }

  renderer.render(scene, camera);
}

animate();

// ── Resize ───────────────────────────────────────────────────

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
