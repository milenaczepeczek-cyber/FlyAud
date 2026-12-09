/* FlyAu — Executive Aerospace Dual Report Generator
   1) Raport dla Zarządu (Strict A4 One-Pager: 794px × 1122px, 3 SVG Stat Rings + Trend + 5S)
   2) Raport dla Kierownika Obszaru (SVG Analytics + Colorful 5S + Photos + How to Fix)
*/

(function () {
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function truncateText(str, maxLen) {
    if (!str) return '';
    const clean = String(str).trim().replace(/\s+/g, ' ');
    if (clean.length <= maxLen) return clean;
    return clean.slice(0, Math.max(0, maxLen - 1)).trimEnd() + '…';
  }

  function formatDateTimePL(isoStr) {
    try {
      const d = new Date(isoStr);
      const datePart = d.toLocaleDateString('pl-PL', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      });
      const timePart = d.toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit'
      });
      const utcHours = String(d.getUTCHours()).padStart(2, '0');
      const utcMins = String(d.getUTCMinutes()).padStart(2, '0');
      return `${datePart} • ${timePart} LT (${utcHours}:${utcMins} UTC)`;
    } catch (e) {
      return isoStr || '';
    }
  }

  function getItemPhotos(item) {
    if (Array.isArray(item.photos) && item.photos.length > 0) return item.photos;
    if (item.photo) return [item.photo];
    return [];
  }

  function getPriorityMeta(priority) {
    if (priority === 'critical') {
      return {
        label: 'KRYTYCZNY • NATYCHMIAST',
        sla: 'Bieżąca zmiana',
        bg: '#DC2626',
        text: '#FFFFFF',
        softBg: '#FEF2F2',
        border: '#FCA5A5',
        accent: '#DC2626'
      };
    }
    if (priority === 'high') {
      return {
        label: 'PILNY • DO 24H',
        sla: 'Maks. 24h',
        bg: '#D97706',
        text: '#FFFFFF',
        softBg: '#FFFBEB',
        border: '#FDE68A',
        accent: '#D97706'
      };
    }
    return {
      label: 'STANDARD • DO 3 DNI',
      sla: 'Maks. 72h (CAPA)',
      bg: '#4F46E5',
      text: '#FFFFFF',
      softBg: '#EEF2FF',
      border: '#C7D2FE',
      accent: '#4F46E5'
    };
  }

  const PILLAR_PALETTES = {
    S1: { accent: '#0284C7', softBg: '#F0F9FF', border: '#7DD3FC', labelBg: '#E0F2FE', labelText: '#0369A1' },
    S2: { accent: '#4F46E5', softBg: '#EEF2FF', border: '#A5B4FC', labelBg: '#E0E7FF', labelText: '#3730A3' },
    S3: { accent: '#0D9488', softBg: '#F0FDFA', border: '#5EEAD4', labelBg: '#CCFBF1', labelText: '#0F766E' },
    S4: { accent: '#D97706', softBg: '#FFFBEB', border: '#FCD34D', labelBg: '#FEF3C7', labelText: '#B45309' },
    S5: { accent: '#1D4ED8', softBg: '#EFF6FF', border: '#93C5FD', labelBg: '#DBEAFE', labelText: '#1E40AF' }
  };

  function compute5SPillarSummary(audit) {
    const pillars = window.FlyAuData.FIVE_S_PILLARS || [];
    const items = audit.items || [];
    const results = [];
    pillars.forEach((p) => {
      const matching = items.filter((it) => String(it.category || '').startsWith(p.short));
      if (matching.length > 0) {
        const pass = matching.filter((it) => it.status === 'ok').length;
        const evalTotal = matching.filter((it) => it.status === 'ok' || it.status === 'fail').length || matching.length;
        results.push({
          ...p,
          pass,
          total: evalTotal,
          palette: PILLAR_PALETTES[p.short] || PILLAR_PALETTES.S1
        });
      }
    });
    return results;
  }

  // =========================================================================
  // HISTORICAL COMPARISON & SVG EXECUTIVE VISUALS
  // =========================================================================
  function computeHistoricalComparison(audit, allAudits) {
    const list = Array.isArray(allAudits) && allAudits.length > 0 ? [...allAudits] : [audit];
    const sortedAsc = list.sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt));
    const currentTs = new Date(audit.completedAt).getTime();

    const sameZoneOthers = sortedAsc.filter((a) => a.zoneId === audit.zoneId && a.id !== audit.id);
    const earlierSameZone = sameZoneOthers.filter((a) => new Date(a.completedAt).getTime() <= currentTs);
    const prevSameZone = earlierSameZone.length > 0 ? earlierSameZone[earlierSameZone.length - 1] : sameZoneOthers[sameZoneOthers.length - 1] || null;

    const anyEarlier = sortedAsc.filter((a) => a.id !== audit.id && new Date(a.completedAt).getTime() <= currentTs);
    const prevAny = anyEarlier.length > 0 ? anyEarlier[anyEarlier.length - 1] : sortedAsc.find((a) => a.id !== audit.id) || null;

    const prevAudit = prevSameZone || prevAny;
    const prevScore = prevAudit ? Number(prevAudit.score) : 82;
    const delta = Number(audit.score) - prevScore;
    const prevSubtitle = prevSameZone
      ? `Poprz. w strefie (${String(prevSameZone.id).slice(-4)})`
      : prevAny
      ? `Poprz. EPGD (${String(prevAny.id).slice(-4)})`
      : 'Benchmark bazowy';

    const airportAvg = Math.round(sortedAsc.reduce((sum, a) => sum + Number(a.score || 0), 0) / sortedAsc.length);
    const airportDiff = Number(audit.score) - airportAvg;

    // Build 4-5 trend bars ending with current audit
    const historyPool = sameZoneOthers.length >= 2 ? sameZoneOthers : sortedAsc.filter((a) => a.id !== audit.id);
    const tail = historyPool.slice(-3).map((a) => ({
      label: `#${String(a.id || '').slice(-4)}`,
      score: Number(a.score || 0),
      isCurrent: false
    }));

    if (tail.length === 0) {
      tail.push({ label: 'Baz.', score: 82, isCurrent: false });
    }
    tail.push({
      label: `#${String(audit.id || '').slice(-4)}`,
      score: Number(audit.score || 0),
      isCurrent: true
    });

    return {
      prevScore,
      delta,
      prevSubtitle,
      airportAvg,
      airportDiff,
      trendPoints: tail,
      totalCompared: sortedAsc.length
    };
  }

  function renderSvgRing(percent, strokeColor, trackColor, size) {
    const pct = Math.max(0, Math.min(100, Number(percent) || 0));
    const r = (size - 12) / 2;
    const cx = size / 2;
    const cy = size / 2;
    const circ = +(2 * Math.PI * r).toFixed(2);
    const offset = +(circ * (1 - pct / 100)).toFixed(2);
    const fontSize = size >= 70 ? 15 : 13;

    return `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:inline-block;vertical-align:middle;">
        <circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="none" stroke="#CBD5E1" stroke-width="1" stroke-opacity="0.55" />
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" stroke="${trackColor}" stroke-width="6.5" />
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${strokeColor}" stroke-width="6.5" stroke-linecap="round"
          stroke-dasharray="${circ}" stroke-dashoffset="${offset}"
          transform="rotate(-90 ${cx} ${cy})" />
        <text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="#0F172A"
          font-family="'JetBrains Mono', monospace" font-size="${fontSize}" font-weight="700">${pct}%</text>
      </svg>
    `;
  }

  function renderSvgBreakdownDonut(ok, fail, na, size) {
    const okNum = Math.max(0, Number(ok) || 0);
    const failNum = Math.max(0, Number(fail) || 0);
    const naNum = Math.max(0, Number(na) || 0);
    const total = Math.max(1, okNum + failNum + naNum);
    const r = (size - 12) / 2;
    const cx = size / 2;
    const cy = size / 2;
    const circ = +(2 * Math.PI * r).toFixed(2);

    const segments = [
      { value: okNum, color: '#059669' },
      { value: failNum, color: '#DC2626' },
      { value: naNum, color: '#94A3B8' }
    ];

    let accumulated = 0;
    const arcsSvg = segments
      .map((seg) => {
        if (seg.value <= 0) return '';
        const len = +((seg.value / total) * circ).toFixed(2);
        const dashOffset = +(-accumulated).toFixed(2);
        accumulated += len;
        return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${seg.color}" stroke-width="6.5"
          stroke-dasharray="${len} ${circ}" stroke-dashoffset="${dashOffset}"
          transform="rotate(-90 ${cx} ${cy})" />`;
      })
      .join('');

    const evalCount = okNum + failNum;
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:inline-block;vertical-align:middle;">
        <circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="none" stroke="#CBD5E1" stroke-width="1" stroke-opacity="0.55" />
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="6.5" />
        ${arcsSvg}
        <text x="${cx}" y="${cy + 2}" text-anchor="middle" fill="#0F172A"
          font-family="'JetBrains Mono', monospace" font-size="11.5" font-weight="800">${okNum}/${evalCount || total}</text>
        <text x="${cx}" y="${cy + 11}" text-anchor="middle" fill="#64748B"
          font-family="'JetBrains Mono', monospace" font-size="6.5" font-weight="700">PKT</text>
      </svg>
    `;
  }

  function renderSvgTrendBars(trendPoints, height) {
    const w = 205;
    const h = height || 82;
    const padTop = 15;
    const padBottom = 16;
    const plotH = h - padTop - padBottom;
    const count = trendPoints.length;
    const slotW = w / count;
    const barW = Math.min(28, Math.max(16, Math.floor(slotW * 0.56)));
    const targetY = +(padTop + plotH * (1 - 0.9)).toFixed(1);

    const barsSvg = trendPoints
      .map((pt, idx) => {
        const val = Math.max(0, Math.min(100, pt.score));
        const barH = Math.max(6, Math.round((val / 100) * plotH));
        const x = Math.round(idx * slotW + (slotW - barW) / 2);
        const y = padTop + plotH - barH;
        const fill = pt.isCurrent ? (val >= 90 ? '#059669' : val >= 80 ? '#0284C7' : '#DC2626') : '#93C5FD';
        const labelColor = pt.isCurrent ? '#0F172A' : '#64748B';
        return `
          <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="4" fill="${fill}" />
          <text x="${x + barW / 2}" y="${y - 4}" text-anchor="middle" fill="${labelColor}"
            font-family="'JetBrains Mono', monospace" font-size="8.5" font-weight="${pt.isCurrent ? '800' : '600'}">${val}%</text>
          <text x="${x + barW / 2}" y="${h - 3}" text-anchor="middle" fill="${labelColor}"
            font-family="'JetBrains Mono', monospace" font-size="7.5" font-weight="${pt.isCurrent ? '800' : '500'}">${escapeHtml(pt.label)}</text>
        `;
      })
      .join('');

    return `
      <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;margin:0 auto;">
        <line x1="4" y1="${targetY}" x2="${w - 4}" y2="${targetY}" stroke="#94A3B8" stroke-width="1" stroke-dasharray="3 3" />
        <text x="${w - 4}" y="${targetY - 2}" text-anchor="end" fill="#64748B" font-family="'JetBrains Mono', monospace" font-size="7">90%</text>
        ${barsSvg}
      </svg>
    `;
  }

  function renderExecutiveAnalyticsBandHTML(audit, allAudits, compact) {
    const cmp = computeHistoricalComparison(audit, allAudits);
    const ringSize = compact ? 58 : 70;
    const scoreColor = audit.score >= 90 ? '#059669' : audit.score >= 80 ? '#0284C7' : '#DC2626';
    const scoreTrack = audit.score >= 90 ? '#D1FAE5' : audit.score >= 80 ? '#E0F2FE' : '#FEE2E2';

    const deltaBg = cmp.delta > 0 ? '#ECFDF5' : cmp.delta < 0 ? '#FEF2F2' : '#F0F9FF';
    const deltaText = cmp.delta > 0 ? '#059669' : cmp.delta < 0 ? '#DC2626' : '#0284C7';
    const deltaBorder = cmp.delta > 0 ? '#A7F3D0' : cmp.delta < 0 ? '#FECACA' : '#BAE6FD';
    const deltaStr = cmp.delta > 0 ? `▲ +${cmp.delta} p.p.` : cmp.delta < 0 ? `▼ ${cmp.delta} p.p.` : '● 0 p.p.';

    const avgDiffStr = cmp.airportDiff >= 0 ? `+${cmp.airportDiff} p.p. vs EPGD` : `${cmp.airportDiff} p.p. vs EPGD`;

    const ok = Number(audit.counts?.ok || 0);
    const fail = Number(audit.counts?.fail || 0);
    const na = Number(audit.counts?.na || 0);
    const total = Math.max(1, ok + fail + na);
    const okPct = Math.round((ok / total) * 100);
    const failPct = Math.round((fail / total) * 100);
    const naPct = Math.max(0, 100 - okPct - failPct);

    return `
      <div class="report-donut-band" style="margin-top:${compact ? '8px' : '14px'};padding:${compact ? '9px 11px' : '14px 16px'};border-radius:12px;background:linear-gradient(180deg,#F8FAFC 0%,#F0F9FF 100%);border:1.5px solid #BFDBFE;break-inside:avoid;page-break-inside:avoid;">
        <table style="width:100%;table-layout:fixed;border-collapse:collapse;">
          <tr>
            <!-- Ring 1: Current Audit -->
            <td style="width:23%;text-align:center;vertical-align:top;padding:2px 5px;border-right:1px solid #DBEAFE;">
              <div style="font-size:8px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#475569;margin-bottom:4px;">Zgodność ogólna</div>
              ${renderSvgRing(audit.score, scoreColor, scoreTrack, ringSize)}
              <div style="font-size:8.5px;font-family:'JetBrains Mono',monospace;font-weight:700;color:#0F172A;margin-top:4px;">
                PASS ${ok}/${ok + fail}
              </div>
            </td>

            <!-- Ring 2: Previous Audit Comparison -->
            <td style="width:23%;text-align:center;vertical-align:top;padding:2px 5px;border-right:1px solid #DBEAFE;">
              <div style="font-size:8px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#475569;margin-bottom:4px;">vs Poprzedni audyt</div>
              ${renderSvgRing(cmp.prevScore, '#4F46E5', '#E0E7FF', ringSize)}
              <div style="margin-top:4px;">
                <span style="display:inline-block;padding:1.5px 6px;border-radius:5px;background:${deltaBg};border:1px solid ${deltaBorder};color:${deltaText};font-size:8px;font-family:'JetBrains Mono',monospace;font-weight:800;">
                  ${deltaStr}
                </span>
              </div>
              <div style="font-size:7.5px;color:#64748B;margin-top:2px;">${escapeHtml(cmp.prevSubtitle)}</div>
            </td>

            <!-- Ring 3: Multi-color Status Breakdown Donut -->
            <td style="width:23%;text-align:center;vertical-align:top;padding:2px 5px;border-right:1px solid #DBEAFE;">
              <div style="font-size:8px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#475569;margin-bottom:4px;">Rozkład ocen (Donut)</div>
              ${renderSvgBreakdownDonut(ok, fail, na, ringSize)}
              <div style="font-size:7.8px;font-family:'JetBrains Mono',monospace;font-weight:700;color:#334155;margin-top:4px;">
                <span style="color:#059669;">●${ok}</span>
                <span style="color:#DC2626;margin:0 4px;">●${fail}</span>
                <span style="color:#64748B;">●${na}</span>
              </div>
            </td>

            <!-- Trend Bars + EPGD Benchmark -->
            <td style="width:31%;text-align:center;vertical-align:top;padding:2px 5px;">
              <div style="font-size:8px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#475569;margin-bottom:2px;">Trend i średnia EPGD</div>
              ${renderSvgTrendBars(cmp.trendPoints, compact ? 66 : 78)}
              <div style="font-size:7.8px;font-family:'JetBrains Mono',monospace;font-weight:700;color:#0F766E;margin-top:2px;">
                Śr. EPGD: ${cmp.airportAvg}% (${avgDiffStr})
              </div>
            </td>
          </tr>
        </table>

        <!-- Proportional Status Bar -->
        <div style="margin-top:${compact ? '6px' : '11px'};padding-top:${compact ? '5px' : '8px'};border-top:1px solid #DBEAFE;">
          <table style="width:100%;border-collapse:collapse;margin-bottom:3px;">
            <tr>
              <td style="font-size:8px;font-weight:800;text-transform:uppercase;color:#334155;">Struktura punktów kontrolnych (${total} pkt)</td>
              <td style="text-align:right;font-size:8px;font-family:'JetBrains Mono',monospace;font-weight:700;color:#0F172A;">
                <span style="color:#059669;">● OK: ${ok} (${okPct}%)</span> &nbsp;|&nbsp;
                <span style="color:#DC2626;">● DO POPRAWY: ${fail} (${failPct}%)</span> &nbsp;|&nbsp;
                <span style="color:#64748B;">● N/D: ${na}</span>
              </td>
            </tr>
          </table>
          <table style="width:100%;table-layout:fixed;border-collapse:collapse;height:6px;border-radius:99px;overflow:hidden;background:#E2E8F0;">
            <tr>
              ${ok > 0 ? `<td style="width:${okPct}%;background:#059669;height:6px;"></td>` : ''}
              ${fail > 0 ? `<td style="width:${failPct}%;background:#DC2626;height:6px;"></td>` : ''}
              ${na > 0 ? `<td style="width:${naPct}%;background:#94A3B8;height:6px;"></td>` : ''}
            </tr>
          </table>
        </div>
      </div>
    `;
  }

  function render5SPillarTableHTML(audit, compact) {
    const summary = compute5SPillarSummary(audit);
    if (summary.length < 2) return '';

    const totalPass = audit.counts ? audit.counts.ok : 0;
    const totalFail = audit.counts ? audit.counts.fail : 0;
    const totalEval = totalPass + totalFail;

    const cellsHtml = summary
      .map((s) => {
        const full = s.pass === s.total;
        const pct = s.total > 0 ? Math.round((s.pass / s.total) * 100) : 100;
        const pal = s.palette;
        return `
          <td style="vertical-align:top;padding:${compact ? '6px 8px' : '9px 11px'};border-radius:9px;background:${pal.softBg};border:1px solid ${pal.border};border-top:3.5px solid ${pal.accent};">
            <table style="width:100%;border-collapse:collapse;">
              <tr>
                <td>
                  <span style="display:inline-block;padding:1px 5px;border-radius:4px;background:${pal.labelBg};color:${pal.labelText};font-size:${compact ? '8.5px' : '9.5px'};font-family:'JetBrains Mono',monospace;font-weight:800;">${escapeHtml(s.short)}</span>
                </td>
                <td style="text-align:right;font-size:${compact ? '10.5px' : '11.5px'};font-family:'JetBrains Mono',monospace;font-weight:800;color:${full ? '#059669' : '#DC2626'};">${s.pass}/${s.total}</td>
              </tr>
            </table>
            <div style="font-size:${compact ? '9px' : '10px'};font-weight:700;color:#0F172A;margin-top:3px;line-height:1.2;">${escapeHtml(s.title.replace(/^S\d — /, ''))}</div>
            <div style="margin-top:4px;height:4px;border-radius:99px;background:#E2E8F0;overflow:hidden;">
              <div style="height:4px;border-radius:99px;width:${pct}%;background:${full ? pal.accent : '#DC2626'};"></div>
            </div>
          </td>
        `;
      })
      .join('');

    return `
      <div class="report-section" style="margin-top:${compact ? '8px' : '14px'};break-inside:avoid;page-break-inside:avoid;">
        <table style="width:100%;border-collapse:collapse;margin-bottom:4px;">
          <tr>
            <td style="font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.11em;color:#0F172A;">
              METODYKA 5S LEAN MANAGEMENT — WYNIKI W FILARACH S1–S5
            </td>
            <td style="text-align:right;font-size:9px;font-family:'JetBrains Mono',monospace;font-weight:800;color:#0284C7;">
              SCORE: ${totalPass}/${totalEval} (${audit.score}%)
            </td>
          </tr>
        </table>
        <table style="width:100%;table-layout:fixed;border-collapse:separate;border-spacing:6px 0;margin:0 -6px;">
          <tr>${cellsHtml}</tr>
        </table>
      </div>
    `;
  }

  function renderCategoryComplianceStripHTML(audit, compact) {
    const fiveS = render5SPillarTableHTML(audit, compact);
    if (fiveS) return fiveS;

    const items = audit.items || [];
    if (items.length === 0) return '';
    const byCat = new Map();
    items.forEach((it) => {
      const cat = String(it.category || 'OPS').trim();
      if (!byCat.has(cat)) byCat.set(cat, { cat, pass: 0, fail: 0, total: 0 });
      const entry = byCat.get(cat);
      if (it.status === 'ok') {
        entry.pass += 1;
        entry.total += 1;
      } else if (it.status === 'fail') {
        entry.fail += 1;
        entry.total += 1;
      }
    });

    const cats = Array.from(byCat.values()).slice(0, 5);
    if (cats.length === 0) return '';
    const paletteList = [PILLAR_PALETTES.S1, PILLAR_PALETTES.S2, PILLAR_PALETTES.S3, PILLAR_PALETTES.S4, PILLAR_PALETTES.S5];

    const cellsHtml = cats
      .map((c, i) => {
        const pal = paletteList[i % paletteList.length];
        const totalEval = Math.max(1, c.total);
        const pct = Math.round((c.pass / totalEval) * 100);
        const full = c.fail === 0;
        return `
          <td style="vertical-align:top;padding:${compact ? '6px 8px' : '9px 11px'};border-radius:9px;background:${pal.softBg};border:1px solid ${pal.border};border-top:3.5px solid ${pal.accent};">
            <table style="width:100%;border-collapse:collapse;">
              <tr>
                <td>
                  <span style="display:inline-block;padding:1px 5px;border-radius:4px;background:${pal.labelBg};color:${pal.labelText};font-size:${compact ? '8.5px' : '9.5px'};font-family:'JetBrains Mono',monospace;font-weight:800;">${escapeHtml(truncateText(c.cat, 10))}</span>
                </td>
                <td style="text-align:right;font-size:${compact ? '10px' : '11px'};font-family:'JetBrains Mono',monospace;font-weight:800;color:${full ? '#059669' : '#DC2626'};">${c.pass}/${totalEval}</td>
              </tr>
            </table>
            <div style="font-size:${compact ? '8.5px' : '9.5px'};font-weight:700;color:#0F172A;margin-top:3px;">Zgodność: ${pct}%</div>
            <div style="margin-top:4px;height:4px;border-radius:99px;background:#E2E8F0;overflow:hidden;">
              <div style="height:4px;border-radius:99px;width:${pct}%;background:${full ? pal.accent : '#DC2626'};"></div>
            </div>
          </td>
        `;
      })
      .join('');

    return `
      <div class="report-section" style="margin-top:${compact ? '8px' : '14px'};break-inside:avoid;page-break-inside:avoid;">
        <div style="font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.11em;color:#0F172A;margin-bottom:4px;">
          ZGODNOŚĆ WG KATEGORII OPERACYJNYCH STREFY
        </div>
        <table style="width:100%;table-layout:fixed;border-collapse:separate;border-spacing:6px 0;margin:0 -6px;">
          <tr>${cellsHtml}</tr>
        </table>
      </div>
    `;
  }

  function getRiskAssessment(audit) {
    const failed = (audit.items || []).filter((i) => i.status === 'fail');
    const criticalCount = failed.filter((i) => i.priority === 'critical').length;
    if (failed.length === 0 && audit.score >= 95) {
      return {
        level: 'NISKIE (OPTYMALNE)',
        decision: 'OBSZAR ZATWIERDZONY BEZ ZASTRZEŻEŃ',
        accent: '#059669',
        bg: '#ECFDF5',
        border: '#A7F3D0',
        summary: 'Audyt potwierdził pełną zgodność ze standardami operacyjnymi i 5S Lean Portu Lotniczego Gdańsk. Brak ryzyk wymagających interwencji.'
      };
    }
    if (criticalCount > 0 || audit.score < 80) {
      return {
        level: 'PODWYŻSZONE — INTERWENCJA',
        decision: 'DOPUSZCZENIE WARUNKOWE • PILNE CAPA',
        accent: '#DC2626',
        bg: '#FEF2F2',
        border: '#FECACA',
        summary: `Wykryto ${failed.length} punkty do poprawy (w tym ${criticalCount} o wysokim priorytecie). Kierownik Obszaru otrzymał instrukcje naprawcze ze zdjęciami.`
      };
    }
    return {
      level: 'UMIARKOWANE — POD NADZOREM',
      decision: 'OPERACJE W NORMIE • WDROŻONO PLAN NAPRAWCZY',
      accent: '#D97706',
      bg: '#FFFBEB',
      border: '#FDE68A',
      summary: `Zidentyfikowano ${failed.length} odchylenia nieblokujące operacji lotniczych. Przypisano konkretne działania korygujące właścicielowi strefy.`
    };
  }

  // =========================================================================
  // 1. RAPORT DLA ZARZĄDU (STRICT A4 ONE-PAGER: 794px × 1122px)
  // =========================================================================
  function buildBoardReportHTML(audit, zone, allAudits = []) {
    const zoneLabel = zone ? `${zone.name} (${zone.code})` : audit.zoneId;
    const severityOrder = { critical: 0, high: 1, normal: 2 };
    const failedItems = (audit.items || [])
      .filter((it) => it.status === 'fail')
      .sort((a, b) => (severityOrder[a.priority] ?? 2) - (severityOrder[b.priority] ?? 2));

    const pillarStrip = renderCategoryComplianceStripHTML(audit, true);
    const maxRows = 4;
    const visibleFails = failedItems.slice(0, maxRows);
    const hiddenCount = Math.max(0, failedItems.length - maxRows);

    const risk = getRiskAssessment(audit);
    const analyticsBand = renderExecutiveAnalyticsBandHTML(audit, allAudits, true);

    const recDetector = window.FlyAuEnterprise ? window.FlyAuEnterprise.analyzeRecidivism(allAudits, []) : null;

    const findingsRows =
      visibleFails.length === 0
        ? `
          <tr>
            <td colspan="4" style="padding:11px;text-align:center;font-size:10.5px;color:#15803D;background:#DCFCE7;font-weight:700;border-bottom:1px solid #BBF7D0;">
              ✓ 100% punktów kontrolnych zatwierdzonych — brak niezgodności wymagających działań naprawczych.
            </td>
          </tr>
        `
        : visibleFails
            .map((it) => {
              const p = getPriorityMeta(it.priority);
              const issueText = truncateText(it.note || it.text, 88);
              const actionText = truncateText(it.remediation || 'Wdrożenie działań korygujących wg standardu strefy.', 102);
              const isRecurring = recDetector ? recDetector.isCheckpointRecurring(audit.zoneId, it) : false;
              return `
                <tr style="border-bottom:1px solid #E2E8F0;">
                  <td style="padding:5px 6px;vertical-align:top;">
                    <span style="display:inline-block;padding:2px 6px;border-radius:5px;background:#EFF6FF;border:1px solid #DBEAFE;color:#2563EB;font-size:8px;font-weight:700;font-family:'JetBrains Mono',monospace;white-space:nowrap;">${escapeHtml(truncateText(it.category, 14))}</span>
                    ${isRecurring ? `<div style="margin-top:3px;"><span style="display:inline-block;padding:1px 5px;border-radius:99px;background:#FEF2F2;border:1px solid #FCA5A5;color:#DC2626;font-size:7px;font-weight:700;white-space:nowrap;">↻ Powtarzalny</span></div>` : ''}
                  </td>
                  <td style="padding:5px 6px;vertical-align:top;font-size:9.5px;color:#0F172A;line-height:1.28;">
                    <div style="font-weight:700;">${escapeHtml(issueText)}</div>
                    <div style="margin-top:2px;font-size:9px;color:#2563EB;">
                      <strong>Kierunek naprawy:</strong> ${escapeHtml(actionText)}
                    </div>
                  </td>
                  <td style="padding:5px 6px;vertical-align:top;font-size:9px;color:#475569;font-weight:600;line-height:1.25;">
                    ${escapeHtml(truncateText(audit.receiver || 'Kierownik Obszaru', 38))}
                  </td>
                  <td style="padding:5px 6px;vertical-align:top;text-align:right;">
                    <span style="display:inline-block;padding:2px 5px;border-radius:5px;background:${p.bg};color:${p.text};font-size:7.5px;font-weight:700;white-space:nowrap;">${p.label}</span>
                    <div style="font-size:8px;color:#64748B;margin-top:2px;white-space:nowrap;">${p.sla}</div>
                  </td>
                </tr>
              `;
            })
            .join('') +
          (hiddenCount > 0
            ? `
              <tr style="background:#F8FAFC;border-bottom:1px solid #E2E8F0;">
                <td colspan="4" style="padding:5px 10px;font-size:9px;font-weight:700;color:#475569;text-align:center;">
                  + ${hiddenCount} pozostałych odchyleń ujęto w Raporcie Operacyjnym dla Kierownika Obszaru.
                </td>
              </tr>
            `
            : '');

    return `
      <div class="report-onepager-root" style="width:794px;max-height:1120px;overflow:hidden;box-sizing:border-box;margin:0;padding:12px 24px 14px 24px;background:#FFFFFF;color:#0F172A;font-family:'Plus Jakarta Sans','Inter',Arial,sans-serif;">
        <!-- Flat Minimalist Baby Blue Executive Header (Zero top gap) -->
        <table class="report-section" style="width:100%;table-layout:fixed;border-collapse:collapse;margin-top:0;background:#F8FAFC;color:#0F172A;border:1px solid #E2E8F0;border-top:3px solid #60A5FA;border-radius:12px;overflow:hidden;break-inside:avoid;page-break-inside:avoid;">
          <tr>
            <td style="padding:12px 16px;vertical-align:middle;width:66%;">
              <table style="border-collapse:collapse;">
                <tr>
                  <td style="vertical-align:middle;padding-right:12px;">
                    <div style="width:36px;height:36px;border-radius:9px;background:#60A5FA;text-align:center;line-height:36px;">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF" style="display:inline-block;vertical-align:middle;transform:rotate(-45deg);">
                        <path d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2 1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
                      </svg>
                    </div>
                  </td>
                  <td style="vertical-align:middle;">
                    <div style="font-size:8px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#3B82F6;">
                      RAPORT DLA ZARZĄDU • EXECUTIVE ONE-PAGER A4
                    </div>
                    <div style="font-size:15.5px;font-weight:800;margin-top:1px;color:#0F172A;">FlyAu — Port Lotniczy Gdańsk im. Lecha Wałęsy (GDN)</div>
                    <div style="font-size:9.5px;color:#475569;margin-top:2px;">${escapeHtml(audit.templateName)} • ${escapeHtml(zoneLabel)}</div>
                  </td>
                </tr>
              </table>
            </td>
            <td style="padding:12px 16px;vertical-align:middle;text-align:right;width:34%;">
              <div style="font-size:10.5px;font-family:'JetBrains Mono',monospace;font-weight:700;color:#2563EB;">${escapeHtml(audit.id)}</div>
              <div style="font-size:8.5px;color:#475569;margin-top:2px;">${escapeHtml(formatDateTimePL(audit.completedAt))}</div>
              <div style="font-size:8.5px;font-family:'JetBrains Mono',monospace;color:#64748B;margin-top:2px;">${escapeHtml(truncateText(audit.location, 30))}${audit.flightReg ? ` • ${escapeHtml(truncateText(audit.flightReg, 16))}` : ''}</div>
            </td>
          </tr>
        </table>

        <!-- 4-Column SVG Donut & Trend Analytics Band -->
        ${analyticsBand}

        <!-- 5S Colorful Pillar / Category Strip -->
        ${pillarStrip}

        <!-- Concrete Decision & Risk Box -->
        <div class="report-section" style="margin-top:8px;padding:9px 12px;border-radius:10px;background:${risk.bg};border:1px solid ${risk.border};border-left:4px solid ${risk.accent};break-inside:avoid;page-break-inside:avoid;">
          <table style="width:100%;border-collapse:collapse;">
            <tr>
              <td style="font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.09em;color:${risk.accent};">
                KONKRET DLA ZARZĄDU — ${risk.decision}
              </td>
              <td style="text-align:right;">
                <span style="display:inline-block;padding:1.5px 7px;border-radius:5px;background:${risk.accent};color:#FFFFFF;font-size:7.8px;font-weight:800;">RYZYKO: ${risk.level}</span>
              </td>
            </tr>
          </table>
          <div style="font-size:10px;color:#0F172A;line-height:1.36;margin-top:3px;">
            ${escapeHtml(risk.summary)}
          </div>
          ${
            audit.executiveNote
              ? `<div style="margin-top:4px;padding-top:4px;border-top:1px solid ${risk.border};font-size:9.5px;color:#0F172A;line-height:1.32;">
                  <strong>Wniosek Audytora:</strong> ${escapeHtml(truncateText(audit.executiveNote, 185))}
                </div>`
              : ''
          }
        </div>

        <!-- Key Risks & Ownership Table -->
        <div class="report-section" style="margin-top:9px;break-inside:avoid;page-break-inside:avoid;">
          <div style="font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;color:#0F172A;margin-bottom:4px;">
            Kluczowe odchylenia i odpowiedzialność właścicielska (${failedItems.length})
          </div>
          <table style="width:100%;table-layout:fixed;border-collapse:collapse;border-top:2px solid #0F172A;">
            <thead>
              <tr style="background:#F1F5F9;border-bottom:1px solid #CBD5E1;">
                <th style="width:16%;padding:5px 6px;text-align:left;font-size:8px;text-transform:uppercase;color:#475569;">Filar / Kat.</th>
                <th style="width:52%;padding:5px 6px;text-align:left;font-size:8px;text-transform:uppercase;color:#475569;">Problem i konkretne działanie</th>
                <th style="width:18%;padding:5px 6px;text-align:left;font-size:8px;text-transform:uppercase;color:#475569;">Właściciel</th>
                <th style="width:14%;padding:5px 6px;text-align:right;font-size:8px;text-transform:uppercase;color:#475569;">Priorytet</th>
              </tr>
            </thead>
            <tbody>
              ${findingsRows}
            </tbody>
          </table>
        </div>

        <!-- Compact Signatures & Footer -->
        <table class="report-section" style="width:100%;table-layout:fixed;border-collapse:collapse;margin-top:10px;padding-top:7px;border-top:1px solid #CBD5E1;break-inside:avoid;page-break-inside:avoid;">
          <tr>
            <td style="padding-top:6px;font-size:8.8px;color:#334155;width:44%;vertical-align:middle;">
              <strong>Audytor:</strong> ${escapeHtml(truncateText(audit.auditor, 34))}${audit.auditorDepartment ? ` <span style="color:#2563EB;">• Dział: ${escapeHtml(truncateText(audit.auditorDepartment, 28))}</span>` : ''}
              ${audit.auditorSignature ? `<img src="${audit.auditorSignature}" alt="Podpis" style="height:20px;margin-left:8px;vertical-align:middle;border-bottom:1px solid #CBD5E1;" />` : ''}
            </td>
            <td style="padding-top:6px;font-size:8.8px;color:#334155;width:38%;vertical-align:middle;">
              <strong>Kierownik:</strong> ${escapeHtml(truncateText(audit.receiver, 36))}
              ${audit.receiverSignature ? `<img src="${audit.receiverSignature}" alt="Podpis" style="height:20px;margin-left:8px;vertical-align:middle;border-bottom:1px solid #CBD5E1;" />` : ''}
            </td>
            <td style="padding-top:6px;font-size:7.8px;font-family:'JetBrains Mono',monospace;font-weight:700;color:#2563EB;text-align:right;width:18%;vertical-align:middle;">
              ONE-PAGER A4 • GDN
            </td>
          </tr>
        </table>
      </div>
    `;
  }

  // =========================================================================
  // 2. RAPORT DLA KIEROWNIKA OBSZARU (ANALYTICS RINGS + 5S + ZDJĘCIA + HOW TO FIX)
  // =========================================================================
  function buildManagerReportHTML(audit, zone, allAudits = []) {
    const zoneLabel = zone ? `${zone.name} (${zone.code})` : audit.zoneId;
    const analyticsBand = renderExecutiveAnalyticsBandHTML(audit, allAudits, false);
    const pillarStrip = renderCategoryComplianceStripHTML(audit, false);

    const actionItems = (audit.items || []).filter(
      (it) => it.status === 'fail' || Boolean(it.remediation) || getItemPhotos(it).length > 0
    );

    const howToFixCardsHtml =
      actionItems.length === 0
        ? `
          <div style="padding:18px;border-radius:12px;background:#ECFDF5;border:1.5px solid #A7F3D0;color:#059669;font-size:12px;font-weight:700;">
            ✓ Wszystkie pytania kontrolne otrzymały status ZATWIERDZONE (Approved / PASS). Brak punktów wymagających planu naprawczego.
          </div>
        `
        : actionItems
            .map((it) => {
              const photos = getItemPhotos(it);
              const p = getPriorityMeta(it.priority);
              const isFail = it.status === 'fail';

              return `
                <div style="margin-bottom:16px;border-radius:14px;border:1.5px solid ${isFail ? p.border : '#CBD5E1'};border-left:5px solid ${isFail ? p.accent : '#0284C7'};background:#FFFFFF;overflow:hidden;page-break-inside:avoid;">
                  <div style="padding:12px 16px;background:${isFail ? p.softBg : '#F0F9FF'};border-bottom:1px solid #E2E8F0;display:flex;justify-content:space-between;align-items:center;">
                    <div style="font-size:12px;font-weight:800;color:#0F172A;">
                      How to Fix / Jak naprawić: [${escapeHtml(it.category)}] ${escapeHtml(it.text)}
                    </div>
                    <span style="padding:3px 9px;border-radius:6px;background:${isFail ? p.bg : '#0284C7'};color:#FFFFFF;font-size:9.5px;font-weight:800;white-space:nowrap;margin-left:10px;">
                      ${isFail ? p.label : 'OBSERWACJA'}
                    </span>
                  </div>

                  <div style="padding:16px;">
                    <div style="margin-bottom:10px;">
                      <div style="font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#DC2626;">
                        ⚠ Zidentyfikowany Problem (Komentarz audytora):
                      </div>
                      <div style="font-size:11.5px;color:#0F172A;margin-top:3px;line-height:1.5;">
                        ${escapeHtml(it.note || 'Wykryto niezgodność ze standardem obszaru wymagającą korekty.')}
                      </div>
                    </div>

                    <div style="padding:12px 14px;border-radius:10px;background:#F0F9FF;border-left:4px solid #0284C7;">
                      <div style="font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#0284C7;">
                        ✓ CO KONKRETNIE POPRAWIĆ I JAK (Dopisek i propozycja wdrożenia dla Kierownika • SLA: ${p.sla}):
                      </div>
                      <div style="font-size:12px;font-weight:700;color:#0F172A;margin-top:4px;line-height:1.55;">
                        ${escapeHtml(
                          it.remediation ||
                            'Wdrożyć działania naprawcze przywracające standard 5S / EASA oraz udokumentować zamknięcie w rejestrze CAPA.'
                        )}
                      </div>
                    </div>

                    ${
                      photos.length > 0
                        ? `
                          <div style="margin-top:12px;">
                            <div style="font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#64748B;margin-bottom:8px;">
                              📷 Dowody zdjęciowe z miejsca inspekcji (${photos.length}):
                            </div>
                            <div style="display:flex;flex-wrap:wrap;gap:10px;">
                              ${photos
                                .map(
                                  (src) => `
                                  <img src="${src}" alt="Dowód inspekcyjny" style="width:315px;height:195px;object-fit:cover;border-radius:10px;border:1.5px solid #93C5FD;display:block;" />
                                `
                                )
                                .join('')}
                            </div>
                          </div>
                        `
                        : ''
                    }
                  </div>
                </div>
              `;
            })
            .join('');

    const fullChecklistRows = (audit.items || [])
      .map((it, idx) => {
        const isOk = it.status === 'ok';
        const isFail = it.status === 'fail';
        const badgeBg = isOk ? '#ECFDF5' : isFail ? '#FEF2F2' : '#F1F5F9';
        const badgeText = isOk ? '#059669' : isFail ? '#DC2626' : '#475569';
        const statusLabel = isOk ? 'PASS (OK)' : isFail ? 'REVIEW / FAIL' : 'N/D';
        return `
          <tr style="border-bottom:1px solid #E2E8F0;page-break-inside:avoid;">
            <td style="padding:8px;font-size:10px;font-family:'JetBrains Mono',monospace;color:#64748B;width:30px;">${String(idx + 1).padStart(2, '0')}</td>
            <td style="padding:8px;font-size:9.5px;font-family:'JetBrains Mono',monospace;font-weight:800;color:#4F46E5;width:90px;">${escapeHtml(it.category)}</td>
            <td style="padding:8px;font-size:11px;color:#0F172A;">
              <div style="font-weight:600;">${escapeHtml(it.text)}</div>
              ${it.note ? `<div style="font-size:10px;color:#64748B;margin-top:2px;">${escapeHtml(it.note)}</div>` : ''}
            </td>
            <td style="padding:8px;text-align:right;width:105px;">
              <span style="display:inline-block;padding:2px 8px;border-radius:5px;background:${badgeBg};color:${badgeText};font-size:9.5px;font-weight:800;">${statusLabel}</span>
            </td>
          </tr>
        `;
      })
      .join('');

    return `
      <div style="width:740px;margin:0 auto;padding:28px 34px;background:#FFFFFF;color:#0F172A;font-family:'Plus Jakarta Sans','Inter',Arial,sans-serif;">
        <!-- Flat Minimalist Header for Area Manager -->
        <table style="width:100%;table-layout:fixed;border-collapse:collapse;background:#F8FAFC;color:#0F172A;border:1px solid #E2E8F0;border-top:3px solid #60A5FA;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="padding:16px 20px;vertical-align:middle;width:68%;">
              <table style="border-collapse:collapse;">
                <tr>
                  <td style="vertical-align:middle;padding-right:14px;">
                    <div style="width:42px;height:42px;border-radius:10px;background:#60A5FA;text-align:center;line-height:42px;">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="#FFFFFF" style="display:inline-block;vertical-align:middle;transform:rotate(-45deg);">
                        <path d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2 1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
                      </svg>
                    </div>
                  </td>
                  <td style="vertical-align:middle;">
                    <div style="font-size:9px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#3B82F6;">
                      RAPORT OPERACYJNY GDN • HOW TO FIX &amp; 5S
                    </div>
                    <div style="font-size:18px;font-weight:800;color:#0F172A;margin-top:2px;">${escapeHtml(audit.templateName)}</div>
                    <div style="font-size:11px;color:#475569;margin-top:3px;">Adresat: <strong>${escapeHtml(audit.receiver || 'Kierownik Obszaru')}</strong> • ${escapeHtml(zoneLabel)}</div>
                  </td>
                </tr>
              </table>
            </td>
            <td style="padding:16px 20px;vertical-align:middle;text-align:right;width:32%;">
              <div style="font-size:12px;font-family:'JetBrains Mono',monospace;font-weight:700;color:#2563EB;">${escapeHtml(audit.id)}</div>
              <div style="font-size:9.5px;color:#64748B;margin-top:3px;">${escapeHtml(formatDateTimePL(audit.completedAt))}</div>
              <div style="margin-top:6px;display:inline-block;padding:3px 10px;border-radius:99px;background:#EFF6FF;border:1px solid #DBEAFE;color:#2563EB;font-size:11px;font-family:'JetBrains Mono',monospace;font-weight:700;">
                Wynik: ${audit.counts.ok}/${audit.counts.ok + audit.counts.fail} (${audit.score}%)
              </div>
            </td>
          </tr>
        </table>

        <!-- Visual Comparison & Stat Rings -->
        ${analyticsBand}

        <!-- 5S Colorful Pillar Strip -->
        ${pillarStrip}

        <!-- How to Fix Section -->
        <div style="margin-top:22px;">
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.12em;color:#0F172A;margin-bottom:10px;">
            Sekcja Wdrożeniowa „How to Fix” — Zdjęcia i Dopiski Audytora (${actionItems.length})
          </div>
          ${howToFixCardsHtml}
        </div>

        <!-- Complete Assessment Table -->
        <div style="margin-top:22px;">
          <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.12em;color:#64748B;margin-bottom:8px;">
            Pełna Karta Oceny Audytu (${(audit.items || []).length} pytań)
          </div>
          <table style="width:100%;border-collapse:collapse;border-top:2px solid #0F172A;">
            <thead>
              <tr style="background:#F0F9FF;border-bottom:1px solid #BAE6FD;">
                <th style="padding:8px;text-align:left;font-size:9.5px;text-transform:uppercase;color:#0F172A;">#</th>
                <th style="padding:8px;text-align:left;font-size:9.5px;text-transform:uppercase;color:#0F172A;">Filar / Kat.</th>
                <th style="padding:8px;text-align:left;font-size:9.5px;text-transform:uppercase;color:#0F172A;">Pytanie kontrolne i komentarz</th>
                <th style="padding:8px;text-align:right;font-size:9.5px;text-transform:uppercase;color:#0F172A;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${fullChecklistRows}
            </tbody>
          </table>
        </div>

        <!-- Signatures -->
        <div style="margin-top:24px;padding-top:16px;border-top:1px solid #E2E8F0;page-break-inside:avoid;">
          <table style="width:100%;table-layout:fixed;border-collapse:separate;border-spacing:16px 0;margin:0 -16px;">
            <tr>
              <td style="background:#F8FAFC;border:1px solid #DBEAFE;border-radius:12px;padding:12px 15px;vertical-align:top;">
                <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:#64748B;">Podpis Audytora</div>
                <div style="height:72px;margin-top:7px;background:#FFFFFF;border-radius:8px;border:1px solid #E2E8F0;text-align:center;line-height:72px;">
                  ${
                    audit.auditorSignature
                      ? `<img src="${audit.auditorSignature}" alt="Podpis audytora" style="max-height:64px;max-width:92%;object-fit:contain;display:inline-block;vertical-align:middle;" />`
                      : `<span style="font-size:11px;color:#94A3B8;">Podpisano elektronicznie</span>`
                  }
                </div>
                <div style="font-size:11px;font-weight:700;margin-top:7px;">${escapeHtml(audit.auditor)}</div>
                ${audit.auditorDepartment ? `<div style="font-size:10px;color:#2563EB;font-weight:600;margin-top:2px;">Dział: ${escapeHtml(audit.auditorDepartment)}</div>` : ''}
              </td>
              <td style="background:#F8FAFC;border:1px solid #DBEAFE;border-radius:12px;padding:12px 15px;vertical-align:top;">
                <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:#64748B;">Potwierdzenie Kierownika Obszaru</div>
                <div style="height:72px;margin-top:7px;background:#FFFFFF;border-radius:8px;border:1px solid #E2E8F0;text-align:center;line-height:72px;">
                  ${
                    audit.receiverSignature
                      ? `<img src="${audit.receiverSignature}" alt="Podpis kierownika" style="max-height:64px;max-width:92%;object-fit:contain;display:inline-block;vertical-align:middle;" />`
                      : `<span style="font-size:11px;color:#94A3B8;">Potwierdzono odbiór</span>`
                  }
                </div>
                <div style="font-size:11px;font-weight:700;margin-top:7px;">${escapeHtml(audit.receiver)}</div>
              </td>
            </tr>
          </table>
        </div>
      </div>
    `;
  }

  async function exportHtmlToPDF(htmlContent, filename) {
    if (typeof window.html2pdf === 'undefined') {
      const win = window.open('', '_blank');
      if (win) {
        win.document.write(`<!DOCTYPE html><html lang="pl"><head><title>${filename}</title></head><body style="margin:0;padding:0;background:#FFFFFF;">${htmlContent}<script>window.onload=function(){window.print();}<\/script></body></html>`);
        win.document.close();
      }
      return;
    }

    const prevScrollX = window.scrollX;
    const prevScrollY = window.scrollY;
    window.scrollTo(0, 0);

    try {
      const opt = {
        margin: [8, 6, 8, 6],
        filename,
        image: { type: 'jpeg', quality: 0.96 },
        html2canvas: {
          scale: 2,
          scrollX: 0,
          scrollY: 0,
          x: 0,
          y: 0,
          windowWidth: 794,
          useCORS: true,
          backgroundColor: '#FFFFFF',
          logging: false
        },
        jsPDF: {
          unit: 'mm',
          format: 'a4',
          orientation: 'portrait'
        },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
      };

      await window.html2pdf().set(opt).from(htmlContent, 'string').save();
    } finally {
      window.scrollTo(prevScrollX, prevScrollY);
    }
  }

  async function exportBoardOnePagerPDF(htmlContent, filename) {
    if (typeof window.html2pdf === 'undefined') {
      const win = window.open('', '_blank');
      if (win) {
        win.document.write(`<!DOCTYPE html><html lang="pl"><head><title>${filename}</title></head><body style="margin:0;padding:0;background:#FFFFFF;">${htmlContent}<script>window.onload=function(){window.print();}<\/script></body></html>`);
        win.document.close();
      }
      return;
    }

    const prevScrollX = window.scrollX;
    const prevScrollY = window.scrollY;
    window.scrollTo(0, 0);

    try {
      const opt = {
        margin: 0,
        filename,
        image: { type: 'jpeg', quality: 0.96 },
        html2canvas: {
          scale: 2,
          width: 794,
          windowWidth: 794,
          scrollX: 0,
          scrollY: 0,
          x: 0,
          y: 0,
          useCORS: true,
          backgroundColor: '#FFFFFF',
          logging: false
        },
        jsPDF: {
          unit: 'mm',
          format: 'a4',
          orientation: 'portrait'
        }
      };

      await window.html2pdf()
        .set(opt)
        .from(htmlContent, 'string')
        .toPdf()
        .get('pdf')
        .then((pdf) => {
          while (pdf.internal.getNumberOfPages() > 1) {
            pdf.deletePage(pdf.internal.getNumberOfPages());
          }
        })
        .save();
    } finally {
      window.scrollTo(prevScrollX, prevScrollY);
    }
  }

  async function downloadBoardPDF(audit, zone, allAudits = []) {
    const cleanLoc = (audit.location || 'EPGD').replace(/[^a-zA-Z0-9_-]/g, '_');
    await exportBoardOnePagerPDF(buildBoardReportHTML(audit, zone, allAudits), `RAPORT_ZARZAD_${audit.id}_${cleanLoc}.pdf`);
  }

  async function downloadManagerPDF(audit, zone, allAudits = []) {
    const cleanLoc = (audit.location || 'EPGD').replace(/[^a-zA-Z0-9_-]/g, '_');
    await exportHtmlToPDF(buildManagerReportHTML(audit, zone, allAudits), `RAPORT_KIEROWNIK_${audit.id}_${cleanLoc}.pdf`);
  }

  window.FlyAuPDF = {
    buildBoardReportHTML,
    buildManagerReportHTML,
    downloadBoardPDF,
    downloadManagerPDF,
    formatDateTimePL,
    getItemPhotos,
    getPriorityMeta,
    getRiskAssessment,
    compute5SPillarSummary,
    computeHistoricalComparison
  };
})();
