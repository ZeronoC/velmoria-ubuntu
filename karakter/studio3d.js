(() => {
  const DATA = window.VELMORIA_CHARACTER_DATA;
  if (!DATA) return;

  // ===================== STATE =====================
  let state = { ...DATA.karakter[0].preset3D };
  let activePresetId = DATA.karakter[0].id;
  let viewMode = '3side'; // '3side' | '360'
  let gfxMode = 'sedang'; // 'ringan' | 'sedang' | 'tinggi'
  let autoSpin = false;
  let targetRotY = 0;
  let currentRotY = 0;
  let activeHouseFilter = 'semua';

  // Three.js objects
  let renderer, scene, camera;
  let threeReady = false;
  let clock = null;
  let charGroupRoot = null;
  let animatedParts = [];
  let particleSystems = [];
  let ambientDust = null;
  let dirLight = null;
  let floorMeshes = [];
  let marbleTextures = null;

  // ===================== TOAST =====================
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  // ===================== NAVIGATION TABS =====================
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      switchMainTab(btn.dataset.tab);
    });
  });

  function switchMainTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
    document.querySelectorAll('.page-section').forEach(s => s.classList.toggle('active', s.id === `tab-${tabName}`));
    if (tabName === 'studio') {
      if (!threeReady) initThree();
      resizeThree();
    }
  }

  document.querySelectorAll('.ctrl-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      const pane = btn.dataset.pane;
      document.querySelectorAll('.ctrl-tab').forEach(b => b.classList.toggle('active', b.dataset.pane === pane));
      document.querySelectorAll('.ctrl-pane').forEach(p => p.classList.toggle('active', p.id === `pane-${pane}`));
    });
  });

  // ===================== LIGHTBOX =====================
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCap = document.getElementById('lightbox-caption');

  function openLightbox(src, caption) {
    lightboxImg.src = src;
    lightboxCap.textContent = caption;
    lightbox.classList.add('open');
  }
  document.getElementById('lightbox-close').addEventListener('click', () => lightbox.classList.remove('open'));
  lightbox.addEventListener('click', e => {
    if (e.target === lightbox) lightbox.classList.remove('open');
  });

  // ===================== GALLERY RENDER =====================
  function renderHouseFilters() {
    const wrap = document.getElementById('house-filters');
    const filters = [
      { id: 'semua', label: 'Semua (10)' },
      { id: 'pyrendor', label: 'Pyrendor' },
      { id: 'vesperyn', label: 'Vesperyn' },
      { id: 'aetheris', label: 'Aetheris' },
      { id: 'alderhart', label: 'Alderhart' },
      { id: 'khusus', label: 'Akademi & Gerhana' }
    ];
    wrap.innerHTML = '';
    filters.forEach(f => {
      const b = document.createElement('button');
      b.className = 'pill-btn' + (activeHouseFilter === f.id ? ' active' : '');
      b.textContent = f.label;
      b.addEventListener('click', () => {
        activeHouseFilter = f.id;
        renderHouseFilters();
        renderGallery();
      });
      wrap.appendChild(b);
    });
  }

  function renderGallery() {
    const grid = document.getElementById('char-gallery-grid');
    grid.innerHTML = '';
    const list = DATA.karakter.filter(c => {
      if (activeHouseFilter === 'semua') return true;
      if (activeHouseFilter === 'khusus') return c.asrama === 'akademi' || c.asrama === 'gerhana';
      return c.asrama === activeHouseFilter;
    });

    list.forEach(c => {
      const house = DATA.asrama[c.asrama];
      const card = document.createElement('article');
      card.className = 'char-card';
      card.innerHTML = `
        <div class="char-img-box" data-img="${c.gambar3Sisi}" data-cap="#${String(c.nomor).padStart(2, '0')} ${c.nama} — ${c.julukan} (3 Sisi: Depan, Samping, Belakang)">
          <img src="./${c.gambar3Sisi}" alt="${c.nama} 3 Sisi" loading="lazy" />
          <span class="house-badge" style="background:${house.warnaUtama};border:1px solid ${house.warnaAksen};">${house.nama}</span>
          <span class="zoom-badge">🔍 Perbesar 3 Sisi</span>
        </div>
        <div class="char-body">
          <div class="char-head">
            <div>
              <h3>#${String(c.nomor).padStart(2, '0')} ${c.nama}</h3>
              <div class="sub">${c.julukan} • ${c.gender} • ${c.peran}</div>
            </div>
            <span class="tier-tag">${c.tingkatPerlengkapan}</span>
          </div>
          <div class="sides-list">
            <span><strong>Depan:</strong> ${c.deskripsiSisi.depan}</span>
            <span><strong>Samping:</strong> ${c.deskripsiSisi.samping}</span>
            <span><strong>Belakang:</strong> ${c.deskripsiSisi.belakang}</span>
          </div>
          <div class="card-footer">
            <span style="font-size:0.75rem;color:#94a3b8;">Mentor: ${house.mentor} • ${house.commonRoom}</span>
            <button class="pill-btn active btn-open-3d">✨ Modifikasi di Studio 3D →</button>
          </div>
        </div>
      `;

      card.querySelector('.char-img-box').addEventListener('click', e => {
        const box = e.currentTarget;
        openLightbox('./' + box.dataset.img, box.dataset.cap);
      });

      card.querySelector('.btn-open-3d').addEventListener('click', () => {
        loadCharacterPreset(c);
        switchMainTab('studio');
        showToast(`Preset ${c.nama} dimuat ke Studio 3D!`);
      });

      grid.appendChild(card);
    });

    // Modular reference sheets
    const sheetGrid = document.getElementById('modular-sheet-grid');
    sheetGrid.innerHTML = '';
    DATA.kustomisasi.lembarReferensi.forEach(s => {
      const card = document.createElement('article');
      card.className = 'char-card';
      card.innerHTML = `
        <div class="char-img-box">
          <img src="./${s.file}" alt="${s.judul}" loading="lazy" />
          <span class="zoom-badge">🔍 Perbesar Referensi</span>
        </div>
        <div class="char-body">
          <div class="char-head">
            <div>
              <h3>${s.judul}</h3>
              <div class="sub">Panduan bagian modular yang dapat diganti-ganti di Akademi Sihir Velmoria</div>
            </div>
          </div>
        </div>
      `;
      card.querySelector('.char-img-box').addEventListener('click', () => {
        openLightbox('./' + s.file, s.judul);
      });
      sheetGrid.appendChild(card);
    });
  }

  // ===================== CUSTOMIZER UI BUILD =====================
  function buildControlsUI() {
    // 10 Character Presets strip
    const presetGrid = document.getElementById('preset-grid');
    presetGrid.innerHTML = '';
    DATA.karakter.forEach(c => {
      const house = DATA.asrama[c.asrama];
      const b = document.createElement('button');
      b.className = 'preset-btn' + (activePresetId === c.id ? ' active' : '');
      b.dataset.cid = c.id;
      b.innerHTML = `
        <div class="p-num">#${String(c.nomor).padStart(2, '0')} • ${house.nama}</div>
        <div class="p-name">${c.nama}</div>
        <div class="p-house">${c.tingkatPerlengkapan}</div>
      `;
      b.addEventListener('click', () => {
        loadCharacterPreset(c);
        showToast(`Memuat ${c.nama}`);
      });
      presetGrid.appendChild(b);
    });

    // Asrama options
    buildOptionButtons('opt-asrama', Object.entries(DATA.asrama).map(([id, h]) => ({
      id, nama: h.nama, sub: h.elemen
    })), 'asrama');

    buildOptionButtons('opt-gayaRambut', DATA.kustomisasi.gayaRambut.map(x => ({ id: x.id, nama: x.nama, sub: x.kategori })), 'gayaRambut');
    buildSwatches('opt-warnaRambut', DATA.kustomisasi.warnaRambut, 'warnaRambut');
    buildOptionButtons('opt-bentukMuka', DATA.kustomisasi.bentukMuka, 'bentukMuka');
    buildOptionButtons('opt-gayaMata', DATA.kustomisasi.gayaMata, 'gayaMata');
    buildSwatches('opt-warnaMata', DATA.kustomisasi.warnaMata, 'warnaMata');
    buildSwatches('opt-warnaKulit', DATA.kustomisasi.warnaKulit, 'warnaKulit');
    buildOptionButtons('opt-aksesorisMuka', DATA.kustomisasi.aksesorisMuka, 'aksesorisMuka');

    buildOptionButtons('opt-pakaian', DATA.kustomisasi.pakaian.map(x => ({
      id: x.id, nama: x.nama, sub: `Tier ${x.tier} • DEF +${x.def} • ${x.efek}`
    })), 'pakaian');

    buildOptionButtons('opt-jubah', DATA.kustomisasi.jubah, 'jubah');
    buildOptionButtons('opt-sepatu', DATA.kustomisasi.sepatu, 'sepatu');
    buildOptionButtons('opt-topi', DATA.kustomisasi.topi, 'topi');
    buildOptionButtons('opt-tongkat', DATA.kustomisasi.tongkat.map(x => ({
      id: x.id, nama: x.nama, sub: `Magic Power +${x.magic}`
    })), 'tongkat');

    syncActiveButtons();
    updateStatsBar();
  }

  function buildOptionButtons(containerId, items, stateKey) {
    const el = document.getElementById(containerId);
    el.innerHTML = '';
    items.forEach(item => {
      const btn = document.createElement('button');
      btn.className = 'opt-btn';
      btn.dataset.key = stateKey;
      btn.dataset.val = item.id;
      btn.innerHTML = item.nama + (item.sub ? `<span class="opt-sub">${item.sub}</span>` : '');
      btn.addEventListener('click', () => {
        state[stateKey] = item.id;
        activePresetId = null;
        syncActiveButtons();
        updateStatsBar();
        rebuild3DCharacters();
      });
      el.appendChild(btn);
    });
  }

  function buildSwatches(containerId, swatches, stateKey) {
    const el = document.getElementById(containerId);
    el.innerHTML = '';
    swatches.forEach(sw => {
      const btn = document.createElement('button');
      btn.className = 'swatch';
      btn.title = sw.nama;
      btn.style.background = sw.hex;
      btn.dataset.key = stateKey;
      btn.dataset.val = sw.hex;
      btn.addEventListener('click', () => {
        state[stateKey] = sw.hex;
        activePresetId = null;
        syncActiveButtons();
        rebuild3DCharacters();
      });
      el.appendChild(btn);
    });
  }

  function syncActiveButtons() {
    document.querySelectorAll('.opt-btn').forEach(b => {
      b.classList.toggle('active', state[b.dataset.key] === b.dataset.val);
    });
    document.querySelectorAll('.swatch').forEach(b => {
      b.classList.toggle('active', state[b.dataset.key]?.toLowerCase() === b.dataset.val?.toLowerCase());
    });
    document.querySelectorAll('.preset-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.cid === activePresetId);
    });
  }

  function updateStatsBar() {
    const house = DATA.asrama[state.asrama] || DATA.asrama.pyrendor;
    const armor = DATA.kustomisasi.pakaian.find(p => p.id === state.pakaian) || DATA.kustomisasi.pakaian[0];
    const wand = DATA.kustomisasi.tongkat.find(w => w.id === state.tongkat) || DATA.kustomisasi.tongkat[0];
    document.getElementById('live-stats').innerHTML = `
      <span class="stat-chip">Asrama: <strong style="color:${house.warnaAksen}">${house.nama}</strong> (${house.mentor})</span>
      <span class="stat-chip">Goresan Gestur: <strong>${house.temaGestur}</strong></span>
      <span class="stat-chip">Zirah: <strong>+${armor.def} DEF</strong> • Tongkat: <strong>+${wand.magic} MAG</strong></span>
    `;
  }

  function loadCharacterPreset(charObj) {
    state = { ...charObj.preset3D };
    activePresetId = charObj.id;
    syncActiveButtons();
    updateStatsBar();
    if (threeReady) rebuild3DCharacters();
  }

  // Toolbar controls
  document.getElementById('mode-3side').addEventListener('click', () => setViewMode('3side'));
  document.getElementById('mode-360').addEventListener('click', () => setViewMode('360'));
  document.getElementById('snap-front').addEventListener('click', () => { setViewMode('360'); autoSpin = false; targetRotY = 0; syncViewButtons(); });
  document.getElementById('snap-side').addEventListener('click', () => { setViewMode('360'); autoSpin = false; targetRotY = Math.PI / 2; syncViewButtons(); });
  document.getElementById('snap-back').addEventListener('click', () => { setViewMode('360'); autoSpin = false; targetRotY = Math.PI; syncViewButtons(); });
  document.getElementById('toggle-spin').addEventListener('click', () => {
    if (viewMode !== '360') setViewMode('360');
    autoSpin = !autoSpin;
    syncViewButtons();
  });

  document.querySelectorAll('.gfx-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      gfxMode = btn.dataset.gfx;
      document.querySelectorAll('.gfx-btn').forEach(b => b.classList.toggle('active', b.dataset.gfx === gfxMode));
      applyGraphicsQuality();
      rebuild3DCharacters();
      showToast(`Mode Grafik: ${gfxMode.toUpperCase()}`);
    });
  });

  document.getElementById('btn-default-uniform').addEventListener('click', () => {
    state.pakaian = 'seragam_default';
    state.jubah = 'jubah_akademi';
    state.sepatu = 'sepatu_akademi';
    state.topi = 'tanpa_topi';
    state.tongkat = 'ashwood_spark';
    activePresetId = null;
    syncActiveButtons();
    updateStatsBar();
    rebuild3DCharacters();
    showToast('Dikembalikan ke Seragam Default Akademi Velmoria');
  });

  document.getElementById('btn-randomize').addEventListener('click', () => {
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const houseKeys = Object.keys(DATA.asrama);
    state = {
      asrama: pick(houseKeys),
      gayaRambut: pick(DATA.kustomisasi.gayaRambut).id,
      warnaRambut: pick(DATA.kustomisasi.warnaRambut).hex,
      bentukMuka: pick(DATA.kustomisasi.bentukMuka).id,
      gayaMata: pick(DATA.kustomisasi.gayaMata).id,
      warnaMata: pick(DATA.kustomisasi.warnaMata).hex,
      warnaKulit: pick(DATA.kustomisasi.warnaKulit).hex,
      aksesorisMuka: pick(DATA.kustomisasi.aksesorisMuka).id,
      pakaian: pick(DATA.kustomisasi.pakaian).id,
      jubah: pick(DATA.kustomisasi.jubah).id,
      sepatu: pick(DATA.kustomisasi.sepatu).id,
      topi: pick(DATA.kustomisasi.topi).id,
      tongkat: pick(DATA.kustomisasi.tongkat).id
    };
    activePresetId = null;
    syncActiveButtons();
    updateStatsBar();
    rebuild3DCharacters();
    showToast('Gaya penyihir baru diacak!');
  });

  document.getElementById('btn-export-json').addEventListener('click', async () => {
    const json = JSON.stringify({ game: DATA.game, kustomKarakter: state }, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      showToast('JSON konfigurasi karakter disalin ke clipboard!');
    } catch {
      showToast('Silakan gunakan tombol Unduh Preset (.json)');
    }
  });

  document.getElementById('btn-download-json').addEventListener('click', () => {
    const json = JSON.stringify({ game: DATA.game, kustomKarakter: state }, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `velmoria_karakter_${state.asrama}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('File preset karakter (.json) diunduh!');
  });

  function setViewMode(mode) {
    viewMode = mode;
    syncViewButtons();
    if (threeReady) {
      updateCameraForMode();
      rebuild3DCharacters();
    }
  }

  function syncViewButtons() {
    document.getElementById('mode-3side').classList.toggle('active', viewMode === '3side');
    document.getElementById('mode-360').classList.toggle('active', viewMode === '360');
    document.getElementById('toggle-spin').classList.toggle('active', autoSpin && viewMode === '360');
    document.getElementById('three-side-labels').style.display = viewMode === '3side' ? 'grid' : 'none';
    document.getElementById('viewport-hint').textContent = viewMode === '3side'
      ? 'Tampilan 3 Sisi Sinkron (Depan • Samping • Belakang) — Setiap ubahan langsung terlihat dari 3 arah'
      : 'Mode Putar 360° — Geser / drag layar untuk memutar karakter penyihir';
  }

  // ===================== THREE.JS 3D STUDIO =====================
  function createProceduralMarbleTextures() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#182032';
    ctx.fillRect(0, 0, size, size);

    // Tile grid
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.25)';
    ctx.lineWidth = 3;
    const step = 128;
    for (let i = 0; i <= size; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    }
    // Marble veins
    for (let v = 0; v < 26; v++) {
      ctx.strokeStyle = v % 3 === 0 ? 'rgba(253, 230, 138, 0.08)' : 'rgba(148, 163, 184, 0.09)';
      ctx.lineWidth = 1 + Math.random() * 2.5;
      ctx.beginPath();
      let x = Math.random() * size, y = Math.random() * size;
      ctx.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (Math.random() - 0.5) * 140;
        y += (Math.random() - 0.5) * 140;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Center arcane circle
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 180, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 155, 0, Math.PI * 2);
    ctx.stroke();

    const colorTex = new THREE.CanvasTexture(c);
    colorTex.wrapS = colorTex.wrapT = THREE.RepeatWrapping;
    colorTex.anisotropy = 4;

    return { map: colorTex };
  }

  function initThree() {
    if (typeof THREE === 'undefined') {
      document.getElementById('viewport-hint').textContent = 'Three.js memerlukan koneksi internet untuk memuat renderer 3D. Galeri 10 Karakter tetap dapat dilihat penuh.';
      return;
    }

    const container = document.getElementById('three-container');
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b0f19, 0.045);

    camera = new THREE.PerspectiveCamera(34, container.clientWidth / container.clientHeight, 0.1, 100);
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    clock = new THREE.Clock();
    marbleTextures = createProceduralMarbleTextures();

    // Lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e1b4b, 0.85);
    scene.add(hemi);

    dirLight = new THREE.DirectionalLight(0xfff4d6, 1.35);
    dirLight.position.set(4.5, 8.5, 6.5);
    dirLight.castShadow = true;
    dirLight.shadow.camera.left = -6;
    dirLight.shadow.camera.right = 6;
    dirLight.shadow.camera.top = 5;
    dirLight.shadow.camera.bottom = -5;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.75);
    rimLight.position.set(-5, 4.5, -6);
    scene.add(rimLight);

    const warmFill = new THREE.PointLight(0xf59e0b, 0.55, 16);
    warmFill.position.set(-3, 2.2, 4);
    scene.add(warmFill);

    // Reflective castle studio floor
    const floorGeo = new THREE.CylinderGeometry(7.2, 7.5, 0.25, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      map: marbleTextures.map,
      roughness: 0.24,
      metalness: 0.35
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.13;
    floor.receiveShadow = true;
    scene.add(floor);
    floorMeshes.push(floor);

    // Background decorative Velmoria pillars (distant)
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75, metalness: 0.15 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.8 });
    [-4.8, -2.4, 2.4, 4.8].forEach(px => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 5.2, 12), pillarMat);
      p.position.set(px, 2.5, -4.2);
      scene.add(p);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 20), trimMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(px, 1.3, -4.2);
      scene.add(ring);
    });

    // Ambient floating academy dust
    const dustCount = 90;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 9;
      dustPos[i * 3 + 1] = 0.2 + Math.random() * 3.8;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 6;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({ color: 0xfde68a, size: 0.045, transparent: true, opacity: 0.65 });
    ambientDust = new THREE.Points(dustGeo, dustMat);
    scene.add(ambientDust);

    charGroupRoot = new THREE.Group();
    scene.add(charGroupRoot);

    // Drag / Touch rotation in 360 mode
    let dragging = false, lastX = 0;
    renderer.domElement.addEventListener('pointerdown', e => {
      if (viewMode !== '360') return;
      dragging = true;
      autoSpin = false;
      lastX = e.clientX;
      syncViewButtons();
    });
    window.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      targetRotY += dx * 0.012;
    });
    window.addEventListener('pointerup', () => { dragging = false; });

    window.addEventListener('resize', resizeThree);

    threeReady = true;
    applyGraphicsQuality();
    updateCameraForMode();
    rebuild3DCharacters();
    animate();
  }

  function resizeThree() {
    if (!threeReady) return;
    const container = document.getElementById('three-container');
    if (!container.clientWidth || !container.clientHeight) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  }

  function applyGraphicsQuality() {
    if (!threeReady) return;
    if (gfxMode === 'ringan') {
      renderer.setPixelRatio(1);
      renderer.shadowMap.enabled = false;
      floorMeshes.forEach(m => { m.material.roughness = 0.62; m.material.metalness = 0.1; });
      if (ambientDust) ambientDust.visible = false;
    } else if (gfxMode === 'sedang') {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      dirLight.shadow.mapSize.set(1024, 1024);
      floorMeshes.forEach(m => { m.material.roughness = 0.28; m.material.metalness = 0.38; });
      if (ambientDust) ambientDust.visible = true;
    } else {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      dirLight.shadow.mapSize.set(2048, 2048);
      floorMeshes.forEach(m => { m.material.roughness = 0.12; m.material.metalness = 0.65; });
      if (ambientDust) ambientDust.visible = true;
    }
    if (dirLight.shadow.map) {
      dirLight.shadow.map.dispose();
      dirLight.shadow.map = null;
    }
  }

  function updateCameraForMode() {
    if (viewMode === '3side') {
      camera.position.set(0, 1.52, 5.55);
      camera.lookAt(0, 1.05, 0);
    } else {
      camera.position.set(0, 1.45, 3.35);
      camera.lookAt(0, 1.05, 0);
    }
  }

  // ===================== 3D ANIME-FANTASY WIZARD BUILDER =====================
  function matStd(color, rough = 0.55, metal = 0.12, emissive = null, emissiveInt = 0) {
    const opts = { color: new THREE.Color(color), roughness: rough, metalness: metal };
    if (emissive) {
      opts.emissive = new THREE.Color(emissive);
      opts.emissiveIntensity = emissiveInt;
    }
    return new THREE.MeshStandardMaterial(opts);
  }

  function buildWizardRig(cfg) {
    const root = new THREE.Group();
    const house = DATA.asrama[cfg.asrama] || DATA.asrama.pyrendor;
    const faceDef = DATA.kustomisasi.bentukMuka.find(f => f.id === cfg.bentukMuka) || DATA.kustomisasi.bentukMuka[0];
    const eyeDef = DATA.kustomisasi.gayaMata.find(e => e.id === cfg.gayaMata) || DATA.kustomisasi.gayaMata[0];
    const wandDef = DATA.kustomisasi.tongkat.find(w => w.id === cfg.tongkat) || DATA.kustomisasi.tongkat[0];

    const skinMat = matStd(cfg.warnaKulit, 0.55, 0.02);
    const hairMat = matStd(cfg.warnaRambut, 0.42, 0.15);
    const primaryMat = matStd(house.warnaUtama, 0.55, 0.18);
    const accentMat = matStd(house.warnaAksen, 0.3, 0.78);
    const glowMat = matStd(house.warnaCahaya, 0.2, 0.2, house.warnaCahaya, gfxMode === 'tinggi' ? 1.5 : 1.0);
    const darkClothMat = matStd('#161b26', 0.68, 0.08);
    const whiteMat = matStd('#f8fafc', 0.65, 0.02);
    const leatherMat = matStd('#452c1e', 0.62, 0.15);

    const shadowOn = gfxMode !== 'ringan';
    function addMesh(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = shadowOn;
      m.receiveShadow = shadowOn;
      parent.add(m);
      return m;
    }

    // Subtle reflective marble pedestal per figure
    const ped = addMesh(root, new THREE.CylinderGeometry(0.62, 0.72, 0.08, 32), matStd('#1e293b', 0.22, 0.55), 0, 0.04, 0);
    addMesh(root, new THREE.TorusGeometry(0.64, 0.018, 8, 36), accentMat, 0, 0.08, 0, Math.PI / 2, 0, 0);
    if (gfxMode === 'tinggi') {
      addMesh(root, new THREE.TorusGeometry(0.56, 0.008, 6, 36), glowMat, 0, 0.09, 0, Math.PI / 2, 0, 0);
    }

    const bodyRoot = new THREE.Group();
    bodyRoot.position.y = 0.08;
    root.add(bodyRoot);

    // ---- 1. LEGS & BOOTS (SEPATU) ----
    const legColor = cfg.pakaian === 'eclipse_archmage' ? '#0f172a' : '#1e2433';
    const legMat = matStd(legColor, 0.7, 0.1);
    [-0.125, 0.125].forEach(lx => {
      // Upper legs
      addMesh(bodyRoot, new THREE.CylinderGeometry(0.085, 0.072, 0.48, 12), legMat, lx, 0.62, 0);
      // Boots by style
      let bootColor = '#4a2e1f';
      let bootMetal = 0.2;
      let bootTrim = accentMat;
      let bootHeight = 0.36;
      if (cfg.sepatu === 'bot_zirah_api') { bootColor = '#7f1d1d'; bootMetal = 0.65; bootHeight = 0.44; }
      else if (cfg.sepatu === 'bot_ramping_perak') { bootColor = '#111827'; bootMetal = 0.45; bootTrim = matStd('#cbd5e1', 0.25, 0.85); bootHeight = 0.38; }
      else if (cfg.sepatu === 'bot_bertali_tinggi') { bootColor = '#1c1917'; bootMetal = 0.3; bootHeight = 0.46; }
      else if (cfg.sepatu === 'bot_petualang_hutan') { bootColor = '#5c3a21'; bootMetal = 0.22; bootHeight = 0.40; }
      else if (cfg.sepatu === 'bot_obsidian_rune') { bootColor = '#090d16'; bootMetal = 0.75; bootTrim = glowMat; bootHeight = 0.46; }

      const bootMat = matStd(bootColor, 0.42, bootMetal);
      addMesh(bodyRoot, new THREE.CylinderGeometry(0.078, 0.072, bootHeight, 12), bootMat, lx, bootHeight / 2 + 0.05, 0);
      // Boot foot
      addMesh(bodyRoot, new THREE.BoxGeometry(0.13, 0.09, 0.24), bootMat, lx, 0.045, 0.055);
      // Boot cuff / armor knee guard
      addMesh(bodyRoot, new THREE.TorusGeometry(0.079, 0.015, 8, 16), bootTrim, lx, bootHeight + 0.04, 0, Math.PI / 2, 0, 0);
      if (cfg.sepatu === 'bot_zirah_api' || cfg.sepatu === 'bot_obsidian_rune') {
        addMesh(bodyRoot, new THREE.SphereGeometry(0.068, 10, 8), bootTrim, lx, bootHeight + 0.06, 0.055);
      }
      if (cfg.sepatu === 'bot_bertali_tinggi' || cfg.sepatu === 'bot_obsidian_rune') {
        addMesh(bodyRoot, new THREE.BoxGeometry(0.03, 0.26, 0.015), glowMat, lx, 0.24, 0.078);
      }
    });

    // ---- 2. TORSO / OUTFIT & ARMOR (PAKAIAN & ZIRAH) ----
    const torsoGroup = new THREE.Group();
    torsoGroup.position.y = 1.12;
    bodyRoot.add(torsoGroup);

    let mainTorsoMat = darkClothMat;
    let isArmor = false;
    let isSkirt = cfg.pakaian === 'starlight_tunic' || cfg.pakaian === 'shadow_alchemist' || cfg.pakaian === 'pyrenguard_plate';

    if (cfg.pakaian === 'forest_mantle') mainTorsoMat = leatherMat;
    else if (cfg.pakaian === 'vesperyn_coat') mainTorsoMat = matStd('#0f1a18', 0.58, 0.16);
    else if (cfg.pakaian === 'shadow_alchemist') mainTorsoMat = matStd('#131922', 0.52, 0.24);
    else if (cfg.pakaian === 'aetheris_runebound') mainTorsoMat = matStd('#172c5c', 0.48, 0.25);
    else if (cfg.pakaian === 'starlight_tunic') mainTorsoMat = primaryMat;
    else if (cfg.pakaian === 'pyrenguard_plate') { mainTorsoMat = matStd('#3a1016', 0.35, 0.55); isArmor = true; }
    else if (cfg.pakaian === 'eclipse_archmage') { mainTorsoMat = matStd('#0b0f19', 0.28, 0.78); isArmor = true; }

    // Main chest/jacket
    addMesh(torsoGroup, new THREE.CylinderGeometry(0.21, 0.17, 0.54, 14), mainTorsoMat, 0, 0, 0);
    // White collared shirt V & House Tie (Academy look!)
    addMesh(torsoGroup, new THREE.ConeGeometry(0.11, 0.22, 4), whiteMat, 0, 0.15, 0.125, Math.PI, Math.PI / 4, 0);
    addMesh(torsoGroup, new THREE.BoxGeometry(0.048, 0.24, 0.02), primaryMat, 0, 0.08, 0.185);
    addMesh(torsoGroup, new THREE.BoxGeometry(0.052, 0.025, 0.022), accentMat, 0, 0.14, 0.187);
    addMesh(torsoGroup, new THREE.BoxGeometry(0.052, 0.025, 0.022), accentMat, 0, 0.04, 0.187);

    // Belt + Buckle
    addMesh(torsoGroup, new THREE.CylinderGeometry(0.185, 0.19, 0.075, 14), leatherMat, 0, -0.23, 0);
    addMesh(torsoGroup, new THREE.BoxGeometry(0.09, 0.065, 0.04), accentMat, 0, -0.23, 0.185);

    // Skirt or Coat Tail
    if (isSkirt) {
      addMesh(torsoGroup, new THREE.CylinderGeometry(0.18, 0.34, 0.36, 16), primaryMat, 0, -0.40, 0);
      addMesh(torsoGroup, new THREE.TorusGeometry(0.335, 0.015, 6, 24), accentMat, 0, -0.57, 0, Math.PI / 2, 0, 0);
    } else if (cfg.pakaian === 'aetheris_runebound' || cfg.pakaian === 'vesperyn_coat' || cfg.pakaian === 'eclipse_archmage') {
      addMesh(torsoGroup, new THREE.CylinderGeometry(0.185, 0.29, 0.44, 14, 1, true, Math.PI * 0.18, Math.PI * 1.64), mainTorsoMat, 0, -0.44, 0);
    }

    // House crest badge on chest
    addMesh(torsoGroup, new THREE.OctahedronGeometry(0.036, 0), accentMat, 0.10, 0.12, 0.175);

    // Armor Pauldrons & Glowing Runes for higher-tier outfits
    if (cfg.pakaian !== 'seragam_default') {
      const pauldronMat = isArmor ? matStd(cfg.pakaian === 'eclipse_archmage' ? '#111827' : '#d97706', 0.25, 0.85) : primaryMat;
      [-0.27, 0.27].forEach((sx, idx) => {
        const p = addMesh(torsoGroup, new THREE.SphereGeometry(0.115, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), pauldronMat, sx, 0.20, 0, 0, 0, idx === 0 ? 0.35 : -0.35);
        p.scale.set(1.15, 0.85, 1.0);
        // Glowing rune trim on pauldrons
        addMesh(torsoGroup, new THREE.TorusGeometry(0.095, 0.012, 6, 16), glowMat, sx, 0.18, 0, Math.PI / 2, idx === 0 ? 0.3 : -0.3, 0);
      });
    }

    // Extra glowing chest plate / potion vials / eclipse spikes
    if (cfg.pakaian === 'pyrenguard_plate' || cfg.pakaian === 'eclipse_archmage') {
      const plateMat = cfg.pakaian === 'eclipse_archmage' ? matStd('#0f172a', 0.2, 0.9) : accentMat;
      addMesh(torsoGroup, new THREE.BoxGeometry(0.28, 0.24, 0.08), plateMat, 0, 0.08, 0.16);
      addMesh(torsoGroup, new THREE.OctahedronGeometry(0.055, 0), glowMat, 0, 0.08, 0.21);
      // Glowing back spine rune
      addMesh(torsoGroup, new THREE.BoxGeometry(0.05, 0.32, 0.03), glowMat, 0, 0.04, -0.18);
    }
    if (cfg.pakaian === 'shadow_alchemist') {
      // Glowing potion vials on belt
      addMesh(torsoGroup, new THREE.CylinderGeometry(0.025, 0.025, 0.09, 8), matStd('#10b981', 0.1, 0.1, '#10b981', 1.3), -0.16, -0.26, 0.14);
      addMesh(torsoGroup, new THREE.CylinderGeometry(0.025, 0.025, 0.09, 8), matStd('#a855f7', 0.1, 0.1, '#a855f7', 1.3), -0.10, -0.27, 0.16);
    }
    if (cfg.pakaian === 'aetheris_runebound') {
      // Glowing lightning chevron runes on chest & cuffs
      addMesh(torsoGroup, new THREE.BoxGeometry(0.22, 0.02, 0.02), glowMat, 0, 0.02, 0.195, 0, 0, 0.22);
      addMesh(torsoGroup, new THREE.BoxGeometry(0.22, 0.02, 0.02), glowMat, 0, -0.05, 0.195, 0, 0, -0.22);
    }
    if (cfg.pakaian === 'eclipse_archmage') {
      // Spiked eclipse shoulders
      [-0.36, 0.36].forEach((sx, i) => {
        addMesh(torsoGroup, new THREE.ConeGeometry(0.045, 0.22, 6), glowMat, sx, 0.31, 0, 0, 0, i === 0 ? 0.55 : -0.55);
      });
    }

    // ---- 3. ARMS & HANDS + WAND (TONGKAT SIHIR) ----
    // Left arm
    addMesh(torsoGroup, new THREE.CylinderGeometry(0.062, 0.052, 0.44, 10), mainTorsoMat, -0.27, -0.03, 0, 0, 0, 0.14);
    addMesh(torsoGroup, new THREE.SphereGeometry(0.052, 10, 10), skinMat, -0.31, -0.26, 0.01);

    // Right arm (holding wand slightly forward)
    const rightArm = new THREE.Group();
    rightArm.position.set(0.27, 0.17, 0);
    rightArm.rotation.set(-0.42, 0, -0.16);
    torsoGroup.add(rightArm);
    addMesh(rightArm, new THREE.CylinderGeometry(0.062, 0.052, 0.44, 10), mainTorsoMat, 0, -0.20, 0);
    addMesh(rightArm, new THREE.SphereGeometry(0.052, 10, 10), skinMat, 0, -0.43, 0);

    // Wand / Staff attached to right hand
    const wandGroup = new THREE.Group();
    wandGroup.position.set(0.02, -0.43, 0.08);
    wandGroup.rotation.set(Math.PI / 2 - 0.35, 0, 0);
    rightArm.add(wandGroup);

    const isStaff = cfg.tongkat === 'northstar_relic' || cfg.tongkat === 'eclipse_staff';
    const wandLen = isStaff ? 1.38 : 0.62;
    const wandWoodMat = matStd(wandDef.kayu, 0.45, isStaff ? 0.6 : 0.2);
    const wandGlowMat = matStd(wandDef.warna, 0.1, 0.15, wandDef.warna, gfxMode === 'tinggi' ? 2.2 : 1.3);

    addMesh(wandGroup, new THREE.CylinderGeometry(0.014, 0.024, wandLen, 8), wandWoodMat, 0, isStaff ? 0.18 : 0.24, 0);
    // Wand handle ring
    addMesh(wandGroup, new THREE.TorusGeometry(0.026, 0.008, 6, 12), accentMat, 0, isStaff ? -0.1 : 0.02, 0, Math.PI / 2, 0, 0);

    // Wand Tip Crystal & Rotating VFX
    const tipY = isStaff ? 0.92 : 0.58;
    const crystalPivot = new THREE.Group();
    crystalPivot.position.set(0, tipY, 0);
    wandGroup.add(crystalPivot);

    if (cfg.tongkat === 'eclipse_staff') {
      addMesh(crystalPivot, new THREE.SphereGeometry(0.065, 12, 12), matStd('#050509', 0.1, 0.9));
      addMesh(crystalPivot, new THREE.TorusGeometry(0.11, 0.016, 8, 24), wandGlowMat, 0, 0, 0, 0.6, 0.3, 0);
    } else if (cfg.tongkat === 'starlight_crescent') {
      addMesh(crystalPivot, new THREE.TorusGeometry(0.075, 0.015, 8, 20, Math.PI * 1.4), accentMat, 0, 0, 0);
      addMesh(crystalPivot, new THREE.OctahedronGeometry(0.045, 0), wandGlowMat, 0, 0, 0);
    } else if (cfg.tongkat === 'northstar_relic') {
      addMesh(crystalPivot, new THREE.OctahedronGeometry(0.085, 0), wandGlowMat, 0, 0, 0);
      addMesh(crystalPivot, new THREE.TorusGeometry(0.115, 0.012, 8, 24), accentMat, 0, 0, 0, Math.PI / 3, 0, 0);
    } else {
      addMesh(crystalPivot, new THREE.OctahedronGeometry(0.055, 0), wandGlowMat, 0, 0, 0);
    }
    animatedParts.push({ obj: crystalPivot, type: 'spin' });

    // Dynamic wand light (Medium & High)
    if (gfxMode !== 'ringan') {
      const wLight = new THREE.PointLight(new THREE.Color(wandDef.warna), gfxMode === 'tinggi' ? 1.4 : 0.85, 3.2);
      crystalPivot.add(wLight);
    }

    // Wand orbiting sparkle particles
    const pCount = gfxMode === 'tinggi' ? 28 : (gfxMode === 'sedang' ? 16 : 8);
    const pGeo = new THREE.BufferGeometry();
    const pArr = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const a = (i / pCount) * Math.PI * 2;
      const r = 0.08 + Math.random() * 0.12;
      pArr[i * 3] = Math.cos(a) * r;
      pArr[i * 3 + 1] = (Math.random() - 0.5) * 0.22;
      pArr[i * 3 + 2] = Math.sin(a) * r;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    const pMat = new THREE.PointsMaterial({ color: new THREE.Color(wandDef.warna), size: gfxMode === 'tinggi' ? 0.055 : 0.042, transparent: true, opacity: 0.9 });
    const wandParticles = new THREE.Points(pGeo, pMat);
    crystalPivot.add(wandParticles);
    particleSystems.push(wandParticles);

    // ---- 4. CLOAK (JUBAH BELAKANG) ----
    if (cfg.jubah !== 'tanpa_jubah') {
      const cloakPivot = new THREE.Group();
      cloakPivot.position.set(0, 0.24, -0.15);
      torsoGroup.add(cloakPivot);

      let cloakCol = '#111622';
      let cloakLen = 0.98;
      let cloakWTop = 0.42;
      let cloakWBot = 0.68;
      if (cfg.jubah === 'jubah_bahu_api') { cloakCol = house.warnaUtama; cloakLen = 0.72; cloakWTop = 0.34; cloakWBot = 0.52; }
      else if (cfg.jubah === 'jubah_panjang_vesperyn') { cloakCol = '#063327'; cloakLen = 1.12; cloakWBot = 0.78; }
      else if (cfg.jubah === 'jubah_bintang') { cloakCol = '#102048'; cloakLen = 1.05; cloakWBot = 0.74; }
      else if (cfg.jubah === 'jubah_tudung_hutan') { cloakCol = '#2f4526'; cloakLen = 0.95; cloakWBot = 0.72; }
      else if (cfg.jubah === 'jubah_gerhana') { cloakCol = '#090910'; cloakLen = 1.15; cloakWBot = 0.84; }

      const cloakMat = matStd(cloakCol, 0.72, 0.12);
      cloakMat.side = THREE.DoubleSide;

      // Sculpted trapezoid cape
      const capeGeo = new THREE.CylinderGeometry(cloakWTop * 0.52, cloakWBot * 0.54, cloakLen, 14, 4, true, Math.PI * 0.62, Math.PI * 0.76);
      addMesh(cloakPivot, capeGeo, cloakMat, 0, -cloakLen / 2, 0.02, 0.14, 0, 0);

      // Decorative trim & back House/Arcane Emblem (clearly visible in BACK view!)
      const emblemMat = (cfg.jubah === 'jubah_gerhana' || cfg.jubah === 'jubah_bintang') ? glowMat : accentMat;
      addMesh(cloakPivot, new THREE.TorusGeometry(0.11, 0.015, 6, 18), emblemMat, 0, -0.36, -0.22, 0.14, 0, 0);
      addMesh(cloakPivot, new THREE.OctahedronGeometry(0.055, 0), accentMat, 0, -0.36, -0.225);

      // Hood on forest cloak
      if (cfg.jubah === 'jubah_tudung_hutan') {
        addMesh(cloakPivot, new THREE.SphereGeometry(0.16, 12, 8), cloakMat, 0, -0.04, -0.10);
      }
      // Starlight dots on star cloak
      if (cfg.jubah === 'jubah_bintang') {
        for (let i = 0; i < 10; i++) {
          addMesh(cloakPivot, new THREE.SphereGeometry(0.014, 6, 6), glowMat, (Math.random() - 0.5) * 0.36, -0.2 - Math.random() * 0.7, -0.23 - Math.random() * 0.06);
        }
      }
      animatedParts.push({ obj: cloakPivot, type: 'sway' });
    }

    // ---- 5. HEAD, FACE SHAPE, ANIME EYES & ACCESSORIES (MUKA) ----
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.58, 0);
    bodyRoot.add(headGroup);

    // Neck
    addMesh(bodyRoot, new THREE.CylinderGeometry(0.062, 0.072, 0.14, 10), skinMat, 0, 1.43, 0);

    // Anime head sculpted with face shape parameters
    const headMesh = addMesh(headGroup, new THREE.SphereGeometry(0.215, 22, 20), skinMat, 0, 0.03, 0);
    headMesh.scale.set(faceDef.scaleX, faceDef.scaleY, faceDef.scaleZ);

    // Subtle anime chin taper
    const chin = addMesh(headGroup, new THREE.ConeGeometry(0.115 * faceDef.chin, 0.13, 12), skinMat, 0, -0.125, 0.055, Math.PI, 0, 0);
    chin.scale.set(1.0, 0.85, 0.78);

    // Ears
    [-0.20 * faceDef.scaleX, 0.20 * faceDef.scaleX].forEach(ex => {
      addMesh(headGroup, new THREE.SphereGeometry(0.042, 8, 8), skinMat, ex, 0.0, 0);
    });

    // Stylized Anime Eyes (Left & Right)
    const irisMat = matStd(cfg.warnaMata, 0.15, 0.2, cfg.warnaMata, 0.45);
    const darkEyeMat = matStd('#0f172a', 0.2, 0.1);
    const scleraMat = matStd('#ffffff', 0.3, 0.0);

    [-0.078, 0.078].forEach((ex, idx) => {
      const eyeG = new THREE.Group();
      eyeG.position.set(ex, 0.015, 0.19 * faceDef.scaleZ);
      eyeG.rotation.y = idx === 0 ? -0.22 : 0.22;
      eyeG.rotation.z = idx === 0 ? -eyeDef.tilt : eyeDef.tilt;
      eyeG.scale.set(eyeDef.scaleX, eyeDef.scaleY, 1);
      headGroup.add(eyeG);

      // Sclera
      addMesh(eyeG, new THREE.BoxGeometry(0.068, 0.056, 0.012), scleraMat, 0, 0, 0);
      // Colored Iris
      addMesh(eyeG, new THREE.CylinderGeometry(0.023, 0.023, 0.016, 14), irisMat, 0, -0.002, 0.004, Math.PI / 2, 0, 0);
      // Dark pupil
      addMesh(eyeG, new THREE.CylinderGeometry(0.011, 0.011, 0.018, 12), darkEyeMat, 0, -0.002, 0.006, Math.PI / 2, 0, 0);
      // Anime bright white sparkle highlight
      addMesh(eyeG, new THREE.SphereGeometry(0.007, 6, 6), scleraMat, 0.011, 0.011, 0.012);
      // Upper Eyelash line
      addMesh(eyeG, new THREE.BoxGeometry(0.078, 0.014, 0.018), darkEyeMat, 0, 0.032, 0.006);
      // Eyebrow
      addMesh(eyeG, new THREE.BoxGeometry(0.072, 0.011, 0.014), hairMat, 0, 0.062, 0.004, 0, 0, idx === 0 ? -0.08 : 0.08);
    });

    // Subtle anime nose & mouth
    addMesh(headGroup, new THREE.ConeGeometry(0.013, 0.032, 4), skinMat, 0, -0.028, 0.215 * faceDef.scaleZ, 0.5, 0, 0);
    addMesh(headGroup, new THREE.BoxGeometry(0.044, 0.008, 0.01), matStd('#b86b5e', 0.6, 0), 0, -0.082, 0.195 * faceDef.scaleZ);

    // Goatee for Archmage dignified face
    if (cfg.bentukMuka === 'berwibawa' && cfg.gayaRambut === 'archmage_long') {
      addMesh(headGroup, new THREE.ConeGeometry(0.048, 0.10, 8), hairMat, 0, -0.16, 0.145, Math.PI, 0, 0);
    }

    // Face Accessories (Aksesoris Muka)
    if (cfg.aksesorisMuka === 'kacamata_bulat' || cfg.aksesorisMuka === 'kacamata_setengah') {
      const frameMat = matStd(cfg.aksesorisMuka === 'kacamata_setengah' ? '#fbbf24' : '#b45309', 0.25, 0.85);
      [-0.08, 0.08].forEach(gx => {
        addMesh(headGroup, new THREE.TorusGeometry(0.046, 0.006, 8, 20), frameMat, gx, 0.012, 0.222 * faceDef.scaleZ);
      });
      addMesh(headGroup, new THREE.BoxGeometry(0.07, 0.007, 0.007), frameMat, 0, 0.018, 0.222 * faceDef.scaleZ);
    } else if (cfg.aksesorisMuka === 'rune_pipi') {
      addMesh(headGroup, new THREE.OctahedronGeometry(0.018, 0), glowMat, 0.11, -0.045, 0.185 * faceDef.scaleZ);
      addMesh(headGroup, new THREE.BoxGeometry(0.035, 0.007, 0.008), glowMat, 0.11, -0.045, 0.185 * faceDef.scaleZ, 0, 0, 0.4);
    } else if (cfg.aksesorisMuka === 'topeng_gerhana') {
      const maskMat = matStd('#0f172a', 0.25, 0.8);
      addMesh(headGroup, new THREE.BoxGeometry(0.32, 0.085, 0.07), maskMat, 0, 0.025, 0.19 * faceDef.scaleZ);
      addMesh(headGroup, new THREE.BoxGeometry(0.33, 0.012, 0.072), glowMat, 0, 0.068, 0.19 * faceDef.scaleZ);
    }

    // ---- 6. 10 SCULPTED 3D ANIME HAIRSTYLES (GAYA RAMBUT) ----
    const hairGroup = new THREE.Group();
    headGroup.add(hairGroup);

    // Base hair dome cap
    const cap = addMesh(hairGroup, new THREE.SphereGeometry(0.232, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat, 0, 0.045, -0.01);
    cap.scale.set(faceDef.scaleX * 1.03, faceDef.scaleY * 1.02, faceDef.scaleZ * 1.05);

    // Anime bangs across forehead
    [-0.11, -0.04, 0.04, 0.11].forEach((bx, i) => {
      const bangLen = (cfg.gayaRambut === 'sleek_rival' && i === 0) ? 0.22 : 0.13 + (i % 2) * 0.03;
      addMesh(hairGroup, new THREE.ConeGeometry(0.046, bangLen, 6), hairMat, bx, 0.11, 0.185, Math.PI + 0.22, 0, bx * 0.8);
    });

    // Back hair base
    addMesh(hairGroup, new THREE.SphereGeometry(0.22, 14, 12), hairMat, 0, 0.02, -0.06);

    if (cfg.gayaRambut === 'spiky_hero') {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        addMesh(hairGroup, new THREE.ConeGeometry(0.055, 0.19, 6), hairMat, Math.cos(a) * 0.15, 0.20 + (i % 2) * 0.04, Math.sin(a) * 0.14 - 0.02, Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.65);
      }
    } else if (cfg.gayaRambut === 'high_ponytail') {
      const pony = new THREE.Group();
      pony.position.set(0, 0.19, -0.20);
      hairGroup.add(pony);
      addMesh(pony, new THREE.TorusGeometry(0.055, 0.018, 8, 14), accentMat, 0, 0, 0);
      addMesh(pony, new THREE.ConeGeometry(0.10, 0.56, 10), hairMat, 0, -0.25, -0.10, Math.PI - 0.35, 0, 0);
      animatedParts.push({ obj: pony, type: 'sway' });
    } else if (cfg.gayaRambut === 'sleek_rival') {
      addMesh(hairGroup, new THREE.CylinderGeometry(0.20, 0.16, 0.34, 12, 1, false, Math.PI * 0.35, Math.PI * 1.3), hairMat, 0, -0.10, -0.05);
      addMesh(hairGroup, new THREE.ConeGeometry(0.06, 0.28, 6), hairMat, -0.17, -0.05, 0.10, Math.PI, 0, 0.15);
      addMesh(hairGroup, new THREE.ConeGeometry(0.06, 0.28, 6), hairMat, 0.17, -0.05, 0.10, Math.PI, 0, -0.15);
    } else if (cfg.gayaRambut === 'wavy_bob') {
      addMesh(hairGroup, new THREE.CylinderGeometry(0.22, 0.25, 0.28, 14, 1, false, Math.PI * 0.25, Math.PI * 1.5), hairMat, 0, -0.07, -0.03);
      [-0.20, 0.20].forEach(sx => addMesh(hairGroup, new THREE.SphereGeometry(0.085, 10, 10), hairMat, sx, -0.12, 0.04));
    } else if (cfg.gayaRambut === 'scholar_tousled') {
      for (let i = 0; i < 6; i++) {
        addMesh(hairGroup, new THREE.ConeGeometry(0.06, 0.14, 6), hairMat, (i - 2.5) * 0.08, 0.22, -0.02 + (i % 2) * 0.07, 0.3, 0, (i - 2.5) * -0.22);
      }
    } else if (cfg.gayaRambut === 'long_flowing' || cfg.gayaRambut === 'archmage_long') {
      const len = cfg.gayaRambut === 'long_flowing' ? 0.68 : 0.54;
      addMesh(hairGroup, new THREE.CylinderGeometry(0.21, 0.27, len, 14, 1, false, Math.PI * 0.45, Math.PI * 1.1), hairMat, 0, -len / 2 + 0.04, -0.08);
      [-0.18, 0.18].forEach(sx => addMesh(hairGroup, new THREE.ConeGeometry(0.055, 0.36, 6), hairMat, sx, -0.12, 0.08, Math.PI, 0, 0));
    } else if (cfg.gayaRambut === 'curly_warm') {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        addMesh(hairGroup, new THREE.SphereGeometry(0.072, 10, 8), hairMat, Math.cos(a) * 0.18, 0.16 + (i % 2) * 0.04, Math.sin(a) * 0.16 - 0.02);
      }
    } else if (cfg.gayaRambut === 'twin_braids') {
      [-0.20, 0.20].forEach(bx => {
        for (let b = 0; b < 5; b++) {
          addMesh(hairGroup, new THREE.SphereGeometry(0.052 - b * 0.005, 8, 8), hairMat, bx, -0.02 - b * 0.085, 0.05);
        }
        addMesh(hairGroup, new THREE.OctahedronGeometry(0.028, 0), accentMat, bx, -0.42, 0.05);
      });
    } else if (cfg.gayaRambut === 'eclipse_wild') {
      addMesh(hairGroup, new THREE.CylinderGeometry(0.22, 0.34, 0.72, 12, 1, false, Math.PI * 0.4, Math.PI * 1.2), hairMat, 0, -0.30, -0.08);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        addMesh(hairGroup, new THREE.ConeGeometry(0.06, 0.24, 6), hairMat, Math.cos(a) * 0.18, 0.18, Math.sin(a) * 0.16 - 0.04, Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.7);
      }
    }

    // ---- 7. HATS & HEAD ACCESSORIES (TOPI) ----
    if (cfg.topi === 'topi_penyihir_klasik') {
      const hatMat = matStd(house.warnaUtama, 0.65, 0.15);
      addMesh(headGroup, new THREE.CylinderGeometry(0.42, 0.44, 0.032, 24), hatMat, 0, 0.22, 0, -0.08, 0, 0);
      addMesh(headGroup, new THREE.ConeGeometry(0.22, 0.56, 18), hatMat, 0, 0.48, -0.04, -0.22, 0, 0);
      addMesh(headGroup, new THREE.TorusGeometry(0.215, 0.024, 8, 24), accentMat, 0, 0.245, 0, Math.PI / 2 - 0.08, 0, 0);
      addMesh(headGroup, new THREE.OctahedronGeometry(0.04, 0), glowMat, 0.16, 0.28, 0.18);
    } else if (cfg.topi === 'mahkota_rune') {
      addMesh(headGroup, new THREE.TorusGeometry(0.225, 0.018, 8, 28), accentMat, 0, 0.18, 0, Math.PI / 2, 0, 0);
      addMesh(headGroup, new THREE.OctahedronGeometry(0.048, 0), glowMat, 0, 0.22, 0.225);
    } else if (cfg.topi === 'jepit_phoenix') {
      addMesh(headGroup, new THREE.OctahedronGeometry(0.042, 0), accentMat, 0.19, 0.15, 0.12);
      addMesh(headGroup, new THREE.ConeGeometry(0.025, 0.12, 5), glowMat, 0.23, 0.18, 0.10, 0, 0, -0.65);
    } else if (cfg.topi === 'mahkota_gerhana') {
      const obsMat = matStd('#0f172a', 0.2, 0.88);
      addMesh(headGroup, new THREE.TorusGeometry(0.23, 0.022, 8, 24), obsMat, 0, 0.19, 0, Math.PI / 2, 0, 0);
      [-0.16, 0, 0.16].forEach((hx, i) => {
        addMesh(headGroup, new THREE.ConeGeometry(0.035, i === 1 ? 0.22 : 0.17, 6), i === 1 ? glowMat : accentMat, hx, 0.28, 0.18 - Math.abs(hx) * 0.4, 0.2, 0, -hx * 1.2);
      });
    }

    animatedParts.push({ obj: bodyRoot, type: 'breathe' });
    return root;
  }

  function clearGroup(grp) {
    while (grp.children.length > 0) {
      const ch = grp.children[0];
      grp.remove(ch);
    }
  }

  function rebuild3DCharacters() {
    if (!threeReady) return;
    clearGroup(charGroupRoot);
    animatedParts = [];
    particleSystems = [];

    if (viewMode === '3side') {
      // Render 3 synchronized views side-by-side: FRONT (0), SIDE (90 deg), BACK (180 deg)
      const configs = [
        { x: -1.72, rotY: 0 },
        { x: 0.0, rotY: Math.PI / 2 },
        { x: 1.72, rotY: Math.PI }
      ];
      configs.forEach(slot => {
        const fig = buildWizardRig(state);
        fig.position.x = slot.x;
        fig.rotation.y = slot.rotY;
        charGroupRoot.add(fig);
      });
    } else {
      const fig = buildWizardRig(state);
      fig.rotation.y = currentRotY;
      fig.name = 'heroTurntable';
      charGroupRoot.add(fig);
    }
  }

  function animate() {
    requestAnimationFrame(animate);
    if (!threeReady) return;
    const dt = clock.getDelta();
    const t = clock.getElapsedTime();

    if (viewMode === '360') {
      if (autoSpin) targetRotY += dt * 0.75;
      currentRotY += (targetRotY - currentRotY) * Math.min(1, dt * 10);
      const hero = charGroupRoot.getObjectByName('heroTurntable');
      if (hero) hero.rotation.y = currentRotY;
    }

    animatedParts.forEach(item => {
      if (item.type === 'spin') {
        item.obj.rotation.y = t * 1.9;
        item.obj.rotation.x = Math.sin(t * 1.4) * 0.25;
      } else if (item.type === 'sway') {
        item.obj.rotation.x = Math.sin(t * 2.1) * 0.045;
      } else if (item.type === 'breathe') {
        item.obj.position.y = 0.08 + Math.sin(t * 2.2) * 0.012;
      }
    });

    particleSystems.forEach(ps => {
      ps.rotation.y = t * 2.4;
      ps.rotation.z = Math.sin(t * 1.5) * 0.3;
    });

    if (ambientDust && ambientDust.visible) {
      ambientDust.rotation.y = t * 0.04;
    }

    renderer.render(scene, camera);
  }

  // ===================== INIT =====================
  renderHouseFilters();
  renderGallery();
  buildControlsUI();
  syncViewButtons();
})();
