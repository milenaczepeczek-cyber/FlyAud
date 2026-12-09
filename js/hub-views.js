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
            return `
              <div class="deficiency-row p-4 space-y-3">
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
    const ent = window.FlyAuEnterprise;
    const { zoneAnalytics, allDeficiencies } = ctx.computeZoneDeptAnalytics();

    // Order flagship 5 zones first, then remaining zones
    const preferredOrder = ['kissfly', 'security', 'gates', 'bhs', 'landside'];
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
              Strefy Lotniska
            </h1>
            <p class="text-sm text-[#64748B] mt-0.5">
              Wybierz jedną strefę powyżej, aby przejrzeć jej wyniki działów oraz pełny wykaz 100% standardów i braków.
            </p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button type="button" data-action="quick-new-zone" class="btn-action-outline px-3 py-2 rounded-xl text-xs">
              + Nowa strefa
            </button>
          </div>
        </section>

        <!-- Scrollable Zone Pills Bar -->
        <div class="overflow-x-auto pb-1">
          <div class="inline-flex items-center gap-2 min-w-full">
            ${orderedZoneAnalytics
              .map((za) => {
                const isActive = za.zone.id === zone.id;
                return `
                  <button
                    type="button"
                    data-hub-select-zone="${za.zone.id}"
                    class="px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#EFF6FF] border-[#60A5FA] text-[#1D4ED8]'
                        : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#93C5FD] hover:text-[#0F172A]'
                    }"
                  >
                    <span>${escapeHtml(za.zone.shortName)}</span>
                    <span class="font-mono text-[11px] px-1.5 py-0.5 rounded-full ${
                      isActive ? 'bg-[#DBEAFE] text-[#1D4ED8]' : 'bg-[#F1F5F9] text-[#475569]'
                    }">${za.overallScore}%</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>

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

          <!-- Multi-segment Donut + Clickable Department Results Grid -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div class="lg:col-span-4 flex flex-col items-center justify-center p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
              ${
                ent
                  ? ent.renderMultiSegmentDonut({
                      donutId: `hub-zone-${zone.id}`,
                      zoneId: zone.id,
                      zoneName: zone.shortName,
                      overallScore: activeZA.overallScore,
                      segments: activeZA.segments.map((s) => ({ ...s, segKey: s.deptId, zoneId: zone.id, zoneName: zone.shortName })),
                      size: 184
                    })
                  : `<span class="font-mono text-2xl font-bold">${activeZA.overallScore}%</span>`
              }
              <p class="text-[11px] text-[#64748B] text-center mt-2">
                Najedź na segment, aby zobaczyć wynik działu, lub kliknij poniżej, by przefiltrować listę.
              </p>
            </div>

            <div class="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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

    container.querySelectorAll('[data-hub-select-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.setSelectedZonesHubId(btn.getAttribute('data-hub-select-zone'));
        zoneHubFilter = { status: 'all', deptId: 'all' };
        renderZonesHubView(container, ctx);
      });
    });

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
        ctx.openAuditStudio({
          zoneId: btn.getAttribute('data-zone-id'),
          deptId: btn.getAttribute('data-dept-id')
        });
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

    if (ent && ent.animateStatisticsIn) ent.animateStatisticsIn(container);
  }

  // =========================================================================
  // 2. ZAKŁADKA "DZIAŁY" — DEDYKOWANY PROFIL DZIAŁU, ZESPÓŁ, SOP & TABLICA KAIZEN
  // =========================================================================
  function renderDepartmentsHubView(container, ctx) {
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

    container.innerHTML = `
      <div class="animate-view space-y-6">
        <!-- Header -->
        <section class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span class="text-[11px] font-mono uppercase tracking-[0.14em] text-[#3B82F6] font-semibold">Profile Działów • Port Lotniczy Gdańsk (GDN)</span>
            <h1 class="text-2xl sm:text-[26px] font-bold tracking-tight text-[#0F172A] mt-0.5">
              Działy Audytowe
            </h1>
            <p class="text-sm text-[#64748B] mt-0.5">
              Wybierz dział z kolorowego paska, aby otworzyć jego wizytówkę, zespół, standardy SOP, tablicę Kaizen i zadania.
            </p>
          </div>
          <button type="button" id="dh-open-auth-btn" class="btn-action-outline px-3.5 py-2 rounded-xl text-xs shrink-0">
            ${curUser ? `Profil: ${escapeHtml(curUser.fullName)}` : '👤 Dołącz do działu'}
          </button>
        </section>

        <!-- Scrollable Colored Department Tabs -->
        <div class="overflow-x-auto pb-1">
          <div class="inline-flex items-center gap-2 min-w-full">
            ${DEPARTMENTS_PALETTE.map((d) => {
              const isSelected = d.id === dept.id;
              const da = deptAnalytics.find((x) => x.dept.id === d.id);
              const avg = da ? da.overallScore : 100;
              return `
                <button
                  type="button"
                  data-hub-select-dept="${d.id}"
                  class="px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer"
                  style="background-color:${isSelected ? d.softBg : '#FFFFFF'}; border-color:${isSelected ? d.color : '#E2E8F0'}; color:${isSelected ? d.textColor : '#475569'};"
                >
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color:${d.color};"></span>
                  <span>${escapeHtml(d.shortName)}</span>
                  <span class="font-mono text-[11px] font-bold">${avg}%</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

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
                        <label class="block text-[11px] font-semibold text-[#0F172A] mb-1">Strefa GDN</label>
                        <select id="dh-kz-zone" class="w-full px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs font-medium">
                          ${ctx.zones.map((z) => `<option value="${z.id}">${escapeHtml(z.shortName)}</option>`).join('')}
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
                          <div class="p-3.5 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#93C5FD] transition-colors flex items-start justify-between gap-3">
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

    container.querySelectorAll('[data-hub-select-dept]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.setSelectedDeptsHubId(btn.getAttribute('data-hub-select-dept'));
        deptHubFilter = { status: 'all', zoneId: 'all' };
        kaizenFormOpen = false;
        renderDepartmentsHubView(container, ctx);
      });
    });

    document.getElementById('dh-open-auth-btn')?.addEventListener('click', () => {
      if (window.FlyAuAuth && window.FlyAuAuth.getCurrentUser()) ctx.openAuditorProfile();
      else ctx.openAuthModal('register');
    });

    document.getElementById('dh-start-dept-audit')?.addEventListener('click', () => {
      const targetZoneId = deptHubFilter.zoneId !== 'all' ? deptHubFilter.zoneId : ctx.zones[0]?.id;
      const tpl = resolveTemplateForZoneAndDept(targetZoneId, dept.id, ctx.templates);
      ctx.openAuditStudio({ zoneId: targetZoneId, templateId: tpl ? tpl.id : dept.defaultTemplateId, deptId: dept.id });
    });

    container.querySelectorAll('[data-dh-launch-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tplId = btn.getAttribute('data-dh-launch-tpl');
        ctx.openAuditStudio({ templateId: tplId, deptId: dept.id });
      });
    });

    document.getElementById('dh-toggle-kaizen-form')?.addEventListener('click', () => {
      kaizenFormOpen = !kaizenFormOpen;
      renderDepartmentsHubView(container, ctx);
    });

    document.getElementById('dh-kaizen-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('dh-kz-title')?.value.trim();
      const zoneId = document.getElementById('dh-kz-zone')?.value || 'kissfly';
      const description = document.getElementById('dh-kz-desc')?.value.trim() || '';
      if (!title) return;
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
        ctx.openAuditStudio({
          zoneId: btn.getAttribute('data-zone-id'),
          deptId: btn.getAttribute('data-dept-id')
        });
      });
    });

    wireMultiDonutInteractions(container, (el) => {
      const clickedZone = el.getAttribute('data-donut-zone') || 'all';
      deptHubFilter.zoneId = deptHubFilter.zoneId === clickedZone ? 'all' : clickedZone;
      deptHubFilter.status = 'all';
      renderDepartmentsHubView(container, ctx);
      const sec = document.getElementById('dept-hub-records');
      if (sec) {
        sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        sec.classList.add('highlight-flash');
      }
    });

    if (ent && ent.animateStatisticsIn) ent.animateStatisticsIn(container);
  }

  window.FlyAuHubs = {
    renderZonesHubView,
    renderDepartmentsHubView
  };
})();
