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
  // 4. ARCHITECTURAL INTERACTIVE AIRPORT MAP VIEW ("MAPA OBIEKTU GDN")
  // =========================================================================
  let selectedMapZoneId = null;
  let mapZoneFilter = 'all'; // 'all' | 'issues' | 'clean'
  let mapPanelTab = 'open'; // 'open' | 'verified' | 'all'
  let mapAddIssueOpen = false;

  function renderTerminalMapView(container, ctx) {
    const { state, getZone, saveState, showToast, createSimulatedEvidencePhoto, compressImageFile, navigate, openAuditStudio, computeZoneStats } = ctx;
    const rec = analyzeRecidivism(state.audits, state.capa);
    const flyData = window.FlyAuData || {};
    const deptPalette = flyData.DEPARTMENTS_PALETTE || [];
    const inferDept = flyData.inferDeptIdFromAuditOrCapa;

    const getDeptMetaForCapa = (capaItem) => {
      const dId = inferDept ? inferDept(capaItem) : 'ops';
      return deptPalette.find((d) => d.id === dId) || { id: 'ops', shortName: capaItem.category || 'OPS', color: '#3B82F6', softBg: '#EFF6FF', softBorder: '#BFDBFE', textColor: '#1D4ED8' };
    };

    const getZoneMapStatus = (zoneId) => {
      const zoneCapas = state.capa.filter((c) => c.zoneId === zoneId);
      const openList = zoneCapas.filter((c) => c.status === 'open');
      const verifiedList = zoneCapas.filter((c) => c.status === 'verified' || c.status === 'closed');
      const openCnt = openList.length;
      const verifiedCnt = verifiedList.length;
      const criticalCnt = openList.filter((c) => c.priority === 'critical').length;
      const zStats = computeZoneStats ? computeZoneStats(zoneId) : null;
      const zAudits = state.audits.filter((a) => a.zoneId === zoneId);
      const score = zStats
        ? zStats.avgScore
        : zAudits.length
        ? Math.round(zAudits.reduce((s, a) => s + Number(a.score || 0), 0) / zAudits.length)
        : 100;

      if (openCnt === 0) {
        return {
          fill: '#ECFDF5',
          stroke: '#10B981',
          badgeBg: '#D1FAE5',
          badgeText: '#047857',
          statusText: '✓ 0 niezg.',
          hasIssues: false,
          openCnt,
          verifiedCnt,
          criticalCnt,
          score,
          openList,
          verifiedList,
          allList: zoneCapas
        };
      }
      if (criticalCnt > 0 || openCnt >= 3) {
        return {
          fill: '#FEF2F2',
          stroke: '#EF4444',
          badgeBg: '#FEE2E2',
          badgeText: '#B91C1C',
          statusText: `● ${openCnt} niezg.`,
          hasIssues: true,
          openCnt,
          verifiedCnt,
          criticalCnt,
          score,
          openList,
          verifiedList,
          allList: zoneCapas
        };
      }
      return {
        fill: '#FFFBEB',
        stroke: '#F59E0B',
        badgeBg: '#FEF3C7',
        badgeText: '#B45309',
        statusText: `▲ ${openCnt} niezg.`,
        hasIssues: true,
        openCnt,
        verifiedCnt,
        criticalCnt,
        score,
        openList,
        verifiedList,
        allList: zoneCapas
      };
    };

    // Ensure selectedMapZoneId points to a valid zone (default to security or first zone with open issues)
    if (!selectedMapZoneId || !state.zones.some((z) => z.id === selectedMapZoneId)) {
      const withIssues = state.zones.find((z) => state.capa.some((c) => c.zoneId === z.id && c.status === 'open'));
      selectedMapZoneId = withIssues ? withIssues.id : (state.zones[0]?.id || 'security');
    }

    const totalOpenAll = state.capa.filter((c) => c.status === 'open').length;
    const totalZonesWithIssues = state.zones.filter((z) => state.capa.some((c) => c.zoneId === z.id && c.status === 'open')).length;
    const totalCleanZones = state.zones.length - totalZonesWithIssues;

    const selectedZone = getZone(selectedMapZoneId);
    const selectedStatus = getZoneMapStatus(selectedMapZoneId);

    const panelItems =
      mapPanelTab === 'open'
        ? selectedStatus.openList
        : mapPanelTab === 'verified'
        ? selectedStatus.verifiedList
        : selectedStatus.allList;

    const zoneGroupAttrs = (zoneId) => {
      const st = getZoneMapStatus(zoneId);
      const isSelected = selectedMapZoneId === zoneId;
      const isDimmed =
        (mapZoneFilter === 'issues' && !st.hasIssues) ||
        (mapZoneFilter === 'clean' && st.hasIssues);
      return {
        st,
        isSelected,
        cls: `map-zone-group ${isSelected ? 'is-selected' : ''} ${isDimmed ? 'is-dimmed' : ''}`
      };
    };

    const renderZoneBadgeSVG = (x, y, w, st, isSelected) => `
      <rect x="${x}" y="${y}" width="${w}" height="22" rx="11" fill="${st.badgeBg}" />
      <text x="${x + w / 2}" y="${y + 15}" text-anchor="middle" fill="${st.badgeText}" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="700">${escapeHtml(st.statusText)}</text>
      ${
        isSelected
          ? `<rect x="${x - 70}" y="${y}" width="64" height="22" rx="11" fill="#2563EB" />
             <text x="${x - 38}" y="${y + 15}" text-anchor="middle" fill="#FFFFFF" font-family="'JetBrains Mono', monospace" font-size="10" font-weight="700">WYBRANY</text>`
          : ''
      }
    `;

    const mHangar = zoneGroupAttrs('hangar');
    const mRamp = zoneGroupAttrs('ramp');
    const mCabin = zoneGroupAttrs('cabin');
    const mCargo = zoneGroupAttrs('cargo');
    const mGates = zoneGroupAttrs('gates');
    const mSec = zoneGroupAttrs('security');
    const mBhs = zoneGroupAttrs('bhs');
    const mLand = zoneGroupAttrs('landside');
    const mKiss = zoneGroupAttrs('kissfly');

    container.innerHTML = `
      <div class="animate-view space-y-5">
        <!-- Header -->
        <section class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span class="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#3B82F6]">INTERAKTYWNY PLAN PORTU LOTNICZEGO GDAŃSK (GDN)</span>
            <h1 class="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-0.5">Mapa Obiektu i Niezgodności Stref</h1>
            <p class="text-sm text-[#64748B] mt-1">Kliknij dowolny obszar na mapie lotniska poniżej, aby zobaczyć jego pełną listę niezgodności i plan naprawczy.</p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <div class="aero-tab-track">
              <button type="button" data-map-filter="all" class="aero-tab px-3 py-1.5 text-xs ${mapZoneFilter === 'all' ? 'active' : ''}">Wszystkie (${state.zones.length})</button>
              <button type="button" data-map-filter="issues" class="aero-tab px-3 py-1.5 text-xs ${mapZoneFilter === 'issues' ? 'active' : ''}">Z niezgodnościami (${totalZonesWithIssues})</button>
              <button type="button" data-map-filter="clean" class="aero-tab px-3 py-1.5 text-xs ${mapZoneFilter === 'clean' ? 'active' : ''}">Czyste (${totalCleanZones})</button>
            </div>
            <label class="btn-action-outline px-3.5 py-2 rounded-xl text-xs cursor-pointer">
              🗺 Wgraj własny rzut
              <input type="file" id="map-upload-floorplan" accept="image/*" class="hidden" />
            </label>
            ${
              state.customMapImage
                ? `<button type="button" id="map-reset-floorplan" class="btn-action-outline px-3 py-2 rounded-xl text-xs">Przywróć mapę GDN</button>`
                : ''
            }
          </div>
        </section>

        <!-- Main Grid: Architectural Map + Side Nonconformity Inspector -->
        <div class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <!-- Left: Interactive Airport Map -->
          <section class="xl:col-span-7 exec-card p-4 sm:p-5 space-y-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs pb-2 border-b border-[#E2E8F0]">
              <div class="flex items-center gap-2">
                <span class="font-bold text-[#0F172A]">Schemat operacyjny GDN / EPGD</span>
                <span class="font-mono text-[11px] px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] font-semibold">${totalOpenAll} otwartych łącznie</span>
              </div>
              <div class="flex flex-wrap items-center gap-3 text-[11px] text-[#475569]">
                <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-[#10B981]"></span> Czysto (0)</span>
                <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-[#F59E0B]"></span> 1–2 niezg.</span>
                <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-[#EF4444]"></span> Pilne / ≥3</span>
                <span class="inline-flex items-center gap-1.5"><span class="w-3 h-2.5 rounded border-2 border-[#2563EB]"></span> Wybrany</span>
              </div>
            </div>

            <div class="relative w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F8FAFC]">
              ${
                state.customMapImage
                  ? `<img src="${state.customMapImage}" alt="Własny rzut obiektu GDN" class="w-full h-auto max-h-[540px] object-contain bg-white block" />`
                  : `
                    <svg viewBox="0 0 1120 740" class="w-full h-auto block select-none" role="img" aria-label="Interaktywna mapa wszystkich 9 obszarów Portu Lotniczego Gdańsk">
                      <defs>
                        <pattern id="gdn-blueprint-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                          <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#E2E8F0" stroke-width="0.6" />
                        </pattern>
                      </defs>

                      <!-- Background Blueprint Grid -->
                      <rect x="0" y="0" width="1120" height="740" fill="#F8FAFC" />
                      <rect x="0" y="0" width="1120" height="740" fill="url(#gdn-blueprint-grid)" opacity="0.65" />

                      <!-- Runway RWY 11 / 29 Strip -->
                      <rect x="24" y="14" width="1072" height="50" rx="10" fill="#E2E8F0" stroke="#CBD5E1" stroke-width="1.5" />
                      <!-- Threshold Markings -->
                      <g fill="#FFFFFF" opacity="0.9">
                        <rect x="38" y="21" width="18" height="4" rx="1" />
                        <rect x="38" y="29" width="18" height="4" rx="1" />
                        <rect x="38" y="37" width="18" height="4" rx="1" />
                        <rect x="38" y="45" width="18" height="4" rx="1" />
                        <rect x="1064" y="21" width="18" height="4" rx="1" />
                        <rect x="1064" y="29" width="18" height="4" rx="1" />
                        <rect x="1064" y="37" width="18" height="4" rx="1" />
                        <rect x="1064" y="45" width="18" height="4" rx="1" />
                      </g>
                      <line x1="72" y1="39" x2="1048" y2="39" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="14 10" opacity="0.9" />
                      <rect x="380" y="26" width="360" height="26" rx="13" fill="#0F172A" opacity="0.78" />
                      <text x="560" y="43" text-anchor="middle" fill="#FFFFFF" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="700">RWY 11 / 29 • STREFA POWIETRZNA (AIRSIDE)</text>

                      <!-- Taxiway connectors -->
                      <rect x="130" y="64" width="18" height="18" fill="#CBD5E1" />
                      <rect x="420" y="64" width="18" height="18" fill="#CBD5E1" />
                      <rect x="720" y="64" width="18" height="18" fill="#CBD5E1" />
                      <rect x="970" y="64" width="18" height="18" fill="#CBD5E1" />

                      <!-- ==================== AIRSIDE BAND (4 AREAS) ==================== -->

                      <!-- 1. HANGAR MRO -->
                      <g data-map-zone="hangar" class="${mHangar.cls}">
                        <rect class="map-zone-bg" x="24" y="82" width="230" height="164" rx="14" fill="${mHangar.st.fill}" stroke="${mHangar.st.stroke}" stroke-width="2" />
                        <text x="40" y="106" fill="#64748B" font-family="'JetBrains Mono', monospace" font-size="10" font-weight="700">HGR • MRO</text>
                        ${renderZoneBadgeSVG(148, 92, 92, mHangar.st, mHangar.isSelected)}
                        <text x="40" y="142" fill="#0F172A" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" font-weight="800">Hangar MRO</text>
                        <text x="40" y="160" fill="#475569" font-family="'Plus Jakarta Sans', sans-serif" font-size="11">Obsługa techniczna • 5S</text>
                        <!-- Architectural bay arches -->
                        <g stroke="${mHangar.st.stroke}" stroke-width="1.2" fill="none" opacity="0.45">
                          <rect x="40" y="178" width="58" height="52" rx="6" />
                          <rect x="110" y="178" width="58" height="52" rx="6" />
                          <rect x="180" y="178" width="58" height="52" rx="6" />
                        </g>
                      </g>

                      <!-- 2. PŁYTA POSTOJOWA (RAMP & GSE) -->
                      <g data-map-zone="ramp" class="${mRamp.cls}">
                        <rect class="map-zone-bg" x="270" y="82" width="320" height="164" rx="14" fill="${mRamp.st.fill}" stroke="${mRamp.st.stroke}" stroke-width="2" />
                        <text x="286" y="106" fill="#64748B" font-family="'JetBrains Mono', monospace" font-size="10" font-weight="700">RAMP • PPS 1–34</text>
                        ${renderZoneBadgeSVG(484, 92, 92, mRamp.st, mRamp.isSelected)}
                        <text x="286" y="142" fill="#0F172A" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" font-weight="800">Płyta Postojowa (Ramp)</text>
                        <text x="286" y="160" fill="#475569" font-family="'Plus Jakarta Sans', sans-serif" font-size="11">Stanowiska PPS • Sprzęt GSE &amp; FOD</text>
                        <!-- Stand lines & 2 clean parked aircraft silhouettes -->
                        <g stroke="#94A3B8" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.7">
                          <line x1="355" y1="176" x2="355" y2="236" />
                          <line x1="495" y1="176" x2="495" y2="236" />
                        </g>
                        <g fill="#64748B" opacity="0.35">
                          <path d="M355 184 L359 198 L377 207 L377 212 L359 207 L359 221 L366 226 L366 229 L355 227 L344 229 L344 226 L351 221 L351 207 L333 212 L333 207 L351 198 Z" />
                          <path d="M495 184 L499 198 L517 207 L517 212 L499 207 L499 221 L506 226 L506 229 L495 227 L484 229 L484 226 L491 221 L491 207 L473 212 L473 207 L491 198 Z" />
                        </g>
                      </g>

                      <!-- 3. KABINA SAMOLOTU -->
                      <g data-map-zone="cabin" class="${mCabin.cls}">
                        <rect class="map-zone-bg" x="606" y="82" width="244" height="164" rx="14" fill="${mCabin.st.fill}" stroke="${mCabin.st.stroke}" stroke-width="2" />
                        <text x="622" y="106" fill="#64748B" font-family="'JetBrains Mono', monospace" font-size="10" font-weight="700">CABIN • TURNAROUND</text>
                        ${renderZoneBadgeSVG(744, 92, 92, mCabin.st, mCabin.isSelected)}
                        <text x="622" y="142" fill="#0F172A" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" font-weight="800">Kabina Samolotu</text>
                        <text x="622" y="160" fill="#475569" font-family="'Plus Jakarta Sans', sans-serif" font-size="11">Sprzątanie • Catering • Bezpieczeństwo</text>
                        <g fill="#64748B" opacity="0.35">
                          <path d="M728 182 L733 197 L756 208 L756 214 L733 208 L733 223 L742 229 L742 233 L728 230 L714 233 L714 229 L723 223 L723 208 L700 214 L700 208 L723 197 Z" />
                        </g>
                      </g>

                      <!-- 4. TERMINAL CARGO -->
                      <g data-map-zone="cargo" class="${mCargo.cls}">
                        <rect class="map-zone-bg" x="866" y="82" width="230" height="164" rx="14" fill="${mCargo.st.fill}" stroke="${mCargo.st.stroke}" stroke-width="2" />
                        <text x="882" y="106" fill="#64748B" font-family="'JetBrains Mono', monospace" font-size="10" font-weight="700">CRG • CARGO &amp; DGR</text>
                        ${renderZoneBadgeSVG(990, 92, 92, mCargo.st, mCargo.isSelected)}
                        <text x="882" y="142" fill="#0F172A" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" font-weight="800">Terminal Cargo</text>
                        <text x="882" y="160" fill="#475569" font-family="'Plus Jakarta Sans', sans-serif" font-size="11">Palety ULD • Magazyn &amp; DGR</text>
                        <!-- ULD pallet slots -->
                        <g stroke="${mCargo.st.stroke}" stroke-width="1.2" fill="none" opacity="0.45">
                          <rect x="882" y="180" width="42" height="48" rx="4" />
                          <rect x="932" y="180" width="42" height="48" rx="4" />
                          <rect x="982" y="180" width="42" height="48" rx="4" />
                          <rect x="1032" y="180" width="42" height="48" rx="4" />
                        </g>
                      </g>

                      <!-- Jetbridges Connector Band -->
                      <g fill="#DBEAFE" stroke="#93C5FD" stroke-width="1.2">
                        <rect x="120" y="246" width="16" height="32" rx="3" />
                        <rect x="347" y="246" width="16" height="32" rx="3" />
                        <rect x="487" y="246" width="16" height="32" rx="3" />
                        <rect x="720" y="246" width="16" height="32" rx="3" />
                        <rect x="960" y="246" width="16" height="32" rx="3" />
                      </g>
                      <text x="560" y="266" text-anchor="middle" fill="#3B82F6" font-family="'JetBrains Mono', monospace" font-size="10" font-weight="700">RĘKAWY PASAŻERSKIE T2</text>

                      <!-- ==================== TERMINAL T2 BUILDING SHELL ==================== -->
                      <rect x="24" y="278" width="1072" height="350" rx="18" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2" />
                      <text x="42" y="297" fill="#64748B" font-family="'JetBrains Mono', monospace" font-size="10" font-weight="700">TERMINAL PASAŻERSKI T2 • PORT LOTNICZY GDAŃSK</text>

                      <!-- 5. BRAMKI ODLOTÓW (GATES A1-A12) -->
                      <g data-map-zone="gates" class="${mGates.cls}">
                        <rect class="map-zone-bg" x="42" y="306" width="1036" height="92" rx="12" fill="${mGates.st.fill}" stroke="${mGates.st.stroke}" stroke-width="2" />
                        ${renderZoneBadgeSVG(968, 316, 94, mGates.st, mGates.isSelected)}
                        <text x="58" y="334" fill="#0F172A" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" font-weight="800">Bramki Odlotów (Gates A1–A12 / Non-Schengen)</text>
                        <text x="58" y="352" fill="#475569" font-family="'Plus Jakarta Sans', sans-serif" font-size="11">Gotowość stanowisk boardingowych • FIDS • Separacja strefy Non-Schengen</text>
                        <g font-family="'JetBrains Mono', monospace" font-size="10" font-weight="700" fill="#475569">
                          <rect x="58" y="364" width="44" height="22" rx="6" fill="#FFFFFF" stroke="#CBD5E1" /><text x="80" y="379" text-anchor="middle">A1</text>
                          <rect x="110" y="364" width="44" height="22" rx="6" fill="#FFFFFF" stroke="#CBD5E1" /><text x="132" y="379" text-anchor="middle">A2</text>
                          <rect x="162" y="364" width="44" height="22" rx="6" fill="#FFFFFF" stroke="#CBD5E1" /><text x="184" y="379" text-anchor="middle">A4</text>
                          <rect x="214" y="364" width="44" height="22" rx="6" fill="#FFFFFF" stroke="#CBD5E1" /><text x="236" y="379" text-anchor="middle">A6</text>
                          <rect x="266" y="364" width="44" height="22" rx="6" fill="#FFFFFF" stroke="#CBD5E1" /><text x="288" y="379" text-anchor="middle">A8</text>
                          <rect x="318" y="364" width="52" height="22" rx="6" fill="#FFFFFF" stroke="#CBD5E1" /><text x="344" y="379" text-anchor="middle">A10</text>
                          <rect x="378" y="364" width="52" height="22" rx="6" fill="#FFFFFF" stroke="#CBD5E1" /><text x="404" y="379" text-anchor="middle">A12</text>
                        </g>
                      </g>

                      <!-- 6. STREFA KONTROLI BEZPIECZEŃSTWA (SECURITY CHECK) -->
                      <g data-map-zone="security" class="${mSec.cls}">
                        <rect class="map-zone-bg" x="42" y="412" width="586" height="102" rx="12" fill="${mSec.st.fill}" stroke="${mSec.st.stroke}" stroke-width="2" />
                        ${renderZoneBadgeSVG(520, 422, 92, mSec.st, mSec.isSelected)}
                        <text x="58" y="442" fill="#0F172A" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" font-weight="800">Strefa Kontroli Bezpieczeństwa (Security Check)</text>
                        <text x="58" y="460" fill="#475569" font-family="'Plus Jakarta Sans', sans-serif" font-size="11">Linie skanowania 1–10 • Fast Track • Stanowiska ETD &amp; SOL</text>
                        <!-- Security Lane Indicators -->
                        <g fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1">
                          <rect x="58" y="474" width="76" height="24" rx="5" />
                          <rect x="142" y="474" width="76" height="24" rx="5" />
                          <rect x="226" y="474" width="76" height="24" rx="5" />
                          <rect x="310" y="474" width="110" height="24" rx="5" fill="#EFF6FF" stroke="#93C5FD" />
                        </g>
                        <g font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="700" fill="#475569">
                          <text x="96" y="490" text-anchor="middle">LINIA 1–3</text>
                          <text x="180" y="490" text-anchor="middle">LINIA 4–6</text>
                          <text x="264" y="490" text-anchor="middle">LINIA 7–10</text>
                          <text x="365" y="490" text-anchor="middle" fill="#2563EB">FAST TRACK</text>
                        </g>
                      </g>

                      <!-- 7. SORTOWNIA I OBSŁUGA BAGAŻOWA (BHS) -->
                      <g data-map-zone="bhs" class="${mBhs.cls}">
                        <rect class="map-zone-bg" x="644" y="412" width="434" height="202" rx="12" fill="${mBhs.st.fill}" stroke="${mBhs.st.stroke}" stroke-width="2" />
                        ${renderZoneBadgeSVG(968, 422, 94, mBhs.st, mBhs.isSelected)}
                        <text x="662" y="442" fill="#0F172A" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" font-weight="800">Sortownia Bagażowa (BHS)</text>
                        <text x="662" y="460" fill="#475569" font-family="'Plus Jakarta Sans', sans-serif" font-size="11">Karuzele 1–4 • Wyjście EW-3 • 5S &amp; BHP</text>
                        <!-- Conveyor Belt Loop Illustration -->
                        <rect x="668" y="484" width="386" height="106" rx="28" fill="#FFFFFF" fill-opacity="0.7" stroke="${mBhs.st.stroke}" stroke-width="1.5" stroke-dasharray="6 4" />
                        <rect x="706" y="510" width="310" height="54" rx="18" fill="none" stroke="#94A3B8" stroke-width="1.5" />
                        <text x="861" y="541" text-anchor="middle" fill="#475569" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="700">TAŚMOCIĄGI SORTOWNI BHS 1–4</text>
                      </g>

                      <!-- 8. TERMINAL PASAŻERSKI (LANDSIDE & PRM) -->
                      <g data-map-zone="landside" class="${mLand.cls}">
                        <rect class="map-zone-bg" x="42" y="528" width="586" height="86" rx="12" fill="${mLand.st.fill}" stroke="${mLand.st.stroke}" stroke-width="2" />
                        ${renderZoneBadgeSVG(520, 538, 92, mLand.st, mLand.isSelected)}
                        <text x="58" y="558" fill="#0F172A" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" font-weight="800">Terminal Pasażerski (Landside &amp; PRM)</text>
                        <text x="58" y="576" fill="#475569" font-family="'Plus Jakarta Sans', sans-serif" font-size="11">Hala Check-in 1–28 • Przyloty • Dostępność PRM i Wyjścia Ewakuacyjne</text>
                        <g font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="700" fill="#475569">
                          <text x="58" y="598">CHECK-IN 1–28  •  PUNKT PRM  •  HALA PRZYLOTÓW</text>
                        </g>
                      </g>

                      <!-- ==================== FORECOURT BAND ==================== -->

                      <!-- 9. STREFA KISS & FLY -->
                      <g data-map-zone="kissfly" class="${mKiss.cls}">
                        <rect class="map-zone-bg" x="24" y="642" width="1072" height="82" rx="14" fill="${mKiss.st.fill}" stroke="${mKiss.st.stroke}" stroke-width="2" />
                        ${renderZoneBadgeSVG(988, 654, 94, mKiss.st, mKiss.isSelected)}
                        <line x1="42" y1="704" x2="1078" y2="704" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="10 8" opacity="0.65" />
                        <!-- Crosswalk marks connecting to Terminal -->
                        <g fill="#FFFFFF" opacity="0.85">
                          <rect x="290" y="644" width="6" height="12" rx="1" />
                          <rect x="302" y="644" width="6" height="12" rx="1" />
                          <rect x="314" y="644" width="6" height="12" rx="1" />
                          <rect x="326" y="644" width="6" height="12" rx="1" />
                        </g>
                        <text x="42" y="672" fill="#0F172A" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" font-weight="800">Strefa Kiss &amp; Fly (Podjazd przed Terminalem T2)</text>
                        <text x="42" y="690" fill="#475569" font-family="'Plus Jakarta Sans', sans-serif" font-size="11">Pas Drop-Off • Limit postoju 10 min • Oznakowanie poziome i pionowe • PRM</text>
                      </g>
                    </svg>
                  `
              }
            </div>

            <!-- Synchronized Quick Area Selector Bar (Covers ALL zones including any custom zones) -->
            <div class="pt-1">
              <p class="text-[11px] font-semibold text-[#64748B] mb-2">Wszystkie obszary lotniska (${state.zones.length}) — kliknij, aby wyświetlić niezgodności:</p>
              <div class="flex flex-wrap gap-1.5">
                ${state.zones
                  .map((z) => {
                    const st = getZoneMapStatus(z.id);
                    const isSel = selectedMapZoneId === z.id;
                    const dotColor = st.openCnt === 0 ? '#10B981' : st.criticalCnt > 0 || st.openCnt >= 3 ? '#EF4444' : '#F59E0B';
                    return `
                      <button
                        type="button"
                        data-map-zone="${z.id}"
                        class="px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                          isSel
                            ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8]'
                            : 'bg-white border-[#E2E8F0] text-[#334155] hover:border-[#93C5FD]'
                        }"
                      >
                        <span class="w-2 h-2 rounded-full shrink-0" style="background-color:${dotColor};"></span>
                        <span>${escapeHtml(z.shortName)}</span>
                        <span class="font-mono text-[10px] px-1.5 py-0.5 rounded-full ${
                          st.openCnt > 0 ? 'bg-[#FEE2E2] text-[#B91C1C]' : 'bg-[#ECFDF5] text-[#047857]'
                        }">${st.openCnt}</span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          </section>

          <!-- Right: Live Nonconformity Inspector for Selected Area -->
          <aside class="xl:col-span-5 space-y-4">
            <section class="exec-card p-5 space-y-4">
              <!-- Selected Area Summary Header -->
              <div class="flex items-start justify-between gap-3 pb-3.5 border-b border-[#E2E8F0]">
                <div class="flex items-start gap-3 min-w-0">
                  <span class="w-10 h-10 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0">
                    ${selectedZone.icon || ''}
                  </span>
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#F1F5F9] text-[#475569]">${escapeHtml(selectedZone.code)}</span>
                      <span class="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full ${selectedStatus.score >= 90 ? 'status-ok' : 'status-warn'}">${selectedStatus.score}% zgodności</span>
                    </div>
                    <h2 class="text-base sm:text-lg font-bold text-[#0F172A] mt-1 leading-snug">${escapeHtml(selectedZone.name)}</h2>
                    <p class="text-[11px] text-[#64748B] truncate">${escapeHtml(selectedZone.defaultManager || '')}</p>
                  </div>
                </div>
              </div>

              <!-- Quick Actions for Selected Zone -->
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" id="map-start-zone-audit" class="btn-primary-flat px-3.5 py-2 rounded-xl text-xs">
                  ✈ Nowy audyt w obszarze
                </button>
                <button type="button" id="map-open-zone-hub" class="btn-action-outline px-3 py-2 rounded-xl text-xs">
                  Otwórz widok obszaru →
                </button>
                <button type="button" id="map-toggle-add-issue" class="btn-action-outline px-3 py-2 rounded-xl text-xs">
                  ${mapAddIssueOpen ? '✕ Anuluj' : '+ Zgłoś niezgodność'}
                </button>
              </div>

              <!-- Inline Add Nonconformity Form for This Zone -->
              ${
                mapAddIssueOpen
                  ? `
                    <form id="map-add-issue-form" class="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DBEAFE] space-y-2.5">
                      <div class="text-xs font-bold text-[#0F172A]">Nowa niezgodność — ${escapeHtml(selectedZone.shortName)}</div>
                      <input id="mi-title" type="text" required placeholder="Co wymaga poprawy? (np. Brak piktogramu EW, uszkodzona linia 5S)" class="w-full px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs" />
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input id="mi-location" type="text" value="${escapeHtml(selectedZone.shortName)}" placeholder="Dokładne miejsce (np. Bramka A4)" class="px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs" />
                        <select id="mi-prio" class="px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold">
                          <option value="critical">Priorytet: Krytyczny</option>
                          <option value="high" selected>Priorytet: Pilny</option>
                          <option value="normal">Priorytet: Standard</option>
                        </select>
                      </div>
                      <input id="mi-remediation" type="text" placeholder="Zalecenie naprawcze (Co poprawić i jak)" class="w-full px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs" />
                      <div class="flex justify-end gap-2">
                        <button type="submit" class="btn-primary-flat px-4 py-1.5 rounded-lg text-xs">💾 Zapisz na mapie</button>
                      </div>
                    </form>
                  `
                  : ''
              }

              <!-- Inspector Filter Tabs -->
              <div class="aero-tab-track w-full flex">
                <button type="button" data-map-tab="open" class="aero-tab flex-1 py-1.5 text-xs ${mapPanelTab === 'open' ? 'active' : ''}">Otwarte (${selectedStatus.openCnt})</button>
                <button type="button" data-map-tab="verified" class="aero-tab flex-1 py-1.5 text-xs ${mapPanelTab === 'verified' ? 'active' : ''}">Zweryfikowane (${selectedStatus.verifiedCnt})</button>
                <button type="button" data-map-tab="all" class="aero-tab flex-1 py-1.5 text-xs ${mapPanelTab === 'all' ? 'active' : ''}">Wszystkie (${selectedStatus.allList.length})</button>
              </div>

              <!-- Nonconformity Cards List -->
              <div class="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                ${
                  panelItems.length === 0
                    ? `
                      <div class="p-6 rounded-xl bg-[#ECFDF5]/60 border border-[#A7F3D0] text-center space-y-1.5">
                        <div class="text-sm font-bold text-[#047857]">✓ Brak niezgodności w tym widoku</div>
                        <p class="text-xs text-[#065F46]">
                          ${
                            mapPanelTab === 'open'
                              ? `Obszar „${escapeHtml(selectedZone.shortName)}” nie ma aktualnie otwartych usterek — standard utrzymany.`
                              : `Brak zapisów w zakładce „${mapPanelTab}” dla tego obszaru.`
                          }
                        </p>
                      </div>
                    `
                    : panelItems
                        .map((c) => {
                          const isVerified = c.status === 'verified' || c.status === 'closed';
                          const isRec = rec.isCapaRecurring(c);
                          const dm = getDeptMetaForCapa(c);
                          return `
                            <article class="p-3.5 rounded-xl bg-white border ${isVerified ? 'border-[#A7F3D0]' : 'border-[#E2E8F0]'} space-y-2.5 hover:border-[#93C5FD] transition-colors">
                              <div class="flex flex-wrap items-center justify-between gap-1.5">
                                <div class="flex flex-wrap items-center gap-1.5">
                                  <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold border inline-flex items-center gap-1" style="background-color:${dm.softBg}; border-color:${dm.softBorder}; color:${dm.textColor};">
                                    <span class="w-1.5 h-1.5 rounded-full" style="background-color:${dm.color};"></span>
                                    ${escapeHtml(dm.shortName)}
                                  </span>
                                  <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full ${isVerified ? 'status-ok' : c.priority === 'critical' ? 'status-alert' : 'status-warn'}">
                                    ${isVerified ? '✓ Zweryfikowano' : c.priority === 'critical' ? 'Krytyczny' : c.priority === 'high' ? 'Pilny' : 'Standard'}
                                  </span>
                                  ${isRec ? renderRecidivismBadge('Powtarzalny') : ''}
                                </div>
                                <span class="font-mono text-[10px] text-[#64748B]">${escapeHtml(c.id)}</span>
                              </div>

                              <div>
                                <h3 class="text-xs sm:text-[13px] font-bold text-[#0F172A] leading-snug">${escapeHtml(c.title)}</h3>
                                <p class="text-[11px] text-[#64748B] mt-0.5">
                                  Miejsce: <strong class="text-[#0F172A]">${escapeHtml(c.location || selectedZone.shortName)}</strong> • Termin: <span class="font-mono">${escapeHtml(c.dueDate || '—')}</span>
                                </p>
                              </div>

                              ${
                                c.remediation
                                  ? `<p class="text-[11px] text-[#334155] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-1.5"><strong class="text-[#2563EB]">Plan naprawczy:</strong> ${escapeHtml(c.remediation)}</p>`
                                  : ''
                              }

                              ${
                                c.beforePhoto || c.afterPhoto
                                  ? `
                                    <div class="flex flex-wrap items-center gap-2 pt-0.5">
                                      ${
                                        c.beforePhoto
                                          ? `<div class="flex items-center gap-1.5 p-1 rounded-lg bg-[#FEF2F2] border border-[#FECACA]"><img src="${c.beforePhoto}" alt="Przed" class="w-12 h-8 object-cover rounded" /><span class="text-[9px] font-bold text-[#B91C1C] pr-1">PRZED</span></div>`
                                          : ''
                                      }
                                      ${
                                        c.afterPhoto
                                          ? `<div class="flex items-center gap-1.5 p-1 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0]"><img src="${c.afterPhoto}" alt="Po" class="w-12 h-8 object-cover rounded" /><span class="text-[9px] font-bold text-[#15803D] pr-1">✓ PO</span></div>`
                                          : ''
                                      }
                                    </div>
                                  `
                                  : ''
                              }

                              <div class="flex items-center justify-between gap-2 pt-1 border-t border-[#F1F5F9]">
                                <span class="text-[10px] text-[#64748B] truncate">${escapeHtml(c.owner || '')}</span>
                                <button type="button" data-map-go-proof="${c.id}" class="btn-action-outline px-2.5 py-1 rounded-lg text-[11px] shrink-0">
                                  ${isVerified ? 'Zobacz w Proof of Fix →' : 'Napraw / Wgraj PO →'}
                                </button>
                              </div>
                            </article>
                          `;
                        })
                        .join('')
                }
              </div>
            </section>
          </aside>
        </div>
      </div>
    `;

    // Bind zone selection (both SVG areas and quick chips below map)
    container.querySelectorAll('[data-map-zone]').forEach((el) => {
      el.addEventListener('click', () => {
        selectedMapZoneId = el.getAttribute('data-map-zone');
        mapAddIssueOpen = false;
        renderTerminalMapView(container, ctx);
      });
    });

    container.querySelectorAll('[data-map-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mapZoneFilter = btn.getAttribute('data-map-filter') || 'all';
        renderTerminalMapView(container, ctx);
      });
    });

    container.querySelectorAll('[data-map-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mapPanelTab = btn.getAttribute('data-map-tab') || 'open';
        renderTerminalMapView(container, ctx);
      });
    });

    document.getElementById('map-start-zone-audit')?.addEventListener('click', () => {
      if (openAuditStudio) openAuditStudio({ zoneId: selectedMapZoneId });
    });

    document.getElementById('map-open-zone-hub')?.addEventListener('click', () => {
      navigate('zones-hub', { zoneId: selectedMapZoneId });
    });

    document.getElementById('map-toggle-add-issue')?.addEventListener('click', () => {
      mapAddIssueOpen = !mapAddIssueOpen;
      renderTerminalMapView(container, ctx);
    });

    document.getElementById('map-add-issue-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = (document.getElementById('mi-title')?.value || '').trim();
      const location = (document.getElementById('mi-location')?.value || '').trim() || selectedZone.shortName;
      const priority = document.getElementById('mi-prio')?.value || 'high';
      const remediation = (document.getElementById('mi-remediation')?.value || '').trim() || `Usunąć niezgodność w obszarze ${selectedZone.shortName}.`;
      if (!title) {
        showToast('Wpisz opis niezgodności.', 'error');
        return;
      }
      const nextId = `CAPA-GDN-${String(105 + state.capa.length).padStart(3, '0')}`;
      const curUser = window.FlyAuAuth ? window.FlyAuAuth.getCurrentUser() : null;
      const beforePhoto = createSimulatedEvidencePhoto(title, location, 'OPS', 'before');
      state.capa.unshift({
        id: nextId,
        zoneId: selectedMapZoneId,
        category: 'OPS',
        priority,
        title,
        remediation,
        owner: selectedZone.defaultManager || 'Kierownik Strefy',
        department: curUser ? curUser.department : 'Operacje Terminalowe',
        createdBy: curUser ? curUser.fullName : 'Audytor Terenowy',
        location,
        dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
        auditRef: null,
        status: 'open',
        beforePhoto,
        afterPhoto: ''
      });
      mapAddIssueOpen = false;
      mapPanelTab = 'open';
      saveState();
      renderTerminalMapView(container, ctx);
      showToast(`Dodano niezgodność ${nextId} w obszarze ${selectedZone.shortName}.`);
    });

    container.querySelectorAll('[data-map-go-proof]').forEach((btn) => {
      btn.addEventListener('click', () => navigate('proof'));
    });

    document.getElementById('map-upload-floorplan')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      state.customMapImage = await compressImageFile(file);
      saveState();
      renderTerminalMapView(container, ctx);
      showToast('Wgrano własny rzut terminala do mapy obiektu.');
    });

    document.getElementById('map-reset-floorplan')?.addEventListener('click', () => {
      state.customMapImage = '';
      saveState();
      renderTerminalMapView(container, ctx);
      showToast('Przywrócono schemat Portu Lotniczego Gdańsk (GDN).');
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
