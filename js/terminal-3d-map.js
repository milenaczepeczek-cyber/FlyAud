/* FlyAu — Sims-Style Isometric Cutaway 3D Airport Terminal Maquette (Three.js WebGL)
   Port Lotniczy Gdańsk im. Lecha Wałęsy (GDN / EPGD)
   Exact 13 Canonical Areas across 2 Levels (Single Source of Truth, ZERO PKM):
   POZIOM 0 (Hala Główna & Strefa Techniczna — 8):
     1. kissfly       — Kiss & Fly
     2. checkin       — Check-in
     3. security      — Security Control
     4. fasttrack     — Fast Track
     5. arrivals      — Arrivals
     6. baggage_claim — Baggage Claim
     7. cargo         — Cargo i Logistyka
     8. hangar_mro    — Hangar MRO i Narzędziownia
   POZIOM 1 (Pirs Odlotów & Płyta Airside — 5):
     9. gates          — Gates
    10. schengen       — Schengen
    11. border_control — Border Control
    12. non_schengen   — Non-Schengen
    13. bus_gates      — Bus Gates & Płyta Airside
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

  const ZONES_3D = [
    // POZIOM 0 — Hala Główna, Komunikacja & Strefa Techniczna
    {
      zoneId: 'kissfly',
      floorGroup: 'level0',
      title: '1. Kiss & Fly (Podjazd przed Terminalem T2)',
      shortLabel: '1. Kiss & Fly',
      focus: [2.0, 0.5, 13.8],
      radius: 26,
      labelPos: [-5.5, 1.8, 13.8]
    },
    {
      zoneId: 'checkin',
      floorGroup: 'level0',
      title: '2. Check-in (Hala Odlotów & Wyspy Odprawy)',
      shortLabel: '2. Check-in',
      focus: [-14.2, 1.1, 5.2],
      radius: 20,
      labelPos: [-14.2, 2.7, 5.2]
    },
    {
      zoneId: 'security',
      floorGroup: 'level0',
      title: '3. Security Control (Kontrola Bezpieczeństwa)',
      shortLabel: '3. Security Control',
      focus: [-1.4, 1.2, 4.4],
      radius: 17,
      labelPos: [-1.4, 2.8, 4.4]
    },
    {
      zoneId: 'fasttrack',
      floorGroup: 'level0',
      title: '4. Fast Track (Priorytetowy Korytarz Kontroli)',
      shortLabel: '4. Fast Track',
      focus: [-7.0, 1.2, 4.4],
      radius: 15,
      labelPos: [-7.0, 2.8, 4.4]
    },
    {
      zoneId: 'arrivals',
      floorGroup: 'level0',
      title: '5. Arrivals (Hala Przylotów & Strefa Spotkań)',
      shortLabel: '5. Arrivals',
      focus: [7.6, 1.1, 6.4],
      radius: 17,
      labelPos: [7.6, 2.7, 6.4]
    },
    {
      zoneId: 'baggage_claim',
      floorGroup: 'level0',
      title: '6. Baggage Claim (Odbiór Bagażu & Karuzele BHS)',
      shortLabel: '6. Baggage Claim',
      focus: [14.8, 1.1, 2.4],
      radius: 20,
      labelPos: [14.8, 2.7, 2.4]
    },
    {
      zoneId: 'cargo',
      floorGroup: 'level0',
      title: '7. Cargo i Logistyka (Magazyn, Doki & ULD)',
      shortLabel: '7. Cargo i Logistyka',
      focus: [27.5, 1.4, 3.8],
      radius: 22,
      labelPos: [27.5, 3.3, 3.8]
    },
    {
      zoneId: 'hangar_mro',
      floorGroup: 'level0',
      title: '8. Hangar MRO i Narzędziownia (Strefa Techniczna 5S)',
      shortLabel: '8. Hangar MRO & 5S',
      focus: [-27.8, 1.6, -9.2],
      radius: 23,
      labelPos: [-27.8, 3.6, -9.2]
    },
    // POZIOM 1 — Piętro 1: Pirs Pasażerski, Bramki & Samoloty (elevated at LEVEL1_Y = 3.8)
    {
      zoneId: 'gates',
      floorGroup: 'level1',
      title: '9. Gates (Piętro 1 — Główna Aleja Pirsu Odlotów & Poczekalnie)',
      shortLabel: '9. Gates',
      focus: [-13.4, 4.9, -5.6],
      radius: 21,
      labelPos: [-13.4, 6.7, -5.6]
    },
    {
      zoneId: 'schengen',
      floorGroup: 'level1',
      title: '10. Schengen (Piętro 1 — Bramki G11–G24 & Rękawy PBB)',
      shortLabel: '10. Schengen (G11–G24)',
      focus: [-1.4, 5.0, -7.8],
      radius: 25,
      labelPos: [-1.4, 6.9, -7.8]
    },
    {
      zoneId: 'border_control',
      floorGroup: 'level1',
      title: '11. Border Control (Piętro 1 — Kontrola Graniczna & Paszportowa)',
      shortLabel: '11. Border Control',
      focus: [9.4, 5.0, -6.4],
      radius: 18,
      labelPos: [9.4, 6.8, -6.4]
    },
    {
      zoneId: 'non_schengen',
      floorGroup: 'level1',
      title: '12. Non-Schengen (Piętro 1 — Bramki G25–G32 & Pirs Wschodni)',
      shortLabel: '12. Non-Schengen (G25–G32)',
      focus: [18.0, 5.0, -7.4],
      radius: 22,
      labelPos: [18.0, 6.9, -7.4]
    },
    {
      zoneId: 'bus_gates',
      floorGroup: 'level1',
      title: '13. Bus Gates & Płyta Airside (Piętro 1 → Zejście COBUS)',
      shortLabel: '13. Bus Gates & Airside',
      focus: [28.0, 3.0, -8.5],
      radius: 23,
      labelPos: [28.0, 6.4, -8.5]
    }
  ];

  const LEVEL1_Y = 3.8;

  function createMaquette(options) {
    const THREE = window.THREE;
    if (!THREE) return null;

    const {
      viewportEl,
      initialLevel = 'all',
      initialCleanMode = true,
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
    scene.fog = new THREE.Fog('#F5FAFF', 95, 175);

    const width = Math.max(320, viewportEl.clientWidth || 960);
    const height = Math.max(380, viewportEl.clientHeight || 640);
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 260);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    canvasWrap.appendChild(renderer.domElement);

    // Sims-like Bright Architectural Daylight Studio
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xdbeafe, 0.96);
    hemiLight.position.set(0, 50, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.72);
    dirLight.position.set(36, 48, 32);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 140;
    const sc = 50;
    dirLight.shadow.camera.left = -sc;
    dirLight.shadow.camera.right = sc;
    dirLight.shadow.camera.top = sc;
    dirLight.shadow.camera.bottom = -sc;
    dirLight.shadow.bias = -0.0004;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.36);
    rimLight.position.set(-34, 22, -26);
    scene.add(rimLight);

    // Clean Floor & Subtle Blueprint Grid
    const groundGeo = new THREE.PlaneGeometry(220, 170);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.96, metalness: 0.02 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.03;
    ground.receiveShadow = true;
    scene.add(ground);

    const gridHelper = new THREE.GridHelper(130, 52, 0xcbd5e1, 0xe2e8f0);
    gridHelper.position.y = 0;
    gridHelper.material.opacity = 0.42;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);

    const geometries = [groundGeo];
    const materials = [groundMat];
    const interactiveMeshes = [];
    const zoneEntries = new Map();
    const labelDomMap = new Map();

    function trackGeo(g) {
      geometries.push(g);
      return g;
    }
    function trackMat(m) {
      materials.push(m);
      return m;
    }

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
          opacity: 0.96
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

    // Helper: Cutaway Walls around a room (No roof! Clean Sims-style view inside)
    function addCutawayWalls(parent, x, z, w, dSize, h = 1.65, wallColor = 0xffffff, glassSides = []) {
      const t = 0.16;
      const y = 0.38 + h / 2;
      const isGlass = (side) => glassSides.includes(side);
      // North (-Z), South (+Z), West (-X), East (+X)
      const sides = [
        { k: 'n', bw: w, bh: h, bd: t, bx: x, bz: z - dSize / 2 },
        { k: 's', bw: w, bh: h, bd: t, bx: x, bz: z + dSize / 2 },
        { k: 'w', bw: t, bh: h, bd: dSize, bx: x - w / 2, bz: z },
        { k: 'e', bw: t, bh: h, bd: dSize, bx: x + w / 2, bz: z }
      ];
      sides.forEach((s) => {
        if (isGlass(s.k)) {
          addBoxWithEdges(parent, s.bw, s.bh * 0.85, s.bd, s.bx, y - h * 0.06, s.bz, 0xdbeafe, 0x60a5fa, 0.42, false);
        } else {
          addBoxWithEdges(parent, s.bw, s.bh, s.bd, s.bx, y, s.bz, wallColor, 0x94a3b8, 0.92, true);
        }
      });
    }

    // Helper: Parked Airliner (White + Baby Blue Tail & Engines)
    function buildAircraft3D(parent, x, y, z, rotY, zoneId, scale = 1) {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      grp.rotation.y = rotY;
      grp.scale.setScalar(scale);

      const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.08 }));
      const accentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.4, metalness: 0.14 }));
      const darkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.2 }));
      const edgeMat = trackMat(new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 }));

      const fuseGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.4, 5.2, 16));
      fuseGeo.rotateX(Math.PI / 2);
      const fuse = new THREE.Mesh(fuseGeo, whiteMat);
      fuse.position.y = 0.85;
      fuse.castShadow = true;
      grp.add(fuse);

      const noseGeo = trackGeo(new THREE.ConeGeometry(0.45, 0.95, 16));
      noseGeo.rotateX(Math.PI / 2);
      const nose = new THREE.Mesh(noseGeo, whiteMat);
      nose.position.set(0, 0.85, 3.05);
      grp.add(nose);

      const cockpit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.16, 0.34)), darkMat);
      cockpit.position.set(0, 1.04, 2.72);
      grp.add(cockpit);

      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0.65);
      wingShape.lineTo(3.3, -0.7);
      wingShape.lineTo(3.3, -1.1);
      wingShape.lineTo(0, -0.3);
      wingShape.lineTo(-3.3, -1.1);
      wingShape.lineTo(-3.3, -0.7);
      wingShape.closePath();

      const wingGeo = trackGeo(new THREE.ExtrudeGeometry(wingShape, { depth: 0.1, bevelEnabled: false }));
      wingGeo.rotateX(Math.PI / 2);
      const wings = new THREE.Mesh(wingGeo, whiteMat);
      wings.position.set(0, 0.82, 0.35);
      wings.castShadow = true;
      wings.add(new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(wingGeo)), edgeMat));
      grp.add(wings);

      [-1.12, 1.12].forEach((ex) => {
        const engGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.8, 12));
        engGeo.rotateX(Math.PI / 2);
        const eng = new THREE.Mesh(engGeo, accentMat);
        eng.position.set(ex, 0.56, 0.42);
        eng.castShadow = true;
        grp.add(eng);
      });

      const hTail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.08, 0.48)), whiteMat);
      hTail.position.set(0, 0.92, -2.35);
      grp.add(hTail);

      const vTail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 1.08, 0.72)), accentMat);
      vTail.position.set(0, 1.44, -2.35);
      vTail.castShadow = true;
      grp.add(vTail);

      tagGroupInteractive(grp, zoneId);
      parent.add(grp);
    }

    // Helper: Sims-Style Oval Baggage Carousel with Suitcases
    function buildOvalCarousel3D(parent, x, y, z, len, zoneId) {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      // Outer dark belt
      addBoxWithEdges(grp, 1.35, 0.32, len, 0, 0.18, 0, 0x334155, 0x0f172a);
      // Rounded caps on ends
      [-len / 2, len / 2].forEach((ez) => {
        const capGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.32, 16));
        const capMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 }));
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(0, 0.18, ez);
        grp.add(cap);
      });
      // Center white island
      addBoxWithEdges(grp, 0.64, 0.4, len - 0.5, 0, 0.22, 0, 0xffffff, 0x94a3b8);
      // Colorful miniature suitcases riding on carousel
      addBoxWithEdges(grp, 0.28, 0.2, 0.38, -0.44, 0.42, -len * 0.22, 0x60a5fa, 0x1d4ed8);
      addBoxWithEdges(grp, 0.26, 0.18, 0.34, 0.44, 0.41, len * 0.18, 0xfbbf24, 0xb45309);
      tagGroupInteractive(grp, zoneId);
      parent.add(grp);
    }

    // Helper: Chair Row for Gates & Lounge
    function buildSeatRow3D(parent, x, z, seatsCount = 4, fillHex = 0x93c5fd, edgeHex = 0x3b82f6) {
      const seatW = seatsCount * 0.55;
      addBoxWithEdges(parent, seatW, 0.24, 0.55, x, 0.52, z, fillHex, edgeHex);
      addBoxWithEdges(parent, seatW, 0.34, 0.1, x, 0.72, z - 0.22, fillHex, edgeHex);
    }

    // =========================================================================
    // SHARED TARMAC & STRUCTURAL LEVEL GROUPS (POZIOM 0 + POZIOM 1)
    // =========================================================================
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const level0Group = new THREE.Group();
    const level1Group = new THREE.Group();
    rootGroup.add(level0Group);
    rootGroup.add(level1Group);

    // Architectural Airport Campus Plinth
    addBoxWithEdges(rootGroup, 70, 0.24, 42, 0, 0.12, -1.0, 0xf8fafc, 0xcbd5e1, 1, false);
    // Airside Concrete Apron Slab (-Z north side)
    addBoxWithEdges(rootGroup, 68, 0.1, 15.0, 0, 0.28, -14.5, 0xf1f5f9, 0xe2e8f0, 1, false);

    // =========================================================================
    // POZIOM 0: HALA GŁÓWNA & STREFA TECHNICZNA (8 OBSZARÓW — ZERO PKM!)
    // =========================================================================

    // 1. KISS & FLY (Road Forecourt along front z = +13.8)
    const mKiss = ZONES_3D.find((z) => z.zoneId === 'kissfly');
    registerInteractivePad(level0Group, mKiss, 52, 0.16, 4.8, 1.0, 0.34, 13.8, 0xe2e8f0);
    const kissGrp = new THREE.Group();
    // Dashed center line
    for (let lx = -22; lx <= 24; lx += 3.2) {
      addBoxWithEdges(kissGrp, 1.6, 0.04, 0.16, lx, 0.44, 13.8, 0xffffff, null, 1, false);
    }
    // Zebra crosswalks
    [-14, 0, 11].forEach((cx) => {
      for (let i = -2; i <= 2; i++) {
        addBoxWithEdges(kissGrp, 0.36, 0.04, 3.2, cx + i * 0.62, 0.44, 13.8, 0xffffff, null, 1, false);
      }
    });
    // Sidewalk curb + drop-off shelter pillars
    addBoxWithEdges(kissGrp, 44, 0.18, 1.4, -1.0, 0.39, 10.6, 0xf8fafc, 0x94a3b8);
    // Cars, Taxi & Airport Shuttle Bus on Kiss & Fly lanes
    addBoxWithEdges(kissGrp, 1.65, 0.48, 0.85, 5.2, 0.66, 12.6, 0xfacc15, 0xca8a04);
    addBoxWithEdges(kissGrp, 0.88, 0.34, 0.72, 5.1, 1.04, 12.6, 0xfef08a, 0xca8a04);
    addBoxWithEdges(kissGrp, 1.6, 0.48, 0.82, -11.8, 0.66, 12.8, 0x60a5fa, 0x2563eb);
    addBoxWithEdges(kissGrp, 3.5, 0.95, 1.0, -4.5, 0.88, 14.9, 0xffffff, 0x475569);
    addBoxWithEdges(kissGrp, 3.52, 0.24, 1.02, -4.5, 1.28, 14.9, 0x60a5fa, 0x2563eb);
    tagGroupInteractive(kissGrp, 'kissfly');
    level0Group.add(kissGrp);

    // 2. CHECK-IN (Left Cutaway Hall x = -14.2, z = +5.2)
    const mChk = ZONES_3D.find((z) => z.zoneId === 'checkin');
    registerInteractivePad(level0Group, mChk, 11.8, 0.18, 8.6, -14.2, 0.36, 5.2, 0xf0fdf4);
    const chkGrp = new THREE.Group();
    addCutawayWalls(chkGrp, -14.2, 5.2, 11.8, 8.6, 1.6, 0xffffff, ['s', 'e']);
    // Two angled/parallel Check-in Islands with desks, weigh belts & screens
    [-17.2, -13.0].forEach((ix) => {
      addBoxWithEdges(chkGrp, 1.6, 0.68, 4.4, ix, 0.74, 4.6, 0xffffff, 0x64748b);
      addBoxWithEdges(chkGrp, 1.64, 0.12, 4.42, ix, 1.1, 4.6, 0x93c5fd, 0x3b82f6);
      // Scales / luggage conveyor bays
      [-3.3, -4.8].forEach((sz) => {
        addBoxWithEdges(chkGrp, 0.95, 0.22, 0.9, ix + 0.5, 0.5, 5.2 + sz * 0.4, 0x475569, 0x1e293b);
      });
    });
    // Self check-in kiosks + serpentine queue stanchions
    addBoxWithEdges(chkGrp, 2.2, 0.78, 0.65, -9.8, 0.78, 7.6, 0xe0f2fe, 0x3b82f6);
    addBoxWithEdges(chkGrp, 3.6, 0.45, 0.1, -15.0, 0.62, 8.0, 0x60a5fa, 0x2563eb);
    tagGroupInteractive(chkGrp, 'checkin');
    level0Group.add(chkGrp);

    // 4. FAST TRACK (Dedicated Baby-Blue Cutaway Corridor x = -7.0, z = +4.4)
    const mFast = ZONES_3D.find((z) => z.zoneId === 'fasttrack');
    registerInteractivePad(level0Group, mFast, 2.8, 0.2, 8.8, -7.0, 0.38, 4.4, 0xbae6fd);
    const fastGrp = new THREE.Group();
    addBoxWithEdges(fastGrp, 0.14, 1.55, 8.8, -8.35, 1.16, 4.4, 0xdbeafe, 0x2563eb, 0.52, false);
    addBoxWithEdges(fastGrp, 0.14, 1.55, 8.8, -5.65, 1.16, 4.4, 0xdbeafe, 0x2563eb, 0.52, false);
    // Baby-blue floor priority path stripes
    addBoxWithEdges(fastGrp, 1.4, 0.04, 7.2, -7.0, 0.49, 4.4, 0x3b82f6, null, 1, false);
    // Express e-Gate + Priority X-ray + WTMD arch
    addBoxWithEdges(fastGrp, 0.95, 0.85, 0.65, -7.0, 0.82, 7.2, 0x60a5fa, 0x1d4ed8);
    addBoxWithEdges(fastGrp, 0.9, 0.5, 3.6, -7.0, 0.7, 3.8, 0xf8fafc, 0x475569);
    addBoxWithEdges(fastGrp, 1.05, 0.92, 1.15, -7.0, 0.92, 3.6, 0x3b82f6, 0x1e40af);
    addBoxWithEdges(fastGrp, 0.95, 1.38, 0.28, -7.0, 1.14, 5.2, 0xffffff, 0x2563eb, 0.8);
    tagGroupInteractive(fastGrp, 'fasttrack');
    level0Group.add(fastGrp);

    // 3. SECURITY CONTROL (Central Cutaway Screening Hall x = -1.4, z = +4.4)
    const mSec = ZONES_3D.find((z) => z.zoneId === 'security');
    registerInteractivePad(level0Group, mSec, 8.4, 0.18, 8.8, -1.4, 0.37, 4.4, 0xdbeafe);
    const secGrp = new THREE.Group();
    addBoxWithEdges(secGrp, 0.16, 1.6, 8.8, 2.75, 1.18, 4.4, 0xdbeafe, 0x3b82f6, 0.52, false);
    [-4.0, -1.4, 1.2].forEach((lx) => {
      // Conveyor + tray stack
      addBoxWithEdges(secGrp, 0.85, 0.46, 4.4, lx, 0.68, 3.9, 0xf8fafc, 0x475569);
      addBoxWithEdges(secGrp, 0.5, 0.25, 0.4, lx - 0.7, 0.55, 5.5, 0x93c5fd, 0x2563eb);
      // X-ray RTG tunnel
      addBoxWithEdges(secGrp, 1.05, 0.92, 1.25, lx, 0.92, 3.7, 0x60a5fa, 0x2563eb);
      // WTMD arch
      addBoxWithEdges(secGrp, 0.88, 1.38, 0.28, lx + 0.92, 1.14, 4.7, 0xffffff, 0x3b82f6, 0.78);
    });
    tagGroupInteractive(secGrp, 'security');
    level0Group.add(secGrp);

    // 5. ARRIVALS (Front-Right Cutaway Hall x = +7.6, z = +6.4)
    const mArr = ZONES_3D.find((z) => z.zoneId === 'arrivals');
    registerInteractivePad(level0Group, mArr, 7.4, 0.16, 6.2, 7.6, 0.36, 6.4, 0xf8fafc);
    const arrGrp = new THREE.Group();
    addCutawayWalls(arrGrp, 7.6, 6.4, 7.4, 6.2, 1.6, 0xffffff, ['s', 'n']);
    // Customs exit portal + Meeting Point Info Desk + Waiting benches
    addBoxWithEdges(arrGrp, 2.6, 0.72, 0.95, 7.6, 0.78, 7.6, 0xe0f2fe, 0x3b82f6);
    addBoxWithEdges(arrGrp, 1.6, 1.4, 0.2, 7.6, 1.1, 3.6, 0xdbeafe, 0x2563eb, 0.7);
    buildSeatRow3D(arrGrp, 5.6, 5.8, 3, 0x93c5fd, 0x3b82f6);
    buildSeatRow3D(arrGrp, 9.6, 5.8, 3, 0x93c5fd, 0x3b82f6);
    tagGroupInteractive(arrGrp, 'arrivals');
    level0Group.add(arrGrp);

    // 6. BAGGAGE CLAIM (Right Cutaway Carousel Hall x = +14.8, z = +2.4)
    const mBag = ZONES_3D.find((z) => z.zoneId === 'baggage_claim');
    registerInteractivePad(level0Group, mBag, 10.6, 0.16, 9.8, 14.8, 0.36, 2.4, 0xf1f5f9);
    const bagGrp = new THREE.Group();
    addCutawayWalls(bagGrp, 14.8, 2.4, 10.6, 9.8, 1.65, 0xffffff, ['w', 's']);
    [11.2, 13.6, 16.0, 18.4].forEach((bx) => {
      buildOvalCarousel3D(bagGrp, bx, 0.44, 1.8, 4.4, 'baggage_claim');
    });
    // Lost & Found counter
    addBoxWithEdges(bagGrp, 2.8, 0.68, 0.85, 16.8, 0.74, 5.8, 0xdbeafe, 0x2563eb);
    tagGroupInteractive(bagGrp, 'baggage_claim');
    level0Group.add(bagGrp);

    // 7. CARGO I LOGISTYKA (Cutaway Warehouse on Right Side x = +27.5, z = +3.8)
    const mCargo = ZONES_3D.find((z) => z.zoneId === 'cargo');
    registerInteractivePad(level0Group, mCargo, 11.4, 0.18, 11.8, 27.5, 0.37, 3.8, 0xfef2f2);
    const crgGrp = new THREE.Group();
    addCutawayWalls(crgGrp, 27.5, 3.8, 11.4, 11.8, 2.1, 0xf8fafc, ['n']);
    // 3 High-Bay Storage Racks with stacked boxes
    [-3.2, -1.0, 1.2].forEach((rz) => {
      addBoxWithEdges(crgGrp, 5.4, 1.55, 0.9, 25.4, 1.18, 3.8 + rz, 0xe2e8f0, 0x475569);
      addBoxWithEdges(crgGrp, 1.0, 0.55, 0.72, 23.6, 1.45, 3.8 + rz, 0xfbbf24, 0xb45309);
      addBoxWithEdges(crgGrp, 1.1, 0.55, 0.72, 26.8, 1.45, 3.8 + rz, 0x93c5fd, 0x2563eb);
    });
    // ULD Aviation Containers (iconic silver/blue angled cargo containers)
    [6.6, 8.2].forEach((uz) => {
      addBoxWithEdges(crgGrp, 1.35, 1.1, 1.1, 29.8, 0.96, uz, 0xdbeafe, 0x3b82f6);
    });
    // Forklift + Loading Dock Truck outside dock bays
    addBoxWithEdges(crgGrp, 1.1, 0.75, 0.75, 29.8, 0.78, 2.8, 0xf59e0b, 0xb45309);
    addBoxWithEdges(crgGrp, 3.4, 1.2, 1.35, 32.0, 1.02, 7.6, 0xffffff, 0x475569);
    addBoxWithEdges(crgGrp, 0.9, 0.9, 1.2, 34.2, 0.88, 7.6, 0x60a5fa, 0x1d4ed8);
    tagGroupInteractive(crgGrp, 'cargo');
    level0Group.add(crgGrp);

    // 8. HANGAR MRO I NARZĘDZIOWNIA (Open-top Technical Hangar Far-Left x = -27.8, z = -9.2)
    const mMro = ZONES_3D.find((z) => z.zoneId === 'hangar_mro');
    registerInteractivePad(level0Group, mMro, 11.4, 0.2, 11.6, -27.8, 0.38, -9.2, 0xeef2ff);
    const mroGrp = new THREE.Group();
    addCutawayWalls(mroGrp, -27.8, -9.2, 11.4, 11.6, 2.5, 0xf1f5f9, ['s']);
    // Steel roof truss beams (open cutaway!) so you can see straight down inside
    [-13.5, -9.2, -4.9].forEach((tz) => {
      addBoxWithEdges(mroGrp, 11.4, 0.16, 0.24, -27.8, 2.9, tz, 0x94a3b8, 0x475569);
    });
    // Maintenance Aircraft parked inside MRO bay + Baby-blue scaffolding stands
    buildAircraft3D(mroGrp, -28.0, 0.44, -9.6, 0.0, 'hangar_mro', 0.92);
    addBoxWithEdges(mroGrp, 1.1, 1.25, 2.6, -25.4, 1.05, -9.4, 0x60a5fa, 0x1d4ed8, 0.85);
    addBoxWithEdges(mroGrp, 1.1, 1.25, 2.6, -30.6, 1.05, -9.4, 0x60a5fa, 0x1d4ed8, 0.85);
    // 5S Tool Shadow Boards & Workbenches along back/left wall
    addBoxWithEdges(mroGrp, 4.4, 1.1, 0.65, -27.8, 0.96, -14.2, 0xffffff, 0x3b82f6);
    addBoxWithEdges(mroGrp, 4.2, 0.72, 0.14, -27.8, 1.88, -14.45, 0xbfdbfe, 0x1d4ed8);
    tagGroupInteractive(mroGrp, 'hangar_mro');
    level0Group.add(mroGrp);

    // =========================================================================
    // POZIOM 1 (PIĘTRO 1 ELEVATED AT LEVEL1_Y = 3.8): PIRS & PŁYTA AIRSIDE
    // =========================================================================
    const level1Deck = new THREE.Group();
    level1Deck.position.y = LEVEL1_Y;
    level1Group.add(level1Deck);

    // Structural White Support Columns + Underside Mezzanine Beam Slab
    addBoxWithEdges(level1Group, 49.0, 0.24, 9.4, 5.2, LEVEL1_Y + 0.12, -7.0, 0xe2e8f0, 0x94a3b8, 0.92, true);
    [-18.0, -11.0, -4.0, 3.0, 10.0, 17.0, 24.5].forEach((cx) => {
      addBoxWithEdges(level1Group, 0.48, LEVEL1_Y - 0.15, 0.48, cx, (LEVEL1_Y + 0.15) / 2, -4.2, 0xffffff, 0x94a3b8, 1, true);
      addBoxWithEdges(level1Group, 0.48, LEVEL1_Y - 0.15, 0.48, cx, (LEVEL1_Y + 0.15) / 2, -10.2, 0xffffff, 0x94a3b8, 1, true);
    });

    // Glass-Sided Escalator & Staircase Core rising from Poziom 0 (Security) up to Piętro 1 (Schengen/Gates)
    const escCore = new THREE.Group();
    const escRamp = addBoxWithEdges(escCore, 2.8, 0.45, 5.2, -5.2, 2.15, -1.6, 0xbae6fd, 0x2563eb, 0.72, false);
    escRamp.mesh.rotation.x = -0.58;
    const escStairs = addBoxWithEdges(escCore, 2.4, 0.24, 4.9, -5.2, 2.02, -1.6, 0xffffff, 0x475569, 1, true);
    escStairs.mesh.rotation.x = -0.58;
    tagGroupInteractive(escCore, 'gates');
    level1Group.add(escCore);

    // 9. GATES (Piętro 1 Main Departure Concourse & Lounges x = -13.4, z = -5.6)
    const mGates = ZONES_3D.find((z) => z.zoneId === 'gates');
    registerInteractivePad(level1Deck, mGates, 12.0, 0.18, 7.6, -13.4, 0.38, -5.6, 0xeff6ff);
    const gatGrp = new THREE.Group();
    addCutawayWalls(gatGrp, -13.4, -5.6, 12.0, 7.6, 1.6, 0xffffff, ['n', 'e']);
    [-16.4, -12.6, -9.2].forEach((gx) => {
      buildSeatRow3D(gatGrp, gx, -4.6, 4, 0x93c5fd, 0x2563eb);
      buildSeatRow3D(gatGrp, gx, -6.2, 4, 0x93c5fd, 0x2563eb);
    });
    addBoxWithEdges(gatGrp, 1.1, 1.5, 0.35, -13.4, 1.15, -7.8, 0x0f172a, 0x3b82f6);
    addBoxWithEdges(gatGrp, 2.4, 0.7, 0.85, -17.0, 0.76, -8.2, 0xffffff, 0x3b82f6);
    tagGroupInteractive(gatGrp, 'gates');
    level1Deck.add(gatGrp);

    // 10. SCHENGEN (Piętro 1 Gates G11-G24 + Sloped PBB Jetbridges down to Ground Apron Aircraft)
    const mSch = ZONES_3D.find((z) => z.zoneId === 'schengen');
    registerInteractivePad(level1Deck, mSch, 13.8, 0.18, 8.2, -1.4, 0.38, -7.8, 0xe0f2fe);
    const schGrp = new THREE.Group();
    addCutawayWalls(schGrp, -1.4, -7.8, 13.8, 8.2, 1.6, 0xffffff, ['n', 'w', 'e']);
    [-5.8, -1.4, 3.0].forEach((gx) => {
      addBoxWithEdges(schGrp, 1.8, 0.72, 0.9, gx, 0.78, -10.2, 0xffffff, 0x2563eb);
      buildSeatRow3D(schGrp, gx, -6.6, 4, 0x93c5fd, 0x2563eb);
    });
    tagGroupInteractive(schGrp, 'schengen');
    level1Deck.add(schGrp);

    // Sloped PBB Jetbridges & Parked Airliners at Ground Apron (connecting Piętro 1 -> Plane Doors)
    const schApronGrp = new THREE.Group();
    [-5.8, -1.4, 3.0].forEach((gx) => {
      const pbb = addBoxWithEdges(schApronGrp, 0.95, 0.95, 4.9, gx, 3.05, -13.7, 0xdbeafe, 0x3b82f6, 0.82, true);
      pbb.mesh.rotation.x = 0.48;
      buildAircraft3D(schApronGrp, gx - 0.5, 0.35, -18.0, 0.36, 'schengen', 0.94);
    });
    tagGroupInteractive(schApronGrp, 'schengen');
    level1Group.add(schApronGrp);

    // 11. BORDER CONTROL (Piętro 1 Passport Control Partition Hall x = +9.4, z = -6.4)
    const mBrd = ZONES_3D.find((z) => z.zoneId === 'border_control');
    registerInteractivePad(level1Deck, mBrd, 6.2, 0.18, 7.6, 9.4, 0.38, -6.4, 0xfef3c7);
    const brdGrp = new THREE.Group();
    addCutawayWalls(brdGrp, 9.4, -6.4, 6.2, 7.6, 1.65, 0xffffff, ['w', 'e']);
    [-8.6, -6.9, -5.2, -3.7].forEach((bz) => {
      addBoxWithEdges(brdGrp, 1.4, 1.18, 0.88, 8.8, 1.0, bz, 0xffffff, 0xd97706);
      addBoxWithEdges(brdGrp, 1.42, 0.25, 0.9, 8.8, 1.5, bz, 0x60a5fa, 0x2563eb);
    });
    [-7.6, -5.6].forEach((ez) => {
      addBoxWithEdges(brdGrp, 1.1, 0.95, 0.42, 11.2, 0.9, ez, 0xbae6fd, 0x0284c7);
    });
    tagGroupInteractive(brdGrp, 'border_control');
    level1Deck.add(brdGrp);

    // 12. NON-SCHENGEN (Piętro 1 Eastern Pier G25-G32 + Sloped Jetbridge & Aircraft)
    const mNon = ZONES_3D.find((z) => z.zoneId === 'non_schengen');
    registerInteractivePad(level1Deck, mNon, 9.8, 0.18, 8.2, 18.0, 0.38, -7.4, 0xecfeff);
    const nonGrp = new THREE.Group();
    addCutawayWalls(nonGrp, 18.0, -7.4, 9.8, 8.2, 1.6, 0xffffff, ['n', 'w']);
    [15.4, 20.2].forEach((gx) => {
      addBoxWithEdges(nonGrp, 1.8, 0.72, 0.9, gx, 0.78, -9.8, 0xffffff, 0x0891b2);
      buildSeatRow3D(nonGrp, gx, -6.2, 4, 0xa5f3fc, 0x0891b2);
    });
    tagGroupInteractive(nonGrp, 'non_schengen');
    level1Deck.add(nonGrp);

    const nonApronGrp = new THREE.Group();
    const nonPbb = addBoxWithEdges(nonApronGrp, 0.95, 0.95, 4.9, 17.6, 3.05, -13.6, 0xecfeff, 0x0891b2, 0.82, true);
    nonPbb.mesh.rotation.x = 0.48;
    buildAircraft3D(nonApronGrp, 17.0, 0.35, -17.9, 0.34, 'non_schengen', 0.96);
    tagGroupInteractive(nonApronGrp, 'non_schengen');
    level1Group.add(nonApronGrp);

    // 13. BUS GATES & PŁYTA AIRSIDE (Piętro 1 Gate Room + Descent Ramp down to Ground COBUS & Apron)
    const mBus = ZONES_3D.find((z) => z.zoneId === 'bus_gates');
    // Upper boarding lounge at Piętro 1
    const busUpper = new THREE.Group();
    addBoxWithEdges(busUpper, 5.4, 0.18, 5.2, 26.2, 0.38, -5.8, 0xf5f3ff, 0x6d28d9, 0.96, true);
    addCutawayWalls(busUpper, 26.2, -5.8, 5.4, 5.2, 1.55, 0xffffff, ['n']);
    addBoxWithEdges(busUpper, 2.4, 0.7, 0.85, 26.2, 0.76, -6.8, 0xffffff, 0x6d28d9);
    tagGroupInteractive(busUpper, 'bus_gates');
    level1Deck.add(busUpper);

    // Ground Apron interactive pad + Stair descent + COBUS shuttle + Remote aircraft
    registerInteractivePad(level1Group, mBus, 9.6, 0.16, 10.6, 28.0, 0.36, -11.5, 0xf5f3ff);
    const busApronGrp = new THREE.Group();
    const busStairs = addBoxWithEdges(busApronGrp, 1.4, 0.32, 4.6, 26.2, 2.15, -9.2, 0xdbeafe, 0x6d28d9, 0.75, true);
    busStairs.mesh.rotation.x = 0.65;
    addBoxWithEdges(busApronGrp, 1.4, 0.04, 4.2, 26.4, 0.46, -11.8, 0xfde047, null, 1, false);
    addBoxWithEdges(busApronGrp, 4.2, 1.15, 1.45, 28.6, 1.0, -12.6, 0xffffff, 0x3b82f6);
    addBoxWithEdges(busApronGrp, 4.22, 0.3, 1.48, 28.6, 1.42, -12.6, 0x60a5fa, 0x1d4ed8);
    buildAircraft3D(busApronGrp, 29.5, 0.35, -18.2, -0.35, 'bus_gates', 0.88);
    tagGroupInteractive(busApronGrp, 'bus_gates');
    level1Group.add(busApronGrp);

    // =========================================================================
    // CAMERA STATE (FRAMING TWO-STORY TERMINAL CAMPUS)
    // =========================================================================
    const camState = {
      theta: 0.56,
      phi: 0.96,
      radius: 58,
      target: new THREE.Vector3(0, 2.0, -0.6),
      goalTheta: 0.56,
      goalPhi: 0.96,
      goalRadius: 58,
      goalTarget: new THREE.Vector3(0, 2.0, -0.6)
    };

    let currentLevel = initialLevel;
    let cleanMode = Boolean(initialCleanMode);
    let selectedZoneId = initialSelectedZoneId;
    let hoveredZoneId = null;
    let currentFilter = 'all';
    let zoneStatusCache = {};
    let flyAnim = null;

    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function applyLevelVisibility() {
      level0Group.visible = currentLevel === 'all' || currentLevel === 'level0';
      level1Group.visible = currentLevel === 'all' || currentLevel === 'level1';
    }

    function updateVisualMaterials(statusesByZone, filterMode = 'all') {
      zoneStatusCache = statusesByZone || {};
      currentFilter = filterMode || 'all';
      applyLevelVisibility();

      labelsLayer.style.display = cleanMode ? 'none' : '';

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
          !cleanMode &&
          ((currentFilter === 'issues' && !hasIssues) ||
          (currentFilter === 'clean' && hasIssues));

        const isDimmed = levelMismatch || filterDimmed;

        let targetColorHex = entry.baseColor;
        let edgeHex = 0x94a3b8;

        if (cleanMode) {
          if (isSelected) {
            targetColorHex = 0xbfdbfe;
            edgeHex = 0x2563eb;
          } else {
            targetColorHex = isHovered ? 0xdbeafe : entry.baseColor;
            edgeHex = isHovered ? 0x60a5fa : 0x94a3b8;
          }
        } else {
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
        }

        entry.padMat.color.setHex(targetColorHex);
        entry.padMat.opacity = isDimmed ? 0.2 : 0.96;
        entry.padEdgeMat.color.setHex(edgeHex);

        const lbl = labelDomMap.get(zId);
        if (lbl) {
          lbl.style.display = cleanMode || levelMismatch ? 'none' : 'inline-flex';
          lbl.classList.toggle('is-selected', isSelected);
          lbl.classList.toggle('is-dimmed', !levelMismatch && filterDimmed);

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

    function flyToTarget(tx, ty, tz, toPhi = 0.86, toRadius = 24) {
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
      if (currentLevel !== 'all' && currentLevel !== meta.floorGroup) {
        currentLevel = meta.floorGroup;
      }
      updateVisualMaterials(zoneStatusCache, currentFilter);
      if (shouldFly) {
        flyToTarget(meta.focus[0], meta.focus[1], meta.focus[2], 0.86, Math.max(14, Math.min(26, meta.radius || 21)));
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
          toRadius: 60,
          toTarget: new THREE.Vector3(0, 2.0, -0.6)
        };
      } else {
        flyAnim = {
          startTime: performance.now(),
          duration: 600,
          fromTheta: camState.goalTheta,
          fromPhi: camState.goalPhi,
          fromRadius: camState.goalRadius,
          fromTarget: camState.goalTarget.clone(),
          toTheta: 0.56,
          toPhi: 0.96,
          toRadius: 58,
          toTarget: new THREE.Vector3(0, 2.0, -0.6)
        };
      }
    }

    function zoomBy(delta) {
      flyAnim = null;
      camState.goalRadius = Math.max(10, Math.min(82, camState.goalRadius + delta));
    }

    const raycaster = new THREE.Raycaster();
    const mouseNdc = new THREE.Vector2();
    let pointerMode = null;
    let dragStart = { x: 0, y: 0, moved: 0 };
    let lastPt = { x: 0, y: 0 };
    let pinchStartDist = 0;
    let pinchStartRadius = camState.goalRadius;

    function showHoverTooltip(e, zoneMeta) {
      const st = (zoneStatusCache && zoneStatusCache[zoneMeta.zoneId]) || { openCnt: 0, score: 100 };
      const floorBadge = zoneMeta.floorGroup === 'level1' ? 'Piętro 1 (Airside)' : 'Poziom 0 (Hala / Tech)';
      tooltipEl.innerHTML = cleanMode
        ? `
          <div class="text-[10px] font-mono font-bold uppercase text-[#3B82F6]">${floorBadge}</div>
          <div class="text-xs font-bold text-[#0F172A]">${escapeHtml(zoneMeta.title)}</div>
          <div class="text-[10px] text-[#64748B] mt-0.5 font-medium">Kliknij, aby przybliżyć kamerę</div>
        `
        : `
          <div class="text-[10px] font-mono font-bold uppercase text-[#3B82F6]">${floorBadge}</div>
          <div class="text-xs font-bold text-[#0F172A]">${escapeHtml(zoneMeta.title)}</div>
          <div class="text-[11px] text-[#475569] mt-0.5">
            Zgodność: <strong class="font-mono text-[#0F172A]">${st.score}%</strong> •
            Otwarte niezg.: <strong class="font-mono ${st.openCnt > 0 ? 'text-[#DC2626]' : 'text-[#059669]'}">${st.openCnt}</strong>
          </div>
          <div class="text-[10px] text-[#3B82F6] mt-0.5 font-semibold">Kliknij, aby przybliżyć i otworzyć szczegóły</div>
        `;
      tooltipEl.style.left = `${Math.min(window.innerWidth - 260, e.clientX + 14)}px`;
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
      const visibleTargets = interactiveMeshes.filter((m) => {
        if (!m.userData || !m.userData.zoneId) return false;
        const meta = ZONES_3D.find((z) => z.zoneId === m.userData.zoneId);
        if (!meta) return false;
        if (currentLevel === 'level0' && meta.floorGroup !== 'level0') return false;
        if (currentLevel === 'level1' && meta.floorGroup !== 'level1') return false;
        return true;
      });
      const hits = raycaster.intersectObjects(visibleTargets, false);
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
          camState.goalTarget.x = Math.max(-36, Math.min(36, camState.goalTarget.x));
          camState.goalTarget.z = Math.max(-24, Math.min(24, camState.goalTarget.z));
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
      camState.goalRadius = Math.max(10, Math.min(82, camState.goalRadius * factor));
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
          camState.goalRadius = Math.max(10, Math.min(82, pinchStartRadius * (pinchStartDist / dist)));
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
      const w = Math.max(320, viewportEl.clientWidth || 960);
      const h = Math.max(380, viewportEl.clientHeight || 640);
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

      const vw = viewportEl.clientWidth || 960;
      const vh = viewportEl.clientHeight || 640;
      zoneEntries.forEach((entry, zId) => {
        const lbl = labelDomMap.get(zId);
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
          flyToTarget(0, 1.0, 4.6, 0.9, 46);
        } else if (currentLevel === 'level1') {
          flyToTarget(5, 4.2, -9.0, 0.92, 42);
        } else {
          resetCamera('iso');
        }
      },
      setCleanMode(nextClean) {
        cleanMode = Boolean(nextClean);
        updateVisualMaterials(zoneStatusCache, currentFilter);
      },
      selectZone,
      resize: handleResize,
      updateStatuses(statusesByZone, filterMode) {
        updateVisualMaterials(statusesByZone, filterMode);
      },
      zoomIn: () => zoomBy(-6.5),
      zoomOut: () => zoomBy(6.5),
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
