/* FlyAu — Executive SPA Controller:
   - Baby Blue Sidebar Navigation
   - Centered Executive Start Screen & Upgraded Zone / Cross-Zone Dashboards
   - Full-Screen Dedicated Audit Studio (Step-by-step + Live Camera + Remediation Notes + Signatures)
   - Immediate Dual Report Center (Board Executive Brief + Area Manager Photo Action Plan)
*/

(function () {
  const STORAGE_KEY = 'flyau_gdn_state_v7';
  const V4_STORAGE_KEY = 'flyau_gdn_state_v4';
  const LEGACY_STORAGE_KEY = 'flyau_epgd_state_v3';
  const DRAFT_STORAGE_KEY = 'flyau_gdn_active_draft';
  const {
    AUDIT_TYPES,
    DEPARTMENTS_PALETTE,
    CORE_ANALYTICS_ZONE_IDS,
    ZONE_COLORS_PALETTE,
    getZoneColorMeta,
    KAIZEN_QUOTES,
    buildSeedData,
    createSimulatedEvidencePhoto,
    FIVE_S_PILLARS,
    DEFAULT_ICON,
    QR_ZONES_CATALOG,
    getDefaultZones,
    getDefaultTemplates,
    resolveTemplateForZoneAndDept,
    inferDeptIdFromAuditOrCapa
  } = window.FlyAuData;

  let state = loadState();
  let ZONES = state.zones;
  let TEMPLATES = state.templates;
  let boardroomMode = false;
  let startTab = 'overview'; // 'overview' | 'progress'
  let startAreaFilter = 'all'; // 'all' | 'alerts' | 'recurring'
  let startAuditTypeFilter = 'all';
  let expandedStartZoneId = null;
  let expandedZoneKpi = { zoneId: null, deptId: null };
  let analyticsFilter = { zoneId: 'all', deptId: 'all', status: 'all' };
  let analyticsPerspective = 'both'; // 'both' | 'zones' | 'depts'
  let selectedZonesHubId = 'kissfly';
  let selectedDeptsHubId = 'lean';
  let kaizenQuoteIdx = 0;
  let planeSpinPaused = false;
  let calendarDeptFilter = 'all';
  let calPopoverHideTimer = null;
  const sidebarAccordionState = { zones: false, depts: false };

  // Template & Zone Builder state
  let builderState = {
    selectedTemplateId: null,
    draft: null,
    zoneForm: null // null | { mode: 'new' | 'edit', data: {...} }
  };
  let currentRoute = { view: 'start', zoneId: null };

  // Analytics compare state
  let compareState = {
    mode: 'all', // 'all' | 'pair' | 'custom'
    zoneA: 'kissfly',
    zoneB: 'security',
    selectedZones: ZONES.map((z) => z.id),
    charts: []
  };

  // Calendar state
  let calendarState = {
    mode: 'month',
    cursorDate: new Date()
  };

  // Full-Screen Audit Studio state
  let studio = {
    open: false,
    mode: 'step', // 'step' | 'list' | 'finalize'
    activeIndex: 0,
    metaExpanded: true,
    draft: null,
    sigAuditor: null,
    sigReceiver: null,
    sigAuditorData: '',
    sigReceiverData: ''
  };

  // Live Camera state
  let cameraSession = {
    stream: null,
    targetItemIndex: null
  };

  // Dual Reports Center state
  let reportCenter = {
    auditId: null,
    activeTab: 'board' // 'board' | 'manager'
  };

  // EPGD Live Telemetry & Weather state
  let telemetryState = {
    temp: 11.5,
    windKt: 8,
    windKmh: 15,
    weatherCode: 2,
    conditionLabel: 'Częściowe zachmurzenie',
    icon: '⛅',
    isLive: false,
    lastUpdated: null,
    error: null
  };

  // Interactive filter states (Zero Dead Clicks)
  let startFilter = { query: '', zoneId: 'all', status: 'all' }; // status: 'all' | 'ok' | 'alerts' | 'photos'
  let zoneFilter = { query: '', status: 'all', capaOnlyCritical: false };
  let studioListFilter = { query: '', status: 'all', category: 'all', expandedIdx: null };

  // ---------- Persistence (Offline-First LocalStorage + IndexedDB Mirror) ----------
  function updateOfflineSyncPill() {
    const pill = document.getElementById('offline-sync-pill');
    const txt = document.getElementById('offline-sync-text');
    if (!pill || !txt) return;
    const online = navigator.onLine !== false;
    const nowTime = new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
    if (online) {
      pill.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-[11px] font-medium';
      txt.textContent = `Zapisano lokalnie • ${nowTime}`;
    } else {
      pill.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] text-[11px] font-medium';
      txt.textContent = `Tryb offline • Zapis lokalny aktywny (${nowTime})`;
    }
  }

  function ensureLatestTemplatesAndFields(targetState) {
    const defaultZonesById = new Map(getDefaultZones().map((z) => [z.id, z]));
    targetState.zones = (targetState.zones || []).map((z) => {
      const defZ = defaultZonesById.get(z.id);
      return {
        ...z,
        departmentKpis: Array.isArray(z.departmentKpis) && z.departmentKpis.length ? z.departmentKpis : defZ ? defZ.departmentKpis : undefined
      };
    });
    const defaults = getDefaultTemplates();
    const byId = new Map(defaults.map((t) => [t.id, t]));
    targetState.templates = (targetState.templates || []).map((t) => ({
      ...t,
      auditType: t.auditType || (byId.get(t.id) && byId.get(t.id).auditType) || (t.is5S ? 'lean5s' : 'ops')
    }));
    const existingTplIds = new Set(targetState.templates.map((t) => t.id));
    defaults.forEach((defTpl) => {
      if (!existingTplIds.has(defTpl.id)) targetState.templates.push(defTpl);
    });
    const seedData = buildSeedData();
    const seedAuditsById = new Map(seedData.audits.map((a) => [a.id, a]));
    targetState.audits = (targetState.audits || []).map((a) => {
      const seedMatch = seedAuditsById.get(a.id);
      return {
        ...a,
        auditorDepartment: a.auditorDepartment || (seedMatch && seedMatch.auditorDepartment) || 'Operacje Terminalowe',
        auditType: a.auditType || (seedMatch && seedMatch.auditType) || (a.is5S ? 'lean5s' : 'ops'),
        deptId: a.deptId || (seedMatch && seedMatch.deptId) || inferDeptIdFromAuditOrCapa(a)
      };
    });

    const seedCapaById = new Map(seedData.capa.map((c) => [c.id, c]));
    targetState.capa = (targetState.capa || []).map((c) => {
      const seedMatch = seedCapaById.get(c.id);
      return {
        ...c,
        deptId: c.deptId || (seedMatch && seedMatch.deptId) || inferDeptIdFromAuditOrCapa(c),
        weightPct: Number(c.weightPct || (seedMatch && seedMatch.weightPct) || 10)
      };
    });
    const existingCapaIds = new Set(targetState.capa.map((c) => c.id));
    seedData.capa.forEach((sc) => {
      if (!existingCapaIds.has(sc.id)) targetState.capa.push(sc);
    });

    const seedSchedById = new Map(seedData.scheduled.map((s) => [s.id, s]));
    targetState.scheduled = (targetState.scheduled || []).map((s) => {
      const seedMatch = seedSchedById.get(s.id);
      return {
        ...s,
        deptId: s.deptId || (seedMatch && seedMatch.deptId) || inferDeptIdFromAuditOrCapa(s),
        endTime: s.endTime || (seedMatch && seedMatch.endTime) || '',
        title: s.title || (seedMatch && seedMatch.title) || ''
      };
    });
    const existingSchedIds = new Set(targetState.scheduled.map((s) => s.id));
    seedData.scheduled.forEach((ss) => {
      if (!existingSchedIds.has(ss.id)) targetState.scheduled.push(ss);
    });

    if (!Array.isArray(targetState.kaizenIdeas) || targetState.kaizenIdeas.length === 0) {
      targetState.kaizenIdeas = seedData.kaizenIdeas || [];
    }
    return targetState;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.audits) && Array.isArray(parsed.scheduled) && Array.isArray(parsed.capa)) {
          if (!Array.isArray(parsed.zones) || parsed.zones.length === 0) parsed.zones = getDefaultZones();
          if (!Array.isArray(parsed.templates)) parsed.templates = getDefaultTemplates();
          if (!Array.isArray(parsed.mapPins)) parsed.mapPins = buildSeedData().mapPins;
          if (typeof parsed.customMapImage !== 'string') parsed.customMapImage = '';
          return ensureLatestTemplatesAndFields(parsed);
        }
      }
    } catch (e) {
      console.warn('FlyAu localStorage read warning:', e);
    }
    const seed = buildSeedData();
    saveState(seed);
    return seed;
  }

  function saveState(nextState = state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      if (window.FlyAuFieldTools && window.FlyAuFieldTools.saveOfflineSnapshot) {
        window.FlyAuFieldTools.saveOfflineSnapshot('gdn_state', nextState);
      }
      updateOfflineSyncPill();
    } catch (e) {
      console.warn('FlyAu localStorage quota warning:', e);
      showToast('Pamięć przeglądarki jest bliska limitu — starsze zdjęcia mogły zostać skompresowane.', 'info');
    }
  }

  // ---------- Utilities ----------
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getZone(zoneId) {
    const z = ZONES.find((zz) => zz.id === zoneId) || ZONES[0];
    if (z && !z.icon) z.icon = DEFAULT_ICON;
    return z;
  }

  function getTemplate(tplId) {
    return TEMPLATES.find((t) => t.id === tplId) || TEMPLATES[0];
  }

  function toISODateLocal(d) {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function formatHumanDate(isoDateStr) {
    if (!isoDateStr) return '';
    const [y, m, d] = isoDateStr.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const todayStr = toISODateLocal(new Date());
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = toISODateLocal(tomorrow);

    const formatted = dt.toLocaleDateString('pl-PL', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    if (isoDateStr === todayStr) return `Dziś • ${formatted}`;
    if (isoDateStr === tomorrowStr) return `Jutro • ${formatted}`;
    return formatted;
  }

  function formatShortDateTime(isoStr) {
    try {
      const d = new Date(isoStr);
      return (
        d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
        ' • ' +
        d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })
      );
    } catch (e) {
      return isoStr;
    }
  }

  function getGreeting() {
    const h = new Date().getHours();
    return h >= 5 && h < 18 ? 'Dzień dobry' : 'Dobry wieczór';
  }

  function countAuditPhotos(audit) {
    let total = 0;
    (audit.items || []).forEach((it) => {
      total += window.FlyAuPDF.getItemPhotos(it).length;
    });
    return total;
  }

  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    const borderClass = type === 'error' ? 'border-l-4 border-red-500' : 'border-l-4 border-[#9AD4F5]';
    el.className = `pointer-events-auto bg-fly-ink text-white px-4 py-3.5 rounded-2xl shadow-2xl text-xs sm:text-sm font-semibold flex items-center gap-3 animate-view max-w-md ${borderClass}`;
    el.innerHTML = `
      <span class="w-2 h-2 rounded-full ${type === 'error' ? 'bg-red-400' : 'bg-[#9AD4F5]'} shrink-0"></span>
      <span>${escapeHtml(message)}</span>
    `;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3800);
  }

  function destroyCompareCharts() {
    if (compareState.charts && compareState.charts.length) {
      compareState.charts.forEach((c) => {
        try {
          c.destroy();
        } catch (e) {}
      });
      compareState.charts = [];
    }
  }

  // ---------- EPGD Live Weather (Open-Meteo) & CET/ZULU Real-Time Clock ----------
  function decodeWmoWeather(code) {
    const c = Number(code);
    if (c === 0) return { icon: '☀️', label: 'Bezchmurnie' };
    if (c >= 1 && c <= 3) return { icon: '⛅', label: 'Częściowe zachmurzenie' };
    if (c === 45 || c === 48) return { icon: '🌫', label: 'Mgła / zamglenie' };
    if (c >= 51 && c <= 67) return { icon: '🌧', label: 'Opady deszczu' };
    if (c >= 71 && c <= 77) return { icon: '❄️', label: 'Opady śniegu' };
    if (c >= 80 && c <= 82) return { icon: '🌦', label: 'Przelotne opady' };
    if (c >= 95) return { icon: '⛈', label: 'Burza w rejonie' };
    return { icon: '⛅', label: 'Warunki lotne VMC' };
  }

  function updateLiveClock() {
    const now = new Date();
    const localEl = document.getElementById('epgd-clock-local');
    const zuluEl = document.getElementById('epgd-clock-zulu');
    if (localEl) {
      try {
        const parts = new Intl.DateTimeFormat('pl-PL', {
          timeZone: 'Europe/Warsaw',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          timeZoneName: 'short'
        }).formatToParts(now);
        const h = parts.find((p) => p.type === 'hour')?.value || '00';
        const m = parts.find((p) => p.type === 'minute')?.value || '00';
        const s = parts.find((p) => p.type === 'second')?.value || '00';
        const tz = parts.find((p) => p.type === 'timeZoneName')?.value || 'CET';
        localEl.textContent = `${h}:${m}:${s} ${tz}`;
      } catch (e) {
        localEl.textContent = `${now.toLocaleTimeString('pl-PL')} CET`;
      }
    }
    if (zuluEl) {
      const uh = String(now.getUTCHours()).padStart(2, '0');
      const um = String(now.getUTCMinutes()).padStart(2, '0');
      const us = String(now.getUTCSeconds()).padStart(2, '0');
      zuluEl.textContent = `${uh}:${um}:${us} Z`;
    }
  }

  function renderTelemetryHeaderDOM() {
    const iconEl = document.getElementById('epgd-weather-icon');
    const tempEl = document.getElementById('epgd-weather-temp');
    const windEl = document.getElementById('epgd-weather-wind');
    const badgeEl = document.getElementById('epgd-weather-badge');
    if (iconEl) iconEl.textContent = telemetryState.icon;
    if (tempEl) tempEl.textContent = `${Number(telemetryState.temp).toFixed(1)}°C`;
    if (windEl) windEl.textContent = `${telemetryState.windKt} kt`;
    if (badgeEl) {
      badgeEl.textContent = telemetryState.isLive ? 'LIVE' : 'OFFLINE';
      badgeEl.className = telemetryState.isLive
        ? 'text-[10px] px-1.5 py-0.5 rounded bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] hidden sm:inline'
        : 'text-[10px] px-1.5 py-0.5 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706] hidden sm:inline';
    }
  }

  async function fetchEpgdWeather(manual = false) {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=54.3776&longitude=18.4662&current=temperature_2m,weather_code,wind_speed_10m';
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const cur = json && json.current;
      if (!cur || typeof cur.temperature_2m !== 'number') throw new Error('Brak danych current');

      const wmo = decodeWmoWeather(cur.weather_code);
      const windKmh = Math.round(Number(cur.wind_speed_10m || 0));
      telemetryState = {
        temp: Number(cur.temperature_2m),
        windKmh,
        windKt: Math.round(windKmh * 0.539957),
        weatherCode: cur.weather_code,
        conditionLabel: wmo.label,
        icon: wmo.icon,
        isLive: true,
        lastUpdated: new Date(),
        error: null
      };
      renderTelemetryHeaderDOM();
      if (manual) showToast('Odświeżono pogodę EPGD Gdańsk (Open-Meteo).');
    } catch (err) {
      telemetryState.isLive = false;
      telemetryState.error = err?.message || 'Offline';
      renderTelemetryHeaderDOM();
      if (manual) showToast('Tryb offline — wyświetlono dane zapasowe EPGD.', 'info');
    }
  }

  function initTelemetryBar() {
    updateLiveClock();
    renderTelemetryHeaderDOM();
    setInterval(updateLiveClock, 1000);
    fetchEpgdWeather(false);
    setInterval(() => fetchEpgdWeather(false), 600000);
  }

  // ---------- Quick Detail / Telemetry / Inspector Modal ----------
  function recalculateAuditMetrics(audit) {
    if (!audit || !Array.isArray(audit.items)) return;
    let ok = 0;
    let fail = 0;
    let na = 0;
    audit.items.forEach((it) => {
      if (it.status === 'ok') ok++;
      else if (it.status === 'fail') fail++;
      else na++;
    });
    const denom = ok + fail;
    audit.counts = { ok, fail, na };
    audit.score = denom > 0 ? Math.round((ok / denom) * 100) : 100;
  }

  function closeQuickDetailModal() {
    const modal = document.getElementById('quick-detail-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    modal.innerHTML = '';
  }

  function openTelemetryModal() {
    const modal = document.getElementById('quick-detail-modal');
    if (!modal) return;
    const syncedStr = telemetryState.lastUpdated
      ? telemetryState.lastUpdated.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : 'Dane bazowe (fallback)';

    modal.innerHTML = `
      <div class="chrome-modal w-full max-w-lg overflow-hidden animate-view">
        <div class="aero-glass-bar px-6 py-4 flex items-center justify-between rounded-t-[22px]">
          <div>
            <span class="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#0284C7]">TELEMETRIA LOTNISKOWA NA ŻYWO</span>
            <h3 class="text-lg font-extrabold text-fly-ink">Port Lotniczy Gdańsk (EPGD)</h3>
          </div>
          <button type="button" id="qd-close-btn" class="btn-action-outline px-2.5 py-1 rounded-lg text-xs">✕</button>
        </div>
        <div class="p-6 space-y-4">
          <div class="grid grid-cols-2 gap-3">
            <div class="aero-tile p-4">
              <span class="text-[10px] font-mono font-bold uppercase text-fly-muted">Pogoda (Open-Meteo)</span>
              <div class="flex items-center gap-2.5 mt-1.5">
                <span class="text-3xl">${telemetryState.icon}</span>
                <div>
                  <div class="font-mono text-xl font-extrabold text-fly-ink">${Number(telemetryState.temp).toFixed(1)}°C</div>
                  <div class="text-xs text-[#334155] font-semibold">${escapeHtml(telemetryState.conditionLabel)}</div>
                </div>
              </div>
            </div>
            <div class="aero-tile p-4">
              <span class="text-[10px] font-mono font-bold uppercase text-fly-muted">Wiatr przyziemny</span>
              <div class="font-mono text-xl font-extrabold text-fly-ink mt-1.5">${telemetryState.windKt} kt</div>
              <div class="text-xs font-mono text-fly-muted mt-0.5">${telemetryState.windKmh} km/h • 54.38°N 18.47°E</div>
            </div>
          </div>

          <div class="aero-tile-subtle p-4 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div>
              <span class="text-fly-muted">Status źródła:</span>
              <strong class="${telemetryState.isLive ? 'text-[#059669]' : 'text-[#D97706]'} ml-1">
                ${telemetryState.isLive ? 'LIVE API (Online)' : 'TRYB OFFLINE (Fallback)'}
              </strong>
            </div>
            <div class="text-fly-muted">Aktualizacja: <strong class="text-fly-ink">${escapeHtml(syncedStr)}</strong></div>
          </div>

          <div class="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" id="qd-refresh-weather" class="btn-led-primary px-4 py-2.5 rounded-xl text-xs">
              ↻ Odśwież dane z Open-Meteo
            </button>
            <button type="button" id="qd-close-footer" class="btn-action-outline px-4 py-2.5 rounded-xl text-xs">
              Zamknij
            </button>
          </div>
        </div>
      </div>
    `;
    modal.classList.remove('hidden');
    modal.classList.add('flex');

    document.getElementById('qd-close-btn')?.addEventListener('click', closeQuickDetailModal);
    document.getElementById('qd-close-footer')?.addEventListener('click', closeQuickDetailModal);
    document.getElementById('qd-refresh-weather')?.addEventListener('click', async () => {
      await fetchEpgdWeather(true);
      openTelemetryModal();
    });
  }

  function openAuditDetailModal(auditId) {
    const modal = document.getElementById('quick-detail-modal');
    const audit = state.audits.find((a) => a.id === auditId);
    if (!modal || !audit) return;

    const zone = getZone(audit.zoneId);
    const radius = 24;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (audit.score / 100) * circumference;

    modal.innerHTML = `
      <div class="chrome-modal w-full max-w-4xl overflow-hidden animate-view flex flex-col max-h-[90vh]">
        <div class="aero-glass-bar px-6 py-4 flex flex-wrap items-center justify-between gap-3 rounded-t-[22px] shrink-0">
          <div class="flex items-center gap-3.5">
            <div class="kpi-chrome-ring">
              <div class="kpi-chrome-ring-inner p-1">
                <svg class="w-12 h-12 -rotate-90" viewBox="0 0 56 56">
                  <circle cx="28" cy="28" r="${radius}" stroke="#E0F2FE" stroke-width="5" fill="none" />
                  <circle cx="28" cy="28" r="${radius}" class="svg-ring-progress" stroke="${audit.score >= 90 ? '#059669' : audit.score >= 80 ? '#0284C7' : '#DC2626'}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" fill="none" />
                </svg>
              </div>
            </div>
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-mono text-xs font-bold text-[#0284C7]">${escapeHtml(audit.id)}</span>
                <span class="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-[#DBEAFE] text-fly-ink font-semibold">${audit.score}% (${audit.counts.ok}/${audit.counts.ok + audit.counts.fail})</span>
                ${audit.flightReg ? `<span class="text-[11px] font-mono px-2 py-0.5 rounded bg-[#F0F9FF] text-[#334155]">${escapeHtml(audit.flightReg)}</span>` : ''}
              </div>
              <h3 class="text-base sm:text-lg font-extrabold text-fly-ink">${escapeHtml(audit.templateName)}</h3>
              <p class="text-xs text-fly-muted">${escapeHtml(zone.name)} • ${escapeHtml(audit.location)} • Kierownik: <strong class="text-fly-ink">${escapeHtml(audit.receiver)}</strong></p>
            </div>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <button type="button" id="qd-open-board" class="btn-executive-dark px-3.5 py-2 rounded-xl text-xs">🏛 One-Pager A4</button>
            <button type="button" id="qd-print-onepager" class="btn-led-primary px-3.5 py-2 rounded-xl text-xs">🖨 Drukuj PDF</button>
            <button type="button" id="qd-close-btn" class="btn-action-outline px-2.5 py-2 rounded-xl text-xs">✕</button>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto p-6 space-y-5">
          <!-- Inspector Quick Note -->
          <div class="aero-tile-subtle p-4 space-y-2">
            <label class="block text-[11px] font-extrabold uppercase tracking-wider text-[#0284C7]">
              Szybka notatka inspektora / Wniosek do Raportu Zarządu
            </label>
            <div class="flex flex-col sm:flex-row gap-2">
              <input id="qd-exec-note-input" type="text" value="${escapeHtml(audit.executiveNote || '')}" placeholder="Dodaj lub zaktualizuj komentarz do protokołu..." class="flex-1 px-3.5 py-2 rounded-xl bg-white border border-[#DBEAFE] text-xs sm:text-sm text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky" />
              <button type="button" id="qd-save-note-btn" class="btn-led-primary px-4 py-2 rounded-xl text-xs shrink-0">💾 Zapisz notatkę</button>
            </div>
          </div>

          <!-- Interactive Checkpoints List -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <h4 class="text-xs font-extrabold uppercase tracking-wider text-fly-muted">Punkty kontrolne (${(audit.items || []).length}) — kliknij status, aby zaktualizować wynik na żywo</h4>
            </div>
            <div class="divide-y divide-[#DBEAFE] border border-[#DBEAFE] rounded-2xl bg-white overflow-hidden">
              ${(audit.items || [])
                .map(
                  (it, i) => `
                  <div class="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F0F9FF]/60 transition-colors">
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-2">
                        <span class="font-mono text-[11px] font-bold text-fly-muted">#${String(i + 1).padStart(2, '0')}</span>
                        <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#EEF2FF] text-[#3730A3]">${escapeHtml(it.category)}</span>
                      </div>
                      <p class="text-xs sm:text-sm font-bold text-fly-ink mt-1">${escapeHtml(it.text)}</p>
                      ${it.note ? `<p class="text-xs text-fly-muted mt-0.5">${escapeHtml(it.note)}</p>` : ''}
                      ${it.remediation ? `<p class="text-xs text-[#0284C7] font-semibold mt-0.5">Naprawa: ${escapeHtml(it.remediation)}</p>` : ''}
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                      <button type="button" data-qd-status="ok" data-qd-idx="${i}" class="check-btn check-btn-ok ${it.status === 'ok' ? 'selected' : 'bg-white text-[#059669] border-[#A7F3D0]'} border px-2.5 py-1.5 rounded-lg text-[11px] font-bold">✓ Zgodne</button>
                      <button type="button" data-qd-status="fail" data-qd-idx="${i}" class="check-btn check-btn-fail ${it.status === 'fail' ? 'selected' : 'bg-white text-[#DC2626] border-[#FECACA]'} border px-2.5 py-1.5 rounded-lg text-[11px] font-bold">✕ Niezgodne</button>
                      <button type="button" data-qd-status="na" data-qd-idx="${i}" class="check-btn check-btn-na ${it.status === 'na' ? 'selected' : 'bg-white text-[#64748B] border-[#DBEAFE]'} border px-2.5 py-1.5 rounded-lg text-[11px] font-bold">N/D</button>
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    modal.classList.remove('hidden');
    modal.classList.add('flex');

    document.getElementById('qd-close-btn')?.addEventListener('click', closeQuickDetailModal);
    document.getElementById('qd-open-board')?.addEventListener('click', () => {
      closeQuickDetailModal();
      openDualReportsCenter(audit.id, 'board');
    });
    document.getElementById('qd-print-onepager')?.addEventListener('click', () => {
      closeQuickDetailModal();
      openDualReportsCenter(audit.id, 'board');
      setTimeout(() => window.print(), 220);
    });
    document.getElementById('qd-save-note-btn')?.addEventListener('click', () => {
      const inp = document.getElementById('qd-exec-note-input');
      audit.executiveNote = (inp?.value || '').trim();
      saveState();
      renderCurrentView();
      showToast(`Zapisano notatkę inspektora dla protokołu ${audit.id}.`);
    });

    modal.querySelectorAll('[data-qd-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-qd-idx'));
        const nextStatus = btn.getAttribute('data-qd-status');
        if (!audit.items[idx]) return;
        audit.items[idx].status = nextStatus;
        recalculateAuditMetrics(audit);
        saveState();
        openAuditDetailModal(audit.id);
        renderCurrentView();
        showToast(`Zaktualizowano punkt #${String(idx + 1).padStart(2, '0')} — nowa zgodność: ${audit.score}%.`);
      });
    });
  }

  function openOpenCapaSummaryModal(zoneIds) {
    const modal = document.getElementById('quick-detail-modal');
    if (!modal) return;
    const openItems = state.capa.filter((c) => zoneIds.includes(c.zoneId) && c.status === 'open');

    modal.innerHTML = `
      <div class="chrome-modal w-full max-w-3xl overflow-hidden animate-view flex flex-col max-h-[88vh]">
        <div class="aero-glass-bar px-6 py-4 flex items-center justify-between rounded-t-[22px]">
          <div>
            <span class="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#0284C7]">REJESTR NIEZGODNOŚCI CAPA</span>
            <h3 class="text-lg font-extrabold text-fly-ink">Aktywne zalecenia (${openItems.length})</h3>
          </div>
          <button type="button" id="qd-close-btn" class="btn-action-outline px-2.5 py-1 rounded-lg text-xs">✕</button>
        </div>
        <div class="flex-1 overflow-y-auto p-6 space-y-3">
          ${
            openItems.length === 0
              ? `<div class="p-8 text-center text-sm font-bold text-[#059669] bg-[#ECFDF5] rounded-2xl border border-[#A7F3D0]">✓ Brak aktywnych działań CAPA w wybranych strefach.</div>`
              : openItems
                  .map((c) => {
                    const z = getZone(c.zoneId);
                    return `
                      <div class="aero-tile p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div class="space-y-1">
                          <div class="flex items-center gap-2 flex-wrap">
                            <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-fly-ink text-[#BAE6FD]">${escapeHtml(z.shortName)}</span>
                            <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded ${c.priority === 'critical' ? 'status-alert' : 'status-warn'}">${escapeHtml(c.category)}</span>
                            <span class="text-xs font-mono text-fly-muted">${escapeHtml(c.id)}</span>
                          </div>
                          <p class="text-sm font-bold text-fly-ink">${escapeHtml(c.title)}</p>
                          <p class="text-xs text-fly-muted">Właściciel: <strong class="text-fly-ink">${escapeHtml(c.owner)}</strong> • Termin: <span class="font-mono">${escapeHtml(formatHumanDate(c.dueDate))}</span></p>
                        </div>
                        <div class="flex items-center gap-2 shrink-0">
                          <button type="button" data-qd-jump-zone="${z.id}" class="btn-action-outline px-3 py-1.5 rounded-lg text-xs">Strefa →</button>
                          <button type="button" data-qd-close-capa="${c.id}" class="btn-led-primary px-3 py-1.5 rounded-lg text-xs">✓ Zamknij</button>
                        </div>
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>
      </div>
    `;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.getElementById('qd-close-btn')?.addEventListener('click', closeQuickDetailModal);
    modal.querySelectorAll('[data-qd-jump-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const zId = btn.getAttribute('data-qd-jump-zone');
        closeQuickDetailModal();
        navigate('zone', { zoneId: zId });
      });
    });
    modal.querySelectorAll('[data-qd-close-capa]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cId = btn.getAttribute('data-qd-close-capa');
        const found = state.capa.find((x) => x.id === cId);
        if (found) {
          found.status = 'closed';
          saveState();
          renderSidebar();
          renderCurrentView();
          openOpenCapaSummaryModal(zoneIds);
          showToast(`Zamknięto zadanie CAPA ${cId}.`);
        }
      });
    });
  }

  // ---------- Zone Analytics ----------
  function computeZoneStats(zoneId) {
    const zone = getZone(zoneId);
    const zoneAudits = state.audits
      .filter((a) => a.zoneId === zoneId)
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));

    const avgScore =
      zoneAudits.length > 0
        ? Math.round(zoneAudits.reduce((acc, a) => acc + Number(a.score || 0), 0) / zoneAudits.length)
        : 100;

    const openCapa = state.capa.filter((c) => c.zoneId === zoneId && c.status === 'open');
    const criticalCapa = openCapa.filter((c) => c.priority === 'critical').length;

    const failByCategory = { FOD: 0, '5S': 0, BHP: 0, AVSEC: 0, OPS: 0 };
    let totalPhotos = 0;

    zoneAudits.forEach((audit) => {
      totalPhotos += countAuditPhotos(audit);
      (audit.items || []).forEach((it) => {
        if (it.status === 'fail') {
          const rawCat = String(it.category || '');
          const cat = /^S[1-5]\b|5S/i.test(rawCat)
            ? '5S'
            : failByCategory[rawCat] !== undefined
            ? rawCat
            : 'OPS';
          failByCategory[cat] += 1;
        }
      });
    });

    const todayStr = toISODateLocal(new Date());
    const zoneScheduled = state.scheduled.filter((s) => s.zoneId === zoneId);
    const overdueCount = zoneScheduled.filter((s) => s.status === 'planned' && s.date < todayStr).length;
    const timeliness = Math.max(72, Math.min(100, zone.onTimeRate - overdueCount * 4));

    return {
      zone,
      audits: zoneAudits,
      avgScore,
      openCapa,
      criticalCapa,
      failByCategory,
      totalFails: Object.values(failByCategory).reduce((a, b) => a + b, 0),
      totalPhotos,
      timeliness
    };
  }

  // ---------- Baby Blue Sidebar with Click-to-Expand/Collapse Obszary & Działy ----------
  function applySidebarAccordionState() {
    [
      { key: 'zones', liId: 'sidebar-group-zones', btnId: 'sidebar-zones-trigger', listId: 'sidebar-zones-list' },
      { key: 'depts', liId: 'sidebar-group-depts', btnId: 'sidebar-depts-trigger', listId: 'sidebar-depts-list' }
    ].forEach(({ key, liId, btnId, listId }) => {
      const isOpen = Boolean(sidebarAccordionState[key]);
      const li = document.getElementById(liId);
      const btn = document.getElementById(btnId);
      const list = document.getElementById(listId);
      if (li) li.classList.toggle('is-open', isOpen);
      if (btn) btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (list) {
        list.style.maxHeight = isOpen ? `${list.scrollHeight + 16}px` : '0px';
        list.style.opacity = isOpen ? '1' : '0';
        list.style.marginTop = isOpen ? '4px' : '0px';
        list.style.pointerEvents = isOpen ? 'auto' : 'none';
        list.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
      }
    });
  }

  function renderSidebar() {
    const zonesListEl = document.getElementById('sidebar-zones-list');
    if (zonesListEl) {
      zonesListEl.innerHTML =
        ZONES.map((z) => {
          const isActive =
            (currentRoute.view === 'zones-hub' && selectedZonesHubId === z.id) ||
            (currentRoute.view === 'zone' && currentRoute.zoneId === z.id);
          const openCount = state.capa.filter((c) => c.zoneId === z.id && c.status === 'open').length;
          return `
            <li>
              <button
                type="button"
                data-nav="zones-hub"
                data-zone="${z.id}"
                class="sidebar-subitem ${isActive ? 'active' : ''} w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs text-left"
              >
                <span class="flex items-center gap-2 min-w-0">
                  <span class="shrink-0 opacity-80">${z.icon}</span>
                  <span class="truncate">${escapeHtml(z.shortName || z.name)}</span>
                </span>
                ${
                  openCount > 0
                    ? `<span class="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-full ${
                        isActive ? 'bg-[#DBEAFE] text-[#1D4ED8]' : 'bg-[#F1F5F9] text-[#475569]'
                      }">${openCount}</span>`
                    : ''
                }
              </button>
            </li>
          `;
        }).join('') +
        `
          <li class="pt-1">
            <button
              type="button"
              data-action="quick-new-zone"
              class="sidebar-subitem w-full flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-[#2563EB] hover:bg-[#EFF6FF] text-left"
            >
              <span>+ Nowa strefa</span>
            </button>
          </li>
        `;
    }

    const deptsListEl = document.getElementById('sidebar-depts-list');
    if (deptsListEl) {
      deptsListEl.innerHTML = DEPARTMENTS_PALETTE.map((d) => {
        const isActive = currentRoute.view === 'departments-hub' && selectedDeptsHubId === d.id;
        return `
          <li>
            <button
              type="button"
              data-nav="departments-hub"
              data-dept="${d.id}"
              class="sidebar-subitem ${isActive ? 'active' : ''} w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-left"
            >
              <span class="w-2 h-2 rounded-full shrink-0" style="background-color:${d.color};"></span>
              <span class="truncate">${escapeHtml(d.shortName)}</span>
            </button>
          </li>
        `;
      }).join('');
    }

    document.querySelectorAll('[data-nav]').forEach((btn) => {
      if (!btn.classList.contains('nav-item')) return;
      const target = btn.getAttribute('data-nav');
      const zId = btn.getAttribute('data-zone');
      const active =
        (target === 'zone' && currentRoute.view === 'zone' && currentRoute.zoneId === zId) ||
        (target !== 'zone' && currentRoute.view === target);
      btn.classList.toggle('active', active);
    });

    const zonesTrigger = document.getElementById('sidebar-zones-trigger');
    if (zonesTrigger) {
      zonesTrigger.classList.toggle('active', currentRoute.view === 'zones-hub' || currentRoute.view === 'zone');
    }
    const deptsTrigger = document.getElementById('sidebar-depts-trigger');
    if (deptsTrigger) {
      deptsTrigger.classList.toggle('active', currentRoute.view === 'departments-hub');
    }

    const badge = document.getElementById('nav-upcoming-badge');
    if (badge) {
      const plannedCount = state.scheduled.filter((s) => s.status === 'planned').length;
      badge.textContent = plannedCount > 0 ? String(plannedCount) : '';
      badge.classList.toggle('hidden', plannedCount === 0);
    }

    const proofBadge = document.getElementById('nav-proof-badge');
    if (proofBadge) {
      const openProofs = state.capa.filter((c) => c.status === 'open').length;
      proofBadge.textContent = openProofs > 0 ? `${openProofs}` : 'OK';
    }

    const zonesCnt = document.getElementById('nav-zones-count');
    if (zonesCnt) zonesCnt.textContent = String(ZONES.length);
    const deptsCnt = document.getElementById('nav-depts-count');
    if (deptsCnt) deptsCnt.textContent = String(DEPARTMENTS_PALETTE.length);

    applySidebarAccordionState();
    renderSidebarUserCard();
  }

  function openAuthModal(initialTab = 'register') {
    if (!window.FlyAuAuth) return;
    window.FlyAuAuth.renderAuthGate((user) => {
      renderTopAuthSlot();
      renderSidebarUserCard();
      renderSidebar();
      renderCurrentView();
      showToast(`Zalogowano jako ${user.fullName} (${user.department}).`);
    }, initialTab);
  }

  function openAuditorProfile() {
    if (!window.FlyAuAuth) return;
    window.FlyAuAuth.openProfileModal({
      onUpdate(updated) {
        renderTopAuthSlot();
        renderSidebarUserCard();
        renderCurrentView();
        showToast(`Zaktualizowano profil: ${updated.fullName} (${updated.department}).`);
      },
      onSwitchAccount(switched) {
        renderTopAuthSlot();
        renderSidebarUserCard();
        renderCurrentView();
        showToast(`Przełączono konto na: ${switched.fullName} • ${switched.department}.`);
      },
      onLogout() {
        renderTopAuthSlot();
        renderSidebarUserCard();
        renderCurrentView();
        showToast('Wylogowano — pracujesz w trybie podglądu GDN.', 'info');
      }
    });
  }

  function renderTopAuthSlot() {
    const slot = document.getElementById('top-auth-slot');
    if (!slot || !window.FlyAuAuth) return;
    const u = window.FlyAuAuth.getCurrentUser();
    if (!u) {
      slot.innerHTML = `
        <button
          type="button"
          id="top-auth-btn"
          title="Załóż konto na e-mail służbowy lub zaloguj się jako audytor"
          class="px-3 py-1.5 rounded-lg bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] text-[#1D4ED8] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <span>👤</span>
          <span>Załóż konto / Zaloguj</span>
        </button>
      `;
      document.getElementById('top-auth-btn')?.addEventListener('click', () => openAuthModal('register'));
      return;
    }

    slot.innerHTML = `
      <button
        type="button"
        id="top-auth-profile-btn"
        title="Profil audytora: ${escapeHtml(u.fullName)} • ${escapeHtml(u.department)} (${escapeHtml(u.role)})"
        class="px-2.5 py-1 rounded-lg bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#60A5FA] text-xs inline-flex items-center gap-2 transition-colors cursor-pointer"
      >
        <span class="w-6 h-6 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] flex items-center justify-center text-[10px] font-bold shrink-0">
          ${escapeHtml(window.FlyAuAuth.getInitials(u.fullName))}
        </span>
        <span class="text-left leading-tight hidden md:inline">
          <span class="font-semibold text-[#0F172A] block text-[11px]">${escapeHtml(u.fullName)}</span>
          <span class="font-semibold text-[#3B82F6] block text-[10px]">${escapeHtml(u.department)}</span>
        </span>
        <span class="md:hidden font-semibold text-[#0F172A]">${escapeHtml(window.FlyAuAuth.getInitials(u.fullName))}</span>
      </button>
    `;
    document.getElementById('top-auth-profile-btn')?.addEventListener('click', openAuditorProfile);
  }

  function renderSidebarUserCard() {
    renderTopAuthSlot();
    const slot = document.getElementById('sidebar-user-card');
    if (!slot || !window.FlyAuAuth) return;
    const u = window.FlyAuAuth.getCurrentUser();
    if (!u) {
      slot.innerHTML = `
        <button type="button" id="sidebar-signin-btn" class="w-full text-left flex items-center gap-2.5 cursor-pointer hover:opacity-85 transition-opacity">
          <div class="w-8 h-8 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] flex items-center justify-center text-xs font-bold shrink-0">+</div>
          <div class="min-w-0">
            <p class="text-xs font-semibold text-[#0F172A] truncate">Załóż konto / Zaloguj</p>
            <p class="text-[11px] text-[#64748B] truncate">Tryb podglądu GDN</p>
          </div>
        </button>
      `;
      document.getElementById('sidebar-signin-btn')?.addEventListener('click', () => openAuthModal('register'));
      return;
    }

    slot.innerHTML = `
      <button type="button" id="sidebar-profile-btn" class="w-full text-left flex items-center gap-2.5 cursor-pointer hover:opacity-85 transition-opacity" title="Edytuj profil, zmień dział lub przełącz konto">
        <div class="w-8 h-8 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] flex items-center justify-center text-xs font-bold shrink-0">
          ${escapeHtml(window.FlyAuAuth.getInitials(u.fullName))}
        </div>
        <div class="min-w-0">
          <p class="text-xs font-semibold text-[#0F172A] truncate">${escapeHtml(u.fullName)}</p>
          <p class="text-[10px] font-semibold text-[#3B82F6] truncate">${escapeHtml(u.department)}</p>
          <p class="text-[10px] text-[#64748B] truncate">${escapeHtml(u.role)}</p>
        </div>
      </button>
    `;

    document.getElementById('sidebar-profile-btn')?.addEventListener('click', openAuditorProfile);
  }

  function ensureAuthenticated() {
    if (!window.FlyAuAuth) return;
    if (window.FlyAuAuth.getCurrentUser()) {
      renderTopAuthSlot();
      renderSidebarUserCard();
      return;
    }
    openAuthModal('register');
  }

  function getAuditTypeMeta(typeId) {
    return (AUDIT_TYPES || []).find((t) => t.id === typeId) || { id: 'ops', label: 'Operacje Terminalowe', badge: 'Operacyjny', colorCls: 'status-info' };
  }

  function getAllDepartmentOptions() {
    const base = DEPARTMENTS_PALETTE.map((d) => ({
      id: d.id,
      name: d.name,
      shortName: d.shortName,
      color: d.color,
      defaultTemplateId: d.defaultTemplateId,
      isCustom: false
    }));
    const knownNames = new Set(base.map((d) => d.name.toLowerCase()));
    const customNames = [];
    const addIfCustom = (raw) => {
      const clean = String(raw || '').trim();
      if (!clean) return;
      const lower = clean.toLowerCase();
      if (knownNames.has(lower)) return;
      if (!customNames.some((c) => c.toLowerCase() === lower)) {
        customNames.push(clean);
      }
    };
    const authUsers = window.FlyAuAuth && typeof window.FlyAuAuth.getUsers === 'function' ? window.FlyAuAuth.getUsers() : [];
    authUsers.forEach((u) => addIfCustom(u.department));
    (state.audits || []).forEach((a) => addIfCustom(a.auditorDepartment));
    customNames.forEach((name) => {
      base.push({
        id: `custom:${name}`,
        name: `${name} (Własny)`,
        rawName: name,
        shortName: name,
        color: '#60A5FA',
        defaultTemplateId: '',
        isCustom: true
      });
    });
    return base;
  }

  function resolveDeptOption(rawDeptVal) {
    const val = String(rawDeptVal || '').trim();
    if (!val) return { deptId: '', deptLabel: '' };
    if (val.startsWith('custom:')) {
      const label = val.slice('custom:'.length);
      return {
        deptId: inferDeptIdFromAuditOrCapa({ auditorDepartment: label }),
        deptLabel: label
      };
    }
    const found = DEPARTMENTS_PALETTE.find((d) => d.id === val);
    if (found) return { deptId: found.id, deptLabel: found.name };
    return { deptId: inferDeptIdFromAuditOrCapa({ auditorDepartment: val }), deptLabel: val };
  }

  function openNewAuditPickerModal(prefill = {}) {
    const root = document.getElementById('field-modal-root');
    if (!root) {
      openAuditStudio(prefill);
      return;
    }

    const allDepts = getAllDepartmentOptions();
    const hasPrefillZone = Boolean(prefill && prefill.zoneId && ZONES.some((z) => z.id === prefill.zoneId));
    const hasPrefillDept = Boolean(prefill && prefill.deptId && allDepts.some((d) => d.id === prefill.deptId));
    const hasPrefillTpl = Boolean(prefill && prefill.templateId && TEMPLATES.some((t) => t.id === prefill.templateId));

    let selectedZoneId = hasPrefillZone ? prefill.zoneId : '';
    let selectedDeptVal = hasPrefillDept ? prefill.deptId : '';
    let selectedTemplateId = hasPrefillTpl ? prefill.templateId : '';
    let userPickedTemplate = hasPrefillTpl;

    const curUser = window.FlyAuAuth && typeof window.FlyAuAuth.getCurrentUser === 'function' ? window.FlyAuAuth.getCurrentUser() : null;
    let auditorVal = curUser ? `${curUser.fullName} (${curUser.role})` : '';
    const now = new Date();
    let dateVal = toISODateLocal(now);
    let timeVal = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    let locationVal = '';

    const zonePlaceholder = !hasPrefillZone && !hasPrefillDept ? '— Wybierz z listy —' : '— Wybierz strefę z pełnej listy —';
    const deptPlaceholder = !hasPrefillZone && !hasPrefillDept ? '— Wybierz z listy —' : '— Wybierz dział z pełnej listy —';

    root.innerHTML = `
      <div class="chrome-modal w-full max-w-2xl overflow-hidden animate-view flex flex-col max-h-[92vh]">
        <div class="aero-glass-bar px-6 py-4 flex items-center justify-between gap-3">
          <div>
            <span class="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#3B82F6]">KREATOR ROZPOCZĘCIA AUDYTU • GDN</span>
            <h3 class="text-base sm:text-lg font-bold text-[#0F172A]">Konfiguracja nowej kontroli terenowej</h3>
          </div>
          <button type="button" id="nap-close" class="btn-action-outline px-2.5 py-1 rounded-lg text-xs">✕</button>
        </div>

        <form id="nap-wizard-form" class="p-6 overflow-y-auto space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="nap-zone" class="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Strefa / Obszar GDN (${ZONES.length}) <span class="text-[#DC2626]">*</span>
              </label>
              <select id="nap-zone" required class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#60A5FA]">
                <option value="">${zonePlaceholder}</option>
                ${ZONES.map((z) => `<option value="${z.id}" ${z.id === selectedZoneId ? 'selected' : ''}>${escapeHtml(z.name)}</option>`).join('')}
              </select>
            </div>

            <div>
              <label for="nap-dept" class="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Dział / Rodzaj audytu (${allDepts.length}) <span class="text-[#DC2626]">*</span>
              </label>
              <select id="nap-dept" required class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#60A5FA]">
                <option value="">${deptPlaceholder}</option>
                ${allDepts.map((d) => `<option value="${escapeHtml(d.id)}" ${d.id === selectedDeptVal ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div>
            <label for="nap-template" class="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Szablon checklisty (${TEMPLATES.length}) <span class="text-[#DC2626]">*</span>
            </label>
            <select id="nap-template" required class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#60A5FA]">
              <option value="">— Wybierz szablon checklisty z pełnej listy —</option>
              ${TEMPLATES.map((t) => `<option value="${t.id}" ${t.id === selectedTemplateId ? 'selected' : ''}>${escapeHtml(t.name)} (${t.items.length} pkt)</option>`).join('')}
            </select>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="nap-auditor" class="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Imię i nazwisko audytora <span class="text-[#DC2626]">*</span>
              </label>
              <input id="nap-auditor" type="text" list="auditors-datalist" required value="${escapeHtml(auditorVal)}" placeholder="Wpisz lub wybierz z listy" class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#60A5FA]" />
            </div>

            <div>
              <label for="nap-location" class="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Dokładne miejsce / Stanowisko
              </label>
              <input id="nap-location" type="text" value="${escapeHtml(locationVal)}" placeholder="np. Gate G14, Linia 2, Check-in 12 (opcjonalnie)" class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] focus:outline-none focus:border-[#60A5FA]" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="nap-date" class="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Data audytu <span class="text-[#DC2626]">*</span>
              </label>
              <input id="nap-date" type="date" required value="${escapeHtml(dateVal)}" class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-mono text-[#0F172A] focus:outline-none focus:border-[#60A5FA]" />
            </div>

            <div>
              <label for="nap-time" class="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Godzina rozpoczęcia <span class="text-[#DC2626]">*</span>
              </label>
              <input id="nap-time" type="time" required value="${escapeHtml(timeVal)}" class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-mono text-[#0F172A] focus:outline-none focus:border-[#60A5FA]" />
            </div>
          </div>

          <div id="nap-validation-hint" class="px-3.5 py-2.5 rounded-xl text-xs border"></div>

          <div class="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" id="nap-create-zone" class="btn-action-outline px-3 py-2 rounded-xl text-xs">+ Nowa strefa</button>
              <button type="button" id="nap-create-custom" class="btn-action-outline px-3 py-2 rounded-xl text-xs">+ Nowy szablon</button>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" id="nap-cancel" class="btn-action-outline px-4 py-2 rounded-xl text-xs">Anuluj</button>
              <button type="submit" id="nap-launch-btn" disabled class="btn-primary-flat px-5 py-2.5 rounded-xl text-xs font-bold opacity-50 cursor-not-allowed">
                ✈ Przejdź do checklisty
              </button>
            </div>
          </div>
        </form>
      </div>
    `;

    const zoneEl = document.getElementById('nap-zone');
    const deptEl = document.getElementById('nap-dept');
    const tplEl = document.getElementById('nap-template');
    const auditorEl = document.getElementById('nap-auditor');
    const locEl = document.getElementById('nap-location');
    const dateEl = document.getElementById('nap-date');
    const timeEl = document.getElementById('nap-time');
    const hintEl = document.getElementById('nap-validation-hint');
    const launchBtn = document.getElementById('nap-launch-btn');

    const close = () => {
      root.classList.add('hidden');
      root.classList.remove('flex');
      root.innerHTML = '';
    };

    function maybeAutoSuggestTemplate() {
      if (userPickedTemplate) return;
      if (zoneEl.value && deptEl.value) {
        const resolved = resolveDeptOption(deptEl.value);
        const recTpl = resolveTemplateForZoneAndDept(zoneEl.value, resolved.deptId, TEMPLATES);
        if (recTpl && TEMPLATES.some((t) => t.id === recTpl.id)) {
          tplEl.value = recTpl.id;
        }
      }
    }

    function updateLaunchState() {
      selectedZoneId = zoneEl.value;
      selectedDeptVal = deptEl.value;
      selectedTemplateId = tplEl.value;
      auditorVal = auditorEl.value;
      dateVal = dateEl.value;
      timeVal = timeEl.value;
      locationVal = locEl.value;

      if (selectedZoneId) {
        const z = getZone(selectedZoneId);
        if (z && !locEl.value) locEl.placeholder = `np. ${z.shortName} (domyślnie)`;
      }

      const missing = [];
      if (!selectedZoneId) missing.push('Strefa');
      if (!selectedDeptVal) missing.push('Dział / Rodzaj audytu');
      if (!selectedTemplateId) missing.push('Szablon checklisty');
      if (!auditorVal.trim()) missing.push('Imię i nazwisko audytora');
      if (!dateVal) missing.push('Data');
      if (!timeVal) missing.push('Godzina');

      const valid = missing.length === 0;
      if (launchBtn) {
        launchBtn.disabled = !valid;
        launchBtn.classList.toggle('opacity-50', !valid);
        launchBtn.classList.toggle('cursor-not-allowed', !valid);
      }

      if (hintEl) {
        if (valid) {
          const z = getZone(selectedZoneId);
          const resolved = resolveDeptOption(selectedDeptVal);
          const tpl = getTemplate(selectedTemplateId);
          hintEl.className = 'px-3.5 py-2.5 rounded-xl text-xs border bg-[#ECFDF5] border-[#A7F3D0] text-[#047857] font-medium';
          hintEl.textContent = `✓ Gotowe do startu: ${z.shortName} • ${resolved.deptLabel} • ${tpl.name}`;
        } else {
          hintEl.className = 'px-3.5 py-2.5 rounded-xl text-xs border bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]';
          hintEl.textContent = `Wybierz i uzupełnij przed startem: ${missing.join(', ')}.`;
        }
      }
    }

    document.getElementById('nap-close')?.addEventListener('click', close);
    document.getElementById('nap-cancel')?.addEventListener('click', close);

    document.getElementById('nap-create-zone')?.addEventListener('click', () => {
      close();
      builderState.zoneForm = { mode: 'new', data: emptyZone() };
      navigate('builder');
    });

    document.getElementById('nap-create-custom')?.addEventListener('click', () => {
      const targetZone = zoneEl?.value || (ZONES[0] ? ZONES[0].id : '');
      close();
      createNewTemplate(targetZone, false);
      navigate('builder');
    });

    zoneEl?.addEventListener('change', () => {
      maybeAutoSuggestTemplate();
      updateLaunchState();
    });

    deptEl?.addEventListener('change', () => {
      maybeAutoSuggestTemplate();
      updateLaunchState();
    });

    tplEl?.addEventListener('change', () => {
      userPickedTemplate = Boolean(tplEl.value);
      updateLaunchState();
    });

    [auditorEl, locEl, dateEl, timeEl].forEach((el) => {
      el?.addEventListener('input', updateLaunchState);
      el?.addEventListener('change', updateLaunchState);
    });

    document.getElementById('nap-wizard-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      updateLaunchState();
      if (launchBtn?.disabled) return;
      const resolved = resolveDeptOption(deptEl.value);
      const zoneObj = getZone(zoneEl.value);
      const loc = locEl.value.trim() || zoneObj.shortName;
      const payload = {
        zoneId: zoneEl.value,
        deptId: resolved.deptId,
        auditorDepartment: resolved.deptLabel,
        templateId: tplEl.value,
        auditor: auditorEl.value.trim(),
        auditDate: dateEl.value,
        auditTime: timeEl.value,
        location: loc
      };
      close();
      openAuditStudio(payload);
    });

    root.classList.remove('hidden');
    root.classList.add('flex');
    updateLaunchState();
  }

  function buildEnterpriseContext() {
    return {
      state,
      getZone,
      saveState,
      showToast,
      createSimulatedEvidencePhoto,
      compressImageFile,
      navigate,
      renderSidebar,
      createSimulatedEvidencePhoto,
      openAuditStudio,
      openAuditWizard: openNewAuditPickerModal,
      computeZoneStats,
      computeZoneDeptAnalytics,
      renderSidebar,
      formatShortDateTime,
      toggleBoardroomMode,
      openVoiceModal: () => openVoiceTaskCreator(),
      openAnnotator: (src, cb) => window.FlyAuFieldTools?.openPhotoAnnotatorModal(src, cb)
    };
  }

  function buildHubContext() {
    return {
      state,
      zones: ZONES,
      templates: TEMPLATES,
      getZone,
      saveState,
      showToast,
      navigate,
      renderSidebar,
      createSimulatedEvidencePhoto,
      openAuditStudio,
      openAuditWizard: openNewAuditPickerModal,
      openAuthModal,
      openAuditorProfile,
      computeZoneStats,
      computeZoneDeptAnalytics,
      toISODateLocal,
      getSelectedZonesHubId: () => selectedZonesHubId,
      setSelectedZonesHubId: (id) => {
        selectedZonesHubId = id;
      },
      getSelectedDeptsHubId: () => selectedDeptsHubId,
      setSelectedDeptsHubId: (id) => {
        selectedDeptsHubId = id;
      }
    };
  }

  function toggleBoardroomMode(forceVal = null) {
    boardroomMode = forceVal !== null ? Boolean(forceVal) : !boardroomMode;
    document.body.classList.toggle('boardroom-mode', boardroomMode);
    const btn = document.getElementById('boardroom-toggle-btn');
    if (btn) {
      btn.innerHTML = boardroomMode ? '<span>✕</span><span>Wyjdź z prezentacji</span>' : '<span>🖥</span><span>Tryb Prezentacji</span>';
    }
    if (boardroomMode) {
      currentRoute = { view: 'boardroom', zoneId: null };
    } else if (currentRoute.view === 'boardroom') {
      currentRoute = { view: 'start', zoneId: null };
    }
    renderSidebar();
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openVoiceTaskCreator() {
    if (!window.FlyAuFieldTools) return;
    const curUser = window.FlyAuAuth ? window.FlyAuAuth.getCurrentUser() : null;
    window.FlyAuFieldTools.openVoiceTaskModal({
      zones: ZONES,
      defaultZoneId: currentRoute.zoneId || '',
      checkpointMode: false,
      onSubmit(payload) {
        const nextId = `CAPA-GDN-${String(105 + state.capa.length).padStart(3, '0')}`;
        const simBefore = createSimulatedEvidencePhoto(payload.description, payload.location, payload.category, 'before');
        state.capa.unshift({
          id: nextId,
          zoneId: payload.zoneId,
          category: payload.category || 'OPS',
          priority: payload.priority || 'high',
          title: payload.description,
          remediation: `Działania wdrożeniowe przypisane głosowo (${payload.location}).`,
          owner: payload.owner,
          department: curUser ? curUser.department : 'Operacje Terminalowe',
          createdBy: curUser ? curUser.fullName : 'Audytor Terenowy',
          location: payload.location,
          dueDate: payload.dueDate,
          auditRef: null,
          status: 'open',
          beforePhoto: simBefore,
          afterPhoto: ''
        });
        if (!Array.isArray(state.mapPins)) state.mapPins = [];
        state.mapPins.push({
          id: `PIN-${Date.now().toString(36)}`,
          zoneId: payload.zoneId,
          xPct: ['schengen', 'non_schengen', 'border_control', 'bus_gates', 'gates'].includes(payload.zoneId) ? 62 : ['baggage_claim', 'cargo'].includes(payload.zoneId) ? 68 : ['security', 'fasttrack'].includes(payload.zoneId) ? 42 : 34,
          yPct: ['schengen', 'non_schengen', 'border_control', 'bus_gates', 'gates', 'hangar_mro'].includes(payload.zoneId) ? 28 : ['baggage_claim', 'cargo'].includes(payload.zoneId) ? 66 : ['security', 'fasttrack'].includes(payload.zoneId) ? 54 : 76,
          title: payload.description,
          priority: payload.priority || 'high',
          capaId: nextId,
          status: 'open'
        });
        saveState();
        renderSidebar();
        renderCurrentView();
        showToast(`Utworzono zadanie głosowe ${nextId} (${payload.location}) i przypięto na mapie.`);
      }
    });
  }

  function openQrScannerForStudio() {
    if (!window.FlyAuFieldTools) return;
    window.FlyAuFieldTools.openQrScannerModal({
      qrCatalog: QR_ZONES_CATALOG,
      zones: ZONES,
      audits: state.audits,
      capa: state.capa,
      onLaunch(entry, recent3) {
        openAuditStudio({
          zoneId: entry.zoneId,
          templateId: entry.templateId,
          location: entry.location,
          qrCode: entry.qrCode,
          qrHistory: recent3
        });
      }
    });
  }

  function hideFloatingOverlays() {
    document.getElementById('flyau-donut-tooltip')?.remove();
    document.getElementById('cal-event-popover')?.remove();
    if (calPopoverHideTimer) {
      clearTimeout(calPopoverHideTimer);
      calPopoverHideTimer = null;
    }
  }

  function navigate(view, options = {}) {
    hideFloatingOverlays();
    destroyCompareCharts();
    window.FlyAuEnterprise?.destroyMap3D?.();
    window.FlyAuZoneMiniMap3D?.destroyActive?.();
    closeMobileSidebar();
    if (boardroomMode && view !== 'boardroom') {
      boardroomMode = false;
      document.body.classList.remove('boardroom-mode');
    }

    if (view === 'zones-hub' && options.zoneId) {
      selectedZonesHubId = options.zoneId;
    }
    if (view === 'departments-hub' && options.deptId) {
      selectedDeptsHubId = options.deptId;
    }

    currentRoute = {
      view,
      zoneId: options.zoneId || null
    };

    renderSidebar();
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderCurrentView() {
    const main = document.getElementById('app-main');
    if (!main) return;

    if (currentRoute.view === 'boardroom') {
      window.FlyAuEnterprise?.renderBoardroomView(main, buildEnterpriseContext());
    } else if (currentRoute.view === 'start') {
      renderStartView(main);
    } else if (currentRoute.view === 'zones-hub') {
      window.FlyAuHubs?.renderZonesHubView(main, buildHubContext());
    } else if (currentRoute.view === 'departments-hub') {
      window.FlyAuHubs?.renderDepartmentsHubView(main, buildHubContext());
    } else if (currentRoute.view === 'zone') {
      renderZoneView(main, currentRoute.zoneId);
    } else if (currentRoute.view === 'compare') {
      renderCompareView(main);
    } else if (currentRoute.view === 'proof') {
      window.FlyAuEnterprise?.renderProofOfFixView(main, buildEnterpriseContext());
    } else if (currentRoute.view === 'map') {
      window.FlyAuEnterprise?.renderTerminalMapView(main, buildEnterpriseContext());
    } else if (currentRoute.view === 'ai-reports') {
      window.FlyAuEnterprise?.renderExecutiveAIView(main, buildEnterpriseContext());
    } else if (currentRoute.view === 'calendar') {
      renderCalendarView(main);
    } else if (currentRoute.view === 'builder') {
      renderBuilderView(main);
    }
  }

  // ---------- VIEW 1: FLAT MINIMALIST SAAS START DASHBOARD (REFERENCE 1:1) ----------
  function getZoneDepartmentKpis(zone) {
    const defZone = getDefaultZones().find((z) => z.id === zone.id);
    let raw =
      Array.isArray(zone.departmentKpis) && zone.departmentKpis.length
        ? zone.departmentKpis
        : defZone && Array.isArray(defZone.departmentKpis)
        ? defZone.departmentKpis
        : [];
    if (raw.length === 0) {
      const zStats = computeZoneStats(zone.id);
      const base = Number(zStats.avgScore || 92);
      raw = [
        { id: `${zone.id}-ops`, dept: 'Operacje Terminalowe', score: Math.min(100, base), summary: `Bieżąca gotowość operacyjna strefy ${zone.shortName}.`, capaCategory: 'OPS' },
        { id: `${zone.id}-5s`, dept: 'Lean & 5S', score: Math.max(60, Math.min(100, base - 2)), summary: `Standardy porządku i oznakowania 5S w strefie ${zone.shortName}.`, capaCategory: '5S' },
        { id: `${zone.id}-qa`, dept: 'Jakość i ISO', score: Math.min(100, base + 2), summary: `Zgodność dokumentacji i SLA w strefie ${zone.shortName}.`, capaCategory: 'ISO' },
        { id: `${zone.id}-bhp`, dept: 'BHP / EHS', score: Math.min(100, base + 4), summary: `Warunki BHP i drożność ciągów w strefie ${zone.shortName}.`, capaCategory: 'BHP' }
      ];
    }
    const verifiedCapas = state.capa.filter(
      (c) => c.zoneId === zone.id && (c.status === 'verified' || c.status === 'closed')
    );
    return raw.map((item) => {
      const catUpper = String(item.capaCategory || '').toUpperCase();
      const matchingVerified = verifiedCapas.filter((c) => {
        const hay = `${c.category || ''} ${c.title || ''}`.toUpperCase();
        return catUpper && hay.includes(catUpper);
      }).length;
      const bonus = matchingVerified > 0 ? Math.min(14, matchingVerified * 8) : 0;
      return {
        ...item,
        score: Math.min(100, Math.max(0, Number(item.score || 0) + bonus))
      };
    });
  }

  function renderStartView(container) {
    const ent = window.FlyAuEnterprise;
    const recDetector = ent ? ent.analyzeRecidivism(state.audits, state.capa) : null;
    const { zoneAnalytics: gdnZoneAnalytics, deptRankings: gdnDeptRankings } = computeZoneDeptAnalytics();
    const topDepts = [...gdnDeptRankings].sort((a, b) => b.avgScore - a.avgScore).slice(0, 3);
    const topZones = [...gdnZoneAnalytics].sort((a, b) => b.overallScore - a.overallScore).slice(0, 3);
    const quotesList = Array.isArray(KAIZEN_QUOTES) && KAIZEN_QUOTES.length ? KAIZEN_QUOTES : [{ quote: 'Kaizen to małe kroki każdego dnia.', author: 'Lean Management' }];
    const activeQuote = quotesList[kaizenQuoteIdx % quotesList.length];
    const nowHour = new Date().getHours();
    const greetingText = nowHour >= 5 && nowHour < 18 ? 'Dzień dobry' : 'Dobry wieczór';

    const upcoming3 = state.scheduled
      .filter((s) => s.status === 'planned')
      .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
      .slice(0, 3);

    const allAuditsSorted = [...state.audits].sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
    const latestAudit = allAuditsSorted[0] || null;
    const avgCompliance =
      allAuditsSorted.length > 0
        ? Math.round(allAuditsSorted.reduce((sum, a) => sum + Number(a.score || 0), 0) / allAuditsSorted.length)
        : 100;

    // 4 GDN KPI metrics
    const secStats = computeZoneStats('security');
    const bhsStats = computeZoneStats('baggage_claim');
    const verifiedCapaCount = state.capa.filter((c) => c.status === 'verified' || c.status === 'closed').length;
    const totalCapaCount = Math.max(1, state.capa.length);
    const proofProgressPct = Math.round((verifiedCapaCount / totalCapaCount) * 100);

    const filteredTemplates = TEMPLATES.filter((t) => {
      if (startAuditTypeFilter === 'all') return t.quickCard;
      return (t.auditType || (t.is5S ? 'lean5s' : 'ops')) === startAuditTypeFilter;
    });

    const renderDonut = (pct, color) =>
      ent
        ? ent.renderFlatDonutGauge(pct, color, 62)
        : `<span class="font-mono font-bold text-sm">${pct}%</span>`;
    const renderSpark = (vals, color) =>
      ent ? ent.renderFlatSparkline(vals, color, 200, 32) : '';

    // Area rows for "Szczegółowa analiza obszarów audytu" (Reference Screenshot 1:1)
    const areaStatsAll = ZONES.map((z) => {
      const s = computeZoneStats(z.id);
      const isRec = recDetector ? recDetector.isZoneRecurring(z.id) : false;
      const openCount = s.openCapa.length;
      const verifiedInZone = state.capa.filter((c) => c.zoneId === z.id && (c.status === 'verified' || c.status === 'closed')).length;
      const totalZoneCapa = openCount + verifiedInZone;
      const zoneImplPct = totalZoneCapa > 0 ? Math.round((verifiedInZone / totalZoneCapa) * 100) : s.avgScore;
      const statusMeta =
        isRec && openCount > 0
          ? { label: 'Problem powtarzalny', cls: 'recidivism-badge' }
          : openCount === 0 && s.avgScore >= 95
          ? { label: 'Kompletne', cls: 'status-ok' }
          : verifiedInZone > 0 && openCount === 0
          ? { label: 'Zweryfikowano', cls: 'status-ok' }
          : s.criticalCapa > 0 || s.avgScore < 85
          ? { label: 'Wymaga działań', cls: 'status-alert' }
          : { label: 'Wdrożenie w toku', cls: 'status-info' };

      const trend = s.audits.length >= 2
        ? [...s.audits].reverse().map((a) => Number(a.score || 80))
        : [Math.max(70, s.avgScore - 6), Math.max(74, s.avgScore - 3), s.avgScore];

      return { ...s, isRec, openCount, zoneImplPct, statusMeta, trend };
    });

    const filteredAreas = areaStatsAll.filter((a) => {
      if (startAreaFilter === 'alerts') return a.openCount > 0 || a.avgScore < 90;
      if (startAreaFilter === 'recurring') return a.isRec;
      return true;
    });

    const qLower = (startFilter.query || '').trim().toLowerCase();
    const filteredAudits = allAuditsSorted.filter((a) => {
      if (startFilter.zoneId !== 'all' && a.zoneId !== startFilter.zoneId) return false;
      if (startFilter.status === 'ok' && Number(a.score) < 90) return false;
      if (startFilter.status === 'alerts' && Number(a.score) >= 90 && (!a.counts || a.counts.fail === 0)) return false;
      if (startFilter.status === 'photos' && countAuditPhotos(a) === 0) return false;
      if (qLower) {
        const hay = `${a.id} ${a.templateName} ${a.location} ${a.flightReg || ''} ${a.receiver} ${a.auditor}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });

    const renderPodiumBlock = (items, type) => {
      // Visual podium arrangement: 2nd (left), 1st (center tallest), 3rd (right)
      const order = [
        { rank: 2, item: items[1], h: '64px', boxCls: 'bg-[#F8FAFC] border-[#CBD5E1]', rankBadge: '2. miejsce', isWinner: false },
        { rank: 1, item: items[0], h: '92px', boxCls: 'bg-[#EFF6FF] border-[#60A5FA]', rankBadge: '👑 1. Lider', isWinner: true },
        { rank: 3, item: items[2], h: '48px', boxCls: 'bg-[#F8FAFC] border-[#E2E8F0]', rankBadge: '3. miejsce', isWinner: false }
      ].filter((x) => x.item);

      return `
        <div class="grid grid-cols-3 gap-2.5 items-end pt-2">
          ${order
            .map((slot) => {
              const title = type === 'dept' ? slot.item.dept.shortName : slot.item.zone.shortName;
              const score = type === 'dept' ? slot.item.avgScore : slot.item.overallScore;
              const subInfo = type === 'dept' ? `${slot.item.openCount} uwag` : `${slot.item.totalOpen} braków`;
              const accentColor = type === 'dept' ? slot.item.dept.color : '#3B82F6';
              const clickAttr = type === 'dept' ? `data-podium-dept="${slot.item.dept.id}"` : `data-podium-zone="${slot.item.zone.id}"`;
              return `
                <button
                  type="button"
                  ${clickAttr}
                  class="group flex flex-col items-center justify-end text-center cursor-pointer focus:outline-none"
                >
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold mb-1.5 ${
                    slot.isWinner ? 'bg-[#60A5FA] text-white' : 'bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]'
                  }">
                    ${slot.rankBadge}
                  </span>
                  <span class="text-xs font-bold text-[#0F172A] truncate max-w-full px-1 group-hover:text-[#2563EB] transition-colors">
                    ${escapeHtml(title)}
                  </span>
                  <span class="text-[10px] text-[#64748B] mb-1.5">${subInfo}</span>
                  <div
                    class="podium-pillar w-full rounded-t-xl border-2 flex flex-col items-center justify-center px-1.5 overflow-hidden ${slot.boxCls} group-hover:border-[#60A5FA]"
                    style="height:0px;"
                    data-target-height="${slot.h}"
                  >
                    <span class="font-mono text-base sm:text-lg font-bold" style="color:${slot.isWinner ? '#1D4ED8' : accentColor};" data-countup="${score}" data-suffix="%">0%</span>
                    <span class="text-[9px] font-semibold uppercase tracking-wider text-[#64748B]">zgodności</span>
                  </div>
                </button>
              `;
            })
            .join('')}
        </div>
      `;
    };

    container.innerHTML = `
      <div class="animate-view space-y-6">
        <!-- LEAN & KAIZEN HERO BANNER WITH DRIFTING BABY BLUE CLOUDS & 3D ROTATING AIRPLANE -->
        <section class="hero-kaizen-banner p-5 sm:p-7">
          <!-- Drifting Baby Blue Clouds -->
          <svg class="kaizen-cloud kaizen-cloud-a -top-6 right-12 w-56 h-28 opacity-75" viewBox="0 0 240 120" fill="none" aria-hidden="true">
            <path d="M46 94h144c20 0 34-13 34-30 0-15-11-27-26-29-5-18-22-30-42-30-19 0-36 11-42 28-6-3-12-4-19-4-20 0-36 14-39 32-13 2-23 13-23 26 0 15 11 27 27 27z" fill="#BAE6FD"/>
          </svg>
          <svg class="kaizen-cloud kaizen-cloud-b -bottom-8 left-1/3 w-64 h-28 opacity-65" viewBox="0 0 260 120" fill="none" aria-hidden="true">
            <path d="M52 98h154c19 0 33-12 33-28 0-14-11-26-25-28-6-18-24-31-45-31-20 0-38 12-44 30-5-2-11-3-17-3-20 0-36 14-39 32-12 2-21 12-21 25 0 13 10 23 24 23z" fill="#E0F2FE"/>
          </svg>
          <svg class="kaizen-cloud kaizen-cloud-a top-8 -left-10 w-44 h-24 opacity-55" viewBox="0 0 200 100" fill="none" aria-hidden="true">
            <path d="M36 82h124c16 0 28-10 28-24 0-12-9-22-21-24-5-15-19-25-36-25-16 0-30 10-35 24-5-2-10-3-15-3-16 0-29 11-31 26-10 2-18 10-18 21 0 12 9 25 24 25z" fill="#DBEAFE"/>
          </svg>

          <div class="relative z-10 space-y-5">
            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div class="flex items-start sm:items-center gap-4">
                <!-- 3D Rotating White Airplane on Baby Blue -->
                <button
                  type="button"
                  id="plane-3d-toggle"
                  title="Kliknij, aby wstrzymać/wznowić obrót 3D (najechanie przyspiesza)"
                  class="plane-3d-stage shrink-0 focus:outline-none ${planeSpinPaused ? 'is-paused' : ''}"
                >
                  <div class="plane-3d-badge">
                    <svg class="w-8 h-8 -rotate-45" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2 1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
                    </svg>
                  </div>
                </button>

                <div>
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="status-info text-[11px] font-semibold px-2.5 py-0.5 rounded-full">Lean &amp; Kaizen • Respect for People</span>
                    <span class="text-[11px] font-mono text-[#64748B]">EPGD / GDN</span>
                  </div>
                  <h1 class="text-2xl sm:text-[26px] font-bold tracking-tight text-[#0F172A] mt-1">
                    ${greetingText} — Port Lotniczy Gdańsk (GDN)
                  </h1>
                  <p class="text-sm text-[#475569] mt-0.5">
                    Szukajmy zgodności, a nie błędów — bieżący stan standardów w porcie GDN.
                  </p>
                </div>
              </div>

              <div class="flex flex-col sm:items-end gap-2.5 shrink-0">
                <div class="flex flex-wrap items-center gap-2">
                  <div class="aero-tab-track">
                    <button type="button" data-start-view-tab="overview" class="aero-tab px-3 py-1 text-xs ${startTab === 'overview' ? 'active' : ''}">Przegląd</button>
                    <button type="button" data-nav="compare" class="aero-tab px-3 py-1 text-xs">Wskaźniki KPI</button>
                    <button type="button" data-nav="proof" class="aero-tab px-3 py-1 text-xs">Postęp wdrożenia</button>
                  </div>
                </div>
                <div class="flex items-center gap-2.5">
                  ${
                    latestAudit
                      ? `<button type="button" data-action="download-board-pdf" data-audit-id="${latestAudit.id}" class="btn-action-outline px-3.5 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"><span>⬇</span><span>Eksportuj raport (PDF)</span></button>`
                      : ''
                  }
                  <button type="button" data-action="start-new-audit" class="btn-primary-flat px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5">
                    <span>+</span>
                    <span>Nowy audyt</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Kaizen Quote / Inspiration Strip -->
            <div class="bg-white/90 border border-[#DBEAFE] rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="border-l-2 border-[#60A5FA] pl-3 min-w-0">
                <p class="text-xs sm:text-[13px] font-semibold text-[#0F172A] leading-snug">„${escapeHtml(activeQuote.quote)}”</p>
                <span class="text-[10px] font-mono text-[#64748B] block mt-0.5">${escapeHtml(activeQuote.author)}</span>
              </div>
              <button
                type="button"
                id="kaizen-next-quote"
                class="btn-action-outline px-3 py-1.5 rounded-lg text-[11px] shrink-0 self-start sm:self-center"
              >
                Kolejna myśl Kaizen →
              </button>
            </div>
          </div>
        </section>

        <!-- PODIUM LIDERÓW (TOP DZIAŁ & TOP STREFA) -->
        <section class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="exec-card exec-card-hoverable p-5 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <div>
                <span class="text-[10px] font-mono uppercase tracking-wider text-[#3B82F6] font-bold">Ranking zgodności Lean</span>
                <h2 class="text-sm font-bold text-[#0F172A]">Podium Działów — Top 3 w Porcie GDN</h2>
              </div>
              <button type="button" data-nav="departments-hub" class="text-xs font-semibold text-[#3B82F6] hover:underline cursor-pointer">Otwórz Działy →</button>
            </div>
            ${renderPodiumBlock(topDepts, 'dept')}
          </div>

          <div class="exec-card exec-card-hoverable p-5 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <div>
                <span class="text-[10px] font-mono uppercase tracking-wider text-[#3B82F6] font-bold">Standard operacyjny</span>
                <h2 class="text-sm font-bold text-[#0F172A]">Podium Stref Lotniska — Top 3 GDN</h2>
              </div>
              <button type="button" data-nav="zones-hub" class="text-xs font-semibold text-[#3B82F6] hover:underline cursor-pointer">Otwórz Strefy →</button>
            </div>
            ${renderPodiumBlock(topZones, 'zone')}
          </div>
        </section>

        <!-- 4 FLAT MINIMALIST KPI CARDS WITH DONUT GAUGES & SPARKLINES -->
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <!-- KPI 1: Overall Score -->
          <div role="button" tabindex="0" data-start-kpi="all" class="exec-card exec-card-interactive p-5 flex flex-col justify-between gap-3 ${startFilter.status === 'all' ? 'kpi-filter-active' : ''}">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="text-[13px] font-semibold text-[#0F172A] truncate">Ocena ogólna audytu</p>
                <div class="mt-2 flex items-baseline gap-1">
                  <span class="text-3xl font-bold tracking-tight text-[#0F172A]">${(avgCompliance / 10).toFixed(1)}</span>
                  <span class="text-sm font-medium text-[#94A3B8]">/ 10</span>
                </div>
                <span class="status-info inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full mt-2">GDN Benchmark</span>
                <span class="text-[11px] text-[#64748B] block mt-1.5">Zgodność i standardy</span>
              </div>
              ${renderDonut(avgCompliance, '#60A5FA')}
            </div>
            ${renderSpark([78, 81, 83, 85, avgCompliance], '#60A5FA')}
          </div>

          <!-- KPI 2: Security & AVSEC -->
          <div role="button" tabindex="0" data-nav="zones-hub" data-zone="security" class="exec-card exec-card-interactive p-5 flex flex-col justify-between gap-3">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="text-[13px] font-semibold text-[#0F172A] truncate">Kontrola Bezpieczeństwa</p>
                <div class="mt-2 flex items-baseline gap-1">
                  <span class="text-3xl font-bold tracking-tight text-[#0F172A]">${(secStats.avgScore / 10).toFixed(1)}</span>
                  <span class="text-sm font-medium text-[#94A3B8]">/ 10</span>
                </div>
                <span class="status-info inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full mt-2">Security &amp; Fast Track</span>
                <span class="text-[11px] text-[#64748B] block mt-1.5">Linie 1–10 i przepustowość</span>
              </div>
              ${renderDonut(secStats.avgScore, '#60A5FA')}
            </div>
            ${renderSpark([82, 84, 86, 87, secStats.avgScore], '#60A5FA')}
          </div>

          <!-- KPI 3: Baggage Claim & BHS -->
          <div role="button" tabindex="0" data-nav="zones-hub" data-zone="baggage_claim" class="exec-card exec-card-interactive p-5 flex flex-col justify-between gap-3">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="text-[13px] font-semibold text-[#0F172A] truncate">Baggage Claim &amp; BHS</p>
                <div class="mt-2 flex items-baseline gap-1">
                  <span class="text-3xl font-bold tracking-tight text-[#0F172A]">${(bhsStats.avgScore / 10).toFixed(1)}</span>
                  <span class="text-sm font-medium text-[#94A3B8]">/ 10</span>
                </div>
                <span class="${bhsStats.avgScore >= 90 ? 'status-ok' : 'status-warn'} inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full mt-2">${bhsStats.avgScore >= 90 ? 'Pełna zgodność' : 'Nadzór 5S / BHP'}</span>
                <span class="text-[11px] text-[#64748B] block mt-1.5">Bagaże i karuzele 1–4</span>
              </div>
              ${renderDonut(bhsStats.avgScore, '#60A5FA')}
            </div>
            ${renderSpark([90, 88, 86, 84, bhsStats.avgScore], '#60A5FA')}
          </div>

          <!-- KPI 4: Implementation Progress (Proof of Fix) -->
          <div role="button" tabindex="0" data-nav="proof" class="exec-card exec-card-interactive p-5 flex flex-col justify-between gap-3">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="text-[13px] font-semibold text-[#0F172A] truncate">Postęp wdrożenia</p>
                <div class="mt-2 flex items-baseline gap-1">
                  <span class="text-3xl font-bold tracking-tight text-[#0F172A]">${(proofProgressPct / 10).toFixed(1)}</span>
                  <span class="text-sm font-medium text-[#94A3B8]">/ 10</span>
                </div>
                <span class="status-info inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full mt-2">W toku (${verifiedCapaCount}/${totalCapaCount})</span>
                <span class="text-[11px] text-[#64748B] block mt-1.5">Realizacja rekomendacji</span>
              </div>
              ${renderDonut(proofProgressPct, '#60A5FA')}
            </div>
            ${renderSpark([15, 25, 35, 45, proofProgressPct], '#60A5FA')}
          </div>
        </section>

        <!-- DETAILED AREA ANALYSIS CARD (MATCHING REFERENCE SCREENSHOT ROWS 1:1) -->
        <section class="exec-card p-5 sm:p-6 space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 class="text-base font-bold text-[#0F172A]">Szczegółowa analiza obszarów audytu GDN</h2>
              <p class="text-xs text-[#64748B] mt-0.5">Kliknij dowolny obszar, aby rozwinąć rekomendacje wdrożeniowe, lub otwórz pełny widok strefy.</p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              <div class="aero-tab-track">
                <button type="button" data-area-filter="all" class="aero-tab px-2.5 py-1 text-xs ${startAreaFilter === 'all' ? 'active' : ''}">Wszystkie (${areaStatsAll.length})</button>
                <button type="button" data-area-filter="alerts" class="aero-tab px-2.5 py-1 text-xs ${startAreaFilter === 'alerts' ? 'active' : ''}">Z uwagami</button>
                <button type="button" data-area-filter="recurring" class="aero-tab px-2.5 py-1 text-xs ${startAreaFilter === 'recurring' ? 'active' : ''}">Powtarzalne</button>
              </div>
              <button type="button" data-nav="map" class="btn-action-outline px-3 py-1.5 rounded-lg text-xs">🗺 Mapa Obiektu</button>
            </div>
          </div>

          <div class="space-y-2.5">
            ${filteredAreas
              .map((area) => {
                const isExpanded = expandedStartZoneId === area.zone.id;
                const latestZoneAudit = area.audits[0];
                const zoneCapaList = area.openCapa.slice(0, 3);
                return `
                  <div class="border border-[#E2E8F0] rounded-xl bg-white overflow-hidden">
                    <div
                      data-toggle-area="${area.zone.id}"
                      class="px-4 py-3.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 cursor-pointer hover:bg-[#F8FAFC] transition-colors"
                    >
                      <div class="flex items-center gap-3 min-w-[220px] flex-1">
                        <span class="text-xs text-[#94A3B8]">${isExpanded ? '⌄' : '›'}</span>
                        <span class="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] flex items-center justify-center shrink-0">
                          ${area.zone.icon}
                        </span>
                        <div class="min-w-0">
                          <div class="text-sm font-semibold text-[#0F172A] truncate">${escapeHtml(area.zone.name)}</div>
                          <div class="text-[11px] text-[#64748B] truncate">${escapeHtml(area.zone.defaultManager)}</div>
                        </div>
                      </div>

                      <div class="flex items-center gap-3 flex-wrap">
                        <span class="px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-mono font-semibold text-[#0F172A]">
                          Wynik: ${(area.avgScore / 10).toFixed(1)}
                        </span>
                        <span class="${area.statusMeta.cls} px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
                          ${escapeHtml(area.statusMeta.label)}
                        </span>
                        <div class="hidden xl:block w-16 h-6">
                          ${renderSpark(area.trend, '#60A5FA')}
                        </div>
                        <div class="hidden sm:flex items-center gap-2 w-28">
                          <div class="flex-1 h-1.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                            <div class="bar-animate h-full bg-[#60A5FA] rounded-full" style="width:0%;" data-target-width="${area.avgScore}%"></div>
                          </div>
                          <span class="font-mono text-xs text-[#475569] w-8 text-right">${area.avgScore}%</span>
                        </div>
                        <button
                          type="button"
                          data-nav="zone"
                          data-zone="${area.zone.id}"
                          class="btn-action-outline px-3 py-1.5 rounded-lg text-xs shrink-0"
                        >
                          Szczegóły
                        </button>
                      </div>
                    </div>

                    ${
                      isExpanded
                        ? `
                          <div class="drawer-reveal px-4 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] space-y-3">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                              <span class="text-xs font-semibold text-[#0F172A]">Otwarte rekomendacje i wdrożenia (${area.openCapa.length})</span>
                              <div class="flex items-center gap-2">
                                <button type="button" data-action="start-zone-audit" data-zone-id="${area.zone.id}" class="btn-primary-flat px-3 py-1.5 rounded-lg text-xs">✈ Rozpocznij audyt w strefie</button>
                                ${
                                  latestZoneAudit
                                    ? `<button type="button" data-action="open-reports-center" data-audit-id="${latestZoneAudit.id}" class="btn-action-outline px-3 py-1.5 rounded-lg text-xs">One-Pager PDF</button>`
                                    : ''
                                }
                              </div>
                            </div>
                            ${
                              zoneCapaList.length === 0
                                ? `<p class="text-xs text-[#15803D] font-medium">✓ Brak zaległych niezgodności — wszystkie punkty w strefie zweryfikowane.</p>`
                                : `<div class="space-y-2">${zoneCapaList
                                    .map(
                                      (c) => `
                                      <div class="bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                        <div>
                                          <span class="font-semibold text-[#0F172A]">${escapeHtml(c.title)}</span>
                                          <span class="block text-[11px] text-[#64748B]">${escapeHtml(c.remediation)}</span>
                                        </div>
                                        <button type="button" data-nav="proof" class="btn-action-outline px-2.5 py-1 rounded-lg text-[11px] shrink-0">Proof of Fix →</button>
                                      </div>
                                    `
                                    )
                                    .join('')}</div>`
                            }
                          </div>
                        `
                        : ''
                    }
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>

        <!-- MULTI-TYPE AUDIT LIBRARY (LEAN 5S 5x5, SECURITY, BHP/EHS, ISO 9001, OPS) -->
        <section class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-base font-bold text-[#0F172A]">Biblioteka typów i szablonów audytowych GDN</h2>
              <p class="text-xs text-[#64748B]">Wybierz typ kontroli (w tym pełny 25-pytaniowy standard Lean / 5S 5×5) i uruchom lub edytuj pytania.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <div class="aero-tab-track">
                <button type="button" data-start-type="all" class="aero-tab px-2.5 py-1 text-[11px] ${startAuditTypeFilter === 'all' ? 'active' : ''}">Polecane</button>
                ${(AUDIT_TYPES || [])
                  .map((at) => `<button type="button" data-start-type="${at.id}" class="aero-tab px-2.5 py-1 text-[11px] ${startAuditTypeFilter === at.id ? 'active' : ''}">${escapeHtml(at.badge)}</button>`)
                  .join('')}
              </div>
              <button type="button" data-nav="builder" class="text-xs font-semibold text-[#3B82F6] hover:underline cursor-pointer">Edytor →</button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            ${filteredTemplates
              .map((tpl) => {
                const zone = getZone(tpl.zoneId);
                const tMeta = getAuditTypeMeta(tpl.auditType || (tpl.is5S ? 'lean5s' : 'ops'));
                return `
                  <div class="exec-card exec-card-hoverable p-4 flex flex-col justify-between">
                    <div>
                      <div class="flex items-center justify-between gap-2 mb-2.5">
                        <button type="button" data-nav="zone" data-zone="${zone.id}" class="w-8 h-8 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] flex items-center justify-center cursor-pointer">${zone.icon}</button>
                        <span class="${tMeta.colorCls} text-[10px] font-semibold px-2 py-0.5 rounded-full">${escapeHtml(tMeta.badge)}</span>
                      </div>
                      <h3 class="text-xs font-bold text-[#0F172A] leading-snug">${escapeHtml(tpl.name)}</h3>
                      <p class="text-[11px] text-[#64748B] mt-1 line-clamp-2">${escapeHtml(tpl.shortDesc)}</p>
                    </div>
                    <div class="mt-4 pt-2.5 border-t border-[#E2E8F0] space-y-2">
                      <div class="font-mono text-[10px] text-[#64748B]">${escapeHtml(tpl.code)} • ${tpl.items.length} pkt</div>
                      <div class="flex items-center gap-1.5">
                        <button type="button" data-action="launch-template" data-template-id="${tpl.id}" class="btn-primary-flat flex-1 py-1.5 px-2.5 rounded-lg text-[11px]">✈ Uruchom</button>
                        <button type="button" data-action="edit-template" data-template-id="${tpl.id}" class="btn-action-outline py-1.5 px-2.5 rounded-lg text-[11px]" title="Edytuj pytania">✎</button>
                      </div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>

        <!-- SCHEDULE & INTERACTIVE PROTOCOL ARCHIVE -->
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="lg:col-span-5 exec-card p-5 space-y-3">
            <div class="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
              <h2 class="text-sm font-bold text-[#0F172A]">Najbliższe zaplanowane audyty</h2>
              <button type="button" data-nav="calendar" class="text-xs font-semibold text-[#3B82F6] hover:underline cursor-pointer">Kalendarz →</button>
            </div>
            <div class="space-y-2.5">
              ${
                upcoming3.length === 0
                  ? `<p class="text-xs text-[#64748B] py-4 text-center">Brak zaplanowanych audytów.</p>`
                  : upcoming3
                      .map((item) => {
                        const zone = getZone(item.zoneId);
                        return `
                          <div class="aero-tile p-3 flex items-center justify-between gap-3">
                            <div class="min-w-0">
                              <div class="flex items-center gap-1.5 text-[11px] font-mono text-[#64748B]">
                                <span>${escapeHtml(formatHumanDate(item.date))}</span>
                                <span class="px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB] font-semibold">${escapeHtml(item.time)}</span>
                              </div>
                              <p class="text-xs font-bold text-[#0F172A] truncate mt-0.5">${escapeHtml(item.templateName)}</p>
                              <p class="text-[11px] text-[#64748B] truncate">${escapeHtml(zone.shortName)} • ${escapeHtml(item.location)}</p>
                            </div>
                            <button type="button" data-action="launch-scheduled" data-schedule-id="${item.id}" class="btn-primary-flat px-3 py-1.5 rounded-lg text-xs shrink-0">Uruchom</button>
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>
          </div>

          <div id="start-audit-explorer" class="lg:col-span-7 exec-card p-5 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
              <h2 class="text-sm font-bold text-[#0F172A]">Ostatnie audyty i raporty PDF (${filteredAudits.length})</h2>
              <input id="start-search-input" type="search" value="${escapeHtml(startFilter.query)}" placeholder="Szukaj protokołu, bramki..." class="px-3 py-1 rounded-lg bg-white border border-[#E2E8F0] text-xs focus:outline-none focus:border-[#60A5FA]" />
            </div>
            <div class="space-y-2.5">
              ${filteredAudits
                .slice(0, 3)
                .map((audit) => {
                  const zone = getZone(audit.zoneId);
                  const scoreBadge = audit.score >= 90 ? 'status-ok' : audit.score >= 80 ? 'status-info' : 'status-alert';
                  return `
                    <div data-open-audit-detail="${audit.id}" class="aero-tile row-interactive p-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                      <div class="min-w-0">
                        <div class="flex items-center gap-2">
                          <span class="font-mono text-[11px] font-semibold text-[#475569]">${escapeHtml(audit.id)}</span>
                          <span class="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full ${scoreBadge}">${audit.score}%</span>
                        </div>
                        <p class="text-xs font-bold text-[#0F172A] truncate mt-0.5">${escapeHtml(audit.templateName)}</p>
                        <p class="text-[11px] text-[#64748B] truncate">${escapeHtml(zone.shortName)} • ${escapeHtml(audit.location)}${audit.auditorDepartment ? ` • Dział: ${escapeHtml(audit.auditorDepartment)}` : ''}</p>
                      </div>
                      <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" data-action="open-reports-center" data-audit-id="${audit.id}" class="btn-action-outline px-2.5 py-1.5 rounded-lg text-[11px]">Podgląd</button>
                        <button type="button" data-action="download-board-pdf" data-audit-id="${audit.id}" class="btn-executive-dark px-2.5 py-1.5 rounded-lg text-[11px]">PDF Zarząd</button>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        </section>
      </div>
    `;

    document.getElementById('plane-3d-toggle')?.addEventListener('click', () => {
      planeSpinPaused = !planeSpinPaused;
      document.getElementById('plane-3d-toggle')?.classList.toggle('is-paused', planeSpinPaused);
    });

    document.getElementById('kaizen-next-quote')?.addEventListener('click', () => {
      kaizenQuoteIdx = (kaizenQuoteIdx + 1) % Math.max(1, (KAIZEN_QUOTES || []).length);
      renderStartView(container);
    });

    container.querySelectorAll('[data-podium-dept]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedDeptsHubId = btn.getAttribute('data-podium-dept') || 'lean';
        navigate('departments-hub', { deptId: selectedDeptsHubId });
      });
    });

    container.querySelectorAll('[data-podium-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedZonesHubId = btn.getAttribute('data-podium-zone') || 'kissfly';
        navigate('zones-hub', { zoneId: selectedZonesHubId });
      });
    });

    container.querySelectorAll('[data-start-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        startAuditTypeFilter = btn.getAttribute('data-start-type');
        renderStartView(container);
      });
    });

    container.querySelectorAll('[data-area-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        startAreaFilter = btn.getAttribute('data-area-filter');
        renderStartView(container);
      });
    });

    container.querySelectorAll('[data-toggle-area]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        const zId = row.getAttribute('data-toggle-area');
        expandedStartZoneId = expandedStartZoneId === zId ? null : zId;
        renderStartView(container);
      });
    });

    container.querySelectorAll('[data-start-kpi]').forEach((card) => {
      card.addEventListener('click', () => {
        const nextStatus = card.getAttribute('data-start-kpi');
        startFilter.status = nextStatus;
        renderStartView(container);
        document.getElementById('start-audit-explorer')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });

    container.querySelector('#start-search-input')?.addEventListener('input', (e) => {
      startFilter.query = e.target.value;
      const caret = e.target.selectionStart;
      renderStartView(container);
      const inp = document.getElementById('start-search-input');
      if (inp) {
        inp.focus();
        try {
          inp.setSelectionRange(caret, caret);
        } catch (err) {}
      }
    });

    container.querySelectorAll('[data-zone-kpi-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const zId = btn.getAttribute('data-zone-id');
        const dId = btn.getAttribute('data-dept-id');
        if (expandedZoneKpi.zoneId === zId && expandedZoneKpi.deptId === dId) {
          expandedZoneKpi = { zoneId: null, deptId: null };
        } else {
          expandedZoneKpi = { zoneId: zId, deptId: dId };
        }
        renderStartView(container);
      });
    });

    container.querySelectorAll('[data-zone-card-toggle]').forEach((hdr) => {
      hdr.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        const zId = hdr.getAttribute('data-zone-card-toggle');
        if (expandedZoneKpi.zoneId === zId) {
          expandedZoneKpi = { zoneId: null, deptId: null };
        } else {
          const kpis = getZoneDepartmentKpis(getZone(zId));
          const lowest = kpis.length ? [...kpis].sort((a, b) => a.score - b.score)[0] : null;
          expandedZoneKpi = { zoneId: zId, deptId: lowest ? lowest.id : null };
        }
        renderStartView(container);
      });
    });

    container.querySelectorAll('[data-open-audit-detail]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        openAuditDetailModal(row.getAttribute('data-open-audit-detail'));
      });
    });

    if (ent && ent.animateStatisticsIn) ent.animateStatisticsIn(container);
  }

  // ---------- VIEW 2: UPGRADED EXECUTIVE ZONE DASHBOARD ----------
  function renderZoneView(container, zoneId) {
    const stats = computeZoneStats(zoneId);
    const { zone, audits, avgScore, openCapa, criticalCapa, totalPhotos, timeliness, failByCategory } = stats;

    // SVG circular progress ring calculation
    const radius = 28;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (avgScore / 100) * circumference;

    container.innerHTML = `
      <div class="animate-view space-y-8">
        <!-- Executive Zone Header Card -->
        <section class="exec-card p-7 sm:p-8">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div class="space-y-2.5 max-w-2xl">
              <div class="flex items-center gap-2.5 flex-wrap">
                <span class="px-3 py-1 rounded-lg bg-fly-ink text-[#BAE6FD] text-xs font-mono font-semibold">${escapeHtml(zone.code)}</span>
                <span class="aero-tile-subtle px-3 py-1 text-xs font-semibold text-[#334155]">${escapeHtml(zone.subtitle)}</span>
                <span class="text-xs text-fly-muted">Właściciel obszaru: <strong class="text-fly-ink">${escapeHtml(zone.defaultManager)}</strong></span>
              </div>
              <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-fly-ink">${escapeHtml(zone.name)}</h1>
              <p class="text-sm text-[#334155] leading-relaxed">${escapeHtml(zone.description)}</p>
            </div>

            <div class="shrink-0">
              <button
                type="button"
                data-action="start-zone-audit"
                data-zone-id="${zone.id}"
                class="btn-hero-audit inline-flex items-center gap-3 px-6 py-4 rounded-2xl text-sm font-extrabold"
              >
                <span class="hero-plane-badge w-8 h-8 rounded-lg flex items-center justify-center">✈</span>
                <span>Nowy audyt w tej strefie</span>
              </button>
              <button
                type="button"
                data-action="edit-zone-templates"
                data-zone-id="${zone.id}"
                class="btn-action-outline mt-3 w-full px-4 py-2.5 rounded-xl text-xs"
              >
                ✎ Edytuj pytania / szablony tej strefy
              </button>
            </div>
          </div>
        </section>

        <!-- 4 Executive KPI Cards (All Interactive) -->
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <!-- Compliance Ring Card with Liquid Chrome Bezel -->
          <div id="zkpi-compliance" class="exec-card exec-card-interactive p-6 flex items-center justify-between ${zoneFilter.status === 'all' && !zoneFilter.capaOnlyCritical ? 'kpi-filter-active' : ''}">
            <div>
              <p class="text-[11px] font-bold uppercase tracking-wider text-fly-muted">Zgodność Strefy</p>
              <span class="font-mono text-3xl font-semibold tracking-tight text-fly-ink mt-2 block">${avgScore}%</span>
              <span class="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md mt-2 ${avgScore >= 90 ? 'status-ok' : 'status-warn'}">
                ${avgScore >= 90 ? '✓ W normie EASA' : '• Wymaga nadzoru'}
              </span>
            </div>
            <div class="kpi-chrome-ring">
              <div class="kpi-chrome-ring-inner p-1.5">
                <svg class="w-16 h-16 -rotate-90 shrink-0" viewBox="0 0 68 68">
                  <circle cx="34" cy="34" r="${radius}" stroke="#E0F2FE" stroke-width="6" fill="none" />
                  <circle cx="34" cy="34" r="${radius}" class="svg-ring-progress" stroke="${avgScore >= 90 ? '#059669' : '#0284C7'}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" fill="none" />
                </svg>
              </div>
            </div>
          </div>

          <!-- Open CAPA Card -->
          <div id="zkpi-capa" class="exec-card exec-card-interactive p-6 ${zoneFilter.capaOnlyCritical ? 'kpi-filter-active' : ''}">
            <p class="text-[11px] font-bold uppercase tracking-wider text-fly-muted">Otwarte Działania CAPA</p>
            <div class="mt-2 flex items-baseline gap-2.5">
              <span class="font-mono text-3xl font-semibold tracking-tight text-fly-ink">${openCapa.length}</span>
              ${
                criticalCapa > 0
                  ? `<span class="status-alert text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md">${criticalCapa} pilne</span>`
                  : `<span class="text-xs text-fly-muted">zaleceń</span>`
              }
            </div>
            <p class="text-xs text-[#0284C7] font-semibold mt-3">${zoneFilter.capaOnlyCritical ? '✓ Filtr: tylko krytyczne (kliknij reset)' : 'Kliknij, aby filtrować krytyczne →'}</p>
          </div>

          <!-- SLA Timeliness Card -->
          <div data-action="open-schedule-modal" class="exec-card exec-card-interactive p-6">
            <p class="text-[11px] font-bold uppercase tracking-wider text-fly-muted">Terminowość SLA</p>
            <div class="mt-2 flex items-baseline gap-2">
              <span class="font-mono text-3xl font-semibold tracking-tight text-fly-ink">${timeliness}%</span>
              <span class="text-xs font-mono text-fly-muted">cel 95%</span>
            </div>
            <div class="mt-3.5 w-full h-2 bg-[#E0F2FE] rounded-full overflow-hidden">
              <div class="h-full bg-[#38BDF8] rounded-full" style="width: ${timeliness}%"></div>
            </div>
          </div>

          <!-- Audits & Photo Evidence Card -->
          <div id="zkpi-photos" class="exec-card exec-card-interactive p-6 ${zoneFilter.status === 'photos' ? 'kpi-filter-active' : ''}">
            <p class="text-[11px] font-bold uppercase tracking-wider text-fly-muted">Archiwum i Dowody</p>
            <div class="mt-2 flex items-baseline gap-3">
              <span class="font-mono text-3xl font-semibold tracking-tight text-fly-ink">${audits.length}</span>
              <span class="text-xs text-fly-muted">protokołów</span>
            </div>
            <p class="text-xs font-mono text-[#334155] mt-3">
              📷 ${totalPhotos} zdjęć • FOD:${failByCategory.FOD} 5S:${failByCategory['5S']} BHP:${failByCategory.BHP}
            </p>
          </div>
        </section>

        <!-- CAPA CORRECTIVE ACTIONS FOR AREA MANAGER -->
        <section id="zone-capa-section" class="exec-card p-6 sm:p-8 space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-fly-line">
            <div>
              <span class="text-[10px] font-mono font-bold uppercase tracking-[0.15em] text-fly-hover">Plan Naprawczy Strefy</span>
              <h2 class="text-lg font-extrabold text-fly-ink mt-0.5">Otwarte działania korygujące (CAPA) dla Kierownika Obszaru</h2>
            </div>
            <button
              type="button"
              id="toggle-new-capa-btn"
              class="self-start sm:self-auto px-4 py-2 rounded-xl bg-slate-100 hover:bg-[#E0F2FE] text-xs font-bold text-fly-ink transition-colors"
            >
              + Dodaj zalecenie ręcznie
            </button>
          </div>

          <form id="new-capa-form" data-zone-id="${zone.id}" class="hidden p-5 rounded-2xl bg-slate-50 border border-fly-line space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div class="sm:col-span-2">
                <label class="block text-xs font-bold uppercase tracking-wider text-fly-muted mb-1.5">Co stwierdzono (Tytuł CAPA)</label>
                <input name="title" type="text" required placeholder="np. Zatarte linie strefy odkładczej GSE..." class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-fly-line text-sm text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky" />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-fly-muted mb-1.5">Kategoria</label>
                <select name="category" class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-fly-line text-sm text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky">
                  <option value="FOD">FOD</option>
                  <option value="5S">5S</option>
                  <option value="BHP">BHP</option>
                  <option value="AVSEC">AVSEC</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-fly-muted mb-1.5">Termin wykonania</label>
                <input name="dueDate" type="date" required value="${toISODateLocal(new Date(Date.now() + 3 * 86400000))}" class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-fly-line text-sm font-mono text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky" />
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div class="sm:col-span-2">
                <label class="block text-xs font-bold uppercase tracking-wider text-fly-muted mb-1.5">Co konkretnie poprawić i jak (Instrukcja)</label>
                <input name="remediation" type="text" required placeholder="Konkretny sposób usunięcia niezgodności..." class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-fly-line text-sm text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky" />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-fly-muted mb-1.5">Odpowiedzialny</label>
                <input name="owner" type="text" required value="${escapeHtml(zone.defaultManager)}" class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-fly-line text-sm text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky" />
              </div>
            </div>
            <div class="flex justify-end">
              <button type="submit" class="btn-executive-dark px-5 py-2.5 rounded-xl text-xs font-bold">
                Zapisz zadanie CAPA
              </button>
            </div>
          </form>

          <div class="space-y-3">
            ${(() => {
              const displayedCapa = zoneFilter.capaOnlyCritical ? openCapa.filter((c) => c.priority === 'critical') : openCapa;
              if (displayedCapa.length === 0) {
                return `
                  <div class="py-10 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <p class="text-sm font-bold text-fly-ink">${zoneFilter.capaOnlyCritical ? 'Brak pilnych/krytycznych CAPA w tej strefie.' : `Brak otwartych niezgodności CAPA w strefie ${escapeHtml(zone.shortName)}`}</p>
                    <p class="text-xs text-fly-muted mt-1">Wszystkie zalecenia poaudytowe zostały zrealizowane i zamknięte.</p>
                  </div>
                `;
              }
              return displayedCapa
                .map((c) => {
                  const pMeta = window.FlyAuPDF.getPriorityMeta(c.priority);
                  return `
                    <div class="aero-tile p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div class="space-y-2 max-w-3xl">
                        <div class="flex items-center gap-2 flex-wrap">
                          <span class="text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-md bg-fly-ink text-[#BAE6FD]">${escapeHtml(c.category)}</span>
                          <span class="text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-md ${
                            c.priority === 'critical' ? 'status-alert' : 'status-warn'
                          }">${pMeta.label}</span>
                          <span class="text-xs font-mono font-semibold text-fly-muted">${escapeHtml(c.id)}</span>
                          ${
                            c.auditRef
                              ? `<button type="button" data-action="open-reports-center" data-audit-id="${c.auditRef}" class="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer">Protokół <span class="font-mono">${escapeHtml(c.auditRef)}</span> →</button>`
                              : ''
                          }
                        </div>
                        <p class="text-sm font-bold text-fly-ink">${escapeHtml(c.title)}</p>
                        ${
                          c.remediation
                            ? `<p class="text-xs text-[#334155] aero-tile-subtle px-3.5 py-2"><strong class="text-[#0284C7]">Jak naprawić:</strong> ${escapeHtml(c.remediation)}</p>`
                            : ''
                        }
                        <p class="text-xs text-fly-muted">
                          Odpowiedzialny: <strong class="text-fly-ink">${escapeHtml(c.owner)}</strong> • Termin SLA: <span class="font-mono font-semibold text-fly-ink">${escapeHtml(formatHumanDate(c.dueDate))}</span>
                        </p>
                      </div>

                      <button
                        type="button"
                        data-action="close-capa"
                        data-capa-id="${c.id}"
                        class="btn-action-outline self-start lg:self-center shrink-0 px-4 py-2.5 rounded-xl text-xs"
                      >
                        ✓ Potwierdź wykonanie
                      </button>
                    </div>
                  `;
                })
                .join('');
            })()}
          </div>
        </section>

        <!-- ZONE AUDIT HISTORY TABLE -->
        <section id="zone-history-section" class="exec-card overflow-hidden">
          <div class="px-7 py-5 border-b border-fly-line flex flex-wrap items-center justify-between gap-3">
            <div>
              <span class="text-[10px] font-mono font-bold uppercase tracking-[0.15em] text-fly-muted">Rejestr Kontroli (kliknij wiersz po szczegóły)</span>
              <h2 class="text-lg font-extrabold text-fly-ink mt-0.5">Historia audytów i raportów strefy</h2>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <input id="zone-hist-search" type="search" value="${escapeHtml(zoneFilter.query)}" placeholder="Szukaj rejsu, audytora..." class="px-3 py-1.5 rounded-xl bg-white border border-[#DBEAFE] text-xs font-semibold text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky" />
              <div class="aero-tab-track">
                <button type="button" data-zh-status="all" class="aero-tab px-2.5 py-1 text-[11px] ${zoneFilter.status === 'all' ? 'active' : ''}">Wszystkie</button>
                <button type="button" data-zh-status="ok" class="aero-tab px-2.5 py-1 text-[11px] ${zoneFilter.status === 'ok' ? 'active' : ''}">≥90%</button>
                <button type="button" data-zh-status="warn" class="aero-tab px-2.5 py-1 text-[11px] ${zoneFilter.status === 'warn' ? 'active' : ''}">&lt;90%</button>
                <button type="button" data-zh-status="photos" class="aero-tab px-2.5 py-1 text-[11px] ${zoneFilter.status === 'photos' ? 'active' : ''}">📷 Foto</button>
              </div>
            </div>
          </div>

          ${(() => {
            const zq = (zoneFilter.query || '').trim().toLowerCase();
            const filteredZoneAudits = audits.filter((a) => {
              if (zoneFilter.status === 'ok' && Number(a.score) < 90) return false;
              if (zoneFilter.status === 'warn' && Number(a.score) >= 90) return false;
              if (zoneFilter.status === 'photos' && countAuditPhotos(a) === 0) return false;
              if (zq) {
                const hay = `${a.id} ${a.templateName} ${a.location} ${a.flightReg || ''} ${a.receiver} ${a.auditor}`.toLowerCase();
                if (!hay.includes(zq)) return false;
              }
              return true;
            });
            return filteredZoneAudits.length === 0
              ? `
                <div class="p-10 text-center text-sm text-fly-muted">Brak audytów spełniających wybrane kryteria w tej strefie.</div>
              `
              : `
                <div class="overflow-x-auto">
                  <table class="w-full text-left border-collapse">
                    <thead>
                      <tr class="bg-slate-50 border-b border-fly-line text-[11px] font-bold uppercase tracking-wider text-fly-muted">
                        <th class="py-3.5 px-6">Protokół / Data</th>
                        <th class="py-3.5 px-6">Lista kontrolna</th>
                        <th class="py-3.5 px-6">Stanowisko / Rejs</th>
                        <th class="py-3.5 px-6">Kierownik / Audytor</th>
                        <th class="py-3.5 px-6">Wynik</th>
                        <th class="py-3.5 px-6 text-right">Raporty (Zarząd & Kierownik)</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-200/70 text-sm">
                      ${filteredZoneAudits
                        .map((a) => {
                          const pCount = countAuditPhotos(a);
                          const pill =
                            a.score >= 90
                              ? 'status-ok'
                              : a.score >= 80
                              ? 'status-warn'
                              : 'status-alert';
                          return `
                            <tr data-open-audit-detail="${a.id}" class="row-interactive">
                              <td class="py-4 px-6">
                                <div class="font-mono text-xs font-semibold text-fly-ink">${escapeHtml(a.id)}</div>
                                <div class="font-mono text-xs text-fly-muted mt-0.5">${escapeHtml(formatShortDateTime(a.completedAt))}</div>
                              </td>
                              <td class="py-4 px-6">
                                <div class="font-bold text-fly-ink">${escapeHtml(a.templateName)}</div>
                                ${pCount > 0 ? `<span class="text-[11px] font-mono text-[#0284C7]">📷 ${pCount} zdjęć dowodowych</span>` : ''}
                              </td>
                              <td class="py-4 px-6">
                                <div class="font-mono text-xs font-semibold text-fly-ink">${escapeHtml(a.location)}</div>
                                <div class="font-mono text-xs text-fly-muted mt-0.5">${escapeHtml(a.flightReg || '—')}</div>
                              </td>
                              <td class="py-4 px-6">
                                <div class="text-xs font-bold text-fly-ink truncate max-w-[200px]">${escapeHtml(a.receiver)}</div>
                                <div class="text-[11px] text-fly-muted truncate max-w-[200px]">Audytor: ${escapeHtml(a.auditor)}</div>
                              </td>
                              <td class="py-4 px-6">
                                <span class="font-mono text-xs font-semibold px-2.5 py-1 rounded-lg ${pill}">${a.score}%</span>
                              </td>
                              <td class="py-4 px-6 text-right whitespace-nowrap space-x-1.5">
                                <button
                                  type="button"
                                  data-action="open-reports-center"
                                  data-audit-id="${a.id}"
                                  class="btn-action-outline px-3 py-1.5 rounded-lg text-xs"
                                >
                                  Otwórz raporty
                                </button>
                                <button
                                  type="button"
                                  data-action="download-board-pdf"
                                  data-audit-id="${a.id}"
                                  title="Pobierz raport PDF dla Zarządu"
                                  class="btn-executive-dark px-2.5 py-1.5 rounded-lg text-[11px]"
                                >
                                  PDF Zarząd
                                </button>
                                <button
                                  type="button"
                                  data-action="download-manager-pdf"
                                  data-audit-id="${a.id}"
                                  title="Pobierz raport PDF dla Kierownika Obszaru"
                                  class="btn-led-primary px-2.5 py-1.5 rounded-lg text-[11px]"
                                >
                                  PDF Kierownik
                                </button>
                              </td>
                            </tr>
                          `;
                        })
                        .join('')}
                    </tbody>
                  </table>
                </div>
              `;
          })()}
        </section>
      </div>
    `;

    document.getElementById('zkpi-compliance')?.addEventListener('click', () => {
      zoneFilter.status = 'all';
      zoneFilter.capaOnlyCritical = false;
      renderZoneView(container, zoneId);
      document.getElementById('zone-history-section')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      showToast('Wyświetlono pełną historię protokołów strefy.', 'info');
    });
    document.getElementById('zkpi-capa')?.addEventListener('click', () => {
      zoneFilter.capaOnlyCritical = !zoneFilter.capaOnlyCritical;
      renderZoneView(container, zoneId);
      document.getElementById('zone-capa-section')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      showToast(zoneFilter.capaOnlyCritical ? 'Filtr CAPA: tylko priorytet krytyczny.' : 'Filtr CAPA: wszystkie otwarte.', 'info');
    });
    document.getElementById('zkpi-photos')?.addEventListener('click', () => {
      zoneFilter.status = zoneFilter.status === 'photos' ? 'all' : 'photos';
      renderZoneView(container, zoneId);
      document.getElementById('zone-history-section')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      showToast(zoneFilter.status === 'photos' ? 'Filtr historii: tylko protokoły ze zdjęciami.' : 'Filtr historii: wszystkie protokoły.', 'info');
    });
    document.getElementById('zone-hist-search')?.addEventListener('input', (e) => {
      zoneFilter.query = e.target.value;
      const pos = e.target.selectionStart;
      renderZoneView(container, zoneId);
      const inp = document.getElementById('zone-hist-search');
      if (inp) {
        inp.focus();
        try {
          inp.setSelectionRange(pos, pos);
        } catch (err) {}
      }
    });
    container.querySelectorAll('[data-zh-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        zoneFilter.status = btn.getAttribute('data-zh-status');
        renderZoneView(container, zoneId);
      });
    });

    container.querySelectorAll('[data-open-audit-detail]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        openAuditDetailModal(row.getAttribute('data-open-audit-detail'));
      });
    });

    const toggleCapaBtn = document.getElementById('toggle-new-capa-btn');
    const newCapaForm = document.getElementById('new-capa-form');
    if (toggleCapaBtn && newCapaForm) {
      toggleCapaBtn.addEventListener('click', () => newCapaForm.classList.toggle('hidden'));
      newCapaForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(newCapaForm);
        const entry = {
          id: `CAPA-EPGD-${String(Math.floor(100 + Math.random() * 900))}`,
          zoneId: zone.id,
          category: fd.get('category') || 'OPS',
          priority: 'high',
          title: String(fd.get('title') || '').trim(),
          remediation: String(fd.get('remediation') || '').trim(),
          owner: String(fd.get('owner') || '').trim(),
          dueDate: fd.get('dueDate'),
          auditRef: null,
          status: 'open'
        };
        if (!entry.title) return;
        state.capa.unshift(entry);
        saveState();
        renderSidebar();
        renderZoneView(container, zone.id);
        showToast('Dodano zadanie naprawcze CAPA dla kierownika obszaru.');
      });
    }
  }

  // ---------- VIEW 3: UPGRADED CROSS-ZONE ANALYTICS ----------
  function getActiveCompareZoneIds() {
    const existing = ZONES.map((z) => z.id);
    if (!existing.includes(compareState.zoneA)) compareState.zoneA = existing[0];
    if (!existing.includes(compareState.zoneB)) compareState.zoneB = existing[1] || existing[0];
    compareState.selectedZones = compareState.selectedZones.filter((id) => existing.includes(id));
    if (compareState.mode === 'pair') {
      const pair = [compareState.zoneA, compareState.zoneB];
      return pair[0] === pair[1] ? [pair[0]] : pair;
    }
    if (compareState.mode === 'all') return ZONES.map((z) => z.id);
    return compareState.selectedZones.length > 0 ? compareState.selectedZones : [ZONES[0].id];
  }

  function getDeptMeta(deptId) {
    return DEPARTMENTS_PALETTE.find((d) => d.id === deptId) || DEPARTMENTS_PALETTE[3];
  }

  function addMinutesToTimeStr(timeStr, minsToAdd = 90) {
    const [hh, mm] = String(timeStr || '09:00').split(':').map(Number);
    const total = (Number.isFinite(hh) ? hh : 9) * 60 + (Number.isFinite(mm) ? mm : 0) + minsToAdd;
    const clamped = ((total % 1440) + 1440) % 1440;
    return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`;
  }

  function formatScheduledTitle(entry, zone, dept) {
    if (entry.title) return entry.title;
    const zShort = (zone && zone.shortName ? zone.shortName : 'GDN').replace(/\s*\(5S\)/i, '').toUpperCase();
    if (entry.zoneId === 'kissfly' && dept.id === 'lean') return 'AUDYT LEAN STREFY KISS & FLY';
    return `${dept.auditPrefix} — ${zShort}`;
  }

  function showDonutTooltip(e, targetEl) {
    let tip = document.getElementById('flyau-donut-tooltip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'flyau-donut-tooltip';
      document.body.appendChild(tip);
    }
    const zoneName = targetEl.getAttribute('data-donut-zone-name') || '';
    const deptName = targetEl.getAttribute('data-donut-dept-name') || '';
    const color = targetEl.getAttribute('data-donut-color') || '#3B82F6';
    const score = Number(targetEl.getAttribute('data-donut-score') || 0);
    const missing = Number(targetEl.getAttribute('data-donut-missing') || 0);
    const openCnt = Number(targetEl.getAttribute('data-donut-open') || 0);

    tip.innerHTML = `
      <div class="p-3 space-y-2">
        <div class="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-1.5">
          <span class="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color:${escapeHtml(color)};"></span>
            <span>${escapeHtml(deptName)}</span>
          </span>
          <span class="font-mono text-xs font-bold text-[#0F172A]">${score}%</span>
        </div>
        <div class="text-[11px] text-[#475569] space-y-1">
          <div class="flex items-center justify-between gap-3">
            <span>Strefa:</span>
            <span class="font-semibold text-[#0F172A]">${escapeHtml(zoneName)}</span>
          </div>
          <div class="flex items-center justify-between gap-3">
            <span>Status zgodności:</span>
            <span class="font-mono font-bold ${missing > 0 ? 'text-[#DC2626]' : 'text-[#15803D]'}">
              ${missing > 0 ? `Brakuje ${missing}%` : '✓ 100% Pełna zgodność'}
            </span>
          </div>
          <div class="flex items-center justify-between gap-3">
            <span>Otwarte niezgodności:</span>
            <span class="font-mono font-semibold text-[#0F172A]">${openCnt}</span>
          </div>
        </div>
        <div class="pt-1 border-t border-[#F1F5F9] text-[10px] font-semibold text-[#3B82F6]">
          Kliknij, aby przefiltrować wykaz braków ↓
        </div>
      </div>
    `;
    const pad = 14;
    const tipRect = tip.getBoundingClientRect();
    let left = e.clientX + 16;
    let top = e.clientY + 14;
    if (left + tipRect.width > window.innerWidth - pad) left = e.clientX - tipRect.width - 14;
    if (top + tipRect.height > window.innerHeight - pad) top = e.clientY - tipRect.height - 12;
    tip.style.left = `${Math.max(pad, left)}px`;
    tip.style.top = `${Math.max(pad, top)}px`;
  }

  function hideDonutTooltip() {
    document.getElementById('flyau-donut-tooltip')?.remove();
  }

  function computeZoneDeptAnalytics() {
    const zonesList = ZONES.filter(Boolean);
    const zoneAnalytics = zonesList.map((zone) => {
      const segments = DEPARTMENTS_PALETTE.map((dept) => {
        const allItems = state.capa.filter(
          (c) => c.zoneId === zone.id && (c.deptId || inferDeptIdFromAuditOrCapa(c)) === dept.id
        );
        const openItems = allItems.filter((c) => c.status !== 'verified' && c.status !== 'closed');
        const verifiedItems = allItems.filter((c) => c.status === 'verified' || c.status === 'closed');
        const openWeightSum = openItems.reduce((acc, c) => acc + Number(c.weightPct || 10), 0);

        const matchingAudits = [...state.audits]
          .filter((a) => a.zoneId === zone.id && (a.deptId || inferDeptIdFromAuditOrCapa(a)) === dept.id)
          .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
        const newestUserAudit = matchingAudits.find((a) => !String(a.id).startsWith('GDN-AUD-2026-09'));

        let score;
        if (newestUserAudit) {
          const auditOpenFails = openItems.filter((c) => c.auditRef === newestUserAudit.id);
          const verifiedFromAudit = verifiedItems.filter((c) => c.auditRef === newestUserAudit.id);
          const bonus = verifiedFromAudit.reduce((acc, c) => acc + Number(c.weightPct || 8), 0);
          score = Math.max(38, Math.min(100, Math.round(Number(newestUserAudit.score || 100) + (auditOpenFails.length === 0 ? 100 - Number(newestUserAudit.score || 100) : bonus))));
        } else {
          score = Math.max(38, Math.min(100, 100 - openWeightSum));
        }

        const missingPct = Math.max(0, 100 - score);
        return {
          deptId: dept.id,
          deptName: dept.name,
          shortName: dept.shortName,
          color: dept.color,
          softBg: dept.softBg,
          softBorder: dept.softBorder,
          textColor: dept.textColor,
          score,
          missingPct,
          openCount: openItems.length,
          verifiedCount: verifiedItems.length,
          openItems,
          allItems
        };
      });

      const overallScore = segments.length
        ? Math.round(segments.reduce((sum, s) => sum + s.score, 0) / segments.length)
        : 100;
      const totalOpen = segments.reduce((sum, s) => sum + s.openCount, 0);

      return {
        zone,
        segments,
        overallScore,
        totalOpen
      };
    });

    const deptRankings = DEPARTMENTS_PALETTE.map((dept) => {
      const segs = zoneAnalytics.map((za) => za.segments.find((s) => s.deptId === dept.id)).filter(Boolean);
      const avgScore = segs.length ? Math.round(segs.reduce((a, s) => a + s.score, 0) / segs.length) : 100;
      const openCount = segs.reduce((a, s) => a + s.openCount, 0);
      const lowestZone = zoneAnalytics
        .map((za) => ({ zone: za.zone, seg: za.segments.find((s) => s.deptId === dept.id) }))
        .sort((a, b) => (a.seg?.score || 0) - (b.seg?.score || 0))[0];
      return { dept, avgScore, openCount, lowestZone };
    });

    const deptAnalytics = DEPARTMENTS_PALETTE.map((dept) => {
      const zoneSegments = zoneAnalytics.map((za, zIdx) => {
        const zSeg = za.segments.find((s) => s.deptId === dept.id);
        const zCol = getZoneColorMeta(za.zone.id, zIdx);
        return {
          segKey: za.zone.id,
          zoneId: za.zone.id,
          zoneName: za.zone.shortName,
          deptId: dept.id,
          deptName: dept.name,
          shortName: za.zone.shortName,
          color: zCol.color,
          softBg: zCol.softBg,
          softBorder: zCol.softBorder,
          textColor: zCol.textColor,
          score: zSeg ? zSeg.score : 100,
          missingPct: zSeg ? zSeg.missingPct : 0,
          openCount: zSeg ? zSeg.openCount : 0
        };
      });
      const avgScore = zoneSegments.length
        ? Math.round(zoneSegments.reduce((sum, s) => sum + s.score, 0) / zoneSegments.length)
        : 100;
      const totalOpen = zoneSegments.reduce((sum, s) => sum + s.openCount, 0);
      const perfectZones = zoneSegments.filter((s) => s.score === 100).length;
      return {
        dept,
        segments: zoneSegments,
        overallScore: avgScore,
        totalOpen,
        perfectZones
      };
    });

    const allDeficiencies = [];
    let perfectPairsCount = 0;
    zoneAnalytics.forEach((za) => {
      za.segments.forEach((seg) => {
        if (seg.score === 100) perfectPairsCount += 1;
        if (seg.allItems.length > 0) {
          seg.allItems.forEach((item) => {
            const itemOpen = item.status !== 'verified' && item.status !== 'closed';
            allDeficiencies.push({
              ...item,
              zone: za.zone,
              dept: getDeptMeta(seg.deptId),
              weightPct: Number(item.weightPct || 10),
              score: seg.score,
              isOpen: itemOpen,
              isCompliantBenchmark: !itemOpen && seg.score === 100
            });
          });
        }
        if (seg.score === 100 && seg.openCount === 0 && seg.allItems.length === 0) {
          allDeficiencies.push({
            id: `BENCH-${za.zone.id}-${seg.deptId}`,
            zoneId: za.zone.id,
            zone: za.zone,
            dept: getDeptMeta(seg.deptId),
            weightPct: 0,
            score: 100,
            isOpen: false,
            isCompliantBenchmark: true,
            title: '100% zgodności • Brak odchyleń — standard w pełni utrzymany',
            remediation: `Wzorcowy wynik audytu w obszarze ${seg.deptName} (${za.zone.shortName}). Punkt kontrolny utrzymany jako benchmark Lean dla portu GDN.`,
            location: `${za.zone.shortName} • Pełny standard`
          });
        }
      });
    });

    allDeficiencies.sort((a, b) => {
      if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
      if (a.isOpen) return b.weightPct - a.weightPct;
      return b.score - a.score;
    });

    return { zoneAnalytics, deptAnalytics, deptRankings, allDeficiencies, perfectPairsCount };
  }

  function renderCompareView(container) {
    hideFloatingOverlays();
    destroyCompareCharts();
    const ent = window.FlyAuEnterprise;
    const { zoneAnalytics, deptAnalytics, deptRankings, allDeficiencies, perfectPairsCount } = computeZoneDeptAnalytics();

    const airportAvg = Math.round(zoneAnalytics.reduce((a, z) => a + z.overallScore, 0) / Math.max(1, zoneAnalytics.length));
    const bestZone = [...zoneAnalytics].sort((a, b) => b.overallScore - a.overallScore)[0];
    const focusZone = [...zoneAnalytics].sort((a, b) => a.overallScore - b.overallScore)[0];
    const totalOpenDef = allDeficiencies.filter((d) => d.isOpen).length;
    const totalCompliantItems = allDeficiencies.filter((d) => !d.isOpen).length;
    const todayIso = toISODateLocal(new Date());

    const filteredDeficiencies = allDeficiencies.filter((d) => {
      if (analyticsFilter.zoneId !== 'all' && d.zoneId !== analyticsFilter.zoneId) return false;
      if (analyticsFilter.deptId !== 'all' && d.dept.id !== analyticsFilter.deptId) return false;
      if (analyticsFilter.status === 'open' && !d.isOpen) return false;
      if (analyticsFilter.status === 'perfect' && d.isOpen) return false;
      return true;
    });

    container.innerHTML = `
      <div class="animate-view space-y-6">
        <!-- Header & Color Legend -->
        <section class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span class="text-[11px] font-mono uppercase tracking-[0.14em] text-[#3B82F6] font-semibold">Statystyki Stref × Działy • Port Lotniczy Gdańsk (GDN)</span>
            <h1 class="text-2xl sm:text-[26px] font-bold tracking-tight text-[#0F172A] mt-0.5">
              Analiza Stref Lotniska (Każdy dział audytuje każdą strefę)
            </h1>
            <p class="text-sm text-[#64748B] mt-1">
              Widoczne są wszystkie obszary — w tym wzorcowe wyniki <strong class="text-[#15803D]">100% zgodności</strong>. Najedź na kolorowy wycinek kółka lub kliknij, aby zawęzić wykaz.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <div class="aero-tab-track">
              <button type="button" data-an-persp="both" class="aero-tab px-3 py-1.5 text-xs ${analyticsPerspective === 'both' ? 'active' : ''}">Oba widoki</button>
              <button type="button" data-an-persp="zones" class="aero-tab px-3 py-1.5 text-xs ${analyticsPerspective === 'zones' ? 'active' : ''}">Widok A: Strefy × Działy</button>
              <button type="button" data-an-persp="depts" class="aero-tab px-3 py-1.5 text-xs ${analyticsPerspective === 'depts' ? 'active' : ''}">Widok B: Działy × Strefy</button>
            </div>
            <button type="button" data-action="start-new-audit" class="btn-primary-flat px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5">
              <span>+</span>
              <span>Nowy audyt</span>
            </button>
          </div>
        </section>

        ${ent ? ent.renderDepartmentLegend(DEPARTMENTS_PALETTE, analyticsFilter.deptId, 'data-an-dept') : ''}

        <!-- Top 4 KPI Summary Cards -->
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="exec-card exec-card-hoverable p-5 flex items-center justify-between">
            <div>
              <span class="text-[11px] font-semibold text-[#64748B]">Średnia zgodność GDN (${zoneAnalytics.length} stref)</span>
              <div class="font-mono text-2xl font-bold text-[#0F172A] mt-1" data-countup="${airportAvg}" data-suffix="%">0%</div>
            </div>
            ${ent ? ent.renderFlatDonutGauge(airportAvg, '#60A5FA', 58, '#DBEAFE') : ''}
          </div>
          <div data-an-zone="${bestZone.zone.id}" class="exec-card exec-card-interactive p-5">
            <span class="text-[11px] font-semibold text-[#64748B]">Lider spośród ${zoneAnalytics.length} stref</span>
            <span class="text-sm font-bold text-[#0F172A] block mt-1.5 truncate">${escapeHtml(bestZone.zone.shortName)}</span>
            <span class="status-ok inline-block text-[11px] font-mono font-bold px-2 py-0.5 rounded-full mt-2">${bestZone.overallScore}% zgodności</span>
          </div>
          <div id="an-jump-perfect" class="exec-card exec-card-interactive p-5">
            <span class="text-[11px] font-semibold text-[#64748B]">Wzorcowe obszary (100% Lean)</span>
            <div class="flex items-baseline justify-between mt-1.5">
              <span class="font-mono text-2xl font-bold text-[#15803D]">${perfectPairsCount} / ${zoneAnalytics.length * DEPARTMENTS_PALETTE.length}</span>
              <span class="text-[11px] font-semibold text-[#15803D]">Pokaż 100% ↓</span>
            </div>
            <span class="text-[11px] text-[#64748B] block mt-1">Standard w pełni utrzymany</span>
          </div>
          <div id="an-jump-deficiencies" class="exec-card exec-card-interactive p-5">
            <span class="text-[11px] font-semibold text-[#64748B]">Punkty wymagające poprawy</span>
            <div class="flex items-baseline justify-between mt-1.5">
              <span class="font-mono text-2xl font-bold text-[#DC2626]">${totalOpenDef}</span>
              <span class="text-[11px] font-semibold text-[#3B82F6]">Zobacz wszystkie ↓</span>
            </div>
            <span class="text-[11px] text-[#64748B] block mt-1">Najniżej: ${escapeHtml(focusZone.zone.shortName)} (${focusZone.overallScore}%)</span>
          </div>
        </section>

        <!-- WIDOK A: 5 MULTI-SEGMENT DONUT CHARTS FOR GDN ZONES -->
        ${
          analyticsPerspective === 'both' || analyticsPerspective === 'zones'
            ? `
              <section class="space-y-3">
                <div class="flex items-center justify-between gap-2">
                  <h2 class="text-sm font-bold uppercase tracking-wider text-[#475569]">Widok A: Wszystkie strefy lotniska (${zoneAnalytics.length}) z podziałem na działy (${DEPARTMENTS_PALETTE.length})</h2>
                  <span class="text-[11px] text-[#64748B]">Najedź na wycinek działu, aby podejrzeć wynik</span>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  ${zoneAnalytics
                    .map((za) => {
                      const isZoneFiltered = analyticsFilter.zoneId === za.zone.id;
                      const isZoneLiveToday =
                        (studio.open && studio.draft && studio.draft.zoneId === za.zone.id) ||
                        state.scheduled.some((s) => s.zoneId === za.zone.id && s.date === todayIso && s.status !== 'completed');
                      return `
                        <article class="exec-card exec-card-hoverable p-5 space-y-4 ${isZoneFiltered ? 'border-[#3B82F6]' : ''}">
                          <div class="flex items-start justify-between gap-2">
                            <div class="flex items-center gap-2.5 min-w-0">
                              <span class="w-8 h-8 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0">
                                ${za.zone.icon}
                              </span>
                              <div class="min-w-0">
                                <div class="flex items-center gap-1.5 flex-wrap">
                                  <h3 class="text-sm font-bold text-[#0F172A] truncate">${escapeHtml(za.zone.name)}</h3>
                                  ${
                                    isZoneLiveToday
                                      ? `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-[10px] font-semibold shrink-0"><span class="live-dot-wrap" aria-hidden="true"><span class="live-dot-ping bg-[#22C55E]"></span><span class="live-dot-core bg-[#16A34A]"></span></span>Live</span>`
                                      : ''
                                  }
                                </div>
                                <span class="text-[11px] font-mono text-[#64748B]">${escapeHtml(za.zone.code)} • ${za.totalOpen > 0 ? `${za.totalOpen} otwartych braków` : '100% brak odchyleń'}</span>
                              </div>
                            </div>
                            <button type="button" data-nav="zone" data-zone="${za.zone.id}" class="btn-action-outline px-2.5 py-1 rounded-lg text-[11px] shrink-0">Strefa →</button>
                          </div>

                          <div class="flex flex-col sm:flex-row items-center gap-4">
                            <div class="shrink-0">
                              ${
                                ent
                                  ? ent.renderMultiSegmentDonut({
                                      donutId: `zone-${za.zone.id}`,
                                      zoneId: za.zone.id,
                                      zoneName: za.zone.shortName,
                                      overallScore: za.overallScore,
                                      segments: za.segments.map((s) => ({ ...s, segKey: s.deptId, zoneId: za.zone.id, zoneName: za.zone.shortName })),
                                      size: 148
                                    })
                                  : `<span class="font-mono text-xl font-bold">${za.overallScore}%</span>`
                              }
                            </div>

                            <div class="flex-1 w-full grid grid-cols-1 gap-1.5">
                              ${za.segments
                                .map((seg) => {
                                  const isCellActive = analyticsFilter.zoneId === za.zone.id && analyticsFilter.deptId === seg.deptId;
                                  return `
                                    <button
                                      type="button"
                                      data-donut-key="zone-${za.zone.id}"
                                      data-seg-key="${seg.deptId}"
                                      data-donut-zone="${za.zone.id}"
                                      data-donut-zone-name="${escapeHtml(za.zone.shortName)}"
                                      data-donut-dept-id="${seg.deptId}"
                                      data-donut-dept-name="${escapeHtml(seg.deptName)}"
                                      data-donut-short="${escapeHtml(seg.shortName)}"
                                      data-donut-color="${seg.color}"
                                      data-donut-score="${seg.score}"
                                      data-donut-missing="${seg.missingPct}"
                                      data-donut-open="${seg.openCount}"
                                      class="w-full px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 text-xs transition-all cursor-pointer hover:border-[#93C5FD]"
                                      style="background-color:${isCellActive ? seg.softBg : '#F8FAFC'}; border-color:${isCellActive ? seg.color : '#E2E8F0'};"
                                    >
                                      <span class="inline-flex items-center gap-1.5 min-w-0 font-semibold text-[#0F172A]">
                                        <span class="w-2 h-2 rounded-full shrink-0" style="background-color:${seg.color};"></span>
                                        <span class="truncate">${escapeHtml(seg.shortName)}</span>
                                      </span>
                                      <span class="font-mono font-bold shrink-0" style="color:${seg.textColor};">
                                        ${seg.score}%
                                        <span class="text-[10px] font-normal ${seg.score === 100 ? 'text-[#15803D]' : 'text-[#64748B]'}">${seg.score === 100 ? '★' : `(${seg.openCount})`}</span>
                                      </span>
                                    </button>
                                  `;
                                })
                                .join('')}
                            </div>
                          </div>
                        </article>
                      `;
                    })
                    .join('')}
                </div>
              </section>
            `
            : ''
        }

        <!-- WIDOK B: 4 DEPARTMENTS WITH 5 ZONE SEGMENTS DONUT CHARTS -->
        ${
          analyticsPerspective === 'both' || analyticsPerspective === 'depts'
            ? `
              <section class="space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h2 class="text-sm font-bold uppercase tracking-wider text-[#475569]">Widok B: Wszystkie działy (${deptAnalytics.length}) z podziałem na strefy (${zoneAnalytics.length})</h2>
                  <div class="flex flex-wrap items-center gap-2 text-[11px]">
                    <span class="text-[#64748B] font-semibold">Kolory stref:</span>
                    ${zoneAnalytics
                      .map((za, zIdx) => {
                        const zc = getZoneColorMeta(za.zone.id, zIdx);
                        return `
                          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-semibold" style="background-color:${zc.softBg}; border-color:${zc.softBorder}; color:${zc.textColor};">
                            <span class="w-2 h-2 rounded-full" style="background-color:${zc.color};"></span>
                            ${escapeHtml(za.zone.shortName)}
                          </span>
                        `;
                      })
                      .join('')}
                  </div>
                </div>

                <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  ${deptAnalytics
                    .map((da) => {
                      const isDeptFiltered = analyticsFilter.deptId === da.dept.id;
                      return `
                        <article class="exec-card exec-card-hoverable p-5 space-y-4 ${isDeptFiltered ? 'border-[#3B82F6]' : ''}">
                          <div class="flex items-start justify-between gap-2">
                            <div class="flex items-center gap-2.5 min-w-0">
                              <span
                                class="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0"
                                style="background-color:${da.dept.softBg}; border-color:${da.dept.softBorder};"
                              >
                                <span class="w-3 h-3 rounded-full" style="background-color:${da.dept.color};"></span>
                              </span>
                              <div class="min-w-0">
                                <h3 class="text-sm font-bold text-[#0F172A] truncate">${escapeHtml(da.dept.name)}</h3>
                                <span class="text-[11px] font-mono text-[#64748B]">
                                  Średnia GDN: <strong class="text-[#0F172A]">${da.overallScore}%</strong> • ${da.perfectZones}/${zoneAnalytics.length} stref na 100% • ${da.totalOpen} otwartych braków
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              data-an-dept="${da.dept.id}"
                              class="btn-action-outline px-2.5 py-1 rounded-lg text-[11px] shrink-0"
                            >
                              Filtruj dział
                            </button>
                          </div>

                          <div class="flex flex-col sm:flex-row items-center gap-4">
                            <div class="shrink-0">
                              ${
                                ent
                                  ? ent.renderMultiSegmentDonut({
                                      donutId: `dept-${da.dept.id}`,
                                      zoneId: da.dept.id,
                                      zoneName: da.dept.shortName,
                                      overallScore: da.overallScore,
                                      segments: da.segments,
                                      size: 148
                                    })
                                  : `<span class="font-mono text-xl font-bold">${da.overallScore}%</span>`
                              }
                            </div>

                            <div class="flex-1 w-full grid grid-cols-1 gap-1.5">
                              ${da.segments
                                .map((seg) => {
                                  const isCellActive = analyticsFilter.zoneId === seg.zoneId && analyticsFilter.deptId === da.dept.id;
                                  return `
                                    <button
                                      type="button"
                                      data-donut-key="dept-${da.dept.id}"
                                      data-seg-key="${seg.zoneId}"
                                      data-donut-zone="${seg.zoneId}"
                                      data-donut-zone-name="${escapeHtml(seg.zoneName)}"
                                      data-donut-dept-id="${da.dept.id}"
                                      data-donut-dept-name="${escapeHtml(da.dept.name)}"
                                      data-donut-short="${escapeHtml(seg.shortName)}"
                                      data-donut-color="${seg.color}"
                                      data-donut-score="${seg.score}"
                                      data-donut-missing="${seg.missingPct}"
                                      data-donut-open="${seg.openCount}"
                                      class="w-full px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 text-xs transition-all cursor-pointer hover:border-[#93C5FD]"
                                      style="background-color:${isCellActive ? seg.softBg : '#F8FAFC'}; border-color:${isCellActive ? seg.color : '#E2E8F0'};"
                                    >
                                      <span class="inline-flex items-center gap-1.5 min-w-0 font-semibold text-[#0F172A]">
                                        <span class="w-2 h-2 rounded-full shrink-0" style="background-color:${seg.color};"></span>
                                        <span class="truncate">${escapeHtml(seg.zoneName)}</span>
                                      </span>
                                      <span class="font-mono font-bold shrink-0" style="color:${seg.textColor};">
                                        ${seg.score}%
                                        <span class="text-[10px] font-normal ${seg.score === 100 ? 'text-[#15803D]' : 'text-[#64748B]'}">${seg.score === 100 ? '★' : `(${seg.openCount})`}</span>
                                      </span>
                                    </button>
                                  `;
                                })
                                .join('')}
                            </div>
                          </div>
                        </article>
                      `;
                    })
                    .join('')}
                </div>
              </section>
            `
            : ''
        }

        <!-- FULL AUDIT RESULTS, 100% COMPLIANCE & DEFICIENCY LIST -->
        <section id="analytics-deficiencies-section" class="exec-card p-5 sm:p-6 space-y-4">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 class="text-base font-bold text-[#0F172A]">Pełny wykaz wyników, zgodności (100%) i braków wg Stref i Działów</h2>
              <p class="text-xs text-[#64748B] mt-0.5">Wyświetlane są wszystkie punkty kontrolne — zarówno wzorcowe <strong class="text-[#15803D]">100% zgodności</strong>, jak i elementy wymagające poprawy.</p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              <div class="aero-tab-track">
                <button type="button" data-an-status="all" class="aero-tab px-2.5 py-1 text-xs ${analyticsFilter.status === 'all' ? 'active' : ''}">Wszystkie w tym 100% (${allDeficiencies.length})</button>
                <button type="button" data-an-status="perfect" class="aero-tab px-2.5 py-1 text-xs ${analyticsFilter.status === 'perfect' ? 'active' : ''}">Wzorowe 100% (${totalCompliantItems})</button>
                <button type="button" data-an-status="open" class="aero-tab px-2.5 py-1 text-xs ${analyticsFilter.status === 'open' ? 'active' : ''}">Wymagające poprawy (${totalOpenDef})</button>
              </div>
              ${
                analyticsFilter.zoneId !== 'all' || analyticsFilter.deptId !== 'all' || analyticsFilter.status !== 'all'
                  ? `<button type="button" id="an-clear-filters" class="btn-action-outline px-2.5 py-1 rounded-lg text-xs">Pokaż wszystkie</button>`
                  : ''
              }
            </div>
          </div>

          <!-- Filter Chips: Zones -->
          <div class="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-an-zone="all"
              class="px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                analyticsFilter.zoneId === 'all' ? 'bg-[#EFF6FF] border-[#60A5FA] text-[#1D4ED8]' : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#93C5FD]'
              }"
            >
              Wszystkie ${zoneAnalytics.length} stref
            </button>
            ${zoneAnalytics
              .map(
                (za) => `
                  <button
                    type="button"
                    data-an-zone="${za.zone.id}"
                    class="px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      analyticsFilter.zoneId === za.zone.id
                        ? 'bg-[#EFF6FF] border-[#60A5FA] text-[#1D4ED8]'
                        : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#93C5FD]'
                    }"
                  >
                    ${escapeHtml(za.zone.shortName)} (${za.overallScore}%)
                  </button>
                `
              )
              .join('')}
          </div>

          <!-- Concrete Deficiencies & 100% Benchmarks List -->
          ${
            filteredDeficiencies.length === 0
              ? `<div class="p-6 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-center text-xs text-[#64748B]">Brak pozycji spełniających wybrane filtry.</div>`
              : `
                <div class="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-xl overflow-hidden bg-white">
                  ${filteredDeficiencies
                    .map(
                      (item) => `
                        <div class="deficiency-row p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                          <div class="space-y-1 min-w-0 flex-1">
                            <div class="flex flex-wrap items-center gap-2">
                              <span class="px-2 py-0.5 rounded-md bg-[#F1F5F9] border border-[#E2E8F0] text-[11px] font-bold text-[#0F172A]">
                                ${escapeHtml(item.zone.shortName)}
                              </span>
                              <span
                                class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
                                style="background-color:${item.dept.softBg}; border-color:${item.dept.softBorder}; color:${item.dept.textColor};"
                              >
                                <span class="w-2 h-2 rounded-full" style="background-color:${item.dept.color};"></span>
                                ${escapeHtml(item.dept.name)}
                              </span>
                              ${
                                item.isOpen
                                  ? `
                                    <span class="font-mono text-[11px] font-bold text-[#DC2626]">Brak: -${item.weightPct}%</span>
                                    <span class="status-alert px-2 py-0.5 rounded-full text-[10px] font-semibold">Wymaga poprawy</span>
                                  `
                                  : `
                                    <span class="status-ok px-2.5 py-0.5 rounded-full text-[10px] font-semibold">
                                      ✓ 100% Zgodność • Standard utrzymany
                                    </span>
                                  `
                              }
                            </div>
                            <p class="text-sm font-bold text-[#0F172A]">
                              ${escapeHtml(item.zone.shortName)} → ${escapeHtml(item.title)}
                            </p>
                            <p class="text-xs text-[#475569]">
                              <span class="font-semibold text-[#0F172A]">${item.isOpen ? 'Zalecenie:' : 'Potwierdzenie Lean:'}</span> ${escapeHtml(item.remediation)}
                              <span class="text-[#94A3B8]">• ${escapeHtml(item.location)}</span>
                            </p>
                          </div>
                          <div class="flex items-center gap-2 shrink-0">
                            <button type="button" data-action="start-zone-audit" data-zone-id="${item.zone.id}" class="btn-action-outline px-2.5 py-1.5 rounded-lg text-[11px]">
                              ${item.isOpen ? '✈ Audytuj strefę' : '✈ Potwierdź audytem'}
                            </button>
                            ${
                              item.isCompliantBenchmark
                                ? `<button type="button" data-nav="zone" data-zone="${item.zone.id}" class="btn-action-outline px-2.5 py-1.5 rounded-lg text-[11px]">Widok strefy →</button>`
                                : `<button type="button" data-nav="proof" class="btn-primary-flat px-2.5 py-1.5 rounded-lg text-[11px]">${item.isOpen ? '✓ Proof of Fix' : 'Zweryfikowano →'}</button>`
                            }
                          </div>
                        </div>
                      `
                    )
                    .join('')}
                </div>
              `
          }
        </section>

        <!-- DEPARTMENT COMPARISON: RANKING CARDS + 4x5 MATRIX + CHART -->
        <section class="exec-card p-5 sm:p-6 space-y-5">
          <div>
            <h2 class="text-base font-bold text-[#0F172A]">Porównanie działów — Ranking i Macierz ${DEPARTMENTS_PALETTE.length} Działów × ${zoneAnalytics.length} Stref</h2>
            <p class="text-xs text-[#64748B] mt-0.5">Pełne zestawienie wszystkich ${zoneAnalytics.length} stref i wszystkich ${DEPARTMENTS_PALETTE.length} działów (w tym wzorce 100%). Kliknij dowolną komórkę, aby zobaczyć jej wyniki.</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            ${deptRankings
              .map(
                (r) => `
                  <button
                    type="button"
                    data-an-dept="${r.dept.id}"
                    class="exec-card-hoverable text-left p-4 rounded-xl border transition-all cursor-pointer bg-white"
                    style="border-color:${analyticsFilter.deptId === r.dept.id ? r.dept.color : '#E2E8F0'};"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <span class="inline-flex items-center gap-1.5 text-xs font-bold" style="color:${r.dept.textColor};">
                        <span class="w-2.5 h-2.5 rounded-full" style="background-color:${r.dept.color};"></span>
                        ${escapeHtml(r.dept.shortName)}
                      </span>
                      <span class="font-mono text-base font-bold text-[#0F172A]" data-countup="${r.avgScore}" data-suffix="%">0%</span>
                    </div>
                    <div class="w-full h-1.5 rounded-full bg-[#F1F5F9] overflow-hidden mt-2.5">
                      <div class="bar-animate h-full rounded-full" style="width:0%; background-color:${r.dept.color};" data-target-width="${r.avgScore}%"></div>
                    </div>
                    <div class="mt-2 flex items-center justify-between text-[11px] text-[#64748B]">
                      <span>Otwarte braki: <strong class="text-[#0F172A]">${r.openCount}</strong></span>
                      ${r.lowestZone ? `<span class="truncate max-w-[125px]">Min: ${escapeHtml(r.lowestZone.zone.shortName)}</span>` : ''}
                    </div>
                  </button>
                `
              )
              .join('')}
          </div>

          <div class="overflow-x-auto border border-[#E2E8F0] rounded-xl">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  <th class="py-3 px-4">Strefa Lotniska GDN</th>
                  <th class="py-3 px-4 text-center">Średnia strefy</th>
                  ${DEPARTMENTS_PALETTE.map(
                    (d) => `
                      <th class="py-3 px-4">
                        <span class="inline-flex items-center gap-1.5" style="color:${d.textColor};">
                          <span class="w-2 h-2 rounded-full" style="background-color:${d.color};"></span>
                          ${escapeHtml(d.shortName)}
                        </span>
                      </th>
                    `
                  ).join('')}
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E2E8F0] text-xs">
                ${zoneAnalytics
                  .map(
                    (za) => `
                      <tr class="hover:bg-[#F8FAFC] transition-colors">
                        <td class="py-3.5 px-4">
                          <div class="font-bold text-[#0F172A]">${escapeHtml(za.zone.name)}</div>
                          <div class="text-[11px] text-[#64748B]">${escapeHtml(za.zone.defaultManager)}</div>
                        </td>
                        <td class="py-3.5 px-4 text-center">
                          <span class="font-mono font-bold px-2.5 py-1 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] text-[#1D4ED8]">${za.overallScore}%</span>
                        </td>
                        ${za.segments
                          .map(
                            (seg) => `
                              <td class="py-3.5 px-4">
                                <button
                                  type="button"
                                  data-an-cell-zone="${za.zone.id}"
                                  data-an-cell-dept="${seg.deptId}"
                                  class="w-full text-left space-y-1 cursor-pointer hover:opacity-85 transition-opacity"
                                >
                                  <div class="flex items-center justify-between gap-2">
                                    <span class="font-mono font-bold text-[#0F172A]">${seg.score}%</span>
                                    <span class="text-[10px] font-semibold ${seg.score === 100 ? 'text-[#15803D]' : 'text-[#64748B]'}">
                                      ${seg.openCount > 0 ? `${seg.openCount} br.` : '✓ 100%'}
                                    </span>
                                  </div>
                                  <div class="w-24 h-1.5 rounded-full bg-[#F1F5F9] overflow-hidden">
                                    <div class="bar-animate h-full rounded-full" style="width:0%; background-color:${seg.color};" data-target-width="${seg.score}%"></div>
                                  </div>
                                </button>
                              </td>
                            `
                          )
                          .join('')}
                      </tr>
                    `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>

          <div class="pt-2">
            <h3 class="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-3">Porównanie wyników wszystkich ${DEPARTMENTS_PALETTE.length} działów w ${zoneAnalytics.length} strefach GDN (%)</h3>
            <div class="h-64">
              <canvas id="chart-dept-comparison"></canvas>
            </div>
          </div>
        </section>
      </div>
    `;

    // Wire Donut Hover Pop-out + Dynamic Center + Tooltip + Click Filter (works for both View A & View B)
    function setDonutHoverState(el, active) {
      const donutKey = el.getAttribute('data-donut-key') || `zone-${el.getAttribute('data-donut-zone')}`;
      const segKey = el.getAttribute('data-seg-key') || el.getAttribute('data-donut-dept-id');
      const svg = container.querySelector(`svg[data-multi-donut="${donutKey}"]`);
      if (!svg) return;

      const centerVal = svg.querySelector('.donut-center-val');
      const centerSub = svg.querySelector('.donut-center-sub');
      const centerDetail = svg.querySelector('.donut-center-detail');

      if (!active) {
        svg.classList.remove('has-hover');
        svg.querySelectorAll('.donut-seg.is-hovered').forEach((s) => s.classList.remove('is-hovered'));
        if (centerVal) {
          centerVal.textContent = svg.getAttribute('data-default-score') || '0%';
          centerVal.setAttribute('fill', '#0F172A');
        }
        if (centerSub) centerSub.textContent = svg.getAttribute('data-default-label') || 'ŚREDNIA';
        if (centerDetail) centerDetail.textContent = '';
        return;
      }

      svg.classList.add('has-hover');
      svg.querySelectorAll('.donut-seg').forEach((s) => {
        const sKey = s.getAttribute('data-seg-key') || s.getAttribute('data-donut-dept-id');
        s.classList.toggle('is-hovered', sKey === segKey);
      });

      const score = Number(el.getAttribute('data-donut-score') || 0);
      const missing = Number(el.getAttribute('data-donut-missing') || 0);
      const shortName = el.getAttribute('data-donut-short') || el.getAttribute('data-donut-dept-name') || '';
      const color = el.getAttribute('data-donut-color') || '#3B82F6';

      if (centerVal) {
        centerVal.textContent = `${score}%`;
        centerVal.setAttribute('fill', color);
      }
      if (centerSub) centerSub.textContent = shortName.toUpperCase();
      if (centerDetail) {
        centerDetail.textContent = score === 100 ? 'Pełna zgodność' : `Brakuje ${missing}%`;
        centerDetail.setAttribute('fill', score === 100 ? '#15803D' : '#DC2626');
      }
    }

    container.querySelectorAll('[data-an-persp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        analyticsPerspective = btn.getAttribute('data-an-persp') || 'both';
        renderCompareView(container);
      });
    });

    container.querySelectorAll('[data-donut-dept-id]').forEach((el) => {
      el.addEventListener('mouseenter', (e) => {
        setDonutHoverState(el, true);
        showDonutTooltip(e, el);
      });
      el.addEventListener('mousemove', (e) => showDonutTooltip(e, el));
      el.addEventListener('mouseleave', () => {
        setDonutHoverState(el, false);
        hideDonutTooltip();
      });
      el.addEventListener('click', () => {
        hideDonutTooltip();
        analyticsFilter.zoneId = el.getAttribute('data-donut-zone') || 'all';
        analyticsFilter.deptId = el.getAttribute('data-donut-dept-id') || 'all';
        analyticsFilter.status = 'all';
        renderCompareView(container);
        const targetSec = document.getElementById('analytics-deficiencies-section');
        if (targetSec) {
          targetSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          targetSec.classList.add('highlight-flash');
        }
      });
    });

    container.querySelectorAll('[data-an-dept]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextDept = btn.getAttribute('data-an-dept');
        analyticsFilter.deptId = analyticsFilter.deptId === nextDept ? 'all' : nextDept;
        renderCompareView(container);
      });
    });

    container.querySelectorAll('[data-an-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextZone = btn.getAttribute('data-an-zone');
        analyticsFilter.zoneId = analyticsFilter.zoneId === nextZone && nextZone !== 'all' ? 'all' : nextZone;
        renderCompareView(container);
      });
    });

    container.querySelectorAll('[data-an-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        analyticsFilter.status = btn.getAttribute('data-an-status');
        renderCompareView(container);
      });
    });

    container.querySelectorAll('[data-an-cell-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        analyticsFilter.zoneId = btn.getAttribute('data-an-cell-zone');
        analyticsFilter.deptId = btn.getAttribute('data-an-cell-dept');
        analyticsFilter.status = 'all';
        renderCompareView(container);
        const targetSec = document.getElementById('analytics-deficiencies-section');
        if (targetSec) {
          targetSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          targetSec.classList.add('highlight-flash');
        }
      });
    });

    document.getElementById('an-clear-filters')?.addEventListener('click', () => {
      analyticsFilter = { zoneId: 'all', deptId: 'all', status: 'all' };
      renderCompareView(container);
    });

    document.getElementById('an-jump-perfect')?.addEventListener('click', () => {
      analyticsFilter.status = 'perfect';
      renderCompareView(container);
      const targetSec = document.getElementById('analytics-deficiencies-section');
      if (targetSec) {
        targetSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        targetSec.classList.add('highlight-flash');
      }
    });

    document.getElementById('an-jump-deficiencies')?.addEventListener('click', () => {
      analyticsFilter.status = 'all';
      renderCompareView(container);
      const targetSec = document.getElementById('analytics-deficiencies-section');
      if (targetSec) {
        targetSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        targetSec.classList.add('highlight-flash');
      }
    });

    // Grouped Chart.js Department Comparison
    if (typeof window.Chart !== 'undefined') {
      const ctx = document.getElementById('chart-dept-comparison');
      if (ctx) {
        const commonFont = { family: "'Plus Jakarta Sans', 'Inter', sans-serif", size: 11, weight: '600' };
        compareState.charts.push(
          new window.Chart(ctx, {
            type: 'bar',
            data: {
              labels: zoneAnalytics.map((za) => za.zone.shortName),
              datasets: DEPARTMENTS_PALETTE.map((dept) => ({
                label: dept.shortName,
                data: zoneAnalytics.map((za) => {
                  const seg = za.segments.find((s) => s.deptId === dept.id);
                  return seg ? seg.score : 0;
                }),
                backgroundColor: dept.color,
                borderRadius: 6,
                maxBarThickness: 22
              }))
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  position: 'top',
                  align: 'end',
                  labels: { boxWidth: 12, boxHeight: 12, usePointStyle: true, pointStyle: 'rectRounded', font: commonFont, color: '#0F172A' }
                }
              },
              scales: {
                y: { min: 40, max: 100, ticks: { font: commonFont, color: '#64748B', callback: (v) => `${v}%` }, grid: { color: '#E2E8F0' } },
                x: { grid: { display: false }, ticks: { font: commonFont, color: '#0F172A' } }
              }
            }
          })
        );
      }
    }

    if (ent && ent.animateStatisticsIn) ent.animateStatisticsIn(container);
  }

  // ---------- VIEW 4: AUDIT CALENDAR ----------
  function getMonday(d) {
    const dt = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const day = dt.getDay();
    const diff = (day === 0 ? -6 : 1) - day;
    dt.setDate(dt.getDate() + diff);
    return dt;
  }

  function hideCalendarEventPopover() {
    document.getElementById('cal-event-popover')?.remove();
  }

  function scheduleHideCalendarEventPopover() {
    if (calPopoverHideTimer) clearTimeout(calPopoverHideTimer);
    calPopoverHideTimer = setTimeout(() => {
      hideCalendarEventPopover();
    }, 220);
  }

  function showCalendarEventPopover(entry, anchorEl) {
    if (calPopoverHideTimer) {
      clearTimeout(calPopoverHideTimer);
      calPopoverHideTimer = null;
    }
    let pop = document.getElementById('cal-event-popover');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'cal-event-popover';
      document.body.appendChild(pop);
    }

    const zone = getZone(entry.zoneId);
    const dept = getDeptMeta(entry.deptId || inferDeptIdFromAuditOrCapa(entry));
    const title = formatScheduledTitle(entry, zone, dept);
    const endTime = entry.endTime || addMinutesToTimeStr(entry.time, 90);
    const done = entry.status === 'completed';

    pop.innerHTML = `
      <div class="overflow-hidden rounded-[14px]">
        <div class="h-1.5 w-full" style="background-color:${dept.color};"></div>
        <div class="p-4 space-y-3">
          <div class="flex items-start justify-between gap-2">
            <span
              class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
              style="background-color:${dept.softBg}; border-color:${dept.softBorder}; color:${dept.textColor};"
            >
              <span class="w-2 h-2 rounded-full" style="background-color:${dept.color};"></span>
              ${escapeHtml(dept.name)}
            </span>
            <span class="${done ? 'status-ok' : 'status-info'} px-2 py-0.5 rounded-full text-[10px] font-semibold">
              ${done ? 'Zrealizowano' : 'Zaplanowany'}
            </span>
          </div>

          <div>
            <h4 class="text-sm font-bold text-[#0F172A] leading-snug">${escapeHtml(title)}</h4>
            <p class="text-[11px] text-[#64748B] mt-0.5 truncate">${escapeHtml(entry.templateName)}</p>
          </div>

          <div class="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3 space-y-1.5 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[#64748B]">Godzina:</span>
              <span class="font-mono font-bold text-[#0F172A]">${escapeHtml(entry.time)} – ${escapeHtml(endTime)} LT</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-[#64748B]">Strefa lotniska:</span>
              <span class="font-semibold text-[#0F172A] text-right">${escapeHtml(zone.shortName)}</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-[#64748B]">Lokalizacja:</span>
              <span class="font-medium text-[#334155] text-right truncate max-w-[175px]">${escapeHtml(entry.location)}</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-[#64748B]">Audytor:</span>
              <span class="font-semibold text-[#0F172A] text-right truncate max-w-[175px]">${escapeHtml(entry.auditor)}</span>
            </div>
          </div>

          <div class="flex items-center gap-2 pt-0.5">
            ${
              !done
                ? `<button type="button" id="cal-pop-start-btn" class="btn-primary-flat flex-1 py-2 px-3 rounded-xl text-xs inline-flex items-center justify-center gap-1.5"><span>✈</span><span>Rozpocznij audyt</span></button>`
                : `<span class="flex-1 text-center py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold text-[#15803D]">✓ Audyt zakończony</span>`
            }
            <button type="button" id="cal-pop-del-btn" title="Usuń z harmonogramu" class="btn-action-outline px-3 py-2 rounded-xl text-xs text-[#DC2626] hover:bg-[#FEF2F2]">
              Usuń
            </button>
          </div>
        </div>
      </div>
    `;

    // Position smartly near tile within viewport
    const rect = anchorEl.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const pad = 12;
    let left = rect.right + 10;
    if (left + popRect.width > window.innerWidth - pad) {
      left = rect.left - popRect.width - 10;
    }
    if (left < pad) {
      left = Math.max(pad, Math.min(rect.left, window.innerWidth - popRect.width - pad));
    }
    let top = rect.top - 8;
    if (top + popRect.height > window.innerHeight - pad) {
      top = window.innerHeight - popRect.height - pad;
    }
    pop.style.left = `${left}px`;
    pop.style.top = `${Math.max(pad, top)}px`;

    pop.onmouseenter = () => {
      if (calPopoverHideTimer) {
        clearTimeout(calPopoverHideTimer);
        calPopoverHideTimer = null;
      }
    };
    pop.onmouseleave = scheduleHideCalendarEventPopover;

    document.getElementById('cal-pop-start-btn')?.addEventListener('click', () => {
      hideCalendarEventPopover();
      openAuditStudio({ scheduleId: entry.id, zoneId: entry.zoneId, templateId: entry.templateId });
    });

    document.getElementById('cal-pop-del-btn')?.addEventListener('click', () => {
      hideCalendarEventPopover();
      state.scheduled = state.scheduled.filter((s) => s.id !== entry.id);
      saveState();
      renderSidebar();
      renderCurrentView();
      showToast('Usunięto wpis z kalendarza.');
    });
  }

  function renderCalendarView(container) {
    hideFloatingOverlays();
    const ent = window.FlyAuEnterprise;
    const cursor = calendarState.cursorDate;
    const todayStr = toISODateLocal(new Date());
    const dayNames = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Ndz'];

    let periodLabel = '';
    let gridDays = [];

    if (calendarState.mode === 'month') {
      const year = cursor.getFullYear();
      const month = cursor.getMonth();
      const firstOfMonth = new Date(year, month, 1);
      periodLabel = firstOfMonth.toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' });
      periodLabel = periodLabel.charAt(0).toUpperCase() + periodLabel.slice(1);

      const startGrid = getMonday(firstOfMonth);
      for (let i = 0; i < 42; i++) {
        const cellDate = new Date(startGrid.getFullYear(), startGrid.getMonth(), startGrid.getDate() + i);
        gridDays.push({
          date: cellDate,
          iso: toISODateLocal(cellDate),
          inCurrentMonth: cellDate.getMonth() === month
        });
      }
      if (gridDays.slice(35).every((c) => !c.inCurrentMonth)) {
        gridDays = gridDays.slice(0, 35);
      }
    } else {
      const weekStart = getMonday(cursor);
      const weekEnd = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6);
      periodLabel = `${weekStart.toLocaleDateString('pl-PL', { day: '2-digit', month: 'short' })} – ${weekEnd.toLocaleDateString('pl-PL', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })}`;
      for (let i = 0; i < 7; i++) {
        const cellDate = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i);
        gridDays.push({ date: cellDate, iso: toISODateLocal(cellDate), inCurrentMonth: true });
      }
    }

    container.innerHTML = `
      <div class="animate-view space-y-5">
        <section class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span class="text-[11px] font-mono uppercase tracking-[0.14em] text-[#3B82F6] font-semibold">Harmonogram Operacyjny • Port Lotniczy Gdańsk (GDN)</span>
            <h1 class="text-2xl sm:text-[26px] font-bold tracking-tight text-[#0F172A] mt-0.5">Kalendarz Audytów</h1>
            <p class="text-sm text-[#64748B] mt-1">Najedź kursorem na kafelek audytu lub kliknij go, aby podejrzeć szczegóły i kliknąć „Rozpocznij audyt”.</p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5 shrink-0">
            <div class="aero-tab-track">
              <button type="button" data-cal-mode="month" class="aero-tab px-3.5 py-1.5 text-xs ${
                calendarState.mode === 'month' ? 'active' : ''
              }">Miesiąc</button>
              <button type="button" data-cal-mode="week" class="aero-tab px-3.5 py-1.5 text-xs ${
                calendarState.mode === 'week' ? 'active' : ''
              }">Tydzień</button>
            </div>

            <button type="button" data-action="open-schedule-modal" class="btn-primary-flat inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs">
              <span>+</span>
              <span>Zaplanuj audyt</span>
            </button>
          </div>
        </section>

        <!-- Color Legend at Top of Calendar -->
        ${ent ? ent.renderDepartmentLegend(DEPARTMENTS_PALETTE, calendarDeptFilter, 'data-cal-dept') : ''}

        <section class="flex items-center justify-between px-1">
          <h2 class="text-lg font-bold text-[#0F172A]">${escapeHtml(periodLabel)}</h2>
          <div class="flex items-center gap-2">
            <button type="button" id="cal-prev" class="btn-action-outline px-3 py-1.5 rounded-lg text-xs">← Poprzedni</button>
            <button type="button" id="cal-today" class="btn-action-outline px-3 py-1.5 rounded-lg text-xs">Dziś</button>
            <button type="button" id="cal-next" class="btn-action-outline px-3 py-1.5 rounded-lg text-xs">Następny →</button>
          </div>
        </section>

        <section class="exec-card overflow-hidden">
          <div class="grid grid-cols-7 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            ${dayNames.map((dn) => `<div class="py-2.5 px-3 text-center text-[11px] font-bold uppercase tracking-wider text-[#64748B]">${dn}</div>`).join('')}
          </div>

          <div class="grid grid-cols-7 divide-x divide-y divide-[#E2E8F0]">
            ${gridDays
              .map((cell) => {
                const dayEntries = state.scheduled
                  .filter((s) => s.date === cell.iso)
                  .filter((s) => calendarDeptFilter === 'all' || (s.deptId || inferDeptIdFromAuditOrCapa(s)) === calendarDeptFilter)
                  .sort((a, b) => a.time.localeCompare(b.time));
                const isToday = cell.iso === todayStr;
                return `
                  <div class="cal-cell p-2 flex flex-col justify-between ${calendarState.mode === 'week' ? 'min-h-[260px]' : ''} ${
                  !cell.inCurrentMonth ? 'bg-[#F8FAFC] text-[#94A3B8]' : 'bg-white'
                }">
                    <div>
                      <div class="flex items-center justify-between mb-1.5">
                        <span class="text-xs font-mono font-bold ${
                          isToday
                            ? 'w-6 h-6 rounded-full bg-[#3B82F6] text-white flex items-center justify-center'
                            : cell.inCurrentMonth
                            ? 'text-[#0F172A]'
                            : 'text-[#94A3B8]'
                        }">${cell.date.getDate()}</span>
                        <button type="button" data-action="open-schedule-modal" data-prefill-date="${cell.iso}" title="Zaplanuj audyt w tym dniu" class="text-xs text-[#94A3B8] hover:text-[#3B82F6] font-bold px-1 cursor-pointer">+</button>
                      </div>

                      <div class="space-y-1.5">
                        ${dayEntries
                          .map((entry) => {
                            const zone = getZone(entry.zoneId);
                            const dept = getDeptMeta(entry.deptId || inferDeptIdFromAuditOrCapa(entry));
                            const done = entry.status === 'completed';
                            const title = formatScheduledTitle(entry, zone, dept);
                            return `
                              <div
                                data-cal-event-id="${entry.id}"
                                class="cal-event-tile rounded-lg p-2 text-left border ${done ? 'opacity-60 line-through' : ''}"
                                style="background-color:${done ? '#F8FAFC' : dept.softBg}; border-color:${done ? '#E2E8F0' : dept.softBorder}; border-left: 3px solid ${done ? '#94A3B8' : dept.color};"
                              >
                                <div class="flex items-center justify-between gap-1">
                                  <span class="text-[10px] font-mono font-bold" style="color:${done ? '#64748B' : dept.textColor};">
                                    ${escapeHtml(entry.time)} ${entry.recurrence && entry.recurrence !== 'none' ? '↻' : ''}
                                  </span>
                                  <span class="w-2 h-2 rounded-full shrink-0" style="background-color:${done ? '#94A3B8' : dept.color};"></span>
                                </div>
                                <p class="text-[10px] font-bold leading-tight uppercase tracking-tight mt-0.5 line-clamp-2 text-[#0F172A]">
                                  ${escapeHtml(title)}
                                </p>
                                <p class="text-[10px] text-[#475569] truncate mt-0.5">${escapeHtml(zone.shortName)}</p>
                              </div>
                            `;
                          })
                          .join('')}
                      </div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>
      </div>
    `;

    container.querySelectorAll('[data-cal-dept]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextDept = btn.getAttribute('data-cal-dept');
        calendarDeptFilter = calendarDeptFilter === nextDept ? 'all' : nextDept;
        renderCalendarView(container);
      });
    });

    container.querySelectorAll('[data-cal-event-id]').forEach((tile) => {
      const entryId = tile.getAttribute('data-cal-event-id');
      const entry = state.scheduled.find((s) => s.id === entryId);
      if (!entry) return;
      tile.addEventListener('mouseenter', () => showCalendarEventPopover(entry, tile));
      tile.addEventListener('mouseleave', scheduleHideCalendarEventPopover);
      tile.addEventListener('click', (e) => {
        e.stopPropagation();
        showCalendarEventPopover(entry, tile);
      });
    });

    container.querySelectorAll('[data-cal-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        calendarState.mode = btn.getAttribute('data-cal-mode');
        renderCalendarView(container);
      });
    });
    document.getElementById('cal-prev')?.addEventListener('click', () => {
      const d = new Date(calendarState.cursorDate);
      if (calendarState.mode === 'month') d.setMonth(d.getMonth() - 1);
      else d.setDate(d.getDate() - 7);
      calendarState.cursorDate = d;
      renderCalendarView(container);
    });
    document.getElementById('cal-next')?.addEventListener('click', () => {
      const d = new Date(calendarState.cursorDate);
      if (calendarState.mode === 'month') d.setMonth(d.getMonth() + 1);
      else d.setDate(d.getDate() + 7);
      calendarState.cursorDate = d;
      renderCalendarView(container);
    });
    document.getElementById('cal-today')?.addEventListener('click', () => {
      calendarState.cursorDate = new Date();
      renderCalendarView(container);
    });
  }

  // ---------- SCHEDULE MODAL ----------
  function openScheduleModal(prefillDate = null, prefillZoneId = null) {
    hideCalendarEventPopover();
    const modal = document.getElementById('schedule-modal');
    const zoneSelect = document.getElementById('sched-zone');
    const deptSelect = document.getElementById('sched-dept');
    const tplSelect = document.getElementById('sched-template');
    const dateInput = document.getElementById('sched-date');
    const timeInput = document.getElementById('sched-time');
    const endTimeInput = document.getElementById('sched-end-time');
    const locInput = document.getElementById('sched-location');
    const auditorInput = document.getElementById('sched-auditor');
    const recToggle = document.getElementById('sched-recurring-toggle');
    const recOptions = document.getElementById('sched-recurrence-options');

    if (!modal || !zoneSelect || !tplSelect) return;

    const allDepts = getAllDepartmentOptions();
    zoneSelect.innerHTML = `<option value="">— Wybierz strefę z pełnej listy —</option>` + ZONES.map((z) => `<option value="${z.id}">${escapeHtml(z.name)}</option>`).join('');
    zoneSelect.value = prefillZoneId && ZONES.some((z) => z.id === prefillZoneId) ? prefillZoneId : '';

    if (deptSelect) {
      deptSelect.innerHTML = `<option value="">— Wybierz dział z pełnej listy —</option>` + allDepts.map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.name)}</option>`).join('');
      deptSelect.value = '';
    }

    tplSelect.innerHTML = `<option value="">— Wybierz szablon z pełnej listy —</option>` + TEMPLATES.map((t) => `<option value="${t.id}">${escapeHtml(t.name)} (${t.items.length} pkt)</option>`).join('');
    tplSelect.value = '';
    let schedUserPickedTpl = false;

    function suggestTemplateForZoneAndDept() {
      if (schedUserPickedTpl) return;
      if (zoneSelect.value && deptSelect && deptSelect.value) {
        const resolved = resolveDeptOption(deptSelect.value);
        const preferredTpl = resolveTemplateForZoneAndDept(zoneSelect.value, resolved.deptId, TEMPLATES);
        if (preferredTpl && TEMPLATES.some((t) => t.id === preferredTpl.id)) {
          tplSelect.value = preferredTpl.id;
          if (!locInput.value) locInput.value = preferredTpl.defaultLocation || '';
        }
      }
    }

    zoneSelect.onchange = () => {
      locInput.value = '';
      suggestTemplateForZoneAndDept();
    };
    if (deptSelect) {
      deptSelect.onchange = () => {
        suggestTemplateForZoneAndDept();
      };
    }
    tplSelect.onchange = () => {
      schedUserPickedTpl = Boolean(tplSelect.value);
      const selectedTpl = tplSelect.value ? getTemplate(tplSelect.value) : null;
      if (selectedTpl && !locInput.value) locInput.value = selectedTpl.defaultLocation || '';
    };
    if (timeInput && endTimeInput) {
      timeInput.onchange = () => {
        endTimeInput.value = addMinutesToTimeStr(timeInput.value, 90);
      };
    }

    locInput.value = '';
    if (auditorInput) {
      const curUser = window.FlyAuAuth && typeof window.FlyAuAuth.getCurrentUser === 'function' ? window.FlyAuAuth.getCurrentUser() : null;
      auditorInput.value = curUser ? curUser.fullName : '';
    }
    dateInput.value = prefillDate || toISODateLocal(new Date());
    if (timeInput) timeInput.value = '09:00';
    if (endTimeInput) endTimeInput.value = '10:30';
    recToggle.checked = false;
    recOptions.classList.add('hidden');

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeScheduleModal() {
    const modal = document.getElementById('schedule-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function bindScheduleModal() {
    const recToggle = document.getElementById('sched-recurring-toggle');
    const recOptions = document.getElementById('sched-recurrence-options');
    const form = document.getElementById('schedule-form');

    recToggle?.addEventListener('change', () => {
      recOptions?.classList.toggle('hidden', !recToggle.checked);
    });

    document.querySelectorAll('[data-close-schedule]').forEach((btn) => {
      btn.addEventListener('click', closeScheduleModal);
    });

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const zoneId = document.getElementById('sched-zone').value;
      const rawDeptVal = document.getElementById('sched-dept')?.value || '';
      const templateId = document.getElementById('sched-template').value;
      const baseDateStr = document.getElementById('sched-date').value;
      const time = document.getElementById('sched-time').value || '09:00';
      const endTime = document.getElementById('sched-end-time')?.value || addMinutesToTimeStr(time, 90);
      const location = document.getElementById('sched-location').value.trim();
      const auditor = document.getElementById('sched-auditor').value.trim();
      const isRecurring = document.getElementById('sched-recurring-toggle').checked;
      const recType = isRecurring ? document.getElementById('sched-recurrence-type').value : 'none';

      if (!zoneId || !rawDeptVal || !templateId || !baseDateStr || !location || !auditor) {
        showToast('Uzupełnij strefę, dział, szablon, datę, lokalizację i audytora.', 'error');
        return;
      }

      const tpl = getTemplate(templateId);
      const zone = getZone(zoneId);
      const resolved = resolveDeptOption(rawDeptVal);
      const deptId = resolved.deptId || 'ops';
      const dept = getDeptMeta(deptId);

      const eventTitle = formatScheduledTitle({ zoneId }, zone, dept);
      const [y, m, d] = baseDateStr.split('-').map(Number);
      const occurrences = recType === 'daily' ? 14 : recType === 'weekly' ? 8 : recType === 'monthly' ? 6 : 1;
      const seriesId = isRecurring ? `SER-${Date.now()}` : null;

      for (let i = 0; i < occurrences; i++) {
        const dt = new Date(y, m - 1, d);
        if (recType === 'daily') dt.setDate(dt.getDate() + i);
        else if (recType === 'weekly') dt.setDate(dt.getDate() + i * 7);
        else if (recType === 'monthly') dt.setMonth(dt.getMonth() + i);

        state.scheduled.push({
          id: `SCH-${Date.now()}-${i}`,
          zoneId,
          deptId,
          templateId,
          templateName: tpl.name,
          title: eventTitle,
          date: toISODateLocal(dt),
          time,
          endTime,
          location,
          auditor,
          recurrence: recType,
          seriesId,
          status: 'planned'
        });
      }

      saveState();
      closeScheduleModal();
      renderSidebar();
      renderCurrentView();
      showToast(occurrences > 1 ? `Zaplanowano cykl audytów (${occurrences} terminów).` : 'Audyt dodany do harmonogramu.');
    });
  }

  // ============================================================================
  // DEDICATED FULL-SCREEN AUDIT INSPECTION STUDIO ("OSOBNY TRYB INSPEKCJI")
  // ============================================================================
  function persistActiveStudioDraft() {
    try {
      if (studio.open && studio.draft) {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({
          activeIndex: studio.activeIndex,
          mode: studio.mode,
          draft: studio.draft
        }));
      } else {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      }
      updateOfflineSyncPill();
    } catch (e) {}
  }

  function openAuditStudio(options = {}) {
    let tpl = options.templateId ? getTemplate(options.templateId) : null;
    if (!tpl && options.deptId) {
      tpl = resolveTemplateForZoneAndDept(options.zoneId || ZONES[0]?.id, options.deptId, TEMPLATES);
    }
    if (!tpl && options.zoneId) {
      tpl = TEMPLATES.find((t) => t.zoneId === options.zoneId) || TEMPLATES[0];
    }
    if (!tpl) tpl = TEMPLATES[0];

    let scheduledEntry = null;
    if (options.scheduleId) {
      scheduledEntry = state.scheduled.find((s) => s.id === options.scheduleId) || null;
      if (scheduledEntry) tpl = getTemplate(scheduledEntry.templateId);
    }

    const activeZoneId = scheduledEntry ? scheduledEntry.zoneId : options.zoneId || tpl.zoneId;
    const activeZone = getZone(activeZoneId);

    const activeUser = window.FlyAuAuth ? window.FlyAuAuth.getCurrentUser() : null;
    const defaultAuditorLabel = activeUser ? `${activeUser.fullName} (${activeUser.role})` : 'Jan Kowalski (Audytor Wiodący)';
    const scheduledDeptId = scheduledEntry ? (scheduledEntry.deptId || inferDeptIdFromAuditOrCapa(scheduledEntry)) : null;
    const resolvedDeptId = options.deptId || scheduledDeptId || inferDeptIdFromAuditOrCapa({ auditType: tpl.auditType, templateName: tpl.name, category: '' });
    const resolvedDeptMeta = getDeptMeta(resolvedDeptId);

    studioListFilter = { query: '', status: 'all', category: 'all', expandedIdx: null };
    studio = {
      open: true,
      mode: 'step', // Step-by-step clicking mode by default!
      activeIndex: 0,
      metaExpanded: false,
      autoAdvance: true,
      sigAuditor: null,
      sigReceiver: null,
      sigAuditorData: '',
      sigReceiverData: '',
      draft: {
        scheduleId: scheduledEntry ? scheduledEntry.id : null,
        zoneId: activeZoneId,
        deptId: resolvedDeptId,
        templateId: tpl.id,
        auditType: tpl.auditType || (tpl.is5S ? 'lean5s' : 'ops'),
        qrCode: options.qrCode || '',
        qrHistory: Array.isArray(options.qrHistory) ? options.qrHistory : [],
        location: options.location || (scheduledEntry ? scheduledEntry.location : tpl.defaultLocation || ''),
        flightReg: 'GDN T2 • OPS',
        auditor: options.auditor || (scheduledEntry ? scheduledEntry.auditor : defaultAuditorLabel),
        auditorDepartment: options.auditorDepartment || ((options.deptId || scheduledDeptId) ? resolvedDeptMeta.name : (activeUser ? activeUser.department : resolvedDeptMeta.name)),
        auditorRole: activeUser ? activeUser.role : 'Audytor Wiodący',
        auditDate: options.auditDate || (scheduledEntry ? scheduledEntry.date : ''),
        auditTime: options.auditTime || (scheduledEntry ? scheduledEntry.time : ''),
        receiver: activeZone.defaultManager || '',
        executiveNote: '',
        items: tpl.items.map((it) => ({
          id: it.id,
          category: it.category,
          text: it.text,
          status: null, // 'ok' | 'fail' | 'na'
          note: '',
          remediation: '',
          priority: 'high',
          photos: []
        }))
      }
    };

    const overlay = document.getElementById('audit-studio-overlay');
    if (overlay) {
      overlay.classList.remove('hidden');
      overlay.classList.add('flex');
      document.body.style.overflow = 'hidden';
      persistActiveStudioDraft();
      renderAuditStudio();
    }
  }

  function closeAuditStudio(force = false) {
    if (!force && studio.draft) {
      const answered = studio.draft.items.filter((i) => i.status).length;
      if (answered > 0 && !window.confirm('Zamknąć tryb inspekcji? Wprowadzone odpowiedzi w bieżącym formularzu nie zostaną zapisane.')) {
        return;
      }
    }
    stopCameraStream();
    studio.open = false;
    persistActiveStudioDraft();
    const overlay = document.getElementById('audit-studio-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
      overlay.classList.remove('flex');
      overlay.innerHTML = '';
    }
    document.body.style.overflow = '';
  }

  function computeStudioProgress() {
    const d = studio.draft;
    if (!d) return { answered: 0, total: 0, score: 100, ok: 0, fail: 0, na: 0, photos: 0 };
    let answered = 0,
      ok = 0,
      fail = 0,
      na = 0,
      photos = 0;
    d.items.forEach((it) => {
      if (it.status) answered++;
      if (it.status === 'ok') ok++;
      if (it.status === 'fail') fail++;
      if (it.status === 'na') na++;
      photos += it.photos.length;
    });
    const denom = ok + fail;
    const score = denom > 0 ? Math.round((ok / denom) * 100) : 100;
    return { answered, total: d.items.length, score, ok, fail, na, photos };
  }

  function captureActiveSignaturesBeforeRerender() {
    if (studio.sigAuditor && !studio.sigAuditor.isEmpty()) {
      studio.sigAuditorData = studio.sigAuditor.toDataURL();
    }
    if (studio.sigReceiver && !studio.sigReceiver.isEmpty()) {
      studio.sigReceiverData = studio.sigReceiver.toDataURL();
    }
  }

  function renderAuditStudio(preserveScroll = false) {
    const overlay = document.getElementById('audit-studio-overlay');
    if (!overlay || !studio.draft) return;

    const prevScroll = preserveScroll ? (document.getElementById('studio-scroll-body')?.scrollTop || 0) : 0;
    const d = studio.draft;
    const tpl = getTemplate(d.templateId);
    const zone = getZone(d.zoneId);
    const prog = computeStudioProgress();
    const pctDone = prog.total > 0 ? Math.round((prog.answered / prog.total) * 100) : 0;

    const metaSectionHtml = `
          <!-- COMPACT / COLLAPSIBLE FLIGHT & RECIPIENT METADATA -->
          <section class="exec-card p-4 sm:px-5">
            <div class="flex items-center justify-between cursor-pointer" id="studio-toggle-meta">
              <div class="flex items-center gap-3 flex-wrap">
                <span class="text-[11px] font-mono font-bold uppercase tracking-wider text-fly-hover">Dane Operacyjne i Adresaci Raportów</span>
                <span class="text-xs text-fly-muted">•</span>
                <span class="text-xs font-mono font-bold text-fly-ink">${escapeHtml(d.location || 'Brak lokalizacji')}</span>
                <span class="text-xs font-mono text-fly-muted">(${escapeHtml(d.flightReg || '—')})</span>
              </div>
              <button type="button" class="text-xs font-bold text-fly-hover">
                ${studio.metaExpanded ? 'Zwiń dane ▲' : 'Edytuj dane operacyjne ▼'}
              </button>
            </div>

            <div id="studio-meta-panel" class="${studio.metaExpanded ? 'mt-5 pt-5 border-t border-fly-line' : 'hidden'} grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-fly-muted mb-1.5">Strefa lotniska</label>
                <select id="st-zone" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-fly-line text-xs sm:text-sm font-bold text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky">
                  ${ZONES.map((z) => `<option value="${z.id}" ${z.id === d.zoneId ? 'selected' : ''}>${escapeHtml(z.name)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-fly-muted mb-1.5">Dział / Rodzaj audytu</label>
                <select id="st-dept" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-fly-line text-xs sm:text-sm font-bold text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky">
                  ${getAllDepartmentOptions()
                    .map((dep) => {
                      const depSel = d.auditorDepartment && dep.rawName ? d.auditorDepartment === dep.rawName : dep.id === d.deptId;
                      return `<option value="${escapeHtml(dep.id)}" ${depSel ? 'selected' : ''}>${escapeHtml(dep.name)}</option>`;
                    })
                    .join('')}
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-fly-muted mb-1.5">Lista kontrolna</label>
                <select id="st-template" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-fly-line text-xs sm:text-sm font-bold text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky">
                  ${TEMPLATES.map((t) => `<option value="${t.id}" ${t.id === d.templateId ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-fly-muted mb-1.5">Gate / Stanowisko *</label>
                <input id="st-location" type="text" value="${escapeHtml(d.location)}" placeholder="np. Stand 22 / Gate 14" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-fly-line text-xs sm:text-sm font-mono font-bold text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky" />
              </div>
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-fly-muted mb-1.5">Nr Rejsu / Rejestracja *</label>
                <input id="st-flight" type="text" value="${escapeHtml(d.flightReg)}" placeholder="np. LO3835 / SP-LVG" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-fly-line text-xs sm:text-sm font-mono font-bold text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky" />
              </div>
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-fly-muted mb-1.5">Audytor prowadzący *</label>
                <input id="st-auditor" type="text" list="auditors-datalist" value="${escapeHtml(d.auditor)}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-fly-line text-xs sm:text-sm font-semibold text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky" />
              </div>
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-fly-hover mb-1.5">Kierownik Obszaru (Adresat Raportu) *</label>
                <input id="st-receiver" type="text" list="managers-datalist" value="${escapeHtml(d.receiver)}" placeholder="Kierownik odpowiedzialny za strefę" class="w-full px-3.5 py-2.5 rounded-xl bg-[#F0F9FF] border border-sky-300 text-xs sm:text-sm font-bold text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky" />
              </div>
            </div>
          </section>
    `;

    overlay.innerHTML = `
      <!-- TOP AEROSPACE GLASS STUDIO COMMAND BAR -->
      <header class="aero-glass-bar text-fly-ink px-5 sm:px-8 py-3.5 shrink-0">
        <div class="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3.5">
            <div class="kpi-chrome-ring rounded-xl">
              <div class="w-9 h-9 rounded-[10px] bg-fly-ink text-[#BAE6FD] flex items-center justify-center font-bold">
                ✈
              </div>
            </div>
            <div>
              <div class="flex items-center gap-2">
                <span class="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-[#0284C7]">TRYB INSPEKCJI OPERACYJNEJ</span>
                <span class="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-white border border-[#DBEAFE] text-[#334155]">${escapeHtml(zone.code)}</span>
              </div>
              <h2 class="text-sm sm:text-base font-extrabold tracking-tight text-fly-ink">${escapeHtml(tpl.name)}</h2>
            </div>
          </div>

          <!-- Mode Switcher Pills -->
          <div class="aero-tab-track">
            <button
              type="button"
              data-studio-mode="step"
              class="aero-tab px-3.5 py-1.5 text-xs ${studio.mode === 'step' ? 'active' : ''}"
            >
              1. Przeklikiwanie (${studio.activeIndex + 1}/${prog.total})
            </button>
            <button
              type="button"
              data-studio-mode="list"
              class="aero-tab px-3.5 py-1.5 text-xs ${studio.mode === 'list' ? 'active' : ''}"
            >
              2. Pełna lista (${prog.answered}/${prog.total})
            </button>
            <button
              type="button"
              data-studio-mode="finalize"
              class="aero-tab px-3.5 py-1.5 text-xs ${studio.mode === 'finalize' ? 'active' : ''}"
            >
              3. Podpisy i Raporty
            </button>
          </div>

          <!-- Live Metrics & Close (Clickable KPIs) -->
          <div class="flex items-center gap-3">
            <div class="hidden md:flex items-center gap-2.5 text-xs font-mono">
              <button type="button" id="st-metric-score" title="Przejdź do listy wszystkich punktów" class="kpi-chrome-pill cursor-pointer transition-transform hover:-translate-y-0.5">
                <span class="kpi-chrome-pill-inner px-3 py-1 font-mono text-xs font-semibold text-fly-ink">Zgodność: ${prog.score}%</span>
              </button>
              <button type="button" id="st-metric-fail" title="Filtruj niezgodności" class="px-2.5 py-1 rounded-lg ${prog.fail > 0 ? 'status-alert' : 'status-ok'} font-mono font-semibold cursor-pointer hover:opacity-85 transition-opacity">Niezgod.: ${prog.fail}</button>
              <button type="button" id="st-metric-photos" title="Filtruj punkty ze zdjęciami" class="px-2.5 py-1 rounded-lg bg-white border border-[#DBEAFE] hover:border-[#7DD3FC] text-[#334155] font-mono cursor-pointer transition-colors">📷 ${prog.photos}</button>
            </div>
            <button
              type="button"
              id="studio-close-btn"
              class="btn-action-outline px-3.5 py-2 rounded-xl text-xs"
            >
              ✕ Zamknij tryb
            </button>
          </div>
        </div>
        <!-- Progress Thin Line -->
        <div class="max-w-6xl mx-auto mt-3 h-1.5 bg-[#E0F2FE] rounded-full overflow-hidden">
          <div class="h-full bg-[#0284C7] transition-all duration-300" style="width: ${pctDone}%"></div>
        </div>
      </header>

      <!-- SCROLLABLE STUDIO BODY -->
      <div id="studio-scroll-body" class="flex-1 overflow-y-auto px-4 sm:px-8 py-4">
        <div class="max-w-5xl mx-auto space-y-4 pb-8">

          <!-- MAIN WORKSPACE AREA DEPENDING ON MODE -->
          ${
            studio.mode === 'step'
              ? `${renderStudioStepModeHTML()}${metaSectionHtml}`
              : `${metaSectionHtml}${
                  studio.mode === 'list' ? renderStudioGroupedListHTML() : renderStudioFinalizeModeHTML()
                }`
          }

        </div>
      </div>
    `;

    bindStudioEvents(overlay);
    persistActiveStudioDraft();
    if (preserveScroll) {
      const sc = document.getElementById('studio-scroll-body');
      if (sc) sc.scrollTop = prevScroll;
    }
  }

  // --- Mode 1: Step-by-Step Interactive Clicking Card ---
  function renderStudioStepModeHTML() {
    const d = studio.draft;
    const idx = Math.max(0, Math.min(studio.activeIndex, d.items.length - 1));
    const item = d.items[idx];
    const isLast = idx === d.items.length - 1;
    const L = getEvalLabels();
    const pillar = getPillarForCategory(item.category);
    const recDetector = window.FlyAuEnterprise ? window.FlyAuEnterprise.analyzeRecidivism(state.audits, state.capa) : null;
    const isRecurringCheckpoint = recDetector ? recDetector.isCheckpointRecurring(d.zoneId, item) : false;

    const qrBannerHtml =
      d.qrCode && Array.isArray(d.qrHistory) && d.qrHistory.length > 0
        ? `
          <div class="rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] px-4 py-3 space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2563EB]">QR: ${escapeHtml(d.qrCode)} • OSTATNIE PROBLEMY W TYM MIEJSCU</span>
              <span class="text-[11px] font-mono text-[#475569]">${escapeHtml(d.location)}</span>
            </div>
            <div class="flex flex-wrap gap-2">
              ${d.qrHistory.map((h) => `<span class="text-[11px] bg-white border border-[#DBEAFE] text-[#0F172A] px-2.5 py-1 rounded-lg font-medium">• ${escapeHtml(h.title)}</span>`).join('')}
            </div>
          </div>
        `
        : '';

    const pillarBannerHtml = pillar
      ? `
        <div class="pillar-badge-led rounded-2xl px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span class="text-[10px] font-mono font-extrabold uppercase tracking-[0.16em]">Filar 5S LEAN • ${escapeHtml(pillar.short)}</span>
            <h3 class="text-lg font-extrabold text-fly-ink">${escapeHtml(pillar.title)}</h3>
            <p class="text-xs text-sky-900">${escapeHtml(pillar.subtitle)}</p>
          </div>
          <span class="font-mono text-sm font-extrabold text-fly-ink">
            ${d.items.filter((x) => String(x.category).startsWith(pillar.short) && x.status === 'ok').length}/${d.items.filter((x) => String(x.category).startsWith(pillar.short)).length} PASS
          </span>
        </div>
      `
      : '';

    const pillsHtml = d.items
      .map((it, i) => {
        const isCurrent = i === idx;
        let colorCls = 'bg-white text-[#334155] border-[#DBEAFE] hover:border-[#7DD3FC]';
        if (it.status === 'ok') colorCls = 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]';
        else if (it.status === 'fail') colorCls = 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]';
        else if (it.status === 'na') colorCls = 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]';

        const ringCls = isCurrent ? 'ring-2 ring-offset-1 ring-[#0284C7] scale-105' : '';
        return `
          <button
            type="button"
            data-step-jump="${i}"
            class="h-8 min-w-[36px] px-2 rounded-lg border text-[11px] font-mono font-extrabold transition-all flex items-center justify-center gap-1 ${colorCls} ${ringCls}"
          >
            <span>${String(i + 1).padStart(2, '0')}</span>
            ${it.photos.length > 0 ? `<span class="text-[9px]">📷</span>` : ''}
          </button>
        `;
      })
      .join('');

    return `
      ${qrBannerHtml}
      ${pillarBannerHtml}

      <!-- ACTIVE CHECKPOINT INSPECTION CARD (COMPACT ZERO-SCROLL VIEWPORT FIT) -->
      <section class="exec-card p-5 sm:p-6 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2.5 py-1 rounded-lg bg-[#0F172A] text-white font-mono text-xs font-semibold">
              PUNKT ${String(idx + 1).padStart(2, '0')} / ${String(d.items.length).padStart(2, '0')}
            </span>
            <span class="px-2.5 py-1 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] font-mono text-xs font-semibold">
              ${escapeHtml(item.category)}
            </span>
            ${isRecurringCheckpoint ? `<span class="recidivism-badge px-2.5 py-0.5 rounded-full text-[11px] font-semibold">↻ Problem powtarzalny</span>` : ''}
            <span class="text-[11px] font-mono text-fly-muted">
              • Oceniono ${computeStudioProgress().answered}/${d.items.length}
            </span>
          </div>

          <!-- Top Navigation Controls + Auto-Advance: Fixed in place without scrolling -->
          <div class="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              id="st-toggle-auto"
              class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                studio.autoAdvance ? 'status-ok' : 'bg-white text-fly-muted border-[#DBEAFE]'
              }"
              title="Po kliknięciu ZGODNE (OK) lub N/D automatycznie przechodź do kolejnego pytania bez przewijania"
            >
              ⚡ Auto-przejście: ${studio.autoAdvance ? 'WŁ' : 'WYŁ'}
            </button>
            <button
              type="button"
              id="st-prev-step"
              ${idx === 0 ? 'disabled' : ''}
              class="btn-action-outline px-3.5 py-2 rounded-xl disabled:opacity-40 text-xs"
            >
              ← Poprzedni
            </button>
            ${
              !isLast
                ? `
                  <button
                    type="button"
                    id="st-next-step"
                    class="btn-led-primary px-4 py-2 rounded-xl text-xs"
                  >
                    Następny (${idx + 2}/${d.items.length}) →
                  </button>
                `
                : `
                  <button
                    type="button"
                    data-studio-mode="finalize"
                    class="btn-hero-audit px-4 py-2 rounded-xl text-xs font-extrabold"
                  >
                    Podpisy i raporty →
                  </button>
                `
            }
          </div>
        </div>

        <h3 class="text-lg sm:text-xl font-extrabold text-fly-ink leading-snug">
          ${escapeHtml(item.text)}
        </h3>

        <!-- 3 LARGE TACTILE EVALUATION BUTTONS -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            data-eval-idx="${idx}"
            data-eval-status="ok"
            class="check-btn check-btn-ok ${
              item.status === 'ok' ? 'selected' : 'bg-white text-fly-ink border-[#DBEAFE] hover:border-[#059669]'
            } border-2 py-3.5 px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-2"
          >
            <span class="text-base">✓</span>
            <span>${L.ok}</span>
          </button>

          <button
            type="button"
            data-eval-idx="${idx}"
            data-eval-status="fail"
            class="check-btn check-btn-fail ${
              item.status === 'fail' ? 'selected' : 'bg-white text-[#DC2626] border-[#DBEAFE] hover:border-[#DC2626]'
            } border-2 py-3.5 px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-2"
          >
            <span class="text-base">✕</span>
            <span>${L.fail}</span>
          </button>

          <button
            type="button"
            data-eval-idx="${idx}"
            data-eval-status="na"
            class="check-btn check-btn-na ${
              item.status === 'na' ? 'selected' : 'bg-white text-fly-muted border-[#DBEAFE] hover:border-slate-400'
            } border-2 py-3.5 px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-2"
          >
            <span>—</span>
            <span>${L.na}</span>
          </button>
        </div>

        <!-- COMPACT PHOTO CAPTURE & AUDITOR REMEDIATION PANEL -->
        <div class="p-4 sm:p-5 rounded-[14px] ${
          item.status === 'fail' ? 'bg-[#FEF2F2]/80 border border-[#FECACA]' : 'aero-tile-subtle'
        } space-y-3.5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h4 class="text-xs sm:text-sm font-extrabold text-fly-ink">
              ${
                item.status === 'fail'
                  ? '⚠ Dokumentacja niezgodności i instrukcja naprawcza dla Kierownika'
                  : 'Zdjęcie, komentarz i dopisek naprawczy (opcjonalnie)'
              }
            </h4>

            <!-- Priority selector -->
            <div class="flex items-center gap-2">
              <label class="text-[11px] font-bold uppercase text-fly-muted">Priorytet:</label>
              <select data-priority-idx="${idx}" class="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-xs font-bold text-fly-ink">
                <option value="critical" ${item.priority === 'critical' ? 'selected' : ''}>Krytyczny (Natychmiast)</option>
                <option value="high" ${item.priority === 'high' ? 'selected' : ''}>Pilny (do 24h)</option>
                <option value="normal" ${item.priority === 'normal' ? 'selected' : ''}>Standardowy (do 3 dni)</option>
              </select>
            </div>
          </div>

          <!-- Camera & Photo Upload Toolbar -->
          <div class="space-y-2.5">
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-open-camera="${idx}"
                class="btn-led-primary px-3.5 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
              >
                <span>📸 Zdjęcie z kamery</span>
              </button>

              <label class="btn-action-outline cursor-pointer px-3.5 py-2 rounded-xl text-xs inline-flex items-center gap-1.5">
                <span>📁 Wgraj zdjęcie</span>
                <input type="file" accept="image/*" capture="environment" data-upload-photo="${idx}" class="hidden" />
              </label>

              <button
                type="button"
                data-sim-photo="${idx}"
                class="btn-action-outline px-3 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
              >
                <span>🖼 Ujęcie GDN</span>
              </button>

              <button
                type="button"
                data-voice-checkpoint="${idx}"
                class="btn-action-outline px-3 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
                title="Podyktuj notatkę głosową przez mikrofon (Web Speech API)"
              >
                <span>🎙 Dyktuj głosowo</span>
              </button>
            </div>

            ${
              item.photos.length > 0
                ? `
                  <div class="flex flex-wrap gap-2.5 pt-1">
                    ${item.photos
                      .map(
                        (src, pIdx) => `
                        <div class="relative group rounded-xl overflow-hidden border border-[#E2E8F0] w-40 h-28 bg-slate-900">
                          <img src="${src}" alt="Zdjęcie ${pIdx + 1}" class="w-full h-full object-cover" />
                          <button
                            type="button"
                            data-annot-photo-item="${idx}"
                            data-annot-photo-idx="${pIdx}"
                            class="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-white/95 text-[#0F172A] text-[10px] font-semibold border border-[#E2E8F0] hover:bg-[#EFF6FF] cursor-pointer"
                            title="Rysuj strzałki, kółka lub zamazanie twarzy (Auto-Blur RODO)"
                          >✎ Adnotuj / RODO</button>
                          <button
                            type="button"
                            data-del-photo-item="${idx}"
                            data-del-photo-idx="${pIdx}"
                            class="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center shadow"
                            title="Usuń zdjęcie"
                          >×</button>
                        </div>
                      `
                      )
                      .join('')}
                  </div>
                `
                : ''
            }
          </div>

          <!-- Dual Commentary Inputs -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label class="block text-[11px] font-extrabold text-fly-ink mb-1">
                1. Komentarz audytora — co stwierdzono?
              </label>
              <textarea
                rows="2"
                data-note-idx="${idx}"
                placeholder="Opisz dokładnie zaobserwowany stan, nr sprzętu GSE..."
                class="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm text-fly-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-fly-sky"
              >${escapeHtml(item.note)}</textarea>
            </div>

            <div>
              <label class="block text-[11px] font-extrabold text-fly-hover mb-1">
                2. Dopisek dla Kierownika — CO POPRAWIĆ I JAK?
              </label>
              <textarea
                rows="2"
                data-remediation-idx="${idx}"
                placeholder="Konkretna instrukcja naprawcza krok po kroku..."
                class="w-full px-3 py-2 rounded-xl bg-[#F0F9FF] border border-sky-300 text-xs sm:text-sm font-medium text-fly-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-fly-sky"
              >${escapeHtml(item.remediation)}</textarea>
            </div>
          </div>
        </div>
      </section>

      <!-- Step Navigator Pills (placed below the active card for zero-scroll top view) -->
      <section class="exec-card p-4 space-y-3">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <span class="text-[11px] font-mono font-bold uppercase tracking-wider text-fly-hover">
            Nawigacja po punktach (${d.items.length})
          </span>
          <div class="flex items-center gap-3">
            <button
              type="button"
              id="st-mark-rest-ok"
              class="text-xs font-bold text-fly-muted hover:text-fly-ink underline"
            >
              Oznacz resztę OK
            </button>
            <button
              type="button"
              data-studio-mode="finalize"
              class="btn-led-primary h-8 px-3 rounded-lg text-xs"
            >
              ✍ Podpisy →
            </button>
          </div>
        </div>
        <div class="flex items-center gap-1.5 flex-wrap">
          ${pillsHtml}
        </div>
      </section>
    `;
  }

  // --- Helpers for 5S labels ---
  function getPillarForCategory(category) {
    const c = String(category || '');
    return FIVE_S_PILLARS.find((p) => c.startsWith(p.short)) || null;
  }

  function getEvalLabels() {
    const tpl = studio.draft ? getTemplate(studio.draft.templateId) : null;
    if (tpl && tpl.is5S) {
      return { ok: 'ZATWIERDZONE (APPROVED)', fail: 'DO POPRAWY (REVIEW)', na: 'N/D', okShort: 'APPROVED', failShort: 'REVIEW' };
    }
    return { ok: 'ZGODNE (OK)', fail: 'NIEZGODNOŚĆ', na: 'NIE DOTYCZY (N/D)', okShort: 'OK', failShort: 'NIEZGODNOŚĆ' };
  }

  // --- Mode 2 (Gamma-style): Grouped assessment tables per 5S pillar / category ---
  function renderStudioGroupedListHTML() {
    const d = studio.draft;
    const L = getEvalLabels();
    const q = (studioListFilter.query || '').trim().toLowerCase();
    const categories = [];
    d.items.forEach((it) => {
      const cat = String(it.category || 'OPS');
      if (!categories.includes(cat)) categories.push(cat);
    });

    const groups = [];
    let visibleCount = 0;
    d.items.forEach((item, idx) => {
      if (studioListFilter.category !== 'all' && String(item.category || 'OPS') !== studioListFilter.category) return;
      if (studioListFilter.status === 'ok' && item.status !== 'ok') return;
      if (studioListFilter.status === 'fail' && item.status !== 'fail') return;
      if (studioListFilter.status === 'pending' && item.status) return;
      if (studioListFilter.status === 'photos' && item.photos.length === 0) return;
      if (q) {
        const hay = `${item.text} ${item.category} ${item.note || ''} ${item.remediation || ''}`.toLowerCase();
        if (!hay.includes(q)) return;
      }

      visibleCount++;
      const pillar = getPillarForCategory(item.category);
      const key = pillar ? pillar.short : item.category || 'OPS';
      let g = groups.find((x) => x.key === key);
      if (!g) {
        g = { key, pillar, label: pillar ? pillar.title : `Kategoria: ${item.category || 'OPS'}`, sub: pillar ? pillar.subtitle : '', rows: [] };
        groups.push(g);
      }
      g.rows.push({ item, idx });
    });

    return `
      <section class="exec-card p-4 sm:p-5 space-y-3">
        <div class="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h3 class="text-base font-extrabold text-fly-ink">Karta oceny — punkty kontrolne (${visibleCount}/${d.items.length})</h3>
            <p class="text-[11px] text-fly-muted">Kliknij treść pytania, aby rozwinąć szybką notatkę inspektora bezpośrednio w tabeli</p>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <input
              id="st-list-search"
              type="search"
              value="${escapeHtml(studioListFilter.query)}"
              placeholder="Szukaj punktu, FOD, komentarza..."
              class="px-3 py-1.5 rounded-xl bg-white border border-[#DBEAFE] text-xs font-semibold text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky"
            />
            <button type="button" id="st-mark-rest-ok" class="btn-action-outline px-3.5 py-1.5 rounded-xl text-xs">
              ✓ Oznacz nieocenione jako ${L.okShort}
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="aero-tab-track">
            <button type="button" data-st-filter="all" class="aero-tab px-2.5 py-1 text-[11px] ${studioListFilter.status === 'all' ? 'active' : ''}">Wszystkie</button>
            <button type="button" data-st-filter="fail" class="aero-tab px-2.5 py-1 text-[11px] ${studioListFilter.status === 'fail' ? 'active' : ''}">Niezgodne</button>
            <button type="button" data-st-filter="ok" class="aero-tab px-2.5 py-1 text-[11px] ${studioListFilter.status === 'ok' ? 'active' : ''}">Zgodne</button>
            <button type="button" data-st-filter="pending" class="aero-tab px-2.5 py-1 text-[11px] ${studioListFilter.status === 'pending' ? 'active' : ''}">Nieocenione</button>
            <button type="button" data-st-filter="photos" class="aero-tab px-2.5 py-1 text-[11px] ${studioListFilter.status === 'photos' ? 'active' : ''}">📷 Foto</button>
          </div>
          ${
            categories.length > 1
              ? `
                <div class="flex flex-wrap items-center gap-1">
                  <button type="button" data-st-cat="all" class="px-2 py-1 rounded-lg text-[10px] font-mono font-bold border cursor-pointer ${studioListFilter.category === 'all' ? 'bg-fly-ink text-white border-fly-ink' : 'bg-white text-fly-muted border-[#DBEAFE]'}">ALL</button>
                  ${categories.map((cat) => `<button type="button" data-st-cat="${escapeHtml(cat)}" class="px-2 py-1 rounded-lg text-[10px] font-mono font-bold border cursor-pointer ${studioListFilter.category === cat ? 'bg-fly-ink text-white border-fly-ink' : 'bg-white text-fly-muted border-[#DBEAFE]'}">${escapeHtml(cat.split(' — ')[0])}</button>`).join('')}
                </div>
              `
              : ''
          }
        </div>
      </section>

      ${
        groups.length === 0
          ? `
            <section class="exec-card p-8 text-center space-y-2">
              <p class="text-sm font-bold text-fly-ink">Brak punktów pasujących do wybranego filtra.</p>
              <button type="button" id="st-reset-filters" class="btn-action-outline px-4 py-2 rounded-xl text-xs">Pokaż wszystkie pytania</button>
            </section>
          `
          : groups
              .map((g) => {
                const pass = g.rows.filter((r) => r.item.status === 'ok').length;
                return `
                  <section class="exec-card overflow-hidden">
                    <div class="px-6 py-4 bg-gradient-to-r from-[#F0F9FF] to-white border-b border-[#DBEAFE] flex items-center justify-between gap-3">
                      <div>
                        ${g.pillar ? `<span class="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#0284C7]">${escapeHtml(g.pillar.code)}</span>` : ''}
                        <h4 class="text-base font-extrabold text-fly-ink">${escapeHtml(g.label)}</h4>
                        ${g.sub ? `<p class="text-xs text-fly-muted">${escapeHtml(g.sub)}</p>` : ''}
                      </div>
                      <div class="kpi-chrome-pill">
                        <span class="kpi-chrome-pill-inner px-3 py-1 font-mono text-xs font-semibold text-fly-ink">Score: ${pass}/${g.rows.length}</span>
                      </div>
                    </div>
                    <div class="hidden md:grid grid-cols-12 gap-3 px-6 py-2.5 bg-[#F8FAFC] border-b border-[#DBEAFE] text-[10px] font-bold uppercase tracking-wider text-fly-muted">
                      <div class="col-span-5">Pytanie kontrolne</div>
                      <div class="col-span-3">Status</div>
                      <div class="col-span-1">Zdjęcia</div>
                      <div class="col-span-3">Komentarz / How to Fix</div>
                    </div>
                    <div class="divide-y divide-[#DBEAFE]">
                      ${g.rows
                        .map(({ item, idx }) => {
                          const isExpanded = studioListFilter.expandedIdx === idx;
                          return `
                            <div class="px-6 py-4 hover:bg-[#F0F9FF]/45 transition-colors">
                              <div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                                <div class="md:col-span-5 cursor-pointer group" data-toggle-row-note="${idx}" title="Kliknij, aby otworzyć / zamknąć szybką notatkę inspektora">
                                  <div class="flex items-center gap-2">
                                    <span class="font-mono text-[11px] font-semibold text-fly-muted">#${String(idx + 1).padStart(2, '0')}</span>
                                    <span class="text-[10px] font-semibold text-[#0284C7] opacity-75 group-hover:opacity-100">${isExpanded ? '▲ Zwiń notatkę' : '✎ Notatka'}</span>
                                  </div>
                                  <p class="text-sm font-bold text-fly-ink leading-snug group-hover:text-[#0284C7] transition-colors">${escapeHtml(item.text)}</p>
                                </div>
                                <div class="md:col-span-3 flex flex-wrap gap-1.5">
                                  <button type="button" data-eval-idx="${idx}" data-eval-status="ok" class="check-btn check-btn-ok ${
                                    item.status === 'ok' ? 'selected' : 'bg-white text-[#059669] border-[#A7F3D0] hover:border-[#059669]'
                                  } border px-3 py-2 rounded-xl text-[11px] font-bold">✓ ${L.okShort}</button>
                                  <button type="button" data-eval-idx="${idx}" data-eval-status="fail" class="check-btn check-btn-fail ${
                                    item.status === 'fail' ? 'selected' : 'bg-white text-[#DC2626] border-[#FECACA] hover:border-[#DC2626]'
                                  } border px-3 py-2 rounded-xl text-[11px] font-bold">✕ ${L.failShort}</button>
                                  <button type="button" data-eval-idx="${idx}" data-eval-status="na" class="check-btn check-btn-na ${
                                    item.status === 'na' ? 'selected' : 'bg-white text-[#64748B] border-[#DBEAFE] hover:border-[#94A3B8]'
                                  } border px-3 py-2 rounded-xl text-[11px] font-bold">N/D</button>
                                </div>
                                <div class="md:col-span-1">
                                  ${
                                    item.photos.length > 0
                                      ? `<img src="${item.photos[0]}" class="w-16 h-11 object-cover rounded-lg border-2 border-sky-300" alt="" />`
                                      : `<span class="text-[11px] text-slate-400">—</span>`
                                  }
                                </div>
                                <div class="md:col-span-3 space-y-1.5">
                                  ${item.note ? `<p class="text-xs text-slate-700">${escapeHtml(item.note)}</p>` : ''}
                                  ${item.remediation ? `<p class="text-xs font-semibold text-fly-hover">How to Fix: ${escapeHtml(item.remediation)}</p>` : ''}
                                  <button type="button" data-edit-in-step="${idx}" class="btn-led-primary px-3 py-1.5 rounded-lg text-[11px]">📷 / ✎ Pełny widok</button>
                                </div>
                              </div>

                              ${
                                isExpanded
                                  ? `
                                    <div class="mt-3 pt-3 border-t border-[#DBEAFE] grid grid-cols-1 md:grid-cols-2 gap-3 aero-tile-subtle p-3">
                                      <div>
                                        <label class="block text-[10px] font-extrabold uppercase text-fly-ink mb-1">1. Komentarz inspektora</label>
                                        <textarea rows="2" data-note-idx="${idx}" placeholder="Wpisz obserwację..." class="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky">${escapeHtml(item.note)}</textarea>
                                      </div>
                                      <div>
                                        <label class="block text-[10px] font-extrabold uppercase text-[#0284C7] mb-1">2. Dopisek dla Kierownika (How to Fix)</label>
                                        <textarea rows="2" data-remediation-idx="${idx}" placeholder="Jak i do kiedy naprawić..." class="w-full px-3 py-2 rounded-xl bg-[#F0F9FF] border border-sky-300 text-xs text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky">${escapeHtml(item.remediation)}</textarea>
                                      </div>
                                    </div>
                                  `
                                  : ''
                              }
                            </div>
                          `;
                        })
                        .join('')}
                    </div>
                  </section>
                `;
              })
              .join('')
      }

      <div class="flex justify-end pt-2">
        <button type="button" data-studio-mode="finalize" class="btn-hero-audit px-8 py-4 rounded-2xl text-sm font-extrabold">
          Przejdź do podpisów i raportów →
        </button>
      </div>
    `;
  }

  // --- Mode 3: Finalize, Executive Synthesis & Dual Signatures ---
  function renderStudioFinalizeModeHTML() {
    const d = studio.draft;
    const prog = computeStudioProgress();
    const unanswered = prog.total - prog.answered;
    const failedItems = d.items.filter((i) => i.status === 'fail');

    return `
      <section class="exec-card p-6 sm:p-8 space-y-7">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-fly-line">
          <div>
            <span class="text-[11px] font-mono font-bold uppercase tracking-widest text-fly-hover">Finalizacja Inspekcji</span>
            <h3 class="text-xl font-extrabold text-fly-ink mt-0.5">Podsumowanie, Wniosek dla Zarządu i Podpisy</h3>
          </div>
          <div class="flex items-center gap-3">
            <div class="kpi-chrome-pill">
              <div class="kpi-chrome-pill-inner px-4 py-2 text-right">
                <span class="block text-[10px] font-bold uppercase text-fly-muted">Wynik końcowy</span>
                <span class="font-mono text-xl font-semibold text-fly-ink">${prog.score}%</span>
              </div>
            </div>
            <div class="px-4 py-2 rounded-[14px] ${failedItems.length > 0 ? 'status-alert' : 'status-ok'} text-right">
              <span class="block text-[10px] font-bold uppercase">Niezgodności</span>
              <span class="font-mono text-xl font-semibold">${failedItems.length}</span>
            </div>
          </div>
        </div>

        ${
          unanswered > 0
            ? `
              <div class="status-warn p-4 rounded-[14px] flex items-center justify-between gap-4">
                <div class="text-xs sm:text-sm font-bold">
                  ⚠ Pozostało ${unanswered} nieocenionych punktów listy kontrolnej.
                </div>
                <button type="button" id="st-mark-rest-ok" class="btn-led-primary px-4 py-2 rounded-xl text-xs shrink-0">
                  Oznacz pozostałe jako OK
                </button>
              </div>
            `
            : ''
        }

        <!-- Concrete Note for Executive Board -->
        <div>
          <label class="block text-xs font-extrabold uppercase tracking-wider text-fly-ink mb-2">
            Syntetyczny wniosek / rekomendacja do Raportu dla Zarządu (Konkret biznesowo-operacyjny)
          </label>
          <textarea
            id="st-exec-note"
            rows="2"
            placeholder="np. Obszar dopuszczony warunkowo — zlecono wymianę zamka pojemnika FOD P-22 w ciągu bieżącej zmiany bez wpływu na siatkę lotów."
            class="w-full px-4 py-3 rounded-xl bg-slate-50 border border-fly-line text-sm text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky"
          >${escapeHtml(d.executiveNote)}</textarea>
        </div>

        <!-- Dual Signature Pads -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <label class="text-xs font-extrabold uppercase tracking-wider text-fly-ink">Podpis Audytora (${escapeHtml(d.auditor)})</label>
              <div class="space-x-2">
                <button type="button" id="stamp-sig-auditor" class="text-[11px] font-bold text-fly-hover hover:underline">Szybki podpis</button>
                <button type="button" id="clear-sig-auditor" class="text-[11px] font-semibold text-fly-muted hover:text-fly-ink">Wyczyść</button>
              </div>
            </div>
            <div class="rounded-2xl border-2 border-slate-200 overflow-hidden bg-white">
              <canvas id="canvas-sig-auditor" class="signature-canvas w-full h-36 block"></canvas>
            </div>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <label class="text-xs font-extrabold uppercase tracking-wider text-fly-ink">Podpis Kierownika / Odbierającego</label>
              <div class="space-x-2">
                <button type="button" id="stamp-sig-receiver" class="text-[11px] font-bold text-fly-hover hover:underline">Szybki podpis</button>
                <button type="button" id="clear-sig-receiver" class="text-[11px] font-semibold text-fly-muted hover:text-fly-ink">Wyczyść</button>
              </div>
            </div>
            <div class="rounded-2xl border-2 border-slate-200 overflow-hidden bg-white">
              <canvas id="canvas-sig-receiver" class="signature-canvas w-full h-36 block"></canvas>
            </div>
          </div>
        </div>

        <!-- Submit & Generate Dual Reports -->
        <div class="pt-4 border-t border-fly-line flex flex-col sm:flex-row items-center justify-between gap-4">
          <div class="text-xs text-fly-muted space-y-0.5">
            <p class="font-bold text-fly-ink">Po zatwierdzeniu system natychmiast wygeneruje 2 dedykowane dokumenty:</p>
            <p>1) <strong>Raport Strategiczny dla Zarządu</strong> (konkret, ryzyko, SLA) • 2) <strong>Raport dla Kierownika Obszaru</strong> (zdjęcia + co i jak poprawić)</p>
          </div>

          <button
            type="button"
            id="st-finish-generate-btn"
            class="btn-hero-audit w-full sm:w-auto px-8 py-4 rounded-2xl text-base font-extrabold shrink-0 inline-flex items-center justify-center gap-3"
          >
            <span>⚡ Zakończ i wygeneruj oba raporty</span>
          </button>
        </div>
      </section>
    `;
  }

  function createSignaturePad(canvasId, initialDataUrl = '') {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;

    const ctx = canvas.getContext('2d');
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    const rect = canvas.getBoundingClientRect();
    const logicalW = rect.width || 380;
    const logicalH = rect.height || 144;
    canvas.width = Math.floor(logicalW * ratio);
    canvas.height = Math.floor(logicalH * ratio);
    ctx.scale(ratio, ratio);

    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    let drawing = false;
    let hasInk = false;
    let lastPos = { x: 0, y: 0 };

    if (initialDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, logicalW, logicalH);
        hasInk = true;
      };
      img.src = initialDataUrl;
    }

    function getPos(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      drawing = true;
      hasInk = true;
      lastPos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(lastPos.x, lastPos.y);
      ctx.lineTo(lastPos.x + 0.1, lastPos.y + 0.1);
      ctx.stroke();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      e.preventDefault();
      const pos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(lastPos.x, lastPos.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      lastPos = pos;
    });

    const stopDraw = () => (drawing = false);
    canvas.addEventListener('pointerup', stopDraw);
    canvas.addEventListener('pointercancel', stopDraw);

    return {
      clear() {
        ctx.clearRect(0, 0, logicalW, logicalH);
        hasInk = false;
      },
      stamp(labelText) {
        ctx.clearRect(0, 0, logicalW, logicalH);
        ctx.beginPath();
        ctx.moveTo(32, 82);
        ctx.bezierCurveTo(55, 25, 92, 30, 98, 76);
        ctx.bezierCurveTo(116, 44, 152, 48, 174, 70);
        ctx.quadraticCurveTo(225, 55, 295, 66);
        ctx.stroke();
        ctx.font = 'italic 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#475569';
        ctx.fillText(labelText || 'Podpis autoryzowany', 36, 108);
        hasInk = true;
      },
      isEmpty() {
        return !hasInk;
      },
      toDataURL() {
        return hasInk ? canvas.toDataURL('image/png') : '';
      }
    };
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 820;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        };
        img.onerror = reject;
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function bindStudioEvents(overlay) {
    const d = studio.draft;

    document.getElementById('studio-close-btn')?.addEventListener('click', () => closeAuditStudio(false));

    document.getElementById('studio-toggle-meta')?.addEventListener('click', () => {
      captureActiveSignaturesBeforeRerender();
      studio.metaExpanded = !studio.metaExpanded;
      renderAuditStudio(true);
    });

    // Metadata inputs sync
    document.getElementById('st-location')?.addEventListener('input', (e) => (d.location = e.target.value));
    document.getElementById('st-flight')?.addEventListener('input', (e) => (d.flightReg = e.target.value));
    document.getElementById('st-auditor')?.addEventListener('input', (e) => (d.auditor = e.target.value));
    document.getElementById('st-receiver')?.addEventListener('input', (e) => (d.receiver = e.target.value));
    document.getElementById('st-exec-note')?.addEventListener('input', (e) => (d.executiveNote = e.target.value));

    document.getElementById('st-zone')?.addEventListener('change', (e) => {
      const newZone = getZone(e.target.value);
      d.zoneId = newZone.id;
      d.receiver = newZone.defaultManager || d.receiver;
      persistActiveStudioDraft();
      renderAuditStudio();
    });

    document.getElementById('st-dept')?.addEventListener('change', (e) => {
      const resolved = resolveDeptOption(e.target.value);
      if (resolved.deptId) d.deptId = resolved.deptId;
      if (resolved.deptLabel) d.auditorDepartment = resolved.deptLabel;
      persistActiveStudioDraft();
      renderAuditStudio();
    });

    document.getElementById('st-template')?.addEventListener('change', (e) => {
      const tpl = getTemplate(e.target.value);
      d.templateId = tpl.id;
      d.auditType = tpl.auditType || (tpl.is5S ? 'lean5s' : 'ops');
      d.location = d.location || tpl.defaultLocation || '';
      d.items = tpl.items.map((it) => ({
        id: it.id,
        category: it.category,
        text: it.text,
        status: null,
        note: '',
        remediation: '',
        priority: 'high',
        photos: []
      }));
      studio.activeIndex = 0;
      persistActiveStudioDraft();
      renderAuditStudio();
    });

    // Mode tabs
    overlay.querySelectorAll('[data-studio-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        captureActiveSignaturesBeforeRerender();
        studio.mode = btn.getAttribute('data-studio-mode');
        if (studio.mode === 'finalize') studio.metaExpanded = false;
        renderAuditStudio();
      });
    });

    // Step jumper pills
    overlay.querySelectorAll('[data-step-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        studio.activeIndex = Number(btn.getAttribute('data-step-jump'));
        renderAuditStudio();
      });
    });

    overlay.querySelectorAll('[data-edit-in-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        studio.activeIndex = Number(btn.getAttribute('data-edit-in-step'));
        studio.mode = 'step';
        renderAuditStudio();
      });
    });

    document.getElementById('st-prev-step')?.addEventListener('click', () => {
      if (studio.activeIndex > 0) {
        studio.activeIndex--;
        renderAuditStudio(true);
      }
    });

    document.getElementById('st-next-step')?.addEventListener('click', () => {
      if (studio.activeIndex < d.items.length - 1) {
        studio.activeIndex++;
        renderAuditStudio(true);
      }
    });

    document.getElementById('st-toggle-auto')?.addEventListener('click', () => {
      studio.autoAdvance = !studio.autoAdvance;
      renderAuditStudio(true);
    });

    // Clickable Studio Header Metrics
    document.getElementById('st-metric-score')?.addEventListener('click', () => {
      studioListFilter.status = 'all';
      studio.mode = 'list';
      renderAuditStudio();
      showToast(`Pełna lista punktów — bieżąca zgodność: ${computeStudioProgress().score}%.`, 'info');
    });

    document.getElementById('st-metric-fail')?.addEventListener('click', () => {
      const failCount = d.items.filter((it) => it.status === 'fail').length;
      if (failCount === 0) {
        showToast('Brak niezgodności w bieżącym audycie.');
        return;
      }
      if (studio.mode === 'step') {
        const firstFail = d.items.findIndex((it) => it.status === 'fail');
        if (firstFail >= 0) studio.activeIndex = firstFail;
        renderAuditStudio(true);
        showToast(`Przeskoczono do punktu z niezgodnością (${failCount} łącznie).`, 'info');
        return;
      }
      studioListFilter.status = 'fail';
      studio.mode = 'list';
      renderAuditStudio();
    });

    document.getElementById('st-metric-photos')?.addEventListener('click', () => {
      const withPhotos = d.items.filter((it) => it.photos.length > 0).length;
      if (withPhotos === 0) {
        showToast('Nie dodano jeszcze zdjęć dowodowych.', 'info');
        return;
      }
      studioListFilter.status = 'photos';
      studio.mode = 'list';
      renderAuditStudio();
    });

    // Studio List Filters & Expandable Row Notes
    document.getElementById('st-list-search')?.addEventListener('input', (e) => {
      studioListFilter.query = e.target.value;
      const pos = e.target.selectionStart;
      renderAuditStudio(true);
      const inp = document.getElementById('st-list-search');
      if (inp) {
        inp.focus();
        try {
          inp.setSelectionRange(pos, pos);
        } catch (err) {}
      }
    });

    overlay.querySelectorAll('[data-st-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        studioListFilter.status = btn.getAttribute('data-st-filter');
        renderAuditStudio(true);
      });
    });

    overlay.querySelectorAll('[data-st-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        studioListFilter.category = btn.getAttribute('data-st-cat');
        renderAuditStudio(true);
      });
    });

    document.getElementById('st-reset-filters')?.addEventListener('click', () => {
      studioListFilter = { query: '', status: 'all', category: 'all', expandedIdx: null };
      renderAuditStudio(true);
    });

    overlay.querySelectorAll('[data-toggle-row-note]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.getAttribute('data-toggle-row-note'));
        studioListFilter.expandedIdx = studioListFilter.expandedIdx === idx ? null : idx;
        renderAuditStudio(true);
      });
    });

    // Status buttons (zero-scroll rapid clicking + instant feedback toast)
    overlay.querySelectorAll('[data-eval-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-eval-idx'));
        const st = btn.getAttribute('data-eval-status');
        if (!d.items[idx]) return;
        d.items[idx].status = st;
        if (st === 'fail' && !d.items[idx].priority) {
          d.items[idx].priority = 'critical';
        }
        const progAfter = computeStudioProgress();
        const stLabel = st === 'ok' ? 'ZGODNE' : st === 'fail' ? 'DO POPRAWY' : 'N/D';
        showToast(`Punkt #${String(idx + 1).padStart(2, '0')}: ${stLabel} • Zgodność: ${progAfter.score}%`);

        if (studio.mode === 'list') {
          renderAuditStudio(true);
          return;
        }
        if (studio.mode === 'step' && studio.autoAdvance && (st === 'ok' || st === 'na')) {
          if (idx < d.items.length - 1) {
            studio.activeIndex = idx + 1;
            renderAuditStudio(true);
            return;
          }
          const nextUnanswered = d.items.findIndex((it) => !it.status);
          if (nextUnanswered === -1) {
            studio.mode = 'finalize';
            studio.metaExpanded = false;
            renderAuditStudio(false);
            return;
          }
          studio.activeIndex = nextUnanswered;
          renderAuditStudio(true);
          return;
        }
        renderAuditStudio(true);
      });
    });

    document.getElementById('st-mark-rest-ok')?.addEventListener('click', () => {
      captureActiveSignaturesBeforeRerender();
      d.items.forEach((it) => {
        if (!it.status) it.status = 'ok';
      });
      renderAuditStudio(true);
      showToast('Wszystkie nieocenione punkty oznaczono jako ZGODNE (OK).');
    });

    // Commentary & Remediation inputs
    overlay.querySelectorAll('[data-note-idx]').forEach((ta) => {
      ta.addEventListener('input', () => {
        const idx = Number(ta.getAttribute('data-note-idx'));
        if (d.items[idx]) d.items[idx].note = ta.value;
      });
    });

    overlay.querySelectorAll('[data-remediation-idx]').forEach((ta) => {
      ta.addEventListener('input', () => {
        const idx = Number(ta.getAttribute('data-remediation-idx'));
        if (d.items[idx]) d.items[idx].remediation = ta.value;
      });
    });

    overlay.querySelectorAll('[data-priority-idx]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const idx = Number(sel.getAttribute('data-priority-idx'));
        if (d.items[idx]) d.items[idx].priority = sel.value;
      });
    });

    // Photo Upload from Disk / Phone Camera
    overlay.querySelectorAll('[data-upload-photo]').forEach((inp) => {
      inp.addEventListener('change', async () => {
        const idx = Number(inp.getAttribute('data-upload-photo'));
        const file = inp.files && inp.files[0];
        if (!file || !d.items[idx]) return;
        try {
          const dataUrl = await compressImageFile(file);
          d.items[idx].photos.push(dataUrl);
          renderAuditStudio(true);
          showToast('Zdjęcie dodane do dokumentacji punktu.');
        } catch (err) {
          showToast('Nie udało się przetworzyć zdjęcia.', 'error');
        }
      });
    });

    // Simulated Aviation Camera Evidence Button
    overlay.querySelectorAll('[data-sim-photo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-sim-photo'));
        const item = d.items[idx];
        if (!item) return;
        const simUrl = createSimulatedEvidencePhoto(item.note || item.text, d.location || 'EPGD', item.category);
        if (simUrl) {
          item.photos.push(simUrl);
          renderAuditStudio(true);
          showToast('Dodano ujęcie dowodowe z telemetrią EPGD.');
        }
      });
    });

    // Open Live WebRTC Camera Modal
    overlay.querySelectorAll('[data-open-camera]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-open-camera'));
        openLiveCameraModal(idx);
      });
    });

    // Voice-to-Task dictation inside Studio checkpoint
    overlay.querySelectorAll('[data-voice-checkpoint]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-voice-checkpoint'));
        const item = d.items[idx];
        if (!item || !window.FlyAuFieldTools) return;
        window.FlyAuFieldTools.openVoiceTaskModal({
          zones: ZONES,
          defaultZoneId: d.zoneId,
          checkpointMode: true,
          onSubmit(payload) {
            item.note = item.note ? `${item.note} | ${payload.description}` : payload.description;
            if (!item.remediation) {
              item.remediation = `Naprawić w strefie ${payload.location} (odp. ${payload.owner}, termin ${payload.dueDate}).`;
            }
            item.priority = payload.priority || item.priority;
            if (!item.status) item.status = 'fail';
            renderAuditStudio(true);
            showToast('Dodano notatkę głosową do bieżącego punktu.');
          }
        });
      });
    });

    // Canvas Photo Annotator + Auto-Blur RODO inside Studio
    overlay.querySelectorAll('[data-annot-photo-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemIdx = Number(btn.getAttribute('data-annot-photo-item'));
        const photoIdx = Number(btn.getAttribute('data-annot-photo-idx'));
        const item = d.items[itemIdx];
        if (!item || !item.photos[photoIdx] || !window.FlyAuFieldTools) return;
        window.FlyAuFieldTools.openPhotoAnnotatorModal(item.photos[photoIdx], (updatedUrl) => {
          item.photos[photoIdx] = updatedUrl;
          renderAuditStudio(true);
          showToast('Zapisano adnotacje i maskowanie RODO na zdjęciu.');
        });
      });
    });

    // Delete photo
    overlay.querySelectorAll('[data-del-photo-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemIdx = Number(btn.getAttribute('data-del-photo-item'));
        const photoIdx = Number(btn.getAttribute('data-del-photo-idx'));
        if (d.items[itemIdx]) {
          d.items[itemIdx].photos.splice(photoIdx, 1);
          renderAuditStudio(true);
        }
      });
    });

    // Finalize mode signature pads
    if (studio.mode === 'finalize') {
      studio.sigAuditor = createSignaturePad('canvas-sig-auditor', studio.sigAuditorData);
      studio.sigReceiver = createSignaturePad('canvas-sig-receiver', studio.sigReceiverData);

      document.getElementById('clear-sig-auditor')?.addEventListener('click', () => {
        studio.sigAuditorData = '';
        studio.sigAuditor?.clear();
      });
      document.getElementById('clear-sig-receiver')?.addEventListener('click', () => {
        studio.sigReceiverData = '';
        studio.sigReceiver?.clear();
      });

      document.getElementById('stamp-sig-auditor')?.addEventListener('click', () => {
        studio.sigAuditor?.stamp(d.auditor);
      });
      document.getElementById('stamp-sig-receiver')?.addEventListener('click', () => {
        studio.sigReceiver?.stamp(d.receiver);
      });

      document.getElementById('st-finish-generate-btn')?.addEventListener('click', finalizeAuditAndOpenReports);
    }
  }

  function finalizeAuditAndOpenReports() {
    const d = studio.draft;
    if (!d) return;

    if (!d.location.trim() || !d.auditor.trim() || !d.receiver.trim()) {
      studio.metaExpanded = true;
      renderAuditStudio();
      showToast('Uzupełnij stanowisko, audytora oraz Kierownika Obszaru w danych operacyjnych.', 'error');
      return;
    }

    const unanswered = d.items.filter((i) => !i.status);
    if (unanswered.length > 0) {
      showToast(`Oceń wszystkie punkty kontrolne przed zakończeniem (pozostało: ${unanswered.length}).`, 'error');
      return;
    }

    if (studio.sigAuditor?.isEmpty() || studio.sigReceiver?.isEmpty()) {
      showToast('Złóż podpisy obu stron (lub użyj przycisku „Szybki podpis”).', 'error');
      return;
    }

    const prog = computeStudioProgress();
    const tpl = getTemplate(d.templateId);
    const nextNum = 915 + state.audits.length;
    const protocolId = `FAU-EPGD-${new Date().getFullYear()}-${String(nextNum).padStart(4, '0')}`;

    const curUser = window.FlyAuAuth ? window.FlyAuAuth.getCurrentUser() : null;
    let completedIso = new Date().toISOString();
    if (d.auditDate && d.auditTime) {
      const parsedDt = new Date(`${d.auditDate}T${d.auditTime}:00`);
      if (!Number.isNaN(parsedDt.getTime())) completedIso = parsedDt.toISOString();
    } else if (d.auditDate) {
      const parsedDt = new Date(`${d.auditDate}T12:00:00`);
      if (!Number.isNaN(parsedDt.getTime())) completedIso = parsedDt.toISOString();
    }
    const completedAudit = {
      id: protocolId,
      templateId: tpl.id,
      templateName: tpl.name,
      is5S: !!tpl.is5S,
      auditType: tpl.auditType || d.auditType || (tpl.is5S ? 'lean5s' : 'ops'),
      deptId: d.deptId || inferDeptIdFromAuditOrCapa({ auditType: tpl.auditType || d.auditType, auditorDepartment: d.auditorDepartment, templateName: tpl.name }),
      zoneId: d.zoneId,
      location: d.location.trim(),
      flightReg: d.flightReg.trim(),
      auditor: d.auditor.trim(),
      auditorDepartment: d.auditorDepartment || (curUser && curUser.department) || 'Operacje Terminalowe',
      auditorRole: d.auditorRole || (curUser && curUser.role) || 'Audytor',
      receiver: d.receiver.trim(),
      executiveNote: d.executiveNote.trim(),
      completedAt: completedIso,
      score: prog.score,
      counts: { ok: prog.ok, fail: prog.fail, na: prog.na },
      items: d.items.map((it) => ({
        id: it.id,
        category: it.category,
        text: it.text,
        status: it.status,
        note: it.note.trim(),
        remediation: it.remediation.trim(),
        priority: it.priority || 'high',
        photos: [...it.photos]
      })),
      auditorSignature: studio.sigAuditor.toDataURL(),
      receiverSignature: studio.sigReceiver.toDataURL()
    };

    state.audits.unshift(completedAudit);

    if (d.scheduleId) {
      const sched = state.scheduled.find((s) => s.id === d.scheduleId);
      if (sched) sched.status = 'completed';
    }

    // Create concrete CAPA tasks for every failed item (with Proof-of-Fix Before Photo)
    const failedItems = completedAudit.items.filter((it) => it.status === 'fail');
    const itemWeight = Math.max(4, Math.min(20, Math.round(100 / Math.max(1, completedAudit.items.length))));
    failedItems.forEach((failIt, idx) => {
      const daysToAdd = failIt.priority === 'critical' ? 0 : failIt.priority === 'high' ? 1 : 3;
      const newCapaId = `CAPA-GDN-${String(105 + state.capa.length + idx).padStart(3, '0')}`;
      state.capa.unshift({
        id: newCapaId,
        zoneId: completedAudit.zoneId,
        deptId: completedAudit.deptId || inferDeptIdFromAuditOrCapa(completedAudit),
        weightPct: itemWeight,
        category: failIt.category || 'OPS',
        priority: failIt.priority || 'high',
        title: failIt.note || `Niezgodność: ${failIt.text}`,
        remediation: failIt.remediation || 'Usunąć niezgodność zgodnie ze standardem operacyjnym strefy.',
        owner: completedAudit.receiver,
        location: completedAudit.location,
        dueDate: toISODateLocal(new Date(Date.now() + daysToAdd * 86400000)),
        auditRef: completedAudit.id,
        status: 'open',
        beforePhoto: (failIt.photos && failIt.photos[0]) || '',
        afterPhoto: ''
      });
    });

    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch (e) {}
    saveState();
    closeAuditStudio(true);
    navigate('zone', { zoneId: completedAudit.zoneId });

    // IMMEDIATELY OPEN DUAL REPORTS CENTER (BOARD + AREA MANAGER)
    openDualReportsCenter(completedAudit.id, failedItems.length > 0 ? 'manager' : 'board');
    showToast(`Audyt ${completedAudit.id} zakończony — wygenerowano Raport dla Zarządu oraz Raport dla Kierownika!`);
  }

  // ============================================================================
  // LIVE WEBRTC CAMERA MODAL
  // ============================================================================
  async function openLiveCameraModal(itemIndex) {
    cameraSession.targetItemIndex = itemIndex;
    const modal = document.getElementById('camera-modal');
    const video = document.getElementById('camera-video');
    const fallbackMsg = document.getElementById('camera-fallback-msg');
    const shutterBtn = document.getElementById('capture-shutter-btn');

    if (!modal || !video) return;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    fallbackMsg?.classList.add('hidden');
    video.classList.remove('hidden');
    if (shutterBtn) shutterBtn.disabled = false;

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Brak WebRTC');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      cameraSession.stream = stream;
      video.srcObject = stream;
    } catch (err) {
      video.classList.add('hidden');
      fallbackMsg?.classList.remove('hidden');
      if (shutterBtn) shutterBtn.disabled = true;
    }
  }

  function stopCameraStream() {
    if (cameraSession.stream) {
      cameraSession.stream.getTracks().forEach((t) => t.stop());
      cameraSession.stream = null;
    }
    const video = document.getElementById('camera-video');
    if (video) video.srcObject = null;
    const modal = document.getElementById('camera-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  function bindCameraModal() {
    document.getElementById('close-camera-btn')?.addEventListener('click', stopCameraStream);
    document.getElementById('cancel-camera-btn')?.addEventListener('click', stopCameraStream);

    document.getElementById('capture-shutter-btn')?.addEventListener('click', () => {
      const video = document.getElementById('camera-video');
      const idx = cameraSession.targetItemIndex;
      if (!video || !studio.draft || idx === null || !studio.draft.items[idx]) return;

      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 800;
      canvas.height = video.videoHeight || 500;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Stamp EPGD inspection timestamp bar
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(0, canvas.height - 36, canvas.width, 36);
      ctx.fillStyle = '#9AD4F5';
      ctx.font = 'bold 13px "JetBrains Mono", monospace';
      ctx.fillText(`FLYAU EPGD • ${studio.draft.location || 'INSPEKCJA'} • ${new Date().toLocaleString('pl-PL')}`, 14, canvas.height - 13);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      studio.draft.items[idx].photos.push(dataUrl);
      stopCameraStream();
      renderAuditStudio();
      showToast('Zarejestrowano zdjęcie z kamery.');
    });

    document.getElementById('capture-simulated-btn')?.addEventListener('click', () => {
      const idx = cameraSession.targetItemIndex;
      if (!studio.draft || idx === null || !studio.draft.items[idx]) return;
      const it = studio.draft.items[idx];
      const sim = createSimulatedEvidencePhoto(it.note || it.text, studio.draft.location || 'EPGD', it.category);
      if (sim) {
        it.photos.push(sim);
        stopCameraStream();
        renderAuditStudio();
        showToast('Dodano zdjęcie inspekcyjne EPGD.');
      }
    });
  }

  // ============================================================================
  // DUAL REPORTS CENTER (RAPORT DLA ZARZĄDU + RAPORT DLA KIEROWNIKA OBSZARU)
  // ============================================================================
  function openDualReportsCenter(auditId, defaultTab = 'manager') {
    const audit = state.audits.find((a) => a.id === auditId);
    if (!audit) return;

    reportCenter.auditId = audit.id;
    reportCenter.activeTab = defaultTab;

    const overlay = document.getElementById('reports-overlay');
    if (!overlay) return;
    overlay.classList.remove('hidden');
    overlay.classList.add('flex');
    document.body.style.overflow = 'hidden';

    renderDualReportsCenter();
  }

  function closeDualReportsCenter() {
    const overlay = document.getElementById('reports-overlay');
    if (!overlay) return;
    overlay.classList.add('hidden');
    overlay.classList.remove('flex');
    overlay.innerHTML = '';
    document.body.style.overflow = '';
  }

  function renderDualReportsCenter() {
    const overlay = document.getElementById('reports-overlay');
    const audit = state.audits.find((a) => a.id === reportCenter.auditId);
    if (!overlay || !audit) return;

    const zone = getZone(audit.zoneId);
    const previewHtml =
      reportCenter.activeTab === 'board'
        ? window.FlyAuPDF.buildBoardReportHTML(audit, zone, state.audits)
        : window.FlyAuPDF.buildManagerReportHTML(audit, zone, state.audits);

    overlay.innerHTML = `
      <div class="chrome-modal report-modal-shell max-w-5xl w-full mx-auto my-auto overflow-hidden animate-view flex flex-col max-h-[93vh]">
        <!-- Top Frosted Glass Command Bar -->
        <div class="no-print aero-glass-bar text-fly-ink px-6 py-4 flex flex-wrap items-center justify-between gap-4 shrink-0 rounded-t-[22px]">
          <div>
            <span class="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-[#0284C7] block">
              CENTRUM RAPORTOWANIA POAUDYTOWEGO • ${escapeHtml(audit.id)}
            </span>
            <h3 class="text-base sm:text-lg font-extrabold text-fly-ink">Gotowe raporty: dla Zarządu Portu oraz dla Kierownika Obszaru</h3>
          </div>

          <div class="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              id="print-report-btn"
              class="btn-action-outline px-3.5 py-2 rounded-xl text-xs"
            >
              🖨 Drukuj One-Pager
            </button>
            <button
              type="button"
              data-action="download-board-pdf"
              data-audit-id="${audit.id}"
              class="btn-executive-dark px-4 py-2 rounded-xl text-xs"
            >
              ⬇ Pobierz PDF dla Zarządu
            </button>
            <button
              type="button"
              data-action="download-manager-pdf"
              data-audit-id="${audit.id}"
              class="btn-led-primary px-4 py-2 rounded-xl text-xs"
            >
              ⬇ Pobierz PDF dla Kierownika
            </button>
            <button
              type="button"
              id="close-reports-center-btn"
              class="btn-action-outline px-3 py-2 rounded-xl text-xs"
              title="Zamknij"
            >
              ✕
            </button>
          </div>
        </div>

        <!-- Audience Tabs -->
        <div class="no-print bg-white/90 border-b border-[#DBEAFE] px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div class="aero-tab-track">
            <button
              type="button"
              data-report-tab="board"
              class="aero-tab px-4 py-2 text-xs ${reportCenter.activeTab === 'board' ? 'active' : ''}"
            >
              🏛 1. Raport dla Zarządu (One-Pager A4)
            </button>
            <button
              type="button"
              data-report-tab="manager"
              class="aero-tab px-4 py-2 text-xs ${reportCenter.activeTab === 'manager' ? 'active' : ''}"
            >
              🛠 2. Raport dla Kierownika Obszaru (Zdjęcia + Co i jak poprawić)
            </button>
          </div>

          <span class="text-xs text-fly-muted">
            Adresat operacyjny: <strong class="text-fly-ink">${escapeHtml(audit.receiver)}</strong>
          </span>
        </div>

        <!-- A4 Document Sheet Preview -->
        <div class="report-preview-scroller flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center items-start bg-[#F0F9FF]/60">
          <div class="report-sheet-frame bg-white shadow-xl rounded-2xl border border-[#DBEAFE] overflow-x-auto max-w-full shrink-0">
            ${previewHtml}
          </div>
        </div>
      </div>
    `;

    document.getElementById('close-reports-center-btn')?.addEventListener('click', closeDualReportsCenter);
    document.getElementById('print-report-btn')?.addEventListener('click', () => window.print());
    overlay.querySelectorAll('[data-report-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        reportCenter.activeTab = btn.getAttribute('data-report-tab');
        renderDualReportsCenter();
      });
    });
  }

  // ============================================================================
  // TEMPLATE & ZONE BUILDER ("SZABLONY I STREFY — EDYTOR")
  // ============================================================================
  const CATEGORY_OPTIONS = ['S1 — Seiri', 'S2 — Seiton', 'S3 — Seiso', 'S4 — Seiketsu', 'S5 — Shitsuke', 'OPS', 'BHP', 'FOD', 'AVSEC'];

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function emptyZone() {
    return { id: '', name: '', shortName: '', code: '', subtitle: '', defaultManager: '', description: '', onTimeRate: 95 };
  }

  function selectTemplateForEditing(tplId) {
    const tpl = TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    builderState.selectedTemplateId = tpl.id;
    builderState.draft = JSON.parse(JSON.stringify(tpl));
  }

  function createNewTemplate(zoneId, from5S) {
    const zone = getZone(zoneId);
    const base5S = TEMPLATES.find((t) => t.id === 'tpl-5s-lean-kissfly') || getDefaultTemplates()[0];
    builderState.selectedTemplateId = null;
    builderState.draft = {
      id: uid('tpl'),
      zoneId: zone.id,
      quickCard: false,
      is5S: !!from5S,
      auditType: from5S ? 'lean5s' : 'ops',
      code: from5S ? `5S-${(zone.code || 'NEW').slice(0, 8)}` : `CHK-${(zone.code || 'NEW').slice(0, 8)}`,
      name: from5S ? `Audyt 5S LEAN — ${zone.name}` : `Nowy audyt — ${zone.name}`,
      shortDesc: from5S ? 'Audyt Lean Management 5S: Seiri, Seiton, Seiso, Seiketsu, Shitsuke.' : 'Opis zakresu kontroli.',
      durationMin: from5S ? 20 : 10,
      defaultLocation: zone.name,
      items: from5S
        ? base5S.items.map((it) => ({ id: uid('q'), category: it.category, text: it.text }))
        : [{ id: uid('q'), category: 'OPS', text: '' }]
    };
  }

  function syncDraftFromDom(container) {
    const d = builderState.draft;
    if (!d) return;
    const v = (id) => container.querySelector(`#${id}`);
    if (v('tb-name')) d.name = v('tb-name').value;
    if (v('tb-code')) d.code = v('tb-code').value;
    if (v('tb-zone')) d.zoneId = v('tb-zone').value;
    if (v('tb-audit-type')) d.auditType = v('tb-audit-type').value;
    if (v('tb-desc')) d.shortDesc = v('tb-desc').value;
    if (v('tb-duration')) d.durationMin = Number(v('tb-duration').value) || 10;
    if (v('tb-location')) d.defaultLocation = v('tb-location').value;
    if (v('tb-quick')) d.quickCard = v('tb-quick').checked;
    if (v('tb-5s')) d.is5S = v('tb-5s').checked;
    container.querySelectorAll('[data-q-text]').forEach((ta) => {
      const i = Number(ta.getAttribute('data-q-text'));
      if (d.items[i]) d.items[i].text = ta.value;
    });
    container.querySelectorAll('[data-q-cat]').forEach((inp) => {
      const i = Number(inp.getAttribute('data-q-cat'));
      if (d.items[i]) d.items[i].category = inp.value;
    });
  }

  function renderBuilderView(container) {
    if (!builderState.draft && TEMPLATES.length > 0) {
      selectTemplateForEditing(TEMPLATES[0].id);
    }
    const d = builderState.draft;
    const zf = builderState.zoneForm;

    const zonesHtml = ZONES.map((z) => {
      const tpls = TEMPLATES.filter((t) => t.zoneId === z.id);
      return `
        <div class="aero-tile overflow-hidden">
          <div class="px-4 py-3 bg-[#F8FAFC] border-b border-[#DBEAFE] flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="text-fly-hover">${z.icon || DEFAULT_ICON}</span>
                <span class="text-sm font-extrabold text-fly-ink truncate">${escapeHtml(z.name)}</span>
              </div>
              <span class="text-[10px] font-mono font-bold text-fly-muted">${escapeHtml(z.code || '')}</span>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-b-edit-zone="${z.id}" class="btn-action-outline px-2 py-1 rounded-lg text-[10px]" title="Edytuj strefę">✎</button>
              <button type="button" data-b-del-zone="${z.id}" class="px-2 py-1 rounded-lg text-[10px] font-bold border-[1.5px] border-red-300 text-red-700 bg-white hover:bg-red-50 cursor-pointer" title="Usuń strefę">🗑</button>
            </div>
          </div>
          <div class="p-2 space-y-1">
            ${
              tpls.length === 0
                ? `<p class="text-[11px] text-fly-muted px-2 py-1">Brak szablonów</p>`
                : tpls
                    .map(
                      (t) => `
                  <button type="button" data-b-select-tpl="${t.id}" class="w-full text-left px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                    d && builderState.selectedTemplateId === t.id
                      ? 'bg-[#E0F2FE] border-[#7CC4EE] text-fly-ink shadow-sm'
                      : 'bg-white border-transparent hover:border-sky-300 text-slate-700'
                  }">
                    ${t.is5S ? '<span class="text-[9px] font-mono px-1.5 py-0.5 rounded bg-fly-ink text-[#9AD4F5] mr-1">5S</span>' : ''}${escapeHtml(t.name)}
                    <span class="block text-[10px] font-mono text-fly-muted font-semibold">${t.items.length} pytań</span>
                  </button>
                `
                    )
                    .join('')
            }
            <div class="grid grid-cols-2 gap-1 pt-1">
              <button type="button" data-b-new-tpl="${z.id}" class="btn-action-outline px-2 py-1.5 rounded-lg text-[10px]">+ Pusty szablon</button>
              <button type="button" data-b-new-5s="${z.id}" class="btn-led-primary px-2 py-1.5 rounded-lg text-[10px]">+ Szablon 5S LEAN</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const zoneFormHtml = zf
      ? `
        <section class="exec-card p-6 border-2 border-[#38BDF8] space-y-4">
          <h3 class="text-base font-extrabold text-fly-ink">${zf.mode === 'new' ? '➕ Nowa strefa lotniska' : '✎ Edycja strefy'}</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label class="block text-[11px] font-bold uppercase text-fly-muted mb-1">Nazwa strefy *</label>
              <input id="zf-name" value="${escapeHtml(zf.data.name)}" placeholder="np. Parking P1 / Kontrola Bezpieczeństwa" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-fly-sky" /></div>
            <div><label class="block text-[11px] font-bold uppercase text-fly-muted mb-1">Nazwa skrócona</label>
              <input id="zf-short" value="${escapeHtml(zf.data.shortName)}" placeholder="np. Parking P1" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-fly-sky" /></div>
            <div><label class="block text-[11px] font-bold uppercase text-fly-muted mb-1">Kod strefy</label>
              <input id="zf-code" value="${escapeHtml(zf.data.code)}" placeholder="np. PARK-P1" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-fly-sky" /></div>
            <div><label class="block text-[11px] font-bold uppercase text-fly-muted mb-1">Podtytuł</label>
              <input id="zf-sub" value="${escapeHtml(zf.data.subtitle)}" placeholder="np. Landside & Parking" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-fly-sky" /></div>
            <div class="sm:col-span-2"><label class="block text-[11px] font-bold uppercase text-fly-muted mb-1">Kierownik obszaru (adresat raportów)</label>
              <input id="zf-mgr" value="${escapeHtml(zf.data.defaultManager)}" placeholder="np. J. Kowalska — Kierownik Parkingów" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-fly-sky" /></div>
            <div class="sm:col-span-2"><label class="block text-[11px] font-bold uppercase text-fly-muted mb-1">Opis strefy</label>
              <textarea id="zf-desc" rows="2" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-fly-sky">${escapeHtml(zf.data.description)}</textarea></div>
          </div>
          <div class="flex justify-end gap-2">
            <button type="button" id="zf-cancel" class="btn-action-outline px-4 py-2 rounded-xl text-xs">Anuluj</button>
            <button type="button" id="zf-save" class="btn-led-primary px-5 py-2 rounded-xl text-xs">💾 Zapisz strefę</button>
          </div>
        </section>
      `
      : '';

    const editorHtml = d
      ? `
        <section class="exec-card p-6 sm:p-7 space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-fly-line">
            <div>
              <span class="text-[10px] font-mono font-extrabold uppercase tracking-widest text-fly-hover">${builderState.selectedTemplateId ? 'Edycja szablonu' : 'Nowy szablon (niezapisany)'}</span>
              <h3 class="text-lg font-extrabold text-fly-ink">${escapeHtml(d.name || 'Bez nazwy')}</h3>
            </div>
            <div class="flex flex-wrap gap-2">
              ${builderState.selectedTemplateId ? `<button type="button" id="tb-duplicate" class="btn-action-outline px-3 py-2 rounded-xl text-xs">⧉ Duplikuj</button>` : ''}
              ${builderState.selectedTemplateId ? `<button type="button" id="tb-delete" class="px-3 py-2 rounded-xl text-xs font-bold border-[1.5px] border-red-300 text-red-700 bg-white hover:bg-red-50 cursor-pointer">🗑 Usuń szablon</button>` : ''}
              <button type="button" id="tb-save" class="btn-led-primary px-5 py-2 rounded-xl text-xs">💾 Zapisz szablon</button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="sm:col-span-2"><label class="block text-[11px] font-bold uppercase text-fly-muted mb-1">Nazwa szablonu *</label>
              <input id="tb-name" value="${escapeHtml(d.name)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-fly-sky" /></div>
            <div><label class="block text-[11px] font-bold uppercase text-fly-muted mb-1">Strefa</label>
              <select id="tb-zone" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-fly-sky">
                ${ZONES.map((z) => `<option value="${z.id}" ${z.id === d.zoneId ? 'selected' : ''}>${escapeHtml(z.name)}</option>`).join('')}
              </select></div>
            <div><label class="block text-[11px] font-bold uppercase text-fly-muted mb-1">Kod szablonu</label>
              <input id="tb-code" value="${escapeHtml(d.code)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-fly-sky" /></div>
            <div><label class="block text-[11px] font-bold uppercase text-fly-muted mb-1">Typ audytu</label>
              <select id="tb-audit-type" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-fly-sky">
                ${(AUDIT_TYPES || []).map((at) => `<option value="${at.id}" ${(d.auditType || (d.is5S ? 'lean5s' : 'ops')) === at.id ? 'selected' : ''}>${escapeHtml(at.label)}</option>`).join('')}
              </select></div>
            <div class="sm:col-span-2"><label class="block text-[11px] font-bold uppercase text-fly-muted mb-1">Krótki opis</label>
              <input id="tb-desc" value="${escapeHtml(d.shortDesc)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-fly-sky" /></div>
            <div><label class="block text-[11px] font-bold uppercase text-fly-muted mb-1">Domyślna lokalizacja</label>
              <input id="tb-location" value="${escapeHtml(d.defaultLocation)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-fly-sky" /></div>
            <div><label class="block text-[11px] font-bold uppercase text-fly-muted mb-1">Czas trwania (min)</label>
              <input id="tb-duration" type="number" min="1" value="${Number(d.durationMin) || 10}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-fly-sky" /></div>
            <label class="flex items-center gap-2.5 text-sm font-semibold text-fly-ink cursor-pointer">
              <input id="tb-quick" type="checkbox" ${d.quickCard ? 'checked' : ''} class="w-4 h-4 accent-sky-600" /> Pokaż jako kartę na ekranie Start
            </label>
            <label class="flex items-center gap-2.5 text-sm font-semibold text-fly-ink cursor-pointer">
              <input id="tb-5s" type="checkbox" ${d.is5S ? 'checked' : ''} class="w-4 h-4 accent-sky-600" /> Szablon 5S LEAN (Approved / Review, filary S1–S5)
            </label>
          </div>

          <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h4 class="text-sm font-extrabold text-fly-ink">Pytania kontrolne (${d.items.length})</h4>
              <div class="flex flex-wrap gap-1.5">
                ${
                  d.is5S
                    ? FIVE_S_PILLARS.map((p) => `<button type="button" data-q-add="${p.code}" class="btn-action-outline px-2.5 py-1.5 rounded-lg text-[11px]">+ ${p.short}</button>`).join('')
                    : ''
                }
                <button type="button" data-q-add="${d.is5S ? 'S1 — Seiri' : 'OPS'}" class="btn-led-primary px-3 py-1.5 rounded-lg text-[11px]">+ Dodaj pytanie</button>
              </div>
            </div>

            <datalist id="category-datalist">${CATEGORY_OPTIONS.map((c) => `<option value="${c}"></option>`).join('')}</datalist>

            <div class="space-y-2.5">
              ${d.items
                .map((q, i) => {
                  const p = getPillarForCategory(q.category);
                  const prevP = i > 0 ? getPillarForCategory(d.items[i - 1].category) : null;
                  const header =
                    d.is5S && p && (!prevP || prevP.short !== p.short)
                      ? `<div class="pillar-badge-led rounded-xl px-4 py-2 mt-3 text-xs font-extrabold">${escapeHtml(p.code)} — ${escapeHtml(p.title.split('— ')[1] || p.title)}</div>`
                      : '';
                  return `
                    ${header}
                    <div class="aero-tile-subtle flex items-start gap-2.5 p-3">
                      <span class="font-mono text-xs font-extrabold text-fly-muted pt-2.5 w-7 shrink-0">${String(i + 1).padStart(2, '0')}</span>
                      <div class="flex-1 grid grid-cols-1 md:grid-cols-12 gap-2">
                        <input data-q-cat="${i}" list="category-datalist" value="${escapeHtml(q.category)}" placeholder="Kategoria" class="md:col-span-3 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-fly-sky" />
                        <textarea data-q-text="${i}" rows="2" placeholder="Wpisz treść pytania kontrolnego..." class="md:col-span-9 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-fly-sky">${escapeHtml(q.text)}</textarea>
                      </div>
                      <div class="flex flex-col gap-1 shrink-0">
                        <button type="button" data-q-up="${i}" ${i === 0 ? 'disabled' : ''} class="btn-action-outline w-8 h-7 rounded-lg text-xs disabled:opacity-30" title="W górę">↑</button>
                        <button type="button" data-q-down="${i}" ${i === d.items.length - 1 ? 'disabled' : ''} class="btn-action-outline w-8 h-7 rounded-lg text-xs disabled:opacity-30" title="W dół">↓</button>
                        <button type="button" data-q-del="${i}" class="w-8 h-7 rounded-lg text-xs font-bold border-[1.5px] border-red-300 text-red-700 bg-white hover:bg-red-50 cursor-pointer" title="Usuń pytanie">🗑</button>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        </section>
      `
      : `<section class="exec-card p-10 text-center text-sm text-fly-muted">Wybierz szablon z listy lub utwórz nowy.</section>`;

    container.innerHTML = `
      <div class="animate-view space-y-7">
        <section class="exec-card p-7 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div class="space-y-1.5">
            <span class="text-[11px] font-mono uppercase tracking-[0.16em] text-fly-hover font-bold">Konfiguracja Systemu</span>
            <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-fly-ink">Szablony audytów i strefy</h1>
            <p class="text-sm text-fly-muted">Edytuj, dodawaj i usuwaj pytania, twórz nowe szablony (także 5S LEAN) oraz nowe strefy lotniska.</p>
          </div>
          <button type="button" id="b-new-zone" class="btn-led-primary px-5 py-3 rounded-xl text-sm">+ Nowa strefa lotniska</button>
        </section>

        ${zoneFormHtml}

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside class="lg:col-span-4 space-y-3">${zonesHtml}</aside>
          <div class="lg:col-span-8">${editorHtml}</div>
        </div>
      </div>
    `;

    bindBuilderEvents(container);
  }

  function bindBuilderEvents(container) {
    const rerender = () => renderBuilderView(container);
    const d = builderState.draft;

    // Zone form
    container.querySelector('#b-new-zone')?.addEventListener('click', () => {
      syncDraftFromDom(container);
      builderState.zoneForm = { mode: 'new', data: emptyZone() };
      rerender();
    });
    container.querySelectorAll('[data-b-edit-zone]').forEach((btn) =>
      btn.addEventListener('click', () => {
        syncDraftFromDom(container);
        const z = ZONES.find((x) => x.id === btn.getAttribute('data-b-edit-zone'));
        if (z) builderState.zoneForm = { mode: 'edit', data: { ...z } };
        rerender();
      })
    );
    container.querySelector('#zf-cancel')?.addEventListener('click', () => {
      builderState.zoneForm = null;
      rerender();
    });
    container.querySelector('#zf-save')?.addEventListener('click', () => {
      const zf = builderState.zoneForm;
      const name = container.querySelector('#zf-name').value.trim();
      if (!name) {
        showToast('Podaj nazwę strefy.', 'error');
        return;
      }
      const data = {
        ...zf.data,
        name,
        shortName: container.querySelector('#zf-short').value.trim() || name,
        code: container.querySelector('#zf-code').value.trim().toUpperCase() || name.slice(0, 8).toUpperCase().replace(/\s+/g, '-'),
        subtitle: container.querySelector('#zf-sub').value.trim(),
        defaultManager: container.querySelector('#zf-mgr').value.trim() || 'Kierownik Obszaru',
        description: container.querySelector('#zf-desc').value.trim()
      };
      if (zf.mode === 'new') {
        data.id = uid('zone');
        data.icon = DEFAULT_ICON;
        data.onTimeRate = 95;
        ZONES.push(data);
        compareState.selectedZones.push(data.id);
        showToast(`Dodano strefę „${data.name}”. Utwórz dla niej szablon audytu.`);
      } else {
        const idx = ZONES.findIndex((z) => z.id === data.id);
        if (idx >= 0) ZONES[idx] = { ...ZONES[idx], ...data };
        showToast('Zapisano zmiany strefy.');
      }
      builderState.zoneForm = null;
      saveState();
      renderSidebar();
      rerender();
    });
    container.querySelectorAll('[data-b-del-zone]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const zId = btn.getAttribute('data-b-del-zone');
        const z = ZONES.find((x) => x.id === zId);
        if (!z) return;
        if (ZONES.length <= 1) {
          showToast('Musi pozostać co najmniej jedna strefa.', 'error');
          return;
        }
        if (!window.confirm(`Usunąć strefę „${z.name}” wraz z jej szablonami i zaplanowanymi audytami? (Historia protokołów zostanie zachowana)`)) return;
        ZONES.splice(ZONES.findIndex((x) => x.id === zId), 1);
        for (let i = TEMPLATES.length - 1; i >= 0; i--) if (TEMPLATES[i].zoneId === zId) TEMPLATES.splice(i, 1);
        state.scheduled = state.scheduled.filter((s) => s.zoneId !== zId);
        if (builderState.draft && builderState.draft.zoneId === zId) builderState.draft = null;
        builderState.selectedTemplateId = builderState.draft ? builderState.selectedTemplateId : null;
        saveState();
        renderSidebar();
        rerender();
        showToast('Strefa została usunięta.');
      })
    );

    // Template selection / creation
    container.querySelectorAll('[data-b-select-tpl]').forEach((btn) =>
      btn.addEventListener('click', () => {
        selectTemplateForEditing(btn.getAttribute('data-b-select-tpl'));
        rerender();
      })
    );
    container.querySelectorAll('[data-b-new-tpl]').forEach((btn) =>
      btn.addEventListener('click', () => {
        createNewTemplate(btn.getAttribute('data-b-new-tpl'), false);
        rerender();
      })
    );
    container.querySelectorAll('[data-b-new-5s]').forEach((btn) =>
      btn.addEventListener('click', () => {
        createNewTemplate(btn.getAttribute('data-b-new-5s'), true);
        rerender();
        showToast('Utworzono szablon 5S LEAN z 25 wzorcowymi pytaniami — dostosuj je i zapisz.');
      })
    );

    if (!d) return;

    // Live checkbox toggle for 5S (re-render to show pillar buttons)
    container.querySelector('#tb-5s')?.addEventListener('change', () => {
      syncDraftFromDom(container);
      rerender();
    });

    // Questions CRUD
    container.querySelectorAll('[data-q-add]').forEach((btn) =>
      btn.addEventListener('click', () => {
        syncDraftFromDom(container);
        const cat = btn.getAttribute('data-q-add');
        const newQ = { id: uid('q'), category: cat, text: '' };
        // insert after last question of same pillar/category
        let insertAt = d.items.length;
        for (let i = d.items.length - 1; i >= 0; i--) {
          if (d.items[i].category === cat) {
            insertAt = i + 1;
            break;
          }
        }
        d.items.splice(insertAt, 0, newQ);
        rerender();
        setTimeout(() => container.querySelector(`[data-q-text="${insertAt}"]`)?.focus(), 30);
      })
    );
    container.querySelectorAll('[data-q-del]').forEach((btn) =>
      btn.addEventListener('click', () => {
        syncDraftFromDom(container);
        d.items.splice(Number(btn.getAttribute('data-q-del')), 1);
        rerender();
      })
    );
    container.querySelectorAll('[data-q-up]').forEach((btn) =>
      btn.addEventListener('click', () => {
        syncDraftFromDom(container);
        const i = Number(btn.getAttribute('data-q-up'));
        if (i > 0) [d.items[i - 1], d.items[i]] = [d.items[i], d.items[i - 1]];
        rerender();
      })
    );
    container.querySelectorAll('[data-q-down]').forEach((btn) =>
      btn.addEventListener('click', () => {
        syncDraftFromDom(container);
        const i = Number(btn.getAttribute('data-q-down'));
        if (i < d.items.length - 1) [d.items[i + 1], d.items[i]] = [d.items[i], d.items[i + 1]];
        rerender();
      })
    );

    // Save / Duplicate / Delete template
    container.querySelector('#tb-save')?.addEventListener('click', () => {
      syncDraftFromDom(container);
      d.items = d.items.filter((q) => q.text.trim());
      if (!d.name.trim()) {
        showToast('Podaj nazwę szablonu.', 'error');
        return;
      }
      if (d.items.length === 0) {
        showToast('Szablon musi zawierać co najmniej jedno pytanie.', 'error');
        rerender();
        return;
      }
      d.items.forEach((q) => {
        q.category = (q.category || 'OPS').trim();
        q.text = q.text.trim();
      });
      const idx = TEMPLATES.findIndex((t) => t.id === d.id);
      const copy = JSON.parse(JSON.stringify(d));
      if (idx >= 0) TEMPLATES[idx] = copy;
      else TEMPLATES.push(copy);
      builderState.selectedTemplateId = d.id;
      state.scheduled.forEach((s) => {
        if (s.templateId === d.id) {
          s.templateName = d.name;
          s.zoneId = d.zoneId;
        }
      });
      saveState();
      rerender();
      showToast(`Zapisano szablon „${d.name}” (${d.items.length} pytań).`);
    });

    container.querySelector('#tb-duplicate')?.addEventListener('click', () => {
      syncDraftFromDom(container);
      const copy = JSON.parse(JSON.stringify(d));
      copy.id = uid('tpl');
      copy.name = `${d.name} (kopia)`;
      copy.items.forEach((q) => (q.id = uid('q')));
      builderState.selectedTemplateId = null;
      builderState.draft = copy;
      rerender();
      showToast('Utworzono kopię — zmień nazwę i zapisz.');
    });

    container.querySelector('#tb-delete')?.addEventListener('click', () => {
      if (!window.confirm(`Usunąć szablon „${d.name}”? Zakończone protokoły pozostaną w historii.`)) return;
      const idx = TEMPLATES.findIndex((t) => t.id === d.id);
      if (idx >= 0) TEMPLATES.splice(idx, 1);
      state.scheduled = state.scheduled.filter((s) => s.templateId !== d.id || s.status !== 'planned');
      builderState.draft = null;
      builderState.selectedTemplateId = null;
      saveState();
      renderSidebar();
      rerender();
      showToast('Szablon został usunięty.');
    });
  }

  // ---------- MOBILE DRAWER ----------
  function openMobileSidebar() {
    document.getElementById('sidebar')?.classList.remove('-translate-x-full');
    document.getElementById('sidebar-backdrop')?.classList.remove('hidden');
  }

  function closeMobileSidebar() {
    document.getElementById('sidebar')?.classList.add('-translate-x-full');
    document.getElementById('sidebar-backdrop')?.classList.add('hidden');
  }

  // ---------- GLOBAL DELEGATION ----------
  function bindGlobalDelegation() {
    document.getElementById('mobile-menu-btn')?.addEventListener('click', openMobileSidebar);
    document.getElementById('sidebar-backdrop')?.addEventListener('click', closeMobileSidebar);

    document.getElementById('reset-demo-btn')?.addEventListener('click', () => {
      if (window.confirm('Przywrócić domyślne dane demonstracyjne Portu Lotniczego Gdańsk (EPGD)?')) {
        state = buildSeedData();
        ZONES = state.zones;
        TEMPLATES = state.templates;
        compareState.selectedZones = ZONES.map((z) => z.id);
        builderState = { selectedTemplateId: null, draft: null, zoneForm: null };
        saveState();
        renderSidebar();
        navigate('start');
        showToast('Przywrócono pełne dane demonstracyjne EPGD.');
      }
    });

    document.addEventListener('click', async (e) => {
      const groupBtn = e.target.closest('[data-sidebar-group]');
      if (groupBtn) {
        e.preventDefault();
        const key = groupBtn.getAttribute('data-sidebar-group');
        if (key && Object.prototype.hasOwnProperty.call(sidebarAccordionState, key)) {
          sidebarAccordionState[key] = !sidebarAccordionState[key];
          applySidebarAccordionState();
          if (!sidebarAccordionState[key]) groupBtn.blur();
        }
        return;
      }

      const navBtn = e.target.closest('[data-nav]');
      if (navBtn) {
        const target = navBtn.getAttribute('data-nav');
        const zoneId = navBtn.getAttribute('data-zone');
        const deptId = navBtn.getAttribute('data-dept');
        navigate(target, { zoneId, deptId });
        return;
      }

      const actionBtn = e.target.closest('[data-action]');
      if (!actionBtn) return;
      const action = actionBtn.getAttribute('data-action');

      if (action === 'start-new-audit') {
        openNewAuditPickerModal({});
      } else if (action === 'launch-template') {
        openNewAuditPickerModal({ templateId: actionBtn.getAttribute('data-template-id') });
      } else if (action === 'start-zone-audit') {
        openNewAuditPickerModal({ zoneId: actionBtn.getAttribute('data-zone-id') });
      } else if (action === 'launch-scheduled') {
        openAuditStudio({ scheduleId: actionBtn.getAttribute('data-schedule-id') });
      } else if (action === 'open-schedule-modal') {
        const prefillDate = actionBtn.getAttribute('data-prefill-date') || null;
        openScheduleModal(prefillDate, currentRoute.view === 'zone' ? currentRoute.zoneId : null);
      } else if (action === 'delete-scheduled') {
        const scheduleId = actionBtn.getAttribute('data-schedule-id');
        state.scheduled = state.scheduled.filter((s) => s.id !== scheduleId);
        saveState();
        renderSidebar();
        renderCurrentView();
        showToast('Usunięto wpis z kalendarza.');
      } else if (action === 'close-capa') {
        const capaId = actionBtn.getAttribute('data-capa-id');
        const found = state.capa.find((c) => c.id === capaId);
        if (found) {
          found.status = 'closed';
          saveState();
          renderSidebar();
          renderCurrentView();
          showToast(`Zadanie naprawcze ${found.id} zamknięte.`);
        }
      } else if (action === 'open-telemetry-modal') {
        openTelemetryModal();
      } else if (action === 'open-reports-center') {
        openDualReportsCenter(actionBtn.getAttribute('data-audit-id'), 'board');
      } else if (action === 'download-board-pdf') {
        const audit = state.audits.find((a) => a.id === actionBtn.getAttribute('data-audit-id'));
        if (audit) {
          showToast(`Generowanie Raportu PDF dla Zarządu (${audit.id})...`, 'info');
          try {
            await window.FlyAuPDF.downloadBoardPDF(audit, getZone(audit.zoneId), state.audits);
          } catch (err) {
            console.error(err);
            showToast('Wystąpił błąd podczas eksportu PDF.', 'error');
          }
        }
      } else if (action === 'quick-new-zone') {
        builderState.zoneForm = { mode: 'new', data: emptyZone() };
        navigate('builder');
      } else if (action === 'edit-template') {
        selectTemplateForEditing(actionBtn.getAttribute('data-template-id'));
        navigate('builder');
      } else if (action === 'edit-zone-templates') {
        const zId = actionBtn.getAttribute('data-zone-id');
        const t = TEMPLATES.find((x) => x.zoneId === zId);
        if (t) selectTemplateForEditing(t.id);
        else createNewTemplate(zId, false);
        navigate('builder');
      } else if (action === 'download-manager-pdf') {
        const audit = state.audits.find((a) => a.id === actionBtn.getAttribute('data-audit-id'));
        if (audit) {
          showToast(`Generowanie Raportu PDF dla Kierownika (${audit.id})...`, 'info');
          try {
            await window.FlyAuPDF.downloadManagerPDF(audit, getZone(audit.zoneId), state.audits);
          } catch (err) {
            console.error(err);
            showToast('Wystąpił błąd podczas eksportu PDF.', 'error');
          }
        }
      }
    });

    document.getElementById('top-qr-btn')?.addEventListener('click', openQrScannerForStudio);
    document.getElementById('mob-qr-btn')?.addEventListener('click', openQrScannerForStudio);
    document.getElementById('top-voice-btn')?.addEventListener('click', openVoiceTaskCreator);
    document.getElementById('mob-voice-btn')?.addEventListener('click', openVoiceTaskCreator);
    document.getElementById('boardroom-toggle-btn')?.addEventListener('click', () => toggleBoardroomMode());

    document.getElementById('sidebar-global-search')?.addEventListener('input', (e) => {
      const val = e.target.value;
      startFilter.query = val;
      if (currentRoute.view !== 'start') {
        navigate('start');
      } else {
        renderCurrentView();
      }
      const inp = document.getElementById('sidebar-global-search');
      if (inp && document.activeElement !== inp) inp.focus();
    });

    document.getElementById('quick-detail-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'quick-detail-modal') closeQuickDetailModal();
    });

    document.getElementById('field-modal-root')?.addEventListener('click', (e) => {
      if (e.target.id === 'field-modal-root') window.FlyAuFieldTools?.closeFieldModal();
    });

    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        document.getElementById('sidebar-global-search')?.focus();
        return;
      }
      if (e.key === 'Escape') {
        hideFloatingOverlays();
        if (!document.getElementById('auth-overlay')?.classList.contains('hidden')) {
          window.FlyAuAuth?.closeAuthGate();
          return;
        }
        if (!document.getElementById('field-modal-root')?.classList.contains('hidden')) {
          window.FlyAuFieldTools?.closeFieldModal();
          return;
        }
        if (!document.getElementById('camera-modal')?.classList.contains('hidden')) {
          stopCameraStream();
          return;
        }
        if (!document.getElementById('quick-detail-modal')?.classList.contains('hidden')) {
          closeQuickDetailModal();
          return;
        }
        if (!document.getElementById('reports-overlay')?.classList.contains('hidden')) {
          closeDualReportsCenter();
          return;
        }
        closeScheduleModal();
      }
    });
  }

  // ---------- INIT ----------
  document.addEventListener('DOMContentLoaded', () => {
    bindGlobalDelegation();
    bindScheduleModal();
    bindCameraModal();
    initTelemetryBar();
    updateOfflineSyncPill();
    window.addEventListener('online', updateOfflineSyncPill);
    window.addEventListener('offline', updateOfflineSyncPill);
    renderTopAuthSlot();
    renderSidebar();
    renderCurrentView();
  });
})();
