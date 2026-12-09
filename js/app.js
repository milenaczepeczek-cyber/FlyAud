/* FlyAu — Executive SPA Controller:
   - Baby Blue Sidebar Navigation
   - Centered Executive Start Screen & Upgraded Zone / Cross-Zone Dashboards
   - Full-Screen Dedicated Audit Studio (Step-by-step + Live Camera + Remediation Notes + Signatures)
   - Immediate Dual Report Center (Board Executive Brief + Area Manager Photo Action Plan)
*/

(function () {
  const STORAGE_KEY = 'flyau_epgd_state_v3';
  const { buildSeedData, createSimulatedEvidencePhoto, FIVE_S_PILLARS, DEFAULT_ICON, getDefaultZones, getDefaultTemplates } = window.FlyAuData;

  let state = loadState();
  let ZONES = state.zones;
  let TEMPLATES = state.templates;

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
    zoneA: 'ramp',
    zoneB: 'hangar',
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

  // ---------- Persistence ----------
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.audits) && Array.isArray(parsed.scheduled) && Array.isArray(parsed.capa)) {
          if (!Array.isArray(parsed.zones) || parsed.zones.length === 0) parsed.zones = getDefaultZones();
          if (!Array.isArray(parsed.templates)) parsed.templates = getDefaultTemplates();
          return parsed;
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

  // ---------- Baby Blue Sidebar ----------
  function renderSidebar() {
    const listEl = document.getElementById('sidebar-zones-list');
    if (listEl) {
      listEl.innerHTML = ZONES.map((z) => {
        const isActive = currentRoute.view === 'zone' && currentRoute.zoneId === z.id;
        const openCount = state.capa.filter((c) => c.zoneId === z.id && c.status === 'open').length;
        return `
          <li>
            <button
              type="button"
              data-nav="zone"
              data-zone="${z.id}"
              class="nav-item ${isActive ? 'active' : ''} w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm text-left"
            >
              <span class="flex items-center gap-3 min-w-0">
                <span>${z.icon}</span>
                <span class="truncate">${escapeHtml(z.name)}</span>
              </span>
              ${
                openCount > 0
                  ? `<span class="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                      isActive ? 'bg-sky-100 text-fly-ink' : 'bg-white/60 text-slate-800'
                    }">${openCount}</span>`
                  : ''
              }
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

    const badge = document.getElementById('nav-upcoming-badge');
    if (badge) {
      const plannedCount = state.scheduled.filter((s) => s.status === 'planned').length;
      badge.textContent = plannedCount > 0 ? String(plannedCount) : '';
      badge.classList.toggle('hidden', plannedCount === 0);
    }
  }

  function navigate(view, options = {}) {
    destroyCompareCharts();
    closeMobileSidebar();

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

    if (currentRoute.view === 'start') {
      renderStartView(main);
    } else if (currentRoute.view === 'zone') {
      renderZoneView(main, currentRoute.zoneId);
    } else if (currentRoute.view === 'compare') {
      renderCompareView(main);
    } else if (currentRoute.view === 'calendar') {
      renderCalendarView(main);
    } else if (currentRoute.view === 'builder') {
      renderBuilderView(main);
    }
  }

  // ---------- VIEW 1: CENTERED EXECUTIVE START SCREEN ----------
  function renderStartView(container) {
    const now = new Date();
    const fullDatePL = now.toLocaleDateString('pl-PL', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    const capitalizedDate = fullDatePL.charAt(0).toUpperCase() + fullDatePL.slice(1);
    const quickTemplates = TEMPLATES.filter((t) => t.quickCard);

    const upcoming3 = state.scheduled
      .filter((s) => s.status === 'planned')
      .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
      .slice(0, 3);

    const allAuditsSorted = [...state.audits].sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
    const avgCompliance =
      allAuditsSorted.length > 0
        ? Math.round(allAuditsSorted.reduce((sum, a) => sum + Number(a.score || 0), 0) / allAuditsSorted.length)
        : 100;
    const totalOpenAlerts = state.capa.filter((c) => c.status === 'open').length;
    const totalPhotosAll = allAuditsSorted.reduce((sum, a) => sum + countAuditPhotos(a), 0);
    const totalPlannedCount = state.scheduled.filter((s) => s.status === 'planned').length;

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

    const ringRadius = 24;
    const ringCirc = 2 * Math.PI * ringRadius;
    const ringOffset = ringCirc - (avgCompliance / 100) * ringCirc;

    container.innerHTML = `
      <div class="animate-view space-y-9">
        <!-- CENTERED EXECUTIVE HERO SECTION -->
        <section class="exec-card px-6 sm:px-12 py-10 sm:py-12 text-center">
          <div class="max-w-2xl mx-auto flex flex-col items-center">
            <h1 class="text-5xl sm:text-6xl font-extrabold tracking-tight text-fly-ink leading-none mb-5">
              ${getGreeting()}${new Date().getHours() >= 18 || new Date().getHours() < 5 ? ' 🌙' : ' ☀️'}
            </h1>
            <button type="button" data-action="open-telemetry-modal" class="aero-tile-pill inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full text-xs font-semibold text-fly-ink mb-5">
              <span class="w-2 h-2 rounded-full bg-[#059669]"></span>
              <span class="font-mono font-semibold tracking-wider">EPGD GDAŃSK</span>
              <span class="text-slate-300">|</span>
              <span class="text-[#334155]">Status lotniska: <strong class="text-fly-ink">OPS NORMAL</strong></span>
              <span class="text-slate-300">|</span>
              <span class="font-mono text-[#334155]">${escapeHtml(capitalizedDate)}</span>
            </button>

            <p class="text-sm sm:text-base text-[#334155] max-w-xl leading-relaxed">
              Zintegrowany system inspekcji bezpieczeństwa EASA ADR. Przeprowadź kontrolę w terenie ze zdjęciami i wygeneruj dedykowane raporty dla Zarządu oraz Kierownika Obszaru.
            </p>

            <!-- LARGE CENTERPIECE LIQUID CHROME CTA BUTTON -->
            <div class="mt-8">
              <button
                type="button"
                data-action="start-new-audit"
                class="btn-hero-audit inline-flex items-center justify-center gap-5 px-12 sm:px-16 py-6 sm:py-7 rounded-3xl text-2xl sm:text-3xl font-extrabold tracking-tight cursor-pointer"
              >
                <span class="hero-plane-badge w-14 h-14 rounded-2xl flex items-center justify-center shrink-0">
                  <svg class="w-7 h-7 -rotate-45" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2 1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
                  </svg>
                </span>
                <span>Rozpocznij nowy audyt</span>
              </button>
            </div>
          </div>
        </section>

        <!-- 4 INTERACTIVE EXECUTIVE KPI CARDS (FILTER & DRILLDOWN ON CLICK) -->
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div
            role="button"
            tabindex="0"
            data-start-kpi="all"
            class="exec-card exec-card-interactive p-5 flex items-center justify-between ${startFilter.status === 'all' ? 'kpi-filter-active' : ''}"
          >
            <div>
              <p class="text-[11px] font-bold uppercase tracking-wider text-fly-muted">Zgodność EPGD</p>
              <span class="font-mono text-3xl font-semibold tracking-tight text-fly-ink mt-1.5 block">${avgCompliance}%</span>
              <span class="text-[11px] font-semibold text-[#0284C7] mt-1 block">Pokaż wszystkie →</span>
            </div>
            <div class="kpi-chrome-ring">
              <div class="kpi-chrome-ring-inner p-1">
                <svg class="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                  <circle cx="28" cy="28" r="${ringRadius}" stroke="#E0F2FE" stroke-width="5.5" fill="none" />
                  <circle cx="28" cy="28" r="${ringRadius}" class="svg-ring-progress" stroke="${avgCompliance >= 90 ? '#059669' : '#0284C7'}" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="${ringCirc}" stroke-dashoffset="${ringOffset}" fill="none" />
                </svg>
              </div>
            </div>
          </div>

          <div
            role="button"
            tabindex="0"
            data-start-kpi="alerts"
            class="exec-card exec-card-interactive p-5 ${startFilter.status === 'alerts' ? 'kpi-filter-active' : ''}"
          >
            <p class="text-[11px] font-bold uppercase tracking-wider text-fly-muted">Alerty FOD / CAPA</p>
            <div class="mt-2 flex items-baseline gap-2.5">
              <span class="font-mono text-3xl font-semibold text-fly-ink">${totalOpenAlerts}</span>
              <span class="status-alert text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md">otwarte</span>
            </div>
            <span class="text-[11px] font-semibold text-[#DC2626] mt-2 block">Filtruj audyty z uwagami →</span>
          </div>

          <div
            role="button"
            tabindex="0"
            data-start-kpi="photos"
            class="exec-card exec-card-interactive p-5 ${startFilter.status === 'photos' ? 'kpi-filter-active' : ''}"
          >
            <p class="text-[11px] font-bold uppercase tracking-wider text-fly-muted">Dowody foto i protokoły</p>
            <div class="mt-2 flex items-baseline gap-2">
              <span class="font-mono text-3xl font-semibold text-fly-ink">${totalPhotosAll}</span>
              <span class="text-xs font-mono text-fly-muted">zdjęć (${allAuditsSorted.length} aud.)</span>
            </div>
            <span class="text-[11px] font-semibold text-[#0284C7] mt-2 block">Filtruj ze zdjęciami →</span>
          </div>

          <div
            role="button"
            tabindex="0"
            data-nav="calendar"
            class="exec-card exec-card-interactive p-5"
          >
            <p class="text-[11px] font-bold uppercase tracking-wider text-fly-muted">Plan operacyjny</p>
            <div class="mt-2 flex items-baseline gap-2">
              <span class="font-mono text-3xl font-semibold text-fly-ink">${totalPlannedCount}</span>
              <span class="text-xs text-fly-muted">zaplanowanych</span>
            </div>
            <span class="text-[11px] font-semibold text-[#059669] mt-2 block">Otwórz kalendarz →</span>
          </div>
        </section>

        <!-- QUICK AUDIT TEMPLATES -->
        <section class="space-y-4">
          <div class="flex items-end justify-between px-1">
            <div>
              <span class="text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-fly-hover">Procedury Standardowe EPGD</span>
              <h2 class="text-lg font-extrabold text-fly-ink mt-0.5">Szybkie szablony audytowe</h2>
            </div>
            <button type="button" data-nav="builder" class="text-xs font-bold text-fly-hover hover:underline cursor-pointer">Zarządzaj szablonami →</button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            ${quickTemplates
              .map((tpl) => {
                const zone = getZone(tpl.zoneId);
                return `
                  <div class="exec-card exec-card-hoverable text-left p-6 flex flex-col justify-between">
                    <div>
                      <div class="flex items-center justify-between gap-2 mb-4">
                        <button type="button" data-nav="zone" data-zone="${zone.id}" title="Przejdź do strefy ${escapeHtml(zone.shortName)}" class="w-10 h-10 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-fly-ink flex items-center justify-center cursor-pointer transition-colors">
                          ${zone.icon}
                        </button>
                        <button type="button" data-action="launch-template" data-template-id="${tpl.id}" class="text-[10px] font-mono font-bold px-2.5 py-1 rounded-md bg-slate-100 hover:bg-[#E0F2FE] text-slate-700 cursor-pointer transition-colors">${escapeHtml(tpl.code)}</button>
                      </div>
                      <p class="text-[11px] font-bold uppercase tracking-wider text-fly-muted">${escapeHtml(zone.shortName)}</p>
                      <h3 class="text-base font-extrabold text-fly-ink mt-1 leading-snug">
                        ${escapeHtml(tpl.name)}
                      </h3>
                      <p class="text-xs text-fly-muted mt-2 leading-relaxed">
                        ${escapeHtml(tpl.shortDesc)}
                      </p>
                    </div>

                    <div class="mt-6 pt-3.5 border-t border-slate-100 space-y-3">
                      <div class="font-mono text-[11px] text-fly-muted">${tpl.items.length} pkt • ~${tpl.durationMin} min</div>
                      <div class="flex items-center gap-2">
                        <button
                          type="button"
                          data-action="launch-template"
                          data-template-id="${tpl.id}"
                          class="btn-led-primary flex-1 py-2.5 px-3.5 rounded-xl text-xs"
                        >
                          ✈ Uruchom
                        </button>
                        <button
                          type="button"
                          data-action="edit-template"
                          data-template-id="${tpl.id}"
                          class="btn-action-outline py-2.5 px-3 rounded-xl text-xs"
                          title="Edytuj pytania szablonu"
                        >
                          ✎ Edytuj
                        </button>
                      </div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>

        <!-- TWO OPERATIONAL COLUMNS: UPCOMING SCHEDULE & INTERACTIVE AUDIT EXPLORER -->
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-7">
          <!-- Nearest Scheduled Audits -->
          <div class="lg:col-span-5 exec-card p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between pb-4 mb-5 border-b border-fly-line">
                <div>
                  <span class="text-[10px] font-mono font-bold uppercase tracking-[0.15em] text-fly-muted">Harmonogram Zmianowy</span>
                  <h2 class="text-base sm:text-lg font-extrabold text-fly-ink mt-0.5">Najbliższe zaplanowane audyty</h2>
                </div>
                <button type="button" data-nav="calendar" class="text-xs font-bold text-fly-hover hover:underline cursor-pointer">
                  Kalendarz →
                </button>
              </div>

              <div class="space-y-3">
                ${
                  upcoming3.length === 0
                    ? `
                      <div class="py-10 text-center">
                        <p class="text-sm font-semibold text-fly-muted">Brak zaplanowanych audytów w harmonogramie.</p>
                        <button type="button" data-action="open-schedule-modal" class="mt-3 text-xs font-bold text-fly-hover hover:underline cursor-pointer">+ Zaplanuj audyt</button>
                      </div>
                    `
                    : upcoming3
                        .map((item) => {
                          const zone = getZone(item.zoneId);
                          return `
                            <div class="aero-tile p-4 flex items-center justify-between gap-4">
                              <div class="min-w-0 space-y-1">
                                <div class="flex items-center gap-2 flex-wrap">
                                  <span class="text-xs font-mono font-semibold text-fly-ink">${escapeHtml(formatHumanDate(item.date))}</span>
                                  <span class="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-[#F0F9FF] border border-[#DBEAFE] text-[#0284C7]">${escapeHtml(item.time)}</span>
                                  ${
                                    item.recurrence && item.recurrence !== 'none'
                                      ? `<span class="text-[10px] font-mono font-medium text-fly-muted">↻ Cykliczny</span>`
                                      : ''
                                  }
                                </div>
                                <h3 class="text-sm font-bold text-fly-ink truncate">${escapeHtml(item.templateName)}</h3>
                                <p class="text-xs text-[#334155] truncate">
                                  ${escapeHtml(zone.name)} • <span class="font-mono font-semibold text-fly-ink">${escapeHtml(item.location)}</span>
                                </p>
                              </div>

                              <button
                                type="button"
                                data-action="launch-scheduled"
                                data-schedule-id="${item.id}"
                                class="btn-led-primary shrink-0 px-4 py-2.5 rounded-xl text-xs"
                              >
                                ✈ Uruchom
                              </button>
                            </div>
                          `;
                        })
                        .join('')
                }
              </div>
            </div>
          </div>

          <!-- Interactive Filterable Audit & Report Registry -->
          <div id="start-audit-explorer" class="lg:col-span-7 exec-card p-6 sm:p-7 flex flex-col justify-between">
            <div class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-fly-line">
                <div>
                  <span class="text-[10px] font-mono font-bold uppercase tracking-[0.15em] text-fly-muted">Archiwum &amp; Wyszukiwarka Protokołów</span>
                  <h2 class="text-base sm:text-lg font-extrabold text-fly-ink mt-0.5">Ostatnie audyty i raporty (${filteredAudits.length}/${allAuditsSorted.length})</h2>
                </div>
                <input
                  id="start-search-input"
                  type="search"
                  value="${escapeHtml(startFilter.query)}"
                  placeholder="Szukaj samolotu, gate, nr..."
                  class="px-3 py-1.5 rounded-xl bg-white border border-[#DBEAFE] text-xs font-semibold text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky w-full sm:w-52"
                />
              </div>

              <!-- Zone & Status Filter Pills -->
              <div class="flex flex-wrap items-center gap-1.5">
                <button type="button" data-start-zone="all" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${startFilter.zoneId === 'all' ? 'bg-fly-ink text-white border-fly-ink' : 'bg-white text-fly-muted border-[#DBEAFE]'}">Wszystkie strefy</button>
                ${ZONES.map((z) => `<button type="button" data-start-zone="${z.id}" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${startFilter.zoneId === z.id ? 'bg-fly-ink text-white border-fly-ink' : 'bg-white text-fly-muted border-[#DBEAFE] hover:text-fly-ink'}">${escapeHtml(z.shortName)}</button>`).join('')}
              </div>

              <div class="space-y-3">
                ${
                  filteredAudits.length === 0
                    ? `
                      <div class="py-10 text-center aero-tile-subtle">
                        <p class="text-sm font-bold text-fly-ink">Brak wyników dla wybranego filtra.</p>
                        <button type="button" id="start-reset-filters" class="mt-2 btn-action-outline px-3 py-1.5 rounded-lg text-xs">Pokaż wszystkie audyty</button>
                      </div>
                    `
                    : filteredAudits
                        .slice(0, 4)
                        .map((audit) => {
                          const zone = getZone(audit.zoneId);
                          const photosCount = countAuditPhotos(audit);
                          const scoreBadge =
                            audit.score >= 90
                              ? 'status-ok'
                              : audit.score >= 80
                              ? 'status-warn'
                              : 'status-alert';
                          return `
                            <div data-open-audit-detail="${audit.id}" class="aero-tile row-interactive p-4 space-y-3" title="Kliknij wiersz, aby otworzyć szczegóły punktów i dodać notatkę">
                              <div class="flex items-start justify-between gap-3">
                                <div class="min-w-0">
                                  <div class="flex items-center gap-2 flex-wrap">
                                    <span class="text-[11px] font-mono font-semibold text-[#334155]">${escapeHtml(audit.id)}</span>
                                    <span class="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md ${scoreBadge}">${audit.score}%</span>
                                    ${
                                      photosCount > 0
                                        ? `<span class="text-[10px] font-mono font-medium px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#DBEAFE] text-[#334155]">📷 ${photosCount} zdj.</span>`
                                        : ''
                                    }
                                  </div>
                                  <h3 class="text-sm font-bold text-fly-ink truncate mt-1">${escapeHtml(audit.templateName)}</h3>
                                  <p class="text-xs text-[#64748B] truncate">
                                    ${escapeHtml(zone.shortName)} • <span class="font-mono">${escapeHtml(audit.location)}</span> • <span class="font-mono">${escapeHtml(formatShortDateTime(audit.completedAt))}</span>
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  data-action="open-reports-center"
                                  data-audit-id="${audit.id}"
                                  class="btn-action-outline shrink-0 px-3 py-1.5 rounded-lg text-xs"
                                >
                                  One-Pager / Raporty
                                </button>
                              </div>

                              <div class="pt-2 border-t border-slate-200/60 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  data-action="download-board-pdf"
                                  data-audit-id="${audit.id}"
                                  class="btn-executive-dark flex-1 py-1.5 px-3 rounded-lg text-[11px] text-center"
                                >
                                  ⬇ PDF dla Zarządu
                                </button>
                                <button
                                  type="button"
                                  data-action="download-manager-pdf"
                                  data-audit-id="${audit.id}"
                                  class="btn-led-primary flex-1 py-1.5 px-3 rounded-lg text-[11px] text-center"
                                >
                                  ⬇ PDF dla Kierownika
                                </button>
                              </div>
                            </div>
                          `;
                        })
                        .join('')
                }
              </div>
            </div>
          </div>
        </section>
      </div>
    `;

    // Interactive bindings on Start view
    container.querySelectorAll('[data-start-kpi]').forEach((card) => {
      card.addEventListener('click', () => {
        const nextStatus = card.getAttribute('data-start-kpi');
        startFilter.status = startFilter.status === nextStatus && nextStatus !== 'all' ? 'all' : nextStatus;
        renderStartView(container);
        document.getElementById('start-audit-explorer')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        const labels = { all: 'Wszystkie protokoły', alerts: 'Audyty wymagające uwagi', photos: 'Audyty z dokumentacją zdjęciową' };
        showToast(`Filtr widoku: ${labels[startFilter.status] || 'Wszystkie'}.`, 'info');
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

    container.querySelectorAll('[data-start-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        startFilter.zoneId = btn.getAttribute('data-start-zone');
        renderStartView(container);
      });
    });

    container.querySelector('#start-reset-filters')?.addEventListener('click', () => {
      startFilter = { query: '', zoneId: 'all', status: 'all' };
      renderStartView(container);
    });

    container.querySelectorAll('[data-open-audit-detail]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        openAuditDetailModal(row.getAttribute('data-open-audit-detail'));
      });
    });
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

  function renderCompareView(container) {
    destroyCompareCharts();
    const activeZoneIds = getActiveCompareZoneIds();
    const activeStats = activeZoneIds.map((id) => computeZoneStats(id));

    const airportAvg = Math.round(activeStats.reduce((a, s) => a + s.avgScore, 0) / activeStats.length);
    const bestZone = [...activeStats].sort((a, b) => b.avgScore - a.avgScore)[0];
    const focusZone = [...activeStats].sort((a, b) => a.avgScore - b.avgScore)[0];
    const totalOpenCapa = activeStats.reduce((a, s) => a + s.openCapa.length, 0);

    container.innerHTML = `
      <div class="animate-view space-y-8">
        <!-- Executive Header -->
        <section class="exec-card p-7 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div class="space-y-1.5">
            <span class="text-[11px] font-mono uppercase tracking-[0.16em] text-fly-hover font-bold">Analityka Zarządcza • Port Lotniczy Gdańsk</span>
            <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-fly-ink">Porównanie Stref Operacyjnych</h1>
            <p class="text-sm text-fly-muted">Benchmarking bezpieczeństwa, odchyleń FOD / 5S / BHP / AVSEC oraz dyscypliny terminowej SLA.</p>
          </div>

          <div class="aero-tab-track self-start">
            <button
              type="button"
              data-compare-mode="all"
              class="aero-tab px-4 py-2 text-xs ${compareState.mode === 'all' ? 'active' : ''}"
            >
              Wszystkie strefy (${ZONES.length})
            </button>
            <button
              type="button"
              data-compare-mode="pair"
              class="aero-tab px-4 py-2 text-xs ${compareState.mode === 'pair' ? 'active' : ''}"
            >
              Strefa A vs Strefa B
            </button>
            <button
              type="button"
              data-compare-mode="custom"
              class="aero-tab px-4 py-2 text-xs ${compareState.mode === 'custom' ? 'active' : ''}"
            >
              Wybór własny
            </button>
          </div>
        </section>

        <!-- Executive Summary Ribbon (Interactive) -->
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div id="cmp-kpi-avg" class="exec-card exec-card-interactive p-5 flex items-center justify-between">
            <div>
              <span class="text-[10px] font-bold uppercase tracking-wider text-fly-muted">Średnia zgodność zestawienia</span>
              <span class="text-xs text-[#334155] block mt-1.5">Kliknij, aby porównać wszystkie</span>
            </div>
            <div class="kpi-chrome-pill">
              <span class="kpi-chrome-pill-inner px-3.5 py-2 font-mono text-2xl font-semibold text-fly-ink">${airportAvg}%</span>
            </div>
          </div>
          <div data-nav="zone" data-zone="${bestZone.zone.id}" class="exec-card exec-card-interactive p-5">
            <span class="text-[10px] font-bold uppercase tracking-wider text-fly-muted">Lider zgodności</span>
            <span class="text-base font-extrabold text-fly-ink block mt-2 truncate">${escapeHtml(bestZone.zone.shortName)} <span class="font-mono text-[#059669]">(${bestZone.avgScore}%)</span></span>
          </div>
          <div data-nav="zone" data-zone="${focusZone.zone.id}" class="exec-card exec-card-interactive p-5">
            <span class="text-[10px] font-bold uppercase tracking-wider text-fly-muted">Obszar priorytetowy</span>
            <span class="text-base font-extrabold text-fly-ink block mt-2 truncate">${escapeHtml(focusZone.zone.shortName)} <span class="font-mono text-[#0284C7]">(${focusZone.avgScore}%)</span></span>
          </div>
          <div id="cmp-kpi-capa" class="exec-card exec-card-interactive p-5">
            <span class="text-[10px] font-bold uppercase tracking-wider text-fly-muted">Łącznie aktywnych CAPA</span>
            <span class="font-mono text-3xl font-semibold text-fly-ink block mt-1.5">${totalOpenCapa}</span>
          </div>
        </section>

        ${
          compareState.mode === 'pair'
            ? `
              <section class="exec-card p-6 flex flex-col sm:flex-row items-center gap-4">
                <div class="w-full sm:flex-1">
                  <label class="block text-[11px] font-bold uppercase tracking-wider text-fly-muted mb-1.5">Strefa A</label>
                  <select id="compare-select-a" class="w-full px-4 py-3 rounded-xl bg-slate-50 border border-fly-line text-sm font-bold text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky">
                    ${ZONES.map((z) => `<option value="${z.id}" ${z.id === compareState.zoneA ? 'selected' : ''}>${escapeHtml(z.name)}</option>`).join('')}
                  </select>
                </div>
                <div class="px-3 py-1.5 rounded-lg bg-fly-ink text-[#9AD4F5] text-xs font-mono font-bold mt-4">VS</div>
                <div class="w-full sm:flex-1">
                  <label class="block text-[11px] font-bold uppercase tracking-wider text-fly-muted mb-1.5">Strefa B</label>
                  <select id="compare-select-b" class="w-full px-4 py-3 rounded-xl bg-slate-50 border border-fly-line text-sm font-bold text-fly-ink focus:outline-none focus:ring-2 focus:ring-fly-sky">
                    ${ZONES.map((z) => `<option value="${z.id}" ${z.id === compareState.zoneB ? 'selected' : ''}>${escapeHtml(z.name)}</option>`).join('')}
                  </select>
                </div>
              </section>
            `
            : compareState.mode === 'custom'
            ? `
              <section class="exec-card p-5 flex flex-wrap items-center gap-2.5">
                <span class="text-xs font-bold text-fly-muted mr-2">Porównywane strefy:</span>
                ${ZONES.map((z) => {
                  const checked = compareState.selectedZones.includes(z.id);
                  return `
                    <button
                      type="button"
                      data-toggle-compare-zone="${z.id}"
                      class="px-3.5 py-2 rounded-xl text-xs font-bold transition-colors border ${
                        checked ? 'bg-fly-ink text-white border-fly-ink' : 'bg-slate-50 text-fly-muted border-slate-200 hover:text-fly-ink'
                      }"
                    >
                      ${checked ? '✓ ' : ''}${escapeHtml(z.shortName)}
                    </button>
                  `;
                }).join('')}
              </section>
            `
            : ''
        }

        <!-- Charts Grid -->
        <section class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="exec-card p-6 sm:p-7">
            <div class="mb-5">
              <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-fly-muted">Wskaźnik Jakości</span>
              <h2 class="text-base font-extrabold text-fly-ink">Średni wynik zgodności (%)</h2>
            </div>
            <div class="h-64">
              <canvas id="chart-compliance"></canvas>
            </div>
          </div>

          <div class="exec-card p-6 sm:p-7">
            <div class="mb-5">
              <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-fly-muted">Dyscyplina Harmonogramu</span>
              <h2 class="text-base font-extrabold text-fly-ink">Terminowość realizacji audytów (%)</h2>
            </div>
            <div class="h-64">
              <canvas id="chart-timeliness"></canvas>
            </div>
          </div>

          <div class="exec-card p-6 sm:p-7 lg:col-span-2">
            <div class="mb-5">
              <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-fly-muted">Profil Ryzyka Operacyjnego</span>
              <h2 class="text-base font-extrabold text-fly-ink">Rozkład niezgodności wg kategorii (FOD / 5S / BHP / AVSEC)</h2>
            </div>
            <div class="h-72">
              <canvas id="chart-categories"></canvas>
            </div>
          </div>
        </section>

        <!-- Executive Matrix Table -->
        <section class="exec-card overflow-hidden">
          <div class="px-6 py-5 border-b border-fly-line">
            <h2 class="text-base font-extrabold text-fly-ink">Macierz porównawcza stref i odpowiedzialności kierowniczej</h2>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-slate-50 border-b border-fly-line text-[11px] font-bold uppercase tracking-wider text-fly-muted">
                  <th class="py-3.5 px-6">Strefa / Kierownik</th>
                  <th class="py-3.5 px-6">Poziom zgodności</th>
                  <th class="py-3.5 px-6">Terminowość</th>
                  <th class="py-3.5 px-6">FOD</th>
                  <th class="py-3.5 px-6">5S</th>
                  <th class="py-3.5 px-6">BHP</th>
                  <th class="py-3.5 px-6">Otwarte CAPA</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200/70 text-sm">
                ${activeStats
                  .map(
                    (s) => `
                    <tr data-nav="zone" data-zone="${s.zone.id}" class="row-interactive">
                      <td class="py-4 px-6">
                        <div class="font-extrabold text-fly-ink">${escapeHtml(s.zone.name)}</div>
                        <div class="text-xs text-fly-muted">${escapeHtml(s.zone.defaultManager)}</div>
                      </td>
                      <td class="py-4 px-6">
                        <div class="flex items-center gap-3">
                          <span class="font-mono font-extrabold text-fly-ink w-11">${s.avgScore}%</span>
                          <div class="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div class="h-full ${s.avgScore >= 90 ? 'bg-[#0284C7]' : 'bg-fly-ink'} rounded-full" style="width:${s.avgScore}%"></div>
                          </div>
                        </div>
                      </td>
                      <td class="py-4 px-6 font-mono font-semibold text-slate-700">${s.timeliness}%</td>
                      <td class="py-4 px-6 font-mono font-bold">${s.failByCategory.FOD}</td>
                      <td class="py-4 px-6 font-mono font-bold">${s.failByCategory['5S']}</td>
                      <td class="py-4 px-6 font-mono font-bold">${s.failByCategory.BHP}</td>
                      <td class="py-4 px-6">
                        <span class="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-100 text-fly-ink">${s.openCapa.length}</span>
                      </td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;

    document.getElementById('cmp-kpi-avg')?.addEventListener('click', () => {
      compareState.mode = 'all';
      renderCompareView(container);
      showToast(`Zestawienie wszystkich stref (${ZONES.length}).`, 'info');
    });

    document.getElementById('cmp-kpi-capa')?.addEventListener('click', () => {
      openOpenCapaSummaryModal(activeZoneIds);
    });

    container.querySelectorAll('[data-compare-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        compareState.mode = btn.getAttribute('data-compare-mode');
        renderCompareView(container);
      });
    });

    document.getElementById('compare-select-a')?.addEventListener('change', (e) => {
      compareState.zoneA = e.target.value;
      renderCompareView(container);
    });
    document.getElementById('compare-select-b')?.addEventListener('change', (e) => {
      compareState.zoneB = e.target.value;
      renderCompareView(container);
    });

    container.querySelectorAll('[data-toggle-compare-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const zId = btn.getAttribute('data-toggle-compare-zone');
        if (compareState.selectedZones.includes(zId)) {
          if (compareState.selectedZones.length > 1) {
            compareState.selectedZones = compareState.selectedZones.filter((id) => id !== zId);
          }
        } else {
          compareState.selectedZones.push(zId);
        }
        renderCompareView(container);
      });
    });

    if (typeof window.Chart !== 'undefined') {
      const labels = activeStats.map((s) => s.zone.shortName);
      const commonFont = { family: "'Plus Jakarta Sans', 'Inter', sans-serif", size: 12, weight: '600' };

      const ctx1 = document.getElementById('chart-compliance');
      if (ctx1) {
        compareState.charts.push(
          new window.Chart(ctx1, {
            type: 'bar',
            data: {
              labels,
              datasets: [
                {
                  label: 'Zgodność (%)',
                  data: activeStats.map((s) => s.avgScore),
                  backgroundColor: activeStats.map((_, i) => (i % 2 === 0 ? '#38BDF8' : '#94A3B8')),
                  borderRadius: 10,
                  maxBarThickness: 46
                }
              ]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                y: { min: 0, max: 100, grid: { color: '#DBEAFE' }, ticks: { font: commonFont, color: '#64748B', callback: (v) => `${v}%` } },
                x: { grid: { display: false }, ticks: { font: commonFont, color: '#0F172A' } }
              }
            }
          })
        );
      }

      const ctx2 = document.getElementById('chart-timeliness');
      if (ctx2) {
        compareState.charts.push(
          new window.Chart(ctx2, {
            type: 'bar',
            data: {
              labels,
              datasets: [
                {
                  label: 'Terminowość SLA (%)',
                  data: activeStats.map((s) => s.timeliness),
                  backgroundColor: '#7DD3FC',
                  hoverBackgroundColor: '#0284C7',
                  borderColor: '#38BDF8',
                  borderWidth: 1,
                  borderRadius: 10,
                  maxBarThickness: 34
                }
              ]
            },
            options: {
              indexAxis: 'y',
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: { min: 60, max: 100, grid: { color: '#DBEAFE' }, ticks: { font: commonFont, color: '#64748B', callback: (v) => `${v}%` } },
                y: { grid: { display: false }, ticks: { font: commonFont, color: '#0F172A' } }
              }
            }
          })
        );
      }

      const ctx3 = document.getElementById('chart-categories');
      if (ctx3) {
        compareState.charts.push(
          new window.Chart(ctx3, {
            type: 'bar',
            data: {
              labels,
              datasets: [
                { label: 'FOD', data: activeStats.map((s) => s.failByCategory.FOD), backgroundColor: '#0F172A', borderRadius: 6, maxBarThickness: 24 },
                { label: '5S', data: activeStats.map((s) => s.failByCategory['5S']), backgroundColor: '#0284C7', borderRadius: 6, maxBarThickness: 24 },
                { label: 'BHP', data: activeStats.map((s) => s.failByCategory.BHP), backgroundColor: '#7DD3FC', borderRadius: 6, maxBarThickness: 24 },
                { label: 'AVSEC', data: activeStats.map((s) => s.failByCategory.AVSEC), backgroundColor: '#94A3B8', borderRadius: 6, maxBarThickness: 24 }
              ]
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
                y: { beginAtZero: true, ticks: { stepSize: 1, font: commonFont, color: '#64748B' }, grid: { color: '#DBEAFE' } },
                x: { grid: { display: false }, ticks: { font: commonFont, color: '#0F172A' } }
              }
            }
          })
        );
      }
    }
  }

  // ---------- VIEW 4: AUDIT CALENDAR ----------
  function getMonday(d) {
    const dt = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const day = dt.getDay();
    const diff = (day === 0 ? -6 : 1) - day;
    dt.setDate(dt.getDate() + diff);
    return dt;
  }

  function renderCalendarView(container) {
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
      <div class="animate-view space-y-7">
        <section class="exec-card p-7 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div class="space-y-1.5">
            <span class="text-[11px] font-mono uppercase tracking-[0.16em] text-fly-hover font-bold">Harmonogram Operacyjny • EPGD</span>
            <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-fly-ink">Kalendarz Audytów</h1>
            <p class="text-sm text-fly-muted">Planowanie obchodów jednorazowych oraz automatycznych cykli zmianowych, tygodniowych i miesięcznych.</p>
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <div class="aero-tab-track">
              <button type="button" data-cal-mode="month" class="aero-tab px-3.5 py-2 text-xs ${
                calendarState.mode === 'month' ? 'active' : ''
              }">Miesiąc</button>
              <button type="button" data-cal-mode="week" class="aero-tab px-3.5 py-2 text-xs ${
                calendarState.mode === 'week' ? 'active' : ''
              }">Tydzień</button>
            </div>

            <button type="button" data-action="open-schedule-modal" class="btn-led-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm">
              <span>+</span>
              <span>Zaplanuj audyt</span>
            </button>
          </div>
        </section>

        <section class="flex items-center justify-between px-1">
          <h2 class="text-xl font-extrabold text-fly-ink">${escapeHtml(periodLabel)}</h2>
          <div class="flex items-center gap-2">
            <button type="button" id="cal-prev" class="btn-action-outline px-3.5 py-2 rounded-xl text-xs">← Poprzedni</button>
            <button type="button" id="cal-today" class="btn-action-outline px-3.5 py-2 rounded-xl text-xs">Dziś</button>
            <button type="button" id="cal-next" class="btn-action-outline px-3.5 py-2 rounded-xl text-xs">Następny →</button>
          </div>
        </section>

        <section class="exec-card overflow-hidden">
          <div class="grid grid-cols-7 border-b border-fly-line bg-slate-50">
            ${dayNames.map((dn) => `<div class="py-3 px-3 text-center text-[11px] font-bold uppercase tracking-wider text-fly-muted">${dn}</div>`).join('')}
          </div>

          <div class="grid grid-cols-7 divide-x divide-y divide-fly-line">
            ${gridDays
              .map((cell) => {
                const dayEntries = state.scheduled.filter((s) => s.date === cell.iso).sort((a, b) => a.time.localeCompare(b.time));
                const isToday = cell.iso === todayStr;
                return `
                  <div class="cal-cell p-2.5 flex flex-col justify-between ${calendarState.mode === 'week' ? 'min-h-[260px]' : ''} ${
                  !cell.inCurrentMonth ? 'bg-slate-50/60 text-slate-400' : 'bg-white'
                }">
                    <div>
                      <div class="flex items-center justify-between mb-2">
                        <span class="text-xs font-mono font-bold ${
                          isToday
                            ? 'w-6 h-6 rounded-full bg-fly-ink text-[#9AD4F5] flex items-center justify-center'
                            : cell.inCurrentMonth
                            ? 'text-fly-ink'
                            : 'text-slate-400'
                        }">${cell.date.getDate()}</span>
                        <button type="button" data-action="open-schedule-modal" data-prefill-date="${cell.iso}" title="Zaplanuj audyt" class="text-xs text-slate-300 hover:text-fly-hover font-bold px-1">+</button>
                      </div>

                      <div class="space-y-1.5">
                        ${dayEntries
                          .map((entry) => {
                            const zone = getZone(entry.zoneId);
                            const done = entry.status === 'completed';
                            return `
                              <div class="group rounded-[14px] p-2 text-left border ${
                                done
                                  ? 'bg-[#F8FAFC] border-[#E2E8F0] text-fly-muted line-through'
                                  : 'bg-[#F0F9FF] border-[#BAE6FD] hover:border-[#7DD3FC] text-fly-ink'
                              }">
                                <div class="flex items-center justify-between gap-1">
                                  <span class="text-[10px] font-mono font-semibold text-[#0284C7]">${escapeHtml(entry.time)} ${
                              entry.recurrence && entry.recurrence !== 'none' ? '↻' : ''
                            }</span>
                                  ${
                                    !done
                                      ? `<button type="button" data-action="delete-scheduled" data-schedule-id="${entry.id}" class="opacity-0 group-hover:opacity-100 text-[11px] text-[#64748B] hover:text-[#DC2626] px-1">×</button>`
                                      : ''
                                  }
                                </div>
                                <p class="text-[11px] font-bold leading-tight truncate mt-0.5">${escapeHtml(zone.shortName)}</p>
                                <p class="text-[10px] text-[#334155] truncate">${escapeHtml(entry.location)}</p>
                                ${
                                  !done
                                    ? `<button type="button" data-action="launch-scheduled" data-schedule-id="${entry.id}" class="btn-led-primary mt-1.5 w-full py-1 rounded-lg text-[10px]">✈ Uruchom</button>`
                                    : `<span class="block mt-1 text-[9px] font-mono">Zrealizowano</span>`
                                }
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
    const modal = document.getElementById('schedule-modal');
    const zoneSelect = document.getElementById('sched-zone');
    const tplSelect = document.getElementById('sched-template');
    const dateInput = document.getElementById('sched-date');
    const locInput = document.getElementById('sched-location');
    const recToggle = document.getElementById('sched-recurring-toggle');
    const recOptions = document.getElementById('sched-recurrence-options');

    if (!modal || !zoneSelect || !tplSelect) return;

    zoneSelect.innerHTML = ZONES.map((z) => `<option value="${z.id}">${escapeHtml(z.name)}</option>`).join('');
    if (prefillZoneId) zoneSelect.value = prefillZoneId;

    function syncTemplatesForZone() {
      const matching = TEMPLATES.filter((t) => t.zoneId === zoneSelect.value);
      const list = matching.length > 0 ? matching : TEMPLATES;
      tplSelect.innerHTML = list.map((t) => `<option value="${t.id}">${escapeHtml(t.name)}</option>`).join('');
      const selectedTpl = getTemplate(tplSelect.value);
      if (selectedTpl && !locInput.value) locInput.value = selectedTpl.defaultLocation || '';
    }

    zoneSelect.onchange = () => {
      locInput.value = '';
      syncTemplatesForZone();
    };
    tplSelect.onchange = () => {
      const selectedTpl = getTemplate(tplSelect.value);
      if (selectedTpl) locInput.value = selectedTpl.defaultLocation || '';
    };

    locInput.value = '';
    syncTemplatesForZone();
    dateInput.value = prefillDate || toISODateLocal(new Date());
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
      const templateId = document.getElementById('sched-template').value;
      const tpl = getTemplate(templateId);
      const baseDateStr = document.getElementById('sched-date').value;
      const time = document.getElementById('sched-time').value || '08:30';
      const location = document.getElementById('sched-location').value.trim();
      const auditor = document.getElementById('sched-auditor').value.trim();
      const isRecurring = document.getElementById('sched-recurring-toggle').checked;
      const recType = isRecurring ? document.getElementById('sched-recurrence-type').value : 'none';

      if (!baseDateStr || !location || !auditor) return;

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
          templateId,
          templateName: tpl.name,
          date: toISODateLocal(dt),
          time,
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
  function openAuditStudio(options = {}) {
    let tpl = options.templateId ? getTemplate(options.templateId) : null;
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
        templateId: tpl.id,
        location: scheduledEntry ? scheduledEntry.location : tpl.defaultLocation || '',
        flightReg: 'LO3835 / SP-LVG',
        auditor: scheduledEntry ? scheduledEntry.auditor : 'M. Kowalski (Lead Duty Ops Auditor)',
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
      ${pillarBannerHtml}

      <!-- ACTIVE CHECKPOINT INSPECTION CARD (COMPACT ZERO-SCROLL VIEWPORT FIT) -->
      <section class="exec-card p-5 sm:p-6 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DBEAFE]">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2.5 py-1 rounded-lg bg-fly-ink text-[#BAE6FD] font-mono text-xs font-semibold">
              PUNKT ${String(idx + 1).padStart(2, '0')} / ${String(d.items.length).padStart(2, '0')}
            </span>
            <span class="px-2.5 py-1 rounded-lg bg-[#F0F9FF] border border-[#DBEAFE] text-[#0284C7] font-mono text-xs font-semibold">
              ${escapeHtml(item.category)}
            </span>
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
                <span>🖼 Ujęcie EPGD</span>
              </button>
            </div>

            ${
              item.photos.length > 0
                ? `
                  <div class="flex flex-wrap gap-2.5 pt-1">
                    ${item.photos
                      .map(
                        (src, pIdx) => `
                        <div class="relative group rounded-xl overflow-hidden border-2 border-white shadow-md w-36 h-24 bg-slate-900">
                          <img src="${src}" alt="Zdjęcie ${pIdx + 1}" class="w-full h-full object-cover" />
                          <button
                            type="button"
                            data-del-photo-item="${idx}"
                            data-del-photo-idx="${pIdx}"
                            class="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center shadow"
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
      const matchingTpl = TEMPLATES.find((t) => t.zoneId === newZone.id);
      if (matchingTpl) {
        d.templateId = matchingTpl.id;
        d.location = matchingTpl.defaultLocation || d.location;
        d.items = matchingTpl.items.map((it) => ({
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
      }
      renderAuditStudio();
    });

    document.getElementById('st-template')?.addEventListener('change', (e) => {
      const tpl = getTemplate(e.target.value);
      const z = getZone(tpl.zoneId);
      d.templateId = tpl.id;
      d.zoneId = tpl.zoneId;
      d.receiver = z.defaultManager || d.receiver;
      d.location = tpl.defaultLocation || d.location;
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

    const completedAudit = {
      id: protocolId,
      templateId: tpl.id,
      templateName: tpl.name,
      is5S: !!tpl.is5S,
      zoneId: d.zoneId,
      location: d.location.trim(),
      flightReg: d.flightReg.trim(),
      auditor: d.auditor.trim(),
      receiver: d.receiver.trim(),
      executiveNote: d.executiveNote.trim(),
      completedAt: new Date().toISOString(),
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

    // Create concrete CAPA tasks for every failed item
    const failedItems = completedAudit.items.filter((it) => it.status === 'fail');
    failedItems.forEach((failIt, idx) => {
      const daysToAdd = failIt.priority === 'critical' ? 0 : failIt.priority === 'high' ? 1 : 3;
      state.capa.unshift({
        id: `CAPA-EPGD-${String(45 + state.capa.length + idx).padStart(3, '0')}`,
        zoneId: completedAudit.zoneId,
        category: failIt.category || 'OPS',
        priority: failIt.priority || 'high',
        title: failIt.note || `Niezgodność: ${failIt.text}`,
        remediation: failIt.remediation || 'Usunąć niezgodność zgodnie ze standardem operacyjnym strefy.',
        owner: completedAudit.receiver,
        dueDate: toISODateLocal(new Date(Date.now() + daysToAdd * 86400000)),
        auditRef: completedAudit.id,
        status: 'open'
      });
    });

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
      const navBtn = e.target.closest('[data-nav]');
      if (navBtn) {
        const target = navBtn.getAttribute('data-nav');
        const zoneId = navBtn.getAttribute('data-zone');
        navigate(target, { zoneId });
        return;
      }

      const actionBtn = e.target.closest('[data-action]');
      if (!actionBtn) return;
      const action = actionBtn.getAttribute('data-action');

      if (action === 'start-new-audit') {
        openAuditStudio();
      } else if (action === 'launch-template') {
        openAuditStudio({ templateId: actionBtn.getAttribute('data-template-id') });
      } else if (action === 'start-zone-audit') {
        openAuditStudio({ zoneId: actionBtn.getAttribute('data-zone-id') });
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

    document.getElementById('quick-detail-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'quick-detail-modal') closeQuickDetailModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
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
    renderSidebar();
    renderCurrentView();
  });
})();
