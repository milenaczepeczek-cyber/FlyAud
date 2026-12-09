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
      defaultTemplateId: 'tpl-gdn-hangar-mro'
    }
  ];

  // Canonical 13 Airport Zones (Single Source of Truth — Poziom 0 & Poziom 1)
  const CORE_ANALYTICS_ZONE_IDS = [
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

  const ZONE_COLORS_PALETTE = {
    kissfly: { color: '#3B82F6', softBg: '#EFF6FF', softBorder: '#BFDBFE', textColor: '#1D4ED8' },
    checkin: { color: '#8B5CF6', softBg: '#F5F3FF', softBorder: '#DDD6FE', textColor: '#6D28D9' },
    security: { color: '#0EA5E9', softBg: '#F0F9FF', softBorder: '#BAE6FD', textColor: '#0369A1' },
    fasttrack: { color: '#0284C7', softBg: '#E0F2FE', softBorder: '#7DD3FC', textColor: '#0369A1' },
    arrivals: { color: '#14B8A6', softBg: '#F0FDFA', softBorder: '#99F6E4', textColor: '#0F766E' },
    baggage_claim: { color: '#F59E0B', softBg: '#FFFBEB', softBorder: '#FDE68A', textColor: '#B45309' },
    cargo: { color: '#EC4899', softBg: '#FDF2F8', softBorder: '#FBCFE8', textColor: '#BE185D' },
    hangar_mro: { color: '#6366F1', softBg: '#EEF2FF', softBorder: '#C7D2FE', textColor: '#4338CA' },
    gates: { color: '#60A5FA', softBg: '#EFF6FF', softBorder: '#BFDBFE', textColor: '#1D4ED8' },
    schengen: { color: '#10B981', softBg: '#ECFDF5', softBorder: '#A7F3D0', textColor: '#047857' },
    border_control: { color: '#F97316', softBg: '#FFF7ED', softBorder: '#FED7AA', textColor: '#C2410C' },
    non_schengen: { color: '#06B6D4', softBg: '#ECFEFF', softBorder: '#A5F3FC', textColor: '#0E7490' },
    bus_gates: { color: '#8B5CF6', softBg: '#F5F3FF', softBorder: '#DDD6FE', textColor: '#6D28D9' }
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
      mission: 'Standaryzacja 5S, redukcja marnotrawstwa (Muda) oraz wspieranie zespołów na Gemba w utrzymywaniu przejrzystych i bezpiecznych stanowisk pracy w Porcie GDN.',
      sops: [
        { code: 'SOP-5S-01', title: 'Standard 25 pytań 5S i tablice wizualne', tag: '5S Lean', summary: 'Zasady oceny wszystkich 5 filarów (Seiri–Shitsuke) oraz aktualność tablic na stanowiskach GDN.' },
        { code: 'SOP-5S-02', title: 'Procedura Czerwonej Kartki (Seiri)', tag: 'Selekcja', summary: 'Znakowanie i usuwanie zbędnych materiałów, uszkodzonych wózków i narzędzi w Hangarze MRO i Cargo.' },
        { code: 'SOP-5S-03', title: 'Standard linii poziomych i cieniowania', tag: 'Systematyka', summary: 'Kolorystyka pasów na posadzce, pola odkładcze narzędzi (Shadow Boards) oraz czytelność komunikatów < 2 sek.' }
      ],
      seedTeam: [
        { fullName: 'Anna Nowak', role: 'Audytor Działowy • Lean & Safety', email: 'anna.nowak@airport.gdansk.pl' },
        { fullName: 'Tomasz Lewandowski', role: 'Inżynier Ciągłego Doskonalenia', email: 't.lewandowski@airport.gdansk.pl' }
      ]
    },
    quality: {
      mission: 'Zapewnienie najwyższej jakości obsługi pasażerskiej (SLA), spójności dokumentacji ISO 9001 oraz pełnej dostępności dla osób PRM w Porcie GDN.',
      sops: [
        { code: 'SOP-ISO-01', title: 'Standardy SLA przepustowości Check-in & Fast Track', tag: 'SLA', summary: 'Limity czasu oczekiwania w Security Control & Fast Track oraz zasady otwierania dodatkowych stanowisk.' },
        { code: 'SOP-ISO-02', title: 'Procedura audytu ISO 9001 i CAPA', tag: 'ISO 9001', summary: 'Dokumentowanie niezgodności, definiowanie działań korygujących i weryfikacja skuteczności Proof of Fix.' },
        { code: 'SOP-ISO-03', title: 'Standard obsługi i oznakowania PRM', tag: 'PRM', summary: 'Dostępność wind, punktów przywoławczych, piktogramów w Arrivals, Check-in oraz przy bramkach Gates.' }
      ],
      seedTeam: [
        { fullName: 'Karolina Wiśniewska', role: 'Audytor ISO 9001 / Jakość', email: 'k.wisniewska@airport.gdansk.pl' },
        { fullName: 'Michał Mazur', role: 'Specjalista ds. Standardów PAX', email: 'm.mazur@airport.gdansk.pl' }
      ]
    },
    bhp: {
      mission: 'Ochrona zdrowia i życia pracowników oraz pasażerów: drożne wyjścia ewakuacyjne, bezpieczeństwo w Baggage Claim, Cargo, Hangarze MRO i na płycie Airside.',
      sops: [
        { code: 'SOP-BHP-01', title: 'Wykaz ŚOI i odzieży Hi-Vis na płycie, Cargo i MRO', tag: 'ŚOI / Airside', summary: 'Obowiązkowe kamizelki EN ISO 20471, obuwie S3 oraz ochronniki słuchu w Baggage Claim, Cargo, Hangarze MRO i Bus Gates.' },
        { code: 'SOP-BHP-02', title: 'Drożność wyjść ewakuacyjnych i E-STOP', tag: 'Ppoż / E-STOP', summary: 'Bezwzględny zakaz zastawiania drzwi EW, hydrantów i przycisków awaryjnych E-STOP w halach pasażerskich i BHS.' },
        { code: 'SOP-BHP-03', title: 'Bezpieczeństwo pieszych i FOD (Kiss & Fly & Płyta)', tag: 'Forecourt / FOD', summary: 'Kontrola przejść dla pieszych w Kiss & Fly, słupków ochronnych U-12a oraz czystości FOD na stanowiskach postojowych.' }
      ],
      seedTeam: [
        { fullName: 'Jan Kowalski', role: 'Audytor Wiodący • Koordynator BHP', email: 'jan.kowalski@airport.gdansk.pl' },
        { fullName: 'Piotr Kaczmarek', role: 'Inspektor Ppoż. & EHS', email: 'p.kaczmarek@airport.gdansk.pl' }
      ]
    },
    ops: {
      mission: 'Płynna, bezpieczna i punktualna obsługa pasażerów oraz operacji naziemnych GDN: Kiss & Fly, Check-in, Arrivals, Cargo oraz bramki Gates, Schengen i Bus Gates.',
      sops: [
        { code: 'SOP-OPS-01', title: 'Gotowość bramek Gates, Schengen & Priority', tag: 'Boarding', summary: 'Checklista 30 min przed STD: FIDS, skanery kart, słupki kolejkowe oraz rękawy pasażerskie PBB.' },
        { code: 'SOP-OPS-02', title: 'Separacja Non-Schengen i Bus Gates Airside', tag: 'Border / Bus', summary: 'Sprawny przepływ od Border Control do bramek Non-Schengen i autobusów płytowych na Bus Gates.' },
        { code: 'SOP-OPS-03', title: 'Zarządzanie ruchem Kiss & Fly, Arrivals & Cargo', tag: 'Landside / Cargo', summary: 'Przejezdność pasów drop-off Kiss & Fly, obsługa punktu spotkań Arrivals i doków Cargo.' }
      ],
      seedTeam: [
        { fullName: 'Jan Kowalski', role: 'Audytor Wiodący • Operacje GDN', email: 'jan.kowalski@airport.gdansk.pl' },
        { fullName: 'M. Szymańska', role: 'Kierownik Obsługi Pasażerskiej', email: 'm.szymanska@airport.gdansk.pl' }
      ]
    },
    security_dept: {
      mission: 'Zabezpieczenie lotnictwa cywilnego (AVSEC) zgodne z KPO i EASA: Security Control, Fast Track, Border Control, kontrola ładunków Cargo oraz dostęp Airside.',
      sops: [
        { code: 'SOP-SEC-01', title: 'Kalibracja linii EDS / RTG w Security & Fast Track', tag: 'AVSEC', summary: 'Codzienne testy STP przed otwarciem linii kontroli, synchronizacja czasu UTC oraz weryfikacja kuwet.' },
        { code: 'SOP-SEC-02', title: 'Szczelność graniczna Schengen / Border Control / Non-Schengen', tag: 'Border / KD', summary: 'Kontrola przejść granicznych w Border Control i separacja strumieni w pirsu Schengen i Non-Schengen.' },
        { code: 'SOP-SEC-03', title: 'Ochrona Cargo, kontroli ULD oraz stref Airside / MRO', tag: 'Cargo / Airside', summary: 'Kontrola plomb ULD, identyfikatorów KD oraz nadzór nad dostępem do Bus Gates i Hangaru MRO.' }
      ],
      seedTeam: [
        { fullName: 'Marek Kowalczyk', role: 'Audytor Działowy • Security SOL', email: 'marek.kowalczyk@airport.gdansk.pl' },
        { fullName: 'Paulina Zielińska', role: 'AVSEC Quality Lead', email: 'p.zielinska@airport.gdansk.pl' }
      ]
    },
    bhs_dept: {
      mission: 'Niezawodne sortowanie i dostarczanie bagażu rejestrowanego do strefy Baggage Claim oraz logistyka palet ULD w Cargo bez opóźnień i uszkodzeń.',
      sops: [
        { code: 'SOP-BHS-01', title: 'Obsługa karuzeli w Baggage Claim (1–4)', tag: 'Baggage Claim', summary: 'Terminowy wyładunek bagażu na karuzele odbiorcze, bufor wózków w Arrivals oraz czystość taśm.' },
        { code: 'SOP-BHS-02', title: 'Testy czytników ATR i bezpieczeństwo kontenerów ULD', tag: 'ATR / ULD', summary: 'Codzienny log kalibracji skanerów kodów kreskowych w Baggage Claim oraz inspekcja siatek ULD w Cargo.' },
        { code: 'SOP-BHS-03', title: 'Czystość fotokomórek i pasów (Seiso)', tag: '5S BHS', summary: 'Obchody 5-minutowe po każdej fali: usuwanie folii i zerwanych przywieszek.' }
      ],
      seedTeam: [
        { fullName: 'Tomasz Zieliński', role: 'Kierownik Sortowni Bagażu & Cargo', email: 't.zielinski@airport.gdansk.pl' },
        { fullName: 'Łukasz Kamiński', role: 'Brygadzista Logistyki BHS', email: 'l.kaminski@airport.gdansk.pl' }
      ]
    },
    maintenance: {
      mission: 'Utrzymanie ciągłości technicznej infrastruktury lotniska GDN: Hangar MRO i Narzędziownia, taśmy Baggage Claim, doki Cargo, rękawy PBB oraz systemy Security.',
      sops: [
        { code: 'SOP-UR-01', title: 'Standard 5S w Hangarze MRO i Narzędziowni', tag: 'Hangar MRO', summary: 'Tablice cieni narzędzi kalibrowanych, przeglądy podestów roboczych oraz brak FOD w zatoce serwisowej.' },
        { code: 'SOP-UR-02', title: 'Przeglądy prewencyjne karuzeli Baggage Claim i doków Cargo', tag: 'BHS / Cargo', summary: 'Kontrola hałasu łożysk, naciągu pasów, bram szybkobieżnych doków oraz ładowarni wózków widłowych.' },
        { code: 'SOP-UR-03', title: 'Utrzymanie rękawów PBB i bramek Gates / Bus Gates', tag: 'PBB / Gates', summary: 'Cotygodniowe testy czujników najazdowych PBB, progów antypoślizgowych oraz tablic FIDS.' }
      ],
      seedTeam: [
        { fullName: 'inż. Dariusz Wójcik', role: 'Kierownik Hangaru MRO & UR', email: 'd.wojcik@airport.gdansk.pl' },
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
      if (zoneId === 'hangar_mro') return list.find((t) => t.id === 'tpl-gdn-hangar-mro') || list[0];
      if (zoneId === 'cargo') return list.find((t) => t.id === 'tpl-gdn-cargo') || list[0];
      if (zoneId === 'baggage_claim') return list.find((t) => t.id === 'tpl-gdn-bhs') || list[0];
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
      return list.find((t) => t.zoneId === zoneId && t.auditType === 'avsec') || list.find((t) => t.id === 'tpl-gdn-security') || list[0];
    }
    if (deptId === 'bhs_dept') {
      if (zoneId === 'cargo') return list.find((t) => t.id === 'tpl-gdn-cargo') || list[0];
      return list.find((t) => t.id === 'tpl-gdn-bhs') || list.find((t) => t.zoneId === 'baggage_claim') || list[0];
    }
    if (deptId === 'maintenance') {
      return list.find((t) => t.zoneId === zoneId) || list.find((t) => t.id === 'tpl-gdn-hangar-mro') || list[0];
    }
    return list.find((t) => t.zoneId === zoneId) || list[0];
  }

  function inferDeptIdFromAuditOrCapa(obj) {
    if (!obj) return 'ops';
    if (obj.deptId && DEPARTMENTS_PALETTE.some((d) => d.id === obj.deptId)) return obj.deptId;
    const text = `${obj.auditType || ''} ${obj.auditorDepartment || ''} ${obj.category || ''} ${obj.title || ''} ${obj.templateName || ''}`.toLowerCase();
    if (text.includes('utrzyman') || text.includes('hangar') || text.includes('mro') || text.includes('serwis') || text.includes('rolk') || text.includes('kalibr') || text.includes('oświetl') || text.includes('szlaban') || text.includes('narzędzi')) {
      return 'maintenance';
    }
    if (text.includes('obsługa bagaż') || text.includes('karuzel') || text.includes('wózków bagaż') || text.includes('atr') || text.includes('baggage') || text.includes('uld')) {
      return 'bhs_dept';
    }
    if (text.includes('kontrola bezpieczeństwa') || text.includes('avsec') || text.includes('security') || text.includes('fast track') || text.includes('rtg') || text.includes('eds') || text.includes('kuwet') || text.includes('paszport') || text.includes('graniczn') || text.includes('border')) {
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
      qrCode: 'QR-GDN-KISS-01',
      label: 'QR: Kiss & Fly (Podjazd T2)',
      zoneId: 'kissfly',
      templateId: 'tpl-5s-lean-kissfly',
      location: 'Kiss & Fly • Podjazd przed Terminalem T2',
      badge: 'KISS-FLY'
    },
    {
      qrCode: 'QR-GDN-CHK-02',
      label: 'QR: Check-in (Wyspy odprawy 1–28)',
      zoneId: 'checkin',
      templateId: 'tpl-gdn-landside',
      location: 'Check-in • Hala Odlotów T2',
      badge: 'CHK-IN'
    },
    {
      qrCode: 'QR-GDN-SEC-03',
      label: 'QR: Security Control (Linie 1–10)',
      zoneId: 'security',
      templateId: 'tpl-gdn-security',
      location: 'Security Control • Linia 2',
      badge: 'SEC-CTL'
    },
    {
      qrCode: 'QR-GDN-FT-04',
      label: 'QR: Fast Track (Priorytetowy Korytarz)',
      zoneId: 'fasttrack',
      templateId: 'tpl-gdn-fasttrack',
      location: 'Fast Track • Korytarz Priorytetowy',
      badge: 'FAST-TRK'
    },
    {
      qrCode: 'QR-GDN-ARR-05',
      label: 'QR: Arrivals (Hala Przylotów)',
      zoneId: 'arrivals',
      templateId: 'tpl-gdn-arrivals',
      location: 'Arrivals • Wyjście z zastrzeżonej strefy celnej',
      badge: 'ARR-HALL'
    },
    {
      qrCode: 'QR-GDN-BHS-06',
      label: 'QR: Baggage Claim (Karuzele BHS)',
      zoneId: 'baggage_claim',
      templateId: 'tpl-gdn-bhs',
      location: 'Baggage Claim • Karuzela 2',
      badge: 'BHS-CLM'
    },
    {
      qrCode: 'QR-GDN-CRG-07',
      label: 'QR: Cargo i Logistyka (Doki & ULD)',
      zoneId: 'cargo',
      templateId: 'tpl-gdn-cargo',
      location: 'Cargo i Logistyka • Doki załadunkowe',
      badge: 'CARGO-LOG'
    },
    {
      qrCode: 'QR-GDN-MRO-08',
      label: 'QR: Hangar MRO i Narzędziownia 5S',
      zoneId: 'hangar_mro',
      templateId: 'tpl-gdn-hangar-mro',
      location: 'Hangar MRO • Zatoka Techniczna 1',
      badge: 'MRO-5S'
    },
    {
      qrCode: 'QR-GDN-GAT-09',
      label: 'QR: Gates (Główna Aleja Pirsu)',
      zoneId: 'gates',
      templateId: 'tpl-gdn-gates',
      location: 'Gates • Aleja Pirsu Odlotów',
      badge: 'GATES-T2'
    },
    {
      qrCode: 'QR-GDN-SCH-10',
      label: 'QR: Schengen (Bramki G11–G24)',
      zoneId: 'schengen',
      templateId: 'tpl-gate-boarding',
      location: 'Schengen • Bramki G15–G16',
      badge: 'SCH-G11'
    },
    {
      qrCode: 'QR-GDN-BRD-11',
      label: 'QR: Border Control (Kontrola Paszportowa)',
      zoneId: 'border_control',
      templateId: 'tpl-gdn-border',
      location: 'Border Control • Stanowiska Graniczne',
      badge: 'BRD-CTL'
    },
    {
      qrCode: 'QR-GDN-NSCH-12',
      label: 'QR: Non-Schengen (Bramki G25–G32)',
      zoneId: 'non_schengen',
      templateId: 'tpl-gdn-nonschengen',
      location: 'Non-Schengen • Bramki G27–G28',
      badge: 'NSCH-G25'
    },
    {
      qrCode: 'QR-GDN-BUS-13',
      label: 'QR: Bus Gates & Płyta Airside',
      zoneId: 'bus_gates',
      templateId: 'tpl-gdn-busgates',
      location: 'Bus Gates • Zejście na płytę Airside',
      badge: 'BUS-AIR'
    }
  ];

  function getDefaultZones() {
    return [
      {
        id: 'kissfly',
        level: 'level0',
        name: 'Kiss & Fly (Podjazd przed Terminalem T2)',
        subtitle: 'Poziom 0 • Pasy ruchu • Zatoczki postoju',
        shortName: 'Kiss & Fly',
        code: 'KISS-FLY',
        qrCode: 'QR-GDN-KISS-01',
        onTimeRate: 95,
        defaultManager: 'Ł. Kamiński — Kierownik Strefy Forecourt & Parkingów',
        description: 'Podjazd drogowy przed wejściem do terminala z wyznaczonymi pasami ruchu, zatoczkami postojowymi (limit 10 min) i przejściami dla pieszych.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/></svg>`
      },
      {
        id: 'checkin',
        level: 'level0',
        name: 'Check-in (Hala Odlotów & Wyspy Odprawy)',
        subtitle: 'Poziom 0 • Wyspy 1–28 • Wagi & Kolejki',
        shortName: 'Check-in',
        code: 'CHK-IN',
        qrCode: 'QR-GDN-CHK-02',
        onTimeRate: 97,
        defaultManager: 'A. Wiśniewska — Kierownik Terminalu Pasażerskiego T2',
        description: 'Lewe skrzydło hali głównej z wyspami stanowisk odprawy biletowo-bagażowej (Check-in 1–28), wagami, kolejkami pasażerów oraz punktem asysty PRM.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>`
      },
      {
        id: 'security',
        level: 'level0',
        name: 'Security Control (Kontrola Bezpieczeństwa)',
        subtitle: 'Poziom 0 • Bramki WTMD • Skanery RTG',
        shortName: 'Security Control',
        code: 'SEC-CTL',
        qrCode: 'QR-GDN-SEC-03',
        onTimeRate: 95,
        defaultManager: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        description: 'Centralna strefa kontroli bezpieczeństwa z bramkami wykrywaczy metali, skanerami RTG i taśmociągami na bagaż podręczny.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>`
      },
      {
        id: 'fasttrack',
        level: 'level0',
        name: 'Fast Track (Priorytetowy Korytarz Kontroli)',
        subtitle: 'Poziom 0 • Priorytet SLA < 8 min • Express RTG',
        shortName: 'Fast Track',
        code: 'FAST-TRK',
        qrCode: 'QR-GDN-FT-04',
        onTimeRate: 98,
        defaultManager: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        description: 'Wydzielony, oznaczony kolorem baby blue priorytetowy korytarz szybkiej ścieżki kontroli bezpieczeństwa.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>`
      },
      {
        id: 'arrivals',
        level: 'level0',
        name: 'Arrivals (Hala Przylotów & Strefa Spotkań)',
        subtitle: 'Poziom 0 • Wyjście Celne • Punkt Spotkań',
        shortName: 'Arrivals',
        code: 'ARR-HALL',
        qrCode: 'QR-GDN-ARR-05',
        onTimeRate: 96,
        defaultManager: 'A. Wiśniewska — Kierownik Terminalu Pasażerskiego T2',
        description: 'Prawa część hali głównej ze strefą przylotów, wyjściem z zastrzeżonej strefy celnej, informacją lotniskową i punktem spotkań.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>`
      },
      {
        id: 'baggage_claim',
        level: 'level0',
        name: 'Baggage Claim (Odbiór Bagażu & Karuzele BHS)',
        subtitle: 'Poziom 0 • Karuzele 1–4 • Lost & Found',
        shortName: 'Baggage Claim',
        code: 'BHS-CLM',
        qrCode: 'QR-GDN-BHS-06',
        onTimeRate: 92,
        defaultManager: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        description: 'Strefa odbioru bagażu z rzędem charakterystycznych owalnych karuzel bagażowych (taśmociągów), buforem wózków i wyjściami EW.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/></svg>`
      },
      {
        id: 'cargo',
        level: 'level0',
        name: 'Cargo i Logistyka (Magazyn, Doki & Kontenery ULD)',
        subtitle: 'Poziom 0 • Doki • Regały • Kontenery ULD',
        shortName: 'Cargo i Logistyka',
        code: 'CARGO-LOG',
        qrCode: 'QR-GDN-CRG-07',
        onTimeRate: 93,
        defaultManager: 'T. Zieliński — Kierownik Logistyki Cargo & BHS',
        description: 'Przylegający do terminala magazyn cargo z dokami załadunkowymi, regałami wysokiego składowania, wózkami widłowymi i kontenerami lotniczymi ULD.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"/></svg>`
      },
      {
        id: 'hangar_mro',
        level: 'level0',
        name: 'Hangar MRO i Narzędziownia (Strefa Techniczna 5S)',
        subtitle: 'Poziom 0 • Podesty MRO • Tablice Cieni 5S',
        shortName: 'Hangar MRO i Narzędziownia',
        code: 'MRO-5S',
        qrCode: 'QR-GDN-MRO-08',
        onTimeRate: 94,
        defaultManager: 'inż. D. Wójcik — Kierownik Hangaru MRO & UR',
        description: 'Strefa techniczna z miejscem postojowym dla samolotu, podestami technicznymi, tablicami cieni 5S, narzędziownią i kontrolą FOD.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>`
      },
      {
        id: 'gates',
        level: 'level1',
        name: 'Gates (Główna Aleja Pirsu Odlotów & Poczekalnie)',
        subtitle: 'Poziom 1 • Aleja Pirsu • Poczekalnie & FIDS',
        shortName: 'Gates',
        code: 'GATES-T2',
        qrCode: 'QR-GDN-GAT-09',
        onTimeRate: 97,
        defaultManager: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        description: 'Główna aleja pirsu odlotów z poczekalniami, rzędami krzesełek, tablicami FIDS, ladami informacyjnymi i przejściami do bramek.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h7"/></svg>`
      },
      {
        id: 'schengen',
        level: 'level1',
        name: 'Schengen (Bramki Odlotów G11–G24 & Rękawy PBB)',
        subtitle: 'Poziom 1 • Bramki G11–G24 • Rękawy PBB',
        shortName: 'Schengen',
        code: 'SCH-G11',
        qrCode: 'QR-GDN-SCH-10',
        onTimeRate: 96,
        defaultManager: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        description: 'Pirs odlotów dla lotów w strefie Schengen (bramki G11–G24), stanowiska boardingowe, poczekalnie oraz rękawy pasażerskie PBB przy samolotach.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>`
      },
      {
        id: 'border_control',
        level: 'level1',
        name: 'Border Control (Kontrola Graniczna & Paszportowa)',
        subtitle: 'Poziom 1 • Kabiny SG • Bramki Biometryczne ABC',
        shortName: 'Border Control',
        code: 'BRD-CTL',
        qrCode: 'QR-GDN-BRD-11',
        onTimeRate: 95,
        defaultManager: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        description: 'Strefa kontroli paszportowej Straży Granicznej, bramki biometryczne ABC e-Gate i śluza separacji Schengen / Non-Schengen.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2"/></svg>`
      },
      {
        id: 'non_schengen',
        level: 'level1',
        name: 'Non-Schengen (Bramki G25–G32 & Pirs Wschodni)',
        subtitle: 'Poziom 1 • Bramki G25–G32 • Strefa Non-Schengen',
        shortName: 'Non-Schengen',
        code: 'NSCH-G25',
        qrCode: 'QR-GDN-NSCH-12',
        onTimeRate: 94,
        defaultManager: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        description: 'Pirs wschodni dla lotów poza strefę Schengen (bramki G25–G32), stanowiska boardingowe Priority, rękaw Non-Schengen oraz strefa oczekiwania.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>`
      },
      {
        id: 'bus_gates',
        level: 'level1',
        name: 'Bus Gates & Płyta Airside (Bramki Autobusowe)',
        subtitle: 'Poziom 1 / Airside • Wyjścia Autobusowe • Stanowiska',
        shortName: 'Bus Gates & Płyta Airside',
        code: 'BUS-AIR',
        qrCode: 'QR-GDN-BUS-13',
        onTimeRate: 95,
        defaultManager: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        description: 'Bramki autobusowe na płytę postojową Airside, zatoki autobusów płytowych COBUS, znaki FOD oraz drogi kołowania obsługi naziemnej.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/></svg>`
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
        name: 'Audyt Security Control — Linie Kontroli Bezpieczeństwa',
        shortDesc: 'Centralne linie kontroli bezpieczeństwa, bramki WTMD, skanery RTG/EDS i powrót kuwet.',
        durationMin: 12,
        defaultLocation: 'Security Control • Linia 2',
        items: [
          { id: 'sec-1', category: 'OPS', text: 'Średni czas oczekiwania pasażera w kolejce do kontroli < 10 min (pomiar i otwarcie linii rezerwowych)' },
          { id: 'sec-2', category: 'S2 — Seiton', text: 'Czytelne oznakowanie ścieżek Security Control, Family Lane, PRM oraz kierunków do linii 1–10' },
          { id: 'sec-3', category: 'AVSEC', text: 'Prawidłowe rozmieszczenie i test codzienny bramek magnetycznych WTMD oraz skanerów ETD/EDS' },
          { id: 'sec-4', category: 'S3 — Seiso', text: 'Ciągłość powrotu kuwet bagażowych na rolkach automatycznych i brak zatorów w strefie przepakowywania' },
          { id: 'sec-5', category: 'AVSEC', text: 'Czytelne instrukcje płynów / elektronika przed wejściem na linię kontroli' },
          { id: 'sec-6', category: 'BHP', text: 'Ergonomia stanowisk operatorów RTG (maty antyzmęczeniowe, brak barier potknięć)' },
          { id: 'sec-7', category: 'AVSEC', text: 'Zabezpieczenie strefy sterylnej Airside za stanowiskami oraz kontrola kart KD personelu SOL' },
          { id: 'sec-8', category: 'BHP', text: 'Drożność wyjść awaryjnych i gaśnic przy strefie kontroli bezpieczeństwa' }
        ]
      },
      {
        id: 'tpl-gdn-fasttrack',
        zoneId: 'fasttrack',
        quickCard: true,
        is5S: false,
        auditType: 'avsec',
        code: 'GDN-FT-02',
        name: 'Audyt Fast Track — Korytarz Priorytetowy',
        shortDesc: 'Przepustowość SLA < 8 min, czytniki kart pokładowych Fast Track oraz oddzielna linia RTG.',
        durationMin: 8,
        defaultLocation: 'Fast Track • Korytarz Priorytetowy',
        items: [
          { id: 'ft-1', category: 'OPS', text: 'Czas przejścia pasażera przez Fast Track mieści się poniżej celu SLA < 8 minut' },
          { id: 'ft-2', category: 'S2 — Seiton', text: 'Korytarz Fast Track jednoznacznie wyróżniony wizualnie (kolor baby blue, oznakowanie nad wejściem)' },
          { id: 'ft-3', category: 'AVSEC', text: 'Sprawność bramek dostępu e-Gate Fast Track oraz aktualna kalibracja dedykowanego skanera RTG' },
          { id: 'ft-4', category: 'S3 — Seiso', text: 'Stały bufor czystych kuwet na początku pasa oraz porządek w strefie odbioru bagażu podręcznego' },
          { id: 'ft-5', category: 'BHP', text: 'Nawierzchnia antypoślizgowa i brak zbędnych słupków tarasujących płynne przejście' }
        ]
      },
      {
        id: 'tpl-gdn-arrivals',
        zoneId: 'arrivals',
        quickCard: false,
        is5S: false,
        auditType: 'ops',
        code: 'GDN-ARR-03',
        name: 'Audyt Arrivals — Hala Przylotów & Punkt Spotkań',
        shortDesc: 'Wyjście ze strefy zastrzeżonej celnej, punkt spotkań, informacja turystyczna oraz droga do Kiss & Fly.',
        durationMin: 10,
        defaultLocation: 'Arrivals • Hala Przylotów T2',
        items: [
          { id: 'arr-1', category: 'S3 — Seiso', text: 'Czystość posadzki w Hali Przylotów, punktów spotkań oraz przeszkleń wyjściowych' },
          { id: 'arr-2', category: 'OPS', text: 'Płynność przejścia przez wyjście ze strefy zastrzeżonej / celnej bez zatorów powitań' },
          { id: 'arr-3', category: 'S2 — Seiton', text: 'Czytelne kierunkowskazy PL/EN prowadzące z Arrivals do Kiss & Fly, Taxi i Wypożyczalni Aut' },
          { id: 'arr-4', category: 'ISO', text: 'Punkt informacji lotniskowej, wyświetlacze przylotów oraz punkt PRM w pełni sprawne' },
          { id: 'arr-5', category: 'BHP', text: 'Drożność drzwi przesuwnych, dróg ewakuacyjnych oraz strefy bez porzuconego bagażu' }
        ]
      },
      {
        id: 'tpl-gdn-cargo',
        zoneId: 'cargo',
        quickCard: true,
        is5S: true,
        auditType: 'bhp',
        code: 'GDN-CRG-04',
        name: 'Audyt Cargo i Logistyka — Magazyn, Doki & ULD',
        shortDesc: 'Doki załadunkowe, regały wysokiego składowania, wózki widłowe, kontenery lotnicze ULD oraz BHP/AVSEC.',
        durationMin: 15,
        defaultLocation: 'Cargo i Logistyka • Doki Załadunkowe',
        items: [
          { id: 'crg-1', category: 'S2 — Seiton', text: 'Wyznaczone pasy ruchu wózków widłowych oddzielone od ścieżek pieszych w magazynie Cargo' },
          { id: 'crg-2', category: 'BHP', text: 'Odbojnice ochronne regałów wysokiego składowania nieuszkodzone; czytelne etykiety nośności' },
          { id: 'crg-3', category: 'OPS', text: 'Kontenery lotnicze ULD oraz palety odłożone wyłącznie w polach wyznaczonych (zero na drogach ppoż.)' },
          { id: 'crg-4', category: 'BHP', text: 'Kliny pod koła przy dokach załadunkowych i sprawność ramp hydraulicznych doków' },
          { id: 'crg-5', category: 'AVSEC', text: 'Plombowanie ładunków zabezpieczonych (SPX) oraz kontrola dostępu KD przy bramach Cargo' },
          { id: 'crg-6', category: 'S3 — Seiso', text: 'Brak folii, taśm spinających (FOD) i wycieków oleju przy strefie ładowania wózków widłowych' }
        ]
      },
      {
        id: 'tpl-gdn-hangar-mro',
        zoneId: 'hangar_mro',
        quickCard: true,
        is5S: true,
        auditType: 'lean5s',
        code: 'GDN-MRO-5S',
        name: 'Audyt 5S Hangar MRO i Narzędziownia (Strefa Techniczna)',
        shortDesc: 'Stanowisko postojowe samolotu, podesty techniczne, tablice cieni 5S narzędziowni i czystość FOD.',
        durationMin: 16,
        defaultLocation: 'Hangar MRO • Zatoka Techniczna & Narzędziownia',
        items: [
          { id: 'mro-1', category: 'S2 — Seiton', text: 'Tablice cieni 5S w narzędziowni kompletne — 100% kluczy i narzędzi kalibrowanych na swoim miejscu' },
          { id: 'mro-2', category: 'FOD', text: 'Posadzka zatoki postojowej samolotu w Hangarze MRO czysta i wolna od śrub, opiłków i FOD' },
          { id: 'mro-3', category: 'BHP', text: 'Podesty techniczne przy samolocie wyposażone w kompletne barierki i hamulce kół zablokowane' },
          { id: 'mro-4', category: 'S4 — Seiketsu', text: 'Aktualne naklejki ważności kalibracji na kluczach dynamometrycznych i miernikach' },
          { id: 'mro-5', category: 'BHP', text: 'Szafy na chemię lotniczą i smary uziemione, zamknięte i wyposażone w wanny wychwytowe' },
          { id: 'mro-6', category: 'S5 — Shitsuke', text: 'Prowadzona na bieżąco ewidencja wydań/zwrotów narzędzi przed zamknięciem prac na statku powietrznym' }
        ]
      },
      {
        id: 'tpl-gdn-gates',
        zoneId: 'gates',
        quickCard: false,
        is5S: false,
        auditType: 'ops',
        code: 'GDN-GAT-05',
        name: 'Audyt Gates — Główna Aleja Pirsu Odlotów & Poczekalnie',
        shortDesc: 'Komfort pasażerów w poczekalniach, wyświetlacze FIDS, gniazda zasilania, czystość i ewakuacja.',
        durationMin: 10,
        defaultLocation: 'Gates • Główna Aleja Pirsu',
        items: [
          { id: 'gt-1', category: 'S3 — Seiso', text: 'Czystość rzędów krzesełek, posadzki głównej alei pirsu oraz punktów ładowania urządzeń PAX' },
          { id: 'gt-2', category: 'OPS', text: 'Wszystkie zbiorcze tablice odlotów FIDS w alei pirsu działają poprawnie i czytelnie' },
          { id: 'gt-3', category: 'S2 — Seiton', text: 'Wyraźne oznakowanie kierunków do bramek Schengen (G11–G24), Border Control i Non-Schengen' },
          { id: 'gt-4', category: 'BHP', text: 'Główna aleja ewakuacyjna pirsu wolna od palet handlowych, reklamowych stojaków i wózków' },
          { id: 'gt-5', category: 'ISO', text: 'Czytelna akustyka komunikatów głosowych i dostępność miejsc priorytetowych PRM' }
        ]
      },
      {
        id: 'tpl-gate-boarding',
        zoneId: 'schengen',
        quickCard: true,
        is5S: false,
        auditType: 'ops',
        code: 'GDN-SCH-06',
        name: 'Audyt Schengen — Bramki Odlotów (G11–G24) & Rękawy PBB',
        shortDesc: 'Pirs Schengen G11–G24: rękawy pasażerskie PBB, lady boardingowe, skanery BGR i kontrola dostępu.',
        durationMin: 10,
        defaultLocation: 'Schengen • Bramki G15–G16',
        items: [
          { id: 'g1', category: 'OPS', text: 'Poprawność danych rejsu, numeru bramki G11–G24 i statusu na monitorach FIDS' },
          { id: 'g2', category: 'AVSEC', text: 'Drzwi prowadzące na płytę / rękaw PBB zabezpieczone pod nadzorem kontroli dostępu KD' },
          { id: 'g3', category: 'S2 — Seiton', text: 'Wyznaczone strefy Priority / General Boarding oraz cieniowane miejsce pod skanery BGR przy bramce' },
          { id: 'g4', category: 'OPS', text: 'Sprawność skanerów kart pokładowych (BGR), drukarek bagażowych oraz łączności przy bramce' },
          { id: 'g5', category: 'BHP', text: 'Droga ewakuacyjna oraz przejście do rękawa wolne od przeszkód i wózków bagażowych' },
          { id: 'g6', category: 'S3 — Seiso', text: 'Stan miarki bagażu podręcznego (Sizer), czystość lady bramki i strefy siedzeń w pirsie Schengen' },
          { id: 'g7', category: 'AVSEC', text: 'Weryfikacja identyfikatorów lotniskowych personelu obsługi w strefie Schengen' }
        ]
      },
      {
        id: 'tpl-gdn-border',
        zoneId: 'border_control',
        quickCard: false,
        is5S: false,
        auditType: 'avsec',
        code: 'GDN-BRD-07',
        name: 'Audyt Border Control — Kontrola Graniczna & Paszportowa',
        shortDesc: 'Kabiny kontroli paszportowej, bramki biometryczne ABC e-Gate, separacja stref i przepływ kolejek.',
        durationMin: 12,
        defaultLocation: 'Border Control • Stanowiska Paszportowe',
        items: [
          { id: 'brd-1', category: 'AVSEC', text: 'Szczelność śluzy granicznej między pirsami Schengen i Non-Schengen (brak niekontrolowanego przejścia)' },
          { id: 'brd-2', category: 'OPS', text: 'Sprawność bramek biometrycznych ABC e-Gate i czytelne oznaczenie UE / All Passports' },
          { id: 'brd-3', category: 'S2 — Seiton', text: 'Logiczne rozstawienie słupków kolejkowych, dyplomatycznych oraz ścieżki priorytetowej PRM' },
          { id: 'brd-4', category: 'BHP', text: 'Drożność korytarzy awaryjnych wokół kabin Straży Granicznej oraz widoczność CCTV' },
          { id: 'brd-5', category: 'S3 — Seiso', text: 'Czystość i estetyka kabin kontrolnych, oświetlenie stanowiskowe oraz aktualne komunikaty PL/EN' }
        ]
      },
      {
        id: 'tpl-gdn-nonschengen',
        zoneId: 'non_schengen',
        quickCard: true,
        is5S: false,
        auditType: 'avsec',
        code: 'GDN-NSCH-08',
        name: 'Audyt Non-Schengen — Bramki G25–G32 & Pirs Wschodni',
        shortDesc: 'Bramki odlotów Non-Schengen G25–G32, poczekalnie, rękaw Non-Schengen oraz oznaczenia Priority.',
        durationMin: 12,
        defaultLocation: 'Non-Schengen • Bramki G27–G28',
        items: [
          { id: 'ns1', category: 'AVSEC', text: 'Szczelność separacji strefy sterylnej Non-Schengen i nadzór dostępu do rękawów PBB' },
          { id: 'ns2', category: 'OPS', text: 'Gotowość stanowisk boardingowych G25–G32, czytników BGR i systemów FIDS przed falami odlotów' },
          { id: 'ns3', category: 'S2 — Seiton', text: 'Kompletne słupki taśmowe Priority / General oraz widoczne oznaczenia do bramek G25–G32' },
          { id: 'ns4', category: 'ISO', text: 'Kontrastowe i spójne oznaczenia PL/EN w poczekalni Non-Schengen oraz punkty asysty PRM' },
          { id: 'ns5', category: 'BHP', text: 'Drożność wyjść ewakuacyjnych, progów rękawów PBB oraz dostępność sprzętu ppoż.' },
          { id: 'ns6', category: 'S3 — Seiso', text: 'Czystość strefy oczekiwania Non-Schengen, strefy bezcłowej oraz toalet w pirsie wschodnim' }
        ]
      },
      {
        id: 'tpl-gdn-busgates',
        zoneId: 'bus_gates',
        quickCard: true,
        is5S: false,
        auditType: 'ops',
        code: 'GDN-BUS-09',
        name: 'Audyt Bus Gates & Płyta Airside (Bramki Autobusowe)',
        shortDesc: 'Zejścia do bramek autobusowych, podjazd autobusów płytowych COBUS, czystość FOD i bezpieczeństwo płyty.',
        durationMin: 12,
        defaultLocation: 'Bus Gates • Zatoka Autobusów Płytowych',
        items: [
          { id: 'bus-1', category: 'OPS', text: 'Gotowość wyjść autobusowych (Bus Gates), łączność z dyspozytorem rampy i punktualne podstawienie COBUS' },
          { id: 'bus-2', category: 'FOD', text: 'Nawierzchnia zatoki autobusowej oraz przyległe stanowiska Airside w 100% wolne od FOD' },
          { id: 'bus-3', category: 'BHP', text: 'Czytelne pasy wyznaczające drogę przejścia pasażerów z bramki do autobusu oraz kamizelki Hi-Vis personelu' },
          { id: 'bus-4', category: 'AVSEC', text: 'Bramki wyjściowe na płytę pod stałym nadzorem kart KD i CCTV (brak możliwości powrotu bez kontroli)' },
          { id: 'bus-5', category: 'S2 — Seiton', text: 'Słupki kierunkowe oraz tablice informacyjne z numerami stanowisk samolotów na płycie' }
        ]
      },
      {
        id: 'tpl-gdn-bhs',
        zoneId: 'baggage_claim',
        quickCard: true,
        is5S: true,
        auditType: 'lean5s',
        code: 'GDN-BHS-5S',
        name: 'Audyt Baggage Claim — Odbiór Bagażu & Karuzele BHS',
        shortDesc: 'Owalne karuzele bagażowe 1–4, taśmociągi BHS, biuro Lost & Found, wyłączniki E-STOP i ciągi 5S.',
        durationMin: 15,
        defaultLocation: 'Baggage Claim • Karuzela 2',
        items: [
          { id: 'bhs-1', category: 'S1 — Seiri', text: 'Brak zbędnych uszkodzonych palet, pustych kontenerów i porzuconych elementów przy karuzelach BHS' },
          { id: 'bhs-2', category: 'S2 — Seiton', text: 'Wyraźne, kontrastowe oznakowanie ciągów komunikacyjnych i strefy bezpiecznej wokół taśmociągów' },
          { id: 'bhs-3', category: 'BHP', text: 'Wszystkie przyciski awaryjnego zatrzymania E-STOP na karuzelach BHS wolne od zasłonięcia' },
          { id: 'bhs-4', category: 'S3 — Seiso', text: 'Fotokomórki i rolki przenośników taśmowych czyste, wolne od zerwanych przywieszek i folii stretch' },
          { id: 'bhs-5', category: 'BHP', text: 'Personel zaplecza BHS stosuje wymagane ŚOI: kamizelki Hi-Vis, obuwie S3 oraz ochronniki słuchu' },
          { id: 'bhs-6', category: 'S4 — Seiketsu', text: 'Czytelne oznaczenia karuzel odbioru bagażu 1–4 oraz stanowiska Lost & Found' },
          { id: 'bhs-7', category: 'BHP', text: 'Wyjścia ewakuacyjne (w tym EW-3) i punkty ppoż. w Baggage Claim w 100% drożne' },
          { id: 'bhs-8', category: 'FOD', text: 'Posadzka wolna od resztek kółek walizek, pasów spinających oraz wycieków z siłowników' },
          { id: 'bhs-9', category: 'S5 — Shitsuke', text: 'Prowadzone są obchody czystości między falami przylotów (06:00 / 13:00 / 20:00)' },
          { id: 'bhs-10', category: 'OPS', text: 'Stanowisko bagażu ponadgabarytowego (OOG) oraz skaner HBS działają płynnie bez alarmów zatoru' }
        ]
      },
      {
        id: 'tpl-gdn-landside',
        zoneId: 'checkin',
        quickCard: true,
        is5S: false,
        auditType: 'ops',
        code: 'GDN-CHK-04',
        name: 'Audyt Check-in — Hala Odlotów & Wyspy Odprawy',
        shortDesc: 'Wyspy Check-in 1–28, wagi bagażowe, automaty self-check-in, kolejki PAX, punkt PRM i ewakuacja.',
        durationMin: 12,
        defaultLocation: 'Check-in • Wyspy Odprawy 1–28',
        items: [
          { id: 'lnd-1', category: 'S3 — Seiso', text: 'Czystość posadzki wokół wysp Check-in, przeszkleń wejściowych oraz toalet ogólnodostępnych' },
          { id: 'lnd-2', category: 'OPS', text: 'Pełna sprawność wag bagażowych Check-in, wind oraz pochylni obsługujących pasażerów PRM' },
          { id: 'lnd-3', category: 'S2 — Seiton', text: 'Punkty wezwania asysty PRM, automaty self-check-in oraz piktogramy Braille’a czytelne i niezasłonięte' },
          { id: 'lnd-4', category: 'BHP', text: 'Wszystkie wyjścia ewakuacyjne Hali Odlotów odblokowane, podświetlone i całkowicie drożne' },
          { id: 'lnd-5', category: 'S4 — Seiketsu', text: 'Wayfinding do wysp Check-in 1–28, Security Control oraz Fast Track spójny w PL/EN' },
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
        name: 'Audyt 5S LEAN — Kiss & Fly (Podjazd T2)',
        shortDesc: 'Pełny audyt Lean Management 5S (Seiri, Seiton, Seiso, Seiketsu, Shitsuke — 25 pytań po 5 na filar).',
        durationMin: 20,
        defaultLocation: 'Kiss & Fly • Podjazd przed Terminalem T2',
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
        id: 'tpl-lean-5s-master',
        zoneId: 'baggage_claim',
        quickCard: true,
        is5S: true,
        auditType: 'lean5s',
        code: 'LEAN-5S-25',
        name: 'Audyt Lean / 5S — Pełny Standard 5×5 (GDN)',
        shortDesc: 'Uniwersalny standard 5S (25 pytań — po 5 na Seiri, Seiton, Seiso, Seiketsu, Shitsuke) dla wszystkich stref GDN.',
        durationMin: 22,
        defaultLocation: 'Baggage Claim & BHS • Terminal T2',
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
        zoneId: 'checkin',
        quickCard: false,
        is5S: false,
        auditType: 'iso',
        code: 'ISO-9001-GDN',
        name: 'Audyt Jakości ISO 9001 & Dokumentacji T2 GDN',
        shortDesc: 'Nadzór nad dokumentacją systemową, rejestrem CAPA, kalibracją wag i obsługą pasażera wg ISO 9001.',
        durationMin: 15,
        defaultLocation: 'Check-in & Hala Główna • Terminal T2',
        items: [
          { id: 'iso-1', category: 'OPS', text: 'Dostępność wyłącznie aktualnych rewizji procedur QMS / EASA ADR na stanowiskach operacyjnych' },
          { id: 'iso-2', category: 'OPS', text: 'Kompletność zapisów operacyjnych i dzienników przekazania zmian w obszarze' },
          { id: 'iso-3', category: 'S4 — Seiketsu', text: 'Ważne świadectwa wzorcowania / kalibracji urządzeń pomiarowych (wagi bagażowe Check-in, mierniki)' },
          { id: 'iso-4', category: 'OPS', text: 'Skuteczność analizy przyczyn źródłowych (RCA) i zamykania niezgodności w rejestrze CAPA' },
          { id: 'iso-5', category: 'S5 — Shitsuke', text: 'Aktualne uprawnienia, szkolenia okresowe i matryca kompetencji personelu na zmianie' },
          { id: 'iso-6', category: 'OPS', text: 'Monitorowanie satysfakcji pasażerów i terminowość odpowiedzi na zgłoszenia reklamacyjne' },
          { id: 'iso-7', category: 'S2 — Seiton', text: 'Jednoznaczna identyfikowalność sprzętu wycofanego z eksploatacji (status „Niezdatny”)' },
          { id: 'iso-8', category: 'S5 — Shitsuke', text: 'Realizacja celów jakościowych działu oraz przeglądy KPI z kierownictwem Portu' }
        ]
      },
      {
        id: 'tpl-gdn-bhp',
        zoneId: 'baggage_claim',
        quickCard: false,
        is5S: false,
        auditType: 'bhp',
        code: 'BHP-EHS-GDN',
        name: 'Audyt BHP / EHS & Ppoż. Lotniska GDN',
        shortDesc: 'Kontrola środków ochrony indywidualnej (ŚOI), apteczek, gaśnic, wyłączników E-STOP i dróg ewakuacyjnych.',
        durationMin: 14,
        defaultLocation: 'Baggage Claim & Strefy Operacyjne • GDN',
        items: [
          { id: 'bhp-1', category: 'BHP', text: 'Stosowanie wymaganych ŚOI (kamizelki odblaskowe, obuwie S3, ochronniki słuchu) przez 100% załogi' },
          { id: 'bhp-2', category: 'BHP', text: 'Drogi ewakuacyjne i wyjścia awaryjne w pełni drożne, oznakowane i niezablokowane ładunkiem' },
          { id: 'bhp-3', category: 'BHP', text: 'Gaśnice, hydranty i wyłączniki przeciwpożarowe dostępne z aktualnymi przeglądami UDT/ppoż.' },
          { id: 'bhp-4', category: 'BHP', text: 'Apteczki pierwszej pomocy i punkty przemywania oczu kompletne oraz terminowo kontrolowane' },
          { id: 'bhp-5', category: 'BHP', text: 'Substancje chemiczne przechowywane w atestowanych pojemnikach z aktualnymi kartami SDS' },
          { id: 'bhp-6', category: 'BHP', text: 'Sprawność osłon części ruchomych, wyłączników E-STOP i blokad bezpieczeństwa na urządzeniach BHS/Cargo' },
          { id: 'bhp-7', category: 'S2 — Seiton', text: 'Czytelne wyznaczenie ciągów pieszych oddzielonych od ruchu wózków bagażowych i widłowych' },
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

    const cargoTpl = templates.find((t) => t.id === 'tpl-gdn-cargo');
    const cargoItems = cargoTpl.items.map((it) =>
      it.id === 'crg-3'
        ? {
            ...it,
            status: 'fail',
            priority: 'high',
            note: 'Dwa puste kontenery lotnicze ULD pozostawione poza żółtą linią pola odkładczego w strefie doków Cargo.',
            remediation: 'Przemieścić kontenery ULD na stanowisko buforowe B-2 oraz odświeżyć oznaczenia na posadzce.',
            photos: []
          }
        : { ...it, status: 'ok', note: 'Zweryfikowano na zmianie — zgodne ze standardem Cargo.', remediation: '', priority: 'normal', photos: [] }
    );

    const mroTpl = templates.find((t) => t.id === 'tpl-gdn-hangar-mro');
    const mroItems = mroTpl.items.map((it) =>
      it.id === 'mro-1'
        ? {
            ...it,
            status: 'fail',
            priority: 'normal',
            note: 'Brak dwóch kluczy nasadowych 10 mm na tablicy cieni 5S stanowiska B w Narzędziowni MRO.',
            remediation: 'Rozliczyć ewidencję wydań narzędzi i uzupełnić tablicę cieni 5S przed zamknięciem zmiany.',
            photos: []
          }
        : { ...it, status: 'ok', note: 'Zatoka MRO wolna od FOD, podesty zabezpieczone.', remediation: '', priority: 'normal', photos: [] }
    );

    const ftTpl = templates.find((t) => t.id === 'tpl-gdn-fasttrack');
    const ftItems = ftTpl.items.map((it) => ({
      ...it,
      status: 'ok',
      note: 'Przepustowość SLA < 5 min, pełny standard 100%.',
      remediation: '',
      priority: 'normal',
      photos: []
    }));

    const landTpl = templates.find((t) => t.id === 'tpl-gdn-landside');
    const landItems = landTpl.items.map((it) =>
      it.id === 'lnd-1'
        ? { ...it, status: 'ok', note: 'Posadzka i wyspy Check-in w wysokim standardzie.', remediation: '', priority: 'normal', photos: [] }
        : { ...it, status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] }
    );

    const nonSchTpl = templates.find((t) => t.id === 'tpl-gdn-nonschengen');
    const nonSchItems = nonSchTpl.items.map((it) =>
      it.id === 'ns3'
        ? {
            ...it,
            status: 'fail',
            priority: 'high',
            note: 'Brak dwóch słupków kolejkowych Priority przy bramce Non-Schengen G27 przed odlotem.',
            remediation: 'Uzupełnić słupki taśmowe i odnowić oznaczenie kierunkowskazów Non-Schengen.',
            photos: [photoGateTapeBefore]
          }
        : { ...it, status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] }
    );

    const audits = [
      {
        id: 'GDN-AUD-2026-0923',
        templateId: 'tpl-gdn-fasttrack',
        templateName: 'Audyt Fast Track — Korytarz Priorytetowy',
        is5S: false,
        auditType: 'avsec',
        zoneId: 'fasttrack',
        location: 'Fast Track • Korytarz Priorytetowy',
        flightReg: 'FAST TRACK • SLA',
        auditor: 'Marek Kowalczyk (Audytor Działowy)',
        auditorDepartment: 'Kontrola Bezpieczeństwa (Security)',
        receiver: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        executiveNote: '100% zgodności korytarza Fast Track: czas przejścia < 5 min, czytniki e-Gate i bufor kuwet wzorowe.',
        completedAt: shiftDateTimeISO(0, 11, 20),
        score: 100,
        counts: { ok: 5, fail: 0, na: 0 },
        items: ftItems,
        auditorSignature: sigKowalski,
        receiverSignature: sigMgrSec
      },
      {
        id: 'GDN-AUD-2026-0922',
        templateId: 'tpl-gdn-hangar-mro',
        templateName: 'Audyt 5S Hangar MRO i Narzędziownia (Strefa Techniczna)',
        is5S: true,
        auditType: 'lean5s',
        zoneId: 'hangar_mro',
        location: 'Hangar MRO • Zatoka Techniczna & Narzędziownia',
        flightReg: 'SP-LWB • MRO CHECK A',
        auditor: 'inż. Dariusz Wójcik (Utrzymanie Ruchu)',
        auditorDepartment: 'Utrzymanie Ruchu',
        receiver: 'inż. D. Wójcik — Kierownik Hangaru MRO & UR',
        executiveNote: 'Zatoka MRO czysta (zero FOD), podesty przy samolocie w 100% zabezpieczone. Uzupełnić 2 klucze na tablicy cieni w Narzędziowni.',
        completedAt: shiftDateTimeISO(0, 10, 35),
        score: 83,
        counts: { ok: 5, fail: 1, na: 0 },
        items: mroItems,
        auditorSignature: sigKowalski,
        receiverSignature: sigMgrBhs
      },
      {
        id: 'GDN-AUD-2026-0921',
        templateId: 'tpl-gdn-cargo',
        templateName: 'Audyt Cargo i Logistyka — Magazyn, Doki & ULD',
        is5S: true,
        auditType: 'bhp',
        zoneId: 'cargo',
        location: 'Cargo i Logistyka • Doki Załadunkowe',
        flightReg: 'CARGO • DOK 1–3',
        auditor: 'Jan Kowalski (Audytor Wiodący)',
        auditorDepartment: 'Obsługa Bagażowa (BHS)',
        receiver: 'T. Zieliński — Kierownik Logistyki Cargo & BHS',
        executiveNote: 'Doki załadunkowe i regały wysokiego składowania w dobrym stanie. Przestawić 2 puste kontenery ULD na wyznaczone pole B-2.',
        completedAt: shiftDateTimeISO(0, 10, 15),
        score: 83,
        counts: { ok: 5, fail: 1, na: 0 },
        items: cargoItems,
        auditorSignature: sigKowalski,
        receiverSignature: sigMgrBhs
      },
      {
        id: 'GDN-AUD-2026-0920',
        templateId: 'tpl-gdn-security',
        templateName: 'Audyt Security Control — Linie Kontroli Bezpieczeństwa',
        is5S: false,
        auditType: 'avsec',
        zoneId: 'security',
        location: 'Security Control • Linia 2',
        flightReg: 'GDN T2 • PEAK 09:00',
        auditor: 'Jan Kowalski (Audytor Wiodący)',
        auditorDepartment: 'Kontrola Bezpieczeństwa (Security)',
        receiver: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        executiveNote: 'Przepustowość Security Control na wysokim poziomie (88% zgodności, kolejka < 7 min). Wymagana korekta widoczności oznaczenia Family Lane przy linii 2.',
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
        templateName: 'Audyt Schengen — Bramki Odlotów (G11–G24) & Rękawy PBB',
        is5S: false,
        auditType: 'ops',
        zoneId: 'schengen',
        location: 'Schengen • Bramki G15–G16',
        flightReg: 'LO3835 / SP-LVG',
        auditor: 'P. Zielińska (Audytor Działowy)',
        auditorDepartment: 'Operacje Terminalowe',
        receiver: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        executiveNote: 'Strefa Schengen G11–G24 gotowa operacyjnie i AVSEC. Zaplanowano jedynie cieniowanie pod 2 skanery BGR przy bramce G15.',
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
        templateName: 'Audyt Baggage Claim — Odbiór Bagażu & Karuzele BHS',
        is5S: true,
        auditType: 'lean5s',
        zoneId: 'baggage_claim',
        location: 'Baggage Claim • Karuzela 2',
        flightReg: 'BHS • SEKTOR B',
        auditor: 'Jan Kowalski (Audytor Wiodący)',
        auditorDepartment: 'Obsługa Bagażowa (BHS)',
        receiver: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        executiveNote: 'Wykryto zablokowane wyjście ewakuacyjne EW-3 w strefie Baggage Claim (priorytet krytyczny) oraz zabrudzenia przywieszkami na karuzeli 2.',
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
        templateName: 'Audyt Check-in — Hala Odlotów & Wyspy Odprawy',
        is5S: false,
        auditType: 'iso',
        zoneId: 'checkin',
        location: 'Check-in • Wyspy Odprawy 1–28',
        flightReg: 'CHECK-IN T2 • PRM',
        auditor: 'Anna Nowak (Audytor Działowy)',
        auditorDepartment: 'Jakość i ISO',
        receiver: 'A. Wiśniewska — Kierownik Terminalu Pasażerskiego T2',
        executiveNote: 'Wzrost jakości strefy Check-in do 100%: wszystkie wagi, windy PRM, automaty self-check-in i wyjścia ewakuacyjne całkowicie sprawne.',
        completedAt: shiftDateTimeISO(-1, 10, 30),
        score: 100,
        counts: { ok: 8, fail: 0, na: 0 },
        items: landItems,
        auditorSignature: sigNowak,
        receiverSignature: sigMgrLand
      },
      {
        id: 'GDN-AUD-2026-0916',
        templateId: 'tpl-gdn-nonschengen',
        templateName: 'Audyt Non-Schengen — Bramki G25–G32 & Pirs Wschodni',
        is5S: false,
        auditType: 'avsec',
        zoneId: 'non_schengen',
        location: 'Non-Schengen • Bramki G27–G28',
        flightReg: 'FR4102 / SP-RSM',
        auditor: 'P. Zielińska (AVSEC Quality Lead)',
        auditorDepartment: 'Kontrola Bezpieczeństwa (Security)',
        receiver: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        executiveNote: 'Separacja strefy Non-Schengen (G25–G32) prawidłowa; wykryto powtarzalny brak 2 słupków Priority przy bramce G27.',
        completedAt: shiftDateTimeISO(-2, 16, 40),
        score: 83,
        counts: { ok: 5, fail: 1, na: 0 },
        items: nonSchItems,
        auditorSignature: sigZielinska,
        receiverSignature: sigMgrGates
      },
      {
        id: 'GDN-AUD-2026-0915',
        templateId: 'tpl-5s-lean-kissfly',
        templateName: 'Audyt 5S LEAN — Kiss & Fly (Podjazd T2)',
        is5S: true,
        auditType: 'lean5s',
        zoneId: 'kissfly',
        location: 'Kiss & Fly • Podjazd przed Terminalem T2',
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
        templateId: 'tpl-gdn-nonschengen',
        templateName: 'Audyt Non-Schengen — Bramki G25–G32 & Pirs Wschodni',
        is5S: false,
        auditType: 'ops',
        zoneId: 'non_schengen',
        location: 'Non-Schengen • Bramka G27',
        flightReg: 'W61605 / HA-LYG',
        auditor: 'P. Zielińska (Audytor Działowy)',
        auditorDepartment: 'Operacje Terminalowe',
        receiver: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        executiveNote: 'Poprzednia kontrola bramki G27 — wykryto brak słupków Priority przed odlotem.',
        completedAt: shiftDateTimeISO(-6, 15, 0),
        score: 83,
        counts: { ok: 5, fail: 1, na: 0 },
        items: gatesItemsPrev,
        auditorSignature: sigZielinska,
        receiverSignature: sigMgrGates
      },
      {
        id: 'GDN-AUD-2026-0911',
        templateId: 'tpl-gdn-bhs',
        templateName: 'Audyt Baggage Claim — Odbiór Bagażu & Karuzele BHS',
        is5S: true,
        auditType: 'bhp',
        zoneId: 'baggage_claim',
        location: 'Baggage Claim • Karuzela 2',
        flightReg: 'BHS • SEKTOR B',
        auditor: 'Jan Kowalski (Audytor Wiodący)',
        auditorDepartment: 'BHP / EHS',
        receiver: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        executiveNote: 'Wcześniejszy przegląd 5S Baggage Claim — zabrudzenia foliami przy fotokomórce linii 2.',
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
        templateName: 'Audyt 5S LEAN — Kiss & Fly (Podjazd T2)',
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
        templateName: 'Audyt Jakości — Security Control',
        title: 'AUDYT JAKOŚCI — SECURITY CONTROL',
        date: shiftDateISO(0),
        time: '13:30',
        endTime: '14:45',
        location: 'Security Control • Linia 2',
        auditor: 'J. Kowalski (Audytor Wiodący)',
        recurrence: 'daily',
        seriesId: 'SER-GDN-SEC',
        status: 'planned'
      },
      {
        id: 'SCH-202',
        zoneId: 'schengen',
        deptId: 'ops',
        templateId: 'tpl-gate-boarding',
        templateName: 'Audyt Schengen — Bramki Odlotów (G11–G24)',
        title: 'AUDYT OPERACYJNY — SCHENGEN G11–G24',
        date: shiftDateISO(1),
        time: '08:15',
        endTime: '09:30',
        location: 'Schengen • Bramki G15–G16',
        auditor: 'P. Zielińska (AVSEC Quality Lead)',
        recurrence: 'daily',
        seriesId: 'SER-GDN-SCH',
        status: 'planned'
      },
      {
        id: 'SCH-203',
        zoneId: 'baggage_claim',
        deptId: 'bhp',
        templateId: 'tpl-gdn-bhp',
        templateName: 'Audyt BHP / EHS — Baggage Claim',
        title: 'AUDYT BHP/EHS — BAGGAGE CLAIM',
        date: shiftDateISO(1),
        time: '11:00',
        endTime: '12:30',
        location: 'Baggage Claim • Karuzele 1–4 & Wyjście EW-3',
        auditor: 'J. Kowalski (Audytor Wiodący)',
        recurrence: 'weekly',
        seriesId: 'SER-GDN-BHS',
        status: 'planned'
      },
      {
        id: 'SCH-204',
        zoneId: 'checkin',
        deptId: 'quality',
        templateId: 'tpl-gdn-landside',
        templateName: 'Audyt Jakości — Check-in',
        title: 'AUDYT JAKOŚCI — CHECK-IN 1–28',
        date: shiftDateISO(2),
        time: '10:00',
        endTime: '11:15',
        location: 'Check-in • Wyspy 1–28 & Punkt PRM',
        auditor: 'A. Nowak (Lean & Safety Manager)',
        recurrence: 'weekly',
        seriesId: 'SER-GDN-CHK',
        status: 'planned'
      },
      {
        id: 'SCH-205',
        zoneId: 'non_schengen',
        deptId: 'security_dept',
        templateId: 'tpl-gdn-nonschengen',
        templateName: 'Audyt Security — Non-Schengen G25–G32',
        title: 'AUDYT SECURITY — NON-SCHENGEN G25–G32',
        date: shiftDateISO(2),
        time: '14:00',
        endTime: '15:30',
        location: 'Non-Schengen • Bramki G25–G32',
        auditor: 'M. Kowalczyk (Security SOL)',
        recurrence: 'weekly',
        seriesId: 'SER-GDN-NSCH',
        status: 'planned'
      },
      {
        id: 'SCH-206',
        zoneId: 'hangar_mro',
        deptId: 'maintenance',
        templateId: 'tpl-gdn-hangar-mro',
        templateName: 'Audyt 5S — Hangar MRO i Narzędziownia',
        title: 'AUDYT UR & 5S — HANGAR MRO',
        date: shiftDateISO(3),
        time: '09:30',
        endTime: '11:00',
        location: 'Hangar MRO • Zatoka Techniczna & Tablice Cieni 5S',
        auditor: 'inż. D. Wójcik (Utrzymanie Ruchu)',
        recurrence: 'weekly',
        seriesId: 'SER-GDN-MRO',
        status: 'planned'
      },
      {
        id: 'SCH-207',
        zoneId: 'cargo',
        deptId: 'bhs_dept',
        templateId: 'tpl-gdn-cargo',
        templateName: 'Audyt Cargo i Logistyka — Doki & ULD',
        title: 'AUDYT LOGISTYKI — CARGO & ULD',
        date: shiftDateISO(3),
        time: '13:00',
        endTime: '14:15',
        location: 'Cargo i Logistyka • Doki Załadunkowe',
        auditor: 'T. Zieliński (Cargo & BHS)',
        recurrence: 'weekly',
        seriesId: 'SER-GDN-CRG',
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
        id: 'CAPA-GDN-103',
        zoneId: 'security',
        deptId: 'lean',
        weightPct: 14,
        category: 'S2 — Seiton',
        priority: 'high',
        title: 'Zasłonięty kaseton i brak wyznaczonego pola stojaków Family Lane na Linii 2',
        remediation: 'Przesunąć stojak mobilny poza oś wejścia i zamontować podwieszany kaseton Family Lane.',
        owner: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        location: 'Security Control • Linia 2',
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
        weightPct: 12,
        category: 'SLA & Kolejki',
        priority: 'high',
        title: 'Brak automatycznego alertu otwarcia linii rezerwowej przy kolejce >18 PAX w Security Control',
        remediation: 'Wdrożyć automatyczny alert otwarcia dodatkowej linii RTG w panelu dyżurnego SOL.',
        owner: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        location: 'Security Control • Linie 1–10',
        dueDate: shiftDateISO(1),
        auditRef: 'GDN-AUD-2026-0920',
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
        location: 'Security Control • Linia 3',
        dueDate: shiftDateISO(2),
        auditRef: 'GDN-AUD-2026-0920',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-101',
        zoneId: 'non_schengen',
        deptId: 'lean',
        weightPct: 14,
        category: 'S2 — Seiton',
        priority: 'high',
        title: 'Brak oznaczeń postojowych słupków Priority przy bramce G27 Non-Schengen (zweryfikowane)',
        remediation: 'Dostarczono 6 nowych słupków z taśmą Priority oraz wyznaczono pole postojowe naklejkami.',
        owner: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        location: 'Non-Schengen • Bramka G27',
        dueDate: shiftDateISO(1),
        auditRef: 'GDN-AUD-2026-0916',
        status: 'verified',
        verifiedAt: shiftDateTimeISO(0, 10, 5),
        beforePhoto: photoGateTapeBefore,
        afterPhoto: photoGateTapeAfter
      },
      {
        id: 'CAPA-GDN-112',
        zoneId: 'schengen',
        deptId: 'lean',
        weightPct: 14,
        category: 'S1 — Seiri',
        priority: 'medium',
        title: 'Nieaktualne naklejki przewoźników i brak cieniowanego miejsca na skanery przy bramce G15',
        remediation: 'Usunąć stare oznaczenia linii i nakleić wydzielone pola na 2 skanery boardingowe w pirsie Schengen.',
        owner: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        location: 'Schengen • Bramka G15',
        dueDate: shiftDateISO(3),
        auditRef: 'GDN-AUD-2026-0919',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-113',
        zoneId: 'border_control',
        deptId: 'quality',
        weightPct: 12,
        category: 'FIDS & Informacja',
        priority: 'medium',
        title: 'Słaby kontrast kierunkowskazu „All Passports / EU e-Gate” nad strefą Border Control',
        remediation: 'Wymienić panel kierunkowy na wersję o podwyższonym kontraście z podświetleniem LED.',
        owner: 'M. Kowalczyk — Kierownik Kontroli Bezpieczeństwa SOL',
        location: 'Border Control • Kabiny Graniczne',
        dueDate: shiftDateISO(5),
        auditRef: 'GDN-AUD-2026-0916',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-114',
        zoneId: 'schengen',
        deptId: 'bhp',
        weightPct: 6,
        category: 'BHP / EHS',
        priority: 'medium',
        title: 'Taśma antypoślizgowa na progu wejściowym rękawa PBB stanowiska G14 (zweryfikowane)',
        remediation: 'Naklejono nowy pas taśmy kontrastowej żółto-czarnej na progu PBB zgodnie ze standardem BHP.',
        owner: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        location: 'Schengen • Rękaw G14',
        dueDate: shiftDateISO(2),
        auditRef: 'GDN-AUD-2026-0919',
        status: 'verified',
        verifiedAt: shiftDateTimeISO(0, 9, 20),
        beforePhoto: photoGateTapeBefore,
        afterPhoto: photoGateTapeAfter
      },
      {
        id: 'CAPA-GDN-115',
        zoneId: 'non_schengen',
        deptId: 'ops',
        weightPct: 9,
        category: 'Operacje Boarding',
        priority: 'medium',
        title: 'Opóźnione otwarcie drugiej bramki dla strefy Priority przy rejsach Non-Schengen > 180 PAX',
        remediation: 'Uruchamiać drugi czytnik 25 min przed STD zgodnie z procedurą T2-OPS.',
        owner: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        location: 'Non-Schengen • G27',
        dueDate: shiftDateISO(3),
        auditRef: 'GDN-AUD-2026-0916',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-104',
        zoneId: 'baggage_claim',
        deptId: 'bhp',
        weightPct: 24,
        category: 'BHP',
        priority: 'critical',
        title: 'Zablokowane wyjście ewakuacyjne EW-3 paletami i zastawiony przycisk E-STOP w Baggage Claim',
        remediation: 'Usunąć palety ze światła drzwi EW-3, odblokować E-STOP, namalować strefę wyłączoną oraz przeszkolić zmianę B.',
        owner: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        location: 'Baggage Claim • Wyjście EW-3',
        dueDate: shiftDateISO(0),
        auditRef: 'GDN-AUD-2026-0918',
        status: 'open',
        beforePhoto: photoBhsPalletBefore,
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-102',
        zoneId: 'baggage_claim',
        deptId: 'lean',
        weightPct: 18,
        category: 'S3 — Seiso',
        priority: 'high',
        title: 'Zalegające folie i zerwane przywieszki pod fotokomórką karuzeli 2 + wytarte linie ciągów',
        remediation: 'Wprowadzić 5-minutowy obchód 5S po fali porannej, ustawić kosz i odnowić linie żółte na posadzce.',
        owner: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        location: 'Baggage Claim • Karuzela 2',
        dueDate: shiftDateISO(3),
        auditRef: 'GDN-AUD-2026-0918',
        status: 'open',
        beforePhoto: photoKFSignage,
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-121',
        zoneId: 'baggage_claim',
        deptId: 'bhs_dept',
        weightPct: 11,
        category: 'Obsługa BHS',
        priority: 'high',
        title: 'Brak etykiet kierunkowych na wózkach bagażowych przy karuzeli odbiorczej nr 1',
        remediation: 'Uzupełnić kosze z czytelnymi etykietami relacyjnymi i oznaczyć strefę odstawczą.',
        owner: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        location: 'Baggage Claim • Karuzela 1',
        dueDate: shiftDateISO(3),
        auditRef: 'GDN-AUD-2026-0918',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-122',
        zoneId: 'baggage_claim',
        deptId: 'maintenance',
        weightPct: 10,
        category: 'Utrzymanie Ruchu',
        priority: 'medium',
        title: 'Zwiększony hałas łożyska na zakręcie przenośnika taśmowego B-04 przy karuzeli nr 4',
        remediation: 'Zaplanować smarowanie i wymianę rolki prowadzącej w przerwie nocnej.',
        owner: 'T. Zieliński — Kierownik Sortowni Bagażu BHS',
        location: 'Baggage Claim • Przenośnik B-04',
        dueDate: shiftDateISO(4),
        auditRef: 'GDN-AUD-2026-0918',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-118',
        zoneId: 'checkin',
        deptId: 'quality',
        weightPct: 10,
        category: 'Dostępność PRM',
        priority: 'medium',
        title: 'Brak dodatkowego piktogramu kierunkowego do punktu asysty PRM przy wyspie Check-in 1',
        remediation: 'Zamontować podwieszany piktogram PRM nad wyspą check-in nr 1.',
        owner: 'A. Wiśniewska — Kierownik Terminalu Pasażerskiego T2',
        location: 'Check-in • Wyspa 1–6',
        dueDate: shiftDateISO(5),
        auditRef: 'GDN-AUD-2026-0917',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-119',
        zoneId: 'arrivals',
        deptId: 'lean',
        weightPct: 8,
        category: 'S3 — Seiso',
        priority: 'medium',
        title: 'Przepełniona zatoka zwrotu wózków bagażowych przy punkcie spotkań Arrivals',
        remediation: 'Zwiększyć rotację zbiórki wózków do 1× na 20 minut w godzinach fali przylotów.',
        owner: 'A. Wiśniewska — Kierownik Terminalu Pasażerskiego T2',
        location: 'Arrivals • Punkt spotkań',
        dueDate: shiftDateISO(4),
        auditRef: 'GDN-AUD-2026-0917',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-123',
        zoneId: 'cargo',
        deptId: 'bhs_dept',
        weightPct: 14,
        category: 'Cargo / ULD',
        priority: 'high',
        title: 'Dwa kontenery ULD pozostawione poza żółtą linią pola odkładczego w strefie doków Cargo',
        remediation: 'Przemieścić ULD do wyznaczonej strefy B-2 i odmalować pasy buforowe przed bramą dokową nr 2.',
        owner: 'T. Zieliński — Kierownik Logistyki Cargo & BHS',
        location: 'Cargo i Logistyka • Doki 1–3',
        dueDate: shiftDateISO(2),
        auditRef: 'GDN-AUD-2026-0921',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-124',
        zoneId: 'hangar_mro',
        deptId: 'lean',
        weightPct: 12,
        category: 'S2 — Seiton',
        priority: 'medium',
        title: 'Brak dwóch kluczy nasadowych 10 mm na tablicy cieni 5S w Narzędziowni MRO',
        remediation: 'Zweryfikować kartę wydań narzędzi z nocnej zmiany i uzupełnić tablicę cieni 5S.',
        owner: 'inż. D. Wójcik — Kierownik Hangaru MRO & UR',
        location: 'Hangar MRO i Narzędziownia • Stanowisko B',
        dueDate: shiftDateISO(2),
        auditRef: 'GDN-AUD-2026-0922',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      },
      {
        id: 'CAPA-GDN-125',
        zoneId: 'bus_gates',
        deptId: 'ops',
        weightPct: 9,
        category: 'Bus Gates / Airside',
        priority: 'medium',
        title: 'Brak aktualnego oznaczenia kierunku stanowiska płytowego nr 18 przy bramce autobusowej',
        remediation: 'Zaktualizować tabliczkę relacyjną przy zejściu do autobusu COBUS.',
        owner: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        location: 'Bus Gates & Płyta Airside • Stanowisko B1',
        dueDate: shiftDateISO(3),
        auditRef: 'GDN-AUD-2026-0916',
        status: 'open',
        beforePhoto: '',
        afterPhoto: ''
      }
    ];

    const mapPins = [
      {
        id: 'PIN-1',
        zoneId: 'baggage_claim',
        xPct: 74,
        yPct: 72,
        title: 'Zablokowane wyjście EW-3 w Baggage Claim',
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
        zoneId: 'non_schengen',
        xPct: 68,
        yPct: 24,
        title: 'Gate G27: Uzupełnione słupki Priority (Zweryfikowano)',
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
      },
      {
        id: 'PIN-5',
        zoneId: 'cargo',
        xPct: 86,
        yPct: 58,
        title: 'Kontenery ULD poza linią w dokach Cargo',
        priority: 'high',
        capaId: 'CAPA-GDN-123',
        status: 'open'
      },
      {
        id: 'PIN-6',
        zoneId: 'hangar_mro',
        xPct: 14,
        yPct: 28,
        title: 'Tablica cieni 5S — brak klucza 10 mm',
        priority: 'medium',
        capaId: 'CAPA-GDN-124',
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
        zoneId: 'schengen',
        title: 'Naklejki cieniowane pod 2 skanery i kosz na okładki kart boardingowych przy G15',
        description: 'Stałe miejsce odkładcze na ladzie skraca czas przygotowania stanowiska przed boardingiem o ok. 3 minuty.',
        author: 'Tomasz Lewandowski (Lean & Ciągłe Doskonalenie)',
        status: 'implemented',
        votes: 19,
        createdAt: shiftDateTimeISO(-5, 11, 20)
      },
      {
        id: 'KZN-103',
        deptId: 'quality',
        zoneId: 'checkin',
        title: 'Wyższy kontrast piktogramu punktu asysty PRM przy wejściu głównym Check-in',
        description: 'Dodatkowy kaseton naprowadzający od strony Kiss & Fly ułatwi szybkie odnalezienie punktu PRM.',
        author: 'Karolina Wiśniewska (Jakość i ISO)',
        status: 'new',
        votes: 11,
        createdAt: shiftDateTimeISO(-1, 9, 15)
      },
      {
        id: 'KZN-104',
        deptId: 'bhp',
        zoneId: 'baggage_claim',
        title: 'Żółto-czarne pasy buforowe na posadzce wokół przycisków E-STOP w Baggage Claim',
        description: 'Wyraźne strefy bez składowania zagwarantują 100% widoczności i dostępu do wyłącznika awaryjnego.',
        author: 'Jan Kowalski (BHP / EHS)',
        status: 'review',
        votes: 17,
        createdAt: shiftDateTimeISO(-1, 14, 40)
      },
      {
        id: 'KZN-105',
        deptId: 'ops',
        zoneId: 'fasttrack',
        title: 'Podświetlane strzałki kierunkowe baby blue w korytarzu Fast Track',
        description: 'Pasażerowie z priorytetem od razu kierują się na dedykowaną linię bez dopytywania obsługi.',
        author: 'M. Szymańska (Operacje Terminalowe)',
        status: 'implemented',
        votes: 16,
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
        zoneId: 'cargo',
        title: 'Kolorowe etykiety magnetyczne na kontenerach ULD przy dokach Cargo',
        description: 'Ułatwiają natychmiastową identyfikację statusu załadunku (SPX / gotowy do podstawienia).',
        author: 'Tomasz Zieliński (Cargo & Obsługa BHS)',
        status: 'new',
        votes: 12,
        createdAt: shiftDateTimeISO(-2, 16, 0)
      },
      {
        id: 'KZN-108',
        deptId: 'maintenance',
        zoneId: 'hangar_mro',
        title: 'Dwukolorowe wkłady piankowe (baby blue / biały) na szafki w Narzędziowni MRO',
        description: 'Brak dowolnego klucza widać z odległości 5 metrów podczas kontroli FOD po przeglądzie samolotu.',
        author: 'inż. Dariusz Wójcik (Hangar MRO & UR)',
        status: 'review',
        votes: 21,
        createdAt: shiftDateTimeISO(-2, 12, 0)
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
