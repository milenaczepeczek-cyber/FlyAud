/* FlyAu — Clean Single-Focus Hubs:
   1. "Strefy" Hub (Single selected zone with tabs, multi-segment donut & 100% + deficiency list with Before/After thumbnails)
   2. "Działy" Hub (Dedicated Department Profile: KPI donut across zones, Team & Auditors, SOPs & Checklists, Kaizen Board, Department Tasks)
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

  let zoneHubFilter = { status: 'all', deptId: 'all' }; // status: 'all' | 'perfect' | 'open'
  let deptHubFilter = { status: 'all', zoneId: 'all' }; // status: 'all' | 'perfect' | 'open'
  let kaizenFormOpen = false;
  let zoneMiniPlaceOpen = false;
  let zoneMiniPickedPoint = null;
  let deptMiniMapZoneId = null;

  function buildZoneMiniMapPins(zoneId, opts = {}) {
    const { deptId = null, records = [], kaizenIdeas = [], capaList = [] } = opts;
    const capaById = new Map((capaList || []).map((c) => [c.id, c]));
    const pins = [];

    (records || [])
      .filter((r) => r.zoneId === zoneId && (!deptId || r.dept.id === deptId))
      .slice(0, 8)
      .forEach((r) => {
        const recId = r.id || `${r.zoneId}-${r.dept.id}`;
        const rawCapa = r.capaId ? capaById.get(r.capaId) : capaById.get(r.id);
        const pos = rawCapa && rawCapa.miniPos ? rawCapa.miniPos : {};
        pins.push({
          id: `pin-rec-${recId}`,
          kind: r.isOpen ? 'open' : 'ok',
          label: r.title,
          shortLabel: r.isOpen ? r.dept.shortName : `${r.dept.shortName} 100%`,
          sublabel: r.location || (r.isOpen ? `Brak -${r.weightPct}%` : 'Standard utrzymany'),
          deptName: r.dept.shortName,
          recordId: recId,
          kaizenId: null,
          x: pos.x,
          z: pos.z
        });
      });

    (kaizenIdeas || [])
      .filter((k) => k.zoneId === zoneId && (!deptId || k.deptId === deptId))
      .slice(0, 5)
      .forEach((k) => {
        pins.push({
          id: `pin-kz-${k.id}`,
          kind: 'kaizen',
          label: k.title,
          shortLabel: 'Kaizen',
          sublabel: `Usprawnienie • ${Number(k.votes || 0)} głosów`,
          deptName: 'Kaizen',
          recordId: null,
          kaizenId: k.id,
          x: k.miniPos ? k.miniPos.x : undefined,
          z: k.miniPos ? k.miniPos.z : undefined
        });
      });

    return pins;
  }

  function scrollToAndHighlightRecord(container, pin) {
    if (!container || !pin) return;
    container.querySelectorAll('.record-focus-ring').forEach((el) => el.classList.remove('record-focus-ring'));
    let targetEl = null;
    if (pin.recordId) {
      targetEl = container.querySelector(`[data-hub-record-id="${CSS.escape(String(pin.recordId))}"]`);
    }
    if (!targetEl && pin.kaizenId) {
      targetEl = container.querySelector(`[data-kaizen-card-id="${CSS.escape(String(pin.kaizenId))}"]`);
    }
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      targetEl.classList.add('record-focus-ring');
      setTimeout(() => targetEl && targetEl.classList.remove('record-focus-ring'), 2600);
    }
  }

  function wireMultiDonutInteractions(rootEl, onSegmentClick) {
    const setHoverState = (el, active) => {
      const donutKey = el.getAttribute('data-donut-key');
      const segKey = el.getAttribute('data-seg-key');
      const svg = rootEl.querySelector(`svg[data-multi-donut="${donutKey}"]`);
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
        s.classList.toggle('is-hovered', s.getAttribute('data-seg-key') === segKey);
      });

      const score = Number(el.getAttribute('data-donut-score') || 0);
      const missing = Number(el.getAttribute('data-donut-missing') || 0);
      const shortName = el.getAttribute('data-donut-short') || '';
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
    };

    const showTip = (e, el) => {
      let tip = document.getElementById('flyau-donut-tooltip');
      if (!tip) {
        tip = document.createElement('div');
        tip.id = 'flyau-donut-tooltip';
        document.body.appendChild(tip);
      }
      const zoneName = el.getAttribute('data-donut-zone-name') || '';
      const deptName = el.getAttribute('data-donut-dept-name') || '';
      const color = el.getAttribute('data-donut-color') || '#3B82F6';
      const score = Number(el.getAttribute('data-donut-score') || 0);
      const missing = Number(el.getAttribute('data-donut-missing') || 0);
      const openCnt = Number(el.getAttribute('data-donut-open') || 0);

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
            Kliknij, aby przefiltrować wykaz poniżej ↓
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
    };

    const hideTip = () => document.getElementById('flyau-donut-tooltip')?.remove();

    rootEl.querySelectorAll('[data-donut-key][data-seg-key]').forEach((el) => {
      el.addEventListener('mouseenter', (e) => {
        setHoverState(el, true);
        showTip(e, el);
      });
      el.addEventListener('mousemove', (e) => showTip(e, el));
      el.addEventListener('mouseleave', () => {
        setHoverState(el, false);
        hideTip();
      });
      el.addEventListener('click', () => {
        hideTip();
        if (typeof onSegmentClick === 'function') onSegmentClick(el);
      });
    });
  }

  function renderRecordListHTML(records, opts = {}) {
    const { showZone = true, showDept = true, contextZoneId = null, contextDeptId = null } = opts;
    if (!records || records.length === 0) {
      return `
        <div class="p-6 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-center text-xs text-[#64748B]">
          Brak punktów spełniających wybrane kryteria w tym widoku.
        </div>
      `;
    }

    return `
      <div class="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-xl overflow-hidden bg-white">
        ${records
          .map((item) => {
            const hasBefore = Boolean(item.beforePhoto);
            const hasAfter = Boolean(item.afterPhoto);
            const recId = item.id || `${item.zoneId}-${item.dept.id}`;
            return `
              <div data-hub-record-id="${escapeHtml(recId)}" class="deficiency-row p-4 space-y-3">
                <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div class="space-y-1.5 min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                      ${
                        showZone
                          ? `<span class="px-2 py-0.5 rounded-md bg-[#F1F5F9] border border-[#E2E8F0] text-[11px] font-bold text-[#0F172A]">${escapeHtml(item.zone.shortName)}</span>`
                          : ''
                      }
                      ${
                        showDept
                          ? `
                            <span
                              class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
                              style="background-color:${item.dept.softBg}; border-color:${item.dept.softBorder}; color:${item.dept.textColor};"
                            >
                              <span class="w-2 h-2 rounded-full" style="background-color:${item.dept.color};"></span>
                              ${escapeHtml(item.dept.name)}
                            </span>
                          `
                          : ''
                      }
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
                      ${escapeHtml(item.title)}
                    </p>
                    <p class="text-xs text-[#475569]">
                      <span class="font-semibold text-[#0F172A]">${item.isOpen ? 'Zalecenie:' : 'Potwierdzenie Lean:'}</span> ${escapeHtml(item.remediation)}
                      <span class="text-[#94A3B8]">• ${escapeHtml(item.location)}</span>
                    </p>
                  </div>

                  <div class="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      data-hub-start-audit
                      data-zone-id="${escapeHtml(contextZoneId || item.zoneId || item.zone.id)}"
                      data-dept-id="${escapeHtml(contextDeptId || item.dept.id)}"
                      class="btn-action-outline px-2.5 py-1.5 rounded-lg text-[11px]"
                    >
                      ${item.isOpen ? '✈ Audytuj' : '✈ Potwierdź audytem'}
                    </button>
                    ${
                      item.isCompliantBenchmark
                        ? `<span class="px-2.5 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-[11px] font-semibold">Wzorzec Lean</span>`
                        : `<button type="button" data-nav="proof" class="btn-primary-flat px-2.5 py-1.5 rounded-lg text-[11px]">${item.isOpen ? '✓ Proof of Fix' : 'Zdjęcia Przed/Po →'}</button>`
                    }
                  </div>
                </div>

                ${
                  hasBefore || hasAfter
                    ? `
                      <div class="flex flex-wrap items-center gap-3 pt-1">
                        ${
                          hasBefore
                            ? `
                              <div class="flex items-center gap-2 p-1.5 rounded-lg bg-[#FEF2F2]/60 border border-[#FECACA]">
                                <img src="${item.beforePhoto}" alt="Przed naprawą" class="w-16 h-11 object-cover rounded-md border border-[#FECACA]" />
                                <span class="text-[10px] font-semibold text-[#B91C1C] pr-1.5">PRZED</span>
                              </div>
                            `
                            : ''
                        }
                        ${
                          hasAfter
                            ? `
                              <div class="flex items-center gap-2 p-1.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0]">
                                <img src="${item.afterPhoto}" alt="Po naprawie" class="w-16 h-11 object-cover rounded-md border border-[#A7F3D0]" />
                                <span class="text-[10px] font-semibold text-[#15803D] pr-1.5">✓ PO naprawie</span>
                              </div>
                            `
                            : item.isOpen
                            ? `<span class="text-[11px] text-[#64748B] italic">Brak zdjęcia „PO naprawie” — wgraj w Proof of Fix</span>`
                            : ''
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
    `;
  }

  // =========================================================================
  // 1. ZAKŁADKA "STREFY" — JEDEN CZYSTY WIDOK WYBRANEJ STREFY
  // =========================================================================
  function renderZonesHubView(container, ctx) {
    window.FlyAuZoneMiniMap3D?.destroyActive?.();
    const ent = window.FlyAuEnterprise;
    const { zoneAnalytics, allDeficiencies } = ctx.computeZoneDeptAnalytics();
    const { DEPARTMENTS_PALETTE } = window.FlyAuData;

    // Keep canonical 13 Airport Zones order first (Poziom 0: 8, Poziom 1: 5)
    const preferredOrder = [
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
    const orderedZoneAnalytics = [...zoneAnalytics].sort((a, b) => {
      const ia = preferredOrder.indexOf(a.zone.id);
      const ib = preferredOrder.indexOf(b.zone.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return 0;
    });

    const activeZoneId = ctx.getSelectedZonesHubId();
    const activeZA =
      orderedZoneAnalytics.find((za) => za.zone.id === activeZoneId) ||
      orderedZoneAnalytics[0];
    if (!activeZA) return;

    const zone = activeZA.zone;
    const zStats = ctx.computeZoneStats(zone.id);
    const latestZoneAudit = zStats.audits[0] || null;
    const todayIso = ctx.toISODateLocal(new Date());
    const isLiveToday =
      ctx.state.scheduled.some((s) => s.zoneId === zone.id && s.date === todayIso && s.status !== 'completed');

    const zoneRecordsAll = allDeficiencies.filter((d) => d.zoneId === zone.id);
    const zonePerfectCount = activeZA.segments.filter((s) => s.score === 100).length;
    const zoneOpenItemsCount = zoneRecordsAll.filter((d) => d.isOpen).length;
    const zoneCompliantItemsCount = zoneRecordsAll.filter((d) => !d.isOpen).length;

    const filteredRecords = zoneRecordsAll.filter((d) => {
      if (zoneHubFilter.deptId !== 'all' && d.dept.id !== zoneHubFilter.deptId) return false;
      if (zoneHubFilter.status === 'perfect' && d.isOpen) return false;
      if (zoneHubFilter.status === 'open' && !d.isOpen) return false;
      return true;
    });

    container.innerHTML = `
      <div class="animate-view space-y-6">
        <!-- Header -->
        <section class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span class="text-[11px] font-mono uppercase tracking-[0.14em] text-[#3B82F6] font-semibold">Widok Strefy • Port Lotniczy Gdańsk (GDN)</span>
            <h1 class="text-2xl sm:text-[26px] font-bold tracking-tight text-[#0F172A] mt-0.5">
              ${escapeHtml(zone.name)}
            </h1>
            <p class="text-sm text-[#64748B] mt-0.5">
              Rozwiń zakładkę „Obszary” w panelu po lewej, aby przełączyć strefę.
            </p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button type="button" data-action="quick-new-zone" class="btn-action-outline px-3 py-2 rounded-xl text-xs">
              + Nowa strefa
            </button>
          </div>
        </section>

        <!-- SINGLE SELECTED ZONE MAIN CARD -->
        <section class="exec-card p-6 space-y-6">
          <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
            <div class="flex items-start gap-3.5 min-w-0">
              <span class="w-11 h-11 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0">
                ${zone.icon}
              </span>
              <div class="min-w-0 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569]">${escapeHtml(zone.code)}</span>
                  ${
                    isLiveToday
                      ? `<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-[11px] font-semibold"><span class="live-dot-wrap" aria-hidden="true"><span class="live-dot-ping bg-[#22C55E]"></span><span class="live-dot-core bg-[#16A34A]"></span></span>Kontrola dziś</span>`
                      : ''
                  }
                  <span class="${activeZA.totalOpen === 0 ? 'status-ok' : 'status-info'} px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
                    ${zonePerfectCount}/${activeZA.segments.length} działów na 100%
                  </span>
                </div>
                <h2 class="text-xl font-bold text-[#0F172A]">${escapeHtml(zone.name)}</h2>
                <p class="text-xs sm:text-sm text-[#475569]">${escapeHtml(zone.description)}</p>
                <p class="text-xs text-[#64748B]">Odpowiedzialny: <strong class="text-[#0F172A]">${escapeHtml(zone.defaultManager)}</strong></p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 shrink-0">
              ${
                latestZoneAudit
                  ? `<button type="button" data-action="open-reports-center" data-audit-id="${latestZoneAudit.id}" class="btn-action-outline px-3.5 py-2 rounded-xl text-xs">📄 One-Pager PDF</button>`
                  : ''
              }
              <button type="button" data-nav="zone" data-zone="${zone.id}" class="btn-action-outline px-3.5 py-2 rounded-xl text-xs">
                Historia kontroli (${zStats.audits.length})
              </button>
              <button type="button" data-action="start-zone-audit" data-zone-id="${zone.id}" class="btn-primary-flat px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5">
                <span>✈</span>
                <span>Rozpocznij audyt tej strefy</span>
              </button>
            </div>
          </div>

          <!-- Interactive Cutaway <ZoneMiniMap3D /> + Multi-segment KPI Donut -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <!-- Left 7 Cols: Close-Up Cutaway 3D Mini-Map of Selected Zone -->
            <div class="lg:col-span-7 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2 text-[11px] text-[#475569]">
                  <span class="font-bold text-[#0F172A]">Widok 3D strefy (Cutaway):</span>
                  <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-[#10B981]"></span> 100%</span>
                  <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-[#3B82F6]"></span> Kaizen</span>
                  <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-[#F59E0B]"></span> Do poprawy</span>
                </div>
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    id="zh-toggle-place-3d"
                    class="${zoneMiniPlaceOpen ? 'btn-primary-flat' : 'btn-action-outline'} px-2.5 py-1 rounded-lg text-[11px]"
                  >
                    ${zoneMiniPlaceOpen ? '✕ Anuluj wskazywanie 3D' : '+ Dodaj uwagę na modelu 3D'}
                  </button>
                </div>
              </div>

              <div class="relative">
                <div id="zh-minimap-3d" class="zone-minimap-stage"></div>
                <div class="absolute top-2.5 right-2.5 z-20 flex items-center gap-1">
                  <button type="button" id="zh-mm-zoom-in" title="Przybliż" class="map3d-hud-btn w-7 h-7 rounded-lg text-xs flex items-center justify-center">+</button>
                  <button type="button" id="zh-mm-zoom-out" title="Oddal" class="map3d-hud-btn w-7 h-7 rounded-lg text-xs flex items-center justify-center">−</button>
                  <button type="button" id="zh-mm-reset" title="Resetuj widok" class="map3d-hud-btn px-2 py-1 rounded-lg text-[10.5px]">↺</button>
                </div>
                <div class="absolute bottom-2 left-2.5 z-20 pointer-events-none px-2 py-0.5 rounded-md bg-white/90 border border-[#E2E8F0] text-[10px] text-[#475569]">
                  ${zoneMiniPlaceOpen ? '🎯 Kliknij miejsce na podłodze 3D, aby przypiąć uwagę' : '🖱 Obracaj 360° • Zoom scrollem • Kliknij pinezkę / stanowisko'}
                </div>
              </div>

              ${
                zoneMiniPlaceOpen
                  ? `
                    <form id="zh-mini-issue-form" class="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#BFDBFE] space-y-2.5">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-bold text-[#0F172A]">Nowa uwaga w strefie „${escapeHtml(zone.shortName)}”</span>
                        <span id="zh-mm-picked-station" class="text-[10.5px] font-mono text-[#2563EB]">
                          ${zoneMiniPickedPoint ? `Wybrane stanowisko: ${escapeHtml(zoneMiniPickedPoint.nearestStationLabel)}` : 'Kliknij na podłogę 3D powyżej (opcjonalnie)'}
                        </span>
                      </div>
                      <input id="zh-mm-title" type="text" required placeholder="Opis niezgodności lub uwagi terenowej *" class="w-full px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs" />
                      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input id="zh-mm-loc" type="text" value="${escapeHtml(zoneMiniPickedPoint ? zoneMiniPickedPoint.nearestStationLabel : zone.shortName)}" placeholder="Stanowisko / Miejsce" class="px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs" />
                        <select id="zh-mm-dept" required class="px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold">
                          <option value="">— Wybierz dział z pełnej listy —</option>
                          ${DEPARTMENTS_PALETTE.map((dp) => `<option value="${dp.id}">${escapeHtml(dp.name)}</option>`).join('')}
                        </select>
                        <select id="zh-mm-prio" class="px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold">
                          <option value="critical">Krytyczny (−16%)</option>
                          <option value="high" selected>Pilny (−12%)</option>
                          <option value="normal">Standard (−8%)</option>
                        </select>
                      </div>
                      <input id="zh-mm-rem" type="text" placeholder="Zalecenie naprawcze (Co poprawić i jak)" class="w-full px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs" />
                      <div class="flex justify-end gap-2">
                        <button type="submit" class="btn-primary-flat px-4 py-1.5 rounded-lg text-xs">💾 Zapisz pinezkę 3D i przelicz KPI</button>
                      </div>
                    </form>
                  `
                  : ''
              }
            </div>

            <!-- Right 5 Cols: Multi-segment KPI Donut -->
            <div class="lg:col-span-5 flex flex-col items-center justify-center p-5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
              ${
                ent
                  ? ent.renderMultiSegmentDonut({
                      donutId: `hub-zone-${zone.id}`,
                      zoneId: zone.id,
                      zoneName: zone.shortName,
                      overallScore: activeZA.overallScore,
                      segments: activeZA.segments.map((s) => ({ ...s, segKey: s.deptId, zoneId: zone.id, zoneName: zone.shortName })),
                      size: 196
                    })
                  : `<span class="font-mono text-2xl font-bold">${activeZA.overallScore}%</span>`
              }
              <p class="text-[11px] text-[#64748B] text-center mt-3">
                Najedź na segment, aby zobaczyć wynik działu, lub kliknij poniżej, by przefiltrować punkty i pinezki 3D.
              </p>
            </div>
          </div>

          <!-- Clickable Department Results Strip (All Departments) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-[#E2E8F0]">
              ${activeZA.segments
                .map((seg) => {
                  const isActive = zoneHubFilter.deptId === seg.deptId;
                  return `
                    <button
                      type="button"
                      data-donut-key="hub-zone-${zone.id}"
                      data-seg-key="${seg.deptId}"
                      data-donut-zone="${zone.id}"
                      data-donut-zone-name="${escapeHtml(zone.shortName)}"
                      data-donut-dept-id="${seg.deptId}"
                      data-donut-dept-name="${escapeHtml(seg.deptName)}"
                      data-donut-short="${escapeHtml(seg.shortName)}"
                      data-donut-color="${seg.color}"
                      data-donut-score="${seg.score}"
                      data-donut-missing="${seg.missingPct}"
                      data-donut-open="${seg.openCount}"
                      class="p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer hover:border-[#93C5FD]"
                      style="background-color:${isActive ? seg.softBg : '#FFFFFF'}; border-color:${isActive ? seg.color : '#E2E8F0'};"
                    >
                      <div class="flex items-center gap-2.5 min-w-0">
                        <span class="w-3 h-3 rounded-full shrink-0" style="background-color:${seg.color};"></span>
                        <div class="min-w-0">
                          <div class="text-xs font-bold text-[#0F172A] truncate">${escapeHtml(seg.deptName)}</div>
                          <div class="text-[11px] text-[#64748B]">
                            ${seg.openCount > 0 ? `${seg.openCount} otwarte braki` : '100% utrzymany standard'}
                          </div>
                        </div>
                      </div>
                      <span class="font-mono text-sm font-bold shrink-0" style="color:${seg.textColor};">
                        ${seg.score}% ${seg.score === 100 ? '★' : ''}
                      </span>
                    </button>
                  `;
                })
                .join('')}
          </div>
        </section>

        <!-- FULL CHECKPOINT / DEFICIENCY LIST FOR SELECTED ZONE -->
        <section id="zone-hub-records" class="exec-card p-5 sm:p-6 space-y-4">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 class="text-base font-bold text-[#0F172A]">Pełny wykaz punktów i standardów — ${escapeHtml(zone.shortName)}</h3>
              <p class="text-xs text-[#64748B] mt-0.5">Wszystkie utrzymane standardy 100% oraz braki ze zdjęciami „Przed / Po”.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <div class="aero-tab-track">
                <button type="button" data-zh-status="all" class="aero-tab px-3 py-1 text-xs ${zoneHubFilter.status === 'all' ? 'active' : ''}">Wszystkie (${zoneRecordsAll.length})</button>
                <button type="button" data-zh-status="perfect" class="aero-tab px-3 py-1 text-xs ${zoneHubFilter.status === 'perfect' ? 'active' : ''}">100% Zgodność (${zoneCompliantItemsCount})</button>
                <button type="button" data-zh-status="open" class="aero-tab px-3 py-1 text-xs ${zoneHubFilter.status === 'open' ? 'active' : ''}">Do poprawy (${zoneOpenItemsCount})</button>
              </div>
              ${
                zoneHubFilter.deptId !== 'all' || zoneHubFilter.status !== 'all'
                  ? `<button type="button" id="zh-reset-filter" class="btn-action-outline px-2.5 py-1 rounded-lg text-xs">Wszystkie działy</button>`
                  : ''
              }
            </div>
          </div>

          ${renderRecordListHTML(filteredRecords, { showZone: false, showDept: true, contextZoneId: zone.id })}
        </section>
      </div>
    `;

    container.querySelectorAll('[data-zh-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        zoneHubFilter.status = btn.getAttribute('data-zh-status') || 'all';
        renderZonesHubView(container, ctx);
      });
    });

    document.getElementById('zh-reset-filter')?.addEventListener('click', () => {
      zoneHubFilter = { status: 'all', deptId: 'all' };
      renderZonesHubView(container, ctx);
    });

    container.querySelectorAll('[data-hub-start-audit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const zId = btn.getAttribute('data-zone-id') || '';
        const dId = btn.getAttribute('data-dept-id') || '';
        if (ctx.openAuditWizard) {
          ctx.openAuditWizard({ zoneId: zId, deptId: dId });
        } else {
          ctx.openAuditStudio({ zoneId: zId, deptId: dId });
        }
      });
    });

    wireMultiDonutInteractions(container, (el) => {
      const clickedDept = el.getAttribute('data-donut-dept-id') || 'all';
      zoneHubFilter.deptId = zoneHubFilter.deptId === clickedDept ? 'all' : clickedDept;
      zoneHubFilter.status = 'all';
      renderZonesHubView(container, ctx);
      const sec = document.getElementById('zone-hub-records');
      if (sec) {
        sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        sec.classList.add('highlight-flash');
      }
    });

    // Mount <ZoneMiniMap3D /> for selected zone
    const zhMiniVp = document.getElementById('zh-minimap-3d');
    let zhMiniCtrl = null;
    if (zhMiniVp && window.FlyAuZoneMiniMap3D) {
      const zhPins = buildZoneMiniMapPins(zone.id, {
        deptId: zoneHubFilter.deptId !== 'all' ? zoneHubFilter.deptId : null,
        records: zoneRecordsAll,
        kaizenIdeas: ctx.state.kaizenIdeas || [],
        capaList: ctx.state.capa || []
      });
      zhMiniCtrl = window.FlyAuZoneMiniMap3D.mount({
        viewportEl: zhMiniVp,
        zoneId: zone.id,
        zoneName: zone.name,
        pins: zhPins,
        allowAddPin: true,
        onSelectPin: (pin) => {
          scrollToAndHighlightRecord(container, pin);
        },
        onPickFloorPoint: (pt) => {
          zoneMiniPickedPoint = pt;
          const badge = document.getElementById('zh-mm-picked-station');
          const locInp = document.getElementById('zh-mm-loc');
          if (badge) badge.textContent = `Wybrano 3D: ${pt.nearestStationLabel}`;
          if (locInp) locInp.value = pt.nearestStationLabel;
        }
      });
      if (zhMiniCtrl && zoneMiniPlaceOpen) zhMiniCtrl.setPlacementMode(true);
    }

    document.getElementById('zh-mm-zoom-in')?.addEventListener('click', () => zhMiniCtrl?.zoomIn());
    document.getElementById('zh-mm-zoom-out')?.addEventListener('click', () => zhMiniCtrl?.zoomOut());
    document.getElementById('zh-mm-reset')?.addEventListener('click', () => zhMiniCtrl?.resetView());

    document.getElementById('zh-toggle-place-3d')?.addEventListener('click', () => {
      zoneMiniPlaceOpen = !zoneMiniPlaceOpen;
      if (!zoneMiniPlaceOpen) zoneMiniPickedPoint = null;
      renderZonesHubView(container, ctx);
    });

    document.getElementById('zh-mini-issue-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = (document.getElementById('zh-mm-title')?.value || '').trim();
      const location = (document.getElementById('zh-mm-loc')?.value || '').trim() || zone.shortName;
      const deptId = document.getElementById('zh-mm-dept')?.value || '';
      const priority = document.getElementById('zh-mm-prio')?.value || 'high';
      const remediation = (document.getElementById('zh-mm-rem')?.value || '').trim() || `Usunąć niezgodność w strefie ${zone.shortName}.`;
      if (!title || !deptId) {
        ctx.showToast(!deptId ? 'Wybierz dział odpowiedzialny z pełnej listy.' : 'Wpisz opis uwagi.', 'error');
        return;
      }
      const chosenDept = DEPARTMENTS_PALETTE.find((d) => d.id === deptId);
      const weightPct = priority === 'critical' ? 16 : priority === 'high' ? 12 : 8;
      const nextId = `CAPA-GDN-${String(105 + ctx.state.capa.length).padStart(3, '0')}`;
      const curUser = window.FlyAuAuth ? window.FlyAuAuth.getCurrentUser() : null;
      const beforePhoto = ctx.createSimulatedEvidencePhoto
        ? ctx.createSimulatedEvidencePhoto(title, location, chosenDept ? chosenDept.shortName : 'OPS', 'before')
        : '';
      ctx.state.capa.unshift({
        id: nextId,
        zoneId: zone.id,
        deptId,
        weightPct,
        category: chosenDept ? chosenDept.shortName : 'OPS',
        priority,
        title,
        remediation,
        owner: zone.defaultManager || 'Kierownik Strefy',
        department: chosenDept ? chosenDept.name : (curUser ? curUser.department : 'Operacje Terminalowe'),
        createdBy: curUser ? curUser.fullName : 'Audytor Terenowy',
        location,
        dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
        auditRef: null,
        status: 'open',
        beforePhoto,
        afterPhoto: '',
        miniPos: zoneMiniPickedPoint ? { x: zoneMiniPickedPoint.x, z: zoneMiniPickedPoint.z } : undefined
      });
      zoneMiniPlaceOpen = false;
      zoneMiniPickedPoint = null;
      ctx.saveState();
      if (ctx.renderSidebar) ctx.renderSidebar();
      renderZonesHubView(container, ctx);
      ctx.showToast(`Dodano ${nextId} bezpośrednio na modelu 3D strefy ${zone.shortName}.`);
    });

    if (ent && ent.animateStatisticsIn) ent.animateStatisticsIn(container);
  }

  // =========================================================================
  // 2. ZAKŁADKA "DZIAŁY" — DEDYKOWANY PROFIL DZIAŁU, ZESPÓŁ, SOP & TABLICA KAIZEN
  // =========================================================================
  function renderDepartmentsHubView(container, ctx) {
    window.FlyAuZoneMiniMap3D?.destroyActive?.();
    const ent = window.FlyAuEnterprise;
    const { deptAnalytics, allDeficiencies } = ctx.computeZoneDeptAnalytics();
    const { DEPARTMENTS_PALETTE, DEPARTMENT_PROFILES, resolveTemplateForZoneAndDept, inferDeptIdFromAuditOrCapa } = window.FlyAuData;

    const activeDeptId = ctx.getSelectedDeptsHubId();
    const activeDA =
      deptAnalytics.find((da) => da.dept.id === activeDeptId) ||
      deptAnalytics[0];
    if (!activeDA) return;

    const dept = activeDA.dept;
    const profile = (DEPARTMENT_PROFILES && DEPARTMENT_PROFILES[dept.id]) || {
      mission: `Realizacja audytów i standardów operacyjnych dla działu ${dept.name}.`,
      sops: [],
      seedTeam: []
    };

    // Build combined Team list: registered FlyAuAuth users in this dept + seedTeam
    const authUsers = window.FlyAuAuth ? window.FlyAuAuth.getUsers() : [];
    const teamMap = new Map();
    const addMember = (m, isRegistered = false) => {
      const key = String(m.email || m.fullName).toLowerCase();
      if (teamMap.has(key)) {
        if (isRegistered) teamMap.get(key).isRegistered = true;
        return;
      }
      // Count audits conducted by this person or matching name/dept
      const firstToken = String(m.fullName || '').split(' ').pop().toLowerCase();
      const count = ctx.state.audits.filter((a) => {
        const sameDept = (a.deptId || inferDeptIdFromAuditOrCapa(a)) === dept.id;
        const aud = String(a.auditor || '').toLowerCase();
        return sameDept && firstToken && aud.includes(firstToken);
      }).length;
      teamMap.set(key, {
        fullName: m.fullName,
        role: m.role || 'Audytor Działowy',
        email: m.email || '',
        isRegistered,
        auditsCount: count
      });
    };

    authUsers.forEach((u) => {
      const mappedId = inferDeptIdFromAuditOrCapa({ auditorDepartment: u.department });
      if (mappedId === dept.id || String(u.department || '').toLowerCase() === dept.name.toLowerCase()) {
        addMember(u, true);
      }
    });
    (profile.seedTeam || []).forEach((sm) => addMember(sm, false));
    const teamList = Array.from(teamMap.values());

    // Templates belonging to this department
    const deptTemplates = ctx.templates.filter((t) => {
      const tDept = inferDeptIdFromAuditOrCapa({ auditType: t.auditType, templateName: t.name, category: '' });
      return tDept === dept.id || t.id === dept.defaultTemplateId;
    });

    // Kaizen Ideas for this department
    const deptIdeas = (ctx.state.kaizenIdeas || [])
      .filter((k) => k.deptId === dept.id)
      .sort((a, b) => Number(b.votes || 0) - Number(a.votes || 0));

    // Department records across zones
    const deptRecordsAll = allDeficiencies.filter((d) => d.dept.id === dept.id);
    const deptOpenCount = deptRecordsAll.filter((d) => d.isOpen).length;
    const deptPerfectCount = deptRecordsAll.filter((d) => !d.isOpen).length;
    const filteredDeptRecords = deptRecordsAll.filter((d) => {
      if (deptHubFilter.zoneId !== 'all' && d.zoneId !== deptHubFilter.zoneId) return false;
      if (deptHubFilter.status === 'perfect' && d.isOpen) return false;
      if (deptHubFilter.status === 'open' && !d.isOpen) return false;
      return true;
    });

    const curUser = window.FlyAuAuth ? window.FlyAuAuth.getCurrentUser() : null;

    if (deptHubFilter.zoneId !== 'all' && ctx.zones.some((z) => z.id === deptHubFilter.zoneId)) {
      deptMiniMapZoneId = deptHubFilter.zoneId;
    } else if (!deptMiniMapZoneId || !ctx.zones.some((z) => z.id === deptMiniMapZoneId)) {
      const preferredZone = activeDA.segments[0]?.zoneId || ctx.zones[0]?.id;
      deptMiniMapZoneId = preferredZone;
    }
    const activeMiniZone = ctx.getZone(deptMiniMapZoneId);
    const activeMiniSeg = activeDA.segments.find((s) => s.zoneId === activeMiniZone.id) || activeDA.segments[0];
    const deptMiniPins = buildZoneMiniMapPins(activeMiniZone.id, {
      deptId: dept.id,
      records: deptRecordsAll,
      kaizenIdeas: deptIdeas,
      capaList: ctx.state.capa || []
    });
    const miniOkCnt = deptMiniPins.filter((p) => p.kind === 'ok').length;
    const miniKzCnt = deptMiniPins.filter((p) => p.kind === 'kaizen').length;
    const miniOpenCnt = deptMiniPins.filter((p) => p.kind === 'open').length;

    container.innerHTML = `
      <div class="animate-view space-y-6">
        <!-- Header -->
        <section class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span class="text-[11px] font-mono uppercase tracking-[0.14em] text-[#3B82F6] font-semibold">Profil Działu • Port Lotniczy Gdańsk (GDN)</span>
            <h1 class="text-2xl sm:text-[26px] font-bold tracking-tight text-[#0F172A] mt-0.5">
              ${escapeHtml(dept.name)}
            </h1>
            <p class="text-sm text-[#64748B] mt-0.5">
              Rozwiń zakładkę „Działy” w panelu po lewej, aby przełączyć dział.
            </p>
          </div>
          <button type="button" id="dh-open-auth-btn" class="btn-action-outline px-3.5 py-2 rounded-xl text-xs shrink-0">
            ${curUser ? `Profil: ${escapeHtml(curUser.fullName)}` : '👤 Dołącz do działu'}
          </button>
        </section>

        <!-- 1. WIZYTÓWKA DZIAŁU + WIELOKOLOROWY DONUT WG STREF -->
        <section class="exec-card p-6 space-y-6">
          <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
            <div class="flex items-start gap-3.5 min-w-0">
              <div
                class="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0"
                style="background-color:${dept.softBg}; border-color:${dept.softBorder};"
              >
                <span class="w-4 h-4 rounded-full" style="background-color:${dept.color};"></span>
              </div>
              <div class="min-w-0 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border" style="background-color:${dept.softBg}; border-color:${dept.softBorder}; color:${dept.textColor};">
                    ${escapeHtml(dept.auditPrefix)}
                  </span>
                  <span class="status-ok px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
                    ${activeDA.perfectZones}/${activeDA.segments.length} stref na 100%
                  </span>
                  <span class="text-xs font-mono text-[#64748B]">Otwarte braki: <strong class="text-[#0F172A]">${activeDA.totalOpen}</strong></span>
                </div>
                <h2 class="text-xl font-bold text-[#0F172A]">${escapeHtml(dept.name)}</h2>
                <p class="text-xs sm:text-sm text-[#475569]">${escapeHtml(profile.mission)}</p>
              </div>
            </div>

            <button
              type="button"
              id="dh-start-dept-audit"
              class="btn-primary-flat px-4 py-2.5 rounded-xl text-xs inline-flex items-center gap-1.5 shrink-0"
            >
              <span>✈</span>
              <span>Nowy audyt tego działu</span>
            </button>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div class="lg:col-span-4 flex flex-col items-center justify-center p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
              ${
                ent
                  ? ent.renderMultiSegmentDonut({
                      donutId: `hub-dept-${dept.id}`,
                      zoneId: dept.id,
                      zoneName: dept.shortName,
                      overallScore: activeDA.overallScore,
                      segments: activeDA.segments,
                      size: 184
                    })
                  : `<span class="font-mono text-2xl font-bold">${activeDA.overallScore}%</span>`
              }
              <p class="text-[11px] text-[#64748B] text-center mt-2">
                Wynik działu w każdej ze stref GDN. Kliknij strefę, aby filtrować zadania poniżej.
              </p>
            </div>

            <div class="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              ${activeDA.segments
                .map((seg) => {
                  const isZoneActive = deptHubFilter.zoneId === seg.zoneId;
                  return `
                    <button
                      type="button"
                      data-donut-key="hub-dept-${dept.id}"
                      data-seg-key="${seg.zoneId}"
                      data-donut-zone="${seg.zoneId}"
                      data-donut-zone-name="${escapeHtml(seg.zoneName)}"
                      data-donut-dept-id="${dept.id}"
                      data-donut-dept-name="${escapeHtml(dept.name)}"
                      data-donut-short="${escapeHtml(seg.shortName)}"
                      data-donut-color="${seg.color}"
                      data-donut-score="${seg.score}"
                      data-donut-missing="${seg.missingPct}"
                      data-donut-open="${seg.openCount}"
                      class="p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer hover:border-[#93C5FD]"
                      style="background-color:${isZoneActive ? seg.softBg : '#FFFFFF'}; border-color:${isZoneActive ? seg.color : '#E2E8F0'};"
                    >
                      <div class="flex items-center gap-2 min-w-0">
                        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color:${seg.color};"></span>
                        <span class="text-xs font-bold text-[#0F172A] truncate">${escapeHtml(seg.zoneName)}</span>
                      </div>
                      <span class="font-mono text-xs font-bold shrink-0" style="color:${seg.textColor};">
                        ${seg.score}% ${seg.score === 100 ? '★' : ''}
                      </span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        </section>

        <!-- 2. ZESPÓŁ I AUDYTORZY DZIAŁU -->
        <section class="exec-card p-5 sm:p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-base font-bold text-[#0F172A]">Zespół i audytorzy działu (${teamList.length})</h3>
              <p class="text-xs text-[#64748B]">Osoby przypisane do tego działu (w tym konta utworzone w aplikacji) oraz liczba ich kontroli.</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            ${teamList
              .map((m) => {
                const initials = window.FlyAuAuth ? window.FlyAuAuth.getInitials(m.fullName) : m.fullName.slice(0, 2).toUpperCase();
                return `
                  <div class="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                      <div class="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border" style="background-color:${dept.softBg}; border-color:${dept.softBorder}; color:${dept.textColor};">
                        ${escapeHtml(initials)}
                      </div>
                      <div class="min-w-0">
                        <div class="text-xs font-bold text-[#0F172A] truncate">${escapeHtml(m.fullName)}</div>
                        <div class="text-[11px] text-[#64748B] truncate">${escapeHtml(m.role)}</div>
                      </div>
                    </div>
                    <div class="text-right shrink-0">
                      <span class="font-mono text-xs font-bold text-[#0F172A] block">${m.auditsCount}</span>
                      <span class="text-[10px] text-[#64748B]">kontroli</span>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>

        <!-- 2. PODGLĄD 3D STREFY W KONTEKŚCIE DZIAŁU -->
        <section class="exec-card p-5 sm:p-6 space-y-4">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <span class="text-[10px] font-mono font-semibold uppercase tracking-wider" style="color:${dept.color};">CUTAWAY 3D • KONTEKST: ${escapeHtml(dept.name)}</span>
              <h3 class="text-base sm:text-lg font-bold text-[#0F172A]">Podgląd 3D Strefy: ${escapeHtml(activeMiniZone.shortName)}</h3>
              <p class="text-xs text-[#64748B]">Pinezki i podświetlenia stanowisk są automatycznie przefiltrowane wyłącznie dla działu ${escapeHtml(dept.shortName)}.</p>
            </div>
            <div class="flex flex-wrap items-center gap-3 text-[11px] text-[#475569]">
              <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-[#10B981]"></span> 100% Zgodność (${miniOkCnt})</span>
              <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-[#3B82F6]"></span> Kaizen (${miniKzCnt})</span>
              <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-[#F59E0B]"></span> Do poprawy (${miniOpenCnt})</span>
            </div>
          </div>

          <div class="flex flex-wrap gap-1.5">
            ${activeDA.segments
              .map((seg) => {
                const isSel = seg.zoneId === activeMiniZone.id;
                return `
                  <button
                    type="button"
                    data-dh-mini-zone="${seg.zoneId}"
                    class="px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      isSel ? 'text-[#0F172A]' : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#93C5FD]'
                    }"
                    style="${isSel ? `background-color:${dept.softBg}; border-color:${dept.color};` : ''}"
                  >
                    <span class="truncate">${escapeHtml(seg.shortName)}</span>
                    <span class="font-mono text-[10px] font-bold" style="color:${seg.score === 100 ? '#047857' : seg.textColor};">${seg.score}%</span>
                  </button>
                `;
              })
              .join('')}
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div class="lg:col-span-8 relative">
              <div id="dh-minimap-3d" class="zone-minimap-stage"></div>
              <div class="absolute top-2.5 right-2.5 z-20 flex items-center gap-1">
                <button type="button" id="dh-mm-zoom-in" title="Przybliż" class="map3d-hud-btn w-7 h-7 rounded-lg text-xs flex items-center justify-center">+</button>
                <button type="button" id="dh-mm-zoom-out" title="Oddal" class="map3d-hud-btn w-7 h-7 rounded-lg text-xs flex items-center justify-center">−</button>
                <button type="button" id="dh-mm-reset" title="Resetuj widok" class="map3d-hud-btn px-2 py-1 rounded-lg text-[10.5px]">↺</button>
              </div>
              <div class="absolute bottom-2 left-2.5 z-20 pointer-events-none px-2 py-0.5 rounded-md bg-white/90 border border-[#E2E8F0] text-[10px] text-[#475569]">
                🖱 Obracaj 360° • Zoom • Kliknij pinezkę 3D, aby przewinąć do punktu
              </div>
            </div>

            <div class="lg:col-span-4 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col justify-between gap-4">
              <div class="space-y-3">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-bold text-[#0F172A]">${escapeHtml(activeMiniZone.shortName)}</span>
                  <span class="font-mono text-sm font-bold px-2 py-0.5 rounded-full ${activeMiniSeg && activeMiniSeg.score === 100 ? 'status-ok' : 'status-info'}">${activeMiniSeg ? activeMiniSeg.score : 100}%</span>
                </div>
                <p class="text-xs text-[#475569]">${escapeHtml(activeMiniZone.description)}</p>
                <div class="grid grid-cols-3 gap-2 text-center pt-1">
                  <div class="p-2 rounded-lg bg-white border border-[#E2E8F0]">
                    <span class="font-mono text-sm font-bold text-[#047857] block">${miniOkCnt}</span>
                    <span class="text-[10px] text-[#64748B]">100% Std</span>
                  </div>
                  <div class="p-2 rounded-lg bg-white border border-[#E2E8F0]">
                    <span class="font-mono text-sm font-bold text-[#2563EB] block">${miniKzCnt}</span>
                    <span class="text-[10px] text-[#64748B]">Kaizen</span>
                  </div>
                  <div class="p-2 rounded-lg bg-white border border-[#E2E8F0]">
                    <span class="font-mono text-sm font-bold text-[#B45309] block">${miniOpenCnt}</span>
                    <span class="text-[10px] text-[#64748B]">Uwagi</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-hub-start-audit
                data-zone-id="${activeMiniZone.id}"
                data-dept-id="${dept.id}"
                class="btn-primary-flat w-full px-4 py-2.5 rounded-xl text-xs"
              >
                ✈ Rozpocznij audyt (${escapeHtml(activeMiniZone.shortName)})
              </button>
            </div>
          </div>
        </section>

        <!-- 3. RZECZY DZIAŁOWE: SOP + SZABLONY | TABLICA USPRAWNIEŃ KAIZEN -->
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <!-- Left: SOPs & Checklists -->
          <div class="lg:col-span-5 exec-card p-5 sm:p-6 space-y-4">
            <div>
              <h3 class="text-base font-bold text-[#0F172A]">Standardy SOP i Checklisty</h3>
              <p class="text-xs text-[#64748B]">Instrukcje operacyjne i listy pytań przypisane do działu ${escapeHtml(dept.shortName)}.</p>
            </div>

            <div class="space-y-2.5">
              ${(profile.sops || [])
                .map(
                  (sop) => `
                    <div class="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                      <div class="flex items-center justify-between gap-2">
                        <span class="font-mono text-[10px] font-bold text-[#2563EB]">${escapeHtml(sop.code)}</span>
                        <span class="status-info px-2 py-0.5 rounded-full text-[10px] font-semibold">${escapeHtml(sop.tag)}</span>
                      </div>
                      <p class="text-xs font-bold text-[#0F172A]">${escapeHtml(sop.title)}</p>
                      <p class="text-[11px] text-[#475569] leading-relaxed">${escapeHtml(sop.summary)}</p>
                    </div>
                  `
                )
                .join('')}
            </div>

            <div class="pt-2 border-t border-[#E2E8F0] space-y-2">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-[#0F172A]">Checklisty działowe (${deptTemplates.length})</span>
                <button type="button" data-nav="builder" class="text-[11px] font-semibold text-[#3B82F6] hover:underline cursor-pointer">Edytor pytań →</button>
              </div>
              ${deptTemplates
                .slice(0, 4)
                .map(
                  (tpl) => `
                    <div class="p-2.5 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-between gap-2">
                      <div class="min-w-0">
                        <p class="text-xs font-semibold text-[#0F172A] truncate">${escapeHtml(tpl.name)}</p>
                        <span class="text-[10px] font-mono text-[#64748B]">${escapeHtml(tpl.code)} • ${tpl.items.length} pkt</span>
                      </div>
                      <div class="flex items-center gap-1 shrink-0">
                        <button type="button" data-dh-launch-tpl="${tpl.id}" class="btn-primary-flat px-2.5 py-1 rounded-lg text-[11px]">✈ Start</button>
                        <button type="button" data-action="edit-template" data-template-id="${tpl.id}" class="btn-action-outline px-2 py-1 rounded-lg text-[11px]" title="Edytuj">✎</button>
                      </div>
                    </div>
                  `
                )
                .join('')}
            </div>
          </div>

          <!-- Right: Tablica Usprawnień Kaizen -->
          <div class="lg:col-span-7 exec-card p-5 sm:p-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-base font-bold text-[#0F172A]">Tablica usprawnień Kaizen</h3>
                <p class="text-xs text-[#64748B]">Pomysły pracowników działu z głosowaniem i statusem wdrożenia.</p>
              </div>
              <button type="button" id="dh-toggle-kaizen-form" class="btn-primary-flat px-3.5 py-1.5 rounded-xl text-xs">
                ${kaizenFormOpen ? 'Anuluj' : '+ Zgłoś pomysł Kaizen'}
              </button>
            </div>

            ${
              kaizenFormOpen
                ? `
                  <form id="dh-kaizen-form" class="drawer-reveal p-4 rounded-xl bg-[#F8FAFC] border border-[#BFDBFE] space-y-3">
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label class="block text-[11px] font-semibold text-[#0F172A] mb-1">Tytuł usprawnienia *</label>
                        <input id="dh-kz-title" type="text" required placeholder="np. Czytelniejsze oznaczenie wózków w strefie..." class="w-full px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs focus:outline-none focus:border-[#60A5FA]" />
                      </div>
                      <div>
                        <label class="block text-[11px] font-semibold text-[#0F172A] mb-1">Strefa GDN *</label>
                        <select id="dh-kz-zone" required class="w-full px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs font-medium">
                          <option value="">— Wybierz strefę z pełnej listy —</option>
                          ${ctx.zones.map((z) => `<option value="${z.id}">${escapeHtml(z.name)}</option>`).join('')}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label class="block text-[11px] font-semibold text-[#0F172A] mb-1">Opis korzyści (dla zespołu / pasażerów)</label>
                      <textarea id="dh-kz-desc" rows="2" placeholder="Co ułatwi albo poprawi ten pomysł na stanowisku?" class="w-full px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs focus:outline-none focus:border-[#60A5FA]"></textarea>
                    </div>
                    <div class="flex justify-end">
                      <button type="submit" class="btn-primary-flat px-4 py-1.5 rounded-lg text-xs">Dodaj na tablicę Kaizen</button>
                    </div>
                  </form>
                `
                : ''
            }

            <div class="space-y-2.5">
              ${
                deptIdeas.length === 0
                  ? `<p class="text-xs text-[#64748B] py-4 text-center">Brak pomysłów w tym dziale — zgłoś pierwszą propozycję usprawnienia.</p>`
                  : deptIdeas
                      .map((idea) => {
                        const z = ctx.getZone(idea.zoneId);
                        const stMeta =
                          idea.status === 'implemented'
                            ? { cls: 'status-ok', label: 'Wdrożono ✓' }
                            : idea.status === 'review'
                            ? { cls: 'status-warn', label: 'W analizie' }
                            : { cls: 'status-info', label: 'Nowy pomysł' };
                        return `
                          <div data-kaizen-card-id="${escapeHtml(idea.id)}" class="p-3.5 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#93C5FD] transition-colors flex items-start justify-between gap-3">
                            <div class="space-y-1 min-w-0 flex-1">
                              <div class="flex flex-wrap items-center gap-2">
                                <span class="px-2 py-0.5 rounded-md bg-[#F1F5F9] border border-[#E2E8F0] text-[10px] font-bold text-[#0F172A]">${escapeHtml(z ? z.shortName : 'GDN')}</span>
                                <button
                                  type="button"
                                  data-kz-cycle-status="${idea.id}"
                                  title="Kliknij, aby zmienić status wdrożenia"
                                  class="${stMeta.cls} px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer"
                                >
                                  ${stMeta.label}
                                </button>
                              </div>
                              <p class="text-xs sm:text-sm font-bold text-[#0F172A]">${escapeHtml(idea.title)}</p>
                              ${idea.description ? `<p class="text-xs text-[#475569]">${escapeHtml(idea.description)}</p>` : ''}
                              <span class="text-[10px] text-[#64748B] block">Autor: ${escapeHtml(idea.author)}</span>
                            </div>

                            <button
                              type="button"
                              data-kz-vote="${idea.id}"
                              title="Poprzyj pomysł"
                              class="px-3 py-2 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] text-[#1D4ED8] text-xs font-mono font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                            >
                              <span>👍</span>
                              <span>${Number(idea.votes || 0)}</span>
                            </button>
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>
          </div>
        </section>

        <!-- 4. ZADANIA I WDROŻENIA DZIAŁU -->
        <section id="dept-hub-records" class="exec-card p-5 sm:p-6 space-y-4">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 class="text-base font-bold text-[#0F172A]">Zadania i wdrożenia działu — ${escapeHtml(dept.shortName)}</h3>
              <p class="text-xs text-[#64748B] mt-0.5">Wyłącznie otwarte działania „Przed i Po” oraz 100% utrzymane standardy dla tego działu.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <div class="aero-tab-track">
                <button type="button" data-dh-status="all" class="aero-tab px-3 py-1 text-xs ${deptHubFilter.status === 'all' ? 'active' : ''}">Wszystkie (${deptRecordsAll.length})</button>
                <button type="button" data-dh-status="perfect" class="aero-tab px-3 py-1 text-xs ${deptHubFilter.status === 'perfect' ? 'active' : ''}">100% Zgodność (${deptPerfectCount})</button>
                <button type="button" data-dh-status="open" class="aero-tab px-3 py-1 text-xs ${deptHubFilter.status === 'open' ? 'active' : ''}">Do poprawy (${deptOpenCount})</button>
              </div>
              ${
                deptHubFilter.zoneId !== 'all' || deptHubFilter.status !== 'all'
                  ? `<button type="button" id="dh-reset-filter" class="btn-action-outline px-2.5 py-1 rounded-lg text-xs">Wszystkie strefy</button>`
                  : ''
              }
            </div>
          </div>

          ${renderRecordListHTML(filteredDeptRecords, { showZone: true, showDept: false, contextDeptId: dept.id })}
        </section>
      </div>
    `;

    document.getElementById('dh-open-auth-btn')?.addEventListener('click', () => {
      if (window.FlyAuAuth && window.FlyAuAuth.getCurrentUser()) ctx.openAuditorProfile();
      else ctx.openAuthModal('register');
    });

    document.getElementById('dh-start-dept-audit')?.addEventListener('click', () => {
      const targetZoneId = deptHubFilter.zoneId !== 'all' ? deptHubFilter.zoneId : '';
      if (ctx.openAuditWizard) {
        ctx.openAuditWizard({ deptId: dept.id, zoneId: targetZoneId });
      } else {
        ctx.openAuditStudio({ zoneId: targetZoneId, deptId: dept.id });
      }
    });

    container.querySelectorAll('[data-dh-launch-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tplId = btn.getAttribute('data-dh-launch-tpl');
        if (ctx.openAuditWizard) {
          ctx.openAuditWizard({ deptId: dept.id, templateId: tplId });
        } else {
          ctx.openAuditStudio({ templateId: tplId, deptId: dept.id });
        }
      });
    });

    document.getElementById('dh-toggle-kaizen-form')?.addEventListener('click', () => {
      kaizenFormOpen = !kaizenFormOpen;
      renderDepartmentsHubView(container, ctx);
    });

    document.getElementById('dh-kaizen-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('dh-kz-title')?.value.trim();
      const zoneId = document.getElementById('dh-kz-zone')?.value || '';
      const description = document.getElementById('dh-kz-desc')?.value.trim() || '';
      if (!title || !zoneId) {
        ctx.showToast('Wybierz strefę GDN z listy i podaj tytuł usprawnienia.', 'error');
        return;
      }
      const author = curUser ? `${curUser.fullName} (${curUser.department})` : `Pracownik (${dept.shortName})`;
      if (!Array.isArray(ctx.state.kaizenIdeas)) ctx.state.kaizenIdeas = [];
      ctx.state.kaizenIdeas.unshift({
        id: `KZN-${Date.now()}`,
        deptId: dept.id,
        zoneId,
        title,
        description,
        author,
        status: 'new',
        votes: 1,
        createdAt: new Date().toISOString()
      });
      ctx.saveState();
      kaizenFormOpen = false;
      renderDepartmentsHubView(container, ctx);
      ctx.showToast('Dodano pomysł Kaizen na tablicę działu.');
    });

    container.querySelectorAll('[data-kz-vote]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-kz-vote');
        const idea = (ctx.state.kaizenIdeas || []).find((x) => x.id === id);
        if (!idea) return;
        idea.votes = Number(idea.votes || 0) + 1;
        ctx.saveState();
        renderDepartmentsHubView(container, ctx);
      });
    });

    container.querySelectorAll('[data-kz-cycle-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-kz-cycle-status');
        const idea = (ctx.state.kaizenIdeas || []).find((x) => x.id === id);
        if (!idea) return;
        const nextMap = { new: 'review', review: 'implemented', implemented: 'new' };
        idea.status = nextMap[idea.status] || 'review';
        ctx.saveState();
        renderDepartmentsHubView(container, ctx);
        ctx.showToast('Zaktualizowano status pomysłu Kaizen.', 'info');
      });
    });

    container.querySelectorAll('[data-dh-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        deptHubFilter.status = btn.getAttribute('data-dh-status') || 'all';
        renderDepartmentsHubView(container, ctx);
      });
    });

    document.getElementById('dh-reset-filter')?.addEventListener('click', () => {
      deptHubFilter = { status: 'all', zoneId: 'all' };
      renderDepartmentsHubView(container, ctx);
    });

    container.querySelectorAll('[data-hub-start-audit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const zId = btn.getAttribute('data-zone-id') || '';
        const dId = btn.getAttribute('data-dept-id') || '';
        if (ctx.openAuditWizard) {
          ctx.openAuditWizard({ zoneId: zId, deptId: dId });
        } else {
          ctx.openAuditStudio({ zoneId: zId, deptId: dId });
        }
      });
    });

    wireMultiDonutInteractions(container, (el) => {
      const clickedZone = el.getAttribute('data-donut-zone') || 'all';
      deptHubFilter.zoneId = deptHubFilter.zoneId === clickedZone ? 'all' : clickedZone;
      deptHubFilter.status = 'all';
      if (clickedZone !== 'all') deptMiniMapZoneId = clickedZone;
      renderDepartmentsHubView(container, ctx);
      const sec = document.getElementById('dept-hub-records');
      if (sec) {
        sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        sec.classList.add('highlight-flash');
      }
    });

    container.querySelectorAll('[data-dh-mini-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        deptMiniMapZoneId = btn.getAttribute('data-dh-mini-zone');
        deptHubFilter.zoneId = deptMiniMapZoneId;
        renderDepartmentsHubView(container, ctx);
      });
    });

    const dhMiniVp = document.getElementById('dh-minimap-3d');
    let dhMiniCtrl = null;
    if (dhMiniVp && window.FlyAuZoneMiniMap3D) {
      dhMiniCtrl = window.FlyAuZoneMiniMap3D.mount({
        viewportEl: dhMiniVp,
        zoneId: activeMiniZone.id,
        zoneName: activeMiniZone.name,
        pins: deptMiniPins,
        allowAddPin: false,
        onSelectPin: (pin) => {
          scrollToAndHighlightRecord(container, pin);
        }
      });
    }

    document.getElementById('dh-mm-zoom-in')?.addEventListener('click', () => dhMiniCtrl?.zoomIn());
    document.getElementById('dh-mm-zoom-out')?.addEventListener('click', () => dhMiniCtrl?.zoomOut());
    document.getElementById('dh-mm-reset')?.addEventListener('click', () => dhMiniCtrl?.resetView());

    if (ent && ent.animateStatisticsIn) ent.animateStatisticsIn(container);
  }

  window.FlyAuHubs = {
    renderZonesHubView,
    renderDepartmentsHubView
  };
})();
