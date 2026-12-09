/* FlyAu — Enterprise Loop Module:
   - Recidivism Detector ("Problem powtarzalny")
   - Flat Circular Donut Gauges & Sparklines (Reference UI 1:1)
   - Proof of Fix ("Przed i Po") Verification View
   - Interactive Terminal T2 GDN Heatmap (with custom floorplan upload & pin drops)
   - Executive Summary AI & Distraction-Free Boardroom Mode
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

  function extractKeywords(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-ząćęłńóśźż0-9\s]/gi, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4);
  }

  // =========================================================================
  // 1. RECIDIVISM DETECTOR ("PROBLEM POWTARZALNY")
  // =========================================================================
  function analyzeRecidivism(audits, capa) {
    const zoneFindings = new Map(); // zoneId -> list of { itemId, category, text, words, auditId }
    (audits || []).forEach((audit) => {
      if (!zoneFindings.has(audit.zoneId)) zoneFindings.set(audit.zoneId, []);
      const bucket = zoneFindings.get(audit.zoneId);
      (audit.items || [])
        .filter((it) => it.status === 'fail')
        .forEach((it) => {
          bucket.push({
            auditId: audit.id,
            itemId: it.id,
            category: String(it.category || 'OPS'),
            words: extractKeywords(`${it.text} ${it.note}`)
          });
        });
    });

    function checkMatchCount(zoneId, itemId, category, text) {
      const list = zoneFindings.get(zoneId) || [];
      const auditIds = new Set();
      const targetWords = new Set(extractKeywords(text));
      list.forEach((entry) => {
        const sameId = itemId && entry.itemId === itemId;
        const overlap = entry.words.filter((w) => targetWords.has(w)).length;
        const sameCatOverlap = entry.category === category && overlap >= 2;
        if (sameId || overlap >= 3 || sameCatOverlap) {
          auditIds.add(entry.auditId);
        }
      });
      return auditIds.size;
    }

    const recurringCapaIds = new Set();
    const recurringZoneIds = new Set();

    (capa || []).forEach((c) => {
      const hits = checkMatchCount(c.zoneId, null, c.category, `${c.title} ${c.remediation}`);
      const mentionsRepeat = /powtarz|kolejn|ponowni|recydyw/i.test(`${c.title} ${c.remediation}`);
      if (hits >= 2 || mentionsRepeat) {
        recurringCapaIds.add(c.id);
        recurringZoneIds.add(c.zoneId);
      }
    });

    zoneFindings.forEach((entries, zId) => {
      const byId = new Map();
      entries.forEach((e) => {
        if (!byId.has(e.itemId)) byId.set(e.itemId, new Set());
        byId.get(e.itemId).add(e.auditId);
      });
      byId.forEach((set) => {
        if (set.size >= 2) recurringZoneIds.add(zId);
      });
    });

    return {
      recurringCapaIds,
      recurringZoneIds,
      isCapaRecurring(c) {
        return recurringCapaIds.has(c.id);
      },
      isZoneRecurring(zoneId) {
        return recurringZoneIds.has(zoneId);
      },
      isCheckpointRecurring(zoneId, item) {
        return checkMatchCount(zoneId, item.id, item.category, `${item.text} ${item.note}`) >= 2;
      }
    };
  }

  function renderRecidivismBadge(label = 'Problem powtarzalny') {
    return `<span class="recidivism-badge inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold">↻ ${escapeHtml(label)}</span>`;
  }

  // =========================================================================
  // 2. FLAT MINIMALIST DONUT GAUGES & SPARKLINES (REFERENCE SCREENSHOT 1:1)
  // =========================================================================
  function renderDepartmentLegend(departments, activeDeptId = 'all', attrName = '') {
    return `
      <div class="bg-white border border-[#E2E8F0] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div class="flex flex-wrap items-center gap-2 sm:gap-3">
          <span class="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Legenda kolorów działów:</span>
          ${(departments || [])
            .map((dept) => {
              const isSelected = activeDeptId === dept.id;
              const isDimmed = activeDeptId !== 'all' && !isSelected;
              const tag = attrName ? 'button' : 'span';
              const attr = attrName ? `type="button" ${attrName}="${dept.id}"` : '';
              return `
                <${tag}
                  ${attr}
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-opacity ${
                    attrName ? 'cursor-pointer' : ''
                  } ${isDimmed ? 'opacity-45' : 'opacity-100'}"
                  style="background-color:${dept.softBg}; border-color:${isSelected ? dept.color : dept.softBorder}; color:${dept.textColor};"
                >
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color:${dept.color};"></span>
                  <span>${escapeHtml(dept.name)}</span>
                </${tag}>
              `;
            })
            .join('')}
        </div>
        ${
          attrName && activeDeptId !== 'all'
            ? `<button type="button" ${attrName}="all" class="btn-action-outline px-2.5 py-1 rounded-lg text-[11px]">Wszystkie działy</button>`
            : ''
        }
      </div>
    `;
  }

  function renderMultiSegmentDonut({ donutId, zoneId, zoneName, overallScore, segments, size = 152 }) {
    const segList = Array.isArray(segments) && segments.length ? segments : [];
    const keyId = donutId || zoneId;
    const strokeW = 16;
    const r = (size - strokeW - 10) / 2;
    const cx = size / 2;
    const cy = size / 2;
    const circ = 2 * Math.PI * r;
    const gapLen = segList.length > 5 ? 2 : 3.5;
    const usableCirc = Math.max(10, circ - gapLen * segList.length);

    // Weight segment arc lengths proportionally by score (min weight so all segments stay readable & hoverable)
    const weights = segList.map((s) => Math.max(30, Number(s.score || 0)));
    const totalWeight = Math.max(1, weights.reduce((a, b) => a + b, 0));

    let accumLen = 0;
    const arcsHtml = segList
      .map((seg, idx) => {
        const arcLen = +(usableCirc * (weights[idx] / totalWeight)).toFixed(2);
        const offset = +(-accumLen).toFixed(2);
        accumLen += arcLen + gapLen;
        const segKey = seg.segKey || seg.deptId;
        const segZoneId = seg.zoneId || zoneId;
        const segZoneName = seg.zoneName || zoneName;
        return `
          <circle
            cx="${cx}"
            cy="${cy}"
            r="${r}"
            fill="none"
            stroke="${seg.color}"
            stroke-width="${strokeW}"
            stroke-linecap="butt"
            stroke-dasharray="0 ${circ.toFixed(2)}"
            data-target-dasharray="${arcLen} ${+(circ - arcLen).toFixed(2)}"
            stroke-dashoffset="${offset}"
            transform="rotate(-90 ${cx} ${cy})"
            class="donut-seg"
            data-donut-key="${escapeHtml(keyId)}"
            data-seg-key="${escapeHtml(segKey)}"
            data-donut-zone="${escapeHtml(segZoneId)}"
            data-donut-zone-name="${escapeHtml(segZoneName)}"
            data-donut-dept-id="${escapeHtml(seg.deptId)}"
            data-donut-dept-name="${escapeHtml(seg.deptName)}"
            data-donut-short="${escapeHtml(seg.shortName)}"
            data-donut-color="${escapeHtml(seg.color)}"
            data-donut-score="${seg.score}"
            data-donut-missing="${seg.missingPct}"
            data-donut-open="${seg.openCount}"
          />
        `;
      })
      .join('');

    const avgPct = Math.max(0, Math.min(100, Math.round(Number(overallScore) || 0)));
    return `
      <svg
        width="${size}"
        height="${size}"
        viewBox="0 0 ${size} ${size}"
        class="multi-donut-svg shrink-0 overflow-visible select-none"
        data-multi-donut="${escapeHtml(keyId)}"
        data-default-score="${avgPct}%"
        data-default-label="ŚREDNIA"
      >
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#F1F5F9" stroke-width="${strokeW}" />
        ${arcsHtml}
        <text x="${cx}" y="${cy - 2}" text-anchor="middle" fill="#0F172A"
          class="donut-center-val transition-colors duration-150"
          data-countup="${avgPct}" data-suffix="%"
          font-family="'JetBrains Mono', monospace" font-size="22" font-weight="700">0%</text>
        <text x="${cx}" y="${cy + 13}" text-anchor="middle" fill="#64748B"
          class="donut-center-sub"
          font-family="'Plus Jakarta Sans', sans-serif" font-size="9" font-weight="700" letter-spacing="0.06em">ŚREDNIA</text>
        <text x="${cx}" y="${cy + 25}" text-anchor="middle" fill="#15803D"
          class="donut-center-detail"
          font-family="'Plus Jakarta Sans', sans-serif" font-size="8.5" font-weight="600"></text>
      </svg>
    `;
  }

  function animateStatisticsIn(rootEl) {
    if (!rootEl) return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        rootEl.querySelectorAll('.svg-ring-progress[data-target-offset]').forEach((circle) => {
          circle.setAttribute('stroke-dashoffset', circle.getAttribute('data-target-offset'));
        });
        rootEl.querySelectorAll('.donut-seg[data-target-dasharray]').forEach((seg) => {
          seg.setAttribute('stroke-dasharray', seg.getAttribute('data-target-dasharray'));
        });
        rootEl.querySelectorAll('.bar-animate[data-target-width]').forEach((bar) => {
          bar.style.width = bar.getAttribute('data-target-width');
        });
        rootEl.querySelectorAll('.podium-pillar[data-target-height]').forEach((p) => {
          p.style.height = p.getAttribute('data-target-height');
        });
      });
    });

    const counters = Array.from(rootEl.querySelectorAll('[data-countup]'));
    if (!counters.length) return;
    const duration = 680;
    const startTime = performance.now();

    function step(now) {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      counters.forEach((el) => {
        if (el.closest('.has-hover')) return;
        const target = Number(el.getAttribute('data-countup') || 0);
        const suffix = el.getAttribute('data-suffix') || '';
        const val = Math.round(target * eased);
        el.textContent = `${val}${suffix}`;
      });
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        counters.forEach((el) => {
          if (el.closest('.has-hover')) return;
          const target = Number(el.getAttribute('data-countup') || 0);
          const suffix = el.getAttribute('data-suffix') || '';
          el.textContent = `${target}${suffix}`;
        });
      }
    }

    requestAnimationFrame(step);
  }

  function getScoreGaugeTheme(percent) {
    const pct = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
    if (pct === 100) {
      return { stroke: '#10B981', track: '#D1FAE5', textColor: '#047857', badgeCls: 'status-ok', label: '100% Zgodność' };
    }
    if (pct >= 90) {
      return { stroke: '#10B981', track: '#D1FAE5', textColor: '#047857', badgeCls: 'status-ok', label: 'Świetny' };
    }
    if (pct >= 78) {
      return { stroke: '#60A5FA', track: '#DBEAFE', textColor: '#1D4ED8', badgeCls: 'status-info', label: 'Dobry' };
    }
    if (pct >= 62) {
      return { stroke: '#F59E0B', track: '#FEF3C7', textColor: '#B45309', badgeCls: 'status-warn', label: 'Uwaga' };
    }
    return { stroke: '#EF4444', track: '#FEE2E2', textColor: '#B91C1C', badgeCls: 'status-alert', label: 'Priorytet' };
  }

  function renderFlatDonutGauge(percent, color = '#60A5FA', size = 60, trackColor = '#E2E8F0') {
    const pct = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
    const r = (size - 10) / 2;
    const cx = size / 2;
    const cy = size / 2;
    const circ = +(2 * Math.PI * r).toFixed(2);
    const offset = +(circ * (1 - pct / 100)).toFixed(2);

    return `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="shrink-0">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${trackColor}" stroke-width="5.5" />
        <circle cx="${cx}" cy="${cy}" r="${r}" class="svg-ring-progress" fill="none" stroke="${color}" stroke-width="5.5"
          stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ}" data-target-offset="${offset}"
          transform="rotate(-90 ${cx} ${cy})" />
        <text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="#0F172A"
          data-countup="${pct}" data-suffix="%"
          font-family="'JetBrains Mono', monospace" font-size="12" font-weight="600">0%</text>
      </svg>
    `;
  }

  function renderFlatSparkline(values, color = '#60A5FA', width = 200, height = 34) {
    const pts = Array.isArray(values) && values.length >= 2 ? values : [74, 79, 82, 80, 86];
    const min = Math.min(...pts) - 6;
    const max = Math.max(...pts) + 4;
    const span = Math.max(1, max - min);
    const padX = 2;
    const padY = 4;
    const plotW = width - padX * 2;
    const plotH = height - padY * 2;

    const coords = pts.map((v, i) => ({
      x: +(padX + (i / (pts.length - 1)) * plotW).toFixed(1),
      y: +(padY + plotH - ((v - min) / span) * plotH).toFixed(1)
    }));

    let linePath = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1];
      const cur = coords[i];
      const midX = +((prev.x + cur.x) / 2).toFixed(1);
      linePath += ` C ${midX} ${prev.y}, ${midX} ${cur.y}, ${cur.x} ${cur.y}`;
    }
    const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height} L ${coords[0].x} ${height} Z`;
    const gradId = `sp-${Math.random().toString(36).slice(2, 8)}`;

    return `
      <svg width="100%" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" class="block">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.22" />
            <stop offset="100%" stop-color="${color}" stop-opacity="0.0" />
          </linearGradient>
        </defs>
        <path d="${areaPath}" fill="url(#${gradId})" />
        <path d="${linePath}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" />
      </svg>
    `;
  }

  // =========================================================================
  // 3. PROOF OF FIX ("PRZED I PO") IMPLEMENTATION LOOP VIEW
  // =========================================================================
  let proofFilter = 'all'; // 'all' | 'open' | 'verified' | 'recurring'

  function renderProofOfFixView(container, ctx) {
    const { state, getZone, saveState, showToast, createSimulatedEvidencePhoto, compressImageFile, navigate, openAnnotator } = ctx;
    const rec = analyzeRecidivism(state.audits, state.capa);

    const total = state.capa.length;
    const verifiedCount = state.capa.filter((c) => c.status === 'verified' || c.status === 'closed').length;
    const openCount = total - verifiedCount;
    const recurringCount = state.capa.filter((c) => rec.isCapaRecurring(c)).length;
    const progressPct = total > 0 ? Math.round((verifiedCount / total) * 100) : 100;

    const filtered = state.capa.filter((c) => {
      if (proofFilter === 'open') return c.status === 'open';
      if (proofFilter === 'verified') return c.status === 'verified' || c.status === 'closed';
      if (proofFilter === 'recurring') return rec.isCapaRecurring(c);
      return true;
    });

    container.innerHTML = `
      <div class="animate-view space-y-6">
        <!-- Header -->
        <section class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span class="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#3B82F6]">PĘTLA WDROŻENIOWA • PROOF OF FIX</span>
            <h1 class="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-0.5">Zadania i Weryfikacja „Przed vs Po”</h1>
            <p class="text-sm text-[#64748B] mt-1">Zamknięcie niezgodności wymaga wgrania zdjęcia „PO naprawie”. Status zmienia się na Zweryfikowano, a wskaźniki KPI przeliczają się automatycznie.</p>
          </div>
          <div class="flex items-center gap-2.5">
            <button type="button" id="pof-voice-btn" class="btn-action-outline px-4 py-2 rounded-xl text-xs">
              🎙 Mów i utwórz zadanie
            </button>
            <button type="button" id="pof-boardroom-btn" class="btn-primary-flat px-4 py-2 rounded-xl text-xs">
              🖥 Zobacz „Przed vs Po” w Prezentacji
            </button>
          </div>
        </section>

        <!-- Summary KPI Strip -->
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="exec-card p-5 flex items-center justify-between">
            <div>
              <span class="text-xs font-medium text-[#64748B]">Postęp wdrożenia CAPA</span>
              <div class="text-2xl font-bold text-[#0F172A] mt-1 font-mono">${verifiedCount}/${total}</div>
              <span class="status-info inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full mt-1.5">Zweryfikowano ${progressPct}%</span>
            </div>
            ${renderFlatDonutGauge(progressPct, '#60A5FA', 58)}
          </div>
          <div class="exec-card exec-card-interactive p-5" data-pof-tab="open">
            <span class="text-xs font-medium text-[#64748B]">Wymagają dowodu „PO”</span>
            <div class="text-2xl font-bold text-[#0F172A] mt-1 font-mono">${openCount}</div>
            <span class="status-warn inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full mt-1.5">Oczekujące na wdrożenie</span>
          </div>
          <div class="exec-card exec-card-interactive p-5" data-pof-tab="verified">
            <span class="text-xs font-medium text-[#64748B]">Zamknięte i Zweryfikowane</span>
            <div class="text-2xl font-bold text-[#0F172A] mt-1 font-mono">${verifiedCount}</div>
            <span class="status-ok inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full mt-1.5">Z pełną dokumentacją</span>
          </div>
          <div class="exec-card exec-card-interactive p-5" data-pof-tab="recurring">
            <span class="text-xs font-medium text-[#64748B]">Detektor Recydywy</span>
            <div class="text-2xl font-bold text-[#0F172A] mt-1 font-mono">${recurringCount}</div>
            ${renderRecidivismBadge('Problemy powtarzalne')}
          </div>
        </section>

        <!-- Filter Tabs -->
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="aero-tab-track">
            <button type="button" data-pof-tab="all" class="aero-tab px-3.5 py-1.5 text-xs ${proofFilter === 'all' ? 'active' : ''}">Wszystkie (${total})</button>
            <button type="button" data-pof-tab="open" class="aero-tab px-3.5 py-1.5 text-xs ${proofFilter === 'open' ? 'active' : ''}">Otwarte (${openCount})</button>
            <button type="button" data-pof-tab="verified" class="aero-tab px-3.5 py-1.5 text-xs ${proofFilter === 'verified' ? 'active' : ''}">Zweryfikowano (${verifiedCount})</button>
            <button type="button" data-pof-tab="recurring" class="aero-tab px-3.5 py-1.5 text-xs ${proofFilter === 'recurring' ? 'active' : ''}">Problem powtarzalny (${recurringCount})</button>
          </div>
        </div>

        <!-- Proof of Fix Cards -->
        <div class="space-y-4">
          ${
            filtered.length === 0
              ? `<div class="exec-card p-10 text-center text-sm text-[#64748B]">Brak zadań spełniających wybrany filtr.</div>`
              : filtered
                  .map((c) => {
                    const zone = getZone(c.zoneId);
                    const isVerified = c.status === 'verified' || c.status === 'closed';
                    const isRecurring = rec.isCapaRecurring(c);
                    return `
                      <section class="exec-card p-5 sm:p-6 space-y-4">
                        <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                          <div class="space-y-1.5">
                            <div class="flex flex-wrap items-center gap-2">
                              <span class="font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE]">${escapeHtml(zone.shortName)}</span>
                              <span class="font-mono text-[11px] font-semibold text-[#64748B]">${escapeHtml(c.id)}</span>
                              <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${isVerified ? 'status-ok' : c.priority === 'critical' ? 'status-alert' : 'status-warn'}">
                                ${isVerified ? '✓ Zweryfikowano' : c.priority === 'critical' ? 'Krytyczny' : 'W trakcie naprawy'}
                              </span>
                              ${isRecurring ? renderRecidivismBadge('Problem powtarzalny') : ''}
                            </div>
                            <h3 class="text-base font-bold text-[#0F172A]">${escapeHtml(c.title)}</h3>
                            <p class="text-xs text-[#64748B]">
                              Lokalizacja: <strong class="text-[#0F172A]">${escapeHtml(c.location || zone.name)}</strong> • Właściciel: <strong class="text-[#0F172A]">${escapeHtml(c.owner)}</strong> • Termin: <span class="font-mono">${escapeHtml(c.dueDate || '—')}</span>
                            </p>
                            ${c.remediation ? `<p class="text-xs text-[#334155] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2"><strong class="text-[#3B82F6]">Plan wdrożenia:</strong> ${escapeHtml(c.remediation)}</p>` : ''}
                          </div>

                          <div class="flex items-center gap-2 shrink-0">
                            ${
                              isVerified
                                ? `<button type="button" data-pof-reopen="${c.id}" class="btn-action-outline px-3 py-2 rounded-xl text-xs">↺ Otwórz ponownie</button>`
                                : `<button type="button" data-pof-verify="${c.id}" class="btn-primary-flat px-4 py-2 rounded-xl text-xs">✓ Zweryfikuj i zamknij</button>`
                            }
                          </div>
                        </div>

                        <!-- Side-by-side BEFORE vs AFTER Proof Photos -->
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <!-- BEFORE -->
                          <div class="aero-tile-subtle p-3.5 space-y-2.5">
                            <div class="flex items-center justify-between">
                              <span class="text-[11px] font-mono font-bold uppercase text-[#B91C1C]">1. PRZED NAPRAWĄ (DOWÓD USTERKI)</span>
                              <div class="flex items-center gap-1.5">
                                <label class="btn-action-outline px-2.5 py-1 rounded-lg text-[11px] cursor-pointer">
                                  📁 Wgraj
                                  <input type="file" accept="image/*" data-pof-upload="${c.id}" data-pof-side="before" class="hidden" />
                                </label>
                                ${
                                  c.beforePhoto
                                    ? `<button type="button" data-pof-annot="${c.id}" data-pof-side="before" class="btn-action-outline px-2.5 py-1 rounded-lg text-[11px]">✎ Adnotuj / RODO</button>`
                                    : `<button type="button" data-pof-sim="${c.id}" data-pof-side="before" class="btn-action-outline px-2.5 py-1 rounded-lg text-[11px]">🖼 Ujęcie</button>`
                                }
                              </div>
                            </div>
                            ${
                              c.beforePhoto
                                ? `<img src="${c.beforePhoto}" alt="Przed naprawą" class="w-full h-44 object-cover rounded-xl border border-[#E2E8F0] bg-white" />`
                                : `<div class="h-44 rounded-xl border border-dashed border-[#CBD5E1] bg-white flex items-center justify-center text-xs text-[#64748B]">Brak zdjęcia przed naprawą</div>`
                            }
                          </div>

                          <!-- AFTER -->
                          <div class="aero-tile-subtle p-3.5 space-y-2.5 ${!c.afterPhoto && !isVerified ? 'border-[#BAE6FD] bg-[#EFF6FF]/40' : ''}">
                            <div class="flex items-center justify-between">
                              <span class="text-[11px] font-mono font-bold uppercase ${c.afterPhoto ? 'text-[#15803D]' : 'text-[#2563EB]'}">2. PO NAPRAWIE (PROOF OF FIX)</span>
                              <div class="flex items-center gap-1.5">
                                <label class="btn-action-outline px-2.5 py-1 rounded-lg text-[11px] cursor-pointer">
                                  📁 Wgraj PO
                                  <input type="file" accept="image/*" capture="environment" data-pof-upload="${c.id}" data-pof-side="after" class="hidden" />
                                </label>
                                <button type="button" data-pof-sim="${c.id}" data-pof-side="after" class="btn-action-outline px-2.5 py-1 rounded-lg text-[11px]">🖼 Demo PO</button>
                                ${
                                  c.afterPhoto
                                    ? `<button type="button" data-pof-annot="${c.id}" data-pof-side="after" class="btn-action-outline px-2.5 py-1 rounded-lg text-[11px]">✎ Adnotuj / RODO</button>`
                                    : ''
                                }
                              </div>
                            </div>
                            ${
                              c.afterPhoto
                                ? `<img src="${c.afterPhoto}" alt="Po naprawie" class="w-full h-44 object-cover rounded-xl border border-[#BBF7D0] bg-white" />`
                                : `<div class="h-44 rounded-xl border border-dashed border-[#93C5FD] bg-white flex flex-col items-center justify-center text-center p-4 gap-1">
                                    <span class="text-xs font-semibold text-[#2563EB]">Wgraj zdjęcie „PO naprawie”</span>
                                    <span class="text-[11px] text-[#64748B]">Wymagane, aby zmienić status na „Zweryfikowano”</span>
                                   </div>`
                            }
                          </div>
                        </div>
                      </section>
                    `;
                  })
                  .join('')
          }
        </div>
      </div>
    `;

    container.querySelectorAll('[data-pof-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        proofFilter = btn.getAttribute('data-pof-tab');
        renderProofOfFixView(container, ctx);
      });
    });

    document.getElementById('pof-voice-btn')?.addEventListener('click', () => ctx.openVoiceModal());
    document.getElementById('pof-boardroom-btn')?.addEventListener('click', () => ctx.toggleBoardroomMode(true));

    container.querySelectorAll('[data-pof-upload]').forEach((inp) => {
      inp.addEventListener('change', async () => {
        const id = inp.getAttribute('data-pof-upload');
        const side = inp.getAttribute('data-pof-side');
        const file = inp.files && inp.files[0];
        const found = state.capa.find((x) => x.id === id);
        if (!file || !found) return;
        const dataUrl = await compressImageFile(file);
        if (side === 'before') found.beforePhoto = dataUrl;
        else found.afterPhoto = dataUrl;
        saveState();
        renderProofOfFixView(container, ctx);
        showToast(side === 'after' ? 'Wgrano dowód naprawy (PO) — możesz teraz zweryfikować zadanie.' : 'Zaktualizowano zdjęcie PRZED.');
      });
    });

    container.querySelectorAll('[data-pof-sim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-pof-sim');
        const side = btn.getAttribute('data-pof-side');
        const found = state.capa.find((x) => x.id === id);
        if (!found) return;
        const url = createSimulatedEvidencePhoto(found.title, found.location || 'GDN T2', found.category, side);
        if (side === 'before') found.beforePhoto = url;
        else found.afterPhoto = url;
        saveState();
        renderProofOfFixView(container, ctx);
        showToast(side === 'after' ? 'Dodano zdjęcie dowodowe PO naprawie.' : 'Dodano zdjęcie PRZED.');
      });
    });

    container.querySelectorAll('[data-pof-annot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-pof-annot');
        const side = btn.getAttribute('data-pof-side');
        const found = state.capa.find((x) => x.id === id);
        if (!found) return;
        const src = side === 'before' ? found.beforePhoto : found.afterPhoto;
        if (!src) return;
        openAnnotator(src, (updatedUrl) => {
          if (side === 'before') found.beforePhoto = updatedUrl;
          else found.afterPhoto = updatedUrl;
          saveState();
          renderProofOfFixView(container, ctx);
          showToast('Zapisano adnotacje / maskowanie RODO na zdjęciu.');
        });
      });
    });

    container.querySelectorAll('[data-pof-verify]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-pof-verify');
        const found = state.capa.find((x) => x.id === id);
        if (!found) return;
        if (!found.afterPhoto) {
          showToast('Wgraj najpierw zdjęcie „PO naprawie” (Proof of Fix), aby zweryfikować zadanie!', 'error');
          return;
        }
        found.status = 'verified';
        found.verifiedAt = new Date().toISOString();
        (state.mapPins || []).forEach((pin) => {
          if (pin.capaId === found.id) pin.status = 'verified';
        });
        saveState();
        renderProofOfFixView(container, ctx);
        showToast(`Zadanie ${found.id} zweryfikowane! Wskaźniki KPI zostały przeliczone.`);
      });
    });

    container.querySelectorAll('[data-pof-reopen]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-pof-reopen');
        const found = state.capa.find((x) => x.id === id);
        if (!found) return;
        found.status = 'open';
        (state.mapPins || []).forEach((pin) => {
          if (pin.capaId === found.id) pin.status = 'open';
        });
        saveState();
        renderProofOfFixView(container, ctx);
        showToast(`Ponownie otwarto zadanie ${found.id}.`, 'info');
      });
    });

    animateStatisticsIn(container);
  }

  // =========================================================================
  // 4. INTERACTIVE TERMINAL HEATMAP VIEW ("MAPA OBIEKTU GDN")
  // =========================================================================
  let selectedPinId = null;
  let pinAddMode = false;

  function renderTerminalMapView(container, ctx) {
    const { state, getZone, saveState, showToast, compressImageFile, navigate } = ctx;
    const rec = analyzeRecidivism(state.audits, state.capa);
    if (!Array.isArray(state.mapPins)) state.mapPins = [];

    const zoneHeat = (zoneId) => {
      const openCnt = state.capa.filter((c) => c.zoneId === zoneId && c.status === 'open').length;
      if (openCnt >= 2) return { fill: '#FEE2E2', stroke: '#EF4444', label: `${openCnt} otwarte (Hotspot)` };
      if (openCnt === 1) return { fill: '#FEF3C7', stroke: '#F59E0B', label: '1 otwarta uwaga' };
      return { fill: '#ECFDF5', stroke: '#10B981', label: 'Czysto (0 otwartych)' };
    };

    const hGates = zoneHeat('gates');
    const hSec = zoneHeat('security');
    const hBhs = zoneHeat('bhs');
    const hLand = zoneHeat('landside');
    const hKiss = zoneHeat('kissfly');

    const selectedPin = state.mapPins.find((p) => p.id === selectedPinId) || state.mapPins[0] || null;

    container.innerHTML = `
      <div class="animate-view space-y-6">
        <section class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span class="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#3B82F6]">INTERAKTYWNA MAPA OBIEKTU • GDN TERMINAL T2</span>
            <h1 class="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-0.5">Mapa Obiektu i Heatmapa Niezgodności</h1>
            <p class="text-sm text-[#64748B] mt-1">Kliknij dowolne miejsce na rzucie Terminalu T2, aby przypiąć pinezkę niezgodności, lub kliknij istniejący znacznik.</p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button type="button" id="map-toggle-pin-mode" class="${pinAddMode ? 'btn-primary-flat' : 'btn-action-outline'} px-4 py-2 rounded-xl text-xs">
              ${pinAddMode ? '📍 Kliknij na mapie, aby dodać pinezkę…' : '+ Przypnij pinezkę na mapie'}
            </button>
            <label class="btn-action-outline px-4 py-2 rounded-xl text-xs cursor-pointer">
              🗺 Wgraj własny rzut
              <input type="file" id="map-upload-floorplan" accept="image/*" class="hidden" />
            </label>
            ${
              state.customMapImage
                ? `<button type="button" id="map-reset-floorplan" class="btn-action-outline px-3 py-2 rounded-xl text-xs">Przywróć schemat GDN</button>`
                : ''
            }
          </div>
        </section>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <!-- Interactive Map Canvas Surface -->
          <section class="lg:col-span-8 exec-card p-4 sm:p-5 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="font-semibold text-[#0F172A]">Rzut operacyjny: Port Lotniczy Gdańsk (GDN)</span>
              <div class="flex items-center gap-3 text-[11px]">
                <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-[#10B981]"></span> Norma</span>
                <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-[#F59E0B]"></span> Uwaga</span>
                <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-[#EF4444]"></span> Hotspot / Krytyczne</span>
              </div>
            </div>

            <div id="map-surface" class="relative w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F8FAFC] ${pinAddMode ? 'cursor-crosshair ring-2 ring-[#60A5FA]' : 'cursor-pointer'}" style="aspect-ratio: 16 / 10;">
              ${
                state.customMapImage
                  ? `<img src="${state.customMapImage}" alt="Własny rzut obiektu" class="w-full h-full object-contain bg-white select-none pointer-events-none" />`
                  : `
                    <svg viewBox="0 0 800 500" class="w-full h-full block select-none pointer-events-none">
                      <rect x="0" y="0" width="800" height="500" fill="#F8FAFC" />
                      <!-- Apron Stand Strip Top -->
                      <rect x="30" y="18" width="740" height="52" rx="8" fill="#EFF6FF" stroke="#CBD5E1" stroke-dasharray="6 4" />
                      <text x="400" y="48" text-anchor="middle" fill="#64748B" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600">PŁYTA POSTOJOWA PPS • STANOWISKA 1–34 (AIRSIDE)</text>

                      <!-- Gates A1-A12 -->
                      <rect x="40" y="86" width="720" height="106" rx="12" fill="${hGates.fill}" stroke="${hGates.stroke}" stroke-width="2" />
                      <text x="60" y="114" fill="#0F172A" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" font-weight="700">Bramki Odlotów (Gates A1–A12 / Non-Schengen)</text>
                      <text x="60" y="134" fill="#475569" font-family="'JetBrains Mono', monospace" font-size="11">${hGates.label}</text>
                      <text x="620" y="114" fill="#64748B" font-family="'JetBrains Mono', monospace" font-size="11">A1 • A2 • A4 • A8 • A12</text>

                      <!-- Security Check (Left-Center) -->
                      <rect x="40" y="210" width="430" height="120" rx="12" fill="${hSec.fill}" stroke="${hSec.stroke}" stroke-width="2" />
                      <text x="60" y="242" fill="#0F172A" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" font-weight="700">Strefa Kontroli Bezpieczeństwa (Security Check)</text>
                      <text x="60" y="264" fill="#475569" font-family="'JetBrains Mono', monospace" font-size="11">${hSec.label} • Linie 1–10 + Fast Track</text>

                      <!-- BHS Sorting Hall (Right-Center) -->
                      <rect x="488" y="210" width="272" height="186" rx="12" fill="${hBhs.fill}" stroke="${hBhs.stroke}" stroke-width="2" />
                      <text x="508" y="242" fill="#0F172A" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" font-weight="700">Sortownia BHS</text>
                      <text x="508" y="264" fill="#475569" font-family="'JetBrains Mono', monospace" font-size="11">${hBhs.label}</text>
                      <text x="508" y="290" fill="#64748B" font-family="'JetBrains Mono', monospace" font-size="10">Karuzela 1–4 • Wyjście EW-3</text>

                      <!-- Landside Terminal Hall -->
                      <rect x="40" y="346" width="430" height="84" rx="12" fill="${hLand.fill}" stroke="${hLand.stroke}" stroke-width="2" />
                      <text x="60" y="376" fill="#0F172A" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" font-weight="700">Terminal Pasażerski (Landside &amp; PRM)</text>
                      <text x="60" y="396" fill="#475569" font-family="'JetBrains Mono', monospace" font-size="11">${hLand.label} • Check-in 1–28</text>

                      <!-- Kiss & Fly Forecourt Bottom -->
                      <rect x="40" y="442" width="720" height="44" rx="10" fill="${hKiss.fill}" stroke="${hKiss.stroke}" stroke-width="1.5" />
                      <text x="60" y="468" fill="#0F172A" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-weight="700">Strefa Kiss &amp; Fly (Podjazd T2 • Limit 10 min) — ${hKiss.label}</text>
                    </svg>
                  `
              }

              <!-- Draggable/Clickable Heatmap Pins -->
              ${state.mapPins
                .map((pin) => {
                  const isVerified = pin.status === 'verified';
                  const isActive = selectedPin && selectedPin.id === pin.id;
                  const pinColor = isVerified ? 'bg-[#10B981]' : pin.priority === 'critical' ? 'bg-[#EF4444]' : 'bg-[#3B82F6]';
                  return `
                    <button
                      type="button"
                      data-map-pin="${pin.id}"
                      style="left:${pin.xPct}%;top:${pin.yPct}%;"
                      title="${escapeHtml(pin.title)}"
                      class="absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full ${pinColor} text-white font-mono text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-md cursor-pointer transition-transform ${
                        isActive ? 'scale-125 ring-2 ring-[#0F172A]' : 'hover:scale-110'
                      }"
                    >
                      ${isVerified ? '✓' : '!'}
                    </button>
                  `;
                })
                .join('')}
            </div>

            <!-- Inline Quick Add Form (appears when clicking map in pin mode) -->
            <div id="map-pin-creator" class="hidden aero-tile-subtle p-4 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-[#0F172A]">Nowa pinezka w wybranym punkcie mapy</span>
                <span id="map-pin-coords" class="font-mono text-[11px] text-[#64748B]"></span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input id="mp-title" type="text" placeholder="Opis niezgodności na mapie..." class="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs" />
                <select id="mp-zone" class="px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold">
                  ${state.zones.map((z) => `<option value="${z.id}">${escapeHtml(z.shortName)}</option>`).join('')}
                </select>
              </div>
              <div class="flex items-center justify-between gap-2">
                <select id="mp-prio" class="px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold">
                  <option value="critical">Krytyczny</option>
                  <option value="high" selected>Pilny</option>
                  <option value="normal">Standard</option>
                </select>
                <div class="flex gap-2">
                  <button type="button" id="mp-cancel" class="btn-action-outline px-3 py-1.5 rounded-lg text-xs">Anuluj</button>
                  <button type="button" id="mp-save" class="btn-primary-flat px-4 py-1.5 rounded-lg text-xs">💾 Przypnij</button>
                </div>
              </div>
            </div>
          </section>

          <!-- Pin Inspector Side Panel -->
          <aside class="lg:col-span-4 space-y-4">
            <section class="exec-card p-5 space-y-3">
              <span class="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#3B82F6]">SZCZEGÓŁY ZNACZNIKA</span>
              ${
                selectedPin
                  ? (() => {
                      const z = getZone(selectedPin.zoneId);
                      const isRec = rec.isZoneRecurring(selectedPin.zoneId);
                      return `
                        <div class="space-y-2.5">
                          <div class="flex flex-wrap items-center gap-1.5">
                            <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE]">${escapeHtml(z.shortName)}</span>
                            <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                              selectedPin.status === 'verified' ? 'status-ok' : selectedPin.priority === 'critical' ? 'status-alert' : 'status-warn'
                            }">${selectedPin.status === 'verified' ? 'Zweryfikowano' : 'Aktywna pinezka'}</span>
                            ${isRec ? renderRecidivismBadge() : ''}
                          </div>
                          <h3 class="text-sm font-bold text-[#0F172A]">${escapeHtml(selectedPin.title)}</h3>
                          <p class="text-xs font-mono text-[#64748B]">Pozycja: ${Math.round(selectedPin.xPct)}% × ${Math.round(selectedPin.yPct)}%</p>
                          <div class="flex flex-wrap gap-2 pt-2">
                            <button type="button" id="mp-go-proof" class="btn-primary-flat px-3 py-1.5 rounded-lg text-xs">Weryfikacja Przed/Po →</button>
                            <button type="button" data-mp-del="${selectedPin.id}" class="btn-action-outline px-3 py-1.5 rounded-lg text-xs text-[#DC2626]">Usuń</button>
                          </div>
                        </div>
                      `;
                    })()
                  : `<p class="text-xs text-[#64748B]">Wybierz pinezkę na mapie lub dodaj nową.</p>`
              }
            </section>

            <section class="exec-card p-5 space-y-2.5">
              <h4 class="text-xs font-bold uppercase tracking-wider text-[#64748B]">Wszystkie pinezki (${state.mapPins.length})</h4>
              <div class="space-y-2 max-h-64 overflow-y-auto">
                ${state.mapPins
                  .map((pin) => {
                    const z = getZone(pin.zoneId);
                    return `
                      <button type="button" data-map-pin="${pin.id}" class="w-full text-left p-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                        selectedPin && selectedPin.id === pin.id ? 'bg-[#EFF6FF] border-[#60A5FA]' : 'bg-white border-[#E2E8F0] hover:bg-[#F8FAFC]'
                      }">
                        <div class="font-semibold text-[#0F172A] truncate">${escapeHtml(pin.title)}</div>
                        <div class="text-[10px] font-mono text-[#64748B] mt-0.5">${escapeHtml(z.shortName)} • ${pin.status === 'verified' ? '✓ Zweryfikowano' : 'Otwarte'}</div>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </section>
          </aside>
        </div>
      </div>
    `;

    let draftCoords = { xPct: 50, yPct: 50 };

    document.getElementById('map-toggle-pin-mode')?.addEventListener('click', () => {
      pinAddMode = !pinAddMode;
      renderTerminalMapView(container, ctx);
    });

    document.getElementById('map-surface')?.addEventListener('click', (e) => {
      if (e.target.closest('[data-map-pin]')) return;
      const rect = e.currentTarget.getBoundingClientRect();
      draftCoords = {
        xPct: Math.max(4, Math.min(96, ((e.clientX - rect.left) / rect.width) * 100)),
        yPct: Math.max(6, Math.min(94, ((e.clientY - rect.top) / rect.height) * 100))
      };
      const creator = document.getElementById('map-pin-creator');
      const coordsEl = document.getElementById('map-pin-coords');
      if (creator) creator.classList.remove('hidden');
      if (coordsEl) coordsEl.textContent = `${Math.round(draftCoords.xPct)}%, ${Math.round(draftCoords.yPct)}%`;
      document.getElementById('mp-title')?.focus();
    });

    document.getElementById('mp-cancel')?.addEventListener('click', () => {
      pinAddMode = false;
      document.getElementById('map-pin-creator')?.classList.add('hidden');
    });

    document.getElementById('mp-save')?.addEventListener('click', () => {
      const title = (document.getElementById('mp-title')?.value || '').trim();
      const zoneId = document.getElementById('mp-zone')?.value || state.zones[0].id;
      const priority = document.getElementById('mp-prio')?.value || 'high';
      if (!title) {
        showToast('Wpisz opis problemu dla pinezki.', 'error');
        return;
      }
      const newPin = {
        id: `PIN-${Date.now().toString(36)}`,
        zoneId,
        xPct: draftCoords.xPct,
        yPct: draftCoords.yPct,
        title,
        priority,
        capaId: null,
        status: 'open'
      };
      state.mapPins.push(newPin);
      selectedPinId = newPin.id;
      pinAddMode = false;
      saveState();
      renderTerminalMapView(container, ctx);
      showToast('Dodano pinezkę na mapie obiektu GDN.');
    });

    container.querySelectorAll('[data-map-pin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedPinId = btn.getAttribute('data-map-pin');
        renderTerminalMapView(container, ctx);
      });
    });

    container.querySelectorAll('[data-mp-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-mp-del');
        state.mapPins = state.mapPins.filter((p) => p.id !== id);
        if (selectedPinId === id) selectedPinId = null;
        saveState();
        renderTerminalMapView(container, ctx);
        showToast('Usunięto pinezkę z mapy.');
      });
    });

    document.getElementById('mp-go-proof')?.addEventListener('click', () => navigate('proof'));

    document.getElementById('map-upload-floorplan')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      state.customMapImage = await compressImageFile(file);
      saveState();
      renderTerminalMapView(container, ctx);
      showToast('Wgrano własny rzut terminala do mapy interaktywnej.');
    });

    document.getElementById('map-reset-floorplan')?.addEventListener('click', () => {
      state.customMapImage = '';
      saveState();
      renderTerminalMapView(container, ctx);
      showToast('Przywrócono domyślny schemat Terminalu T2 GDN.');
    });
  }

  // =========================================================================
  // 5. EXECUTIVE SUMMARY AI & BOARDROOM PRESENTATION MODE
  // =========================================================================
  function generateExecutiveSummaryAI(state) {
    const rec = analyzeRecidivism(state.audits, state.capa);
    const zoneScores = state.zones.map((z) => {
      const zAudits = state.audits.filter((a) => a.zoneId === z.id);
      const avg = zAudits.length ? Math.round(zAudits.reduce((s, a) => s + Number(a.score || 0), 0) / zAudits.length) : 100;
      const openCapa = state.capa.filter((c) => c.zoneId === z.id && c.status === 'open').length;
      return { zone: z, avg, openCapa, count: zAudits.length };
    });

    const sortedBest = [...zoneScores].filter((x) => x.count > 0).sort((a, b) => b.avg - a.avg);
    const sortedRisk = [...zoneScores].filter((x) => x.count > 0).sort((a, b) => a.avg - b.avg);
    const verifiedCount = state.capa.filter((c) => c.status === 'verified' || c.status === 'closed').length;
    const totalCapa = Math.max(1, state.capa.length);
    const criticalList = state.capa.filter((c) => c.status === 'open').slice(0, 3);

    const strengths = [
      sortedBest[0]
        ? `${sortedBest[0].zone.shortName} osiąga ${sortedBest[0].avg}% zgodności — najwyższy wynik operacyjny w Porcie Lotniczym Gdańsk.`
        : 'Wysoka kultura bezpieczeństwa operacyjnego i dyscyplina realizacji obchodów.',
      `Zamknięto i zweryfikowano fotograficznie („Przed vs Po”) ${verifiedCount} z ${totalCapa} działań naprawczych CAPA (${Math.round((verifiedCount / totalCapa) * 100)}%).`,
      sortedBest[1]
        ? `${sortedBest[1].zone.shortName} utrzymuje ${sortedBest[1].avg}% zgodności z wymogami EASA ADR oraz wysoką terminowość SLA (${sortedBest[1].zone.onTimeRate}%).`
        : 'Ciągłe monitorowanie stref Landside i Airside w czasie rzeczywistym.'
    ];

    const risks = [
      sortedRisk[0]
        ? `${sortedRisk[0].zone.shortName} posiada najniższy średni wskaźnik (${sortedRisk[0].avg}%) oraz ${sortedRisk[0].openCapa} otwarte zadania naprawcze.`
        : 'Konieczność stałego nadzoru nad strefami o dużym natężeniu ruchu PAX.',
      rec.recurringZoneIds.size > 0
        ? `Detektor recydywy wykrył powtarzające się niezgodności (${Array.from(rec.recurringZoneIds)
            .map((id) => (state.zones.find((z) => z.id === id) || {}).shortName || id)
            .join(', ')}) — wymagane zmiany systemowe zamiast doraźnych korekt.`
        : 'Brak krytycznej recydywy w bieżącym cyklu audytowym.',
      criticalList[0]
        ? `Priorytet krytyczny: ${criticalList[0].title} (${criticalList[0].owner}).`
        : 'Utrzymanie reżimu FOD i drożności wyjść ewakuacyjnych w godzinach szczytu.'
    ];

    const actionPlan = criticalList.length
      ? criticalList.map((c, idx) => `${idx + 1}. [${c.category}] ${c.title} — odp.: ${c.owner} (termin: ${c.dueDate || 'bieżąca zmiana'}).`)
      : ['1. Utrzymać cotygodniowe audyty 5S i Proof-of-Fix we wszystkich strefach GDN.'];

    return {
      generatedAt: new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }),
      strengths,
      risks,
      actionPlan
    };
  }

  function renderExecutiveAIView(container, ctx) {
    const { state, getZone, toggleBoardroomMode, showToast } = ctx;
    const summary = generateExecutiveSummaryAI(state);
    const auditsSorted = [...state.audits].sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));

    container.innerHTML = `
      <div class="animate-view space-y-6">
        <section class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span class="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#3B82F6]">SYNTEZA ZARZĄDCZA AI • PORT LOTNICZY GDAŃSK (GDN)</span>
            <h1 class="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-0.5">Raporty AI &amp; Rekomendacje dla Zarządu</h1>
            <p class="text-sm text-[#64748B] mt-1">Automatyczne Executive Summary, wykrywanie recydywy oraz eksport jednostronicowych raportów PDF A4.</p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <button type="button" id="ai-recompute-btn" class="btn-action-outline px-4 py-2 rounded-xl text-xs">
              ↻ Przelicz analizę AI
            </button>
            <button type="button" id="ai-open-boardroom" class="btn-primary-flat px-4 py-2 rounded-xl text-xs">
              🖥 Tryb Prezentacji (Boardroom)
            </button>
          </div>
        </section>

        <!-- Executive Summary AI Card -->
        <section class="exec-card p-6 space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
            <div class="flex items-center gap-2.5">
              <span class="status-info px-2.5 py-0.5 rounded-full text-[11px] font-semibold">Executive Summary AI</span>
              <span class="text-xs font-mono text-[#64748B]">Wygenerowano z bieżących danych GDN • ${escapeHtml(summary.generatedAt)}</span>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div class="aero-tile-subtle p-4 space-y-2.5">
              <h3 class="text-xs font-bold uppercase tracking-wider text-[#15803D]">✓ 3 Mocne Strony GDN</h3>
              <ul class="space-y-2 text-xs text-[#0F172A] leading-relaxed">
                ${summary.strengths.map((s) => `<li class="bg-white border border-[#E2E8F0] rounded-lg p-2.5">${escapeHtml(s)}</li>`).join('')}
              </ul>
            </div>

            <div class="aero-tile-subtle p-4 space-y-2.5">
              <h3 class="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">⚠ 3 Kluczowe Ryzyka</h3>
              <ul class="space-y-2 text-xs text-[#0F172A] leading-relaxed">
                ${summary.risks.map((r) => `<li class="bg-white border border-[#E2E8F0] rounded-lg p-2.5">${escapeHtml(r)}</li>`).join('')}
              </ul>
            </div>

            <div class="aero-tile-subtle p-4 space-y-2.5">
              <h3 class="text-xs font-bold uppercase tracking-wider text-[#2563EB]">→ Plan Działań (14 dni)</h3>
              <ul class="space-y-2 text-xs text-[#0F172A] leading-relaxed">
                ${summary.actionPlan.map((a) => `<li class="bg-white border border-[#E2E8F0] rounded-lg p-2.5">${escapeHtml(a)}</li>`).join('')}
              </ul>
            </div>
          </div>
        </section>

        <!-- Complete PDF Archive -->
        <section class="exec-card overflow-hidden">
          <div class="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
            <h2 class="text-base font-bold text-[#0F172A]">Archiwum Protokołów PDF (Zarząd One-Pager &amp; Kierownik)</h2>
            <span class="text-xs font-mono text-[#64748B]">${auditsSorted.length} raportów</span>
          </div>
          <div class="divide-y divide-[#E2E8F0]">
            ${auditsSorted
              .map((a) => {
                const z = getZone(a.zoneId);
                return `
                  <div class="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC]">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2 flex-wrap">
                        <span class="font-mono text-xs font-semibold text-[#0F172A]">${escapeHtml(a.id)}</span>
                        <span class="text-[11px] font-mono px-2 py-0.5 rounded-full ${a.score >= 90 ? 'status-ok' : a.score >= 80 ? 'status-info' : 'status-alert'}">${a.score}%</span>
                        <span class="text-xs text-[#64748B]">${escapeHtml(z.shortName)}</span>
                      </div>
                      <p class="text-sm font-semibold text-[#0F172A] truncate mt-0.5">${escapeHtml(a.templateName)} — ${escapeHtml(a.location)}</p>
                    </div>
                    <div class="flex items-center gap-2 shrink-0 flex-wrap">
                      <button type="button" data-action="open-reports-center" data-audit-id="${a.id}" class="btn-action-outline px-3 py-1.5 rounded-lg text-xs">Podgląd One-Pager</button>
                      <button type="button" data-action="download-board-pdf" data-audit-id="${a.id}" class="btn-executive-dark px-3 py-1.5 rounded-lg text-xs">⬇ PDF Zarząd</button>
                      <button type="button" data-action="download-manager-pdf" data-audit-id="${a.id}" class="btn-primary-flat px-3 py-1.5 rounded-lg text-xs">⬇ PDF Kierownik</button>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>
      </div>
    `;

    document.getElementById('ai-recompute-btn')?.addEventListener('click', () => {
      renderExecutiveAIView(container, ctx);
      showToast('Przeliczono analizę Executive Summary AI na podstawie aktualnych audytów GDN.');
    });
    document.getElementById('ai-open-boardroom')?.addEventListener('click', () => toggleBoardroomMode(true));
  }

  function renderBoardroomView(container, ctx) {
    const { state, toggleBoardroomMode, formatShortDateTime } = ctx;
    const summary = generateExecutiveSummaryAI(state);
    const auditsSorted = [...state.audits].sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
    const latestAudit = auditsSorted[0];

    const avgPct = auditsSorted.length
      ? Math.round(auditsSorted.reduce((s, a) => s + Number(a.score || 0), 0) / auditsSorted.length)
      : 100;
    const verifiedCapa = state.capa.filter((c) => c.status === 'verified' || c.status === 'closed');
    const proofRate = state.capa.length ? Math.round((verifiedCapa.length / state.capa.length) * 100) : 100;
    const proofPairs = state.capa.filter((c) => c.beforePhoto && c.afterPhoto);
    const fallbackPair = state.capa.find((c) => c.beforePhoto) || null;

    container.innerHTML = `
      <div class="animate-view space-y-6">
        <!-- Clean Executive Presentation Top Bar -->
        <section class="exec-card p-5 flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3.5">
            <div class="logo-baby-blue w-10 h-10">
              <svg class="w-5 h-5 -rotate-45" viewBox="0 0 24 24" fill="currentColor">
                <path d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2 1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
              </svg>
            </div>
            <div>
              <span class="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#3B82F6]">BOARDROOM PRESENTATION MODE • GDN</span>
              <h1 class="text-xl font-bold text-[#0F172A]">Port Lotniczy Gdańsk im. Lecha Wałęsy — Raport dla Zarządu</h1>
            </div>
          </div>

          <div class="flex items-center gap-2.5">
            ${
              latestAudit
                ? `<button type="button" data-action="download-board-pdf" data-audit-id="${latestAudit.id}" class="btn-primary-flat px-4 py-2 rounded-xl text-xs">⬇ Eksportuj PDF (One-Pager)</button>`
                : ''
            }
            <button type="button" id="br-exit-btn" class="btn-action-outline px-4 py-2 rounded-xl text-xs">✕ Wyjdź z trybu prezentacji</button>
          </div>
        </section>

        <!-- 4 Executive Gauges -->
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="exec-card p-5 flex flex-col justify-between gap-3">
            <div class="flex items-start justify-between">
              <div>
                <span class="text-xs font-medium text-[#64748B]">Ocena ogólna GDN</span>
                <div class="text-3xl font-bold text-[#0F172A] mt-1">${(avgPct / 10).toFixed(1)}<span class="text-base font-normal text-[#94A3B8]"> /10</span></div>
                <span class="status-info inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full mt-2">EASA Benchmark</span>
              </div>
              ${renderFlatDonutGauge(avgPct, '#60A5FA', 60)}
            </div>
            ${renderFlatSparkline([79, 82, 84, 85, avgPct], '#60A5FA')}
          </div>

          <div class="exec-card p-5 flex flex-col justify-between gap-3">
            <div class="flex items-start justify-between">
              <div>
                <span class="text-xs font-medium text-[#64748B]">Postęp wdrożenia (Proof)</span>
                <div class="text-3xl font-bold text-[#0F172A] mt-1">${(proofRate / 10).toFixed(1)}<span class="text-base font-normal text-[#94A3B8]"> /10</span></div>
                <span class="status-ok inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full mt-2">${verifiedCapa.length}/${state.capa.length} zweryfikowano</span>
              </div>
              ${renderFlatDonutGauge(proofRate, '#3B82F6', 60)}
            </div>
            ${renderFlatSparkline([20, 35, 45, 50, proofRate], '#3B82F6')}
          </div>

          <div class="exec-card p-5 flex flex-col justify-between gap-3">
            <div class="flex items-start justify-between">
              <div>
                <span class="text-xs font-medium text-[#64748B]">Przeprowadzone audyty</span>
                <div class="text-3xl font-bold text-[#0F172A] mt-1">${auditsSorted.length}</div>
                <span class="status-info inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full mt-2">4 strefy kluczowe</span>
              </div>
              ${renderFlatDonutGauge(94, '#60A5FA', 60)}
            </div>
            ${renderFlatSparkline([86, 88, 91, 92, 94], '#60A5FA')}
          </div>

          <div class="exec-card p-5 flex flex-col justify-between gap-3">
            <div class="flex items-start justify-between">
              <div>
                <span class="text-xs font-medium text-[#64748B]">Ostatni audyt terenowy</span>
                <div class="text-lg font-bold text-[#0F172A] mt-1 truncate">${latestAudit ? `${latestAudit.score}%` : '—'}</div>
                <span class="text-[11px] font-mono text-[#64748B] block mt-1">${latestAudit ? escapeHtml(formatShortDateTime(latestAudit.completedAt)) : ''}</span>
              </div>
              ${renderFlatDonutGauge(latestAudit ? latestAudit.score : 100, '#60A5FA', 60)}
            </div>
            ${renderFlatSparkline([80, 84, 86, 88, latestAudit ? latestAudit.score : 88], '#60A5FA')}
          </div>
        </section>

        <!-- Proof of Fix: Before vs After Showcase -->
        <section class="exec-card p-6 space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-base font-bold text-[#0F172A]">Porównanie wdrożeń „Przed vs Po” (Proof of Fix)</h2>
              <p class="text-xs text-[#64748B]">Zweryfikowane działania korygujące z dokumentacją fotograficzną z Terminalu T2 GDN</p>
            </div>
          </div>

          ${
            proofPairs.length > 0
              ? proofPairs
                  .slice(0, 2)
                  .map(
                    (c) => `
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <div class="aero-tile-subtle p-3 space-y-2">
                      <span class="text-[10px] font-mono font-bold uppercase text-[#B91C1C]">PRZED NAPRAWĄ • ${escapeHtml(c.location || '')}</span>
                      <img src="${c.beforePhoto}" alt="Przed" class="w-full h-48 object-cover rounded-xl border border-[#E2E8F0]" />
                      <p class="text-xs font-semibold text-[#0F172A]">${escapeHtml(c.title)}</p>
                    </div>
                    <div class="aero-tile-subtle p-3 space-y-2 border-[#BBF7D0] bg-[#ECFDF5]/40">
                      <span class="text-[10px] font-mono font-bold uppercase text-[#15803D]">✓ PO NAPRAWIE (ZWERYFIKOWANO)</span>
                      <img src="${c.afterPhoto}" alt="Po naprawie" class="w-full h-48 object-cover rounded-xl border border-[#BBF7D0]" />
                      <p class="text-xs font-semibold text-[#0F172A]">${escapeHtml(c.remediation)}</p>
                    </div>
                  </div>
                `
                  )
                  .join('')
              : fallbackPair
              ? `<p class="text-xs text-[#64748B]">Przykładowe zgłoszenie oczekuje na wgranie zdjęcia PO naprawie w zakładce „Zadania i Proof of Fix”.</p>`
              : ''
          }
        </section>

        <!-- Executive Summary AI Concise View -->
        <section class="exec-card p-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div class="space-y-2">
            <h3 class="text-xs font-bold uppercase text-[#15803D]">✓ 3 Mocne strony</h3>
            ${summary.strengths.map((s) => `<p class="text-xs text-[#0F172A] p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">${escapeHtml(s)}</p>`).join('')}
          </div>
          <div class="space-y-2">
            <h3 class="text-xs font-bold uppercase text-[#B91C1C]">⚠ 3 Ryzyka</h3>
            ${summary.risks.map((r) => `<p class="text-xs text-[#0F172A] p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">${escapeHtml(r)}</p>`).join('')}
          </div>
          <div class="space-y-2">
            <h3 class="text-xs font-bold uppercase text-[#2563EB]">→ Plan działań</h3>
            ${summary.actionPlan.map((a) => `<p class="text-xs text-[#0F172A] p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">${escapeHtml(a)}</p>`).join('')}
          </div>
        </section>
      </div>
    `;

    document.getElementById('br-exit-btn')?.addEventListener('click', () => toggleBoardroomMode(false));
    animateStatisticsIn(container);
  }

  window.FlyAuEnterprise = {
    analyzeRecidivism,
    renderRecidivismBadge,
    getScoreGaugeTheme,
    renderDepartmentLegend,
    renderMultiSegmentDonut,
    animateStatisticsIn,
    renderFlatDonutGauge,
    renderFlatSparkline,
    renderProofOfFixView,
    renderTerminalMapView,
    generateExecutiveSummaryAI,
    renderExecutiveAIView,
    renderBoardroomView
  };
})();
