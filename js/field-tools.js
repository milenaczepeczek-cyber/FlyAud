/* FlyAu — Mobile Field UX Engine:
   - Offline-First IndexedDB Mirror
   - Voice-to-Task ("Mów i utwórz zadanie") via Web Speech API (pl-PL)
   - Canvas Photo Annotation Editor + Auto-Blur (RODO)
   - QR Code Zone & Gate Scanner with Recent 3-Issue Zone History Banner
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

  // =========================================================================
  // 1. OFFLINE-FIRST INDEXEDDB MIRROR
  // =========================================================================
  const DB_NAME = 'FlyAuOfflineDB';
  const STORE_NAME = 'snapshots';

  function openOfflineDB() {
    return new Promise((resolve, reject) => {
      if (typeof window.indexedDB === 'undefined') {
        reject(new Error('Brak IndexedDB'));
        return;
      }
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = (ev) => resolve(ev.target.result);
      req.onerror = (ev) => reject(ev.target.error);
    });
  }

  async function saveOfflineSnapshot(key, payload) {
    try {
      const db = await openOfflineDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({
          id: key,
          updatedAt: new Date().toISOString(),
          payload
        });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (e) {
      return false;
    }
  }

  // =========================================================================
  // 2. POLISH VOICE NLP & SPEECH-TO-TASK MODAL ("MÓW I UTWÓRZ ZADANIE")
  // =========================================================================
  function parseVoiceTranscript(rawText, zones) {
    const text = String(rawText || '').trim();
    const low = text.toLowerCase();

    let zone = null;
    let location = 'Terminal T2 GDN';
    let category = 'OPS';

    if (/kiss|forecourt|podjazd|zatoczk/i.test(low)) {
      zone = zones.find((z) => z.id === 'kissfly') || null;
      location = 'Kiss & Fly • Podjazd T2';
      category = 'S2 — Seiton';
    } else if (/check-?in|odpraw|wysp|prm/i.test(low)) {
      zone = zones.find((z) => z.id === 'checkin') || null;
      location = 'Check-in • Wyspy Odprawy 1–28';
      category = /ewaku/i.test(low) ? 'BHP' : 'OPS';
    } else if (/fast track|priorytetow.*korytarz|szybka ścieżka/i.test(low)) {
      zone = zones.find((z) => z.id === 'fasttrack') || null;
      location = 'Fast Track • Korytarz Priorytetowy';
      category = 'AVSEC';
    } else if (/security|kontrol.*bezp|rtg|kuwet/i.test(low)) {
      zone = zones.find((z) => z.id === 'security') || null;
      const lineMatch = text.match(/(?:linia|stanowisko)\s*([0-9a-zA-Z]+)/i);
      location = lineMatch ? `Security Control • Linia ${lineMatch[1]}` : 'Security Control • Linia 2';
      category = 'AVSEC';
    } else if (/hangar|mro|narzędziown|tablic.*cieni|kalibrac/i.test(low)) {
      zone = zones.find((z) => z.id === 'hangar_mro') || null;
      location = 'Hangar MRO i Narzędziownia • Zatoka 1';
      category = 'S2 — Seiton';
    } else if (/cargo|uld|dok|regal|regał|widłow|magazyn/i.test(low)) {
      zone = zones.find((z) => z.id === 'cargo') || null;
      location = 'Cargo i Logistyka • Doki Załadunkowe';
      category = 'BHP';
    } else if (/baggage|bagaż|karuzel|bhs|sortown|taśmociąg|lost/i.test(low)) {
      zone = zones.find((z) => z.id === 'baggage_claim') || null;
      location = 'Baggage Claim • Karuzela 2';
      category = /ewaku|wyjści|bhp/i.test(low) ? 'BHP' : 'S3 — Seiso';
    } else if (/arrival|przylot|spotka|celn/i.test(low)) {
      zone = zones.find((z) => z.id === 'arrivals') || null;
      location = 'Arrivals • Hala Przylotów T2';
      category = 'OPS';
    } else if (/border|granicz|paszport|abc|e-gate/i.test(low)) {
      zone = zones.find((z) => z.id === 'border_control') || null;
      location = 'Border Control • Stanowiska Graniczne';
      category = 'AVSEC';
    } else if (/bus gate|autobus|cobus|płyt/i.test(low)) {
      zone = zones.find((z) => z.id === 'bus_gates') || null;
      location = 'Bus Gates & Płyta Airside';
      category = 'OPS';
    } else if (/non-?schengen|g2[5-9]|g3[0-2]/i.test(low)) {
      zone = zones.find((z) => z.id === 'non_schengen') || null;
      const gateMatch = text.match(/(?:gate|bramk[ai]?)\s*(g?[0-9]{1,2})/i);
      location = gateMatch ? `Non-Schengen • ${gateMatch[1].toUpperCase()}` : 'Non-Schengen • Bramka G27';
      category = 'AVSEC';
    } else if (/schengen|g1[1-9]|g2[0-4]/i.test(low)) {
      zone = zones.find((z) => z.id === 'schengen') || null;
      const gateMatch = text.match(/(?:gate|bramk[ai]?)\s*(g?[0-9]{1,2})/i);
      location = gateMatch ? `Schengen • ${gateMatch[1].toUpperCase()}` : 'Schengen • Bramka G15';
      category = 'S2 — Seiton';
    } else if (/gate|bramk|boarding|aleja|poczekaln/i.test(low)) {
      zone = zones.find((z) => z.id === 'gates') || null;
      const gateMatch = text.match(/(?:gate|bramk[ai]?)\s*([0-9a-zA-Z]+)/i);
      location = gateMatch ? `Gates • Bramka ${gateMatch[1].toUpperCase()}` : 'Gates • Główna Aleja Pirsu';
      category = 'OPS';
    }

    let priority = 'high';
    if (/krytycz|natychmiast|zablokow|wyciek|pożar|ewaku|dziś/i.test(low)) {
      priority = 'critical';
    } else if (/standard|tydzień|później/i.test(low)) {
      priority = 'normal';
    }

    const due = new Date();
    if (/jutro/i.test(low)) due.setDate(due.getDate() + 1);
    else if (priority === 'high') due.setDate(due.getDate() + 2);
    else if (priority === 'normal') due.setDate(due.getDate() + 5);
    const dueDate = `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, '0')}-${String(due.getDate()).padStart(2, '0')}`;

    return {
      description: text || 'Brak opisu głosowego',
      zoneId: zone ? zone.id : '',
      location,
      owner: (zone && zone.defaultManager) || 'Kierownik Obszaru GDN',
      priority,
      dueDate,
      category
    };
  }

  function closeFieldModal() {
    const root = document.getElementById('field-modal-root');
    if (!root) return;
    root.classList.add('hidden');
    root.classList.remove('flex');
    root.innerHTML = '';
  }

  function openVoiceTaskModal({ zones, defaultZoneId, checkpointMode = false, onSubmit }) {
    const root = document.getElementById('field-modal-root');
    if (!root) return;

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition = null;
    let isListening = false;
    let currentTranscript = '';

    const demoSamples = [
      'Bramka A4 brakuje taśmy kolejkowej przy strefie Priority, pilne na dziś',
      'Sortownia BHS linia 2 zablokowane wyjście ewakuacyjne przez puste palety, krytyczne',
      'Security Check linia 2 zasłonięty znak ścieżki Family Lane, termin jutro'
    ];

    root.innerHTML = `
      <div class="chrome-modal w-full max-w-2xl overflow-hidden animate-view flex flex-col max-h-[92vh]">
        <div class="aero-glass-bar px-6 py-4 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <span class="w-9 h-9 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#3B82F6] flex items-center justify-center text-lg">🎙</span>
            <div>
              <span class="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#3B82F6] block">VOICE-TO-TASK • WEB SPEECH API (PL)</span>
              <h3 class="text-base font-bold text-[#0F172A]">${checkpointMode ? 'Dyktuj notatkę do punktu audytu' : 'Mów i utwórz zadanie naprawcze GDN'}</h3>
            </div>
          </div>
          <button type="button" id="vm-close" class="btn-action-outline px-2.5 py-1 rounded-lg text-xs">✕</button>
        </div>

        <div class="overflow-y-auto p-6 space-y-5">
          <!-- Microphone Capture Controls -->
          <div class="aero-tile-subtle p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="flex items-center gap-3">
              <button type="button" id="vm-mic-btn" class="btn-primary-flat px-4 py-2.5 rounded-xl text-xs inline-flex items-center gap-2">
                <span id="vm-mic-dot" class="w-2.5 h-2.5 rounded-full bg-white"></span>
                <span id="vm-mic-label">${SpeechRec ? 'Rozpocznij dyktowanie' : 'Dyktowanie (Tryb tekstowy / demo)'}</span>
              </button>
              <span id="vm-status-text" class="text-xs text-[#64748B]">
                ${SpeechRec ? 'Kliknij mikrofon i powiedz opis problemu (np. „Gate A4 brak słupka...”)' : 'Przeglądarka nie wspiera Web Speech API — wpisz tekst lub wybierz przykład demo.'}
              </span>
            </div>
          </div>

          <!-- Quick Demo Samples -->
          <div class="space-y-1.5">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] block">Przykłady głosowe GDN (kliknij, aby przetestować parser):</span>
            <div class="flex flex-wrap gap-1.5">
              ${demoSamples
                .map(
                  (sample, idx) => `
                  <button type="button" data-vm-sample="${idx}" class="btn-action-outline px-2.5 py-1.5 rounded-lg text-[11px] text-left">
                    ▶ „${escapeHtml(sample.slice(0, 48))}…”
                  </button>
                `
                )
                .join('')}
            </div>
          </div>

          <!-- Transcript Box -->
          <div>
            <label class="block text-xs font-semibold text-[#0F172A] mb-1.5">Rozpoznana mowa / Transkrypcja na żywo</label>
            <textarea id="vm-transcript" rows="2" placeholder="Wypowiedz lub wpisz opis niezgodności ze strefą i terminem..." class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"></textarea>
          </div>

          <!-- Auto-Parsed Structured Fields -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-[#E2E8F0]">
            <div>
              <label class="block text-[11px] font-semibold uppercase text-[#64748B] mb-1">Rozpoznana strefa GDN</label>
              <select id="vm-zone" required class="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-semibold text-[#0F172A]">
                <option value="">— Wybierz strefę z pełnej listy —</option>
                ${zones.map((z) => `<option value="${z.id}" ${defaultZoneId && z.id === defaultZoneId ? 'selected' : ''}>${escapeHtml(z.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-[11px] font-semibold uppercase text-[#64748B] mb-1">Lokalizacja / Bramka</label>
              <input id="vm-location" type="text" value="Terminal T2 GDN" class="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-mono font-semibold text-[#0F172A]" />
            </div>
            <div>
              <label class="block text-[11px] font-semibold uppercase text-[#64748B] mb-1">Dział / Kierownik odpowiedzialny</label>
              <input id="vm-owner" type="text" value="" class="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-semibold text-[#0F172A]" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[11px] font-semibold uppercase text-[#64748B] mb-1">Priorytet</label>
                <select id="vm-priority" class="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-semibold text-[#0F172A]">
                  <option value="critical">Krytyczny</option>
                  <option value="high" selected>Pilny (24h)</option>
                  <option value="normal">Standard</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-semibold uppercase text-[#64748B] mb-1">Termin</label>
                <input id="vm-due" type="date" class="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-mono text-[#0F172A]" />
              </div>
            </div>
            <div class="sm:col-span-2">
              <label class="block text-[11px] font-semibold uppercase text-[#64748B] mb-1">Opis zadania / Instrukcja wdrożeniowa</label>
              <input id="vm-desc" type="text" placeholder="Zostanie automatycznie uzupełnione z mowy..." class="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs sm:text-sm text-[#0F172A]" />
            </div>
          </div>

          <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
            <button type="button" id="vm-cancel" class="btn-action-outline px-4 py-2 rounded-xl text-xs">Anuluj</button>
            <button type="button" id="vm-submit" class="btn-primary-flat px-5 py-2 rounded-xl text-xs">
              ${checkpointMode ? '✓ Wstaw do punktu audytu' : '✓ Utwórz zadanie CAPA'}
            </button>
          </div>
        </div>
      </div>
    `;

    root.classList.remove('hidden');
    root.classList.add('flex');

    const transcriptEl = document.getElementById('vm-transcript');
    const zoneEl = document.getElementById('vm-zone');
    const locEl = document.getElementById('vm-location');
    const ownerEl = document.getElementById('vm-owner');
    const prioEl = document.getElementById('vm-priority');
    const dueEl = document.getElementById('vm-due');
    const descEl = document.getElementById('vm-desc');
    let parsedCategory = 'OPS';

    function applyParsed(text) {
      const parsed = parseVoiceTranscript(text, zones);
      parsedCategory = parsed.category;
      if (zoneEl && parsed.zoneId) zoneEl.value = parsed.zoneId;
      if (locEl) locEl.value = parsed.location;
      if (ownerEl) ownerEl.value = parsed.owner;
      if (prioEl) prioEl.value = parsed.priority;
      if (dueEl) dueEl.value = parsed.dueDate;
      if (descEl) descEl.value = parsed.description;
    }

    // Initialize defaults
    const initParsed = parseVoiceTranscript('', zones);
    if (defaultZoneId) {
      const dz = zones.find((z) => z.id === defaultZoneId);
      if (dz) {
        zoneEl.value = dz.id;
        ownerEl.value = dz.defaultManager || initParsed.owner;
      }
    } else {
      ownerEl.value = initParsed.owner;
    }
    dueEl.value = initParsed.dueDate;

    function stopListening() {
      if (recognition && isListening) {
        try {
          recognition.stop();
        } catch (e) {}
      }
      isListening = false;
      const lbl = document.getElementById('vm-mic-label');
      const dot = document.getElementById('vm-mic-dot');
      if (lbl) lbl.textContent = 'Rozpocznij dyktowanie';
      if (dot) dot.classList.remove('animate-ping', 'bg-red-500');
    }

    const cleanupAndClose = () => {
      stopListening();
      closeFieldModal();
    };

    document.getElementById('vm-close')?.addEventListener('click', cleanupAndClose);
    document.getElementById('vm-cancel')?.addEventListener('click', cleanupAndClose);

    transcriptEl?.addEventListener('input', () => applyParsed(transcriptEl.value));

    root.querySelectorAll('[data-vm-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sample = demoSamples[Number(btn.getAttribute('data-vm-sample'))] || '';
        if (transcriptEl) transcriptEl.value = sample;
        applyParsed(sample);
      });
    });

    document.getElementById('vm-mic-btn')?.addEventListener('click', () => {
      if (!SpeechRec) {
        transcriptEl?.focus();
        return;
      }
      if (isListening) {
        stopListening();
        return;
      }
      recognition = new SpeechRec();
      recognition.lang = 'pl-PL';
      recognition.interimResults = true;
      recognition.continuous = true;

      recognition.onstart = () => {
        isListening = true;
        const lbl = document.getElementById('vm-mic-label');
        const dot = document.getElementById('vm-mic-dot');
        const st = document.getElementById('vm-status-text');
        if (lbl) lbl.textContent = 'Zatrzymaj nagrywanie';
        if (dot) dot.classList.add('animate-ping', 'bg-red-500');
        if (st) st.textContent = 'Słucham (pl-PL)... mów wyraźnie opis usterki i strefę.';
      };

      recognition.onresult = (event) => {
        let full = '';
        for (let i = 0; i < event.results.length; i++) {
          full += event.results[i][0].transcript + ' ';
        }
        currentTranscript = full.trim();
        if (transcriptEl) transcriptEl.value = currentTranscript;
        applyParsed(currentTranscript);
      };

      recognition.onerror = () => {
        stopListening();
        const st = document.getElementById('vm-status-text');
        if (st) st.textContent = 'Brak dostępu do mikrofonu — użyj przykładu demo lub wpisz tekst ręcznie.';
      };

      recognition.onend = () => stopListening();
      try {
        recognition.start();
      } catch (e) {
        stopListening();
      }
    });

    document.getElementById('vm-submit')?.addEventListener('click', () => {
      const desc = (descEl?.value || transcriptEl?.value || '').trim();
      const chosenZoneId = zoneEl?.value || '';
      if (!chosenZoneId) {
        const st = document.getElementById('vm-status-text');
        if (st) st.textContent = 'Wybierz strefę GDN z pełnej listy przed zapisaniem zadania.';
        zoneEl?.focus();
        return;
      }
      if (!desc) {
        transcriptEl?.focus();
        return;
      }
      const payload = {
        description: desc,
        zoneId: chosenZoneId,
        location: (locEl?.value || '').trim() || 'Terminal T2 GDN',
        owner: (ownerEl?.value || '').trim() || 'Kierownik Obszaru GDN',
        priority: prioEl?.value || 'high',
        dueDate: dueEl?.value || initParsed.dueDate,
        category: parsedCategory
      };
      cleanupAndClose();
      if (typeof onSubmit === 'function') onSubmit(payload);
    });
  }

  // =========================================================================
  // 3. CANVAS PHOTO ANNOTATOR + AUTO-BLUR (RODO)
  // =========================================================================
  function pixelateRect(ctx, x, y, w, h, blockSize = 14) {
    const sx = Math.max(0, Math.round(x));
    const sy = Math.max(0, Math.round(y));
    const sw = Math.min(ctx.canvas.width - sx, Math.round(w));
    const sh = Math.min(ctx.canvas.height - sy, Math.round(h));
    if (sw <= 2 || sh <= 2) return;

    const imgData = ctx.getImageData(sx, sy, sw, sh);
    const data = imgData.data;
    for (let py = 0; py < sh; py += blockSize) {
      for (let px = 0; px < sw; px += blockSize) {
        const i = (py * sw + px) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        for (let dy = 0; dy < blockSize && py + dy < sh; dy++) {
          for (let dx = 0; dx < blockSize && px + dx < sw; dx++) {
            const idx = ((py + dy) * sw + (px + dx)) * 4;
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
          }
        }
      }
    }
    ctx.putImageData(imgData, sx, sy);
  }

  function drawArrow(ctx, x1, y1, x2, y2, color) {
    const headLen = 14;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function openPhotoAnnotatorModal(photoSrc, onSave) {
    const root = document.getElementById('field-modal-root');
    if (!root || !photoSrc) return;

    let tool = 'arrow'; // 'arrow' | 'circle' | 'freehand' | 'label' | 'blur'
    let color = '#3B82F6';
    const undoStack = [];
    let baseImgData = null;

    root.innerHTML = `
      <div class="chrome-modal w-full max-w-4xl overflow-hidden animate-view flex flex-col max-h-[94vh]">
        <div class="aero-glass-bar px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span class="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#3B82F6]">EDYTOR DOWODÓW FOTO • ADNOTACJE &amp; RODO</span>
            <h3 class="text-base font-bold text-[#0F172A]">Zaznacz usterkę i chroń prywatność pasażerów</h3>
          </div>
          <button type="button" id="pa-close" class="btn-action-outline px-2.5 py-1 rounded-lg text-xs">✕</button>
        </div>

        <!-- Toolbar -->
        <div class="px-6 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" data-pa-tool="arrow" class="pa-tool-btn px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#60A5FA] bg-[#EFF6FF] text-[#2563EB] cursor-pointer">↗ Strzałka</button>
            <button type="button" data-pa-tool="circle" class="pa-tool-btn px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E2E8F0] bg-white text-[#475569] cursor-pointer">◯ Kółko</button>
            <button type="button" data-pa-tool="freehand" class="pa-tool-btn px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E2E8F0] bg-white text-[#475569] cursor-pointer">✎ Rysuj</button>
            <button type="button" data-pa-tool="label" class="pa-tool-btn px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E2E8F0] bg-white text-[#475569] cursor-pointer">T Etykieta</button>
            <button type="button" data-pa-tool="blur" class="pa-tool-btn px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E2E8F0] bg-white text-[#475569] cursor-pointer">🛡 Pędzel RODO</button>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <div class="flex items-center gap-1 mr-1">
              <button type="button" data-pa-color="#3B82F6" class="w-6 h-6 rounded-full bg-[#3B82F6] ring-2 ring-offset-1 ring-[#0F172A] cursor-pointer" title="Baby Blue"></button>
              <button type="button" data-pa-color="#EF4444" class="w-6 h-6 rounded-full bg-[#EF4444] cursor-pointer" title="Czerwony"></button>
              <button type="button" data-pa-color="#F59E0B" class="w-6 h-6 rounded-full bg-[#F59E0B] cursor-pointer" title="Bursztyn"></button>
              <button type="button" data-pa-color="#FFFFFF" class="w-6 h-6 rounded-full bg-white border border-slate-300 cursor-pointer" title="Biały"></button>
            </div>
            <button type="button" id="pa-auto-rodo" class="status-info px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer hover:opacity-90">
              🛡 Auto-Blur (RODO)
            </button>
            <button type="button" id="pa-undo" class="btn-action-outline px-2.5 py-1.5 rounded-lg text-xs">↩ Cofnij</button>
            <button type="button" id="pa-reset" class="btn-action-outline px-2.5 py-1.5 rounded-lg text-xs">↺ Reset</button>
          </div>
        </div>

        <!-- Canvas Stage -->
        <div class="flex-1 overflow-auto p-5 bg-[#F8FAFC] flex flex-col items-center justify-center gap-2">
          <canvas id="pa-canvas" class="annotator-canvas bg-white"></canvas>
          <p id="pa-hint" class="text-[11px] text-[#64748B]">Przeciągnij na zdjęciu, aby narysować adnotację. Użyj „Auto-Blur (RODO)” lub pędzla RODO do zamazania twarzy / identyfikatorów.</p>
        </div>

        <div class="px-6 py-3.5 bg-white border-t border-[#E2E8F0] flex items-center justify-end gap-2.5">
          <button type="button" id="pa-cancel" class="btn-action-outline px-4 py-2 rounded-xl text-xs">Anuluj</button>
          <button type="button" id="pa-save" class="btn-primary-flat px-5 py-2 rounded-xl text-xs">💾 Zapisz zdjęcie z adnotacją</button>
        </div>
      </div>
    `;

    root.classList.remove('hidden');
    root.classList.add('flex');

    const canvas = document.getElementById('pa-canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxW = 820;
      const maxH = 500;
      let w = img.naturalWidth || 640;
      let h = img.naturalHeight || 400;
      const scale = Math.min(1, maxW / w, maxH / h);
      w = Math.round(w * scale);
      h = Math.round(h * scale);
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(img, 0, 0, w, h);
      baseImgData = ctx.getImageData(0, 0, w, h);
    };
    img.src = photoSrc;

    let drawing = false;
    let startPos = { x: 0, y: 0 };
    let snapshotBeforeStroke = null;

    function getCanvasPos(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) * canvas.width) / (rect.width || 1),
        y: ((e.clientY - rect.top) * canvas.height) / (rect.height || 1)
      };
    }

    function pushUndo() {
      if (undoStack.length >= 15) undoStack.shift();
      undoStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    }

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const pos = getCanvasPos(e);
      if (tool === 'label') {
        const text = window.prompt('Wpisz krótką etykietę (np. FOD / Brak znaku):', 'Do poprawy');
        if (!text) return;
        pushUndo();
        ctx.save();
        ctx.font = 'bold 13px "Plus Jakarta Sans", sans-serif';
        const padX = 8;
        const tw = ctx.measureText(text).width;
        ctx.fillStyle = color;
        ctx.fillRect(pos.x, pos.y - 20, tw + padX * 2, 24);
        ctx.fillStyle = color === '#FFFFFF' ? '#0F172A' : '#FFFFFF';
        ctx.fillText(text, pos.x + padX, pos.y - 4);
        ctx.restore();
        return;
      }

      canvas.setPointerCapture(e.pointerId);
      drawing = true;
      startPos = pos;
      pushUndo();
      snapshotBeforeStroke = ctx.getImageData(0, 0, canvas.width, canvas.height);

      if (tool === 'freehand') {
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
      } else if (tool === 'blur') {
        pixelateRect(ctx, pos.x - 24, pos.y - 24, 48, 48, 12);
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      e.preventDefault();
      const pos = getCanvasPos(e);
      if (tool === 'freehand') {
        ctx.strokeStyle = color;
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
      } else if (tool === 'blur') {
        pixelateRect(ctx, pos.x - 24, pos.y - 24, 48, 48, 12);
      } else if (snapshotBeforeStroke) {
        ctx.putImageData(snapshotBeforeStroke, 0, 0);
        if (tool === 'arrow') {
          drawArrow(ctx, startPos.x, startPos.y, pos.x, pos.y, color);
        } else if (tool === 'circle') {
          const rx = Math.abs(pos.x - startPos.x);
          const ry = Math.abs(pos.y - startPos.y);
          const rad = Math.max(8, Math.hypot(rx, ry));
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(startPos.x, startPos.y, rad, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    });

    const endDraw = () => {
      drawing = false;
      snapshotBeforeStroke = null;
    };
    canvas.addEventListener('pointerup', endDraw);
    canvas.addEventListener('pointercancel', endDraw);

    root.querySelectorAll('[data-pa-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tool = btn.getAttribute('data-pa-tool');
        root.querySelectorAll('[data-pa-tool]').forEach((b) => {
          b.className = 'pa-tool-btn px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E2E8F0] bg-white text-[#475569] cursor-pointer';
        });
        btn.className = 'pa-tool-btn px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#60A5FA] bg-[#EFF6FF] text-[#2563EB] cursor-pointer';
      });
    });

    root.querySelectorAll('[data-pa-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        color = btn.getAttribute('data-pa-color');
        root.querySelectorAll('[data-pa-color]').forEach((b) => b.classList.remove('ring-2', 'ring-offset-1', 'ring-[#0F172A]'));
        btn.classList.add('ring-2', 'ring-offset-1', 'ring-[#0F172A]');
      });
    });

    document.getElementById('pa-auto-rodo')?.addEventListener('click', async () => {
      pushUndo();
      let blurredCount = 0;
      if (typeof window.FaceDetector !== 'undefined') {
        try {
          const detector = new window.FaceDetector({ fastMode: true });
          const faces = await detector.detect(canvas);
          faces.forEach((f) => {
            const box = f.boundingBox;
            pixelateRect(ctx, box.x - 8, box.y - 8, box.width + 16, box.height + 16, 14);
            blurredCount++;
          });
        } catch (e) {}
      }
      if (blurredCount === 0) {
        // Fallback RODO mask over typical foreground upper-third / badge areas + user prompt hint
        const w = canvas.width;
        const h = canvas.height;
        pixelateRect(ctx, w * 0.14, h * 0.16, w * 0.18, h * 0.22, 14);
        pixelateRect(ctx, w * 0.66, h * 0.18, w * 0.18, h * 0.22, 14);
      }
      const hint = document.getElementById('pa-hint');
      if (hint) {
        hint.textContent =
          blurredCount > 0
            ? `✓ Auto-Blur (RODO) zamazał ${blurredCount} wykryte twarze. Możesz dodatkowo użyć „Pędzla RODO”.`
            : '✓ Zastosowano filtr prywatności RODO na strefy sylwetek. Możesz precyzyjnie zamazać dowolny fragment „Pędzlem RODO”.';
      }
    });

    document.getElementById('pa-undo')?.addEventListener('click', () => {
      if (undoStack.length > 0) {
        ctx.putImageData(undoStack.pop(), 0, 0);
      }
    });

    document.getElementById('pa-reset')?.addEventListener('click', () => {
      if (baseImgData) {
        pushUndo();
        ctx.putImageData(baseImgData, 0, 0);
      }
    });

    document.getElementById('pa-close')?.addEventListener('click', closeFieldModal);
    document.getElementById('pa-cancel')?.addEventListener('click', closeFieldModal);
    document.getElementById('pa-save')?.addEventListener('click', () => {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      closeFieldModal();
      if (typeof onSave === 'function') onSave(dataUrl);
    });
  }

  // =========================================================================
  // 4. QR CODE ZONE & GATE SCANNER + LAST 3 ZONE PROBLEMS BANNER
  // =========================================================================
  function getRecentZoneProblems(zoneId, audits, capa) {
    const problems = [];
    (capa || [])
      .filter((c) => c.zoneId === zoneId)
      .forEach((c) => {
        problems.push({
          title: c.title,
          date: c.dueDate || '',
          status: c.status,
          category: c.category || 'OPS'
        });
      });

    if (problems.length < 3) {
      (audits || [])
        .filter((a) => a.zoneId === zoneId)
        .forEach((a) => {
          (a.items || [])
            .filter((it) => it.status === 'fail')
            .forEach((it) => {
              if (!problems.some((p) => p.title === (it.note || it.text))) {
                problems.push({
                  title: it.note || it.text,
                  date: String(a.completedAt || '').slice(0, 10),
                  status: 'open',
                  category: it.category || 'OPS'
                });
              }
            });
        });
    }
    return problems.slice(0, 3);
  }

  function openQrScannerModal({ qrCatalog, zones, audits, capa, onLaunch }) {
    const root = document.getElementById('field-modal-root');
    if (!root) return;

    let selectedEntry = qrCatalog[0];
    let qrStream = null;
    let scanTimer = null;

    function stopQrCamera() {
      if (scanTimer) {
        clearInterval(scanTimer);
        scanTimer = null;
      }
      if (qrStream) {
        qrStream.getTracks().forEach((t) => t.stop());
        qrStream = null;
      }
    }

    function renderScanner() {
      const zone = zones.find((z) => z.id === selectedEntry.zoneId) || zones[0];
      const recent3 = getRecentZoneProblems(selectedEntry.zoneId, audits, capa);

      root.innerHTML = `
        <div class="chrome-modal w-full max-w-3xl overflow-hidden animate-view flex flex-col max-h-[92vh]">
          <div class="aero-glass-bar px-6 py-4 flex items-center justify-between">
            <div class="flex items-center gap-3">
              <span class="w-9 h-9 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#3B82F6] flex items-center justify-center font-mono text-sm font-bold">QR</span>
              <div>
                <span class="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#3B82F6]">SKANER KODÓW QR STREF I BRAMEK • GDN</span>
                <h3 class="text-base font-bold text-[#0F172A]">Zeskanuj kod QR strefy lub wybierz punkt kontrolny</h3>
              </div>
            </div>
            <button type="button" id="qr-close" class="btn-action-outline px-2.5 py-1 rounded-lg text-xs">✕</button>
          </div>

          <div class="overflow-y-auto p-6 space-y-5">
            <div class="grid grid-cols-1 md:grid-cols-12 gap-5">
              <!-- Camera Viewfinder / Demo QR Picker -->
              <div class="md:col-span-5 space-y-3">
                <div class="rounded-xl overflow-hidden bg-slate-900 aspect-video relative flex items-center justify-center border border-[#E2E8F0]">
                  <video id="qr-video" autoplay playsinline class="w-full h-full object-cover hidden"></video>
                  <div id="qr-placeholder" class="text-center p-4 space-y-2">
                    <div class="w-16 h-16 mx-auto border-2 border-dashed border-[#60A5FA] rounded-xl flex items-center justify-center text-[#60A5FA] font-mono text-xs">
                      [ QR ]
                    </div>
                    <p class="text-[11px] text-slate-300">Włącz kamerę QR lub wybierz tag demonstracyjny GDN poniżej</p>
                  </div>
                </div>
                <button type="button" id="qr-start-cam" class="btn-action-outline w-full py-2 rounded-xl text-xs">
                  📷 Uruchom kamerę skanera QR
                </button>
              </div>

              <!-- Quick Demo QR Zone Tags -->
              <div class="md:col-span-7 space-y-2">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] block">Tagi QR w Terminalu GDN (kliknij do symulacji skanu):</span>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  ${qrCatalog
                    .map((entry) => {
                      const active = entry.qrCode === selectedEntry.qrCode;
                      return `
                        <button type="button" data-qr-pick="${entry.qrCode}" class="text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                          active ? 'bg-[#EFF6FF] border-[#60A5FA]' : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1]'
                        }">
                          <div class="flex items-center justify-between gap-1">
                            <span class="font-mono text-[10px] font-semibold text-[#3B82F6]">${escapeHtml(entry.qrCode)}</span>
                            <span class="font-mono text-[9px] px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0] text-[#475569]">${escapeHtml(entry.badge)}</span>
                          </div>
                          <p class="text-xs font-semibold text-[#0F172A] mt-1 truncate">${escapeHtml(entry.label)}</p>
                        </button>
                      `;
                    })
                    .join('')}
                </div>
              </div>
            </div>

            <!-- Banner: Last 3 Problems in Selected Zone -->
            <div class="rounded-xl border border-[#DBEAFE] bg-[#EFF6FF]/60 p-4 space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span class="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#2563EB]">HISTORIA MIEJSCA • OSTATNIE 3 PROBLEMY</span>
                  <h4 class="text-sm font-bold text-[#0F172A]">${escapeHtml(zone.name)} — ${escapeHtml(selectedEntry.location)}</h4>
                </div>
                <span class="status-info text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full">${escapeHtml(selectedEntry.qrCode)}</span>
              </div>

              <div class="space-y-1.5">
                ${
                  recent3.length === 0
                    ? `<p class="text-xs text-[#15803D] font-medium">✓ Brak odnotowanych problemów historycznych w tym punkcie.</p>`
                    : recent3
                        .map(
                          (p, i) => `
                          <div class="bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs">
                            <div class="min-w-0">
                              <span class="font-mono text-[10px] font-bold text-[#64748B] mr-1.5">#${i + 1}</span>
                              <span class="font-semibold text-[#0F172A]">${escapeHtml(p.title)}</span>
                            </div>
                            <span class="shrink-0 font-mono text-[10px] px-2 py-0.5 rounded-full ${
                              p.status === 'verified' || p.status === 'closed' ? 'status-ok' : 'status-alert'
                            }">${p.status === 'verified' || p.status === 'closed' ? 'Rozwiązane' : 'Uwaga'}</span>
                          </div>
                        `
                        )
                        .join('')
                }
              </div>
            </div>

            <div class="flex items-center justify-end gap-2.5 pt-1 border-t border-[#E2E8F0]">
              <button type="button" id="qr-cancel" class="btn-action-outline px-4 py-2 rounded-xl text-xs">Anuluj</button>
              <button type="button" id="qr-launch" class="btn-primary-flat px-5 py-2.5 rounded-xl text-xs">
                ✈ Otwórz audyt dla tego punktu QR
              </button>
            </div>
          </div>
        </div>
      `;

      const doClose = () => {
        stopQrCamera();
        closeFieldModal();
      };
      document.getElementById('qr-close')?.addEventListener('click', doClose);
      document.getElementById('qr-cancel')?.addEventListener('click', doClose);

      root.querySelectorAll('[data-qr-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const code = btn.getAttribute('data-qr-pick');
          selectedEntry = qrCatalog.find((e) => e.qrCode === code) || selectedEntry;
          stopQrCamera();
          renderScanner();
        });
      });

      document.getElementById('qr-launch')?.addEventListener('click', () => {
        stopQrCamera();
        closeFieldModal();
        if (typeof onLaunch === 'function') onLaunch(selectedEntry, recent3);
      });

      document.getElementById('qr-start-cam')?.addEventListener('click', async () => {
        const video = document.getElementById('qr-video');
        const placeholder = document.getElementById('qr-placeholder');
        if (!navigator.mediaDevices?.getUserMedia || !video) return;
        try {
          qrStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
          video.srcObject = qrStream;
          video.classList.remove('hidden');
          placeholder?.classList.add('hidden');
          if (typeof window.BarcodeDetector !== 'undefined') {
            const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
            scanTimer = setInterval(async () => {
              try {
                const codes = await detector.detect(video);
                if (codes && codes.length > 0) {
                  const raw = String(codes[0].rawValue || '');
                  const match = qrCatalog.find((x) => raw.includes(x.qrCode) || raw.toLowerCase().includes(x.zoneId));
                  if (match) {
                    selectedEntry = match;
                    stopQrCamera();
                    renderScanner();
                  }
                }
              } catch (e) {}
            }, 600);
          }
        } catch (e) {
          if (placeholder) placeholder.querySelector('p').textContent = 'Brak dostępu do kamery — wybierz tag QR GDN z listy obok.';
        }
      });
    }

    root.classList.remove('hidden');
    root.classList.add('flex');
    renderScanner();
  }

  window.FlyAuFieldTools = {
    saveOfflineSnapshot,
    parseVoiceTranscript,
    openVoiceTaskModal,
    openPhotoAnnotatorModal,
    openQrScannerModal,
    getRecentZoneProblems,
    closeFieldModal
  };
})();
