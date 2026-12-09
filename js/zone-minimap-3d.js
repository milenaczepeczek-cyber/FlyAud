/* FlyAu — Reusable Sims-Style Isometric Cutaway 3D Zone Mini-Map Component (<ZoneMiniMap3D />)
   Port Lotniczy Gdańsk im. Lecha Wałęsy (GDN / EPGD)
   Renders a close-up, roof-off cutaway 3D interior solely for the selected zone:
   - kissfly, checkin, security, fasttrack, arrivals, baggage_claim, cargo, hangar_mro,
     gates, schengen, border_control, non_schengen, bus_gates, + cabin (Kabina Samolotu) fallback
   - 360° Orbit, Pan, Scroll/Pinch Zoom + HUD buttons (+ / - / Reset)
   - Color-coded interactive pins: Green = 100% Zgodność, Baby Blue = Kaizen, Amber/Coral = Do poprawy
   - Department-filtered highlighting, baby-blue selection halo & click-to-place 3D floor mode
*/

(function () {
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let activeInstance = null;

  function destroyActive() {
    if (activeInstance && typeof activeInstance.dispose === 'function') {
      try {
        activeInstance.dispose();
      } catch (e) {
        console.warn('ZoneMiniMap3D dispose error:', e);
      }
    }
    activeInstance = null;
    document.getElementById('flyau-zmm-tooltip')?.classList.add('hidden');
  }

  function resolveMiniMapArchetype(zoneId, zoneName = '') {
    const idLow = String(zoneId || '').toLowerCase();
    const nameLow = String(zoneName || '').toLowerCase();
    if (/kabin|cabin|samolot|aircraft/i.test(idLow) || /kabin|cabin|samolot|pokład/i.test(nameLow)) {
      return 'cabin';
    }
    const known = [
      'kissfly',
      'checkin',
      'security',
      'fasttrack',
      'arrivals',
      'baggage_claim',
      'cargo',
      'hangar_mro',
      'gates',
      'schengen',
      'border_control',
      'non_schengen',
      'bus_gates'
    ];
    if (known.includes(idLow)) return idLow;
    if (/kiss|podjazd/i.test(nameLow)) return 'kissfly';
    if (/check/i.test(nameLow)) return 'checkin';
    if (/fast/i.test(nameLow)) return 'fasttrack';
    if (/security|bezpiecz/i.test(nameLow)) return 'security';
    if (/bag|karuzel|bhs/i.test(nameLow)) return 'baggage_claim';
    if (/arrival|przylot/i.test(nameLow)) return 'arrivals';
    if (/cargo|magazyn/i.test(nameLow)) return 'cargo';
    if (/hangar|mro|narz/i.test(nameLow)) return 'hangar_mro';
    if (/border|granic|paszport/i.test(nameLow)) return 'border_control';
    if (/non-?schengen/i.test(nameLow)) return 'non_schengen';
    if (/schengen/i.test(nameLow)) return 'schengen';
    if (/bus|płyt/i.test(nameLow)) return 'bus_gates';
    if (/gate|bramk|pirs/i.test(nameLow)) return 'gates';
    return 'generic';
  }

  function mount(options) {
    destroyActive();
    const THREE = window.THREE;
    const {
      viewportEl,
      zoneId,
      zoneName = '',
      pins = [], // [{ id, kind: 'ok'|'kaizen'|'open', label, sublabel, deptName, recordId, kaizenId, x, z }]
      allowAddPin = false,
      onSelectPin,
      onPickFloorPoint
    } = options || {};

    if (!viewportEl) return null;

    if (!THREE) {
      viewportEl.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center p-6 text-center space-y-1.5">
          <div class="text-xs font-bold text-[#0F172A]">Mini-mapa 3D oczekuje na bibliotekę Three.js</div>
          <p class="text-[11px] text-[#64748B]">Po odzyskaniu połączenia wyświetli się zbliżenie cutaway strefy.</p>
        </div>
      `;
      return null;
    }

    viewportEl.innerHTML = '';
    const canvasWrap = document.createElement('div');
    canvasWrap.className = 'map3d-canvas-wrap';
    const labelsLayer = document.createElement('div');
    labelsLayer.className = 'map3d-labels-layer';
    viewportEl.appendChild(canvasWrap);
    viewportEl.appendChild(labelsLayer);

    let tooltipEl = document.getElementById('flyau-zmm-tooltip');
    if (!tooltipEl) {
      tooltipEl = document.createElement('div');
      tooltipEl.id = 'flyau-zmm-tooltip';
      tooltipEl.className = 'map3d-tooltip hidden';
      document.body.appendChild(tooltipEl);
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F2F8FF');

    const vw0 = Math.max(280, viewportEl.clientWidth || 560);
    const vh0 = Math.max(240, viewportEl.clientHeight || 340);
    const camera = new THREE.PerspectiveCamera(38, vw0 / vh0, 0.2, 140);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(vw0, vh0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    canvasWrap.appendChild(renderer.domElement);

    // Architectural Clean White + Baby Blue Daylight Studio
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xdbeafe, 0.96);
    hemiLight.position.set(0, 26, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.72);
    dirLight.position.set(16, 22, 14);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 60;
    const sc = 14;
    dirLight.shadow.camera.left = -sc;
    dirLight.shadow.camera.right = sc;
    dirLight.shadow.camera.top = sc;
    dirLight.shadow.camera.bottom = -sc;
    dirLight.shadow.bias = -0.0004;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.38);
    rimLight.position.set(-14, 10, -10);
    scene.add(rimLight);

    const geometries = [];
    const materials = [];
    const interactiveTargets = [];
    const stations = []; // { id, label, pos: [x, z], edgeMats: [] }
    const pinEntries = new Map(); // pinId -> { pin, ringMesh, ringMat, orbMat, anchor, pillEl }

    function trackGeo(g) { geometries.push(g); return g; }
    function trackMat(m) { materials.push(m); return m; }

    function addBox(parent, w, h, d, x, y, z, fillHex, edgeHex = 0x94a3b8, opacity = 1, castShadow = true, stationId = null) {
      const geo = trackGeo(new THREE.BoxGeometry(w, h, d));
      const isTrans = opacity < 1;
      const mat = trackMat(
        new THREE.MeshStandardMaterial({
          color: fillHex,
          roughness: isTrans ? 0.25 : 0.76,
          metalness: 0.05,
          transparent: isTrans,
          opacity
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = castShadow && !isTrans;
      mesh.receiveShadow = true;
      if (stationId) {
        mesh.userData.stationId = stationId;
        interactiveTargets.push(mesh);
      }
      parent.add(mesh);

      let edgeMat = null;
      if (edgeHex !== null) {
        edgeMat = trackMat(
          new THREE.LineBasicMaterial({
            color: edgeHex,
            transparent: true,
            opacity: isTrans ? 0.55 : 0.45
          })
        );
        mesh.add(new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(geo)), edgeMat));
        if (stationId) {
          const st = stations.find((s) => s.id === stationId);
          if (st) st.edgeMats.push({ mat: edgeMat, baseColor: edgeHex });
        }
      }
      return { mesh, mat, edgeMat };
    }

    function addStationRing(id, label, x, z, radius = 1.45) {
      const st = { id, label, pos: [x, z], edgeMats: [], haloMat: null };
      const haloGeo = trackGeo(new THREE.RingGeometry(radius * 0.78, radius, 28));
      haloGeo.rotateX(-Math.PI / 2);
      const haloMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x60a5fa,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.14
        })
      );
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.set(x, 0.23, z);
      halo.userData.stationId = id;
      interactiveTargets.push(halo);
      roomGroup.add(halo);
      st.haloMat = haloMat;
      stations.push(st);
      return st;
    }

    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    // Base Room Plinth + Clickable Raycast Floor
    const floorGeo = trackGeo(new THREE.BoxGeometry(16.2, 0.22, 12.2));
    const floorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9, metalness: 0.02 }));
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.set(0, 0.1, 0);
    floorMesh.receiveShadow = true;
    floorMesh.userData.isFloor = true;
    roomGroup.add(floorMesh);

    const floorEdges = new THREE.LineSegments(
      trackGeo(new THREE.EdgesGeometry(floorGeo)),
      trackMat(new THREE.LineBasicMaterial({ color: 0xcbd5e1 }))
    );
    floorMesh.add(floorEdges);

    // Subtle interior tile grid
    const grid = new THREE.GridHelper(15.6, 16, 0xdbeafe, 0xeef2ff);
    grid.position.y = 0.22;
    grid.material.opacity = 0.55;
    grid.material.transparent = true;
    roomGroup.add(grid);

    function addCutawayBackWalls(glassFront = false) {
      addBox(roomGroup, 16.0, 1.85, 0.18, 0, 1.12, -5.9, 0xffffff, 0x94a3b8, 0.94, true);
      addBox(roomGroup, 0.18, 1.85, 11.8, -7.9, 1.12, 0, 0xffffff, 0x94a3b8, 0.94, true);
      addBox(roomGroup, 0.18, 1.55, 11.8, 7.9, 0.97, 0, 0xdbeafe, 0x60a5fa, 0.36, false);
      if (glassFront) {
        addBox(roomGroup, 15.8, 1.35, 0.16, 0, 0.88, 5.9, 0xdbeafe, 0x60a5fa, 0.36, false);
      }
    }

    const archetype = resolveMiniMapArchetype(zoneId, zoneName);

    // =========================================================================
    // DETAILED CLOSE-UP SIMS-STYLE CUTAWAY INTERIORS PER ZONE
    // =========================================================================
    if (archetype === 'kissfly') {
      // Forecourt roadway + 10 min signs + drop-off bays + crosswalk + terminal entrance
      addBox(roomGroup, 15.8, 0.06, 5.8, 0, 0.24, 1.6, 0xe2e8f0, 0x94a3b8, 1, false);
      addBox(roomGroup, 15.8, 0.16, 3.0, 0, 0.3, -3.5, 0xf1f5f9, 0x94a3b8, 1, false);
      addBox(roomGroup, 15.8, 1.75, 0.2, 0, 1.1, -5.0, 0xdbeafe, 0x3b82f6, 0.48, false);
      // Dashed lane dividers + zebra crosswalk
      for (let lx = -6.2; lx <= 6.2; lx += 2.6) {
        addBox(roomGroup, 1.3, 0.03, 0.14, lx, 0.28, 1.6, 0xffffff, null, 1, false);
      }
      for (let zi = -2; zi <= 2; zi++) {
        addBox(roomGroup, 0.36, 0.03, 3.8, zi * 0.68, 0.28, 1.6, 0xffffff, null, 1, false);
      }
      // Station 1: Drop-off bays & Taxi
      addStationRing('st-1', 'Zatoka Postojowa (10 min)', -4.4, 0.4, 1.7);
      addBox(roomGroup, 2.2, 0.56, 1.1, -4.4, 0.56, 0.4, 0xfacc15, 0xca8a04, 1, true, 'st-1');
      addBox(roomGroup, 1.1, 0.4, 0.96, -4.5, 1.04, 0.4, 0xfef08a, 0xca8a04, 1, true, 'st-1');
      // Station 2: Signage "MAX 10 MIN | 500 PLN"
      addStationRing('st-2', 'Tablica Limitu 10 min', 4.5, -1.6, 1.4);
      addBox(roomGroup, 0.14, 1.5, 0.14, 4.5, 1.0, -1.6, 0x475569, 0x1e293b, 1, true, 'st-2');
      addBox(roomGroup, 1.8, 0.78, 0.12, 4.5, 1.75, -1.6, 0x60a5fa, 0x1d4ed8, 1, true, 'st-2');
      // Station 3: Crosswalk & PRM Access
      addStationRing('st-3', 'Przejście Piesze & PRM', 0.0, 1.6, 1.5);
      // Station 4: Cart Return Hub & Glass Entrance
      addStationRing('st-4', 'Zatoka Wózków & Wejście T2', -2.8, -3.6, 1.5);
      addBox(roomGroup, 2.2, 0.62, 0.9, -2.8, 0.66, -3.6, 0x93c5fd, 0x2563eb, 1, true, 'st-4');
    } else if (archetype === 'checkin') {
      addCutawayBackWalls(true);
      addStationRing('st-1', 'Wyspa Check-in 1–14', -3.6, -1.0, 1.9);
      addStationRing('st-2', 'Wyspa Check-in 15–28', 2.4, -1.0, 1.9);
      addStationRing('st-3', 'Automaty Self-Check-in', -4.2, 3.2, 1.4);
      addStationRing('st-4', 'Punkt Obsługi PRM & Wagi', 3.6, 3.2, 1.5);
      [-3.6, 2.4].forEach((ix, idx) => {
        const sid = idx === 0 ? 'st-1' : 'st-2';
        addBox(roomGroup, 3.8, 0.92, 1.6, ix, 0.68, -1.0, 0xffffff, 0x475569, 1, true, sid);
        addBox(roomGroup, 3.84, 0.14, 1.64, ix, 1.18, -1.0, 0x60a5fa, 0x2563eb, 1, true, sid);
        [-1.1, 0, 1.1].forEach((ox) => {
          addBox(roomGroup, 0.68, 0.2, 0.7, ix + ox, 0.34, 0.25, 0x334155, 0x0f172a, 1, true, sid);
        });
      });
      // Queue stanchions & kiosks
      addBox(roomGroup, 2.6, 1.15, 0.72, -4.2, 0.78, 3.2, 0xe0f2fe, 0x3b82f6, 1, true, 'st-3');
      addBox(roomGroup, 2.4, 0.85, 0.95, 3.6, 0.64, 3.2, 0xbbf7d0, 0x16a34a, 1, true, 'st-4');
    } else if (archetype === 'security') {
      addCutawayBackWalls(false);
      addStationRing('st-1', 'Skaner RTG & Taśmociąg Linia 1', -4.2, -0.4, 1.8);
      addStationRing('st-2', 'Linia 2 & Bramka WTMD', 0.0, -0.4, 1.8);
      addStationRing('st-3', 'Stanowisko Rewizji Manualnej', 4.4, -0.4, 1.7);
      addStationRing('st-4', 'Bufor Kuwet & Stoły Przepak.', 0.0, 3.6, 1.6);
      [-4.2, 0.0, 4.4].forEach((lx, idx) => {
        const sid = idx === 0 ? 'st-1' : idx === 1 ? 'st-2' : 'st-3';
        addBox(roomGroup, 1.05, 0.56, 6.2, lx, 0.5, -0.4, 0xf8fafc, 0x475569, 1, true, sid);
        addBox(roomGroup, 1.32, 1.1, 1.55, lx, 0.96, -0.5, 0x60a5fa, 0x2563eb, 1, true, sid);
        addBox(roomGroup, 1.1, 1.75, 0.35, lx + 1.25, 1.1, 1.4, 0xffffff, 0x3b82f6, 0.82, true, sid);
      });
      addBox(roomGroup, 4.4, 0.7, 0.85, 0.0, 0.58, 3.6, 0x93c5fd, 0x2563eb, 1, true, 'st-4');
    } else if (archetype === 'fasttrack') {
      addCutawayBackWalls(false);
      // Glowing baby-blue Fast Track lane floor
      addBox(roomGroup, 5.8, 0.06, 10.6, 0, 0.25, 0, 0xbae6fd, 0x3b82f6, 1, false);
      addBox(roomGroup, 0.16, 1.65, 10.6, -2.9, 1.05, 0, 0xdbeafe, 0x2563eb, 0.5, false);
      addBox(roomGroup, 0.16, 1.65, 10.6, 2.9, 1.05, 0, 0xdbeafe, 0x2563eb, 0.5, false);
      addStationRing('st-1', 'Bramki e-Gate Fast Track', 0, 3.6, 1.6);
      addStationRing('st-2', 'Skaner Express RTG', 0, -0.4, 1.8);
      addStationRing('st-3', 'Priorytetowa Bramka WTMD', 0, -3.5, 1.5);
      addBox(roomGroup, 1.2, 1.0, 0.7, -1.1, 0.72, 3.6, 0x3b82f6, 0x1d4ed8, 1, true, 'st-1');
      addBox(roomGroup, 1.2, 1.0, 0.7, 1.1, 0.72, 3.6, 0x3b82f6, 0x1d4ed8, 1, true, 'st-1');
      addBox(roomGroup, 1.25, 0.6, 5.2, 0, 0.52, -0.4, 0xf8fafc, 0x475569, 1, true, 'st-2');
      addBox(roomGroup, 1.5, 1.2, 1.7, 0, 1.0, -0.4, 0x60a5fa, 0x1e40af, 1, true, 'st-2');
      addBox(roomGroup, 1.4, 1.85, 0.35, 0, 1.15, -3.5, 0xffffff, 0x2563eb, 0.85, true, 'st-3');
    } else if (archetype === 'arrivals') {
      addCutawayBackWalls(true);
      addStationRing('st-1', 'Wyjście Celne (Strefa Zastrzeżona)', 0, -3.8, 1.8);
      addStationRing('st-2', 'Punkt Spotkań & Informacja', -3.8, 0.6, 1.7);
      addStationRing('st-3', 'Tablica Przylotów FIDS & PRM', 4.0, -2.0, 1.5);
      addStationRing('st-4', 'Strefa Oczekiwania & Wózki', 3.4, 2.6, 1.6);
      addBox(roomGroup, 3.4, 1.85, 0.25, 0, 1.14, -3.8, 0xdbeafe, 0x2563eb, 0.65, false, 'st-1');
      addBox(roomGroup, 3.0, 0.9, 1.2, -3.8, 0.68, 0.6, 0xe0f2fe, 0x3b82f6, 1, true, 'st-2');
      addBox(roomGroup, 1.8, 1.6, 0.3, 4.0, 1.05, -2.0, 0x0f172a, 0x3b82f6, 1, true, 'st-3');
      addBox(roomGroup, 3.0, 0.42, 0.9, 3.4, 0.44, 2.6, 0x93c5fd, 0x2563eb, 1, true, 'st-4');
    } else if (archetype === 'baggage_claim') {
      addCutawayBackWalls(false);
      // Iconic close-up oval race-track baggage carousel + suitcases
      addStationRing('st-1', 'Karuzela Bagażowa nr 1–2', -1.8, -0.4, 2.4);
      addStationRing('st-2', 'Biuro Lost & Found / BHS', 4.8, -3.4, 1.6);
      addStationRing('st-3', 'Bufor Wózków & OOG', 4.6, 2.6, 1.6);
      addStationRing('st-4', 'Wyjście EW-3 & E-STOP', -5.8, -4.2, 1.4);
      addBox(roomGroup, 2.8, 0.44, 7.6, -1.8, 0.44, -0.4, 0x334155, 0x0f172a, 1, true, 'st-1');
      addBox(roomGroup, 1.4, 0.56, 6.2, -1.8, 0.5, -0.4, 0xffffff, 0x94a3b8, 1, true, 'st-1');
      addBox(roomGroup, 0.55, 0.35, 0.72, -2.75, 0.84, -2.0, 0x60a5fa, 0x1d4ed8, 1, true, 'st-1');
      addBox(roomGroup, 0.5, 0.32, 0.65, -0.85, 0.82, 1.2, 0xfbbf24, 0xb45309, 1, true, 'st-1');
      addBox(roomGroup, 2.8, 0.9, 1.4, 4.8, 0.68, -3.4, 0xdbeafe, 0x2563eb, 1, true, 'st-2');
      addBox(roomGroup, 2.2, 0.62, 1.2, 4.6, 0.54, 2.6, 0x93c5fd, 0x3b82f6, 1, true, 'st-3');
      addBox(roomGroup, 0.6, 1.2, 0.6, -5.8, 0.82, -4.2, 0xef4444, 0xb91c1c, 1, true, 'st-4');
    } else if (archetype === 'cargo') {
      addCutawayBackWalls(false);
      addStationRing('st-1', 'Regały Wysokiego Składowania', -3.8, -2.6, 1.9);
      addStationRing('st-2', 'Kontenery Lotnicze ULD', -3.0, 2.8, 1.7);
      addStationRing('st-3', 'Dok Załadunkowy & Rampa', 4.8, -1.2, 1.8);
      addStationRing('st-4', 'Strefa Wózka Widłowego', 2.4, 2.8, 1.5);
      // High racks with stacked pallets
      [-4.0, -1.6].forEach((rz) => {
        addBox(roomGroup, 6.4, 1.9, 1.05, -3.8, 1.18, rz, 0xe2e8f0, 0x475569, 1, true, 'st-1');
        addBox(roomGroup, 1.2, 0.62, 0.82, -5.4, 1.6, rz, 0xfbbf24, 0xb45309, 1, true, 'st-1');
        addBox(roomGroup, 1.2, 0.62, 0.82, -2.2, 1.6, rz, 0x93c5fd, 0x2563eb, 1, true, 'st-1');
      });
      // Metallic ULD aviation containers
      [-4.2, -1.8].forEach((ux) => {
        addBox(roomGroup, 1.65, 1.35, 1.45, ux, 0.9, 2.8, 0xdbeafe, 0x3b82f6, 1, true, 'st-2');
      });
      // Loading dock truck + forklift
      addBox(roomGroup, 3.2, 1.55, 2.0, 4.8, 1.0, -1.2, 0xffffff, 0x475569, 1, true, 'st-3');
      addBox(roomGroup, 1.5, 0.95, 1.0, 2.4, 0.7, 2.8, 0xf59e0b, 0xb45309, 1, true, 'st-4');
    } else if (archetype === 'hangar_mro') {
      addCutawayBackWalls(false);
      // Open steel truss overhead beams
      [-4.0, 0, 4.0].forEach((tz) => {
        addBox(roomGroup, 15.6, 0.16, 0.24, 0, 2.55, tz, 0x94a3b8, 0x475569, 1, false);
      });
      addStationRing('st-1', 'Zatoka Postojowa Samolotu MRO', 0, 0.4, 2.3);
      addStationRing('st-2', 'Tablice Cieni 5S & Narzędziownia', -3.4, -4.4, 1.8);
      addStationRing('st-3', 'Podesty Techniczne', 3.4, 0.4, 1.6);
      addStationRing('st-4', 'Wózki Narzędziowe & FOD', 4.4, -4.0, 1.5);
      // Aircraft nose & partial wing section inside Hangar MRO
      addBox(roomGroup, 2.2, 1.45, 5.4, 0, 1.12, 0.6, 0xffffff, 0x64748b, 1, true, 'st-1');
      addBox(roomGroup, 7.6, 0.16, 1.8, 0, 1.02, 0.2, 0xffffff, 0x64748b, 1, true, 'st-1');
      addBox(roomGroup, 1.0, 0.75, 1.3, 0, 1.32, 3.4, 0x60a5fa, 0x2563eb, 1, true, 'st-1');
      // 5S Shadow boards + workbenches
      addBox(roomGroup, 4.8, 1.05, 0.8, -3.4, 0.74, -4.6, 0xffffff, 0x3b82f6, 1, true, 'st-2');
      addBox(roomGroup, 4.6, 1.0, 0.16, -3.4, 1.78, -4.9, 0xbfdbfe, 0x1d4ed8, 1, true, 'st-2');
      // Scaffolding stands + tool cart
      addBox(roomGroup, 1.35, 1.45, 2.8, 3.4, 0.94, 0.4, 0x60a5fa, 0x1d4ed8, 0.88, true, 'st-3');
      addBox(roomGroup, 1.6, 0.92, 0.95, 4.4, 0.68, -4.0, 0x3b82f6, 0x1e40af, 1, true, 'st-4');
    } else if (archetype === 'border_control') {
      addCutawayBackWalls(true);
      addBox(roomGroup, 14.0, 0.06, 9.6, 0, 0.24, 0, 0xfef3c7, 0xd97706, 0.55, false);
      addStationRing('st-1', 'Kabiny Straży Granicznej', -3.0, -1.2, 1.9);
      addStationRing('st-2', 'Bramki Biometryczne ABC e-Gate', 3.4, -1.2, 1.8);
      addStationRing('st-3', 'Śluza Separacji Schengen/Non-Sch.', 0, 3.4, 1.6);
      [-3.4, -0.4, 2.6].forEach((bz) => {
        addBox(roomGroup, 1.5, 1.35, 1.2, -3.0, 0.9, bz, 0xffffff, 0xd97706, 1, true, 'st-1');
        addBox(roomGroup, 1.54, 0.24, 1.24, -3.0, 1.56, bz, 0x60a5fa, 0x2563eb, 1, true, 'st-1');
      });
      [-2.2, 0.4, 3.0].forEach((ez) => {
        addBox(roomGroup, 1.8, 1.05, 0.42, 3.4, 0.74, ez, 0xbae6fd, 0x0284c7, 1, true, 'st-2');
      });
      addBox(roomGroup, 5.2, 0.6, 0.14, 0, 0.52, 3.4, 0xfbbf24, 0xb45309, 1, true, 'st-3');
    } else if (archetype === 'bus_gates') {
      addCutawayBackWalls(false);
      addStationRing('st-1', 'Lada Bus Gate (Zejście na płytę)', -4.2, -2.6, 1.8);
      addStationRing('st-2', 'Ścieżka Bezpieczna PAX (FOD)', 0.4, -0.8, 1.6);
      addStationRing('st-3', 'Autobus Płytowy COBUS', 3.4, 2.2, 2.1);
      addBox(roomGroup, 3.2, 0.9, 1.1, -4.2, 0.68, -2.6, 0xffffff, 0x6d28d9, 1, true, 'st-1');
      addBox(roomGroup, 2.4, 0.05, 6.2, 0.4, 0.25, -0.2, 0xfde047, 0xca8a04, 1, false, 'st-2');
      // COBUS shuttle bus on apron
      addBox(roomGroup, 5.6, 1.45, 2.1, 3.4, 0.96, 2.2, 0xffffff, 0x3b82f6, 1, true, 'st-3');
      addBox(roomGroup, 5.64, 0.34, 2.14, 3.4, 1.55, 2.2, 0x60a5fa, 0x1d4ed8, 1, true, 'st-3');
    } else if (archetype === 'cabin') {
      // Open-top Cutaway Aircraft Cabin (Cockpit + Galley + Central Aisle + 3+3 Seats)
      addBox(roomGroup, 14.8, 0.2, 4.6, 0, 0.3, 0, 0xe0f2fe, 0x3b82f6, 1, false);
      addBox(roomGroup, 14.8, 1.35, 0.16, 0, 1.0, -2.3, 0xffffff, 0x64748b, 0.92, true);
      addBox(roomGroup, 14.8, 1.2, 0.16, 0, 0.92, 2.3, 0xdbeafe, 0x60a5fa, 0.42, false);
      addStationRing('st-1', 'Kokpit (Cockpit)', -5.8, 0, 1.6);
      addStationRing('st-2', 'Kuchnia Pokładowa (Galley)', -3.2, 0, 1.5);
      addStationRing('st-3', 'Przejście Centralne & Schowki', 0.8, 0, 1.8);
      addStationRing('st-4', 'Fotele Pasażerskie & Wyjścia EW', 4.6, 0, 1.8);
      // Cockpit seats + glare shield
      addBox(roomGroup, 1.2, 0.95, 2.2, -6.2, 0.8, 0, 0x334155, 0x0f172a, 1, true, 'st-1');
      addBox(roomGroup, 0.7, 0.8, 0.65, -5.2, 0.72, -0.7, 0x60a5fa, 0x1d4ed8, 1, true, 'st-1');
      addBox(roomGroup, 0.7, 0.8, 0.65, -5.2, 0.72, 0.7, 0x60a5fa, 0x1d4ed8, 1, true, 'st-1');
      // Galley cabinets
      addBox(roomGroup, 1.3, 1.18, 1.1, -3.2, 0.88, -1.5, 0xffffff, 0x475569, 1, true, 'st-2');
      // Central blue carpet aisle
      addBox(roomGroup, 8.8, 0.04, 0.85, 2.0, 0.42, 0, 0x60a5fa, null, 1, false, 'st-3');
      // Passenger seat rows (left & right of aisle)
      [-1.4, 0.2, 1.8, 3.4, 5.0].forEach((sx) => {
        const sid = sx > 2.5 ? 'st-4' : 'st-3';
        addBox(roomGroup, 0.65, 0.75, 1.45, sx, 0.7, -1.35, 0x93c5fd, 0x2563eb, 1, true, sid);
        addBox(roomGroup, 0.65, 0.75, 1.45, sx, 0.7, 1.35, 0x93c5fd, 0x2563eb, 1, true, sid);
      });
    } else if (archetype === 'gates' || archetype === 'schengen' || archetype === 'non_schengen') {
      // Boarding Pier Pod (Seats, Boarding Desk, FIDS + Telescopic PBB Jetbridge for Schengen/Non-Schengen)
      const isNon = archetype === 'non_schengen';
      const accentHex = isNon ? 0x0891b2 : 0x2563eb;
      const seatHex = isNon ? 0xa5f3fc : 0x93c5fd;
      addCutawayBackWalls(true);
      addStationRing('st-1', 'Lada Boardingowa & Skanery BGR', -3.6, -2.6, 1.8);
      addStationRing('st-2', 'Strefa Poczekalni & Fotele', 1.8, 1.8, 1.9);
      addStationRing('st-3', 'Tablica FIDS & Strefa Priority', -4.2, 2.4, 1.5);
      addStationRing('st-4', archetype === 'gates' ? 'Ciąg Główny Pirsu' : 'Rękaw Pasażerski PBB', 4.6, -3.4, 1.7);
      // Boarding desk
      addBox(roomGroup, 3.4, 0.92, 1.15, -3.6, 0.68, -2.6, 0xffffff, accentHex, 1, true, 'st-1');
      addBox(roomGroup, 3.44, 0.14, 1.18, -3.6, 1.18, -2.6, seatHex, accentHex, 1, true, 'st-1');
      // Seating rows
      [0.6, 2.8].forEach((sz) => {
        addBox(roomGroup, 4.8, 0.36, 0.85, 1.8, 0.42, sz, seatHex, accentHex, 1, true, 'st-2');
        addBox(roomGroup, 4.8, 0.45, 0.12, 1.8, 0.74, sz - 0.36, seatHex, accentHex, 1, true, 'st-2');
      });
      // FIDS Totem + Priority posts
      addBox(roomGroup, 1.2, 1.55, 0.32, -4.2, 1.0, 2.4, 0x0f172a, accentHex, 1, true, 'st-3');
      // Jetbridge corridor or Concourse gallery
      addBox(roomGroup, 1.8, 1.25, 4.4, 4.6, 0.92, -3.4, 0xdbeafe, accentHex, 0.78, true, 'st-4');
    } else {
      // Clean generic room fallback for custom user-added zones
      addCutawayBackWalls(true);
      addStationRing('st-1', 'Stanowisko Główne', -3.2, -1.6, 1.7);
      addStationRing('st-2', 'Tablica Standardów 5S', 3.4, -2.4, 1.6);
      addStationRing('st-3', 'Strefa Operacyjna', 0.2, 2.2, 1.7);
      addBox(roomGroup, 3.2, 0.9, 1.3, -3.2, 0.66, -1.6, 0xffffff, 0x3b82f6, 1, true, 'st-1');
      addBox(roomGroup, 2.8, 1.3, 0.25, 3.4, 0.88, -2.4, 0xdbeafe, 0x2563eb, 1, true, 'st-2');
      addBox(roomGroup, 3.8, 0.48, 1.2, 0.2, 0.46, 2.2, 0x93c5fd, 0x2563eb, 1, true, 'st-3');
    }

    // Placement Marker (shown when clicking on 3D floor to add note)
    const placeMarkerGeo = trackGeo(new THREE.RingGeometry(0.42, 0.68, 28));
    placeMarkerGeo.rotateX(-Math.PI / 2);
    const placeMarkerMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x2563eb, side: THREE.DoubleSide }));
    const placeMarker = new THREE.Mesh(placeMarkerGeo, placeMarkerMat);
    placeMarker.position.y = 0.25;
    placeMarker.visible = false;
    roomGroup.add(placeMarker);

    // =========================================================================
    // 3D PINS RENDERING (Green = 100%, Baby Blue = Kaizen, Amber = Do poprawy)
    // =========================================================================
    const defaultPinSlots = stations.length
      ? stations.map((s) => s.pos)
      : [[-3.5, -1.5], [2.5, -1.8], [-2.5, 2.2], [3.2, 2.0]];

    let selectedPinId = null;
    let selectedStationId = null;
    let hoveredStationId = null;
    let placementMode = false;

    const pinColors = {
      ok: 0x10b981,
      kaizen: 0x3b82f6,
      open: 0xf59e0b
    };

    const pinHexCss = {
      ok: '#10B981',
      kaizen: '#3B82F6',
      open: '#F59E0B'
    };

    pins.forEach((pin, idx) => {
      const slot = defaultPinSlots[idx % defaultPinSlots.length];
      const jitterX = Number.isFinite(pin.x) ? pin.x : slot[0] + (Math.floor(idx / defaultPinSlots.length) % 2 === 0 ? 0.45 : -0.45);
      const jitterZ = Number.isFinite(pin.z) ? pin.z : slot[1] + (idx >= defaultPinSlots.length ? 0.65 : 0);
      const colHex = pinColors[pin.kind] || pinColors.open;

      // Stem + glowing sphere + selection ring
      const stemGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.25, 10));
      const stemMat = trackMat(new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.4 }));
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.set(jitterX, 0.9, jitterZ);
      roomGroup.add(stem);

      const orbGeo = trackGeo(new THREE.SphereGeometry(0.24, 16, 16));
      const orbMat = trackMat(new THREE.MeshStandardMaterial({ color: colHex, emissive: colHex, emissiveIntensity: 0.22, roughness: 0.3 }));
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.set(jitterX, 1.62, jitterZ);
      orb.userData.pinId = pin.id;
      interactiveTargets.push(orb);
      roomGroup.add(orb);

      const ringGeo = trackGeo(new THREE.RingGeometry(0.35, 0.56, 24));
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = trackMat(new THREE.MeshBasicMaterial({ color: colHex, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }));
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.set(jitterX, 0.25, jitterZ);
      ringMesh.userData.pinId = pin.id;
      interactiveTargets.push(ringMesh);
      roomGroup.add(ringMesh);

      const anchor = new THREE.Object3D();
      anchor.position.set(jitterX, 2.05, jitterZ);
      roomGroup.add(anchor);

      const pillEl = document.createElement('button');
      pillEl.type = 'button';
      pillEl.className = 'zmm-pin-pill';
      pillEl.innerHTML = `
        <span class="w-2 h-2 rounded-full shrink-0" style="background-color:${pinHexCss[pin.kind] || '#F59E0B'};"></span>
        <span class="truncate max-w-[115px]">${escapeHtml(pin.shortLabel || pin.label)}</span>
      `;
      pillEl.addEventListener('click', (e) => {
        e.stopPropagation();
        selectPin(pin.id, true);
      });
      pillEl.addEventListener('mouseenter', (e) => showPinTooltip(e, pin));
      pillEl.addEventListener('mouseleave', hideTooltip);
      labelsLayer.appendChild(pillEl);

      pinEntries.set(pin.id, {
        pin: { ...pin, px: jitterX, pz: jitterZ },
        ringMesh,
        ringMat,
        orbMat,
        anchor,
        pillEl
      });
    });

    function updateSelectionVisuals() {
      stations.forEach((st) => {
        const isSel = st.id === selectedStationId;
        const isHov = st.id === hoveredStationId;
        st.edgeMats.forEach(({ mat, baseColor }) => {
          mat.color.setHex(isSel ? 0x2563eb : isHov ? 0x60a5fa : baseColor);
          mat.opacity = isSel ? 0.95 : isHov ? 0.8 : 0.45;
        });
        if (st.haloMat) {
          st.haloMat.color.setHex(isSel ? 0x2563eb : 0x60a5fa);
          st.haloMat.opacity = isSel ? 0.55 : isHov ? 0.32 : 0.12;
        }
      });

      pinEntries.forEach((entry, pid) => {
        const isSel = pid === selectedPinId;
        entry.pillEl.classList.toggle('is-selected', isSel);
        entry.ringMat.color.setHex(isSel ? 0x2563eb : pinColors[entry.pin.kind] || pinColors.open);
        entry.ringMat.opacity = isSel ? 0.98 : 0.65;
        entry.ringMesh.scale.setScalar(isSel ? 1.45 : 1);
      });
    }

    function showPinTooltip(e, pin) {
      const kindLabel = pin.kind === 'ok' ? '100% Zgodność' : pin.kind === 'kaizen' ? 'Pomysł Kaizen' : 'Wymaga poprawy';
      const kindColor = pinHexCss[pin.kind] || '#F59E0B';
      tooltipEl.innerHTML = `
        <div class="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider" style="color:${kindColor};">
          <span class="w-2 h-2 rounded-full" style="background-color:${kindColor};"></span>
          <span>${kindLabel}${pin.deptName ? ` • ${escapeHtml(pin.deptName)}` : ''}</span>
        </div>
        <div class="text-xs font-bold text-[#0F172A] mt-0.5">${escapeHtml(pin.label)}</div>
        ${pin.sublabel ? `<div class="text-[11px] text-[#475569] mt-0.5">${escapeHtml(pin.sublabel)}</div>` : ''}
        <div class="text-[10px] text-[#3B82F6] mt-1 font-semibold">Kliknij, aby przewinąć do punktu ↓</div>
      `;
      tooltipEl.style.left = `${Math.min(window.innerWidth - 260, e.clientX + 14)}px`;
      tooltipEl.style.top = `${Math.max(10, e.clientY - 12)}px`;
      tooltipEl.classList.remove('hidden');
    }

    function hideTooltip() {
      tooltipEl.classList.add('hidden');
    }

    // =========================================================================
    // CAMERA ORBIT, PAN, ZOOM & SMOOTH FLY-TO
    // =========================================================================
    const camState = {
      theta: 0.62,
      phi: 0.88,
      radius: 21,
      target: new THREE.Vector3(0, 0.8, 0),
      goalTheta: 0.62,
      goalPhi: 0.88,
      goalRadius: 21,
      goalTarget: new THREE.Vector3(0, 0.8, 0)
    };
    let flyAnim = null;

    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function flyTo(tx, ty, tz, toRadius = 13) {
      flyAnim = {
        startTime: performance.now(),
        duration: 520,
        fromTheta: camState.goalTheta,
        fromPhi: camState.goalPhi,
        fromRadius: camState.goalRadius,
        fromTarget: camState.goalTarget.clone(),
        toTheta: camState.goalTheta,
        toPhi: 0.82,
        toRadius,
        toTarget: new THREE.Vector3(tx, ty, tz)
      };
    }

    function resetView() {
      flyAnim = {
        startTime: performance.now(),
        duration: 520,
        fromTheta: camState.goalTheta,
        fromPhi: camState.goalPhi,
        fromRadius: camState.goalRadius,
        fromTarget: camState.goalTarget.clone(),
        toTheta: 0.62,
        toPhi: 0.88,
        toRadius: 21,
        toTarget: new THREE.Vector3(0, 0.8, 0)
      };
    }

    function selectPin(pinId, shouldFly = true) {
      const entry = pinEntries.get(pinId);
      if (!entry) return;
      selectedPinId = pinId;
      selectedStationId = null;
      updateSelectionVisuals();
      if (shouldFly) flyTo(entry.pin.px, 0.8, entry.pin.pz, 13.5);
      if (typeof onSelectPin === 'function') onSelectPin(entry.pin);
    }

    function selectStation(stationId, shouldFly = true) {
      const st = stations.find((s) => s.id === stationId);
      if (!st) return;
      selectedStationId = stationId;
      // Match closest pin near station if any
      let nearest = null;
      let minD = 4.2;
      pinEntries.forEach((entry) => {
        const d = Math.hypot(entry.pin.px - st.pos[0], entry.pin.pz - st.pos[1]);
        if (d < minD) {
          minD = d;
          nearest = entry.pin;
        }
      });
      selectedPinId = nearest ? nearest.id : null;
      updateSelectionVisuals();
      if (shouldFly) flyTo(st.pos[0], 0.8, st.pos[1], 13.5);
      if (nearest && typeof onSelectPin === 'function') onSelectPin(nearest);
    }

    // Raycast & Pointer Controls
    const raycaster = new THREE.Raycaster();
    const mouseNdc = new THREE.Vector2();
    let pointerMode = null;
    let dragStart = { x: 0, y: 0, moved: 0 };
    let lastPt = { x: 0, y: 0 };
    let pinchDist = 0;
    let pinchRadius = camState.goalRadius;

    function getNdcHits(clientX, clientY, targets) {
      const rect = renderer.domElement.getBoundingClientRect();
      mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouseNdc, camera);
      return raycaster.intersectObjects(targets, false);
    }

    const onContextMenu = (e) => e.preventDefault();
    const onMouseDown = (e) => {
      flyAnim = null;
      pointerMode = e.button === 2 || e.shiftKey ? 'pan' : 'orbit';
      dragStart = { x: e.clientX, y: e.clientY, moved: 0 };
      lastPt = { x: e.clientX, y: e.clientY };
      canvasWrap.classList.add('is-grabbing');
    };

    const onMouseMove = (e) => {
      if (pointerMode) {
        const dx = e.clientX - lastPt.x;
        const dy = e.clientY - lastPt.y;
        dragStart.moved += Math.abs(dx) + Math.abs(dy);
        lastPt = { x: e.clientX, y: e.clientY };
        if (pointerMode === 'orbit') {
          camState.goalTheta -= dx * 0.009;
          camState.goalPhi = Math.max(0.24, Math.min(1.42, camState.goalPhi - dy * 0.008));
        } else if (pointerMode === 'pan') {
          const panScale = camState.goalRadius * 0.0014;
          const forward = new THREE.Vector3(-Math.sin(camState.theta), 0, -Math.cos(camState.theta));
          const right = new THREE.Vector3(Math.cos(camState.theta), 0, -Math.sin(camState.theta));
          camState.goalTarget.addScaledVector(right, -dx * panScale);
          camState.goalTarget.addScaledVector(forward, dy * panScale);
          camState.goalTarget.x = Math.max(-7, Math.min(7, camState.goalTarget.x));
          camState.goalTarget.z = Math.max(-5, Math.min(5, camState.goalTarget.z));
        }
        hideTooltip();
        return;
      }

      if (placementMode) return;
      const hits = getNdcHits(e.clientX, e.clientY, interactiveTargets);
      let hitPin = null;
      let hitStationId = null;
      for (let i = 0; i < hits.length; i++) {
        const u = hits[i].object.userData;
        if (u.pinId) {
          hitPin = pinEntries.get(u.pinId)?.pin || null;
          break;
        }
        if (u.stationId && !hitStationId) hitStationId = u.stationId;
      }
      if (hitStationId !== hoveredStationId) {
        hoveredStationId = hitStationId;
        updateSelectionVisuals();
      }
      canvasWrap.classList.toggle('is-hovering', Boolean(hitPin || hitStationId));
      if (hitPin) showPinTooltip(e, hitPin);
      else hideTooltip();
    };

    const onMouseUp = (e) => {
      const wasDrag = dragStart.moved >= 7;
      const mode = pointerMode;
      pointerMode = null;
      canvasWrap.classList.remove('is-grabbing');
      if (wasDrag || mode !== 'orbit') return;

      if (placementMode && allowAddPin) {
        const floorHits = getNdcHits(e.clientX, e.clientY, [floorMesh]);
        if (floorHits.length > 0) {
          const pt = floorHits[0].point;
          const clampedX = Math.max(-6.8, Math.min(6.8, Number(pt.x.toFixed(2))));
          const clampedZ = Math.max(-5.0, Math.min(5.0, Number(pt.z.toFixed(2))));
          placeMarker.position.set(clampedX, 0.25, clampedZ);
          placeMarker.visible = true;
          let nearestLabel = zoneName || 'Obszar GDN';
          let minD = Infinity;
          stations.forEach((st) => {
            const d = Math.hypot(st.pos[0] - clampedX, st.pos[1] - clampedZ);
            if (d < minD) {
              minD = d;
              nearestLabel = st.label;
            }
          });
          if (typeof onPickFloorPoint === 'function') {
            onPickFloorPoint({ x: clampedX, z: clampedZ, nearestStationLabel: nearestLabel });
          }
        }
        return;
      }

      const hits = getNdcHits(e.clientX, e.clientY, interactiveTargets);
      for (let i = 0; i < hits.length; i++) {
        const u = hits[i].object.userData;
        if (u.pinId) {
          selectPin(u.pinId, true);
          return;
        }
        if (u.stationId) {
          selectStation(u.stationId, true);
          return;
        }
      }
    };

    const onMouseLeave = () => {
      hoveredStationId = null;
      canvasWrap.classList.remove('is-hovering');
      hideTooltip();
    };

    const onWheel = (e) => {
      e.preventDefault();
      flyAnim = null;
      const factor = e.deltaY > 0 ? 1.09 : 0.91;
      camState.goalRadius = Math.max(8, Math.min(34, camState.goalRadius * factor));
    };

    const onTouchStart = (e) => {
      flyAnim = null;
      if (e.touches.length === 1) {
        pointerMode = 'orbit';
        dragStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, moved: 0 };
        lastPt = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.touches.length === 2) {
        pointerMode = 'pinch';
        pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        pinchRadius = camState.goalRadius;
      }
    };

    const onTouchMove = (e) => {
      e.preventDefault();
      if (e.touches.length === 1 && pointerMode === 'orbit') {
        const dx = e.touches[0].clientX - lastPt.x;
        const dy = e.touches[0].clientY - lastPt.y;
        dragStart.moved += Math.abs(dx) + Math.abs(dy);
        lastPt = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        camState.goalTheta -= dx * 0.01;
        camState.goalPhi = Math.max(0.24, Math.min(1.42, camState.goalPhi - dy * 0.0085));
      } else if (e.touches.length === 2 && pointerMode === 'pinch') {
        const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (pinchDist > 10) {
          camState.goalRadius = Math.max(8, Math.min(34, pinchRadius * (pinchDist / dist)));
        }
      }
    };

    const onTouchEnd = (e) => {
      if (e.touches.length === 0) {
        const wasTap = dragStart.moved < 8 && pointerMode === 'orbit';
        pointerMode = null;
        if (wasTap) {
          onMouseUp({ clientX: lastPt.x, clientY: lastPt.y, button: 0 });
        }
      }
    };

    canvasWrap.addEventListener('contextmenu', onContextMenu);
    canvasWrap.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    canvasWrap.addEventListener('mouseleave', onMouseLeave);
    canvasWrap.addEventListener('wheel', onWheel, { passive: false });
    canvasWrap.addEventListener('touchstart', onTouchStart, { passive: false });
    canvasWrap.addEventListener('touchmove', onTouchMove, { passive: false });
    canvasWrap.addEventListener('touchend', onTouchEnd);

    function handleResize() {
      const w = Math.max(280, viewportEl.clientWidth || 560);
      const h = Math.max(240, viewportEl.clientHeight || 340);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }

    let resizeObserver = null;
    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(viewportEl);
    }
    window.addEventListener('resize', handleResize);

    let rafId = null;
    const tempVec = new THREE.Vector3();

    function animate() {
      rafId = requestAnimationFrame(animate);

      if (flyAnim) {
        const elapsed = performance.now() - flyAnim.startTime;
        const p = Math.min(1, elapsed / flyAnim.duration);
        const e = easeInOutCubic(p);
        camState.goalTheta = flyAnim.fromTheta + (flyAnim.toTheta - flyAnim.fromTheta) * e;
        camState.goalPhi = flyAnim.fromPhi + (flyAnim.toPhi - flyAnim.fromPhi) * e;
        camState.goalRadius = flyAnim.fromRadius + (flyAnim.toRadius - flyAnim.fromRadius) * e;
        camState.goalTarget.lerpVectors(flyAnim.fromTarget, flyAnim.toTarget, e);
        if (p >= 1) flyAnim = null;
      }

      camState.theta += (camState.goalTheta - camState.theta) * 0.16;
      camState.phi += (camState.goalPhi - camState.phi) * 0.16;
      camState.radius += (camState.goalRadius - camState.radius) * 0.16;
      camState.target.lerp(camState.goalTarget, 0.16);

      const sinPhi = Math.sin(camState.phi);
      camera.position.set(
        camState.target.x + camState.radius * sinPhi * Math.sin(camState.theta),
        camState.target.y + camState.radius * Math.cos(camState.phi),
        camState.target.z + camState.radius * sinPhi * Math.cos(camState.theta)
      );
      camera.lookAt(camState.target);

      renderer.render(scene, camera);

      const vw = viewportEl.clientWidth || 560;
      const vh = viewportEl.clientHeight || 340;
      pinEntries.forEach((entry) => {
        entry.anchor.getWorldPosition(tempVec);
        tempVec.project(camera);
        if (tempVec.z > 1) {
          entry.pillEl.style.visibility = 'hidden';
          return;
        }
        const sx = (tempVec.x * 0.5 + 0.5) * vw;
        const sy = (-tempVec.y * 0.5 + 0.5) * vh;
        if (sx < -30 || sx > vw + 30 || sy < 8 || sy > vh + 16) {
          entry.pillEl.style.visibility = 'hidden';
          return;
        }
        entry.pillEl.style.visibility = 'visible';
        entry.pillEl.style.left = `${Math.round(sx)}px`;
        entry.pillEl.style.top = `${Math.round(sy)}px`;
      });
    }

    animate();

    function dispose() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      canvasWrap.removeEventListener('contextmenu', onContextMenu);
      canvasWrap.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      canvasWrap.removeEventListener('mouseleave', onMouseLeave);
      canvasWrap.removeEventListener('wheel', onWheel);
      canvasWrap.removeEventListener('touchstart', onTouchStart);
      canvasWrap.removeEventListener('touchmove', onTouchMove);
      canvasWrap.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) resizeObserver.disconnect();
      hideTooltip();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      viewportEl.innerHTML = '';
    }

    activeInstance = {
      zoomIn: () => {
        flyAnim = null;
        camState.goalRadius = Math.max(8, camState.goalRadius - 3.5);
      },
      zoomOut: () => {
        flyAnim = null;
        camState.goalRadius = Math.min(34, camState.goalRadius + 3.5);
      },
      resetView,
      focusPin: (pid) => selectPin(pid, true),
      setPlacementMode: (enabled) => {
        placementMode = Boolean(enabled) && Boolean(allowAddPin);
        canvasWrap.classList.toggle('zmm-placement-cursor', placementMode);
        if (!placementMode) placeMarker.visible = false;
      },
      dispose
    };

    return activeInstance;
  }

  window.FlyAuZoneMiniMap3D = {
    mount,
    destroyActive
  };
})();
