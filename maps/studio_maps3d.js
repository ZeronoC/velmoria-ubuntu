(() => {
  const DATA = window.VELMORIA_MAPS_DATA;
  if (!DATA) return;

  // ===================== STATE =====================
  let activeMapId = DATA.maps[0].id;
  let gfxMode = 'sedang'; // 'ringan' | 'sedang' | 'tinggi'
  let camMode = 'orbit';  // 'orbit' | 'hybrid' | 'top'
  let camDistMode = 'sedang'; // 'dekat' | 'sedang' | 'luas'
  let commonRoomTheme = 'pyrendor'; // 'pyrendor' | 'vesperyn' | 'aetheris' | 'alderhart'

  // Camera orbit / hybrid angles
  let orbitYaw = 0.0;
  let orbitPitch = 0.48;
  let orbitRadius = 25;

  // Walkable wizard state (for Hybrid Camera test)
  let playerPos = { x: 0, z: 11, yaw: Math.PI };
  let moveInput = { x: 0, y: 0 };
  const keys = {};
  let mansionDoors = [];
  let nearestDoor = null;

  // Three.js core
  let renderer, scene, camera, clock;
  let envMap = null;
  let mapRoot = null;
  let reflectMirrorGroup = null;
  let playerGroup = null;
  let playerMirror = null;
  let animatedItems = [];
  let dirLight = null;
  let hemiLight = null;
  let threeReady = false;

  // FPS counter
  let fpsFrames = 0;
  let fpsLast = performance.now();

  // ===================== GRAPHICS MODAL =====================
  function detectRecommendedGfx() {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const cores = navigator.hardwareConcurrency || 4;
    if (!isMobile && cores >= 6) return 'tinggi';
    if (isMobile && cores <= 4) return 'ringan';
    return 'sedang';
  }

  function renderGfxModal() {
    const rec = detectRecommendedGfx();
    const wrap = document.getElementById('gfx-modal-cards');
    wrap.innerHTML = '';
    ['ringan', 'sedang', 'tinggi'].forEach(key => {
      const m = DATA.modeGrafik[key];
      const card = document.createElement('button');
      card.className = 'gfx-card' + (key === rec ? ' recommended' : '');
      card.innerHTML = `
        ${key === rec ? '<span class="gfx-rec-pill">Disarankan</span>' : ''}
        <h3>Mode ${m.nama}</h3>
        <div class="target">${m.target}</div>
        <ul>
          <li><strong>Tekstur:</strong> ${m.tekstur}</li>
          <li><strong>Bayangan:</strong> ${m.bayangan}</li>
          <li><strong>Pantulan:</strong> ${m.pantulan}</li>
          <li><strong>Resolusi:</strong> DPR hingga ${m.dprMax.toFixed(1)}x</li>
        </ul>
      `;
      card.addEventListener('click', () => {
        setGraphicsMode(key);
        document.getElementById('gfx-modal').classList.add('hidden');
      });
      wrap.appendChild(card);
    });
  }

  document.getElementById('btn-open-gfx-modal').addEventListener('click', () => {
    document.getElementById('gfx-modal').classList.remove('hidden');
  });

  document.querySelectorAll('.gfx-switch').forEach(btn => {
    btn.addEventListener('click', () => setGraphicsMode(btn.dataset.gfx));
  });

  function setGraphicsMode(mode) {
    gfxMode = mode;
    document.querySelectorAll('.gfx-switch').forEach(b => b.classList.toggle('active', b.dataset.gfx === mode));
    document.getElementById('hud-gfx-status').innerHTML = `Grafik: <strong>${mode.toUpperCase()}</strong>`;
    if (threeReady) {
      applyGraphicsSettings();
      buildCurrentMap();
    }
    updateFooterInfo();
  }

  // ===================== MAP SELECTOR & INFO PANEL =====================
  function renderMapStrip() {
    const strip = document.getElementById('map-strip');
    strip.innerHTML = '';
    DATA.maps.forEach(m => {
      const btn = document.createElement('button');
      btn.className = 'map-tab' + (m.id === activeMapId ? ' active' : '');
      btn.innerHTML = `
        <div class="m-code">${m.kode} • ${m.kategori}</div>
        <div class="m-name">${m.nama}</div>
        <div class="m-tier">${m.tingkat > 0 ? 'Petualangan Tingkat ' + m.tingkat : m.levelRekomendasi.split('(')[0]}</div>
      `;
      btn.addEventListener('click', () => selectMap(m.id));
      strip.appendChild(btn);
    });
  }

  function getActiveMap() {
    return DATA.maps.find(m => m.id === activeMapId) || DATA.maps[0];
  }

  function selectMap(mapId) {
    activeMapId = mapId;
    const m = getActiveMap();
    const sp = m.titikDenah.spawnPemain[0] || [0, 8];
    playerPos = { x: sp[0], z: sp[1], yaw: Math.PI };
    document.getElementById('common-room-bar').classList.toggle('show', mapId === '06_common_room');
    document.getElementById('hud-map-title').innerHTML = `<strong>${m.kode}</strong> ${m.nama}`;
    renderMapStrip();
    renderInfoPanel();
    updateFooterInfo();
    if (threeReady) buildCurrentMap();
  }

  function updateFooterInfo() {
    const m = getActiveMap();
    const g = DATA.modeGrafik[gfxMode];
    document.getElementById('footer-reflection-info').innerHTML =
      `<strong>Bayangan &amp; Pantulan (${g.nama}):</strong> ${gfxMode === 'tinggi' ? 'Soft Shadows 2048px + Pantulan Cermin Real-Time' : (gfxMode === 'sedang' ? 'Shadows 1024px + Pantulan PBR Glossy' : 'Bayangan Hemat + Kilau Ringan')}`;
    document.getElementById('footer-arena-size').innerHTML =
      `<strong>Arena:</strong> ${m.ukuranArena.lebar}m × ${m.ukuranArena.panjang}m (${m.ukuranArena.bentuk})`;
  }

  function renderInfoPanel() {
    const m = getActiveMap();
    const panel = document.getElementById('map-info-panel');
    panel.innerHTML = `
      <div class="info-header">
        <h2>${m.kode}: ${m.nama}</h2>
        <div class="sub">${m.subjudul}</div>
        <div class="meta-chips">
          <span class="meta-chip">🎯 ${m.levelRekomendasi}</span>
          <span class="meta-chip">👥 ${m.kapasitasPemain}</span>
          <span class="meta-chip">📐 ${m.ukuranArena.lebar}m × ${m.ukuranArena.panjang}m</span>
        </div>
      </div>

      <div class="blueprint-box">
        <h3><span>Denah 2D Taktis &amp; Zona Map</span><span style="color:#94a3b8;font-weight:400;">Top-Down</span></h3>
        <canvas id="blueprint-canvas" width="420" height="240"></canvas>
      </div>

      <div class="criteria-block">
        <h4>Kriteria Visual HD (Tekstur, Bayangan &amp; Pantulan)</h4>
        <div class="criteria-kv">
          <div><strong>Suasana:</strong> ${m.suasana.deskripsi}</div>
          <div><strong>Tekstur Map:</strong> ${m.kriteriaVisual.teksturMap}</div>
          <div><strong>Bayangan:</strong> ${m.kriteriaVisual.bayangan}</div>
          <div><strong>Pantulan:</strong> ${m.kriteriaVisual.pantulan}</div>
        </div>
      </div>

      <div class="criteria-block">
        <h4>Benda-Benda Lingkungan (Props 3D)</h4>
        <ul>${m.kriteriaVisual.bendaLingkungan.map(b => `<li>${b}</li>`).join('')}</ul>
      </div>

      <div class="criteria-block">
        <h4>Gameplay, Musuh, Boss &amp; Hadiah</h4>
        <div class="criteria-kv" style="margin-bottom:6px;">
          <div><strong>Fungsi:</strong> ${m.gameplay.fungsi}</div>
          <div><strong>Musuh:</strong> ${m.gameplay.musuh.join(', ')}</div>
          <div><strong>Boss:</strong> ${m.gameplay.boss}</div>
        </div>
        <ul>${m.gameplay.hadiah.map(h => `<li>🏆 ${h}</li>`).join('')}</ul>
      </div>
    `;
    draw2DBlueprint(m);
  }

  function draw2DBlueprint(m) {
    const canvas = document.getElementById('blueprint-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Grid background
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(148,163,184,0.09)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    const cx = 135, cy = H / 2;
    const scale = 4.6;
    const rw = m.ukuranArena.lebar * scale;
    const rh = m.ukuranArena.panjang * scale;

    // Arena outline
    ctx.save();
    ctx.fillStyle = m.suasana.kabut;
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2;
    if (m.ukuranArena.bentuk.includes('Lingkaran') || m.ukuranArena.bentuk.includes('Melingkar')) {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(rw, rh) * 0.46, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else {
      ctx.fillRect(cx - rw * 0.44, cy - rh * 0.44, rw * 0.88, rh * 0.88);
      ctx.strokeRect(cx - rw * 0.44, cy - rh * 0.44, rw * 0.88, rh * 0.88);
    }

    // Reflective zone indicator
    ctx.fillStyle = m.id === '03_katakomba_bara' ? 'rgba(239,68,68,0.28)' : 'rgba(56,189,248,0.18)';
    if (m.id === '01_hutan_kabut') {
      ctx.beginPath(); ctx.arc(cx + 8 * scale * 0.85, cy + 1 * scale * 0.85, 22, 0, Math.PI * 2); ctx.fill();
    } else if (m.id === '03_katakomba_bara') {
      ctx.fillRect(cx - rw * 0.42, cy - rh * 0.42, 26, rh * 0.84);
      ctx.fillRect(cx + rw * 0.42 - 26, cy - rh * 0.42, 26, rh * 0.84);
    } else {
      ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.fill();
    }

    const toPx = (wx, wz) => [cx + wx * scale * 0.82, cy + wz * scale * 0.82];

    // Spawn markers (4 players)
    m.titikDenah.spawnPemain.forEach(p => {
      const [px, py] = toPx(p[0], p[1]);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
    });

    // Interaction / Boss / Portal markers
    const typeColors = { portal: '#38bdf8', trophy: '#facc15', mentor: '#a78bfa', target: '#f59e0b', boss: '#ef4444', water: '#06b6d4', lava: '#f97316' };
    m.titikDenah.interaksi.forEach(it => {
      const [px, py] = toPx(it.x, it.z);
      ctx.fillStyle = typeColors[it.tipe] || '#fff';
      ctx.beginPath(); ctx.arc(px, py, it.tipe === 'boss' ? 7 : 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '10px Segoe UI';
      ctx.fillText(it.nama, px + 8, py + 3);
    });
    ctx.restore();

    // Legend on right side
    const lx = 278;
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 11px Segoe UI';
    ctx.fillText('LEGENDA DENAH', lx, 28);

    const legend = [
      ['#22c55e', 'Spawn Tim (4 Pemain)'],
      ['#38bdf8', 'Portal / Waystone 4 Digit'],
      ['#ef4444', 'Boss / Kubu Lawan'],
      ['#a78bfa', 'Mentor / Altar / Cermin'],
      ['#f59e0b', 'Target / Pusat Arena'],
      ['rgba(56,189,248,0.5)', 'Zona Pantulan Utama']
    ];
    legend.forEach((item, idx) => {
      const ly = 50 + idx * 24;
      ctx.fillStyle = item[0];
      ctx.beginPath(); ctx.arc(lx + 6, ly - 3, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px Segoe UI';
      ctx.fillText(item[1], lx + 18, ly);
    });
  }

  // ===================== PROCEDURAL HD TEXTURES + BUMP MAPS =====================
  const texCache = {};
  function makeProceduralTexture(kind) {
    if (texCache[kind]) return texCache[kind];
    const size = 512;
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    const b = document.createElement('canvas'); b.width = size; b.height = size;
    const bctx = b.getContext('2d');

    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    if (kind === 'marble_velmoria' || kind === 'obsidian_mirror' || kind === 'sapphire_tile' || kind === 'duel_marble') {
      const baseBg = kind === 'obsidian_mirror' ? '#120b1f'
        : (kind === 'sapphire_tile' ? '#12214a' : (kind === 'duel_marble' ? '#2c3549' : '#171f33'));
      const tileAlt = kind === 'obsidian_mirror' ? '#1b112e'
        : (kind === 'sapphire_tile' ? '#192d61' : (kind === 'duel_marble' ? '#38445c' : '#202b44'));
      const veinCol = kind === 'obsidian_mirror' ? 'rgba(217,70,239,0.22)'
        : (kind === 'sapphire_tile' ? 'rgba(56,189,248,0.22)' : 'rgba(234,179,8,0.22)');

      ctx.fillStyle = baseBg;
      ctx.fillRect(0, 0, size, size);

      const step = 128;
      for (let gx = 0; gx < 4; gx++) {
        for (let gy = 0; gy < 4; gy++) {
          ctx.fillStyle = (gx + gy) % 2 === 0 ? baseBg : tileAlt;
          ctx.fillRect(gx * step, gy * step, step, step);
          bctx.fillStyle = '#b0b0b0';
          bctx.fillRect(gx * step + 4, gy * step + 4, step - 8, step - 8);
        }
      }
      // Veins
      for (let i = 0; i < 36; i++) {
        ctx.strokeStyle = veinCol;
        ctx.lineWidth = 1 + Math.random() * 2;
        ctx.beginPath();
        let x = Math.random() * size, y = Math.random() * size;
        ctx.moveTo(x, y);
        for (let s = 0; s < 5; s++) { x += (Math.random() - 0.5) * 120; y += (Math.random() - 0.5) * 120; ctx.lineTo(x, y); }
        ctx.stroke();
      }
      // Gold grout lines
      ctx.strokeStyle = kind === 'obsidian_mirror' ? 'rgba(217,70,239,0.45)' : 'rgba(234,179,8,0.38)';
      ctx.lineWidth = 3;
      bctx.strokeStyle = '#202020'; bctx.lineWidth = 5;
      for (let i = 0; i <= size; i += step) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
        bctx.beginPath(); bctx.moveTo(i, 0); bctx.lineTo(i, size); bctx.stroke();
        bctx.beginPath(); bctx.moveTo(0, i); bctx.lineTo(size, i); bctx.stroke();
      }
    } else if (kind === 'forest_moss') {
      ctx.fillStyle = '#173024';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 900; i++) {
        const x = Math.random() * size, y = Math.random() * size, r = 2 + Math.random() * 11;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(34,84,61,0.55)' : (i % 5 === 0 ? 'rgba(74,222,128,0.12)' : 'rgba(20,42,32,0.6)');
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        bctx.fillStyle = i % 2 === 0 ? 'rgba(200,200,200,0.3)' : 'rgba(50,50,50,0.3)';
        bctx.beginPath(); bctx.arc(x, y, r, 0, Math.PI * 2); bctx.fill();
      }
    } else if (kind === 'volcanic_stone') {
      ctx.fillStyle = '#1b1414';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 420; i++) {
        const x = Math.random() * size, y = Math.random() * size, r = 6 + Math.random() * 20;
        ctx.fillStyle = i % 2 === 0 ? '#241b1b' : '#151010';
        ctx.fillRect(x, y, r, r * 0.8);
        bctx.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#555555';
        bctx.fillRect(x, y, r, r * 0.8);
      }
      // Glowing lava veins in cracks
      for (let v = 0; v < 18; v++) {
        ctx.strokeStyle = 'rgba(249,115,22,0.55)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        let x = Math.random() * size, y = Math.random() * size;
        ctx.moveTo(x, y);
        for (let s = 0; s < 5; s++) { x += (Math.random() - 0.5) * 90; y += (Math.random() - 0.5) * 90; ctx.lineTo(x, y); }
        ctx.stroke();
      }
    } else if (kind === 'lava_flow') {
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, '#991b1b'); grad.addColorStop(0.5, '#ea580c'); grad.addColorStop(1, '#facc15');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(254,240,138,0.45)' : 'rgba(69,10,10,0.5)';
        ctx.beginPath(); ctx.ellipse(Math.random() * size, Math.random() * size, 35, 12, Math.random(), 0, Math.PI * 2); ctx.fill();
      }
    } else if (kind === 'castle_stone' || kind === 'wood_warm') {
      ctx.fillStyle = kind === 'wood_warm' ? '#4a2e1b' : '#2a3346';
      ctx.fillRect(0, 0, size, size);
      const rows = kind === 'wood_warm' ? 16 : 8;
      const rh = size / rows;
      for (let r = 0; r < rows; r++) {
        ctx.fillStyle = r % 2 === 0 ? (kind === 'wood_warm' ? '#573621' : '#313c52') : (kind === 'wood_warm' ? '#432918' : '#262f42');
        ctx.fillRect(0, r * rh, size, rh - 2);
        bctx.fillStyle = '#a0a0a0';
        bctx.fillRect(0, r * rh + 2, size, rh - 4);
      }
    }

    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;
    const bump = new THREE.CanvasTexture(b);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;

    texCache[kind] = { map, bump };
    return texCache[kind];
  }

  // ===================== THREE.JS INIT =====================
  function initThree() {
    if (typeof THREE === 'undefined') {
      document.getElementById('hud-controls-tip').textContent = 'Three.js butuh internet untuk preview 3D; Denah 2D & Kriteria tetap aktif.';
      return;
    }

    const container = document.getElementById('map-three-container');
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(46, container.clientWidth / container.clientHeight, 0.2, 220);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Lightweight procedural studio PMREM environment map for PBR reflections
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x162038);
      const l1 = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfde68a }));
      l1.position.set(8, 10, 6); envScene.add(l1);
      const l2 = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      l2.position.set(-8, 6, -8); envScene.add(l2);
      const l3 = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 12), new THREE.MeshBasicMaterial({ color: 0xd946ef }));
      l3.position.set(0, 12, -10); envScene.add(l3);
      envMap = pmrem.fromScene(envScene).texture;
      scene.environment = envMap;
      pmrem.dispose();
    } catch { /* fallback ok */ }

    clock = new THREE.Clock();

    hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e1b4b, 0.72);
    scene.add(hemiLight);

    dirLight = new THREE.DirectionalLight(0xfff1d0, 1.35);
    dirLight.position.set(16, 26, 14);
    dirLight.castShadow = true;
    dirLight.shadow.camera.left = -26;
    dirLight.shadow.camera.right = 26;
    dirLight.shadow.camera.top = 26;
    dirLight.shadow.camera.bottom = -26;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 80;
    dirLight.shadow.bias = -0.0006;
    scene.add(dirLight);

    mapRoot = new THREE.Group();
    scene.add(mapRoot);

    setupCameraControls(container);
    setupJoystick();
    window.addEventListener('resize', onResize);

    threeReady = true;
    applyGraphicsSettings();
    buildCurrentMap();
    animate();
  }

  function applyGraphicsSettings() {
    if (!threeReady) return;
    const cfg = DATA.modeGrafik[gfxMode];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg.dprMax));
    if (gfxMode === 'ringan') {
      renderer.shadowMap.enabled = false;
      scene.environment = null;
    } else if (gfxMode === 'sedang') {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      dirLight.shadow.mapSize.set(1024, 1024);
      scene.environment = envMap;
    } else {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      dirLight.shadow.mapSize.set(2048, 2048);
      scene.environment = envMap;
    }
    if (dirLight.shadow.map) { dirLight.shadow.map.dispose(); dirLight.shadow.map = null; }
  }

  function onResize() {
    if (!threeReady) return;
    const c = document.getElementById('map-three-container');
    if (!c.clientWidth || !c.clientHeight) return;
    camera.aspect = c.clientWidth / c.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(c.clientWidth, c.clientHeight);
  }

  // ===================== CAMERA & HYBRID WALK CONTROLS =====================
  function setupCameraControls(container) {
    let dragPtrId = null, lx = 0, ly = 0;

    container.addEventListener('pointerdown', e => {
      // Ignore joystick zone in hybrid mode
      if (e.target.closest('#joystick-zone')) return;
      // In hybrid mode, ignore bottom-right gesture preview pad so user feels exact hybrid camera area!
      if (camMode === 'hybrid') {
        const rect = container.getBoundingClientRect();
        const rx = e.clientX - rect.left;
        const ry = e.clientY - rect.top;
        if (rx > rect.width - 175 && ry > rect.height - 135) return;
      }
      dragPtrId = e.pointerId;
      lx = e.clientX; ly = e.clientY;
    });

    window.addEventListener('pointermove', e => {
      if (dragPtrId !== e.pointerId) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      orbitYaw -= dx * 0.0075;
      orbitPitch = Math.max(0.24, Math.min(1.25, orbitPitch + dy * 0.0055));
    });

    window.addEventListener('pointerup', e => { if (dragPtrId === e.pointerId) dragPtrId = null; });
    window.addEventListener('pointercancel', e => { if (dragPtrId === e.pointerId) dragPtrId = null; });

    container.addEventListener('wheel', e => {
      e.preventDefault();
      orbitRadius = Math.max(8, Math.min(44, orbitRadius + e.deltaY * 0.02));
    }, { passive: false });

    window.addEventListener('keydown', e => { keys[e.code] = true; });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
  }

  function setupJoystick() {
    const zone = document.getElementById('joystick-zone');
    const knob = document.getElementById('joystick-knob');
    let jPtr = null;
    const maxR = 38;

    function updateKnob(clientX, clientY) {
      const r = zone.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      moveInput.x = dx / maxR;
      moveInput.y = dy / maxR;
    }

    zone.addEventListener('pointerdown', e => {
      e.stopPropagation();
      jPtr = e.pointerId;
      zone.setPointerCapture(jPtr);
      updateKnob(e.clientX, e.clientY);
    });
    zone.addEventListener('pointermove', e => {
      if (jPtr !== e.pointerId) return;
      updateKnob(e.clientX, e.clientY);
    });
    const endJoy = e => {
      if (jPtr !== e.pointerId) return;
      jPtr = null;
      moveInput.x = 0; moveInput.y = 0;
      knob.style.transform = 'translate(0px, 0px)';
    };
    zone.addEventListener('pointerup', endJoy);
    zone.addEventListener('pointercancel', endJoy);
  }

  // Toolbar camera buttons
  document.getElementById('cam-orbit').addEventListener('click', () => setCamMode('orbit'));
  document.getElementById('cam-hybrid').addEventListener('click', () => setCamMode('hybrid'));
  document.getElementById('cam-top').addEventListener('click', () => setCamMode('top'));

  document.querySelectorAll('.dist-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      camDistMode = btn.dataset.dist;
      document.querySelectorAll('.dist-btn').forEach(b => b.classList.toggle('active', b.dataset.dist === camDistMode));
      if (camMode === 'orbit') {
        orbitRadius = camDistMode === 'dekat' ? 14 : (camDistMode === 'luas' ? 32 : 23);
      }
    });
  });

  document.querySelectorAll('.cr-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      commonRoomTheme = btn.dataset.cr;
      document.querySelectorAll('.cr-btn').forEach(b => b.classList.toggle('active', b.dataset.cr === commonRoomTheme));
      if (activeMapId === '06_common_room' && threeReady) buildCurrentMap();
    });
  });

  const enterDoorBtn = document.getElementById('btn-enter-house-door');
  if (enterDoorBtn) {
    enterDoorBtn.addEventListener('click', () => {
      if (!nearestDoor) return;
      commonRoomTheme = nearestDoor.house;
      document.querySelectorAll('.cr-btn').forEach(b => b.classList.toggle('active', b.dataset.cr === commonRoomTheme));
      selectMap('06_common_room');
    });
  }

  function setCamMode(mode) {
    camMode = mode;
    document.getElementById('cam-orbit').classList.toggle('active', mode === 'orbit');
    document.getElementById('cam-hybrid').classList.toggle('active', mode === 'hybrid');
    document.getElementById('cam-top').classList.toggle('active', mode === 'top');

    const isHybrid = mode === 'hybrid';
    document.getElementById('joystick-zone').classList.toggle('show', isHybrid);
    document.getElementById('gesture-preview-pad').classList.toggle('show', isHybrid);
    if (playerGroup) playerGroup.visible = isHybrid;
    if (playerMirror) playerMirror.visible = isHybrid && gfxMode === 'tinggi';

    if (mode === 'top') {
      orbitPitch = 1.38;
      orbitRadius = 34;
    } else if (mode === 'orbit') {
      orbitPitch = 0.6;
      orbitRadius = camDistMode === 'dekat' ? 14 : (camDistMode === 'luas' ? 32 : 23);
    } else {
      orbitPitch = 0.52;
    }

    document.getElementById('hud-controls-tip').textContent = isHybrid
      ? 'Uji Kamera Hybrid: Jalan pakai Analog Kiri / WASD • Geser area atas/tengah untuk putar kamera 360°'
      : 'Geser layar untuk putar 360° • Scroll untuk zoom • Pilih "Uji Jalan & Kamera Hybrid" untuk tes berjalan';
  }

  // ===================== MAP 3D BUILDERS =====================
  function matPBR(color, opts = {}) {
    const o = {
      color: new THREE.Color(color),
      roughness: opts.roughness ?? 0.55,
      metalness: opts.metalness ?? 0.15
    };
    if (opts.tex) {
      const t = makeProceduralTexture(opts.tex);
      const mapClone = t.map.clone();
      mapClone.needsUpdate = true;
      mapClone.repeat.set(opts.repeat || 4, opts.repeat || 4);
      o.map = mapClone;
      if (gfxMode !== 'ringan') {
        const bumpClone = t.bump.clone();
        bumpClone.needsUpdate = true;
        bumpClone.repeat.set(opts.repeat || 4, opts.repeat || 4);
        o.bumpMap = bumpClone;
        o.bumpScale = opts.bumpScale ?? 0.08;
      }
    }
    if (opts.emissive) {
      o.emissive = new THREE.Color(opts.emissive);
      o.emissiveIntensity = opts.emissiveIntensity ?? (gfxMode === 'tinggi' ? 1.5 : 1.0);
    }
    if (opts.transparent) { o.transparent = true; o.opacity = opts.opacity ?? 0.82; }
    if (opts.side) o.side = opts.side;
    return new THREE.MeshStandardMaterial(o);
  }

  function buildMiniWizardMesh() {
    const g = new THREE.Group();
    const shadow = gfxMode !== 'ringan';
    const add = (geo, mat, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = shadow; m.receiveShadow = shadow;
      g.add(m); return m;
    };
    // Contact shadow for Ringan mode
    if (gfxMode === 'ringan') {
      const sh = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4 }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);
    }
    add(new THREE.CylinderGeometry(0.24, 0.34, 1.05, 12), matPBR('#172033', { roughness: 0.6 }), 0, 0.56, 0);
    add(new THREE.BoxGeometry(0.14, 0.35, 0.08), matPBR('#b91c1c'), 0, 0.78, 0.22);
    add(new THREE.SphereGeometry(0.24, 14, 12), matPBR('#f7d7c4'), 0, 1.32, 0);
    add(new THREE.SphereGeometry(0.26, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), matPBR('#6b231b'), 0, 1.36, -0.02);
    // Cloak back
    add(new THREE.BoxGeometry(0.46, 0.85, 0.08), matPBR('#b91c1c', { roughness: 0.7 }), 0, 0.62, -0.22);
    // Glowing Wand
    add(new THREE.CylinderGeometry(0.02, 0.03, 0.7, 6), matPBR('#5c3a21'), 0.36, 0.88, 0.32).rotation.x = Math.PI / 3;
    const tip = add(new THREE.OctahedronGeometry(0.08, 0), matPBR('#ff9f43', { emissive: '#ff7b00', emissiveIntensity: 1.8 }), 0.36, 1.06, 0.62);
    if (gfxMode !== 'ringan') {
      const pl = new THREE.PointLight(0xff9f43, 1.1, 6);
      tip.add(pl);
    }
    return g;
  }

  function buildCurrentMap() {
    while (mapRoot.children.length > 0) mapRoot.remove(mapRoot.children[0]);
    animatedItems = [];
    mansionDoors = [];
    nearestDoor = null;
    const doorBanner = document.getElementById('door-interact-banner');
    if (doorBanner) doorBanner.style.display = 'none';
    reflectMirrorGroup = null;

    const m = getActiveMap();
    scene.background = new THREE.Color(m.suasana.langit);
    scene.fog = new THREE.FogExp2(new THREE.Color(m.suasana.kabut), m.suasana.kepadatanKabut);
    dirLight.color = new THREE.Color(m.suasana.cahayaUtama);
    hemiLight.color = new THREE.Color(m.suasana.cahayaUtama);

    // Group holding all reflectable 3D props (pillars, portals, trees, banners, etc.)
    const propsGroup = new THREE.Group();
    mapRoot.add(propsGroup);

    const shadow = gfxMode !== 'ringan';
    const addProp = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = propsGroup) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = shadow;
      mesh.receiveShadow = shadow;
      parent.add(mesh);
      return mesh;
    };

    const addTorchFlame = (x, y, z, color = '#ff8c24', parent = propsGroup) => {
      const flame = addProp(new THREE.ConeGeometry(0.16, 0.45, 7), matPBR(color, { emissive: color, emissiveIntensity: 2.0 }), x, y, z, 0, 0, 0, parent);
      flame.castShadow = false;
      animatedItems.push({ obj: flame, type: 'flicker', baseY: y });
      if (gfxMode === 'tinggi') {
        const pl = new THREE.PointLight(new THREE.Color(color), 0.75, 11);
        pl.position.set(x, y + 0.2, z);
        mapRoot.add(pl);
      }
      return flame;
    };

    const addReflectiveFloor = (geo, texKind, color, repeat, mirrorOpacity = 0.76, posX = 0, posZ = 0, posY = 0) => {
      const isMirror = gfxMode === 'tinggi';
      const rough = gfxMode === 'tinggi' ? 0.1 : (gfxMode === 'sedang' ? 0.24 : 0.65);
      const metal = gfxMode === 'tinggi' ? 0.55 : (gfxMode === 'sedang' ? 0.38 : 0.12);
      const mat = matPBR(color, {
        tex: texKind,
        repeat,
        roughness: rough,
        metalness: metal,
        transparent: isMirror,
        opacity: isMirror ? mirrorOpacity : 1.0
      });
      const floor = new THREE.Mesh(geo, mat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(posX, posY, posZ);
      floor.receiveShadow = shadow;
      mapRoot.add(floor);

      // Dark backing plane far below mirror so reflection layer renders crisply
      if (isMirror) {
        const back = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(m.suasana.langit).multiplyScalar(0.35) }));
        back.rotation.x = -Math.PI / 2;
        back.position.set(posX, -18, posZ);
        mapRoot.add(back);
      }
      return floor;
    };

    const addAmbientParticles = (color, countBase, spread, height, rise = false) => {
      const count = Math.max(12, Math.floor(countBase * DATA.modeGrafik[gfxMode].partikelSkala));
      const pGeo = new THREE.BufferGeometry();
      const arr = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        arr[i * 3] = (Math.random() - 0.5) * spread;
        arr[i * 3 + 1] = 0.5 + Math.random() * height;
        arr[i * 3 + 2] = (Math.random() - 0.5) * spread;
      }
      pGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const pts = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: new THREE.Color(color), size: gfxMode === 'tinggi' ? 0.18 : 0.14, transparent: true, opacity: 0.8 }));
      mapRoot.add(pts);
      animatedItems.push({ obj: pts, type: rise ? 'rise' : 'drift', maxH: height + 1 });
    };

    // ---------------- MAP-00A: MANSION VELMORIA — GERBANG 4 PINTU ASRAMA ----------------
    if (m.id === '00a_mansion_gerbang') {
      addReflectiveFloor(new THREE.PlaneGeometry(38, 32), 'marble_velmoria', '#ffffff', 6, 0.74);

      const wallMat = matPBR('#363f54', { tex: 'castle_stone', repeat: 4, roughness: 0.72 });
      const goldMat = matPBR('#eab308', { roughness: 0.28, metalness: 0.86 });
      const woodMat = matPBR('#4a2c1d', { tex: 'wood_warm', repeat: 2, roughness: 0.7 });

      // Grand Mansion Back Wall + Upper Balcony & Side Wing Walls
      addProp(new THREE.BoxGeometry(38, 12.5, 1.2), wallMat, 0, 6.25, -14.2);
      addProp(new THREE.BoxGeometry(1.2, 12.5, 32), wallMat, -18.5, 6.25, 0);
      addProp(new THREE.BoxGeometry(1.2, 12.5, 32), wallMat, 18.5, 6.25, 0);

      // Upper Mansion Balcony Ledge & Decorative Railings
      addProp(new THREE.BoxGeometry(36, 0.55, 3.2), wallMat, 0, 8.2, -12.4);
      addProp(new THREE.BoxGeometry(36, 0.22, 0.25), goldMat, 0, 9.4, -10.9);
      for (let rx = -16; rx <= 16; rx += 2.0) {
        addProp(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 6), goldMat, rx, 8.85, -10.9);
      }

      // Twin Grand Mansion Side Staircases leading up left & right
      [-15.2, 15.2].forEach(sx => {
        for (let st = 0; st < 8; st++) {
          addProp(new THREE.BoxGeometry(3.2, 0.45, 1.1), wallMat, sx, 0.22 + st * 0.45, 4 - st * 1.1);
          addProp(new THREE.BoxGeometry(2.2, 0.05, 1.12), matPBR('#7f1d1d', { roughness: 0.85 }), sx, 0.46 + st * 0.45, 4 - st * 1.1);
        }
        addTorchFlame(sx + (sx < 0 ? 1.8 : -1.8), 4.2, 4.2, '#fde047');
        addTorchFlame(sx + (sx < 0 ? 1.8 : -1.8), 5.6, -4.2, '#fde047');
      });

      // Central Sorting / Arrival Seal on Marble Floor
      const sealOuter = addProp(new THREE.TorusGeometry(3.2, 0.09, 8, 48), goldMat, 0, 0.08, 1.8, Math.PI / 2);
      const sealInner = addProp(new THREE.TorusGeometry(2.3, 0.06, 8, 36), matPBR('#fde68a', { emissive: '#eab308', emissiveIntensity: 1.4 }), 0, 0.1, 1.8, Math.PI / 2);
      animatedItems.push({ obj: sealOuter, type: 'spinZ' });
      animatedItems.push({ obj: sealInner, type: 'spinZ' });

      // Colossal Floating Crystal Chandelier Overhead
      const chand = new THREE.Group();
      chand.position.set(0, 9.2, 0.5);
      propsGroup.add(chand);
      addProp(new THREE.TorusGeometry(2.8, 0.12, 8, 32), goldMat, 0, 0, 0, Math.PI / 2, 0, 0, chand);
      addProp(new THREE.TorusGeometry(1.6, 0.09, 8, 24), goldMat, 0, -0.7, 0, Math.PI / 2, 0, 0, chand);
      addProp(new THREE.OctahedronGeometry(0.6, 0), matPBR('#fef08a', { emissive: '#f59e0b', emissiveIntensity: 2.2 }), 0, -1.2, 0, 0, 0, 0, chand);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        addProp(new THREE.SphereGeometry(0.16, 8, 8), matPBR('#fffbeb', { emissive: '#fde047', emissiveIntensity: 2.3 }), Math.cos(a) * 2.8, 0.25, Math.sin(a) * 2.8, 0, 0, 0, chand);
      }
      animatedItems.push({ obj: chand, type: 'spinY' });

      // -------- 4 PINTU BESAR ASRAMA (PYRENDOR, VESPERYN, AETHERIS, ALDERHART) --------
      const doorSpecs = [
        {
          house: 'pyrendor', nama: 'Pintu Besar Pyrendor', mentor: 'Prof. Gideon Hale • Menara Batu Berperapian',
          x: -11.5, z: -9.4, ry: 0.28, frame: '#5c1d1d', doorCol: '#7f1d1d', trim: '#f59e0b', glow: '#ff5500', carpet: '#991b1b'
        },
        {
          house: 'vesperyn', nama: 'Pintu Besar Vesperyn', mentor: 'Madam Selene Vane • Perpustakaan Bawah Danau',
          x: -4.0, z: -11.4, ry: 0.08, frame: '#162925', doorCol: '#064e3b', trim: '#cbd5e1', glow: '#10b981', carpet: '#065f46'
        },
        {
          house: 'aetheris', nama: 'Pintu Besar Aetheris', mentor: 'Prof. Thaddeus Mercer • Observatorium Bintang',
          x: 4.0, z: -11.4, ry: -0.08, frame: '#162447', doorCol: '#1e3a8a', trim: '#d97706', glow: '#38bdf8', carpet: '#1d4ed8'
        },
        {
          house: 'alderhart', nama: 'Pintu Besar Alderhart', mentor: 'Prof. Brielle Oakhart • Rumah Kaca Hangat',
          x: 11.5, z: -9.4, ry: -0.28, frame: '#453018', doorCol: '#78350f', trim: '#fde047', glow: '#84cc16', carpet: '#b45309'
        }
      ];

      doorSpecs.forEach(d => {
        const dg = new THREE.Group();
        dg.position.set(d.x, 0, d.z);
        dg.rotation.y = d.ry;
        propsGroup.add(dg);

        const fMat = matPBR(d.frame, { tex: 'castle_stone', repeat: 1, roughness: 0.55, metalness: 0.25 });
        const dMat = matPBR(d.doorCol, { tex: 'wood_warm', repeat: 1, roughness: 0.45, metalness: 0.25 });
        const tMat = matPBR(d.trim, { roughness: 0.25, metalness: 0.88 });
        const gMat = matPBR(d.glow, { emissive: d.glow, emissiveIntensity: 2.0 });

        // Towering Grand Stone-Metal Door Frame (Height ~6.6m, Width ~4.8m)
        addProp(new THREE.BoxGeometry(0.85, 6.4, 1.3), fMat, -2.25, 3.2, 0, 0, 0, 0, dg);
        addProp(new THREE.BoxGeometry(0.85, 6.4, 1.3), fMat, 2.25, 3.2, 0, 0, 0, 0, dg);
        addProp(new THREE.BoxGeometry(5.8, 1.05, 1.5), fMat, 0, 6.45, 0, 0, 0, 0, dg);
        // Ornamental Arch Crest & Glowing Emblem above door
        addProp(new THREE.TorusGeometry(0.82, 0.11, 8, 24), tMat, 0, 7.45, 0.35, 0, 0, 0, dg);
        const crest = addProp(new THREE.OctahedronGeometry(0.45, 0), gMat, 0, 7.45, 0.35, 0, 0, 0, dg);
        animatedItems.push({ obj: crest, type: 'spinY' });

        // Glowing Portal Light Sheet behind doors (revealed when twin doors swing open!)
        addProp(new THREE.PlaneGeometry(3.6, 5.8), matPBR(d.glow, { emissive: d.glow, emissiveIntensity: 2.2, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), 0, 2.95, -0.35, 0, 0, 0, dg);

        // Twin Hinged Grand Doors (Left & Right Pivots!)
        const leftPivot = new THREE.Group();
        leftPivot.position.set(-1.82, 0, 0.15);
        dg.add(leftPivot);
        addProp(new THREE.BoxGeometry(1.78, 5.85, 0.28), dMat, 0.9, 2.92, 0, 0, 0, 0, leftPivot);
        addProp(new THREE.BoxGeometry(1.45, 4.9, 0.32), tMat, 0.9, 2.92, 0, 0, 0, 0, leftPivot);
        addProp(new THREE.BoxGeometry(1.22, 4.6, 0.34), dMat, 0.9, 2.92, 0, 0, 0, 0, leftPivot);
        addProp(new THREE.SphereGeometry(0.11, 8, 8), tMat, 1.62, 2.75, 0.24, 0, 0, 0, leftPivot);

        const rightPivot = new THREE.Group();
        rightPivot.position.set(1.82, 0, 0.15);
        dg.add(rightPivot);
        addProp(new THREE.BoxGeometry(1.78, 5.85, 0.28), dMat, -0.9, 2.92, 0, 0, 0, 0, rightPivot);
        addProp(new THREE.BoxGeometry(1.45, 4.9, 0.32), tMat, -0.9, 2.92, 0, 0, 0, 0, rightPivot);
        addProp(new THREE.BoxGeometry(1.22, 4.6, 0.34), dMat, -0.9, 2.92, 0, 0, 0, 0, rightPivot);
        addProp(new THREE.SphereGeometry(0.11, 8, 8), tMat, -1.62, 2.75, 0.24, 0, 0, 0, rightPivot);

        // Flanking Elemental Torches / Crystal Pillars in front of each door
        [-2.75, 2.75].forEach(fx => {
          addProp(new THREE.CylinderGeometry(0.22, 0.32, 2.4, 8), fMat, fx, 1.2, 0.95, 0, 0, 0, dg);
          addProp(new THREE.ConeGeometry(0.24, 0.65, 7), gMat, fx, 2.75, 0.95, 0, 0, 0, dg);
        });

        // Carpet Runner from Sorting Seal (0, 1.8) straight to this House Door!
        const dx = d.x - 0, dz = (d.z + 1.4) - 1.8;
        const cLen = Math.hypot(dx, dz);
        const cAng = Math.atan2(dx, dz);
        const midX = dx * 0.5, midZ = 1.8 + dz * 0.5;
        addProp(new THREE.BoxGeometry(2.1, 0.035, cLen), matPBR(d.carpet, { roughness: 0.85 }), midX, 0.02, midZ, 0, cAng, 0);
        addProp(new THREE.BoxGeometry(2.32, 0.02, cLen), tMat, midX, 0.012, midZ, 0, cAng, 0);

        mansionDoors.push({
          house: d.house,
          nama: d.nama,
          mentor: d.mentor,
          x: d.x,
          z: d.z + 1.5,
          leftPivot,
          rightPivot,
          openAmt: 0
        });
      });

      addAmbientParticles('#fde68a', 95, 32, 9);
    }

    // ---------------- MAP-00: AULA BESAR AKADEMI VELMORIA ----------------
    else if (m.id === '00_aula_akademi') {
      addReflectiveFloor(new THREE.PlaneGeometry(34, 34), 'marble_velmoria', '#ffffff', 5, 0.78);
      // Center ornate carpet runner
      addProp(new THREE.BoxGeometry(4.4, 0.04, 24), matPBR('#7f1d1d', { roughness: 0.85 }), 0, 0.02, 0);
      addProp(new THREE.BoxGeometry(4.8, 0.03, 24.4), matPBR('#eab308', { roughness: 0.35, metalness: 0.8 }), 0, 0.015, 0);

      // 8 Stone Pillars + Torches
      const stoneMat = matPBR('#7a879e', { tex: 'castle_stone', repeat: 2, roughness: 0.7 });
      const goldMat = matPBR('#eab308', { roughness: 0.3, metalness: 0.85 });
      [-11, 11].forEach(px => {
        [-11, -3.5, 4, 11].forEach(pz => {
          addProp(new THREE.CylinderGeometry(0.65, 0.78, 9.5, 12), stoneMat, px, 4.75, pz);
          addProp(new THREE.BoxGeometry(1.8, 0.55, 1.8), stoneMat, px, 0.28, pz);
          addProp(new THREE.TorusGeometry(0.75, 0.09, 8, 18), goldMat, px, 2.6, pz, Math.PI / 2);
          addTorchFlame(px + (px < 0 ? 0.9 : -0.9), 3.6, pz, '#ff9f43');
        });
      });

      // 4 House Banners (Pyrendor, Vesperyn, Aetheris, Alderhart)
      const banners = [
        { x: -13.5, z: -7, col: '#b91c1c' },
        { x: 13.5, z: -7, col: '#047857' },
        { x: -13.5, z: 5, col: '#1d4ed8' },
        { x: 13.5, z: 5, col: '#b45309' }
      ];
      banners.forEach(bn => {
        addProp(new THREE.BoxGeometry(0.18, 4.8, 2.2), matPBR(bn.col, { roughness: 0.7 }), bn.x, 5.2, bn.z);
        addProp(new THREE.BoxGeometry(0.24, 0.25, 2.5), goldMat, bn.x, 7.6, bn.z);
        // Mentor pedestal
        addProp(new THREE.CylinderGeometry(1.1, 1.3, 0.3, 12), stoneMat, bn.x * 0.75, 0.15, bn.z);
        addProp(new THREE.TorusGeometry(1.15, 0.05, 8, 24), matPBR(bn.col, { emissive: bn.col, emissiveIntensity: 1.3 }), bn.x * 0.75, 0.34, bn.z, Math.PI / 2);
      });

      // Waystone 4-Digit Portal at center
      addProp(new THREE.CylinderGeometry(2.2, 2.6, 0.35, 20), stoneMat, 0, 0.18, 0);
      const portalRing = addProp(new THREE.TorusGeometry(1.6, 0.12, 10, 32), matPBR('#38bdf8', { emissive: '#38bdf8', emissiveIntensity: 1.8 }), 0, 2.3, 0);
      const portalCore = addProp(new THREE.OctahedronGeometry(0.55, 0), matPBR('#fde68a', { emissive: '#f59e0b', emissiveIntensity: 2.0 }), 0, 2.3, 0);
      animatedItems.push({ obj: portalRing, type: 'spinY' });
      animatedItems.push({ obj: portalCore, type: 'floatSpin', baseY: 2.3 });

      // House Cup Trophy Podium at North
      addProp(new THREE.BoxGeometry(6, 0.7, 3.2), stoneMat, 0, 0.35, -12.5);
      const cup = addProp(new THREE.CylinderGeometry(0.65, 0.35, 1.25, 14), goldMat, 0, 1.45, -12.5);
      addProp(new THREE.OctahedronGeometry(0.32, 0), matPBR('#fde047', { emissive: '#eab308', emissiveIntensity: 1.8 }), 0, 2.4, -12.5);
      animatedItems.push({ obj: cup, type: 'spinY' });

      // Floating Candles (extra props on Medium & High!)
      const candleCount = gfxMode === 'ringan' ? 6 : 16;
      for (let i = 0; i < candleCount; i++) {
        const cx = (Math.random() - 0.5) * 20;
        const cz = (Math.random() - 0.5) * 20;
        const cy = 5.2 + Math.random() * 2.4;
        const cMesh = addProp(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 8), matPBR('#fefce8'), cx, cy, cz);
        addProp(new THREE.ConeGeometry(0.08, 0.22, 6), matPBR('#fde047', { emissive: '#f59e0b', emissiveIntensity: 2.2 }), cx, cy + 0.38, cz);
        animatedItems.push({ obj: cMesh, type: 'bob', baseY: cy, phase: i });
      }
      addAmbientParticles('#fde68a', 90, 28, 7);
    }

    // ---------------- MAP-01: HUTAN KABUT VELMORIA ----------------
    else if (m.id === '01_hutan_kabut') {
      // Forest ground with circular cutout at Magic Spring Pool (8.5, 1.0) so mirror reflections shine through!
      const gShape = new THREE.Shape();
      gShape.moveTo(-21, -21); gShape.lineTo(21, -21); gShape.lineTo(21, 21); gShape.lineTo(-21, 21); gShape.closePath();
      const hole = new THREE.Path();
      hole.absarc(8.5, -1.0, 5.15, 0, Math.PI * 2, true);
      gShape.holes.push(hole);
      const ground = new THREE.Mesh(
        new THREE.ShapeGeometry(gShape),
        matPBR('#ffffff', { tex: 'forest_moss', repeat: 0.18, roughness: 0.88, metalness: 0.04 })
      );
      ground.rotation.x = -Math.PI / 2; ground.receiveShadow = shadow;
      mapRoot.add(ground);

      // Stone path
      for (let z = -12; z <= 14; z += 2.3) {
        addProp(new THREE.CylinderGeometry(1.4, 1.55, 0.14, 7), matPBR('#64748b', { tex: 'castle_stone', repeat: 1, roughness: 0.8 }), Math.sin(z * 0.2) * 1.6, 0.07, z);
      }

      // Reflective Magic Spring Pool on East side!
      const poolGeo = new THREE.CircleGeometry(5.2, 32);
      addReflectiveFloor(poolGeo, 'sapphire_tile', '#38bdf8', 2, 0.62, 8.5, 1.0, 0.01);
      addProp(new THREE.TorusGeometry(5.2, 0.28, 8, 32), matPBR('#475569', { roughness: 0.85 }), 8.5, 0.12, 1.0, Math.PI / 2);
      // Glowing water crystal in pool
      const wCrys = addProp(new THREE.OctahedronGeometry(0.55, 0), matPBR('#34d399', { emissive: '#10b981', emissiveIntensity: 1.9 }), 8.5, 1.1, 1.0);
      animatedItems.push({ obj: wCrys, type: 'floatSpin', baseY: 1.1 });

      // Ancient Forest Trees (Instanced-feel ring)
      const trunkMat = matPBR('#4a3222', { tex: 'wood_warm', repeat: 1, roughness: 0.9 });
      const leafMat = matPBR('#164e3a', { roughness: 0.8 });
      const treeCoords = [
        [-14, -13], [-10, -14], [-15, -7], [-14, 0], [-15, 7], [-13, 13], [-7, 14],
        [14, -13], [10, -14], [15, -7], [15, 7], [13, 13], [7, 14], [-11, -3], [11, -9], [-12, 9], [12, 10], [-6, -15], [6, -15], [-16, -2], [16, 2], [-9, 11]
      ];
      treeCoords.forEach(([tx, tz], i) => {
        const h = 4.2 + (i % 3) * 1.2;
        addProp(new THREE.CylinderGeometry(0.32, 0.52, h, 8), trunkMat, tx, h / 2, tz);
        addProp(new THREE.ConeGeometry(2.1, 3.8, 8), leafMat, tx, h + 0.8, tz);
        addProp(new THREE.ConeGeometry(1.55, 2.8, 8), leafMat, tx, h + 2.4, tz);
      });

      // Ruined Stone Archway & 6 Warm Forest Lanterns
      const ruinMat = matPBR('#64748b', { tex: 'castle_stone', repeat: 2, roughness: 0.78 });
      addProp(new THREE.BoxGeometry(1.1, 5.2, 1.1), ruinMat, -2.6, 2.6, -10.5);
      addProp(new THREE.BoxGeometry(1.1, 5.2, 1.1), ruinMat, 2.6, 2.6, -10.5);
      addProp(new THREE.BoxGeometry(6.8, 1.0, 1.3), ruinMat, 0, 5.4, -10.5);
      addProp(new THREE.TorusGeometry(2.8, 0.08, 8, 28), matPBR('#34d399', { emissive: '#10b981', emissiveIntensity: 1.5 }), 0, 0.1, -11, Math.PI / 2);

      [[-4, 10], [4, 10], [-4.5, 2], [4.5, -4], [-4.5, -7], [-9, -1]].forEach(([lx, lz]) => {
        addProp(new THREE.CylinderGeometry(0.1, 0.12, 2.6, 6), trunkMat, lx, 1.3, lz);
        addTorchFlame(lx, 2.75, lz, '#facc15');
      });

      // Quest Altar on West
      addProp(new THREE.CylinderGeometry(1.3, 1.6, 0.9, 8), ruinMat, -9.5, 0.45, -1);
      const qOrb = addProp(new THREE.OctahedronGeometry(0.45, 0), matPBR('#fde047', { emissive: '#facc15', emissiveIntensity: 1.9 }), -9.5, 1.6, -1);
      animatedItems.push({ obj: qOrb, type: 'floatSpin', baseY: 1.6 });

      addAmbientParticles('#6ee7b7', 95, 32, 6);
    }

    // ---------------- MAP-02: MENARA KRISTAL & PUSTAKA KUNO ----------------
    else if (m.id === '02_menara_kristal') {
      addReflectiveFloor(new THREE.CircleGeometry(17.5, 8), 'sapphire_tile', '#ffffff', 5, 0.74);

      // Center Giant Floating Aether Crystal + Spinning Astrolabe
      const crystal = addProp(new THREE.OctahedronGeometry(1.5, 0), matPBR('#38bdf8', { emissive: '#0284c7', emissiveIntensity: 2.0, roughness: 0.1, metalness: 0.3 }), 0, 3.5, 0);
      const ring1 = addProp(new THREE.TorusGeometry(2.6, 0.1, 8, 32), matPBR('#d97706', { roughness: 0.25, metalness: 0.85 }), 0, 3.5, 0, 0.6, 0, 0);
      const ring2 = addProp(new THREE.TorusGeometry(3.4, 0.08, 8, 32), matPBR('#38bdf8', { emissive: '#38bdf8', emissiveIntensity: 1.4 }), 0, 3.5, 0, -0.5, 0.4, 0);
      animatedItems.push({ obj: crystal, type: 'floatSpin', baseY: 3.5 });
      animatedItems.push({ obj: ring1, type: 'spinY' });
      animatedItems.push({ obj: ring2, type: 'spinX' });

      // 8 Tall Library Bookshelves around octagon
      const woodMat = matPBR('#523220', { tex: 'wood_warm', repeat: 2, roughness: 0.75 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const bx = Math.cos(a) * 14.2, bz = Math.sin(a) * 14.2;
        addProp(new THREE.BoxGeometry(5.2, 7.2, 1.3), woodMat, bx, 3.6, bz, 0, -a + Math.PI / 2, 0);
        // Glowing magic books band
        addProp(new THREE.BoxGeometry(4.6, 0.45, 1.38), matPBR('#38bdf8', { emissive: '#1d4ed8', emissiveIntensity: 1.1 }), bx, 4.5, bz, 0, -a + Math.PI / 2, 0);
      }

      // 4 Alchemy Tables with Glowing Cauldrons
      [[-7.5, -5.5], [7.5, -5.5], [-7.5, 5.5], [7.5, 5.5]].forEach(([ax, az], idx) => {
        addProp(new THREE.BoxGeometry(2.8, 1.0, 1.5), woodMat, ax, 0.5, az);
        addProp(new THREE.SphereGeometry(0.55, 12, 10), matPBR('#1e293b', { metalness: 0.7, roughness: 0.35 }), ax, 1.28, az);
        const brewCol = idx % 2 === 0 ? '#10b981' : '#a855f7';
        addProp(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 12), matPBR(brewCol, { emissive: brewCol, emissiveIntensity: 2.0 }), ax, 1.62, az);
      });

      addAmbientParticles('#7dd3fc', 100, 28, 8);
    }

    // ---------------- MAP-03: KATAKOMBA BARA ----------------
    else if (m.id === '03_katakomba_bara') {
      // Lava rivers below
      const lava = new THREE.Mesh(
        new THREE.PlaneGeometry(46, 46),
        matPBR('#ff7b00', { tex: 'lava_flow', repeat: 6, emissive: '#ea580c', emissiveIntensity: 1.25, roughness: 0.15 })
      );
      lava.rotation.x = -Math.PI / 2; lava.position.y = -1.2;
      mapRoot.add(lava);
      animatedItems.push({ obj: lava.material.map, type: 'scrollTex' });

      // Central Volcanic Stone Bridge & Boss Arena (open underside so mirror reflects cleanly!)
      addReflectiveFloor(new THREE.PlaneGeometry(18, 36), 'volcanic_stone', '#ffffff', 5, 0.78);
      [-9.15, 9.15].forEach(bx => {
        addProp(new THREE.BoxGeometry(0.6, 1.4, 36.4), matPBR('#1c1414', { roughness: 0.85 }), bx, -0.5, 0);
      });

      // Side stone ledges
      [-14, 14].forEach(sx => {
        addProp(new THREE.BoxGeometry(6, 2.2, 34), matPBR('#261a1a', { tex: 'volcanic_stone', repeat: 3, roughness: 0.8 }), sx, 0.2, 0);
      });

      // 8 Ruined Pillars + Roaring Fire Braziers
      const darkStone = matPBR('#332525', { tex: 'castle_stone', repeat: 2, roughness: 0.8 });
      [-7.8, 7.8].forEach(px => {
        [-12, -4, 4, 12].forEach(pz => {
          addProp(new THREE.CylinderGeometry(0.7, 0.9, 5.2, 8), darkStone, px, 2.6, pz);
          addProp(new THREE.CylinderGeometry(1.1, 0.7, 0.65, 10), matPBR('#1f1919', { metalness: 0.75, roughness: 0.35 }), px, 5.4, pz);
          addTorchFlame(px, 6.0, pz, '#ff5500');
        });
      });

      // Boss Ifrit Altar at North
      addProp(new THREE.TorusGeometry(3.8, 0.14, 8, 32), matPBR('#f97316', { emissive: '#ef4444', emissiveIntensity: 1.8 }), 0, 0.12, -11, Math.PI / 2);
      const fireCore = addProp(new THREE.OctahedronGeometry(0.95, 0), matPBR('#fb923c', { emissive: '#ef4444', emissiveIntensity: 2.2 }), 0, 2.3, -11);
      animatedItems.push({ obj: fireCore, type: 'floatSpin', baseY: 2.3 });

      addAmbientParticles('#fb923c', 120, 30, 9, true);
    }

    // ---------------- MAP-04: BENTENG GERHANA (LORD MALRIK) ----------------
    else if (m.id === '04_benteng_gerhana') {
      // Full mirror obsidian circular citadel floor!
      addReflectiveFloor(new THREE.CircleGeometry(20, 40), 'obsidian_mirror', '#ffffff', 6, 0.68);
      addProp(new THREE.TorusGeometry(19.8, 0.45, 10, 48), matPBR('#3b0764', { emissive: '#a21caf', emissiveIntensity: 1.2 }), 0, 0.25, 0, Math.PI / 2);

      // Center Giant Glowing Eclipse Magic Circle
      const magicRing = addProp(new THREE.TorusGeometry(5.5, 0.12, 8, 48), matPBR('#d946ef', { emissive: '#c026d3', emissiveIntensity: 1.9 }), 0, 0.1, 0, Math.PI / 2);
      animatedItems.push({ obj: magicRing, type: 'spinZ' });

      // 8 Shattered Floating Obsidian Pillars
      const obsMat = matPBR('#140d21', { roughness: 0.25, metalness: 0.78 });
      const glowEcl = matPBR('#d946ef', { emissive: '#e11d48', emissiveIntensity: 1.9 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const px = Math.cos(a) * 16, pz = Math.sin(a) * 16;
        addProp(new THREE.CylinderGeometry(0.8, 1.05, 5.2, 6), obsMat, px, 2.6, pz);
        const topShard = addProp(new THREE.ConeGeometry(0.9, 3.2, 6), obsMat, px, 7.2, pz);
        addProp(new THREE.TorusGeometry(0.92, 0.07, 6, 16), glowEcl, px, 5.2, pz, Math.PI / 2);
        animatedItems.push({ obj: topShard, type: 'bob', baseY: 7.2, phase: i });
      }

      // Lord Malrik Obsidian Throne at North
      addProp(new THREE.BoxGeometry(7.2, 0.9, 4.2), obsMat, 0, 0.45, -13);
      addProp(new THREE.BoxGeometry(2.6, 5.6, 0.9), obsMat, 0, 3.3, -14.4);
      addProp(new THREE.BoxGeometry(3.2, 0.25, 1.0), glowEcl, 0, 5.4, -14.3);

      // Colossal Eclipse Ring hovering behind Throne (dramatically reflected on obsidian floor!)
      const eclPivot = new THREE.Group();
      eclPivot.position.set(0, 10.5, -18.5);
      propsGroup.add(eclPivot);
      addProp(new THREE.SphereGeometry(3.6, 24, 24), matPBR('#050208', { roughness: 0.1, metalness: 0.95 }), 0, 0, 0, 0, 0, 0, eclPivot);
      addProp(new THREE.TorusGeometry(4.15, 0.28, 12, 48), matPBR('#e11d48', { emissive: '#d946ef', emissiveIntensity: 2.4 }), 0, 0, 0, 0, 0, 0, eclPivot);
      const outerEcl = addProp(new THREE.TorusGeometry(5.3, 0.09, 8, 48), matPBR('#fbbf24', { emissive: '#f59e0b', emissiveIntensity: 1.6 }), 0, 0, 0, 0.4, 0.2, 0, eclPivot);
      animatedItems.push({ obj: outerEcl, type: 'spinY' });

      addAmbientParticles('#e879f9', 120, 34, 11, true);
    }

    // ---------------- MAP-05: ARENA DUEL AGUNG VELMORIA (PvP) ----------------
    else if (m.id === '05_arena_duel') {
      addReflectiveFloor(new THREE.CircleGeometry(15.2, 40), 'duel_marble', '#ffffff', 5, 0.74);
      // Glowing PvP Ring + Center Line
      addProp(new THREE.TorusGeometry(14.8, 0.18, 8, 48), matPBR('#eab308', { emissive: '#f59e0b', emissiveIntensity: 1.5 }), 0, 0.14, 0, Math.PI / 2);
      addProp(new THREE.BoxGeometry(28.5, 0.06, 0.25), matPBR('#38bdf8', { emissive: '#38bdf8', emissiveIntensity: 1.4 }), 0, 0.04, 0);

      // 4 Perfectly Symmetric Cover Pillars
      const stone = matPBR('#64748b', { tex: 'castle_stone', repeat: 2, roughness: 0.65 });
      const gold = matPBR('#eab308', { roughness: 0.3, metalness: 0.85 });
      [[-6.5, -5.5], [6.5, -5.5], [-6.5, 5.5], [6.5, 5.5]].forEach(([px, pz]) => {
        addProp(new THREE.CylinderGeometry(0.95, 1.05, 4.4, 12), stone, px, 2.2, pz);
        addProp(new THREE.TorusGeometry(1.02, 0.08, 8, 20), gold, px, 4.35, pz, Math.PI / 2);
      });

      // Spectator Arena Wall + 4 House Banners
      addProp(new THREE.CylinderGeometry(17.5, 16.5, 3.6, 36, 1, true), matPBR('#1e293b', { tex: 'castle_stone', repeat: 6, side: THREE.DoubleSide }), 0, 1.8, 0);
      const bCols = ['#b91c1c', '#047857', '#1d4ed8', '#b45309'];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const bx = Math.cos(a) * 16.8, bz = Math.sin(a) * 16.8;
        addTorchFlame(bx, 4.2, bz, '#fde047');
        if (i % 2 === 0) {
          addProp(new THREE.BoxGeometry(2.6, 4.4, 0.2), matPBR(bCols[i / 2]), bx * 1.03, 5.6, bz * 1.03, 0, -a + Math.PI / 2, 0);
        }
      }
      addAmbientParticles('#fde68a', 70, 26, 7);
    }

    // ---------------- MAP-06: RUANG REKREASI 4 ASRAMA (COMMON ROOMS) ----------------
    else if (m.id === '06_common_room') {
      const themes = {
        pyrendor: { sky: '#1f0e0c', fog: '#2a1310', floorTex: 'marble_velmoria', rug: '#991b1b', accent: '#f59e0b', glow: '#ff6b2b' },
        vesperyn: { sky: '#071b18', fog: '#0b2924', floorTex: 'obsidian_mirror', rug: '#065f46', accent: '#cbd5e1', glow: '#10b981' },
        aetheris: { sky: '#09112b', fog: '#101d45', floorTex: 'sapphire_tile', rug: '#1e3a8a', accent: '#fbbf24', glow: '#38bdf8' },
        alderhart: { sky: '#181a0f', fog: '#222614', floorTex: 'wood_warm', rug: '#b45309', accent: '#fde047', glow: '#84cc16' }
      };
      const t = themes[commonRoomTheme] || themes.pyrendor;
      scene.background = new THREE.Color(t.sky);
      scene.fog = new THREE.FogExp2(new THREE.Color(t.fog), 0.022);

      addReflectiveFloor(new THREE.CircleGeometry(13.5, 32), t.floorTex, '#ffffff', 4, 0.76);
      // Warm House Rug
      addProp(new THREE.CylinderGeometry(6.8, 6.8, 0.05, 32), matPBR(t.rug, { roughness: 0.9 }), 0, 0.03, 0);
      addProp(new THREE.TorusGeometry(6.8, 0.09, 8, 36), matPBR(t.accent, { metalness: 0.8, roughness: 0.3 }), 0, 0.07, 0, Math.PI / 2);

      // Center Waystone Lounge Table
      addProp(new THREE.CylinderGeometry(1.6, 1.2, 0.9, 14), matPBR('#3b281c', { tex: 'wood_warm', repeat: 1 }), 0, 0.45, 0);
      const ws = addProp(new THREE.OctahedronGeometry(0.45, 0), matPBR(t.glow, { emissive: t.glow, emissiveIntensity: 2.0 }), 0, 1.6, 0);
      animatedItems.push({ obj: ws, type: 'floatSpin', baseY: 1.6 });

      // 4 Lounge Couches around table
      [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach(a => {
        const sx = Math.cos(a) * 4.8, sz = Math.sin(a) * 4.8;
        addProp(new THREE.BoxGeometry(2.6, 0.85, 1.1), matPBR(t.rug, { roughness: 0.8 }), sx, 0.45, sz, 0, -a + Math.PI / 2, 0);
      });

      // Signature Landmark at North per House!
      if (commonRoomTheme === 'pyrendor') {
        // Roaring Stone Tower Fireplace
        addProp(new THREE.BoxGeometry(5.6, 5.2, 2.0), matPBR('#475569', { tex: 'castle_stone', repeat: 2 }), 0, 2.6, -9.8);
        addProp(new THREE.BoxGeometry(3.0, 2.2, 1.4), matPBR('#090707'), 0, 1.2, -9.1);
        addTorchFlame(-0.6, 1.0, -8.9, '#ff5500');
        addTorchFlame(0, 1.25, -8.9, '#fbbf24');
        addTorchFlame(0.6, 1.0, -8.9, '#ff5500');
      } else if (commonRoomTheme === 'vesperyn') {
        // Underwater Lake Glowing Emerald Glass Arch
        addProp(new THREE.CylinderGeometry(4.5, 4.5, 6.2, 18, 1, true, Math.PI * 0.7, Math.PI * 0.6), matPBR('#10b981', { emissive: '#047857', emissiveIntensity: 1.3, transparent: true, opacity: 0.68, side: THREE.DoubleSide }), 0, 3.2, -7.2);
        addProp(new THREE.BoxGeometry(2.8, 5.2, 1.0), matPBR('#1e293b'), -6.2, 2.6, -7.5, 0, 0.4, 0);
        addProp(new THREE.BoxGeometry(2.8, 5.2, 1.0), matPBR('#1e293b'), 6.2, 2.6, -7.5, 0, -0.4, 0);
      } else if (commonRoomTheme === 'aetheris') {
        // Observatory Telescope & Spinning Celestial Astrolabe
        addProp(new THREE.CylinderGeometry(0.42, 0.52, 4.8, 14), matPBR('#d97706', { metalness: 0.88, roughness: 0.25 }), 0, 3.2, -8.5, -0.55, 0, 0);
        const orb = addProp(new THREE.TorusGeometry(2.4, 0.08, 8, 32), matPBR('#38bdf8', { emissive: '#38bdf8', emissiveIntensity: 1.8 }), 0, 5.2, -8.5);
        animatedItems.push({ obj: orb, type: 'spinY' });
      } else {
        // Alderhart Warm Glasshouse Glowing Magical Tree
        addProp(new THREE.CylinderGeometry(0.55, 0.85, 3.8, 10), matPBR('#5c3a21'), 0, 1.9, -8.5);
        addProp(new THREE.SphereGeometry(2.6, 14, 12), matPBR('#15803d', { emissive: '#4d7c0f', emissiveIntensity: 0.45 }), 0, 4.6, -8.5);
        addTorchFlame(-1.5, 4.0, -7.5, '#fde047');
        addTorchFlame(1.5, 4.2, -7.5, '#fde047');
      }

      addAmbientParticles(t.glow, 85, 22, 6);
    }

    // ---- REAL-TIME MIRROR REFLECTION LAYER (HIGH GRAPHICS MODE!) ----
    if (gfxMode === 'tinggi') {
      reflectMirrorGroup = propsGroup.clone(true);
      reflectMirrorGroup.scale.y = -1;
      reflectMirrorGroup.position.y = -0.04;
      reflectMirrorGroup.traverse(obj => {
        if (obj.isMesh) {
          obj.castShadow = false;
          obj.receiveShadow = false;
        }
      });
      mapRoot.add(reflectMirrorGroup);
    }

    // ---- WALKABLE MINI WIZARD (for Hybrid Camera Mode) ----
    playerGroup = buildMiniWizardMesh();
    playerGroup.position.set(playerPos.x, 0, playerPos.z);
    playerGroup.rotation.y = playerPos.yaw;
    playerGroup.visible = camMode === 'hybrid';
    mapRoot.add(playerGroup);

    if (gfxMode === 'tinggi') {
      playerMirror = buildMiniWizardMesh();
      playerMirror.scale.y = -1;
      playerMirror.position.set(playerPos.x, -0.04, playerPos.z);
      playerMirror.rotation.y = playerPos.yaw;
      playerMirror.visible = camMode === 'hybrid';
      mapRoot.add(playerMirror);
    } else {
      playerMirror = null;
    }
  }

  // ===================== ANIMATION LOOP =====================
  function animate() {
    requestAnimationFrame(animate);
    if (!threeReady) return;

    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.getElapsedTime();

    // FPS update
    fpsFrames++;
    const now = performance.now();
    if (now - fpsLast >= 500) {
      const fps = Math.round((fpsFrames * 1000) / (now - fpsLast));
      document.getElementById('hud-fps').innerHTML = `<strong>${fps}</strong> FPS`;
      fpsFrames = 0;
      fpsLast = now;
    }

    // Animate scene items
    animatedItems.forEach(item => {
      if (item.type === 'spinY') item.obj.rotation.y = t * 0.9;
      else if (item.type === 'spinX') item.obj.rotation.x = t * 0.7;
      else if (item.type === 'spinZ') item.obj.rotation.z = t * 0.35;
      else if (item.type === 'floatSpin') {
        item.obj.rotation.y = t * 1.4;
        item.obj.position.y = item.baseY + Math.sin(t * 2.2) * 0.25;
      } else if (item.type === 'bob') {
        item.obj.position.y = item.baseY + Math.sin(t * 1.8 + (item.phase || 0)) * 0.22;
      } else if (item.type === 'flicker') {
        const s = 0.88 + Math.sin(t * 14 + item.baseY) * 0.14;
        item.obj.scale.set(s, 1 + Math.cos(t * 11) * 0.16, s);
      } else if (item.type === 'drift') {
        item.obj.rotation.y = t * 0.05;
      } else if (item.type === 'rise') {
        const pos = item.obj.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) + dt * 1.1;
          if (y > item.maxH) y = 0.3;
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
      } else if (item.type === 'scrollTex' && item.obj) {
        item.obj.offset.y = (t * 0.08) % 1;
      }
    });

    // Hybrid mode movement & camera
    if (camMode === 'hybrid' && playerGroup) {
      let ix = moveInput.x;
      let iy = moveInput.y;
      if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
      if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) iy += 1;

      const len = Math.hypot(ix, iy);
      if (len > 0.05) {
        ix /= Math.max(1, len);
        iy /= Math.max(1, len);
        // Move relative to current camera yaw
        const forwardX = -Math.sin(orbitYaw);
        const forwardZ = -Math.cos(orbitYaw);
        const rightX = Math.cos(orbitYaw);
        const rightZ = -Math.sin(orbitYaw);

        const vx = (rightX * ix - forwardX * iy) * 7.5 * dt;
        const vz = (rightZ * ix - forwardZ * iy) * 7.5 * dt;
        const m = getActiveMap();
        const limX = m.ukuranArena.lebar * 0.44;
        const limZ = m.ukuranArena.panjang * 0.44;

        playerPos.x = Math.max(-limX, Math.min(limX, playerPos.x + vx));
        playerPos.z = Math.max(-limZ, Math.min(limZ, playerPos.z + vz));
        playerPos.yaw = Math.atan2(vx, vz);

        playerGroup.position.y = Math.abs(Math.sin(t * 11)) * 0.12;
      } else {
        playerGroup.position.y = 0;
      }

      playerGroup.position.x = playerPos.x;
      playerGroup.position.z = playerPos.z;
      playerGroup.rotation.y = playerPos.yaw;

      if (playerMirror) {
        playerMirror.position.x = playerPos.x;
        playerMirror.position.z = playerPos.z;
        playerMirror.rotation.y = playerPos.yaw;
      }

      const dist = camDistMode === 'dekat' ? 7.5 : (camDistMode === 'luas' ? 16 : 11.5);
      const camX = playerPos.x + Math.sin(orbitYaw) * Math.cos(orbitPitch) * dist;
      const camY = 1.6 + Math.sin(orbitPitch) * dist;
      const camZ = playerPos.z + Math.cos(orbitYaw) * Math.cos(orbitPitch) * dist;
      camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 10));
      camera.lookAt(playerPos.x, 1.35, playerPos.z);

      // Proximity auto-open animation for Mansion 4 Grand House Doors!
      if (mansionDoors.length > 0) {
        let found = null;
        let bestDist = 5.6;
        mansionDoors.forEach(door => {
          const dd = Math.hypot(playerPos.x - door.x, playerPos.z - door.z);
          const targetOpen = dd < 5.6 ? 1 : 0;
          door.openAmt += (targetOpen - door.openAmt) * Math.min(1, dt * 5);
          door.leftPivot.rotation.y = door.openAmt * 1.15;
          door.rightPivot.rotation.y = -door.openAmt * 1.15;
          if (dd < bestDist) { bestDist = dd; found = door; }
        });
        nearestDoor = found;
        const banner = document.getElementById('door-interact-banner');
        if (banner) {
          if (found) {
            banner.style.display = 'block';
            document.getElementById('door-interact-title').textContent = `🚪 ${found.nama}`;
            document.getElementById('door-interact-sub').textContent = found.mentor;
          } else {
            banner.style.display = 'none';
          }
        }
      }
    } else {
      // Orbit / Top view around center
      const camX = Math.sin(orbitYaw) * Math.cos(orbitPitch) * orbitRadius;
      const camY = Math.max(2, Math.sin(orbitPitch) * orbitRadius);
      const camZ = Math.cos(orbitYaw) * Math.cos(orbitPitch) * orbitRadius;
      camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 8));
      camera.lookAt(0, 1.4, 0);
    }

    renderer.render(scene, camera);
  }

  // ===================== INIT =====================
  renderGfxModal();
  renderMapStrip();
  renderInfoPanel();
  updateFooterInfo();
  initThree();
})();
