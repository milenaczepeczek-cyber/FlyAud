/* FlyAu — Port Lotniczy Gdańsk im. Lecha Wałęsy (GDN / EPGD) Operational & 5S Lean Case Study Data */

(function () {
  const AUDIT_TYPES = [
    { id: 'lean5s', label: 'Lean / 5S', badge: 'Lean / 5S', colorCls: 'status-info' },
    { id: 'avsec', label: 'Security / AVSEC', badge: 'Security', colorCls: 'status-warn' },
    { id: 'bhp', label: 'BHP / EHS & FOD', badge: 'BHP / EHS', colorCls: 'status-alert' },
    { id: 'iso', label: 'Jakość & ISO 9001', badge: 'Jakość / ISO', colorCls: 'status-ok' },
    { id: 'ops', label: 'Operacje Terminalowe', badge: 'Operacyjny', colorCls: 'status-info' }
  ];

  // Consistent 7-Department Color System (All FlyAu Departments)
  const DEPARTMENTS_PALETTE = [
    {
      id: 'lean',
      name: 'Lean & Ciągłe Doskonalenie',
      shortName: 'Lean / 5S',
      auditPrefix: 'AUDYT LEAN',
      color: '#3B82F6',
      babyAccent: '#60A5FA',
      softBg: '#EFF6FF',
      softBorder: '#BFDBFE',
      textColor: '#1D4ED8',
      defaultTemplateId: 'tpl-lean-5s-master'
    },
    {
      id: 'quality',
      name: 'Jakość i ISO',
      shortName: 'Jakość / ISO',
      auditPrefix: 'AUDYT JAKOŚCI',
      color: '#10B981',
      babyAccent: '#34D399',
      softBg: '#ECFDF5',
      softBorder: '#A7F3D0',
      textColor: '#047857',
      defaultTemplateId: 'tpl-gdn-iso'
    },
    {
      id: 'bhp',
      name: 'BHP / EHS',
      shortName: 'BHP / EHS',
      auditPrefix: 'AUDYT BHP/EHS',
      color: '#F59E0B',
      babyAccent: '#FBBF24',
      softBg: '#FFFBEB',
      softBorder: '#FDE68A',
      textColor: '#B45309',
      defaultTemplateId: 'tpl-gdn-bhp'
    },
    {
      id: 'ops',
      name: 'Operacje Terminalowe',
      shortName: 'Operacje',
      auditPrefix: 'AUDYT OPERACYJNY',
      color: '#8B5CF6',
      babyAccent: '#A78BFA',
      softBg: '#F5F3FF',
      softBorder: '#DDD6FE',
      textColor: '#6D28D9',
      defaultTemplateId: 'tpl-gate-boarding'
    },
    {
      id: 'security_dept',
      name: 'Kontrola Bezpieczeństwa (Security)',
      shortName: 'Security',
      auditPrefix: 'AUDYT SECURITY',
      color: '#06B6D4',
      babyAccent: '#22D3EE',
      softBg: '#ECFEFF',
      softBorder: '#A5F3FC',
      textColor: '#0E7490',
      defaultTemplateId: 'tpl-gdn-security'
    },
    {
      id: 'bhs_dept',
      name: 'Obsługa Bagażowa (BHS)',
      shortName: 'Obsługa BHS',
      auditPrefix: 'AUDYT BHS',
      color: '#EC4899',
      babyAccent: '#F472B6',
      softBg: '#FDF2F8',
      softBorder: '#FBCFE8',
      textColor: '#BE185D',
      defaultTemplateId: 'tpl-gdn-bhs'
    },
    {
      id: 'maintenance',
      name: 'Utrzymanie Ruchu',
      shortName: 'Utrzymanie Ruchu',
      auditPrefix: 'AUDYT UR',
      color: '#6366F1',
      babyAccent: '#818CF8',
      softBg: '#EEF2FF',
      softBorder: '#C7D2FE',
      textColor: '#4338CA',
      defaultTemplateId: 'tpl-hangar-5s'
    }
  ];

  const CORE_ANALYTICS_ZONE_IDS = ['kissfly', 'security', 'gates', 'bhs', 'landside', 'ramp', 'cabin', 'hangar', 'cargo'];

  const ZONE_COLORS_PALETTE = {
    security: { color: '#0EA5E9', softBg: '#F0F9FF', softBorder: '#BAE6FD', textColor: '#0369A1' },
    gates: { color: '#10B981', softBg: '#ECFDF5', softBorder: '#A7F3D0', textColor: '#047857' },
    bhs: { color: '#F59E0B', softBg: '#FFFBEB', softBorder: '#FDE68A', textColor: '#B45309' },
    landside: { color: '#8B5CF6', softBg: '#F5F3FF', softBorder: '#DDD6FE', textColor: '#6D28D9' },
    kissfly: { color: '#3B82F6', softBg: '#EFF6FF', softBorder: '#BFDBFE', textColor: '#1D4ED8' },
    ramp: { color: '#06B6D4', softBg: '#ECFEFF', softBorder: '#A5F3FC', textColor: '#0E7490' },
    cabin: { color: '#EC4899', softBg: '#FDF2F8', softBorder: '#FBCFE8', textColor: '#BE185D' },
    hangar: { color: '#6366F1', softBg: '#EEF2FF', softBorder: '#C7D2FE', textColor: '#4338CA' },
    cargo: { color: '#14B8A6', softBg: '#F0FDFA', softBorder: '#99F6E4', textColor: '#0F766E' }
  };

  const FALLBACK_ZONE_COLORS = [
    { color: '#3B82F6', softBg: '#EFF6FF', softBorder: '#BFDBFE', textColor: '#1D4ED8' },
    { color: '#10B981', softBg: '#ECFDF5', softBorder: '#A7F3D0', textColor: '#047857' },
    { color: '#F59E0B', softBg: '#FFFBEB', softBorder: '#FDE68A', textColor: '#B45309' },
    { color: '#8B5CF6', softBg: '#F5F3FF', softBorder: '#DDD6FE', textColor: '#6D28D9' },
    { color: '#06B6D4', softBg: '#ECFEFF', softBorder: '#A5F3FC', textColor: '#0E7490' },
    { color: '#EC4899', softBg: '#FDF2F8', softBorder: '#FBCFE8', textColor: '#BE185D' },
    { color: '#6366F1', softBg: '#EEF2FF', softBorder: '#C7D2FE', textColor: '#4338CA' },
    { color: '#14B8A6', softBg: '#F0FDFA', softBorder: '#99F6E4', textColor: '#0F766E' }
  ];

  function getZoneColorMeta(zoneId, index = 0) {
    return ZONE_COLORS_PALETTE[zoneId] || FALLBACK_ZONE_COLORS[Math.abs(Number(index) || 0) % FALLBACK_ZONE_COLORS.length];
  }

  const DEPARTMENT_PROFILES = {
    lean: {
      mission: 'Standaryzacja 5S, redukcja marnotrawstwa (Muda) oraz wspieranie zespołów na Gemba w utrzymywaniu przejrzystych i bezpiecznych stanowisk pracy.',
      sops: [
        { code: 'SOP-5S-01', title: 'Standard 25 pytań 5S i tablice wizualne', tag: '5S Lean', summary: 'Zasady oceny wszystkich 5 filarów (Seiri–Shitsuke) oraz aktualność tablic na stanowiskach GDN.' },
        { code: 'SOP-5S-02', title: 'Procedura Czerwonej Kartki (Seiri)', tag: 'Selekcja', summary: 'Znakowanie i usuwanie zbędnych materiałów, uszkodzonych wózków i przeterminowanych dokumentów.' },
        { code: 'SOP-5S-03', title: 'Standard linii poziomych i cieniowania', tag: 'Systematyka', summary: 'Kolorystyka pasów na posadzce, pola odkładcze narzędzi oraz czytelność komunikatów w < 2 sekundy.' }
      ],
      seedTeam: [
        { fullName: 'Anna Nowak', role: 'Audytor Działowy • Lean & Safety', email: 'anna.nowak@airport.gdansk.pl' },
        { fullName: 'Tomasz Lewandowski', role: 'Inżynier Ciągłego Doskonalenia', email: 't.lewandowski@airport.gdansk.pl' }
      ]
    },
    quality: {
      mission: 'Zapewnienie najwyższej jakości obsługi pasażerskiej (SLA), spójności dokumentacji ISO 9001 oraz pełnej dostępności dla osób PRM w Porcie GDN.',
      sops: [
        { code: 'SOP-ISO-01', title: 'Standardy SLA przepustowości i kolejek PAX', tag: 'SLA', summary: 'Limity czasu oczekiwania w Security Check (< 8 min Fast Track) i zasady otwierania dodatkowych stanowisk.' },
        { code: 'SOP-ISO-02', title: 'Procedura audytu ISO 9001 i CAPA', tag: 'ISO 9001', summary: 'Dokumentowanie niezgodności, definiowanie działań korygujących i weryfikacja skuteczności Proof of Fix.' },
        { code: 'SOP-ISO-03', title: 'Standard obsługi i oznakowania PRM', tag: 'PRM', summary: 'Dostępność wind, punktów przywoławczych, piktogramów oraz czas reakcji asysty pasażerskiej.' }
      ],
      seedTeam: [
        { fullName: 'Karolina Wiśniewska', role: 'Audytor ISO 9001 / Jakość', email: 'k.wisniewska@airport.gdansk.pl' },
        { fullName: 'Michał Mazur', role: 'Specjalista ds. Standardów PAX', email: 'm.mazur@airport.gdansk.pl' }
      ]
    },
    bhp: {
      mission: 'Ochrona zdrowia i życia pracowników oraz pasażerów: zero zagrożeń FOD, drożne wyjścia ewakuacyjne, ochrona ppoż. i ergonomia stanowisk.',
      sops: [
        { code: 'SOP-BHP-01', title: 'Wykaz ŚOI i odzieży ostrzegawczej na płycie', tag: 'ŚOI / PPR', summary: 'Obowiązkowe kamizelki EN ISO 20471, obuwie ochronne S3 oraz ochronniki słuchu na stanowiskach PPS i BHS.' },
        { code: 'SOP-BHP-02', title: 'Drożność wyjść ewakuacyjnych i E-STOP', tag: 'Ppoż / E-STOP', summary: 'Bezwzględny zakaz zastawiania drzwi EW, hydrantów i przycisków awaryjnych E-STOP paletami ULD.' },
        { code: 'SOP-BHP-03', title: 'Procedura FOD Walk i obsługi IATA DGR', tag: 'FOD / DGR', summary: 'Codzienne obchody stanowisk postojowych PPS, opróżnianie pojemników FOD oraz separacja materiałów DGR.' }
      ],
      seedTeam: [
        { fullName: 'Jan Kowalski', role: 'Audytor Wiodący • Koordynator BHP', email: 'jan.kowalski@airport.gdansk.pl' },
        { fullName: 'Piotr Kaczmarek', role: 'Inspektor Ppoż. & EHS', email: 'p.kaczmarek@airport.gdansk.pl' }
      ]
    },
    ops: {
      mission: 'Płynna, bezpieczna i punktualna obsługa operacji lotniskowych i terminalowych: boarding bramki, turnaround kabiny oraz ruch przed terminalem.',
      sops: [
        { code: 'SOP-OPS-01', title: 'Gotowość bramki i otwarcie linii Priority', tag: 'Boarding', summary: 'Checklista 30 min przed STD: FIDS, skanery kart, słupki kolejkowe oraz separacja strefy Non-Schengen.' },
        { code: 'SOP-OPS-02', title: 'Turnaround 25/35 min & obsługa GSE', tag: 'Ramp / Cabin', summary: 'Punktualne podstawienie sprzętu GSE, stożkowanie wokół skrzydeł i odbiór kabiny po sprzątaniu.' },
        { code: 'SOP-OPS-03', title: 'Zarządzanie ruchem Forecourt Kiss & Fly', tag: 'Landside', summary: 'Utrzymanie przejezdności pasów drop-off, szlabanów i koordynacja pojazdów służb ratunkowych.' }
      ],
      seedTeam: [
        { fullName: 'Jan Kowalski', role: 'Audytor Wiodący • Operacje GDN', email: 'jan.kowalski@airport.gdansk.pl' },
        { fullName: 'M. Szymańska', role: 'Kierownik Obsługi Pasażerskiej', email: 'm.szymanska@airport.gdansk.pl' }
      ]
    },
    security_dept: {
      mission: 'Zabezpieczenie lotnictwa cywilnego (AVSEC) zgodne z KPO i EASA: kontrola dostępu, skanowanie PAX/EDS oraz spójność plomb i kamer.',
      sops: [
        { code: 'SOP-SEC-01', title: 'Kalibracja i testy linii EDS / RTG', tag: 'AVSEC', summary: 'Codzienne testy STP przed otwarciem linii, synchronizacja czasu UTC oraz weryfikacja kuwet.' },
        { code: 'SOP-SEC-02', title: 'Aircraft Security Search i plombowanie', tag: 'Cab Sec', summary: 'Kontrola schowków, kamizelek i plombowanie przed wejściem pasażerów na pokład.' },
        { code: 'SOP-SEC-03', title: 'Kontrola dostępu SRA i stref Cargo', tag: 'SRA / Cargo', summary: 'Weryfikacja przepustek, skanowanie frachtu i szczelność śluz osobowo-towarowych.' }
      ],
      seedTeam: [
        { fullName: 'Marek Kowalczyk', role: 'Audytor Działowy • Security SOL', email: 'marek.kowalczyk@airport.gdansk.pl' },
        { fullName: 'Paulina Zielińska', role: 'AVSEC Quality Lead', email: 'p.zielinska@airport.gdansk.pl' }
      ]
    },
    bhs_dept: {
      mission: 'Niezawodne sortowanie i dostarczanie bagażu rejestrowanego bez opóźnień i uszkodzeń przy zachowaniu dyscypliny 5S w sortowni BHS.',
      sops: [
        { code: 'SOP-BHS-01', title: 'Obsługa karuzeli transferowych i bufor wózków', tag: 'BHS', summary: 'Utrzymanie min. 4 pustych wózków w sektorze B oraz właściwe etykietowanie relacyjne.' },
        { code: 'SOP-BHS-02', title: 'Testy czytników ATR i obsługa zatorów', tag: 'ATR / Flow', summary: 'Codzienny log kalibracji skanerów kodów kreskowych i bezpieczne usuwanie blokad taśmy.' },
        { code: 'SOP-BHS-03', title: 'Czystość fotokomórek i pasów BHS (Seiso)', tag: '5S BHS', summary: 'Obchody 5-minutowe po każdej fali wylotowej: usuwanie folii i zerwanych przywieszek.' }
      ],
      seedTeam: [
        { fullName: 'Tomasz Zieliński', role: 'Kierownik Sortowni Bagażu BHS', email: 't.zielinski@airport.gdansk.pl' },
        { fullName: 'Łukasz Kamiński', role: 'Brygadzista Logistyki BHS', email: 'l.kaminski@airport.gdansk.pl' }
      ]
    },
    maintenance: {
      mission: 'Utrzymanie ciągłości technicznej infrastruktury GDN: przenośniki BHS, oświetlenie płyty PPS, rękawy PBB oraz kalibracja narzędzi MRO.',
      sops: [
        { code: 'SOP-UR-01', title: 'Przeglądy prewencyjne przenośników BHS', tag: 'PM BHS', summary: 'Kontrola hałasu łożysk, naciągu pasów oraz czujników optycznych linii sortowniczych.' },
        { code: 'SOP-UR-02', title: 'Utrzymanie rękawów PBB i oświetlenia PPS', tag: 'PBB / PPS', summary: 'Cotygodniowe testy czujników najazdowych PBB, progów antypoślizgowych i masztów płyty.' },
        { code: 'SOP-UR-03', title: 'Metrologia i kalibracja narzędzi Part-145', tag: 'MRO Tools', summary: 'Nadzór nad terminami wzorcowania kluczy dynamometrycznych i tablicami cieni MRO.' }
      ],
      seedTeam: [
        { fullName: 'inż. Dariusz Wójcik', role: 'Kierownik Obsługi Technicznej', email: 'd.wojcik@airport.gdansk.pl' },
        { fullName: 'Krzysztof Wiśniewski', role: 'Technik Utrzymania Ruchu', email: 'k.wisniewski@airport.gdansk.pl' }
      ]
    }
  };

  const KAIZEN_QUOTES = [
    {
      quote: 'Szukajmy zgodności, a nie błędów.',
      author: 'Lean & Kaizen • GDN'
    },
    {
      quote: 'Małe kroki każdego dnia budują bezpieczne lotnisko.',
      author: 'Kaizen • Gemba'
    },
    {
      quote: 'Doceniajmy 100% utrzymanych standardów na każdej zmianie.',
      author: 'Respect for People'
    },
    {
      quote: 'Najlepsze usprawnienia rodzą się na stanowisku pracy.',
      author: 'Zespół GDN'
    }
  ];

  function resolveTemplateForZoneAndDept(zoneId, deptId, templates) {
    const list = Array.isArray(templates) ? templates : getDefaultTemplates();
    if (deptId === 'lean') {
      if (zoneId === 'kissfly') return list.find((t) => t.id === 'tpl-5s-lean-kissfly') || list[0];
      if (zoneId === 'bhs') return list.find((t) => t.id === 'tpl-gdn-bhs') || list[0];
      return list.find((t) => t.id === 'tpl-lean-5s-master') || list.find((t) => t.zoneId === zoneId && t.is5S) || list[0];
    }
    if (deptId === 'quality') {
      return list.find((t) => t.id === 'tpl-gdn-iso') || list.find((t) => t.auditType === 'iso') || list[0];
    }
    if (deptId === 'bhp') {
      return list.find((t) => t.id === 'tpl-gdn-bhp') || list.find((t) => t.auditType === 'bhp') || list[0];
    }
    if (deptId === 'ops') {
      const zoneMatch = list.find((t) => t.zoneId === zoneId && (t.auditType === 'ops' || t.auditType === 'avsec'));
      return zoneMatch || list.find((t) => t.id === 'tpl-gate-boarding') || list.find((t) => t.zoneId === zoneId) || list[0];
    }
    if (deptId === 'security_dept') {
      return list.find((t) => t.id === 'tpl-gdn-security') || list.find((t) => t.auditType === 'avsec') || list[0];
    }
    if (deptId === 'bhs_dept') {
      return list.find((t) => t.id === 'tpl-gdn-bhs') || list.find((t) => t.zoneId === 'bhs') || list[0];
    }
    if (deptId === 'maintenance') {
      return list.find((t) => t.id === 'tpl-hangar-5s') || list.find((t) => t.zoneId === zoneId) || list[0];
    }
    return list.find((t) => t.zoneId === zoneId) || list[0];
  }

  function inferDeptIdFromAuditOrCapa(obj) {
    if (!obj) return 'ops';
    if (obj.deptId && DEPARTMENTS_PALETTE.some((d) => d.id === obj.deptId)) return obj.deptId;
    const text = `${obj.auditType || ''} ${obj.auditorDepartment || ''} ${obj.category || ''} ${obj.title || ''} ${obj.templateName || ''}`.toLowerCase();
    if (text.includes('utrzyman') || text.includes('serwis') || text.includes('rolk') || text.includes('hangar') || text.includes('kalibr') || text.includes('oświetl')) {
      return 'maintenance';
    }
    if (text.includes('obsługa bagaż') || text.includes('karuzel') || text.includes('wózków bagaż') || text.includes('atr')) {
      return 'bhs_dept';
    }
    if (text.includes('kontrola bezpieczeństwa') || text.includes('avsec') || text.includes('security') || text.includes('rtg') || text.includes('eds') || text.includes('kuwet')) {
      return 'security_dept';
    }
    if (text.includes('5s') || text.includes('lean') || text.includes('seiri') || text.includes('seiton') || text.includes('seiso') || text.includes('seiketsu') || text.includes('shitsuke')) {
      return 'lean';
    }
    if (text.includes('bhp') || text.includes('ehs') || text.includes('fod') || text.includes('ppoż') || text.includes('ewakuac') || text.includes('e-stop')) {
      return 'bhp';
    }
    if (text.includes('iso') || text.includes('jakoś') || text.includes('quality') || text.includes('sla') || text.includes('prm') || text.includes('dokument')) {
      return 'quality';
    }
    return 'ops';
  }

  const FIVE_S_PILLARS = [
    {
      code: 'S1 — Seiri',
      short: 'S1',
      title: 'Seiri — Sort (Selekcja)',
      subtitle: 'Usuń to, co zbędne ze strefy'
    },
    {
      code: 'S2 — Seiton',
      short: 'S2',
      title: 'Seiton — Set in Order (Systematyka)',
      subtitle: 'Uporządkuj wszystko dla logicznego i szybkiego użycia'
    },
    {
      code: 'S3 — Seiso',
      short: 'S3',
      title: 'Seiso — Shine (Sprzątanie i Inspekcja)',
      subtitle: 'Utrzymuj czystość i wykrywaj usterki u źródła'
    },
    {
      code: 'S4 — Seiketsu',
      short: 'S4',
      title: 'Seiketsu — Standardize (Standaryzacja)',
      subtitle: 'Twórz spójne, powtarzalne procedury i oznaczenia'
    },
    {
      code: 'S5 — Shitsuke',
      short: 'S5',
      title: 'Shitsuke — Sustain (Samodyscyplina)',
      subtitle: 'Buduj kulturę regularnych audytów i ciągłego doskonalenia'
    }
  ];

  const DEFAULT_ICON = `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>`;

  const QR_ZONES_CATALOG = [
    {
      qrCode: 'QR-GDN-GATE-A4',
      label: 'QR: Gate A4 (Non-Schengen)',
      zoneId: 'gates',
      templateId: 'tpl-gate-boarding',
      location: 'Gate A4 • Pirs Non-Schengen GDN',
      badge: 'GDN-GATES'
    },
    {
      qrCode: 'QR-GDN-SEC-L2',
      label: 'QR: Security Check Linia 2',
      zoneId: 'security',
      templateId: 'tpl-gdn-security',
      location: 'Security Check • Linia 2 (Fast Track)',
      badge: 'GDN-SEC'
    },
    {
      qrCode: 'QR-GDN-BHS-01',
      label: 'QR: Sortownia BHS Sektor B',
      zoneId: 'bhs',
      templateId: 'tpl-gdn-bhs',
      location: 'Sortownia Bagażu BHS • Karuzela 2',
      badge: 'GDN-BHS'
    },
    {
      qrCode: 'QR-GDN-LAND-T2',
      label: 'QR: Terminal Landside (PRM)',
      zoneId: 'landside',
      templateId: 'tpl-gdn-landside',
      location: 'Hala Odlotów T2 • Punkt PRM',
      badge: 'GDN-LAND'
    },
    {
      qrCode: 'QR-GDN-KISS-01',
      label: 'QR: Strefa Kiss & Fly (5S)',
      zoneId: 'kissfly',
      templateId: 'tpl-5s-lean-kissfly',
      location: 'Kiss & Fly Zone • Forecourt T2',
      badge: 'KISS-FLY'
    },
    {
      qrCode: 'QR-GDN-RAMP-22',
      label: 'QR: Płyta PPS Stand 22',
      zoneId: 'ramp',
      templateId: 'tpl-ramp-fod',
      location: 'Stand 22 (PPS-1)',
      badge: 'APRON-1'
    }
  ];

  function getDefaultZones() {
    return [
      {
        id: 'security',
        name: 'Strefa Kontroli Bezpieczeństwa (Security Check)',
        subtitle: 'Przepustowość • AVSEC • Ścieżki PAX',
        shortName: 'Security Check',
        code: 'GDN-SEC',
        qrCode: 'QR-GDN-SEC-L2',
        onTimeRate: 95,
        defaultManager: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        description: 'Główny punkt kontroli bezpieczeństwa w Terminalu T2 GDN: linie skanowania EDS/RTG, kolejki Fast Track i Family, kuwety oraz standardy AVSEC.',
        departmentKpis: [
          { id: 'sec-ops', dept: 'Operacje Terminalowe', score: 92, summary: 'Przepustowość linii EDS/RTG i obsada stanowisk w godzinach szczytu w normie SLA (<8 min).', capaCategory: 'AVSEC' },
          { id: 'sec-5s', dept: 'Lean 5S', score: 84, summary: 'Oznakowanie ścieżek pasażerskich i stojaków na kuwety czytelne; do poprawy porządek w buforze linii 2.', capaCategory: '5S' },
          { id: 'sec-sla', dept: 'Jakość & SLA', score: 74, summary: 'Zwiększony czas oczekiwania w kolejce Fast Track przy porannej fali odlotów — wymagana korekta rozdziału pasażerów.', capaCategory: 'SLA' },
          { id: 'sec-bhp', dept: 'BHP / EHS', score: 100, summary: 'Ergonomia stanowisk, maty antyzmęczeniowe i oznakowanie stref promieniowania RTG w 100% zgodne ze standardem.', capaCategory: 'BHP' }
        ],
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>`
      },
      {
        id: 'gates',
        name: 'Bramki Odlotów (Gates A1–A12 / Non-Schengen)',
        subtitle: 'Boarding • FIDS • Kontrola Dostępu',
        shortName: 'Bramki A1–A12',
        code: 'GDN-GATES',
        qrCode: 'QR-GDN-GATE-A4',
        onTimeRate: 96,
        defaultManager: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        description: 'Strefa odlotów Gates A1–A12 i pirs Non-Schengen w Terminalu T2 GDN: gotowość bramek boardingowych, monitory FIDS, słupki kolejkowe i rękawy PBB.',
        departmentKpis: [
          { id: 'gate-pax', dept: 'Obsługa Pasażerska', score: 91, summary: 'Gotowość stanowisk boardingowych i płynność kolejkowania pasażerów w strefie Schengen oraz Non-Schengen.', capaCategory: 'Boarding' },
          { id: 'gate-5s', dept: 'Lean 5S', score: 68, summary: 'Przesunięte słupki taśmowe i nadmiarowe etykiety przy Gate A4 — wymagane odtworzenie standardu 5S Seiton.', capaCategory: '5S' },
          { id: 'gate-info', dept: 'Informacja i Standardy', score: 88, summary: 'Czytelność ekranów FIDS i komunikatów głosowych wysoka; drobna korekta kontrastu tablic kierunkowych.', capaCategory: 'FIDS' },
          { id: 'gate-bhp', dept: 'BHP / EHS', score: 94, summary: 'Drożność rękawów PBB, zabezpieczenie strefy schodów i gaśnice przy bramkach bez zastrzeżeń.', capaCategory: 'BHP' }
        ],
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>`
      },
      {
        id: 'bhs',
        name: 'Obsługa Bagażowa i Sortownia (BHS)',
        subtitle: '5S Lean • BHP • Ciągi Transportowe',
        shortName: 'Sortownia BHS',
        code: 'GDN-BHS',
        qrCode: 'QR-GDN-BHS-01',
        onTimeRate: 92,
        defaultManager: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        description: 'System obsługi bagażu rejestrowanego i sortownia BHS w Porcie Lotniczym Gdańsk: standardy 5S, wyłączniki E-STOP, ciągi wózków i bezpieczeństwo BHP.',
        departmentKpis: [
          { id: 'bhs-log', dept: 'Logistyka Bagażowa', score: 82, summary: 'Terminowość podawania bagażu transferowego na karuzele dobra; wąskie gardło w sektorze B przy jednoczesnym załadunku.', capaCategory: 'BHS' },
          { id: 'bhs-5s', dept: 'Lean 5S', score: 66, summary: 'Wytarte linie wyznaczające ciągi komunikacyjne wózków oraz nieoznaczone odkładanie pasów zabezpieczających.', capaCategory: '5S' },
          { id: 'bhs-ur', dept: 'Utrzymanie Ruchu', score: 86, summary: 'Sprawność przenośników taśmowych i skanerów kodów kreskowych na wysokim poziomie; zaplanowany przegląd rolek karuzeli 2.', capaCategory: 'UR' },
          { id: 'bhs-bhp', dept: 'BHP / EHS', score: 54, summary: 'Priorytet: częściowo zastawiony dostęp do wyłącznika awaryjnego E-STOP i brak kompletu odbojnic przy strefie wyładunku.', capaCategory: 'BHP' }
        ],
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/></svg>`
      },
      {
        id: 'landside',
        name: 'Terminal Pasażerski i Strefa Ogólnodostępna (Landside)',
        subtitle: 'Czystość • PRM • Drogi Ewakuacyjne',
        shortName: 'Terminal Landside',
        code: 'GDN-LAND',
        qrCode: 'QR-GDN-LAND-T2',
        onTimeRate: 97,
        defaultManager: 'A. Wiśniewska — Kierownik Terminalu Pasażerskiego T2',
        description: 'Hala główna Landside T2, punkty check-in, windy i ścieżki dostępności PRM, czystość powierzchni ogólnodostępnych oraz drożność wyjść ewakuacyjnych.',
        departmentKpis: [
          { id: 'land-fm', dept: 'Zarządzanie Obiektem', score: 96, summary: 'Stan techniczny hali odlotów T2, oświetlenia i systemów BMS oceniony wzorowo.', capaCategory: 'FM' },
          { id: 'land-5s', dept: 'Czystość i 5S', score: 92, summary: 'Wysoki standard czystości posadzek, strefy check-in i punktów gastronomicznych; zatoki wózków uporządkowane.', capaCategory: '5S' },
          { id: 'land-prm', dept: 'Dostępność PRM', score: 85, summary: 'Windy, pętle indukcyjne i punkt asysty PRM sprawne; zalecono dodatkowy piktogram kierunkowy przy wejściu głównym.', capaCategory: 'PRM' },
          { id: 'land-ppo', dept: 'Bezpieczeństwo Pożarowe', score: 100, summary: '100% zgodności: pełna drożność wszystkich wyjść ewakuacyjnych, aktualne przeglądy hydrantów i podświetlone znaki.', capaCategory: 'PPOŻ' }
        ],
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>`
      },
      {
        id: 'kissfly',
        name: 'Strefa Kiss & Fly (Forecourt 5S)',
        subtitle: '5S Lean • Terminal Forecourt',
        shortName: 'Kiss & Fly (5S)',
        code: 'KISS-FLY',
        qrCode: 'QR-GDN-KISS-01',
        onTimeRate: 95,
        defaultManager: 'Ł. Kamiński — Kierownik Strefy Forecourt & Parkingów',
        description: 'Podjazd pasażerski Kiss & Fly przed Terminalem T2 GDN: pasy drop-off, oznakowanie limitu 10 min, zatoki wózków bagażowych i płynność ruchu.',
        departmentKpis: [
          { id: 'kf-5s', dept: 'Lean 5S', score: 76, summary: 'Wymagane odnowienie linii poziomych oraz montaż tablic High-Impact 10 min przed zatoką.', capaCategory: '5S' },
          { id: 'kf-qa', dept: 'Jakość & PRM', score: 90, summary: 'Zatoki PRM i przejścia piesze oznakowane, drobne uzupełnienie interkomu asysty.', capaCategory: 'PRM' },
          { id: 'kf-bhp', dept: 'BHP / EHS', score: 89, summary: 'Nawierzchnia i oświetlenie poprawne; jeden słupek U-12a wymaga wymiany.', capaCategory: 'BHP' },
          { id: 'kf-ops', dept: 'Operacje Lotnicze', score: 100, summary: '100% zgodności procedury przejazdu pojazdów służb lotniskowych i karetek.', capaCategory: 'OPS' }
        ],
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/></svg>`
      },
      {
        id: 'ramp',
        name: 'Płyta i Sprzęt GSE',
        subtitle: 'Ramp & FOD',
        shortName: 'Płyta & GSE',
        code: 'APRON-1',
        qrCode: 'QR-GDN-RAMP-22',
        onTimeRate: 91,
        defaultManager: 'R. Dąbrowski — Kierownik Obsługi Płyty (Ramp Manager)',
        description: 'Stanowiska postojowe PPS 1–34, kontrola FOD przed i po podstawieniu statku powietrznego, strefa ERA oraz sprawność sprzętu GSE.',
        departmentKpis: [
          { id: 'ramp-ops', dept: 'Operacje Terminalowe', score: 92, summary: 'Punktualność podstawienia schodów, GPU i zabezpieczenia stożkami na PPS w normie.', capaCategory: 'OPS' },
          { id: 'ramp-5s', dept: 'Lean & 5S', score: 86, summary: 'Oznaczenia stref odkładczych ERA i czystość stanowisk postojowych zachowane.', capaCategory: '5S' },
          { id: 'ramp-bhp', dept: 'BHP / EHS', score: 88, summary: 'Sprawdzono kliny pod koła oraz kamizelki odblaskowe obsługi; drobne uzupełnienie FOD.', capaCategory: 'BHP' },
          { id: 'ramp-ur', dept: 'Utrzymanie Ruchu', score: 100, summary: '100% zgodności przeglądów wózków GSE i oświetlenia masztów PPS.', capaCategory: 'UR' }
        ],
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>`
      },
      {
        id: 'cabin',
        name: 'Kabina Samolotu',
        subtitle: 'Cabin Turnaround',
        shortName: 'Kabina Samolotu',
        code: 'CAB-OPS',
        onTimeRate: 94,
        defaultManager: 'J. Mazur — Kierownik Sekcji Cabin Service',
        description: 'Przygotowanie kabiny pasażerskiej podczas rotacji (Turnaround 25/35 min), kontrola wyposażenia awaryjnego, czystości i Security Search.',
        departmentKpis: [
          { id: 'cab-ops', dept: 'Operacje Terminalowe', score: 95, summary: 'Turnaround kabiny mieści się w limicie 25 minut na rejsach krótkodystansowych.', capaCategory: 'OPS' },
          { id: 'cab-sec', dept: 'Security', score: 100, summary: '100% zgodności procedur Aircraft Security Search i plombowania szafek.', capaCategory: 'AVSEC' },
          { id: 'cab-qa', dept: 'Jakość i ISO', score: 91, summary: 'Estetyka foteli, pasy ułożone na krzyż, pełne wyposażenie kieszeni fotelowych.', capaCategory: 'ISO' },
          { id: 'cab-5s', dept: 'Lean & 5S', score: 94, summary: 'Wózki serwisowe i kuchnia galley uporządkowane według standardu 5S.', capaCategory: '5S' }
        ],
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`
      },
      {
        id: 'hangar',
        name: 'Hangar MRO i Narzędzia',
        subtitle: '5S Lean & Tool Control',
        shortName: 'Hangar MRO',
        code: 'MRO-GDN',
        onTimeRate: 98,
        defaultManager: 'inż. D. Wójcik — Kierownik Obsługi Technicznej MRO',
        description: 'Obsługa liniowa i bazowa Part-145, tablice cieni (Shadow Boards), kalibracja kluczy dynamometrycznych, standard 5S Lean i gospodarka chemią.',
        departmentKpis: [
          { id: 'mro-5s', dept: 'Lean & 5S', score: 97, summary: 'Tablice cieni kompletne, oznaczenia posadzki i szaf narzędziowych bardzo czytelne.', capaCategory: '5S' },
          { id: 'mro-ur', dept: 'Utrzymanie Ruchu', score: 92, summary: 'Kalibracja kluczy dynamometrycznych i podnośników aktualna; jedno stanowisko w przeglądzie.', capaCategory: 'UR' },
          { id: 'mro-qa', dept: 'Jakość i ISO', score: 100, summary: '100% zgodności dokumentacji Part-145 i etykietowania chemii lotniczej.', capaCategory: 'ISO' },
          { id: 'mro-bhp', dept: 'BHP / EHS', score: 95, summary: 'Zabezpieczenie prac na wysokości oraz wentylacja stanowisk w pełni zgodne.', capaCategory: 'BHP' }
        ],
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>`
      },
      {
        id: 'cargo',
        name: 'Cargo i Logistyka',
        subtitle: 'ULD & DGR Handling',
        shortName: 'Cargo & Logistyka',
        code: 'CARGO-E',
        onTimeRate: 93,
        defaultManager: 'P. Kaczmarek — Kierownik Terminalu Cargo GDN',
        description: 'Terminal Cargo GDN, kontrola jednostek ładunkowych ULD, separacja materiałów niebezpiecznych IATA DGR oraz doki załadunkowe.',
        departmentKpis: [
          { id: 'cargo-ops', dept: 'Operacje Terminalowe', score: 91, summary: 'Sprawność doków przeładunkowych i ważenia ULD na wysokim poziomie.', capaCategory: 'OPS' },
          { id: 'cargo-sec', dept: 'Security', score: 96, summary: 'Skanowanie frachtu i kontrola dostępu strefy zastrzeżonej Cargo zgodne.', capaCategory: 'AVSEC' },
          { id: 'cargo-bhp', dept: 'BHP / EHS', score: 87, summary: 'Separacja materiałów IATA DGR poprawna; do poprawy widoczność luster najazdowych w doku 2.', capaCategory: 'BHP' },
          { id: 'cargo-5s', dept: 'Lean & 5S', score: 90, summary: 'Regały i pola paletowe opisane kodami QR oraz liniami strefowymi.', capaCategory: '5S' }
        ],
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"/></svg>`
      }
    ];
  }

  function getDefaultTemplates() {
    return [
      {
        id: 'tpl-gdn-security',
        zoneId: 'security',
        quickCard: true,
        is5S: false,
        auditType: 'avsec',
        code: 'GDN-SEC-01',
        name: 'Audyt Security Check — Przepustowość i AVSEC',
        shortDesc: 'Stanowiska kontroli bezpieczeństwa, czas kolejki PAX, Fast Track, bramki WTMD i kuwety.',
        durationMin: 12,
        defaultLocation: 'Security Check • Linia 2 (Terminal T2)',
        items: [
          { id: 'sec-1', category: 'OPS', text: 'Średni czas oczekiwania pasażera w kolejce do kontroli < 10 min (pomiar i otwarcie linii rezerwowych)' },
          { id: 'sec-2', category: 'S2 — Seiton', text: 'Czytelne oznakowanie ścieżek Fast Track, Family Lane, PRM oraz kierunków do stanowisk 1–10' },
          { id: 'sec-3', category: 'AVSEC', text: 'Prawidłowe rozmieszczenie i test codzienny bramek magnetycznych WTMD oraz skanerów ETD/EDS' },
          { id: 'sec-4', category: 'S3 — Seiso', text: 'Ciągłość powrotu kuwet bagażowych na rolkach automatycznych i brak zatorów w strefie przepakowywania' },
          { id: 'sec-5', category: 'AVSEC', text: 'Czytelne instrukcje 100 ml płynów / elektronika przed wejściem na linię kontroli' },
          { id: 'sec-6', category: 'BHP', text: 'Ergonomia stanowisk operatorów RTG (oświetlenie monitorów, rotacja co 20 min, brak barier potknięć)' },
          { id: 'sec-7', category: 'AVSEC', text: 'Zabezpieczenie strefy sterylnej (Airside) za stanowiskami oraz kontrola kart KD personelu SOL' },
          { id: 'sec-8', category: 'BHP', text: 'Drożność wyjść awaryjnych i gaśnic przy strefie kontroli bezpieczeństwa' }
        ]
      },
      {
        id: 'tpl-gate-boarding',
        zoneId: 'gates',
        quickCard: true,
        is5S: false,
        auditType: 'ops',
        code: 'GDN-GATE-02',
        name: 'Audyt Bramki Odlotów (Gates A1–A12 / Non-Schengen)',
        shortDesc: 'Porządek w strefie, tablice FIDS, kontrola dostępu Non-Schengen i gotowość stanowisk boardingowych.',
        durationMin: 10,
        defaultLocation: 'Gate A4 (Strefa Non-Schengen)',
        items: [
          { id: 'g1', category: 'OPS', text: 'Poprawność danych rejsu, numeru gate i statusu na monitorach FIDS nad bramką' },
          { id: 'g2', category: 'AVSEC', text: 'Drzwi prowadzące na płytę / rękaw PBB oraz śluza Non-Schengen zabezpieczone pod nadzorem KD' },
          { id: 'g3', category: 'S2 — Seiton', text: 'Wyznaczone strefy Priority / General Boarding za pomocą kompletnych słupków taśmowych' },
          { id: 'g4', category: 'OPS', text: 'Sprawność skanerów kart pokładowych (BGR), drukarek bagażowych oraz łączności TETRA przy bramce' },
          { id: 'g5', category: 'BHP', text: 'Droga ewakuacyjna oraz przejście do rękawa wolne od przeszkód i wózków bagażowych' },
          { id: 'g6', category: 'S3 — Seiso', text: 'Stan miarki bagażu podręcznego (Sizer), czystość lady gate-owej i strefy siedzeń wokół bramki' },
          { id: 'g7', category: 'AVSEC', text: 'Weryfikacja identyfikatorów lotniskowych personelu obsługi naziemnej w strefie gate' }
        ]
      },
      {
        id: 'tpl-gdn-bhs',
        zoneId: 'bhs',
        quickCard: true,
        is5S: true,
        auditType: 'lean5s',
        code: 'GDN-BHS-5S',
        name: 'Audyt 5S & BHP — Sortownia Bagażowa (BHS)',
        shortDesc: 'Standardy 5S w sortowni BHS, wyłączniki E-STOP, oznakowanie ciągów wózków i bezpieczeństwo pracy.',
        durationMin: 16,
        defaultLocation: 'Sortownia BHS • Karuzela odlotowa 2',
        items: [
          { id: 'bhs-1', category: 'S1 — Seiri', text: 'Brak zbędnych uszkodzonych palet, pustych kontenerów i porzuconych elementów w strefie sortowania BHS' },
          { id: 'bhs-2', category: 'S2 — Seiton', text: 'Wyraźne, kontrastowe oznakowanie ciągów komunikacyjnych dla ciągników i wózków bagażowych' },
          { id: 'bhs-3', category: 'BHP', text: 'Wszystkie przyciski awaryjnego zatrzymania E-STOP na przenośnikach BHS opisane i wolne od zasłonięcia' },
          { id: 'bhs-4', category: 'S3 — Seiso', text: 'Fotokomórki i rolki przenośników taśmowych czyste, wolne od zerwanych przywieszek i folii stretch' },
          { id: 'bhs-5', category: 'BHP', text: 'Personel sortowni stosuje wymagane ŚOI: kamizelki Hi-Vis, obuwie S3 oraz ochronniki słuchu' },
          { id: 'bhs-6', category: 'S4 — Seiketsu', text: 'Jednoznaczne tablice wizualne przypisania rynien bagażowych do rejsów oraz stanowisk kierunkowych' },
          { id: 'bhs-7', category: 'BHP', text: 'Wyjścia ewakuacyjne i punkty ppoż. w hali sortowni w 100% drożne i widoczne' },
          { id: 'bhs-8', category: 'FOD', text: 'Posadzka wolna od resztek kółek walizek, pasów spinających oraz wycieków z siłowników' },
          { id: 'bhs-9', category: 'S5 — Shitsuke', text: 'Prowadzone są obchody czystości BHS między szczytami odlotowymi (06:00 / 13:00 / 20:00)' },
          { id: 'bhs-10', category: 'OPS', text: 'Stanowisko bagażu ponadgabarytowego (OOG) oraz skaner HBS działają płynnie bez alarmów zatoru' }
        ]
      },
      {
        id: 'tpl-gdn-landside',
        zoneId: 'landside',
        quickCard: true,
        is5S: false,
        auditType: 'ops',
        code: 'GDN-LAND-04',
        name: 'Audyt Terminalu i Dostępności PRM (Landside)',
        shortDesc: 'Czystość hali głównej, dostępność PRM (windy, oznaczenia), wayfinding i drożność wyjść ewakuacyjnych.',
        durationMin: 12,
        defaultLocation: 'Hala Główna T2 • Strefa Landside',
        items: [
          { id: 'lnd-1', category: 'S3 — Seiso', text: 'Czystość posadzki hali głównej, przeszkleń terminala oraz toalet ogólnodostępnych (brak śliskich plam)' },
          { id: 'lnd-2', category: 'OPS', text: 'Pełna sprawność wind, schodów ruchomych i pochylni obsługujących pasażerów PRM' },
          { id: 'lnd-3', category: 'S2 — Seiton', text: 'Punkty wezwania asysty PRM, strefy zbiórki oraz piktogramy z opisami Braille’a czytelne i niezasłonięte' },
          { id: 'lnd-4', category: 'BHP', text: 'Wszystkie wyjścia ewakuacyjne Landside odblokowane, podświetlone i całkowicie drożne' },
          { id: 'lnd-5', category: 'S4 — Seiketsu', text: 'Wayfinding do stref Check-in, Security Check, SKM/PKM oraz bagażowni spójny w PL/EN' },
          { id: 'lnd-6', category: 'AVSEC', text: 'Kosze na odpady z przeźroczystymi workami opróżniane regularnie; brak porzuconych pakunków' },
          { id: 'lnd-7', category: 'OPS', text: 'Stanowiska odprawy biletowo-bagażowej (Check-in 1–28) i strefy Self Bag Drop czyste oraz oznakowane' },
          { id: 'lnd-8', category: 'S5 — Shitsuke', text: 'Harmonogram serwisu porządkowego i obchody dyżurnego Terminalu realizowane zgodnie z planem' }
        ]
      },
      {
        id: 'tpl-5s-lean-kissfly',
        zoneId: 'kissfly',
        quickCard: true,
        is5S: true,
        auditType: 'lean5s',
        code: '5S-LEAN-KF',
        name: 'Audyt 5S LEAN — Strefa Kiss & Fly',
        shortDesc: 'Pełny audyt Lean Management 5S (Seiri, Seiton, Seiso, Seiketsu, Shitsuke — 25 pytań po 5 na filar).',
        durationMin: 20,
        defaultLocation: 'Kiss & Fly Zone — Terminal Forecourt GDN',
        items: [
          { id: 'kf-s1-1', category: 'S1 — Seiri', text: 'Czy brak jest bezpośrednich zagrożeń bezpieczeństwa (np. wycieki paliwa/oleju, rozbite szkło, ostre krawędzie)?' },
          { id: 'kf-s1-2', category: 'S1 — Seiri', text: 'Czy wszystkie znaki są aktualne i zgodne z obowiązującą organizacją ruchu (brak nieaktualnych lub sprzecznych tablic)?' },
          { id: 'kf-s1-3', category: 'S1 — Seiri', text: 'Czy brak jest zbędnych barierek, pachołków lub sprzętu blokującego przepływ, niewymaganego w codziennej operacji?' },
          { id: 'kf-s1-4', category: 'S1 — Seiri', text: 'Czy brak jest „martwych”, zatartych lub mylących linii poziomych wymagających usunięcia bądź odmalowania?' },
          { id: 'kf-s1-5', category: 'S1 — Seiri', text: 'Czy strefa jest wolna od śmieci, porzuconego bagażu lub części wyposażenia nienależących do standardu obszaru?' },
          { id: 'kf-s2-1', category: 'S2 — Seiton', text: 'Czy oznakowanie jest zwięzłe i minimalistyczne, zapobiegając przeciążeniu poznawczemu kierowców (cognitive overload)?' },
          { id: 'kf-s2-2', category: 'S2 — Seiton', text: 'Czy hierarchia informacji (limit czasu postoju 10 min, opłata za przekroczenie) jest widoczna i zrozumiała w < 2 sekundy?' },
          { id: 'kf-s2-3', category: 'S2 — Seiton', text: 'Czy strumienie ruchu dla taksówek oraz pojazdów prywatnych są fizycznie i czytelnie odseparowane?' },
          { id: 'kf-s2-4', category: 'S2 — Seiton', text: 'Czy wózki bagażowe są odkładane do wyznaczonych i widocznych punktów zwrotu (Cart Return Hubs), gdy nie są używane?' },
          { id: 'kf-s2-5', category: 'S2 — Seiton', text: 'Czy oznakowanie poziome jednoznacznie wskazuje logiczny, jednokierunkowy przepływ ruchu zapobiegający kolizjom?' },
          { id: 'kf-s3-1', category: 'S3 — Seiso', text: 'Czy wszystkie nawierzchnie (chodniki, krawężniki, krawędzie załadunku) są czyste, suche i wolne od plam oraz rozlewisk?' },
          { id: 'kf-s3-2', category: 'S3 — Seiso', text: 'Czy oznakowanie poziome (farba na jezdni i przejściach) jest czyste i w pełni czytelne?' },
          { id: 'kf-s3-3', category: 'S3 — Seiso', text: 'Czy znaki pionowe, słupki, terminale wjazdowe i oprawy są czyste, wolne od kurzu oraz uszkodzeń?' },
          { id: 'kf-s3-4', category: 'S3 — Seiso', text: 'Czy kosze na odpady są regularnie opróżniane i zabezpieczone przed przepełnieniem?' },
          { id: 'kf-s3-5', category: 'S3 — Seiso', text: 'Czy oświetlenie strefy jest w 100% sprawne (bez migotania) i wystarczająco jasne dla bezpiecznego wysadzania pasażerów?' },
          { id: 'kf-s4-1', category: 'S4 — Seiketsu', text: 'Czy zasady ruchu oraz limity czasu postoju są wyeksponowane w sposób ustandaryzowany i zrozumiały dla wszystkich użytkowników?' },
          { id: 'kf-s4-2', category: 'S4 — Seiketsu', text: 'Czy system identyfikacji wizualnej (kolorystyka, piktogramy, typografia) jest spójny w całej strefie Kiss & Fly?' },
          { id: 'kf-s4-3', category: 'S4 — Seiketsu', text: 'Czy stosowane są listy kontrolne (checklists) oraz regularne obchody patrolowe utrzymania standardu?' },
          { id: 'kf-s4-4', category: 'S4 — Seiketsu', text: 'Czy członkowie personelu (obsługa wózków, patrole SOL) mają jasne zrozumienie swoich ról i odpowiedzialności?' },
          { id: 'kf-s4-5', category: 'S4 — Seiketsu', text: 'Czy oznaczenia i pomoce wizualne (Visual Controls) skutecznie zapobiegają nieuprawnionym odchyleniom?' },
          { id: 'kf-s5-1', category: 'S5 — Shitsuke', text: 'Czy regularne audyty 5S strefy są przeprowadzane terminowo wg cyfrowego harmonogramu?' },
          { id: 'kf-s5-2', category: 'S5 — Shitsuke', text: 'Czy personel odpowiedzialny za obszar zachowuje proaktywną dyscyplinę w bieżącym utrzymaniu porządku?' },
          { id: 'kf-s5-3', category: 'S5 — Shitsuke', text: 'Czy pracownicy aktywnie uczestniczą w identyfikowaniu problemów i zgłaszaniu usprawnień (np. portal Kaizen / kody QR)?' },
          { id: 'kf-s5-4', category: 'S5 — Shitsuke', text: 'Czy strefa jest monitorowana w sposób ciągły (sieć CCTV oraz dynamiczne patrole Airport Security)?' },
          { id: 'kf-s5-5', category: 'S5 — Shitsuke', text: 'Czy brak jest zalegających, przeterminowanych problemów bezpieczeństwa lub operacyjnych z poprzednich przeglądów?' }
        ]
      },
      {
        id: 'tpl-ramp-fod',
        zoneId: 'ramp',
        quickCard: false,
        is5S: false,
        auditType: 'bhp',
        code: 'CHK-RAMP-03',
        name: 'Inspekcja FOD Stanowiska',
        shortDesc: 'Czystość strefy ERA, podstawki pod koła, pachołki, sprzęt GSE.',
        durationMin: 15,
        defaultLocation: 'Stand 22 (PPS-1)',
        items: [
          { id: 'r1', category: 'FOD', text: 'Przejście FOD Walk po całej strefie ERA (Equipment Restraint Area) przed kołowaniem samolotu' },
          { id: 'r2', category: 'FOD', text: 'Pojemniki FOD Bin na stanowisku opróżnione, zamknięte i zabezpieczone przed wywianiem przez podmuch silnika' },
          { id: 'r3', category: 'BHP', text: 'Sprzęt GSE zaparkowany wyłącznie poza czerwoną linią ERA z zaciągniętym hamulcem postojowym' },
          { id: 'r4', category: 'S2 — Seiton', text: 'Komplet sprawnych podstawek pod koła (Chocks) oraz pachołków ostrzegawczych (min. 6 szt.) gotowy w uchwytach' },
          { id: 'r5', category: 'BHP', text: 'Brak plam paliwa JET A-1, płynu hydraulicznego lub glikolu na nawierzchni betonu stanowiska' },
          { id: 'r6', category: 'BHP', text: 'Personel handlingowy wyposażony w kamizelki Hi-Vis EN ISO 20471 oraz ochronniki słuchu' },
          { id: 'r7', category: 'OPS', text: 'Sprawność przycisku Emergency Fuel Shut-Off oraz dostępność gaśnicy przewoźnej 50 kg na stanowisku' },
          { id: 'r8', category: 'FOD', text: 'Brak luźnych folii stretch, opasek bagażowych i elementów mocowań w promieniu 30 m od osi stanowiska' }
        ]
      },
      {
        id: 'tpl-hangar-5s',
        zoneId: 'hangar',
        quickCard: false,
        is5S: true,
        auditType: 'lean5s',
        code: '5S-LEAN-MRO',
        name: 'Audyt 5S LEAN — Hangar MRO',
        shortDesc: 'Metodyka 5S Lean w obsłudze Part-145: Seiri, Seiton (Shadow Boards), Seiso, Seiketsu, Shitsuke.',
        durationMin: 18,
        defaultLocation: 'Hangar MRO — Zatoka B',
        items: [
          { id: 'h1', category: 'S1 — Seiri', text: 'Czy ze strefy obsługowej statku powietrznego usunięto zbędne narzędzia, opakowania i części z poprzednich zleceń?' },
          { id: 'h2', category: 'S1 — Seiri', text: 'Czy części niezdatne (Unserviceable — czerwone zawieszki) są natychmiast odseparowane od części zdatnych (EASA Form 1)?' },
          { id: 'h3', category: 'S2 — Seiton', text: 'Czy tablice cieni (Shadow Boards) wykazują 100% kompletności narzędzi lub czytelne żetony pobrania mechanika?' },
          { id: 'h4', category: 'S2 — Seiton', text: 'Czy podesty obsługowe, kable GPU oraz przewody pneumatyczne są ułożone w wyznaczonych korytarzach i osłonach?' },
          { id: 'h5', category: 'S3 — Seiso', text: 'Czy posadzka pod kadłubem i wokół podnośników jest czysta, wolna od wycieków hydraulicznych, nitów i drutu Lockwire?' },
          { id: 'h6', category: 'S3 — Seiso', text: 'Czy sprzęt pomiarowy i oświetlenie inspekcyjne są czyste oraz pozbawione uszkodzeń mechanicznych?' },
          { id: 'h7', category: 'S4 — Seiketsu', text: 'Czy wszystkie klucze dynamometryczne posiadają ważne, czytelne naklejki kalibracyjne zgodne z rejestrem?' },
          { id: 'h8', category: 'S4 — Seiketsu', text: 'Czy chemia lotnicza przechowywana jest wyłącznie w szafach ognioodpornych z aktualnymi kartami SDS w języku polskim?' },
          { id: 'h9', category: 'S5 — Shitsuke', text: 'Czy po zakończeniu zmiany realizowany jest udokumentowany Tool Control Check i obchód FOD?' },
          { id: 'h10', category: 'S5 — Shitsuke', text: 'Czy personel MRO aktywnie zgłasza odchylenia i utrzymuje dyscyplinę oznakowania Remove Before Flight?' }
        ]
      },
      {
        id: 'tpl-cabin-turnaround',
        zoneId: 'cabin',
        quickCard: false,
        is5S: false,
        auditType: 'ops',
        code: 'CHK-CAB-02',
        name: 'Odbiór Kabiny B737/A320',
        shortDesc: 'Czystość kabiny, kamizelki ratunkowe, Cabin Security Search, Galley.',
        durationMin: 12,
        defaultLocation: 'Stand 18',
        items: [
          { id: 'c1', category: 'AVSEC', text: 'Przeprowadzono kontrolę bezpieczeństwa schowków nad głowami (Overhead Bins) i kieszeni foteli' },
          { id: 'c2', category: 'BHP', text: 'Obecność i plombowanie kamizelek ratunkowych pod fotelami pasażerskimi (wyrywkowa próba 10 rzędów)' },
          { id: 'c3', category: 'S2 — Seiton', text: 'Karty bezpieczeństwa (Safety Cards) zgodne z typem statku powietrznego i kompletne w kieszeniach' },
          { id: 'c4', category: 'S3 — Seiso', text: 'Czystość stref Galley (przód/tył), zablokowane zamki wózków cateringowych (Trolley Latches Engaged)' },
          { id: 'c5', category: 'BHP', text: 'Toalety (Lavatories): sprawność spłukiwania, uzupełnione środki higieniczne, czysty kosz z klapą przeciwpożarową' },
          { id: 'c6', category: 'FOD', text: 'Podłoga w przejściu głównym i przy progach drzwi L1/L2 wolna od drobnych elementów FOD i płynów' },
          { id: 'c7', category: 'BHP', text: 'Pasy bezpieczeństwa ułożone krzyżowo na fotelach, brak uszkodzeń klamer i tapicerki' }
        ]
      },
      {
        id: 'tpl-cargo-uld',
        zoneId: 'cargo',
        quickCard: false,
        is5S: false,
        auditType: 'bhp',
        code: 'CHK-CRG-05',
        name: 'Kontrola ULD i Magazynu DGR',
        shortDesc: 'Zdatność kontenerów i palet ULD, separacja materiałów niebezpiecznych IATA DGR.',
        durationMin: 18,
        defaultLocation: 'Terminal Cargo — Sektor DGR',
        items: [
          { id: 'cg1', category: 'OPS', text: 'Kontenery i palety ULD (AKE/PMC) wolne od pęknięć płyty bazowej, sprawność zamków i siatek zabezpieczających' },
          { id: 'cg2', category: 'BHP', text: 'Przesyłki Dangerous Goods (IATA DGR) oznakowane właściwymi etykietami klas zagrożenia i odseparowane zgodnie z tabelą 9.3.A' },
          { id: 'cg3', category: 'FOD', text: 'Strefa doków rozładunkowych i rolek transportowych Ball Mat wolna od odłamków drewna z palet i taśm spinających' },
          { id: 'cg4', category: 'AVSEC', text: 'Plomby bezpieczeństwa i status SPX/SCO zweryfikowane w dokumentacji e-AWB przed wydaniem na płytę' },
          { id: 'cg5', category: 'BHP', text: 'Dostępność zestawu awaryjnego DGR Spill Kit oraz drożność prysznica bezpieczeństwa' },
          { id: 'cg6', category: 'S2 — Seiton', text: 'Wózki Dolly zaparkowane w wyznaczonych polach odkładczych z zablokowanymi obrotnicami' }
        ]
      },
      {
        id: 'tpl-lean-5s-master',
        zoneId: 'bhs',
        quickCard: true,
        is5S: true,
        auditType: 'lean5s',
        code: 'LEAN-5S-25',
        name: 'Audyt Lean / 5S — Pełny Standard 5×5 (GDN)',
        shortDesc: 'Uniwersalny standard 5S (25 pytań — po 5 na Seiri, Seiton, Seiso, Seiketsu, Shitsuke) dla stref GDN.',
        durationMin: 22,
        defaultLocation: 'Sortownia BHS / Zaplecze Operacyjne GDN',
        items: [
          { id: 'l5s-1', category: 'S1 — Seiri', text: 'Czy na stanowisku brak jest zbędnych przedmiotów, opakowań i materiałów nieużywanych na bieżącej zmianie?' },
          { id: 'l5s-2', category: 'S1 — Seiri', text: 'Czy nieużywany lub uszkodzony sprzęt oraz narzędzia zostały usunięte ze strefy operacyjnej?' },
          { id: 'l5s-3', category: 'S1 — Seiri', text: 'Czy tablice i segregatory zawierają wyłącznie aktualne dokumenty i wycofano przestarzałe instrukcje?' },
          { id: 'l5s-4', category: 'S1 — Seiri', text: 'Czy stosowane są oznaczenia „czerwonej kartki” (Red Tag) oraz wyznaczona strefa kwarantanny?' },
          { id: 'l5s-5', category: 'S1 — Seiri', text: 'Czy ciągi piesze, przejścia robocze i przestrzeń pod blatami są wolne od zbędnego składowania?' },
          { id: 'l5s-6', category: 'S2 — Seiton', text: 'Czy wszystkie narzędzia, wózki i urządzenia mają jasno wyznaczone i podpisane miejsca odkładcze?' },
          { id: 'l5s-7', category: 'S2 — Seiton', text: 'Czy linie na podłodze (strefy odkładcze, ciągi komunikacyjne, BHP) są kompletne i dobrze widoczne?' },
          { id: 'l5s-8', category: 'S2 — Seiton', text: 'Czy tablice cieni (Shadow Boards) lub wkłady piankowe wskazują natychmiast brakujący element?' },
          { id: 'l5s-9', category: 'S2 — Seiton', text: 'Czy etykiety regałów, szaf i gniazd zasilania umożliwiają jednoznaczną identyfikację lokalizacji?' },
          { id: 'l5s-10', category: 'S2 — Seiton', text: 'Czy najczęściej używane wyposażenie jest ergonomicznie dostępne w zasięgu ręki (< 30 sek.)?' },
          { id: 'l5s-11', category: 'S3 — Seiso', text: 'Czy blaty, stanowiska pracy i podłoga są czyste, suche oraz wolne od pyłu i odpadów?' },
          { id: 'l5s-12', category: 'S3 — Seiso', text: 'Czy maszyny, taśmociągi, skanery i wózki są czyste i regularnie przeglądane pod kątem usterek?' },
          { id: 'l5s-13', category: 'S3 — Seiso', text: 'Czy wyeliminowano wycieki oleju, płynów hydraulicznych, smarów i zidentyfikowano źródła zabrudzeń?' },
          { id: 'l5s-14', category: 'S3 — Seiso', text: 'Czy sprzęt do sprzątania znajduje się w oznaczonym punkcie 5S i jest kompletny oraz czysty?' },
          { id: 'l5s-15', category: 'S3 — Seiso', text: 'Czy harmonogramy utrzymania czystości są wypełniane na bieżąco przez każdą zmianę?' },
          { id: 'l5s-16', category: 'S4 — Seiketsu', text: 'Czy na stanowiskach znajdują się aktualne, czytelne instrukcje wizualne (One-Point Lessons) i zdjęcia wzorca 5S?' },
          { id: 'l5s-17', category: 'S4 — Seiketsu', text: 'Czy obowiązujące procedury operacyjne (SOP) są dostępne dla operatorów w miejscu pracy?' },
          { id: 'l5s-18', category: 'S4 — Seiketsu', text: 'Czy wdrożono wizualne wskaźniki poziomów min/max dla materiałów eksploatacyjnych i kuwet?' },
          { id: 'l5s-19', category: 'S4 — Seiketsu', text: 'Czy standardowe listy kontrolne przekazania zmiany są kompletne i podpisane?' },
          { id: 'l5s-20', category: 'S4 — Seiketsu', text: 'Czy standard 5S (oznakowanie, kolorystyka, porządek) jest spójny pomiędzy zmianami A, B i C?' },
          { id: 'l5s-21', category: 'S5 — Shitsuke', text: 'Czy zespół konsekwentnie przestrzega zasad 5S w trakcie szczytu operacyjnego bez przypomnień przełożonych?' },
          { id: 'l5s-22', category: 'S5 — Shitsuke', text: 'Czy regularne samoaudyty działowe 5S odbywają się terminowo zgodnie z kalendarzem GDN?' },
          { id: 'l5s-23', category: 'S5 — Shitsuke', text: 'Czy pracownicy aktywnie zgłaszają pomysły Kaizen i drobne usprawnienia ergonomiczne?' },
          { id: 'l5s-24', category: 'S5 — Shitsuke', text: 'Czy nowi i tymczasowi pracownicy przechodzą udokumentowany instruktaż standardu 5S przed dopuszczeniem?' },
          { id: 'l5s-25', category: 'S5 — Shitsuke', text: 'Czy odchylenia z poprzednich audytów są zamykane w terminie z dowodem fotograficznym „Po” (brak recydywy)?' }
        ]
      },
      {
        id: 'tpl-gdn-iso',
        zoneId: 'landside',
        quickCard: false,
        is5S: false,
        auditType: 'iso',
        code: 'ISO-9001-GDN',
        name: 'Audyt Jakości ISO 9001 & Dokumentacji GDN',
        shortDesc: 'Nadzór nad dokumentacją systemową, rejestrem CAPA, kalibracją i obsługą pasażera wg ISO 9001.',
        durationMin: 15,
        defaultLocation: 'Terminal T2 • Biuro Operacyjne & Landside',
        items: [
          { id: 'iso-1', category: 'OPS', text: 'Dostępność wyłącznie aktualnych rewizji procedur QMS / EASA ADR na stanowiskach operacyjnych' },
          { id: 'iso-2', category: 'OPS', text: 'Kompletność zapisów operacyjnych i dzienników przekazania zmian w obszarze' },
          { id: 'iso-3', category: 'S4 — Seiketsu', text: 'Ważne świadectwa wzorcowania / kalibracji urządzeń pomiarowych (wagi bagażowe, mierniki)' },
          { id: 'iso-4', category: 'OPS', text: 'Skuteczność analizy przyczyn źródłowych (RCA) i zamykania niezgodności w rejestrze CAPA' },
          { id: 'iso-5', category: 'S5 — Shitsuke', text: 'Aktualne uprawnienia, szkolenia okresowe i matryca kompetencji personelu na zmianie' },
          { id: 'iso-6', category: 'OPS', text: 'Monitorowanie satysfakcji pasażerów i terminowość odpowiedzi na zgłoszenia reklamacyjne' },
          { id: 'iso-7', category: 'S2 — Seiton', text: 'Jednoznaczna identyfikowalność sprzętu wycofanego z eksploatacji (status „Niezdatny”)' },
          { id: 'iso-8', category: 'S5 — Shitsuke', text: 'Realizacja celów jakościowych działu oraz przeglądy KPI z kierownictwem Portu' }
        ]
      },
      {
        id: 'tpl-gdn-bhp',
        zoneId: 'bhs',
        quickCard: false,
        is5S: false,
        auditType: 'bhp',
        code: 'BHP-EHS-GDN',
        name: 'Audyt BHP / EHS & Ppoż. Strefy Operacyjnej',
        shortDesc: 'Kontrola środków ochrony indywidualnej (ŚOI), apteczek, gaśnic, kart SDS i dróg ewakuacyjnych.',
        durationMin: 14,
        defaultLocation: 'Strefa Operacyjna BHS / Zaplecze T2',
        items: [
          { id: 'bhp-1', category: 'BHP', text: 'Stosowanie wymaganych ŚOI (kamizelki odblaskowe, obuwie S3, ochronniki słuchu) przez 100% załogi' },
          { id: 'bhp-2', category: 'BHP', text: 'Drogi ewakuacyjne i wyjścia awakuacyjne w pełni drożne, oznakowane i niezablokowane ładunkiem' },
          { id: 'bhp-3', category: 'BHP', text: 'Gaśnice, hydranty i wyłączniki przeciwpożarowe dostępne z aktualnymi przeglądami UDT/ppoż.' },
          { id: 'bhp-4', category: 'BHP', text: 'Apteczki pierwszej pomocy i punkty przemywania oczu kompletne oraz terminowo kontrolowane' },
          { id: 'bhp-5', category: 'BHP', text: 'Substancje chemiczne przechowywane w atestowanych pojemnikach z aktualnymi kartami SDS' },
          { id: 'bhp-6', category: 'BHP', text: 'Sprawność osłon części ruchomych, wyłączników E-STOP i blokad bezpieczeństwa na urządzeniach' },
          { id: 'bhp-7', category: 'S2 — Seiton', text: 'Czytelne wyznaczenie ciągów pieszych oddzielonych od ruchu wózków widłowych i ciągników' },
          { id: 'bhp-8', category: 'BHP', text: 'Aktualne instrukcje stanowiskowe BHP oraz potwierdzone szkolenia okresowe pracowników' }
        ]
      }
    ];
  }

  function createSimulatedEvidencePhoto(title, locationText, category, mode = 'before') {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 400;
      const ctx = canvas.getContext('2d');

      const isAfter = mode === 'after';
      const bg = ctx.createLinearGradient(0, 0, 0, 400);
      bg.addColorStop(0, isAfter ? '#ECFDF5' : '#0F172A');
      bg.addColorStop(0.38, isAfter ? '#D1FAE5' : '#1E293B');
      bg.addColorStop(0.39, isAfter ? '#E2E8F0' : '#64748B');
      bg.addColorStop(1, isAfter ? '#F8FAFC' : '#475569');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 640, 400);

      ctx.strokeStyle = isAfter ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      for (let x = 40; x < 640; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 155);
        ctx.lineTo(x - 60, 400);
        ctx.stroke();
      }

      ctx.strokeStyle = isAfter ? '#16A34A' : '#60A5FA';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, 292);
      ctx.lineTo(640, 268);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(225, 148, 190, 108);
      ctx.fillStyle = isAfter ? '#15803D' : '#0F172A';
      ctx.fillRect(225, 148, 190, 28);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillText(category || 'GDN OPS', 238, 166);

      ctx.fillStyle = isAfter ? '#DCFCE7' : '#DC2626';
      ctx.fillRect(242, 190, 156, 26);
      ctx.fillStyle = isAfter ? '#15803D' : '#FFFFFF';
      ctx.font = 'bold 11px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(isAfter ? 'ZWERYFIKOWANO • PO' : 'DO POPRAWY • PRZED', 252, 207);

      ctx.strokeStyle = isAfter ? '#16A34A' : '#EF4444';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(320, 202, 86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, 640, 42);
      ctx.fillStyle = '#60A5FA';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' Z';
      ctx.fillText(`GDN FLYAU CAM • ${locationText || 'TERMINAL T2'}`, 16, 26);
      ctx.fillStyle = '#E2E8F0';
      ctx.textAlign = 'right';
      ctx.fillText(nowStr, 624, 26);
      ctx.textAlign = 'left';

      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fillRect(0, 344, 640, 56);
      ctx.fillStyle = isAfter ? '#86EFAC' : '#93C5FD';
      ctx.font = 'bold 11px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(isAfter ? 'DOWÓD NAPRAWY (PROOF OF FIX — PO):' : 'DOWÓD WIZUALNY (GDN — PRZED):', 16, 365);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '12px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(String(title || 'Obserwacja terenowa').slice(0, 72), 16, 385);

      return canvas.toDataURL('image/jpeg', 0.86);
    } catch (e) {
      return '';
    }
  }

  function createDemoSignature(nameText, variant) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 360;
      canvas.height = 110;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      if (variant === 1) {
        ctx.moveTo(35, 75);
        ctx.bezierCurveTo(55, 22, 78, 25, 86, 68);
        ctx.bezierCurveTo(95, 42, 118, 38, 128, 66);
        ctx.bezierCurveTo(148, 45, 195, 50, 265, 58);
        ctx.moveTo(52, 82);
        ctx.quadraticCurveTo(155, 70, 290, 74);
      } else {
        ctx.moveTo(42, 68);
        ctx.bezierCurveTo(60, 18, 102, 28, 94, 72);
        ctx.bezierCurveTo(115, 46, 145, 48, 168, 65);
        ctx.quadraticCurveTo(215, 52, 280, 62);
        ctx.moveTo(70, 80);
        ctx.lineTo(255, 76);
      }
      ctx.stroke();

      ctx.font = 'italic 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#64748B';
      ctx.fillText(nameText, 44, 98);
      return canvas.toDataURL('image/png');
    } catch (e) {
      return '';
    }
  }

  function shiftDateISO(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function shiftDateTimeISO(daysOffset, hours, minutes) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    d.setHours(hours, minutes, 0, 0);
    return d.toISOString();
  }

  function buildSeedData() {
    const zones = getDefaultZones();
    const templates = getDefaultTemplates();

    const sigKowalski = createDemoSignature('J. Kowalski — Audytor Wiodący', 1);
    const sigNowak = createDemoSignature('A. Nowak — Lean Auditor', 2);
    const sigZielinska = createDemoSignature('P. Zielińska — AVSEC', 2);
    const sigMgrSec = createDemoSignature('M. Kowalczyk — SOL Security', 1);
    const sigMgrGates = createDemoSignature('M. Szymańska — Term T2', 2);
    const sigMgrBhs = createDemoSignature('T. Zieliński — Sortownia BHS', 1);
    const sigMgrLand = createDemoSignature('A. Wiśniewska — Landside T2', 2);
    const sigMgrKF = createDemoSignature('Ł. Kamiński — Forecourt', 1);

    const photoGateTapeBefore = createSimulatedEvidencePhoto('Brak kompletnych słupków taśmowych Priority przy Gate A4 (powtarzalny zator)', 'GATE A4 • NON-SCHENGEN', 'S2 — Seiton', 'before');
    const photoGateTapeAfter = createSimulatedEvidencePhoto('Zamontowano nowe słupki taśmowe Priority/General Boarding przy Gate A4', 'GATE A4 • NON-SCHENGEN', 'S2 — Seiton', 'after');
    const photoBhsPalletBefore = createSimulatedEvidencePhoto('Zablokowane wyjście ewakuacyjne EW-3 w sortowni BHS przez puste palety ULD', 'SORTOWNIA BHS • SEKTOR B', 'BHP', 'before');
    const photoSecSignBefore = createSimulatedEvidencePhoto('Zasłonięty stojakiem znak ścieżki Family Lane przed linią 2 Security Check', 'SECURITY CHECK • LINIA 2', 'S2 — Seiton', 'before');
    const photoKFSignage = createSimulatedEvidencePhoto('Zbyt gęsty tekst regulaminu — brak szybkiej czytelności MAX 10 MIN | 500 PLN', 'KISS & FLY • T2', 'S2 — Seiton', 'before');

    const kfTemplate = templates.find((t) => t.id === 'tpl-5s-lean-kissfly');
    const kfAuditItems = kfTemplate.items.map((it) => {
      if (it.id === 'kf-s2-2') {
        return {
          ...it,
          status: 'fail',
          priority: 'high',
          note: 'Krytyczna informacja o limicie 10 minut i opłacie 500 PLN jest umieszczona drobnym drukiem na gęstej tablicy regulaminowej.',
          remediation: 'Wdrożyć uproszczone tablice High-Impact: „MAX 10 MIN | OPŁATA 500 PLN” (odczyt < 2 sek.) i przenieść regulamin na wyjazd.',
          photos: [photoKFSignage]
        };
      }
      if (it.id === 'kf-s2-4') {
        return {
          ...it,
          status: 'fail',
          priority: 'high',
          note: 'Zbyt mała liczba wyznaczonych zatok zwrotu wózków bagażowych na forecourt T2.',
          remediation: 'Dodać 2 zatoki Cart Return Hubs oraz kontrastowe linie Nudge Markings na chodniku.',
          photos: []
        };
      }
      if (it.id === 'kf-s5-1') {
        return {
          ...it,
          status: 'fail',
          priority: 'normal',
          note: 'Brak cyfrowego harmonogramu cyklicznych audytów 5S.',
          remediation: 'Aktywować cotygodniowy cykl audytów w kalendarzu FlyAu GDN.',
          photos: []
        };
      }
      if (it.id === 'kf-s5-3') {
        return {
          ...it,
          status: 'fail',
          priority: 'normal',
          note: 'Brak kanału zgłaszania usprawnień Kaizen przez kody QR.',
          remediation: 'Rozmieścić naklejki QR do szybkich zgłoszeń w pomieszczeniach obsługi.',
          photos: []
        };
      }
      return {
        ...it,
        status: 'ok',
        priority: 'normal',
        note: 'Standard 5S w pełni zachowany.',
        remediation: '',
        photos: []
      };
    });

    const secTpl = templates.find((t) => t.id === 'tpl-gdn-security');
    const secItems = secTpl.items.map((it) =>
      it.id === 'sec-2'
        ? {
            ...it,
            status: 'fail',
            priority: 'high',
            note: 'Znak kierunkowy ścieżki Family Lane / Fast Track częściowo zasłonięty stojakiem informacyjnym przed linią 2.',
            remediation: 'Przesunąć stojak mobilny o 2 m w prawo i podwiesić kaseton kierunkowy Family Lane nad strefą wejścia.',
            photos: [photoSecSignBefore]
          }
        : { ...it, status: 'ok', note: 'Zweryfikowano na zmianie — zgodne z normą AVSEC.', remediation: '', priority: 'normal', photos: [] }
    );

    const gatesTpl = templates.find((t) => t.id === 'tpl-gate-boarding');
    const gatesItemsCurrent = gatesTpl.items.map((it) =>
      it.id === 'g3'
        ? {
            ...it,
            status: 'fail',
            priority: 'high',
            note: 'Słupki taśmowe Priority przy Gate A4 niekompletne podczas szczytu Non-Schengen (powtarzający się brak taśmy z poprzedniego tygodnia).',
            remediation: 'Uzupełnić komplet 6 słupków taśmowych przy bramce A4 i oznaczyć punkt składowania po boardingu.',
            photos: [photoGateTapeBefore]
          }
        : { ...it, status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] }
    );
    const gatesItemsPrev = gatesTpl.items.map((it) =>
      it.id === 'g3'
        ? {
            ...it,
            status: 'fail',
            priority: 'high',
            note: 'Brak dwóch słupków kolejkowych Priority w strefie Gate A4 przed odprawą rejsu do Londynu.',
            remediation: 'Pobrać zapasowe słupki taśmowe ze strefy wsparcia T2.',
            photos: []
          }
        : { ...it, status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] }
    );

    const bhsTpl = templates.find((t) => t.id === 'tpl-gdn-bhs');
    const bhsItemsCurrent = bhsTpl.items.map((it) => {
      if (it.id === 'bhs-7') {
        return {
          ...it,
          status: 'fail',
          priority: 'critical',
          note: 'Wyjście ewakuacyjne EW-3 w hali sortowni BHS częściowo zablokowane przez stos pustych palet ULD.',
          remediation: 'Natychmiast usunąć palety ze światła drzwi ewakuacyjnych EW-3 oraz namalować żółto-czarną strefę zakazu składowania.',
          photos: [photoBhsPalletBefore]
        };
      }
      if (it.id === 'bhs-4') {
        return {
          ...it,
          status: 'fail',
          priority: 'high',
          note: 'Nagromadzenie zerwanych przywieszek bagażowych i folii pod rolkami przenośnika karuzeli 2 (powtarza się po fali porannej).',
          remediation: 'Wprowadzić obowiązkowy 5-minutowy obchód 5S po szczycie 09:00 i ustawić kosz na odpady przy stanowisku S2.',
          photos: []
        };
      }
      return { ...it, status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] };
    });
    const bhsItemsPrev = bhsTpl.items.map((it) =>
      it.id === 'bhs-4'
        ? {
            ...it,
            status: 'fail',
            priority: 'high',
            note: 'Folia stretch i przywieszki blokujące czujnik fotokomórki na linii 2 sortowni BHS.',
            remediation: 'Oczyścić czujniki i opróżnić rynny przelewowe.',
            photos: []
          }
        : { ...it, status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] }
    );

    const landTpl = templates.find((t) => t.id === 'tpl-gdn-landside');
    const landItems = landTpl.items.map((it) =>
      it.id === 'lnd-1'
        ? { ...it, status: 'ok', note: 'Posadzka i przeszklenia terminala w wysokim standardzie.', remediation: '', priority: 'normal', photos: [] }
        : { ...it, status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] }
    );

    const audits = [
      {
        id: 'GDN-AUD-2026-0920',
        templateId: 'tpl-gdn-security',
        templateName: 'Audyt Security Check — Przepustowość i AVSEC',
        is5S: false,
        auditType: 'avsec',
        zoneId: 'security',
        location: 'Security Check • Linia 2 (Terminal T2)',
        flightReg: 'GDN T2 • PEAK 09:00',
        auditor: 'Jan Kowalski (Audytor Wiodący)',
        auditorDepartment: 'Kontrola Bezpieczeństwa (Security)',
        receiver: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        executiveNote: 'Przepustowość kontroli bezpieczeństwa na wysokim poziomie (88% zgodności, kolejka < 7 min). Wymagana korekta widoczności oznaczenia Family Lane przy linii 2.',
        completedAt: shiftDateTimeISO(0, 9, 45),
        score: 88,
        counts: { ok: 7, fail: 1, na: 0 },
        items: secItems,
        auditorSignature: sigKowalski,
        receiverSignature: sigMgrSec
      },
      {
        id: 'GDN-AUD-2026-0919',
        templateId: 'tpl-gate-boarding',
        templateName: 'Audyt Bramki Odlotów (Gates A1–A12 / Non-Schengen)',
        is5S: false,
        auditType: 'ops',
        zoneId: 'gates',
        location: 'Gate A4 • Pirs Non-Schengen',
        flightReg: 'FR4102 / SP-RSM',
        auditor: 'P. Zielińska (Audytor Działowy)',
        auditorDepartment: 'Operacje Terminalowe',
        receiver: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        executiveNote: 'Bramka A4 gotowa technicznie i AVSEC, ale po raz kolejny wykryto brak kompletu słupków taśmowych Priority — zidentyfikowano problem powtarzalny.',
        completedAt: shiftDateTimeISO(0, 8, 20),
        score: 86,
        counts: { ok: 6, fail: 1, na: 0 },
        items: gatesItemsCurrent,
        auditorSignature: sigZielinska,
        receiverSignature: sigMgrGates
      },
      {
        id: 'GDN-AUD-2026-0918',
        templateId: 'tpl-gdn-bhs',
        templateName: 'Audyt 5S & BHP — Sortownia Bagażowa (BHS)',
        is5S: true,
        auditType: 'lean5s',
        zoneId: 'bhs',
        location: 'Sortownia BHS • Karuzela 2',
        flightReg: 'BHS • SEKTOR B',
        auditor: 'Jan Kowalski (Audytor Wiodący)',
        auditorDepartment: 'Obsługa Bagażowa (BHS)',
        receiver: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        executiveNote: 'Wykryto zablokowane wyjście ewakuacyjne EW-3 paletami ULD (priorytet krytyczny) oraz nawracające zabrudzenia przywieszkami na linii 2.',
        completedAt: shiftDateTimeISO(-1, 13, 10),
        score: 80,
        counts: { ok: 8, fail: 2, na: 0 },
        items: bhsItemsCurrent,
        auditorSignature: sigKowalski,
        receiverSignature: sigMgrBhs
      },
      {
        id: 'GDN-AUD-2026-0917',
        templateId: 'tpl-gdn-landside',
        templateName: 'Audyt Terminalu i Dostępności PRM (Landside)',
        is5S: false,
        auditType: 'iso',
        zoneId: 'landside',
        location: 'Hala Główna T2 • Strefa Landside',
        flightReg: 'LANDSIDE T2 • PRM',
        auditor: 'Anna Nowak (Audytor Działowy)',
        auditorDepartment: 'Jakość i ISO',
        receiver: 'A. Wiśniewska — Kierownik Terminalu Pasażerskiego T2',
        executiveNote: 'Wzrost jakości przestrzeni Landside do 100%: wszystkie windy PRM, tablice Braille’a i wyjścia ewakuacyjne całkowicie drożne.',
        completedAt: shiftDateTimeISO(-1, 10, 30),
        score: 100,
        counts: { ok: 8, fail: 0, na: 0 },
        items: landItems,
        auditorSignature: sigNowak,
        receiverSignature: sigMgrLand
      },
      {
        id: 'GDN-AUD-2026-0915',
        templateId: 'tpl-5s-lean-kissfly',
        templateName: 'Audyt 5S LEAN — Strefa Kiss & Fly',
        is5S: true,
        auditType: 'lean5s',
        zoneId: 'kissfly',
        location: 'Kiss & Fly Zone — Terminal Forecourt GDN',
        flightReg: 'LANDSIDE • T2 FORECOURT',
        auditor: 'Anna Nowak (Audytor Działowy)',
        auditorDepartment: 'Lean & Ciągłe Doskonalenie',
        receiver: 'Ł. Kamiński — Kierownik Strefy Forecourt & Parkingów',
        executiveNote: 'Wynik 5S Lean: 21/25 (84%). Filary S1, S3, S4 bez uwag; w S2 i S5 zaplanowano uproszczenie znaków 10 min / 500 PLN oraz zatoki wózków.',
        completedAt: shiftDateTimeISO(-2, 11, 15),
        score: 84,
        counts: { ok: 21, fail: 4, na: 0 },
        items: kfAuditItems,
        auditorSignature: sigNowak,
        receiverSignature: sigMgrKF
      },
      {
        id: 'GDN-AUD-2026-0912',
        templateId: 'tpl-gate-boarding',
        templateName: 'Audyt Bramki Odlotów (Gates A1–A12 / Non-Schengen)',
        is5S: false,
        auditType: 'ops',
        zoneId: 'gates',
        location: 'Gate A4 • Pirs Non-Schengen',
        flightReg: 'W61605 / HA-LYG',
        auditor: 'P. Zielińska (Audytor Działowy)',
        auditorDepartment: 'Operacje Terminalowe',
        receiver: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        executiveNote: 'Poprzednia kontrola bramki A4 — wykryto brak słupków Priority przed odlotem.',
        completedAt: shiftDateTimeISO(-6, 15, 0),
        score: 86,
        counts: { ok: 6, fail: 1, na: 0 },
        items: gatesItemsPrev,
        auditorSignature: sigZielinska,
        receiverSignature: sigMgrGates
      },
      {
        id: 'GDN-AUD-2026-0911',
        templateId: 'tpl-gdn-bhs',
        templateName: 'Audyt 5S & BHP — Sortownia Bagażowa (BHS)',
        is5S: true,
        auditType: 'bhp',
        zoneId: 'bhs',
        location: 'Sortownia BHS • Karuzela 2',
        flightReg: 'BHS • SEKTOR B',
        auditor: 'Jan Kowalski (Audytor Wiodący)',
        auditorDepartment: 'BHP / EHS',
        receiver: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        executiveNote: 'Wcześniejszy przegląd 5S BHS — zabrudzenia foliami przy fotokomórce linii 2.',
        completedAt: shiftDateTimeISO(-7, 14, 15),
        score: 90,
        counts: { ok: 9, fail: 1, na: 0 },
        items: bhsItemsPrev,
        auditorSignature: sigKowalski,
        receiverSignature: sigMgrBhs
      }
    ];

    const scheduled = [
      {
        id: 'SCH-200',
        zoneId: 'kissfly',
        deptId: 'lean',
        templateId: 'tpl-5s-lean-kissfly',
        templateName: 'Audyt 5S LEAN — Strefa Kiss & Fly',
        title: 'AUDYT LEAN STREFY KISS & FLY',
        date: shiftDateISO(0),
        time: '09:00',
        endTime: '10:30',
        location: 'Kiss & Fly • Podjazd Terminalu T2',
        auditor: 'A. Nowak (Lean & Safety Manager)',
        recurrence: 'weekly',
        seriesId: 'SER-GDN-KF',
        status: 'planned'
      },
      {
        id: 'SCH-201',
        zoneId: 'security',
        deptId: 'quality',
        templateId: 'tpl-gdn-iso',
        templateName: 'Audyt Jakości ISO 9001 & SLA — Security Check',
        title: 'AUDYT JAKOŚCI — SECURITY CHECK',
        date: shiftDateISO(0),
        time: '13:30',
        endTime: '14:45',
        location: 'Security Check • Linia 2 (Fast Track)',
        auditor: 'J. Kowalski (Audytor Wiodący)',
        recurrence: 'daily',
        seriesId: 'SER-GDN-SEC',
        status: 'planned'
      },
      {
        id: 'SCH-202',
        zoneId: 'gates',
        deptId: 'ops',
        templateId: 'tpl-gate-boarding',
        templateName: 'Audyt Bramki Odlotów (Gates A1–A12 / Non-Schengen)',
        title: 'AUDYT OPERACYJNY — GATES A1–A12',
        date: shiftDateISO(1),
        time: '08:15',
        endTime: '09:30',
        location: 'Gate A4–A6 (Pirs Non-Schengen)',
        auditor: 'P. Zielińska (AVSEC Quality Lead)',
        recurrence: 'daily',
        seriesId: 'SER-GDN-GATE',
        status: 'planned'
      },
      {
        id: 'SCH-203',
        zoneId: 'bhs',
        deptId: 'bhp',
        templateId: 'tpl-gdn-bhp',
        templateName: 'Audyt BHP / EHS & Ppoż. — Sortownia BHS',
        title: 'AUDYT BHP/EHS — SORTOWNIA BHS',
        date: shiftDateISO(1),
        time: '11:00',
        endTime: '12:30',
        location: 'Sortownia BHS • Wyjście EW-3 i Sektor B',
        auditor: 'J. Kowalski (Audytor Wiodący)',
        recurrence: 'weekly',
        seriesId: 'SER-GDN-BHS',
        status: 'planned'
      },
      {
        id: 'SCH-204',
        zoneId: 'landside',
        deptId: 'quality',
        templateId: 'tpl-gdn-landside',
        templateName: 'Audyt Jakości & PRM — Terminal Landside',
        title: 'AUDYT JAKOŚCI — TERMINAL LANDSIDE',
        date: shiftDateISO(2),
        time: '10:00',
        endTime: '11:15',
        location: 'Hala Główna T2 • Check-in & Punkt PRM',
        auditor: 'A. Nowak (Lean & Safety Manager)',
        recurrence: 'weekly',
        seriesId: 'SER-GDN-LAND',
        status: 'planned'
      },
      {
        id: 'SCH-205',
        zoneId: 'bhs',
        deptId: 'lean',
        templateId: 'tpl-gdn-bhs',
        templateName: 'Audyt Lean 5S — Sortownia Bagażowa (BHS)',
        title: 'AUDYT LEAN 5S — SORTOWNIA BHS',
        date: shiftDateISO(3),
        time: '14:00',
        endTime: '15:30',
        location: 'Sortownia BHS • Karuzela 2 i Strefa Wózków',
        auditor: 'T. Lewandowski (5S & MRO Quality)',
        recurrence: 'weekly',
        seriesId: 'SER-GDN-BHS5S',
        status: 'planned'
      },
      {
        id: 'SCH-206',
        zoneId: 'security',
        deptId: 'ops',
        templateId: 'tpl-gdn-security',
        templateName: 'Audyt Operacyjny & AVSEC — Security Check',
        title: 'AUDYT OPERACYJNY — SECURITY CHECK',
        date: shiftDateISO(4),
        time: '09:30',
        endTime: '11:00',
        location: 'Security Check • Linie 1–4 i Kolejki PAX',
        auditor: 'P. Zielińska (AVSEC Quality Lead)',
        recurrence: 'weekly',
        seriesId: 'SER-GDN-SECOPS',
        status: 'planned'
      }
    ];

    const capa = [
      {
        id: 'CAPA-GDN-100',
        zoneId: 'kissfly',
        deptId: 'lean',
        weightPct: 12,
        category: 'S2 — Seiton',
        priority: 'high',
        title: 'Brak odnowionych linii poziomych na pasie postoju Kiss & Fly',
        remediation: 'Odmalować pasy drop-off oraz linie przerywane wyjazdu farbą chemoutwardzalną na całym podjeździe T2.',
        owner: 'Ł. Kamiński — Kierownik Strefy Forecourt',
        location: 'Kiss & Fly • Pasy postoju krótkiego',
        dueDate: shiftDateISO(3),
        auditRef: 'GDN-AUD-2026-0915',
        status: 'open',
        beforePhoto: photoKFSignage,
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-105',
        zoneId: 'kissfly',
        deptId: 'lean',
        weightPct: 12,
        category: 'S2 — Seiton',
        priority: 'high',
        title: 'Brak kontrastowej tablicy informacyjnej o limicie 10 min („MAX 10 MIN | 500 PLN”)',
        remediation: 'Zamontować 2 piktogramowe tablice High-Impact na wysokości wzroku kierowcy przed wjazdem do zatoki.',
        owner: 'Ł. Kamiński — Kierownik Strefy Forecourt',
        location: 'Kiss & Fly • Wjazd przed Terminal T2',
        dueDate: shiftDateISO(4),
        auditRef: 'GDN-AUD-2026-0915',
        status: 'open',
        beforePhoto: photoKFSignage,
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-106',
        zoneId: 'kissfly',
        deptId: 'quality',
        weightPct: 10,
        category: 'Jakość & PRM',
        priority: 'medium',
        title: 'Niekompletne oznakowanie strefy PRM i słupka przywoławczego przy podjeździe',
        remediation: 'Uzupełnić naklejkę PRM oraz przetestować przycisk interkomu asysty osób z niepełnosprawnościami.',
        owner: 'Ł. Kamiński — Kierownik Strefy Forecourt',
        location: 'Kiss & Fly • Sektor PRM',
        dueDate: shiftDateISO(5),
        auditRef: 'GDN-AUD-2026-0915',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-107',
        zoneId: 'kissfly',
        deptId: 'bhp',
        weightPct: 11,
        category: 'BHP / EHS',
        priority: 'high',
        title: 'Uszkodzony słupek odblaskowy przy przejściu dla pieszych między zatokami Kiss & Fly',
        remediation: 'Wymienić słupek U-12a na elastyczny z odblaskiem i zabezpieczyć krawędź krawężnika.',
        owner: 'Ł. Kamiński — Kierownik Strefy Forecourt',
        location: 'Kiss & Fly • Przejście centralne T2',
        dueDate: shiftDateISO(2),
        auditRef: 'GDN-AUD-2026-0915',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-108',
        zoneId: 'kissfly',
        deptId: 'ops',
        weightPct: 8,
        category: 'Operacje',
        priority: 'medium',
        title: 'Brak płynnego bufora wyjazdowego przy szlabanie nr 2 w godzinach fali porannej',
        remediation: 'Skorygować czas otwarcia szlabanu i ustawić separator pasa wyjazdowego.',
        owner: 'Ł. Kamiński — Kierownik Strefy Forecourt',
        location: 'Kiss & Fly • Szlabany wyjazdowe',
        dueDate: shiftDateISO(6),
        auditRef: 'GDN-AUD-2026-0915',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-103',
        zoneId: 'security',
        deptId: 'lean',
        weightPct: 14,
        category: 'S2 — Seiton',
        priority: 'high',
        title: 'Zasłonięty kaseton i brak wyznaczonego pola stojaków Family Lane na Linii 2',
        remediation: 'Przesunąć stojak mobilny poza oś wejścia i zamontować podwieszany kaseton Family Lane.',
        owner: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        location: 'Security Check • Linia 2',
        dueDate: shiftDateISO(2),
        auditRef: 'GDN-AUD-2026-0920',
        status: 'open',
        beforePhoto: photoSecSignBefore,
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-109',
        zoneId: 'security',
        deptId: 'quality',
        weightPct: 16,
        category: 'SLA & Kolejki',
        priority: 'high',
        title: 'Przekroczony czas oczekiwania w kolejce Fast Track (>9 min) bez komunikatu na tablicy SLA',
        remediation: 'Wdrożyć automatyczny alert otwarcia dodatkowej linii RTG przy kolejce >18 PAX.',
        owner: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        location: 'Security Check • Fast Track',
        dueDate: shiftDateISO(1),
        auditRef: 'GDN-AUD-2026-0920',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-110',
        zoneId: 'security',
        deptId: 'bhp',
        weightPct: 7,
        category: 'BHP / EHS',
        priority: 'medium',
        title: 'Brak zapasowych mat antyzmęczeniowych na stanowisku rewizji manualnej nr 4',
        remediation: 'Dostarczyć ergonomiczną matę BHP na stanowisko nr 4 i wpisać kontrolę do checklisty zmianowej.',
        owner: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        location: 'Security Check • Stanowisko 4',
        dueDate: shiftDateISO(4),
        auditRef: 'GDN-AUD-2026-0920',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-111',
        zoneId: 'security',
        deptId: 'ops',
        weightPct: 9,
        category: 'AVSEC / Ops',
        priority: 'medium',
        title: 'Zbyt mały bufor zwrotu pustych kuwet z linii 3 blokujący pasażerów po kontroli',
        remediation: 'Zwiększyć częstotliwość odbioru wózków z kuwetami przez obsługę co 12 minut.',
        owner: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        location: 'Security Check • Linia 3 (wyjście)',
        dueDate: shiftDateISO(3),
        auditRef: 'GDN-AUD-2026-0920',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-101',
        zoneId: 'gates',
        deptId: 'lean',
        weightPct: 14,
        category: 'S2 — Seiton',
        priority: 'high',
        title: 'Brak oznaczeń postojowych słupków Priority przy bramce odlotów Gate A4 (zweryfikowane)',
        remediation: 'Dostarczyć 6 nowych słupków z taśmą Priority oraz wyznaczyć pole postojowe naklejkami.',
        owner: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        location: 'Gate A4 • Non-Schengen',
        dueDate: shiftDateISO(1),
        auditRef: 'GDN-AUD-2026-0919',
        status: 'verified',
        verifiedAt: shiftDateTimeISO(0, 10, 5),
        beforePhoto: photoGateTapeBefore,
        afterPhoto: photoGateTapeAfter
      },
      {
        id: 'CAPA-GDN-112',
        zoneId: 'gates',
        deptId: 'lean',
        weightPct: 16,
        category: 'S1 — Seiri',
        priority: 'medium',
        title: 'Nieaktualne naklejki przewoźników i brak cieniowanego miejsca na skanery przy Gate A5',
        remediation: 'Usunąć stare oznaczenia linii i nakleić wydzielone pola na 2 skanery boardingowe.',
        owner: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        location: 'Gate A5 • Pirs Schengen',
        dueDate: shiftDateISO(3),
        auditRef: 'GDN-AUD-2026-0919',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-113',
        zoneId: 'gates',
        deptId: 'quality',
        weightPct: 11,
        category: 'FIDS & Informacja',
        priority: 'medium',
        title: 'Słaby kontrast kierunkowskazu „Non-Schengen / Kontrola Paszportowa” przed Gate A8',
        remediation: 'Wymienić panel kierunkowy na wersję o podwyższonym kontraście z podświetleniem LED.',
        owner: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        location: 'Gates A8–A12 • Pirs Non-Schengen',
        dueDate: shiftDateISO(5),
        auditRef: 'GDN-AUD-2026-0919',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-114',
        zoneId: 'gates',
        deptId: 'bhp',
        weightPct: 6,
        category: 'BHP / EHS',
        priority: 'medium',
        title: 'Taśma antypoślizgowa na progu wejściowym rękawa PBB stanowiska Gate A3 (zweryfikowane)',
        remediation: 'Naklejono nowy pas taśmy kontrastowej żółto-czarnej na progu PBB zgodnie ze standardem BHP.',
        owner: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        location: 'Gate A3 • Rękaw PBB',
        dueDate: shiftDateISO(2),
        auditRef: 'GDN-AUD-2026-0919',
        status: 'verified',
        verifiedAt: shiftDateTimeISO(0, 9, 20),
        beforePhoto: photoGateTapeBefore,
        afterPhoto: photoGateTapeAfter
      },
      {
        id: 'CAPA-GDN-115',
        zoneId: 'gates',
        deptId: 'ops',
        weightPct: 9,
        category: 'Operacje Boarding',
        priority: 'medium',
        title: 'Opóźnione otwarcie drugiej bramki dla strefy Priority przy rejsach powyżej 180 PAX',
        remediation: 'Uruchamiać drugi czytnik 25 min przed STD zgodnie z procedurą T2-OPS.',
        owner: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        location: 'Gate A4 • Stanowisko Priority',
        dueDate: shiftDateISO(3),
        auditRef: 'GDN-AUD-2026-0919',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-104',
        zoneId: 'bhs',
        deptId: 'bhp',
        weightPct: 24,
        category: 'BHP',
        priority: 'critical',
        title: 'Zablokowane wyjście ewakuacyjne EW-3 paletami ULD i zastawiony przycisk E-STOP w BHS',
        remediation: 'Usunąć palety ze światła drzwi EW-3, odblokować E-STOP, namalować strefę wyłączoną oraz przeszkolić zmianę B.',
        owner: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        location: 'Sortownia BHS • Wyjście EW-3',
        dueDate: shiftDateISO(0),
        auditRef: 'GDN-AUD-2026-0918',
        status: 'open',
        beforePhoto: photoBhsPalletBefore,
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-102',
        zoneId: 'bhs',
        deptId: 'lean',
        weightPct: 18,
        category: 'S3 — Seiso',
        priority: 'high',
        title: 'Zalegające folie i zerwane przywieszki pod fotokomórką karuzeli 2 + wytarte linie ciągów',
        remediation: 'Wprowadzić 5-minutowy obchód 5S po fali porannej, ustawić kosz i odnowić linie żółte na posadzce.',
        owner: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        location: 'Sortownia BHS • Karuzela 2',
        dueDate: shiftDateISO(3),
        auditRef: 'GDN-AUD-2026-0918',
        status: 'open',
        beforePhoto: photoKFSignage,
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-116',
        zoneId: 'bhs',
        deptId: 'quality',
        weightPct: 12,
        category: 'Jakość SLA Bagaż',
        priority: 'medium',
        title: 'Brak aktualnego logu z testu czytników kodów kreskowych ATR na karuzeli 1',
        remediation: 'Uzupełnić rejestr kalibracji ATR z bieżącej zmiany i przypiąć na tablicy jakości.',
        owner: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        location: 'Sortownia BHS • Karuzela 1',
        dueDate: shiftDateISO(4),
        auditRef: 'GDN-AUD-2026-0918',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-117',
        zoneId: 'bhs',
        deptId: 'ops',
        weightPct: 15,
        category: 'Logistyka BHS',
        priority: 'high',
        title: 'Brak wydzielonych wolnych wózków bagażowych przy zejściu z pasa transferowego w sektorze B',
        remediation: 'Wyznaczyć stały bufor min. 4 pustych wózków przed każdą falą przylotów.',
        owner: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        location: 'Sortownia BHS • Sektor B',
        dueDate: shiftDateISO(2),
        auditRef: 'GDN-AUD-2026-0918',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-118',
        zoneId: 'landside',
        deptId: 'quality',
        weightPct: 13,
        category: 'Dostępność PRM',
        priority: 'medium',
        title: 'Brak dodatkowego piktogramu kierunkowego do punktu asysty PRM przy wejściu głównym T2',
        remediation: 'Zamontować podwieszany piktogram PRM nad wyspą check-in nr 1.',
        owner: 'A. Wiśniewska — Kierownik Terminalu Pasażerskiego T2',
        location: 'Terminal Landside • Wejście główne T2',
        dueDate: shiftDateISO(5),
        auditRef: 'GDN-AUD-2026-0917',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-119',
        zoneId: 'landside',
        deptId: 'lean',
        weightPct: 8,
        category: 'S3 — Seiso',
        priority: 'medium',
        title: 'Przepełnione zatoki zwrotu wózków bagażowych przy strefie przylotów Landside',
        remediation: 'Zwiększyć rotację zbiórki wózków do 1× na 20 minut w godzinach szczytu.',
        owner: 'A. Wiśniewska — Kierownik Terminalu Pasażerskiego T2',
        location: 'Terminal Landside • Hala Przylotów',
        dueDate: shiftDateISO(4),
        auditRef: 'GDN-AUD-2026-0917',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-120',
        zoneId: 'security',
        deptId: 'security_dept',
        weightPct: 8,
        category: 'Security / AVSEC',
        priority: 'medium',
        title: 'Nieskalibrowany zegar synchronizacji na stanowisku kontroli bagażu kabinowego nr 3',
        remediation: 'Zsynchronizować terminal EDS z czasem lotniczym UTC i potwierdzić w protokole SOL.',
        owner: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        location: 'Security Check • Linia 3',
        dueDate: shiftDateISO(2),
        auditRef: 'GDN-AUD-2026-0920',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-121',
        zoneId: 'bhs',
        deptId: 'bhs_dept',
        weightPct: 11,
        category: 'Obsługa BHS',
        priority: 'high',
        title: 'Brak etykiet kierunkowych na wózkach bagażowych przy karuzeli transferowej nr 1',
        remediation: 'Uzupełnić kosze z czytelnymi etykietami relacyjnymi i oznaczyć strefę odstawczą.',
        owner: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        location: 'Sortownia BHS • Karuzela 1',
        dueDate: shiftDateISO(3),
        auditRef: 'GDN-AUD-2026-0918',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-122',
        zoneId: 'bhs',
        deptId: 'maintenance',
        weightPct: 10,
        category: 'Utrzymanie Ruchu',
        priority: 'medium',
        title: 'Zwiększony hałas łożyska na zakręcie przenośnika taśmowego B-04',
        remediation: 'Zaplanować smarowanie i wymianę rolki prowadzącej w przerwie nocnej.',
        owner: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        location: 'Sortownia BHS • Przenośnik B-04',
        dueDate: shiftDateISO(4),
        auditRef: 'GDN-AUD-2026-0918',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-123',
        zoneId: 'ramp',
        deptId: 'bhp',
        weightPct: 12,
        category: 'FOD & BHP',
        priority: 'high',
        title: 'Luźna opaska kablowa i brak zapiętej pokrywy pojemnika FOD na stanowisku PPS-22',
        remediation: 'Oczyścić stanowisko podczas FOD Walk i wymienić zatrzask pojemnika przy PPS-22.',
        owner: 'R. Dąbrowski — Kierownik Obsługi Płyty (Ramp Manager)',
        location: 'Płyta PPS • Stanowisko 22',
        dueDate: shiftDateISO(1),
        auditRef: 'GDN-AUD-2026-0914',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-124',
        zoneId: 'cabin',
        deptId: 'quality',
        weightPct: 7,
        category: 'Jakość Kabiny',
        priority: 'medium',
        title: 'Brak pełnego zestawu kart bezpieczeństwa w rzędzie 14 podczas kontroli Turnaround',
        remediation: 'Uzupełnić karty bezpieczeństwa oraz potwierdzić na checkliście Cabin Service.',
        owner: 'J. Mazur — Kierownik Sekcji Cabin Service',
        location: 'Kabina Samolotu • Stand 18',
        dueDate: shiftDateISO(2),
        auditRef: 'GDN-AUD-2026-0913',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-125',
        zoneId: 'hangar',
        deptId: 'maintenance',
        weightPct: 8,
        category: 'Utrzymanie Ruchu',
        priority: 'medium',
        title: 'Zbliżający się termin rekalibracji klucza dynamometrycznego T-19 w doku MRO',
        remediation: 'Przekazać klucz T-19 do laboratorium wzorcującego i wydać klucz zastępczy.',
        owner: 'inż. D. Wójcik — Kierownik Obsługi Technicznej MRO',
        location: 'Hangar MRO • Tablica cieni nr 2',
        dueDate: shiftDateISO(5),
        auditRef: 'GDN-AUD-2026-0910',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-126',
        zoneId: 'cargo',
        deptId: 'bhp',
        weightPct: 11,
        category: 'BHP / DGR',
        priority: 'high',
        title: 'Brak lustra panoramicznego przy wyjeździe wózka widłowego z doku Cargo nr 2',
        remediation: 'Zamontować lustro sferyczne 80 cm na słupie przy wyjeździe z doku 2.',
        owner: 'P. Kaczmarek — Kierownik Terminalu Cargo GDN',
        location: 'Terminal Cargo • Dok 2',
        dueDate: shiftDateISO(3),
        auditRef: 'GDN-AUD-2026-0909',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      }
    ];

    const mapPins = [
      {
        id: 'PIN-1',
        zoneId: 'bhs',
        xPct: 74,
        yPct: 72,
        title: 'Zablokowane wyjście EW-3 paletami ULD',
        priority: 'critical',
        capaId: 'CAPA-GDN-104',
        status: 'open'
      },
      {
        id: 'PIN-2',
        zoneId: 'security',
        xPct: 45,
        yPct: 48,
        title: 'Zasłonięty znak Family Lane (Linia 2)',
        priority: 'high',
        capaId: 'CAPA-GDN-103',
        status: 'open'
      },
      {
        id: 'PIN-3',
        zoneId: 'gates',
        xPct: 68,
        yPct: 24,
        title: 'Gate A4: Uzupełnione słupki Priority (Zweryfikowano)',
        priority: 'high',
        capaId: 'CAPA-GDN-101',
        status: 'verified'
      },
      {
        id: 'PIN-4',
        zoneId: 'kissfly',
        xPct: 22,
        yPct: 82,
        title: 'Tablice limitu czasu Kiss & Fly 10 min',
        priority: 'high',
        capaId: 'CAPA-GDN-100',
        status: 'open'
      }
    ];

    const kaizenIdeas = [
      {
        id: 'KZN-101',
        deptId: 'lean',
        zoneId: 'kissfly',
        title: 'Piktogramowe tablice 10 min na wysięgniku przed wjazdem Kiss & Fly',
        description: 'Kierowcy z daleka zobaczą wyraźny limit 10 min zanim wjadą w zatokę — mniej zatrzymań i szybsza rotacja.',
        author: 'Anna Nowak (Lean & Ciągłe Doskonalenie)',
        status: 'review',
        votes: 14,
        createdAt: shiftDateTimeISO(-2, 10, 0)
      },
      {
        id: 'KZN-102',
        deptId: 'lean',
        zoneId: 'gates',
        title: 'Naklejki cieniowane pod 2 skanery i kosz na okładki kart boardingowych przy Gate A4',
        description: 'Stałe miejsce odkładcze na ladzie skraca czas przygotowania stanowiska przed boardingiem o ok. 3 minuty.',
        author: 'Tomasz Lewandowski (Lean & Ciągłe Doskonalenie)',
        status: 'implemented',
        votes: 19,
        createdAt: shiftDateTimeISO(-5, 11, 20)
      },
      {
        id: 'KZN-103',
        deptId: 'quality',
        zoneId: 'landside',
        title: 'Wyższy kontrast piktogramu punktu asysty PRM przy wejściu głównym T2',
        description: 'Dodatkowy kaseton naprowadzający od strony parkingu Kiss & Fly ułatwi szybkie odnalezienie punktu PRM.',
        author: 'Karolina Wiśniewska (Jakość i ISO)',
        status: 'new',
        votes: 11,
        createdAt: shiftDateTimeISO(-1, 9, 15)
      },
      {
        id: 'KZN-104',
        deptId: 'bhp',
        zoneId: 'bhs',
        title: 'Żółto-czarne pasy buforowe na posadzce wokół przycisków E-STOP w BHS',
        description: 'Wyraźne strefy bez składowania zagwarantują 100% widoczności i dostępu do wyłącznika awaryjnego.',
        author: 'Jan Kowalski (BHP / EHS)',
        status: 'review',
        votes: 17,
        createdAt: shiftDateTimeISO(-1, 14, 40)
      },
      {
        id: 'KZN-105',
        deptId: 'ops',
        zoneId: 'gates',
        title: 'Automatyczne otwieranie drugiej linii Priority przy >160 PAX w systemie FIDS',
        description: 'Szybsza decyzja agenta na bramce zmniejszy zagęszczenie kolejki w pirsie Non-Schengen.',
        author: 'M. Szymańska (Operacje Terminalowe)',
        status: 'new',
        votes: 9,
        createdAt: shiftDateTimeISO(-3, 8, 30)
      },
      {
        id: 'KZN-106',
        deptId: 'security_dept',
        zoneId: 'security',
        title: 'Dodatkowy zwrotny wózek na puste kuwety bezpośrednio przy wyjściu z Linii 3',
        description: 'Rozładuje zator kuwet na końcu taśmy bez konieczności przechodzenia kontrolera między liniami.',
        author: 'Marek Kowalczyk (Kontrola Bezpieczeństwa)',
        status: 'implemented',
        votes: 15,
        createdAt: shiftDateTimeISO(-4, 13, 10)
      },
      {
        id: 'KZN-107',
        deptId: 'bhs_dept',
        zoneId: 'bhs',
        title: 'Kolorowe etykiety magnetyczne na wózkach bagażowych w Sektorze B',
        description: 'Ułatwiają natychmiastową identyfikację wolnego i przypisanego wózka bez podchodzenia z daleka.',
        author: 'Tomasz Zieliński (Obsługa Bagażowa BHS)',
        status: 'new',
        votes: 12,
        createdAt: shiftDateTimeISO(-2, 16, 0)
      },
      {
        id: 'KZN-108',
        deptId: 'maintenance',
        zoneId: 'hangar',
        title: 'Kod QR z datą następnej kalibracji na każdym kluczu dynamometrycznym MRO',
        description: 'Skan telefonem w 1 sekundę potwierdza ważność wzorcowania podczas audytu Part-145.',
        author: 'inż. Dariusz Wójcik (Utrzymanie Ruchu)',
        status: 'implemented',
        votes: 21,
        createdAt: shiftDateTimeISO(-6, 12, 0)
      }
    ];

    return {
      zones,
      templates,
      audits,
      scheduled,
      capa,
      mapPins,
      kaizenIdeas,
      customMapImage: ''
    };
  }

  window.FlyAuData = {
    AUDIT_TYPES,
    DEPARTMENTS_PALETTE,
    CORE_ANALYTICS_ZONE_IDS,
    ZONE_COLORS_PALETTE,
    getZoneColorMeta,
    DEPARTMENT_PROFILES,
    KAIZEN_QUOTES,
    FIVE_S_PILLARS,
    DEFAULT_ICON,
    QR_ZONES_CATALOG,
    getDefaultZones,
    getDefaultTemplates,
    resolveTemplateForZoneAndDept,
    inferDeptIdFromAuditOrCapa,
    buildSeedData,
    createSimulatedEvidencePhoto
  };
})();
