/* FlyAu — Interactive 3D Architectural Airport Terminal Maquette (Three.js WebGL)
   Port Lotniczy Gdańsk im. Lecha Wałęsy (GDN / EPGD)
   Clean White + Baby Blue (#60A5FA / #E0F2FE / #F8FAFC)
   Supports:
   - Poziom 0 (Hala Główna: Kiss & Fly, PKM Train, Check-in & Departures, Security & Fast Track, Arrivals, Baggage Claim / BHS, Gates, Ramp, Aircraft Cabins, Hangar MRO, Cargo)
   - Poziom 1 (Pirs Odlotów: Schengen G11-G24, Border Control, Non-Schengen G25-G30 & Bus Gates, Jetbridges & Aircraft, Apron)
   - Stacked Dual-Level 3D View ('both')
   - Full 360° Orbit, Smooth Zoom (wheel / pinch / HUD), Pan (right-drag / 2-finger), and Ease-In-Out Camera Fly-To on Click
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

  // Master metadata of all interactive architectural areas across Poziom 0 & Poziom 1
  const AREAS_3D = [
    // POZIOM 0 — HALA GŁÓWNA
    { key: 'p0_kissfly', level: 'level0', zoneId: 'kissfly', title: 'Strefa Kiss & Fly (Podjazd)', shortLabel: 'Kiss & Fly', focus: [0, 0.6, 12.2], radius: 22, labelPos: [-8, 1.8, 12.2] },
    { key: 'p0_pkm', level: 'level0', zoneId: 'kissfly', title: 'Stacja Kolejowa / Train (PKM)', shortLabel: 'Train (PKM)', focus: [7, 1.8, 14.8], radius: 20, labelPos: [9.5, 3.0, 15.2] },
    { key: 'p0_checkin', level: 'level0', zoneId: 'landside', title: 'Check-in & Departures (Odloty)', shortLabel: 'Check-in & Departures', focus: [-11.5, 1.1, 5.2], radius: 18, labelPos: [-12, 2.6, 5.4] },
    { key: 'p0_security', level: 'level0', zoneId: 'security', title: 'Security Control & Fast Track', shortLabel: 'Security & Fast Track', focus: [-1.2, 1.3, 3.2], radius: 17, labelPos: [-1.2, 3.0, 3.2] },
    { key: 'p0_arrivals', level: 'level0', zoneId: 'landside', title: 'Arrivals (Hala Przylotów)', shortLabel: 'Arrivals', focus: [10.8, 1.1, 5.4], radius: 18, labelPos: [10.8, 2.5, 5.4] },
    { key: 'p0_bhs', level: 'level0', zoneId: 'bhs', title: 'Baggage Claim / Sortownia BHS', shortLabel: 'Baggage Claim / BHS', focus: [11.2, 1.2, -2.6], radius: 18, labelPos: [11.2, 2.7, -2.6] },
    { key: 'p0_gates', level: 'level0', zoneId: 'gates', title: 'Gates (Poczekalnia Parter)', shortLabel: 'Gates (Poziom 0)', focus: [-11.5, 1.2, -2.6], radius: 18, labelPos: [-11.5, 2.6, -2.6] },
    { key: 'p0_ramp', level: 'level0', zoneId: 'ramp', title: 'Płyta Postojowa PPS (Ramp & GSE)', shortLabel: 'Płyta Ramp', focus: [0, 0.6, -11.5], radius: 24, labelPos: [-17.5, 1.6, -10.5] },
    { key: 'p0_cabin', level: 'level0', zoneId: 'cabin', title: 'Kabiny Samolotów (Turnaround)', shortLabel: 'Kabiny przy Rękawach', focus: [-2, 1.5, -13.2], radius: 22, labelPos: [-2, 3.1, -13.2] },
    { key: 'p0_hangar', level: 'level0', zoneId: 'hangar', title: 'Hangar MRO (Obsługa techniczna)', shortLabel: 'Hangar MRO', focus: [-23.5, 1.8, -11.2], radius: 17, labelPos: [-23.5, 4.0, -11.2] },
    { key: 'p0_cargo', level: 'level0', zoneId: 'cargo', title: 'Terminal Cargo & DGR', shortLabel: 'Terminal Cargo', focus: [23.5, 1.8, -11.2], radius: 17, labelPos: [23.5, 3.8, -11.2] },

    // POZIOM 1 — PIRS ODLOTÓW
    { key: 'p1_schengen', level: 'level1', zoneId: 'gates', title: 'Pirs Schengen (Bramki G11–G24)', shortLabel: 'Schengen (G11–G24)', focus: [-7.5, 1.6, 2.2], radius: 23, labelPos: [-7.5, 3.2, 2.2] },
    { key: 'p1_border', level: 'level1', zoneId: 'security', title: 'Border Control (Kontrola Graniczna)', shortLabel: 'Border Control', focus: [9.5, 1.6, 2.2], radius: 16, labelPos: [9.5, 3.2, 2.2] },
    { key: 'p1_nonschengen', level: 'level1', zoneId: 'gates', title: 'Non-Schengen (G25–G30) & Bus Gates', shortLabel: 'Non-Schengen (G25–G30)', focus: [17.8, 1.6, 2.2], radius: 18, labelPos: [17.8, 3.2, 2.2] },
    { key: 'p1_cabin', level: 'level1', zoneId: 'cabin', title: 'Samoloty i Rękawy Pirsu', shortLabel: 'Samoloty przy Pirsie', focus: [-3, 1.6, -8.8], radius: 24, labelPos: [-5.5, 3.1, -8.8] },
    { key: 'p1_ramp', level: 'level1', zoneId: 'ramp', title: 'Płyta PPS przy Pirsie Odlotów', shortLabel: 'Płyta Pirsu PPS', focus: [4, 0.7, -8.0], radius: 25, labelPos: [11.5, 1.8, -10.0] }
  ];

  function createMaquette(options) {
    const THREE = window.THREE;
    if (!THREE) return null;

    const {
      viewportEl,
      initialLevel = 'level0',
      initialSelectedKey = 'p0_security',
      getStatusForZone,
      onSelectArea
    } = options;

    if (!viewportEl) return null;

    // Clear viewport and mount sub-layers
    viewportEl.innerHTML = '';
    const canvasWrap = document.createElement('div');
    canvasWrap.className = 'map3d-canvas-wrap';
    const labelsLayer = document.createElement('div');
    labelsLayer.className = 'map3d-labels-layer';
    viewportEl.appendChild(canvasWrap);
    viewportEl.appendChild(labelsLayer);

    let tooltipEl = document.getElementById('flyau-map3d-tooltip');
    if (!tooltipEl) {
      tooltipEl = document.createElement('div');
      tooltipEl.id = 'flyau-map3d-tooltip';
      tooltipEl.className = 'map3d-tooltip hidden';
      document.body.appendChild(tooltipEl);
    }

    // Scene, Camera & Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F5FAFF');
    scene.fog = new THREE.Fog('#F5FAFF', 68, 125);

    const width = Math.max(320, viewportEl.clientWidth || 720);
    const height = Math.max(320, viewportEl.clientHeight || 560);
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 200);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    canvasWrap.appendChild(renderer.domElement);

    // Architectural Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xdbeafe, 0.92);
    hemiLight.position.set(0, 40, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.72);
    dirLight.position.set(26, 38, 28);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 110;
    const d = 38;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.35);
    rimLight.position.set(-28, 18, -22);
    scene.add(rimLight);

    // Ground & Blueprint Grid
    const groundGeo = new THREE.PlaneGeometry(160, 140);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.96, metalness: 0.02 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    scene.add(ground);

    const gridHelper = new THREE.GridHelper(110, 44, 0xcbd5e1, 0xe2e8f0);
    gridHelper.position.y = 0;
    gridHelper.material.opacity = 0.45;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);

    // Resource tracking for clean disposal
    const geometries = [groundGeo];
    const materials = [groundMat];
    const interactiveMeshes = [];
    const areaMeshGroups = new Map(); // areaKey -> { padMat, padEdgeMat, areaMeta, worldMarkerGroup }
    const labelDomMap = new Map(); // areaKey -> button el

    function trackGeo(g) { geometries.push(g); return g; }
    function trackMat(m) { materials.push(m); return m; }

    function addBoxWithEdges(parent, w, h, dSize, x, y, z, fillHex, edgeHex = 0x64748b, opacity = 1, castShadow = true) {
      const geo = trackGeo(new THREE.BoxGeometry(w, h, dSize));
      const isTrans = opacity < 1;
      const mat = trackMat(
        new THREE.MeshStandardMaterial({
          color: fillHex,
          roughness: isTrans ? 0.25 : 0.78,
          metalness: 0.05,
          transparent: isTrans,
          opacity
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = castShadow && !isTrans;
      mesh.receiveShadow = true;
      parent.add(mesh);

      if (edgeHex !== null) {
        const edgesGeo = trackGeo(new THREE.EdgesGeometry(geo));
        const edgeMat = trackMat(
          new THREE.LineBasicMaterial({
            color: edgeHex,
            transparent: true,
            opacity: isTrans ? 0.55 : 0.42
          })
        );
        const lines = new THREE.LineSegments(edgesGeo, edgeMat);
        mesh.add(lines);
      }
      return { mesh, mat };
    }

    function registerInteractivePad(parent, areaMeta, w, h, dSize, x, y, z, defaultColor = 0xffffff) {
      const geo = trackGeo(new THREE.BoxGeometry(w, h, dSize));
      const padMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: defaultColor,
          roughness: 0.72,
          metalness: 0.04,
          transparent: true,
          opacity: 0.94
        })
      );
      const pad = new THREE.Mesh(geo, padMat);
      pad.position.set(x, y, z);
      pad.receiveShadow = true;
      pad.userData.areaKey = areaMeta.key;
      pad.userData.zoneId = areaMeta.zoneId;
      parent.add(pad);

      const edgesGeo = trackGeo(new THREE.EdgesGeometry(geo));
      const padEdgeMat = trackMat(new THREE.LineBasicMaterial({ color: 0x94a3b8, linewidth: 1 }));
      const edgeLines = new THREE.LineSegments(edgesGeo, padEdgeMat);
      pad.add(edgeLines);

      interactiveMeshes.push(pad);

      // Helper anchor for projecting label cleanly
      const anchor = new THREE.Object3D();
      anchor.position.set(areaMeta.labelPos[0], areaMeta.labelPos[1], areaMeta.labelPos[2]);
      parent.add(anchor);

      areaMeshGroups.set(areaMeta.key, {
        areaMeta,
        pad,
        padMat,
        padEdgeMat,
        anchor,
        baseColor: defaultColor
      });
      return pad;
    }

    function tagGroupInteractive(group, areaKey, zoneId) {
      group.traverse((child) => {
        if (child.isMesh) {
          child.userData.areaKey = areaKey;
          child.userData.zoneId = zoneId;
          interactiveMeshes.push(child);
        }
      });
    }

    function buildAircraft3D(parent, x, y, z, rotY = 0, areaKey = null, zoneId = 'cabin') {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      grp.rotation.y = rotY;

      const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.1 }));
      const accentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.4, metalness: 0.15 }));
      const darkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.2 }));
      const edgeMat = trackMat(new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 }));

      // Fuselage
      const fuseGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.42, 5.2, 16));
      fuseGeo.rotateX(Math.PI / 2);
      const fuse = new THREE.Mesh(fuseGeo, whiteMat);
      fuse.position.y = 0.85;
      fuse.castShadow = true;
      grp.add(fuse);

      // Nose & Tail cones
      const noseGeo = trackGeo(new THREE.ConeGeometry(0.46, 1.0, 16));
      noseGeo.rotateX(Math.PI / 2);
      const nose = new THREE.Mesh(noseGeo, whiteMat);
      nose.position.set(0, 0.85, 3.1);
      grp.add(nose);

      const cockpitGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.16, 0.35));
      const cockpit = new THREE.Mesh(cockpitGeo, darkMat);
      cockpit.position.set(0, 1.04, 2.75);
      grp.add(cockpit);

      // Main swept wing
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0.7);
      wingShape.lineTo(3.4, -0.7);
      wingShape.lineTo(3.4, -1.15);
      wingShape.lineTo(0, -0.3);
      wingShape.lineTo(-3.4, -1.15);
      wingShape.lineTo(-3.4, -0.7);
      wingShape.closePath();

      const wingGeo = trackGeo(new THREE.ExtrudeGeometry(wingShape, { depth: 0.1, bevelEnabled: false }));
      wingGeo.rotateX(Math.PI / 2);
      const wings = new THREE.Mesh(wingGeo, whiteMat);
      wings.position.set(0, 0.82, 0.4);
      wings.castShadow = true;
      wings.add(new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(wingGeo)), edgeMat));
      grp.add(wings);

      // Twin Engines
      [-1.15, 1.15].forEach((ex) => {
        const engGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.85, 12));
        engGeo.rotateX(Math.PI / 2);
        const eng = new THREE.Mesh(engGeo, accentMat);
        eng.position.set(ex, 0.56, 0.45);
        eng.castShadow = true;
        grp.add(eng);
      });

      // Tail stabilizer
      const hTailGeo = trackGeo(new THREE.BoxGeometry(2.0, 0.08, 0.5));
      const hTail = new THREE.Mesh(hTailGeo, whiteMat);
      hTail.position.set(0, 0.92, -2.35);
      grp.add(hTail);

      const vTailGeo = trackGeo(new THREE.BoxGeometry(0.1, 1.1, 0.75));
      const vTail = new THREE.Mesh(vTailGeo, accentMat);
      vTail.position.set(0, 1.45, -2.35);
      vTail.castShadow = true;
      grp.add(vTail);

      if (areaKey) tagGroupInteractive(grp, areaKey, zoneId);
      parent.add(grp);
      return grp;
    }

    function buildTrain3D(parent, x, y, z, areaKey, zoneId) {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      // Car 1 + Car 2
      [-2.35, 2.35].forEach((cx) => {
        addBoxWithEdges(grp, 4.3, 0.85, 0.95, cx, 0.55, 0, 0xffffff, 0x475569);
        addBoxWithEdges(grp, 4.32, 0.2, 0.97, cx, 0.85, 0, 0x60a5fa, 0x3b82f6);
        addBoxWithEdges(grp, 3.6, 0.32, 0.98, cx, 0.6, 0, 0xbfdbfe, 0x64748b);
      });
      // Connector bellows
      addBoxWithEdges(grp, 0.45, 0.72, 0.82, 0, 0.52, 0, 0x94a3b8, 0x475569);
      tagGroupInteractive(grp, areaKey, zoneId);
      parent.add(grp);
      return grp;
    }

    function buildCarousel3D(parent, x, y, z, len = 3.2, areaKey = null, zoneId = 'bhs') {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      addBoxWithEdges(grp, 1.15, 0.32, len, 0, 0.2, 0, 0x475569, 0x1e293b);
      addBoxWithEdges(grp, 0.62, 0.42, len - 0.55, 0, 0.25, 0, 0xe2e8f0, 0x94a3b8);
      if (areaKey) tagGroupInteractive(grp, areaKey, zoneId);
      parent.add(grp);
      return grp;
    }

    // =========================================================================
    // LEVEL 0 GROUP — HALA GŁÓWNA (LANDSIDE, SECURITY, BHS & ARRIVALS)
    // =========================================================================
    const level0Group = new THREE.Group();
    scene.add(level0Group);

    // Base structural platform
    addBoxWithEdges(level0Group, 56, 0.28, 36, 0, 0.14, 0, 0xf8fafc, 0xcbd5e1, 1, false);

    // 1. Airside Apron (Ramp)
    const p0RampMeta = AREAS_3D.find((a) => a.key === 'p0_ramp');
    registerInteractivePad(level0Group, p0RampMeta, 34, 0.14, 11.5, 0, 0.35, -12.2, 0xf1f5f9);
    // Stand markings
    [-12, -2, 8].forEach((sx) => {
      addBoxWithEdges(level0Group, 0.12, 0.04, 7.5, sx, 0.44, -12.8, 0x94a3b8, null, 0.7, false);
    });

    // 2. Hangar MRO & Terminal Cargo satellites
    const p0HangarMeta = AREAS_3D.find((a) => a.key === 'p0_hangar');
    registerInteractivePad(level0Group, p0HangarMeta, 7.4, 0.22, 8.2, -23.5, 0.39, -11.2, 0xf8fafc);
    addBoxWithEdges(level0Group, 6.2, 2.4, 6.8, -23.5, 1.65, -11.2, 0xffffff, 0x64748b);
    addBoxWithEdges(level0Group, 6.5, 0.25, 7.1, -23.5, 2.95, -11.2, 0xdbeafe, 0x3b82f6);
    tagGroupInteractive(level0Group.children[level0Group.children.length - 1], 'p0_hangar', 'hangar');

    const p0CargoMeta = AREAS_3D.find((a) => a.key === 'p0_cargo');
    registerInteractivePad(level0Group, p0CargoMeta, 7.4, 0.22, 8.2, 23.5, 0.39, -11.2, 0xf8fafc);
    addBoxWithEdges(level0Group, 6.2, 1.85, 6.8, 23.5, 1.4, -11.2, 0xffffff, 0x64748b);
    // ULD pallets
    [-1.6, 0, 1.6].forEach((uz) => {
      addBoxWithEdges(level0Group, 1.1, 0.45, 1.0, 19.8, 0.65, -11.2 + uz, 0xbae6fd, 0x3b82f6);
    });

    // 3. Kiss & Fly Roadway
    const p0KissMeta = AREAS_3D.find((a) => a.key === 'p0_kissfly');
    registerInteractivePad(level0Group, p0KissMeta, 52, 0.14, 4.4, 0, 0.35, 12.2, 0xe2e8f0);
    // Crosswalks + lane dashes
    [-9.5, 0, 9.5].forEach((cx) => {
      for (let i = -2; i <= 2; i++) {
        addBoxWithEdges(level0Group, 0.35, 0.04, 3.2, cx + i * 0.6, 0.44, 12.2, 0xffffff, null, 1, false);
      }
    });
    // Yellow Taxi & White/Baby Blue Shuttle Bus
    const taxiGrp = new THREE.Group();
    addBoxWithEdges(taxiGrp, 1.6, 0.55, 0.85, 5.2, 0.72, 11.8, 0xfacc15, 0xca8a04);
    addBoxWithEdges(taxiGrp, 0.9, 0.35, 0.75, 5.1, 1.1, 11.8, 0xfef08a, 0xca8a04);
    tagGroupInteractive(taxiGrp, 'p0_kissfly', 'kissfly');
    level0Group.add(taxiGrp);

    const busGrp = new THREE.Group();
    addBoxWithEdges(busGrp, 3.6, 1.05, 1.0, -5.5, 0.96, 13.0, 0xffffff, 0x475569);
    addBoxWithEdges(busGrp, 3.62, 0.25, 1.02, -5.5, 1.38, 13.0, 0x60a5fa, 0x2563eb);
    tagGroupInteractive(busGrp, 'p0_kissfly', 'kissfly');
    level0Group.add(busGrp);

    // 4. Train PKM Viaduct + Skywalk Footbridge
    const p0PkmMeta = AREAS_3D.find((a) => a.key === 'p0_pkm');
    registerInteractivePad(level0Group, p0PkmMeta, 54, 0.32, 2.2, 0, 0.95, 15.2, 0xe2e8f0);
    [-20, -10, 0, 10, 20].forEach((px) => {
      addBoxWithEdges(level0Group, 0.7, 0.8, 0.9, px, 0.55, 15.2, 0xcbd5e1, 0x94a3b8);
    });
    buildTrain3D(level0Group, 9.5, 1.12, 15.2, 'p0_pkm', 'kissfly');
    // Elevated Baby Blue glass skywalk into Arrivals
    const skywalk = addBoxWithEdges(level0Group, 1.4, 0.85, 6.2, 14.2, 1.55, 12.2, 0xdbeafe, 0x3b82f6, 0.72);
    tagGroupInteractive(skywalk.mesh, 'p0_pkm', 'kissfly');

    // Terminal T2 Architectural Perimeter Walls (Open isometric cutaway height = 2.0)
    addBoxWithEdges(level0Group, 38.4, 2.0, 0.28, 0, 1.35, -7.2, 0xf1f5f9, 0x64748b, 0.85);
    addBoxWithEdges(level0Group, 0.28, 2.0, 16.4, -19.2, 1.35, 1.0, 0xffffff, 0x64748b);
    addBoxWithEdges(level0Group, 0.28, 2.0, 16.4, 19.2, 1.35, 1.0, 0xffffff, 0x64748b);
    // Front glazed facade segments with entrance openings
    addBoxWithEdges(level0Group, 11.5, 1.75, 0.22, -13.3, 1.25, 9.2, 0xe0f2fe, 0x60a5fa, 0.55);
    addBoxWithEdges(level0Group, 9.5, 1.75, 0.22, 0.5, 1.25, 9.2, 0xe0f2fe, 0x60a5fa, 0.55);
    addBoxWithEdges(level0Group, 11.0, 1.75, 0.22, 13.6, 1.25, 9.2, 0xe0f2fe, 0x60a5fa, 0.55);

    // 5. Check-in & Departures (Left Front)
    const p0CheckinMeta = AREAS_3D.find((a) => a.key === 'p0_checkin');
    registerInteractivePad(level0Group, p0CheckinMeta, 12.6, 0.16, 7.6, -12.4, 0.38, 5.2, 0xf0fdf4);
    const checkinGrp = new THREE.Group();
    [-16.2, -13.2, -10.2].forEach((cx) => {
      addBoxWithEdges(checkinGrp, 1.8, 0.65, 2.2, cx, 0.78, 5.0, 0xffffff, 0x64748b);
      addBoxWithEdges(checkinGrp, 1.82, 0.12, 2.22, cx, 1.12, 5.0, 0xbbf7d0, 0x16a34a);
    });
    tagGroupInteractive(checkinGrp, 'p0_checkin', 'landside');
    level0Group.add(checkinGrp);

    // 6. Security Control & Fast Track (Center Baby Blue Highlight Zone)
    const p0SecMeta = AREAS_3D.find((a) => a.key === 'p0_security');
    registerInteractivePad(level0Group, p0SecMeta, 9.4, 0.18, 9.6, -1.2, 0.39, 3.2, 0xdbeafe);
    const secGrp = new THREE.Group();
    // Translucent glass partitions around security area
    addBoxWithEdges(secGrp, 0.16, 1.55, 9.4, -5.8, 1.2, 3.2, 0xbae6fd, 0x3b82f6, 0.55);
    addBoxWithEdges(secGrp, 0.16, 1.55, 9.4, 3.5, 1.2, 3.2, 0xbae6fd, 0x3b82f6, 0.55);
    // 3 Security X-Ray Lanes + Walk-through Arches
    [-3.6, -1.2, 1.2].forEach((lx) => {
      // Conveyor + X-ray tunnel
      addBoxWithEdges(secGrp, 0.85, 0.48, 4.4, lx, 0.72, 2.8, 0xf8fafc, 0x475569);
      addBoxWithEdges(secGrp, 1.05, 0.95, 1.2, lx, 0.96, 2.6, 0x60a5fa, 0x2563eb);
      // Metal detector frame
      addBoxWithEdges(secGrp, 0.9, 1.35, 0.3, lx + 0.95, 1.15, 3.5, 0xffffff, 0x3b82f6, 0.75);
    });
    tagGroupInteractive(secGrp, 'p0_security', 'security');
    level0Group.add(secGrp);

    // 7. Arrivals (Right Front)
    const p0ArrMeta = AREAS_3D.find((a) => a.key === 'p0_arrivals');
    registerInteractivePad(level0Group, p0ArrMeta, 14.2, 0.16, 7.6, 11.4, 0.38, 5.2, 0xffffff);
    const arrGrp = new THREE.Group();
    addBoxWithEdges(arrGrp, 3.2, 0.65, 0.9, 10.8, 0.78, 3.5, 0xe0f2fe, 0x3b82f6);
    addBoxWithEdges(arrGrp, 0.14, 1.3, 4.2, 4.4, 1.1, 5.5, 0xe0f2fe, 0x64748b, 0.55);
    tagGroupInteractive(arrGrp, 'p0_arrivals', 'landside');
    level0Group.add(arrGrp);

    // 8. Baggage Claim / BHS (Right Back)
    const p0BhsMeta = AREAS_3D.find((a) => a.key === 'p0_bhs');
    registerInteractivePad(level0Group, p0BhsMeta, 14.6, 0.16, 8.2, 11.4, 0.38, -2.8, 0xf8fafc);
    [6.0, 8.7, 11.4, 14.1, 16.8].forEach((bx) => {
      buildCarousel3D(level0Group, bx, 0.46, -3.2, 4.4, 'p0_bhs', 'bhs');
    });

    // 9. Gates Parter (Left Back)
    const p0GatesMeta = AREAS_3D.find((a) => a.key === 'p0_gates');
    registerInteractivePad(level0Group, p0GatesMeta, 12.6, 0.16, 7.6, -12.4, 0.38, -2.8, 0xf0f9ff);
    const p0GatesGrp = new THREE.Group();
    [-15.5, -11.5].forEach((gx) => {
      addBoxWithEdges(p0GatesGrp, 2.2, 0.45, 0.9, gx, 0.68, -2.5, 0x93c5fd, 0x2563eb);
      addBoxWithEdges(p0GatesGrp, 1.6, 0.62, 0.7, gx, 0.76, -5.2, 0xffffff, 0x64748b);
    });
    tagGroupInteractive(p0GatesGrp, 'p0_gates', 'gates');
    level0Group.add(p0GatesGrp);

    // 10. Jetbridges & 3 Parked Jetliners (Cabin)
    const cabin0Grp = new THREE.Group();
    [-12.5, -2.5, 8.0].forEach((jx) => {
      addBoxWithEdges(cabin0Grp, 0.85, 0.9, 3.6, jx, 1.2, -9.0, 0xdbeafe, 0x3b82f6, 0.72);
      buildAircraft3D(cabin0Grp, jx - 0.8, 0.42, -13.2, 0.42, 'p0_cabin', 'cabin');
    });
    tagGroupInteractive(cabin0Grp, 'p0_cabin', 'cabin');
    level0Group.add(cabin0Grp);
    registerInteractivePad(level0Group, AREAS_3D.find((a) => a.key === 'p0_cabin'), 26, 0.08, 5.2, -2, 0.38, -13.2, 0xeff6ff);

    // =========================================================================
    // LEVEL 1 GROUP — PIRS ODLOTÓW (SCHENGEN G11-G24 & NON-SCHENGEN G25-G30)
    // =========================================================================
    const level1Group = new THREE.Group();
    scene.add(level1Group);

    addBoxWithEdges(level1Group, 54, 0.26, 30, 0, 0.13, -2, 0xf8fafc, 0xcbd5e1, 1, false);

    // P1 Apron Pad (Ramp)
    const p1RampMeta = AREAS_3D.find((a) => a.key === 'p1_ramp');
    registerInteractivePad(level1Group, p1RampMeta, 48, 0.12, 11.0, 0, 0.32, -8.5, 0xf1f5f9);

    // Outer Pier Shell
    addBoxWithEdges(level1Group, 47, 1.85, 0.24, 0, 1.2, 7.0, 0xffffff, 0x64748b);
    addBoxWithEdges(level1Group, 47, 1.75, 0.2, 0, 1.15, -2.5, 0xdbeafe, 0x3b82f6, 0.55);

    // 1. Schengen Pier Wing (Left/Center — Baby Blue)
    const p1SchMeta = AREAS_3D.find((a) => a.key === 'p1_schengen');
    registerInteractivePad(level1Group, p1SchMeta, 29, 0.18, 9.0, -7.8, 0.36, 2.2, 0xe0f2fe);
    const schGrp = new THREE.Group();
    [-19, -15, -11, -7, -3, 1, 5].forEach((gx) => {
      // Boarding gate counter pod
      addBoxWithEdges(schGrp, 1.7, 0.72, 0.9, gx, 0.8, -1.3, 0xffffff, 0x3b82f6);
      // Gate waiting chairs
      addBoxWithEdges(schGrp, 1.9, 0.38, 1.3, gx, 0.62, 1.0, 0x93c5fd, 0x2563eb);
      // Boarding bridge pylon
      addBoxWithEdges(schGrp, 0.95, 1.65, 1.2, gx, 1.2, -3.2, 0xdbeafe, 0x3b82f6, 0.85);
    });
    // Schengen Banner Arch
    addBoxWithEdges(schGrp, 3.6, 0.8, 0.25, -7.0, 2.1, -0.5, 0xffffff, 0x2563eb);
    tagGroupInteractive(schGrp, 'p1_schengen', 'gates');
    level1Group.add(schGrp);

    // 2. Border Control Hall (Center-Right Divider — Warm Sand/Amber Accent)
    const p1BorderMeta = AREAS_3D.find((a) => a.key === 'p1_border');
    registerInteractivePad(level1Group, p1BorderMeta, 5.4, 0.18, 9.0, 9.6, 0.36, 2.2, 0xfef3c7);
    const borderGrp = new THREE.Group();
    [-0.5, 1.5, 3.5].forEach((bz) => {
      addBoxWithEdges(borderGrp, 1.6, 1.15, 0.85, 9.6, 1.0, bz, 0xffffff, 0xd97706);
    });
    tagGroupInteractive(borderGrp, 'p1_border', 'security');
    level1Group.add(borderGrp);

    // 3. Non-Schengen Wing & Bus Gates (Far Right)
    const p1NonMeta = AREAS_3D.find((a) => a.key === 'p1_nonschengen');
    registerInteractivePad(level1Group, p1NonMeta, 11.2, 0.18, 9.0, 18.2, 0.36, 2.2, 0xffedd5);
    const nonGrp = new THREE.Group();
    [14.5, 18.2, 21.8].forEach((gx) => {
      addBoxWithEdges(nonGrp, 1.8, 0.72, 0.9, gx, 0.8, -1.3, 0xffffff, 0xd97706);
      addBoxWithEdges(nonGrp, 1.6, 0.38, 1.1, gx, 0.62, 1.2, 0xfde68a, 0xb45309);
    });
    addBoxWithEdges(nonGrp, 2.4, 1.5, 1.2, 16.5, 1.15, -3.2, 0xfef3c7, 0xd97706);
    tagGroupInteractive(nonGrp, 'p1_nonschengen', 'gates');
    level1Group.add(nonGrp);

    // 4. Elevated Jetbridges + 4 Commercial Jetliners (Level 1)
    const cabin1Grp = new THREE.Group();
    [-18.0, -9.5, -1.0, 16.5].forEach((jx) => {
      addBoxWithEdges(cabin1Grp, 0.85, 0.9, 3.8, jx, 1.15, -5.0, 0xdbeafe, 0x3b82f6, 0.72);
      buildAircraft3D(cabin1Grp, jx - 0.6, 0.4, -9.2, 0.38, 'p1_cabin', 'cabin');
    });
    tagGroupInteractive(cabin1Grp, 'p1_cabin', 'cabin');
    level1Group.add(cabin1Grp);
    registerInteractivePad(level1Group, AREAS_3D.find((a) => a.key === 'p1_cabin'), 42, 0.08, 4.8, 0, 0.36, -9.2, 0xeff6ff);

    // =========================================================================
    // CAMERA STATE (360° ORBIT, PAN, ZOOM & EASE-IN-OUT FLY-TO)
    // =========================================================================
    const camState = {
      theta: 0.62,
      phi: 0.92,
      radius: 42,
      target: new THREE.Vector3(0, 0.8, 1.5),
      goalTheta: 0.62,
      goalPhi: 0.92,
      goalRadius: 42,
      goalTarget: new THREE.Vector3(0, 0.8, 1.5)
    };

    let currentLevel = initialLevel;
    let selectedAreaKey = initialSelectedKey;
    let hoveredAreaKey = null;
    let currentFilter = 'all';
    let zoneStatusCache = {};

    let flyAnim = null; // { startTime, duration, fromTheta, fromPhi, fromRadius, fromTarget, toTheta, toPhi, toRadius, toTarget }

    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function applyLevelVisibility() {
      if (currentLevel === 'level0') {
        level0Group.visible = true;
        level0Group.position.y = 0;
        level1Group.visible = false;
      } else if (currentLevel === 'level1') {
        level0Group.visible = false;
        level1Group.visible = true;
        level1Group.position.y = 0;
      } else {
        level0Group.visible = true;
        level0Group.position.y = 0;
        level1Group.visible = true;
        level1Group.position.y = 6.2;
      }
    }

    function updateVisualMaterials(statusesByZone, filterMode = 'all') {
      zoneStatusCache = statusesByZone || {};
      currentFilter = filterMode || 'all';

      areaMeshGroups.forEach((entry, key) => {
        const meta = entry.areaMeta;
        const st = zoneStatusCache[meta.zoneId] || { openCnt: 0, criticalCnt: 0, score: 100 };
        const isSelected = key === selectedAreaKey;
        const isHovered = key === hoveredAreaKey;

        const hasIssues = st.openCnt > 0;
        const isDimmed =
          (currentFilter === 'issues' && !hasIssues) ||
          (currentFilter === 'clean' && hasIssues);

        let targetColorHex = entry.baseColor;
        let edgeHex = 0x94a3b8;

        if (isSelected) {
          targetColorHex = 0xbfdbfe;
          edgeHex = 0x2563eb;
        } else if (st.criticalCnt > 0 || st.openCnt >= 3) {
          targetColorHex = 0xfecaca;
          edgeHex = 0xef4444;
        } else if (st.openCnt > 0) {
          targetColorHex = 0xfef3c7;
          edgeHex = 0xf59e0b;
        } else {
          targetColorHex = isHovered ? 0xdbeafe : entry.baseColor;
          edgeHex = isHovered ? 0x3b82f6 : 0x10b981;
        }

        entry.padMat.color.setHex(targetColorHex);
        entry.padMat.opacity = isDimmed ? 0.28 : 0.95;
        entry.padEdgeMat.color.setHex(edgeHex);

        // Update floating HTML pill badge
        const lbl = labelDomMap.get(key);
        if (lbl) {
          const isVisibleLevel =
            currentLevel === 'both' || meta.level === currentLevel;
          lbl.style.display = isVisibleLevel ? 'inline-flex' : 'none';
          lbl.classList.toggle('is-selected', isSelected);
          lbl.classList.toggle('is-dimmed', isDimmed);

          const dot = lbl.querySelector('.map3d-dot');
          const badge = lbl.querySelector('.map3d-count');
          if (dot) {
            dot.style.backgroundColor =
              st.openCnt === 0 ? '#10B981' : st.criticalCnt > 0 || st.openCnt >= 3 ? '#EF4444' : '#F59E0B';
          }
          if (badge) {
            badge.textContent = st.openCnt > 0 ? String(st.openCnt) : '✓';
            badge.style.backgroundColor = isSelected
              ? 'rgba(255,255,255,0.22)'
              : st.openCnt > 0
              ? '#FEE2E2'
              : '#ECFDF5';
            badge.style.color = isSelected ? '#FFFFFF' : st.openCnt > 0 ? '#B91C1C' : '#047857';
          }
        }
      });
    }

    // Build floating HTML labels
    AREAS_3D.forEach((areaMeta) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map3d-label';
      btn.innerHTML = `
        <span class="map3d-dot w-2 h-2 rounded-full shrink-0" style="background-color:#10B981;"></span>
        <span>${escapeHtml(areaMeta.shortLabel)}</span>
        <span class="map3d-count font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded-full">0</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectArea(areaMeta.key, true);
      });
      labelsLayer.appendChild(btn);
      labelDomMap.set(areaMeta.key, btn);
    });

    function flyToArea(areaMeta) {
      if (!areaMeta) return;
      const yBonus = currentLevel === 'both' && areaMeta.level === 'level1' ? 6.2 : 0;
      const tx = areaMeta.focus[0];
      const ty = areaMeta.focus[1] + yBonus;
      const tz = areaMeta.focus[2];

      flyAnim = {
        startTime: performance.now(),
        duration: 620,
        fromTheta: camState.goalTheta,
        fromPhi: camState.goalPhi,
        fromRadius: camState.goalRadius,
        fromTarget: camState.goalTarget.clone(),
        toTheta: camState.goalTheta,
        toPhi: 0.86,
        toRadius: Math.max(12, Math.min(26, areaMeta.radius || 20)),
        toTarget: new THREE.Vector3(tx, ty, tz)
      };
    }

    function selectArea(areaKey, shouldFly = true) {
      const meta = AREAS_3D.find((a) => a.key === areaKey);
      if (!meta) return;
      selectedAreaKey = areaKey;
      updateVisualMaterials(zoneStatusCache, currentFilter);
      if (shouldFly) flyToArea(meta);
      if (onSelectArea) onSelectArea(meta);
    }

    function resetCamera(preset = 'iso') {
      const centerY = currentLevel === 'both' ? 3.5 : 0.8;
      if (preset === 'top') {
        flyAnim = {
          startTime: performance.now(),
          duration: 550,
          fromTheta: camState.goalTheta,
          fromPhi: camState.goalPhi,
          fromRadius: camState.goalRadius,
          fromTarget: camState.goalTarget.clone(),
          toTheta: 0,
          toPhi: 0.24,
          toRadius: 44,
          toTarget: new THREE.Vector3(0, centerY, 1.0)
        };
      } else {
        flyAnim = {
          startTime: performance.now(),
          duration: 600,
          fromTheta: camState.goalTheta,
          fromPhi: camState.goalPhi,
          fromRadius: camState.goalRadius,
          fromTarget: camState.goalTarget.clone(),
          toTheta: 0.62,
          toPhi: 0.92,
          toRadius: currentLevel === 'both' ? 46 : 42,
          toTarget: new THREE.Vector3(0, centerY, 1.5)
        };
      }
    }

    function zoomBy(delta) {
      flyAnim = null;
      camState.goalRadius = Math.max(10, Math.min(64, camState.goalRadius + delta));
    }

    // =========================================================================
    // POINTER & TOUCH INTERACTION (ORBIT, PAN, PINCH-ZOOM, CLICK RAYCAST)
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    const mouseNdc = new THREE.Vector2();
    let pointerMode = null; // 'orbit' | 'pan' | 'pinch'
    let dragStart = { x: 0, y: 0, moved: 0 };
    let lastPt = { x: 0, y: 0 };
    let pinchStartDist = 0;
    let pinchStartRadius = camState.goalRadius;

    function showHoverTooltip(e, areaMeta) {
      const st = (zoneStatusCache && zoneStatusCache[areaMeta.zoneId]) || { openCnt: 0, score: 100 };
      tooltipEl.innerHTML = `
        <div class="text-xs font-bold text-[#0F172A]">${escapeHtml(areaMeta.title)}</div>
        <div class="text-[11px] text-[#475569] mt-0.5">
          Zgodność: <strong class="font-mono text-[#0F172A]">${st.score}%</strong> •
          Otwarte niezg.: <strong class="font-mono ${st.openCnt > 0 ? 'text-[#DC2626]' : 'text-[#059669]'}">${st.openCnt}</strong>
        </div>
        <div class="text-[10px] text-[#3B82F6] mt-0.5 font-semibold">Kliknij, aby otworzyć i przybliżyć</div>
      `;
      tooltipEl.style.left = `${Math.min(window.innerWidth - 250, e.clientX + 14)}px`;
      tooltipEl.style.top = `${Math.max(10, e.clientY - 12)}px`;
      tooltipEl.classList.remove('hidden');
    }

    function hideHoverTooltip() {
      tooltipEl.classList.add('hidden');
    }

    function pickAreaAtClient(clientX, clientY) {
      const rect = renderer.domElement.getBoundingClientRect();
      mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouseNdc, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      for (let i = 0; i < hits.length; i++) {
        const obj = hits[i].object;
        if (!obj.visible) continue;
        // Skip hidden level meshes
        let p = obj;
        let hidden = false;
        while (p) {
          if (p.visible === false) { hidden = true; break; }
          p = p.parent;
        }
        if (hidden) continue;
        if (obj.userData && obj.userData.areaKey) {
          return AREAS_3D.find((a) => a.key === obj.userData.areaKey) || null;
        }
      }
      return null;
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
          camState.goalTheta -= dx * 0.0085;
          camState.goalPhi = Math.max(0.22, Math.min(1.44, camState.goalPhi - dy * 0.0075));
        } else if (pointerMode === 'pan') {
          const panScale = camState.goalRadius * 0.0014;
          const forward = new THREE.Vector3(-Math.sin(camState.theta), 0, -Math.cos(camState.theta));
          const right = new THREE.Vector3(Math.cos(camState.theta), 0, -Math.sin(camState.theta));
          camState.goalTarget.addScaledVector(right, -dx * panScale);
          camState.goalTarget.addScaledVector(forward, dy * panScale);
          camState.goalTarget.x = Math.max(-32, Math.min(32, camState.goalTarget.x));
          camState.goalTarget.z = Math.max(-24, Math.min(24, camState.goalTarget.z));
        }
        hideHoverTooltip();
        return;
      }

      // Hover raycast
      const hitArea = pickAreaAtClient(e.clientX, e.clientY);
      const nextKey = hitArea ? hitArea.key : null;
      if (nextKey !== hoveredAreaKey) {
        hoveredAreaKey = nextKey;
        updateVisualMaterials(zoneStatusCache, currentFilter);
      }
      canvasWrap.classList.toggle('is-hovering', Boolean(hitArea));
      if (hitArea) showHoverTooltip(e, hitArea);
      else hideHoverTooltip();
    };

    const onMouseUp = (e) => {
      const wasDrag = dragStart.moved >= 7;
      const mode = pointerMode;
      pointerMode = null;
      canvasWrap.classList.remove('is-grabbing');
      if (!wasDrag && mode === 'orbit') {
        const hitArea = pickAreaAtClient(e.clientX, e.clientY);
        if (hitArea) selectArea(hitArea.key, true);
      }
    };

    const onMouseLeave = () => {
      hoveredAreaKey = null;
      canvasWrap.classList.remove('is-hovering');
      hideHoverTooltip();
    };

    const onWheel = (e) => {
      e.preventDefault();
      flyAnim = null;
      const factor = e.deltaY > 0 ? 1.09 : 0.91;
      camState.goalRadius = Math.max(10, Math.min(64, camState.goalRadius * factor));
    };

    // Touch support (1 finger orbit, 2 finger pan + pinch zoom)
    const onTouchStart = (e) => {
      flyAnim = null;
      if (e.touches.length === 1) {
        pointerMode = 'orbit';
        dragStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, moved: 0 };
        lastPt = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.touches.length === 2) {
        pointerMode = 'pinch';
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        pinchStartDist = Math.hypot(dx, dy);
        pinchStartRadius = camState.goalRadius;
        lastPt = {
          x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
          y: (e.touches[0].clientY + e.touches[1].clientY) / 2
        };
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
        camState.goalPhi = Math.max(0.22, Math.min(1.44, camState.goalPhi - dy * 0.0085));
      } else if (e.touches.length === 2 && pointerMode === 'pinch') {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (pinchStartDist > 10) {
          camState.goalRadius = Math.max(10, Math.min(64, pinchStartRadius * (pinchStartDist / dist)));
        }
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const panDx = midX - lastPt.x;
        const panDy = midY - lastPt.y;
        lastPt = { x: midX, y: midY };
        const panScale = camState.goalRadius * 0.0014;
        const forward = new THREE.Vector3(-Math.sin(camState.theta), 0, -Math.cos(camState.theta));
        const right = new THREE.Vector3(Math.cos(camState.theta), 0, -Math.sin(camState.theta));
        camState.goalTarget.addScaledVector(right, -panDx * panScale);
        camState.goalTarget.addScaledVector(forward, panDy * panScale);
      }
    };

    const onTouchEnd = (e) => {
      if (e.touches.length === 0) {
        const wasTap = dragStart.moved < 8 && pointerMode === 'orbit';
        pointerMode = null;
        if (wasTap) {
          const hitArea = pickAreaAtClient(lastPt.x, lastPt.y);
          if (hitArea) selectArea(hitArea.key, true);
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

    // Resize Handling
    function handleResize() {
      const w = Math.max(320, viewportEl.clientWidth || 720);
      const h = Math.max(320, viewportEl.clientHeight || 560);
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

    // Animation Loop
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

      // Smooth damping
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

      // Project floating 3D->2D pill labels cleanly
      const vw = viewportEl.clientWidth || 720;
      const vh = viewportEl.clientHeight || 560;
      areaMeshGroups.forEach((entry, key) => {
        const lbl = labelDomMap.get(key);
        if (!lbl || lbl.style.display === 'none') return;
        entry.anchor.getWorldPosition(tempVec);
        tempVec.project(camera);
        if (tempVec.z > 1) {
          lbl.style.visibility = 'hidden';
          return;
        }
        const sx = (tempVec.x * 0.5 + 0.5) * vw;
        const sy = (-tempVec.y * 0.5 + 0.5) * vh;
        if (sx < -40 || sx > vw + 40 || sy < 10 || sy > vh + 20) {
          lbl.style.visibility = 'hidden';
          return;
        }
        lbl.style.visibility = 'visible';
        lbl.style.left = `${Math.round(sx)}px`;
        lbl.style.top = `${Math.round(sy)}px`;
      });
    }

    // Initial setup
    applyLevelVisibility();
    if (getStatusForZone) updateVisualMaterials(getStatusForZone(), 'all');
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
      hideHoverTooltip();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      viewportEl.innerHTML = '';
    }

    return {
      setLevel(nextLevel) {
        currentLevel = nextLevel;
        applyLevelVisibility();
        updateVisualMaterials(zoneStatusCache, currentFilter);
        resetCamera('iso');
      },
      selectArea,
      updateStatuses(statusesByZone, filterMode) {
        updateVisualMaterials(statusesByZone, filterMode);
      },
      zoomIn: () => zoomBy(-5.5),
      zoomOut: () => zoomBy(5.5),
      resetIso: () => resetCamera('iso'),
      resetTop: () => resetCamera('top'),
      dispose
    };
  }

  window.FlyAuTerminal3D = {
    AREAS_3D,
    createMaquette
  };
})();
