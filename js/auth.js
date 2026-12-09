/* FlyAu — Registration, Login & Department-Based Auditor Profiles (Clean White + Baby Blue) */

(function () {
  const USERS_KEY = 'flyau_gdn_users_v1';
  const SESSION_KEY = 'flyau_gdn_session_v1';

  const DEPARTMENTS = [
    'Operacje Terminalowe',
    'Kontrola Bezpieczeństwa (Security)',
    'Obsługa Bagażowa (BHS)',
    'Jakość i ISO',
    'BHP / EHS',
    'Lean & Ciągłe Doskonalenie',
    'Utrzymanie Ruchu'
  ];

  const ROLES = [
    'Audytor Wiodący',
    'Audytor Działowy',
    'Kierownik Wdrożeń / Zarząd'
  ];

  const DEMO_ACCOUNTS = [
    {
      id: 'usr-demo-1',
      fullName: 'Jan Kowalski',
      email: 'jan.kowalski@airport.gdansk.pl',
      password: 'demo',
      department: 'Operacje Terminalowe',
      role: 'Audytor Wiodący'
    },
    {
      id: 'usr-demo-2',
      fullName: 'Anna Nowak',
      email: 'anna.nowak@airport.gdansk.pl',
      password: 'demo',
      department: 'Lean & Ciągłe Doskonalenie',
      role: 'Audytor Działowy'
    },
    {
      id: 'usr-demo-3',
      fullName: 'Marek Kowalczyk',
      email: 'marek.kowalczyk@airport.gdansk.pl',
      password: 'demo',
      department: 'Kontrola Bezpieczeństwa (Security)',
      role: 'Kierownik Wdrożeń / Zarząd'
    }
  ];

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getInitials(name) {
    const parts = String(name || 'AU')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return (parts[0] || 'AU').slice(0, 2).toUpperCase();
  }

  function getUsers() {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.length > 0) return list;
      }
    } catch (e) {}
    localStorage.setItem(USERS_KEY, JSON.stringify(DEMO_ACCOUNTS));
    return [...DEMO_ACCOUNTS];
  }

  function saveUsers(list) {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function getCurrentUser() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const user = JSON.parse(raw);
        if (user && user.fullName && user.department) return user;
      }
    } catch (e) {}
    return null;
  }

  function setCurrentUser(user) {
    try {
      if (user) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch (e) {}
    return user;
  }

  function logout() {
    setCurrentUser(null);
  }

  function registerUser({ fullName, email, password, department, role }) {
    const cleanName = String(fullName || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanDept = String(department || '').trim() || DEPARTMENTS[0];
    const cleanRole = String(role || '').trim() || ROLES[1];
    const cleanPass = String(password || 'demo').trim() || 'demo';

    if (!cleanName || !cleanEmail) {
      return { ok: false, error: 'Podaj imię i nazwisko oraz adres e-mail służbowy.' };
    }

    const users = getUsers();
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'Konto z tym adresem e-mail już istnieje — użyj zakładki Logowanie.' };
    }

    const newUser = {
      id: `usr-${Date.now().toString(36)}`,
      fullName: cleanName,
      email: cleanEmail,
      password: cleanPass,
      department: cleanDept,
      role: cleanRole
    };
    users.push(newUser);
    saveUsers(users);
    setCurrentUser(newUser);
    return { ok: true, user: newUser };
  }

  function loginUser(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '').trim();
    if (!cleanEmail) {
      return { ok: false, error: 'Podaj adres e-mail służbowy.' };
    }
    const users = getUsers();
    const found = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!found) {
      return { ok: false, error: 'Nie znaleziono konta dla podanego adresu e-mail.' };
    }
    if (cleanPass && found.password && found.password !== cleanPass && cleanPass !== 'demo') {
      return { ok: false, error: 'Nieprawidłowe hasło.' };
    }
    setCurrentUser(found);
    return { ok: true, user: found };
  }

  function updateCurrentUserProfile(patch) {
    const cur = getCurrentUser();
    if (!cur) return null;
    const updated = {
      ...cur,
      fullName: String(patch.fullName ?? cur.fullName).trim() || cur.fullName,
      email: String(patch.email ?? cur.email).trim().toLowerCase() || cur.email,
      department: String(patch.department ?? cur.department).trim() || cur.department,
      role: String(patch.role ?? cur.role).trim() || cur.role
    };
    const users = getUsers();
    const idx = users.findIndex((u) => u.id === updated.id || u.email.toLowerCase() === cur.email.toLowerCase());
    if (idx >= 0) users[idx] = { ...users[idx], ...updated };
    else users.push(updated);
    saveUsers(users);
    setCurrentUser(updated);
    return updated;
  }

  // =========================================================================
  // AUTH GATE OVERLAY (CLEAN WHITE + BABY BLUE)
  // =========================================================================
  function closeAuthGate() {
    const overlay = document.getElementById('auth-overlay');
    if (!overlay) return;
    overlay.classList.add('hidden');
    overlay.classList.remove('flex');
    overlay.innerHTML = '';
  }

  function renderAuthGate(onAuthenticated, initialTab = 'register') {
    const overlay = document.getElementById('auth-overlay');
    if (!overlay) return;

    let activeTab = initialTab === 'login' ? 'login' : 'register'; // 'login' | 'register'
    let errorMsg = '';

    function render() {
      const users = getUsers();
      overlay.innerHTML = `
        <div class="w-full max-w-lg bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-sm animate-view space-y-6">
          <!-- Brand Header -->
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="logo-baby-blue w-10 h-10">
                <svg class="w-5 h-5 -rotate-45" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2 1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
                </svg>
              </div>
              <div>
                <span class="text-xl font-bold text-[#0F172A] block leading-none">FlyAu</span>
                <span class="text-[11px] font-mono text-[#64748B]">Port Lotniczy Gdańsk im. Lecha Wałęsy (GDN)</span>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <span class="status-info text-[11px] font-semibold px-2.5 py-1 rounded-full">System Audytowy</span>
              <button type="button" id="auth-close-btn" aria-label="Zamknij" class="btn-action-outline px-2.5 py-1 rounded-lg text-xs">✕</button>
            </div>
          </div>

          <!-- 1-Click Demo Presentation Login -->
          <div class="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-bold uppercase tracking-wider text-[#3B82F6]">⚡ Szybkie logowanie demo (Prezentacja GDN)</span>
              <span class="text-[10px] font-mono text-[#64748B]">1 kliknięcie</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              ${DEMO_ACCOUNTS.map(
                (acc) => `
                  <button
                    type="button"
                    data-auth-demo="${acc.id}"
                    class="text-left p-2.5 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#60A5FA] hover:bg-[#EFF6FF]/60 transition-colors cursor-pointer"
                  >
                    <div class="text-xs font-bold text-[#0F172A] truncate">${escapeHtml(acc.fullName)}</div>
                    <div class="text-[10px] font-semibold text-[#3B82F6] truncate">${escapeHtml(acc.department)}</div>
                    <div class="text-[10px] text-[#64748B] truncate">${escapeHtml(acc.role)}</div>
                  </button>
                `
              ).join('')}
            </div>
          </div>

          <!-- Tabs: Login vs Registration -->
          <div class="aero-tab-track w-full grid grid-cols-2">
            <button type="button" data-auth-tab="login" class="aero-tab py-2 text-xs text-center ${activeTab === 'login' ? 'active' : ''}">
              Logowanie
            </button>
            <button type="button" data-auth-tab="register" class="aero-tab py-2 text-xs text-center ${activeTab === 'register' ? 'active' : ''}">
              Rejestracja konta
            </button>
          </div>

          ${
            errorMsg
              ? `<div class="status-alert px-3.5 py-2.5 rounded-xl text-xs font-semibold">${escapeHtml(errorMsg)}</div>`
              : ''
          }

          ${
            activeTab === 'login'
              ? `
                <form id="auth-login-form" class="space-y-4">
                  <div>
                    <label class="block text-xs font-semibold text-[#0F172A] mb-1.5">E-mail służbowy</label>
                    <input id="auth-login-email" type="email" required value="${escapeHtml(users[0]?.email || DEMO_ACCOUNTS[0].email)}" placeholder="imie.nazwisko@airport.gdansk.pl" class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] focus:outline-none focus:border-[#60A5FA]" />
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-[#0F172A] mb-1.5">Hasło (opcjonalne dla kont demo)</label>
                    <input id="auth-login-pass" type="password" value="demo" placeholder="••••" class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] focus:outline-none focus:border-[#60A5FA]" />
                  </div>
                  <button type="submit" class="btn-primary-flat w-full py-2.5 rounded-xl text-sm">
                    Zaloguj się do aplikacji →
                  </button>
                </form>
              `
              : `
                <form id="auth-register-form" class="space-y-3.5">
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label class="block text-xs font-semibold text-[#0F172A] mb-1">Imię i nazwisko *</label>
                      <input id="auth-reg-name" type="text" required placeholder="np. Katarzyna Zielińska" class="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs sm:text-sm focus:outline-none focus:border-[#60A5FA]" />
                    </div>
                    <div>
                      <label class="block text-xs font-semibold text-[#0F172A] mb-1">E-mail służbowy *</label>
                      <input id="auth-reg-email" type="email" required placeholder="k.zielinska@airport.gdansk.pl" class="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs sm:text-sm focus:outline-none focus:border-[#60A5FA]" />
                    </div>
                  </div>

                  <div>
                    <label class="block text-xs font-semibold text-[#0F172A] mb-1">Dział / Jednostka organizacyjna *</label>
                    <select id="auth-reg-dept" class="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs sm:text-sm font-medium focus:outline-none focus:border-[#60A5FA]">
                      ${DEPARTMENTS.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('')}
                      <option value="__custom__">Inny (wpisz własny dział...)</option>
                    </select>
                    <input id="auth-reg-custom-dept" type="text" placeholder="Wpisz nazwę własnego działu..." class="hidden mt-2 w-full px-3 py-2 rounded-xl bg-white border border-[#60A5FA] text-xs sm:text-sm focus:outline-none" />
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label class="block text-xs font-semibold text-[#0F172A] mb-1">Rola w systemie *</label>
                      <select id="auth-reg-role" class="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs sm:text-sm font-medium focus:outline-none focus:border-[#60A5FA]">
                        ${ROLES.map((r) => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join('')}
                      </select>
                    </div>
                    <div>
                      <label class="block text-xs font-semibold text-[#0F172A] mb-1">Hasło</label>
                      <input id="auth-reg-pass" type="password" placeholder="Min. 4 znaki" class="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs sm:text-sm focus:outline-none focus:border-[#60A5FA]" />
                    </div>
                  </div>

                  <button type="submit" class="btn-primary-flat w-full py-2.5 rounded-xl text-sm">
                    Utwórz konto i zaloguj →
                  </button>
                </form>
              `
          }
        </div>
      `;

      document.getElementById('auth-close-btn')?.addEventListener('click', closeAuthGate);
      overlay.onclick = (e) => {
        if (e.target === overlay) closeAuthGate();
      };

      overlay.querySelectorAll('[data-auth-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeTab = btn.getAttribute('data-auth-tab');
          errorMsg = '';
          render();
        });
      });

      overlay.querySelectorAll('[data-auth-demo]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const demo = DEMO_ACCOUNTS.find((a) => a.id === btn.getAttribute('data-auth-demo'));
          if (!demo) return;
          const usersList = getUsers();
          if (!usersList.some((u) => u.email.toLowerCase() === demo.email.toLowerCase())) {
            usersList.push(demo);
            saveUsers(usersList);
          }
          setCurrentUser(demo);
          closeAuthGate();
          if (typeof onAuthenticated === 'function') onAuthenticated(demo);
        });
      });

      document.getElementById('auth-login-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('auth-login-email')?.value;
        const pass = document.getElementById('auth-login-pass')?.value;
        const res = loginUser(email, pass);
        if (!res.ok) {
          errorMsg = res.error;
          render();
          return;
        }
        closeAuthGate();
        if (typeof onAuthenticated === 'function') onAuthenticated(res.user);
      });

      const deptSel = document.getElementById('auth-reg-dept');
      const customDeptInp = document.getElementById('auth-reg-custom-dept');
      deptSel?.addEventListener('change', () => {
        if (!customDeptInp) return;
        customDeptInp.classList.toggle('hidden', deptSel.value !== '__custom__');
        if (deptSel.value === '__custom__') customDeptInp.focus();
      });

      document.getElementById('auth-register-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fullName = document.getElementById('auth-reg-name')?.value;
        const email = document.getElementById('auth-reg-email')?.value;
        const password = document.getElementById('auth-reg-pass')?.value;
        const role = document.getElementById('auth-reg-role')?.value;
        const deptVal = deptSel?.value === '__custom__' ? customDeptInp?.value : deptSel?.value;

        if (deptSel?.value === '__custom__' && !String(deptVal || '').trim()) {
          errorMsg = 'Wpisz nazwę własnego działu.';
          render();
          return;
        }
        const res = registerUser({ fullName, email, password, department: deptVal, role });
        if (!res.ok) {
          errorMsg = res.error;
          render();
          return;
        }
        closeAuthGate();
        if (typeof onAuthenticated === 'function') onAuthenticated(res.user);
      });
    }

    overlay.classList.remove('hidden');
    overlay.classList.add('flex');
    render();
  }

  // =========================================================================
  // PROFILE EDIT & ACCOUNT SWITCHER MODAL
  // =========================================================================
  function openProfileModal({ onUpdate, onSwitchAccount, onLogout }) {
    const root = document.getElementById('field-modal-root');
    const cur = getCurrentUser();
    if (!root || !cur) return;

    const users = getUsers();
    const isCustomDept = !DEPARTMENTS.includes(cur.department);

    root.innerHTML = `
      <div class="chrome-modal w-full max-w-lg overflow-hidden animate-view flex flex-col max-h-[92vh]">
        <div class="aero-glass-bar px-6 py-4 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] flex items-center justify-center text-xs font-bold">
              ${escapeHtml(getInitials(cur.fullName))}
            </div>
            <div>
              <span class="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#3B82F6]">PROFIL AUDYTORA GDN</span>
              <h3 class="text-base font-bold text-[#0F172A]">${escapeHtml(cur.fullName)}</h3>
            </div>
          </div>
          <button type="button" id="pm-close" class="btn-action-outline px-2.5 py-1 rounded-lg text-xs">✕</button>
        </div>

        <div class="overflow-y-auto p-6 space-y-5">
          <form id="pm-edit-form" class="space-y-3.5">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-semibold uppercase text-[#64748B] mb-1">Imię i nazwisko</label>
                <input id="pm-name" type="text" required value="${escapeHtml(cur.fullName)}" class="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs sm:text-sm" />
              </div>
              <div>
                <label class="block text-[11px] font-semibold uppercase text-[#64748B] mb-1">E-mail służbowy</label>
                <input id="pm-email" type="email" required value="${escapeHtml(cur.email)}" class="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs sm:text-sm" />
              </div>
            </div>

            <div>
              <label class="block text-[11px] font-semibold uppercase text-[#64748B] mb-1">Dział / Jednostka organizacyjna</label>
              <select id="pm-dept" class="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs sm:text-sm font-medium">
                ${DEPARTMENTS.map((d) => `<option value="${escapeHtml(d)}" ${d === cur.department ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
                <option value="__custom__" ${isCustomDept ? 'selected' : ''}>Inny (wpisz własny dział...)</option>
              </select>
              <input id="pm-custom-dept" type="text" value="${isCustomDept ? escapeHtml(cur.department) : ''}" placeholder="Wpisz własny dział..." class="${isCustomDept ? '' : 'hidden'} mt-2 w-full px-3 py-2 rounded-xl bg-white border border-[#60A5FA] text-xs sm:text-sm" />
            </div>

            <div>
              <label class="block text-[11px] font-semibold uppercase text-[#64748B] mb-1">Rola w systemie</label>
              <select id="pm-role" class="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs sm:text-sm font-medium">
                ${ROLES.map((r) => `<option value="${escapeHtml(r)}" ${r === cur.role ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
              </select>
            </div>

            <div class="flex justify-end">
              <button type="submit" class="btn-primary-flat px-4 py-2 rounded-xl text-xs">💾 Zapisz profil</button>
            </div>
          </form>

          <!-- Quick Account Switcher -->
          <div class="pt-4 border-t border-[#E2E8F0] space-y-2">
            <span class="text-[11px] font-bold uppercase tracking-wider text-[#64748B] block">Przełącz konto audytora</span>
            <div class="space-y-1.5 max-h-40 overflow-y-auto">
              ${users
                .map(
                  (u) => `
                  <button
                    type="button"
                    data-pm-switch="${escapeHtml(u.email)}"
                    class="w-full text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 cursor-pointer ${
                      u.email.toLowerCase() === cur.email.toLowerCase()
                        ? 'bg-[#EFF6FF] border-[#60A5FA]'
                        : 'bg-white border-[#E2E8F0] hover:bg-[#F8FAFC]'
                    }"
                  >
                    <div class="min-w-0">
                      <span class="font-bold text-[#0F172A] block truncate">${escapeHtml(u.fullName)}</span>
                      <span class="text-[11px] text-[#64748B] truncate">${escapeHtml(u.department)} • ${escapeHtml(u.role)}</span>
                    </div>
                    ${u.email.toLowerCase() === cur.email.toLowerCase() ? '<span class="status-info text-[10px] px-2 py-0.5 rounded-full font-semibold">Aktywne</span>' : '<span class="text-[11px] text-[#3B82F6] font-semibold">Przełącz</span>'}
                  </button>
                `
                )
                .join('')}
            </div>
          </div>

          <div class="pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
            <button type="button" id="pm-logout" class="btn-action-outline px-3.5 py-2 rounded-xl text-xs text-[#DC2626]">
              ⎋ Wyloguj / Nowa rejestracja
            </button>
            <button type="button" id="pm-cancel" class="btn-action-outline px-4 py-2 rounded-xl text-xs">Zamknij</button>
          </div>
        </div>
      </div>
    `;

    root.classList.remove('hidden');
    root.classList.add('flex');

    const close = () => {
      root.classList.add('hidden');
      root.classList.remove('flex');
      root.innerHTML = '';
    };

    document.getElementById('pm-close')?.addEventListener('click', close);
    document.getElementById('pm-cancel')?.addEventListener('click', close);

    const deptSel = document.getElementById('pm-dept');
    const customInp = document.getElementById('pm-custom-dept');
    deptSel?.addEventListener('change', () => {
      if (!customInp) return;
      customInp.classList.toggle('hidden', deptSel.value !== '__custom__');
      if (deptSel.value === '__custom__') customInp.focus();
    });

    document.getElementById('pm-edit-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const deptVal = deptSel?.value === '__custom__' ? customInp?.value : deptSel?.value;
      const updated = updateCurrentUserProfile({
        fullName: document.getElementById('pm-name')?.value,
        email: document.getElementById('pm-email')?.value,
        department: deptVal,
        role: document.getElementById('pm-role')?.value
      });
      close();
      if (updated && typeof onUpdate === 'function') onUpdate(updated);
    });

    root.querySelectorAll('[data-pm-switch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const email = btn.getAttribute('data-pm-switch');
        const target = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
        if (!target) return;
        setCurrentUser(target);
        close();
        if (typeof onSwitchAccount === 'function') onSwitchAccount(target);
      });
    });

    document.getElementById('pm-logout')?.addEventListener('click', () => {
      logout();
      close();
      if (typeof onLogout === 'function') onLogout();
    });
  }

  window.FlyAuAuth = {
    DEPARTMENTS,
    ROLES,
    DEMO_ACCOUNTS,
    getUsers,
    getCurrentUser,
    setCurrentUser,
    logout,
    registerUser,
    loginUser,
    updateCurrentUserProfile,
    getInitials,
    renderAuthGate,
    closeAuthGate,
    openProfileModal
  };
})();
