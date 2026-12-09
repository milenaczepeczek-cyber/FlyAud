/* FlyAu — Interactive 3D Architectural Airport Terminal T2 Maquette (Three.js WebGL)
   Port Lotniczy Gdańsk im. Lecha Wałęsy (GDN / EPGD)
   Canonical 7 Real Terminal T2 Zones (1:1 Single Source of Truth):
   1. kissfly      — Strefa Kiss & Fly (Podjazd przed Terminalem T2)
   2. pkm          — Stacja Kolejowa PKM & Komunikacja (Train / Bus / Taxi)
   3. departures   — Hala Odlotów & Check-in (Departures / Landside)
   4. security     — Kontrola Bezpieczeństwa & Fast Track (Security Control)
   5. schengen     — Bramki Odlotów — Strefa Schengen (Gates G11–G24)
   6. nonschengen  — Kontrola Graniczna & Strefa Non-Schengen (Border Control / Gates G25–G32 & Bus Gates)
   7. arrivals_bhs — Hala Przylotów & Sortownia Bagażowa (Arrivals / Baggage Claim & BHS)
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

  // Exact 7 Canonical Terminal T2 GDN Zones (1:1 with FlyAuData.getDefaultZones())
  const ZONES_3D = [
    {
      zoneId: 'kissfly',
      floorGroup: 'level0',
      title: 'Strefa Kiss & Fly (Podjazd przed Terminalem T2)',
      shortLabel: '1. Kiss & Fly',
      focus: [0, 0.5, 11.4],
      radius: 22,
      labelPos: [-9.5, 1.9, 11.4]
    },
    {
      zoneId: 'pkm',
      floorGroup: 'level0',
      title: 'Stacja Kolejowa PKM & Komunikacja (Train / Bus / Taxi)',
      shortLabel: '2. Stacja PKM & Bus/Taxi',
      focus: [8.5, 1.8, 15.2],
      radius: 21,
      labelPos: [9.0, 3.1, 15.6]
    },
    {
      zoneId: 'departures',
      floorGroup: 'level0',
      title: 'Hala Odlotów & Check-in (Departures / Landside)',
      shortLabel: '3. Hala Odlotów & Check-in',
      focus: [-11.5, 1.1, 4.8],
      radius: 19,
      labelPos: [-11.8, 2.7, 4.8]
    },
    {
      zoneId: 'security',
      floorGroup: 'level0',
      title: 'Kontrola Bezpieczeństwa & Fast Track (Security Control)',
      shortLabel: '4. Security & Fast Track',
      focus: [-1.2, 1.3, 3.4],
      radius: 17,
      labelPos: [-1.2, 3.1, 3.4]
    },
    {
      zoneId: 'schengen',
      floorGroup: 'level1',
      title: 'Bramki Odlotów — Strefa Schengen (Gates G11–G24)',
      shortLabel: '5. Bramki Schengen (G11–G24)',
      focus: [-7.6, 1.6, -5.2],
      radius: 22,
      labelPos: [-7.8, 3.3, -5.2]
    },
    {
      zoneId: 'nonschengen',
      floorGroup: 'level1',
      title: 'Kontrola Graniczna & Strefa Non-Schengen (G25–G32 & Bus Gates)',
      shortLabel: '6. Non-Schengen & Border (G25–G32)',
      focus: [13.5, 1.6, -5.2],
      radius: 19,
      labelPos: [13.5, 3.3, -5.2]
    },
    {
      zoneId: 'arrivals_bhs',
      floorGroup: 'level0',
      title: 'Hala Przylotów & Sortownia Bagażowa (Arrivals / BHS)',
      shortLabel: '7. Przyloty & Sortownia BHS',
      focus: [12.0, 1.2, 4.2],
      radius: 19,
      labelPos: [12.0, 2.8, 4.2]
    }
  ];

  function createMaquette(options) {
    const THREE = window.THREE;
    if (!THREE) return null;

    const {
      viewportEl,
      initialLevel = 'all', // 'all' | 'level0' | 'level1'
      initialSelectedZoneId = 'security',
      getStatusForZone,
      onSelectZone
    } = options;

    if (!viewportEl) return null;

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

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F5FAFF');
    scene.fog = new THREE.Fog('#F5FAFF', 72, 130);

    const width = Math.max(320, viewportEl.clientWidth || 720);
    const height = Math.max(320, viewportEl.clientHeight || 560);
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 220);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    canvasWrap.appendChild(renderer.domElement);

    // Architectural Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xdbeafe, 0.94);
    hemiLight.position.set(0, 42, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.72);
    dirLight.position.set(28, 40, 26);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 115;
    const d = 40;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.34);
    rimLight.position.set(-28, 18, -22);
    scene.add(rimLight);

    // Ground & Blueprint Grid
    const groundGeo = new THREE.PlaneGeometry(170, 150);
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

    const geometries = [groundGeo];
    const materials = [groundMat];
    const interactiveMeshes = [];
    const zoneEntries = new Map(); // zoneId -> { meta, pad, padMat, padEdgeMat, anchor, baseColor, level }
    const labelDomMap = new Map(); // zoneId -> button el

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
        mesh.add(new THREE.LineSegments(edgesGeo, edgeMat));
      }
      return { mesh, mat };
    }

    function registerInteractivePad(parent, zoneMeta, w, h, dSize, x, y, z, defaultColor = 0xffffff) {
      const geo = trackGeo(new THREE.BoxGeometry(w, h, dSize));
      const padMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: defaultColor,
          roughness: 0.72,
          metalness: 0.04,
          transparent: true,
          opacity: 0.95
        })
      );
      const pad = new THREE.Mesh(geo, padMat);
      pad.position.set(x, y, z);
      pad.receiveShadow = true;
      pad.userData.zoneId = zoneMeta.zoneId;
      parent.add(pad);

      const edgesGeo = trackGeo(new THREE.EdgesGeometry(geo));
      const padEdgeMat = trackMat(new THREE.LineBasicMaterial({ color: 0x94a3b8 }));
      pad.add(new THREE.LineSegments(edgesGeo, padEdgeMat));

      interactiveMeshes.push(pad);

      const anchor = new THREE.Object3D();
      anchor.position.set(zoneMeta.labelPos[0], zoneMeta.labelPos[1], zoneMeta.labelPos[2]);
      parent.add(anchor);

      zoneEntries.set(zoneMeta.zoneId, {
        meta: zoneMeta,
        pad,
        padMat,
        padEdgeMat,
        anchor,
        baseColor: defaultColor
      });
      return pad;
    }

    function tagGroupInteractive(group, zoneId) {
      group.traverse((child) => {
        if (child.isMesh) {
          child.userData.zoneId = zoneId;
          interactiveMeshes.push(child);
        }
      });
    }

    function buildDecorativeAircraft(parent, x, y, z, rotY, zoneId) {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      grp.rotation.y = rotY;

      const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.1 }));
      const accentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.4, metalness: 0.15 }));
      const darkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.2 }));
      const edgeMat = trackMat(new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 }));

      const fuseGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.4, 5.1, 16));
      fuseGeo.rotateX(Math.PI / 2);
      const fuse = new THREE.Mesh(fuseGeo, whiteMat);
      fuse.position.y = 0.85;
      fuse.castShadow = true;
      grp.add(fuse);

      const noseGeo = trackGeo(new THREE.ConeGeometry(0.45, 0.95, 16));
      noseGeo.rotateX(Math.PI / 2);
      const nose = new THREE.Mesh(noseGeo, whiteMat);
      nose.position.set(0, 0.85, 3.0);
      grp.add(nose);

      const cockpit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.16, 0.34)), darkMat);
      cockpit.position.set(0, 1.04, 2.68);
      grp.add(cockpit);

      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0.65);
      wingShape.lineTo(3.25, -0.7);
      wingShape.lineTo(3.25, -1.1);
      wingShape.lineTo(0, -0.3);
      wingShape.lineTo(-3.25, -1.1);
      wingShape.lineTo(-3.25, -0.7);
      wingShape.closePath();

      const wingGeo = trackGeo(new THREE.ExtrudeGeometry(wingShape, { depth: 0.1, bevelEnabled: false }));
      wingGeo.rotateX(Math.PI / 2);
      const wings = new THREE.Mesh(wingGeo, whiteMat);
      wings.position.set(0, 0.82, 0.35);
      wings.castShadow = true;
      wings.add(new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(wingGeo)), edgeMat));
      grp.add(wings);

      [-1.1, 1.1].forEach((ex) => {
        const engGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.8, 12));
        engGeo.rotateX(Math.PI / 2);
        const eng = new THREE.Mesh(engGeo, accentMat);
        eng.position.set(ex, 0.56, 0.42);
        eng.castShadow = true;
        grp.add(eng);
      });

      const hTail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.08, 0.48)), whiteMat);
      hTail.position.set(0, 0.92, -2.3);
      grp.add(hTail);

      const vTail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 1.05, 0.72)), accentMat);
      vTail.position.set(0, 1.42, -2.3);
      vTail.castShadow = true;
      grp.add(vTail);

      tagGroupInteractive(grp, zoneId);
      parent.add(grp);
    }

    function buildTrain3D(parent, x, y, z, zoneId) {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      [-2.35, 2.35].forEach((cx) => {
        addBoxWithEdges(grp, 4.3, 0.85, 0.95, cx, 0.55, 0, 0xffffff, 0x475569);
        addBoxWithEdges(grp, 4.32, 0.2, 0.97, cx, 0.85, 0, 0x60a5fa, 0x3b82f6);
        addBoxWithEdges(grp, 3.6, 0.32, 0.98, cx, 0.6, 0, 0xbfdbfe, 0x64748b);
      });
      addBoxWithEdges(grp, 0.45, 0.72, 0.82, 0, 0.52, 0, 0x94a3b8, 0x475569);
      tagGroupInteractive(grp, zoneId);
      parent.add(grp);
    }

    function buildCarousel3D(parent, x, y, z, len, zoneId) {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      addBoxWithEdges(grp, 1.15, 0.32, len, 0, 0.2, 0, 0x475569, 0x1e293b);
      addBoxWithEdges(grp, 0.62, 0.42, len - 0.55, 0, 0.25, 0, 0xe2e8f0, 0x94a3b8);
      tagGroupInteractive(grp, zoneId);
      parent.add(grp);
    }

    // =========================================================================
    // UNIFIED PORT LOTNICZY GDAŃSK (TERMINAL T2) — EXACT 7 ZONES IN 3D
    // =========================================================================
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Base plinth + Airside background slab
    addBoxWithEdges(rootGroup, 54, 0.28, 40, 0, 0.14, 0, 0xf8fafc, 0xcbd5e1, 1, false);
    addBoxWithEdges(rootGroup, 50, 0.1, 10.5, 0, 0.32, -14.5, 0xf1f5f9, 0xe2e8f0, 1, false);

    // 1. STREFA KISS & FLY (Front Roadway z=11.4)
    const mKiss = ZONES_3D.find((z) => z.zoneId === 'kissfly');
    registerInteractivePad(rootGroup, mKiss, 48, 0.16, 4.4, 0, 0.36, 11.4, 0xe2e8f0);
    [-10, 0, 10].forEach((cx) => {
      for (let i = -2; i <= 2; i++) {
        addBoxWithEdges(rootGroup, 0.34, 0.04, 3.0, cx + i * 0.58, 0.45, 11.4, 0xffffff, null, 1, false);
      }
    });
    const taxiGrp = new THREE.Group();
    addBoxWithEdges(taxiGrp, 1.6, 0.55, 0.85, 5.2, 0.72, 11.0, 0xfacc15, 0xca8a04);
    addBoxWithEdges(taxiGrp, 0.9, 0.35, 0.75, 5.1, 1.1, 11.0, 0xfef08a, 0xca8a04);
    tagGroupInteractive(taxiGrp, 'kissfly');
    rootGroup.add(taxiGrp);

    const busGrp = new THREE.Group();
    addBoxWithEdges(busGrp, 3.6, 1.05, 1.0, -5.5, 0.96, 12.2, 0xffffff, 0x475569);
    addBoxWithEdges(busGrp, 3.62, 0.25, 1.02, -5.5, 1.38, 12.2, 0x60a5fa, 0x2563eb);
    tagGroupInteractive(busGrp, 'kissfly');
    rootGroup.add(busGrp);

    // 2. STACJA KOLEJOWA PKM & KOMUNIKACJA (Train / Bus / Taxi z=15.6)
    const mPkm = ZONES_3D.find((z) => z.zoneId === 'pkm');
    registerInteractivePad(rootGroup, mPkm, 50, 0.32, 2.6, 0, 0.96, 15.6, 0xe2e8f0);
    [-20, -10, 0, 10, 20].forEach((px) => {
      addBoxWithEdges(rootGroup, 0.7, 0.8, 0.9, px, 0.56, 15.6, 0xcbd5e1, 0x94a3b8);
    });
    buildTrain3D(rootGroup, 9.5, 1.15, 15.6, 'pkm');
    const skywalk = addBoxWithEdges(rootGroup, 1.45, 0.88, 6.4, 14.0, 1.56, 12.2, 0xdbeafe, 0x3b82f6, 0.72);
    tagGroupInteractive(skywalk.mesh, 'pkm');

    // Architectural Terminal T2 Outer Perimeter Frame
    addBoxWithEdges(rootGroup, 42.4, 2.0, 0.26, 0, 1.36, -9.8, 0xf1f5f9, 0x64748b, 0.85);
    addBoxWithEdges(rootGroup, 0.26, 2.0, 18.8, -21.2, 1.36, -0.4, 0xffffff, 0x64748b);
    addBoxWithEdges(rootGroup, 0.26, 2.0, 18.8, 21.2, 1.36, -0.4, 0xffffff, 0x64748b);
    // Front glazed entrance facade
    addBoxWithEdges(rootGroup, 13.5, 1.75, 0.22, -14.2, 1.25, 8.9, 0xe0f2fe, 0x60a5fa, 0.55);
    addBoxWithEdges(rootGroup, 8.5, 1.75, 0.22, -1.2, 1.25, 8.9, 0xe0f2fe, 0x60a5fa, 0.55);
    addBoxWithEdges(rootGroup, 13.5, 1.75, 0.22, 13.5, 1.25, 8.9, 0xe0f2fe, 0x60a5fa, 0.55);

    // 3. HALA ODLOTÓW & CHECK-IN (Departures / Landside — Left-Front)
    const mDep = ZONES_3D.find((z) => z.zoneId === 'departures');
    registerInteractivePad(rootGroup, mDep, 14.5, 0.16, 8.2, -13.2, 0.38, 4.6, 0xf0fdf4);
    const depGrp = new THREE.Group();
    [-17.4, -14.0, -10.6].forEach((cx) => {
      addBoxWithEdges(depGrp, 1.9, 0.65, 2.3, cx, 0.78, 4.5, 0xffffff, 0x64748b);
      addBoxWithEdges(depGrp, 1.92, 0.12, 2.32, cx, 1.12, 4.5, 0xbbf7d0, 0x16a34a);
    });
    // PRM Desk + Self-check-in kiosks
    addBoxWithEdges(depGrp, 2.2, 0.58, 0.9, -7.8, 0.72, 6.8, 0xe0f2fe, 0x3b82f6);
    tagGroupInteractive(depGrp, 'departures');
    rootGroup.add(depGrp);

    // 4. KONTROLA BEZPIECZEŃSTWA & FAST TRACK (Center Glass Pavilion)
    const mSec = ZONES_3D.find((z) => z.zoneId === 'security');
    registerInteractivePad(rootGroup, mSec, 9.4, 0.18, 9.6, -1.2, 0.39, 3.6, 0xdbeafe);
    const secGrp = new THREE.Group();
    addBoxWithEdges(secGrp, 0.16, 1.55, 9.4, -5.8, 1.2, 3.6, 0xbae6fd, 0x3b82f6, 0.55);
    addBoxWithEdges(secGrp, 0.16, 1.55, 9.4, 3.5, 1.2, 3.6, 0xbae6fd, 0x3b82f6, 0.55);
    [-3.6, -1.2, 1.2].forEach((lx) => {
      addBoxWithEdges(secGrp, 0.85, 0.48, 4.4, lx, 0.72, 3.2, 0xf8fafc, 0x475569);
      addBoxWithEdges(secGrp, 1.05, 0.95, 1.2, lx, 0.96, 3.0, 0x60a5fa, 0x2563eb);
      addBoxWithEdges(secGrp, 0.9, 1.35, 0.3, lx + 0.95, 1.15, 3.9, 0xffffff, 0x3b82f6, 0.75);
    });
    tagGroupInteractive(secGrp, 'security');
    rootGroup.add(secGrp);

    // 7. HALA PRZYLOTÓW & SORTOWNIA BAGAŻOWA (Arrivals & BHS — Right-Front/Mid)
    const mArr = ZONES_3D.find((z) => z.zoneId === 'arrivals_bhs');
    registerInteractivePad(rootGroup, mArr, 16.4, 0.16, 9.2, 12.6, 0.38, 4.0, 0xf8fafc);
    const arrGrp = new THREE.Group();
    [6.8, 9.4, 12.0, 14.6, 17.2].forEach((bx) => {
      buildCarousel3D(arrGrp, bx, 0.46, 2.2, 3.6, 'arrivals_bhs');
    });
    // Lost & Found & Arrivals Welcome Desk
    addBoxWithEdges(arrGrp, 3.4, 0.65, 0.9, 12.0, 0.78, 6.8, 0xe0f2fe, 0x3b82f6);
    tagGroupInteractive(arrGrp, 'arrivals_bhs');
    rootGroup.add(arrGrp);

    // 5. BRAMKI ODLOTÓW — STREFA SCHENGEN (Gates G11–G24 — Left/Center Pier)
    const mSch = ZONES_3D.find((z) => z.zoneId === 'schengen');
    registerInteractivePad(rootGroup, mSch, 26.8, 0.18, 8.2, -7.4, 0.38, -5.2, 0xe0f2fe);
    const schGrp = new THREE.Group();
    [-17.5, -13.5, -9.5, -5.5, -1.5, 2.5].forEach((gx) => {
      addBoxWithEdges(schGrp, 1.7, 0.72, 0.9, gx, 0.8, -7.8, 0xffffff, 0x3b82f6);
      addBoxWithEdges(schGrp, 1.9, 0.38, 1.3, gx, 0.62, -5.0, 0x93c5fd, 0x2563eb);
      addBoxWithEdges(schGrp, 0.95, 1.65, 1.2, gx, 1.2, -9.4, 0xdbeafe, 0x3b82f6, 0.85);
    });
    // 3 Glass Jetbridges + Decorative White Aircraft docked to Schengen Pier
    [-15.5, -7.0, 1.5].forEach((jx) => {
      addBoxWithEdges(schGrp, 0.85, 0.9, 3.6, jx, 1.15, -11.4, 0xdbeafe, 0x3b82f6, 0.72);
      buildDecorativeAircraft(schGrp, jx - 0.6, 0.4, -15.4, 0.38, 'schengen');
    });
    tagGroupInteractive(schGrp, 'schengen');
    rootGroup.add(schGrp);

    // 6. KONTROLA GRANICZNA & STREFA NON-SCHENGEN (Border Control / Gates G25–G32 & Bus Gates — Right Pier)
    const mNon = ZONES_3D.find((z) => z.zoneId === 'nonschengen');
    registerInteractivePad(rootGroup, mNon, 14.0, 0.18, 8.2, 13.8, 0.38, -5.2, 0xfef3c7);
    const nonGrp = new THREE.Group();
    // Border Control Passport Booths separating Schengen & Non-Schengen
    [-7.6, -5.4, -3.2].forEach((bz) => {
      addBoxWithEdges(nonGrp, 1.6, 1.15, 0.9, 7.6, 1.0, bz, 0xffffff, 0xd97706);
    });
    // Non-Schengen Gates G25-G32 + Bus Gates pods
    [11.4, 15.0, 18.6].forEach((gx) => {
      addBoxWithEdges(nonGrp, 1.8, 0.72, 0.9, gx, 0.8, -7.8, 0xffffff, 0xd97706);
      addBoxWithEdges(nonGrp, 1.6, 0.38, 1.1, gx, 0.62, -4.8, 0xfde68a, 0xb45309);
    });
    // Jetbridge + 4th Aircraft at Non-Schengen Pier
    addBoxWithEdges(nonGrp, 0.85, 0.9, 3.6, 14.6, 1.15, -11.4, 0xfef3c7, 0xd97706, 0.75);
    buildDecorativeAircraft(nonGrp, 14.0, 0.4, -15.4, 0.36, 'nonschengen');
    tagGroupInteractive(nonGrp, 'nonschengen');
    rootGroup.add(nonGrp);

    // =========================================================================
    // CAMERA STATE (360° ORBIT, PAN, ZOOM & EASE-IN-OUT FLY-TO)
    // =========================================================================
    const camState = {
      theta: 0.62,
      phi: 0.92,
      radius: 44,
      target: new THREE.Vector3(0, 0.8, 0.5),
      goalTheta: 0.62,
      goalPhi: 0.92,
      goalRadius: 44,
      goalTarget: new THREE.Vector3(0, 0.8, 0.5)
    };

    let currentLevel = initialLevel;
    let selectedZoneId = initialSelectedZoneId;
    let hoveredZoneId = null;
    let currentFilter = 'all';
    let zoneStatusCache = {};
    let flyAnim = null;

    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function updateVisualMaterials(statusesByZone, filterMode = 'all') {
      zoneStatusCache = statusesByZone || {};
      currentFilter = filterMode || 'all';

      zoneEntries.forEach((entry, zId) => {
        const meta = entry.meta;
        const st = zoneStatusCache[zId] || { openCnt: 0, criticalCnt: 0, score: 100 };
        const isSelected = zId === selectedZoneId;
        const isHovered = zId === hoveredZoneId;
        const hasIssues = st.openCnt > 0;

        const levelMismatch =
          (currentLevel === 'level0' && meta.floorGroup !== 'level0') ||
          (currentLevel === 'level1' && meta.floorGroup !== 'level1');

        const filterDimmed =
          (currentFilter === 'issues' && !hasIssues) ||
          (currentFilter === 'clean' && hasIssues);

        const isDimmed = levelMismatch || filterDimmed;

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
        entry.padMat.opacity = isDimmed ? 0.25 : 0.96;
        entry.padEdgeMat.color.setHex(edgeHex);

        const lbl = labelDomMap.get(zId);
        if (lbl) {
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

    // Build floating HTML labels for all 7 canonical zones
    ZONES_3D.forEach((zoneMeta) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map3d-label';
      btn.innerHTML = `
        <span class="map3d-dot w-2 h-2 rounded-full shrink-0" style="background-color:#10B981;"></span>
        <span>${escapeHtml(zoneMeta.shortLabel)}</span>
        <span class="map3d-count font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded-full">0</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectZone(zoneMeta.zoneId, true);
      });
      labelsLayer.appendChild(btn);
      labelDomMap.set(zoneMeta.zoneId, btn);
    });

    function flyToTarget(tx, ty, tz, toPhi = 0.86, toRadius = 22) {
      flyAnim = {
        startTime: performance.now(),
        duration: 620,
        fromTheta: camState.goalTheta,
        fromPhi: camState.goalPhi,
        fromRadius: camState.goalRadius,
        fromTarget: camState.goalTarget.clone(),
        toTheta: camState.goalTheta,
        toPhi,
        toRadius,
        toTarget: new THREE.Vector3(tx, ty, tz)
      };
    }

    function selectZone(zoneId, shouldFly = true) {
      const meta = ZONES_3D.find((z) => z.zoneId === zoneId);
      if (!meta) return;
      selectedZoneId = zoneId;
      updateVisualMaterials(zoneStatusCache, currentFilter);
      if (shouldFly) {
        flyToTarget(meta.focus[0], meta.focus[1], meta.focus[2], 0.86, Math.max(13, Math.min(25, meta.radius || 20)));
      }
      if (onSelectZone) onSelectZone(meta);
    }

    function resetCamera(preset = 'iso') {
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
          toRadius: 46,
          toTarget: new THREE.Vector3(0, 0.8, 0.5)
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
          toRadius: 44,
          toTarget: new THREE.Vector3(0, 0.8, 0.5)
        };
      }
    }

    function zoomBy(delta) {
      flyAnim = null;
      camState.goalRadius = Math.max(10, Math.min(64, camState.goalRadius + delta));
    }

    // Pointer & Touch Interaction (360° Orbit, Pan, Pinch-Zoom, Click Raycast)
    const raycaster = new THREE.Raycaster();
    const mouseNdc = new THREE.Vector2();
    let pointerMode = null;
    let dragStart = { x: 0, y: 0, moved: 0 };
    let lastPt = { x: 0, y: 0 };
    let pinchStartDist = 0;
    let pinchStartRadius = camState.goalRadius;

    function showHoverTooltip(e, zoneMeta) {
      const st = (zoneStatusCache && zoneStatusCache[zoneMeta.zoneId]) || { openCnt: 0, score: 100 };
      tooltipEl.innerHTML = `
        <div class="text-xs font-bold text-[#0F172A]">${escapeHtml(zoneMeta.title)}</div>
        <div class="text-[11px] text-[#475569] mt-0.5">
          Zgodność: <strong class="font-mono text-[#0F172A]">${st.score}%</strong> •
          Otwarte niezg.: <strong class="font-mono ${st.openCnt > 0 ? 'text-[#DC2626]' : 'text-[#059669]'}">${st.openCnt}</strong>
        </div>
        <div class="text-[10px] text-[#3B82F6] mt-0.5 font-semibold">Kliknij, aby przybliżyć i otworzyć szczegóły</div>
      `;
      tooltipEl.style.left = `${Math.min(window.innerWidth - 250, e.clientX + 14)}px`;
      tooltipEl.style.top = `${Math.max(10, e.clientY - 12)}px`;
      tooltipEl.classList.remove('hidden');
    }

    function hideHoverTooltip() {
      tooltipEl.classList.add('hidden');
    }

    function pickZoneAtClient(clientX, clientY) {
      const rect = renderer.domElement.getBoundingClientRect();
      mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouseNdc, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      for (let i = 0; i < hits.length; i++) {
        const obj = hits[i].object;
        if (obj.userData && obj.userData.zoneId) {
          return ZONES_3D.find((z) => z.zoneId === obj.userData.zoneId) || null;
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
          camState.goalTarget.x = Math.max(-30, Math.min(30, camState.goalTarget.x));
          camState.goalTarget.z = Math.max(-22, Math.min(22, camState.goalTarget.z));
        }
        hideHoverTooltip();
        return;
      }

      const hitZone = pickZoneAtClient(e.clientX, e.clientY);
      const nextId = hitZone ? hitZone.zoneId : null;
      if (nextId !== hoveredZoneId) {
        hoveredZoneId = nextId;
        updateVisualMaterials(zoneStatusCache, currentFilter);
      }
      canvasWrap.classList.toggle('is-hovering', Boolean(hitZone));
      if (hitZone) showHoverTooltip(e, hitZone);
      else hideHoverTooltip();
    };

    const onMouseUp = (e) => {
      const wasDrag = dragStart.moved >= 7;
      const mode = pointerMode;
      pointerMode = null;
      canvasWrap.classList.remove('is-grabbing');
      if (!wasDrag && mode === 'orbit') {
        const hitZone = pickZoneAtClient(e.clientX, e.clientY);
        if (hitZone) selectZone(hitZone.zoneId, true);
      }
    };

    const onMouseLeave = () => {
      hoveredZoneId = null;
      canvasWrap.classList.remove('is-hovering');
      hideHoverTooltip();
    };

    const onWheel = (e) => {
      e.preventDefault();
      flyAnim = null;
      const factor = e.deltaY > 0 ? 1.09 : 0.91;
      camState.goalRadius = Math.max(10, Math.min(64, camState.goalRadius * factor));
    };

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
          const hitZone = pickZoneAtClient(lastPt.x, lastPt.y);
          if (hitZone) selectZone(hitZone.zoneId, true);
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

      const vw = viewportEl.clientWidth || 720;
      const vh = viewportEl.clientHeight || 560;
      zoneEntries.forEach((entry, zId) => {
        const lbl = labelDomMap.get(zId);
        if (!lbl) return;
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
        currentLevel = nextLevel || 'all';
        updateVisualMaterials(zoneStatusCache, currentFilter);
        if (currentLevel === 'level0') {
          flyToTarget(0, 1.0, 6.2, 0.9, 34);
        } else if (currentLevel === 'level1') {
          flyToTarget(0, 1.4, -6.5, 0.88, 34);
        } else {
          resetCamera('iso');
        }
      },
      selectZone,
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
    ZONES_3D,
    createMaquette
  };
})();
