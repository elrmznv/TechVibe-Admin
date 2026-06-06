import "./style.css";
/* TechVibe Admin Panel — Full SPA
   Single-file vanilla TS, no framework deps needed for build
   All UI, routing, WebSocket, and API calls in one file */

// ─── Types ───────────────────────────────────────────────────────────────────
interface Contact { id:string; name:string; email:string; message:string; timestamp:string; read:boolean; starred:boolean; }
interface ChatLog  { id:string; sessionId:string; ip:string; messages:{role:string;content:string}[]; timestamp:string; lang:string; }
interface SecEvent { id:string; type:string; ip:string; detail:string; timestamp:string; severity:"low"|"medium"|"high"; }
interface Visitor  { id:string; ip:string; path:string; timestamp:string; userAgent:string; lang:string; }
interface DashData { contacts:{total:number;unread:number}; chats:{total:number}; visitors:{total:number;recent:Visitor[]}; security:{events:SecEvent[];high:number}; uptime:number; memory:{rss:number;heapUsed:number;heapTotal:number}; time:string; }

// ─── State ───────────────────────────────────────────────────────────────────
let currentPage = "dashboard";
let ws: WebSocket | null = null;
let wsRetries = 0;
let contacts: Contact[] = [];
let chats: ChatLog[] = [];
let secEvents: SecEvent[] = [];
let visitors: Visitor[] = [];
let dashData: DashData | null = null;
let translationContent = "";
let logsLines: string[] = [];
let activeChat: ChatLog | null = null;

// ─── API ─────────────────────────────────────────────────────────────────────
async function api<T>(path: string, opts?: RequestInit): Promise<T | null> {
  try {
    const r = await fetch(path, { credentials: "include", ...opts,
      headers: { "Content-Type": "application/json", ...(opts?.headers ?? {}) }
    });
    if (r.status === 401) { renderLogin(); return null; }
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  } catch(e) { console.error(path, e); return null; }
}

// ─── WebSocket ────────────────────────────────────────────────────────────────
function connectWS() {
  const proto = location.protocol === "https:" ? "wss" : "ws";
  ws = new WebSocket(`${proto}://${location.host}`);
  ws.onopen  = () => { wsRetries = 0; updateWsStatus(true); };
  ws.onclose = () => {
    updateWsStatus(false);
    if (wsRetries < 10) setTimeout(() => { wsRetries++; connectWS(); }, 2000 * wsRetries + 1000);
  };
  ws.onmessage = (e) => {
    try {
      const msg = JSON.parse(e.data);
      handleWsMessage(msg);
    } catch {}
  };
}

function handleWsMessage(msg: any) {
  switch(msg.type) {
    case "new_contact":
      contacts.unshift(msg.data);
      updateBadge("contacts", contacts.filter(c=>!c.read).length);
      if (currentPage === "contacts") renderContactsPage();
      showToast(`📬 Yeni mesaj: ${msg.data.name}`, "info");
      break;
    case "new_chat":
      chats.unshift(msg.data);
      updateBadge("chats", chats.length);
      if (currentPage === "chats") renderChatsPage();
      showToast(`💬 Yeni söhbət: ${msg.data.lang}`, "info");
      break;
    case "security_event":
      secEvents.unshift(msg.data);
      updateBadge("security", secEvents.filter(e=>e.severity==="high").length);
      if (currentPage === "security") renderSecurityPage();
      if (msg.data.severity === "high") showToast(`🚨 Təhlükəsizlik: ${msg.data.type}`, "danger");
      break;
    case "visitor":
      visitors.unshift(msg.data);
      if (currentPage === "dashboard") refreshDashboard();
      break;
    case "file_updated":
      showToast(`📝 ${msg.file} yeniləndi`, "success");
      break;
  }
}

function updateWsStatus(connected: boolean) {
  const dot = document.getElementById("ws-dot");
  const txt = document.getElementById("ws-txt");
  if (!dot || !txt) return;
  dot.className = `ws-dot ${connected ? "ws-on" : "ws-off"}`;
  txt.textContent = connected ? "LIVE" : "OFFLINE";
}

function updateBadge(page: string, count: number) {
  const el = document.querySelector(`[data-badge="${page}"]`);
  if (!el) return;
  if (count > 0) { el.textContent = String(count); el.classList.remove("hidden"); }
  else el.classList.add("hidden");
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function showToast(msg: string, type: "info"|"success"|"danger" = "info") {
  const c = document.getElementById("toasts");
  if (!c) return;
  const t = document.createElement("div");
  t.className = `toast toast-${type}`;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.classList.add("show"), 10);
  setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 300); }, 3500);
}

// ─── Format helpers ───────────────────────────────────────────────────────────
const fmt  = (d: string) => new Date(d).toLocaleString("az-AZ");
const fmtB = (b: number) => (b/1024/1024).toFixed(1)+"MB";
const fmtU = (s: number) => { const h=Math.floor(s/3600),m=Math.floor(s%3600/60); return `${h}s ${m}d`; };
const esc  = (s: string) => s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const severityColor = (s: string) => s==="high"?"#ff4455":s==="medium"?"#ffb340":"#40c4ff";

// ─── LOGIN ────────────────────────────────────────────────────────────────────
function renderLogin() {
  document.body.innerHTML = `
  <div class="login-wrap">
    <div class="login-card">
      <div class="login-logo">
        <svg width="48" height="48" viewBox="0 0 100 100" fill="none">
          <circle cx="50" cy="50" r="40" stroke="url(#lg)" stroke-width="2.5" stroke-dasharray="45 15 15 15"/>
          <path d="M24 46 L50 78 L76 46" stroke="url(#lg)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M32 30 H68" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
          <path d="M50 30 V56" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
          <defs><linearGradient id="lg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#00f0ff"/><stop offset="100%" stop-color="#6366f1"/>
          </linearGradient></defs>
        </svg>
        <span>Tech<span style="color:#00f0ff">Vibe</span> Admin</span>
      </div>
      <p class="login-sub">Secure Control Panel</p>
      <form id="login-form">
        <div class="field">
          <label>İstifadəçi adı</label>
          <input id="l-user" type="text" autocomplete="username" placeholder="admin" />
        </div>
        <div class="field">
          <label>Şifrə</label>
          <input id="l-pass" type="password" autocomplete="current-password" placeholder="••••••••" />
        </div>
        <div id="l-err" class="l-err hidden"></div>
        <button type="submit" class="btn-primary w-full">Daxil ol</button>
      </form>
    </div>
  </div>`;

  document.getElementById("login-form")!.addEventListener("submit", async (e) => {
    e.preventDefault();
    const user = (document.getElementById("l-user") as HTMLInputElement).value;
    const pass = (document.getElementById("l-pass") as HTMLInputElement).value;
    const errEl = document.getElementById("l-err")!;
    errEl.classList.add("hidden");

    const r = await api<{ok:boolean;username:string}>("/api/auth/login", {
      method: "POST", body: JSON.stringify({ username: user, password: pass })
    });
    if (r?.ok) { renderApp(); }
    else { errEl.textContent = "İstifadəçi adı və ya şifrə yanlışdır."; errEl.classList.remove("hidden"); }
  });
}

// ─── MAIN APP SHELL ───────────────────────────────────────────────────────────
function renderApp() {
  document.body.innerHTML = `
  <div class="app">
    <!-- Sidebar -->
    <aside class="sidebar">
      <div class="sidebar-logo">
        <svg width="32" height="32" viewBox="0 0 100 100" fill="none">
          <path d="M24 46 L50 78 L76 46" stroke="url(#lg2)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M32 30 H68M50 30 V56" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
          <defs><linearGradient id="lg2" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#00f0ff"/><stop offset="100%" stop-color="#6366f1"/>
          </linearGradient></defs>
        </svg>
        <span class="sidebar-brand">TechVibe<br/><small>Admin Panel</small></span>
      </div>

      <nav class="sidebar-nav">
        ${navItem("dashboard","⬡","Dashboard")}
        ${navItem("contacts","✉","Mesajlar","contacts")}
        ${navItem("chats","🤖","AI Söhbətlər","chats")}
        ${navItem("translations","✎","Mətnlər & Dil")}
        ${navItem("visitors","👁","Ziyarətçilər")}
        ${navItem("security","🛡","Kibertəhlükəsizlik","security")}
        ${navItem("logs","📋","Server Logları")}
        ${navItem("health","💚","Server Sağlamlığı")}
      </nav>

      <div class="sidebar-footer">
        <div class="ws-status">
          <span class="ws-dot ws-off" id="ws-dot"></span>
          <span id="ws-txt">OFFLINE</span>
        </div>
        <button class="btn-logout" id="logout-btn">Çıxış</button>
      </div>
    </aside>

    <!-- Main content -->
    <main class="main" id="main-content">
      <div class="loading-full">Yüklənir...</div>
    </main>
  </div>
  <div id="toasts"></div>
  <div id="modal-overlay" class="modal-overlay hidden"></div>`;

  // Nav click handlers
  document.querySelectorAll("[data-page]").forEach(el => {
    el.addEventListener("click", () => navigate((el as HTMLElement).dataset.page!));
  });

  document.getElementById("logout-btn")!.addEventListener("click", async () => {
    await api("/api/auth/logout", { method: "POST" });
    location.reload();
  });

  connectWS();
  navigate("dashboard");
}

function navItem(page: string, icon: string, label: string, badge?: string) {
  return `<button class="nav-item" data-page="${page}">
    <span class="nav-icon">${icon}</span>
    <span class="nav-label">${label}</span>
    ${badge ? `<span class="nav-badge hidden" data-badge="${badge}">0</span>` : ""}
  </button>`;
}

function navigate(page: string) {
  currentPage = page;
  document.querySelectorAll(".nav-item").forEach(el => {
    el.classList.toggle("active", (el as HTMLElement).dataset.page === page);
  });
  switch(page) {
    case "dashboard":    refreshDashboard(); break;
    case "contacts":     loadContacts(); break;
    case "chats":        loadChats(); break;
    case "translations": loadTranslations(); break;
    case "visitors":     loadVisitors(); break;
    case "security":     loadSecurity(); break;
    case "logs":         loadLogs(); break;
    case "health":       loadHealth(); break;
  }
}

function setMain(html: string) {
  document.getElementById("main-content")!.innerHTML = html;
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
async function refreshDashboard() {
  dashData = await api<DashData>("/api/dashboard");
  if (!dashData) return;
  const d = dashData;
  setMain(`
  <div class="page-header">
    <h1>Dashboard</h1>
    <span class="page-time">${fmt(d.time)}</span>
  </div>

  <div class="stats-grid">
    ${statCard("✉","Mesajlar",d.contacts.total,`${d.contacts.unread} oxunmamış`,"cyan")}
    ${statCard("🤖","AI Söhbətlər",d.chats.total,"Bu günə qədər","violet")}
    ${statCard("👁","Ziyarətçilər",d.visitors.total,"Ümumi","emerald")}
    ${statCard("🛡","Hücum",d.security.high,"Yüksək prioritet","red")}
  </div>

  <div class="dash-grid">
    <div class="card">
      <h3 class="card-title">⚙ Server Vəziyyəti</h3>
      <div class="kv-list">
        <div class="kv"><span>Uptime</span><span class="val-cyan">${fmtU(d.uptime)}</span></div>
        <div class="kv"><span>Heap İstifadə</span><span>${fmtB(d.memory.heapUsed)} / ${fmtB(d.memory.heapTotal)}</span></div>
        <div class="kv"><span>RSS</span><span>${fmtB(d.memory.rss)}</span></div>
        <div class="kv"><span>Status</span><span class="val-green">✓ Aktiv</span></div>
      </div>
    </div>

    <div class="card">
      <h3 class="card-title">🛡 Son Təhlükəsizlik Hadisələri</h3>
      ${d.security.events.length === 0 ? '<p class="empty">Hadisə yoxdur</p>' :
        d.security.events.map(ev => `
        <div class="sec-row">
          <span class="sec-badge" style="color:${severityColor(ev.severity)}">${ev.type}</span>
          <span class="sec-detail">${esc(ev.detail)}</span>
          <span class="sec-time">${fmt(ev.timestamp)}</span>
        </div>`).join("")}
    </div>

    <div class="card">
      <h3 class="card-title">👁 Son Ziyarətçilər</h3>
      ${d.visitors.recent.slice(0,6).map(v => `
      <div class="visitor-row">
        <span class="v-path">${esc(v.path)}</span>
        <span class="v-lang">${v.lang}</span>
        <span class="v-time">${fmt(v.timestamp)}</span>
      </div>`).join("") || '<p class="empty">Ziyarətçi yoxdur</p>'}
    </div>
  </div>`);
}

function statCard(icon:string, label:string, val:number, sub:string, color:string) {
  return `<div class="stat-card stat-${color}">
    <div class="stat-icon">${icon}</div>
    <div class="stat-body">
      <div class="stat-val">${val}</div>
      <div class="stat-label">${label}</div>
      <div class="stat-sub">${sub}</div>
    </div>
  </div>`;
}

// ─── CONTACTS ────────────────────────────────────────────────────────────────
async function loadContacts() {
  const data = await api<Contact[]>("/api/contacts");
  if (data) contacts = data;
  renderContactsPage();
}

function renderContactsPage() {
  setMain(`
  <div class="page-header">
    <h1>✉ Müştəri Mesajları</h1>
    <span>${contacts.filter(c=>!c.read).length} oxunmamış</span>
  </div>
  <div class="contact-list">
    ${contacts.length === 0 ? '<div class="empty-state">Hələ mesaj yoxdur</div>' :
      contacts.map(c => `
      <div class="contact-card ${c.read?'':'unread'}" data-id="${c.id}">
        <div class="contact-top">
          <div>
            <span class="contact-name">${esc(c.name)}</span>
            ${c.starred ? '<span class="star">★</span>' : ''}
            ${!c.read ? '<span class="unread-dot"></span>' : ''}
          </div>
          <span class="contact-time">${fmt(c.timestamp)}</span>
        </div>
        <div class="contact-email">${esc(c.email)}</div>
        <div class="contact-msg">${esc(c.message)}</div>
        <div class="contact-actions">
          <button class="btn-sm" onclick="markContact('${c.id}', ${!c.read})">${c.read?'Oxunmamış işarələ':'Oxundu işarələ'}</button>
          <button class="btn-sm btn-star" onclick="starContact('${c.id}', ${!c.starred})">${c.starred?'★ Seçilmiş':'☆ Seç'}</button>
          <button class="btn-sm btn-danger" onclick="deleteContact('${c.id}')">Sil</button>
        </div>
      </div>`).join("")}
  </div>`);
}

(window as any).markContact = async (id: string, read: boolean) => {
  await api(`/api/contacts/${id}`, { method: "PATCH", body: JSON.stringify({ read }) });
  const c = contacts.find(x=>x.id===id); if(c) c.read = read;
  updateBadge("contacts", contacts.filter(c=>!c.read).length);
  renderContactsPage();
};
(window as any).starContact = async (id: string, starred: boolean) => {
  await api(`/api/contacts/${id}`, { method: "PATCH", body: JSON.stringify({ starred }) });
  const c = contacts.find(x=>x.id===id); if(c) c.starred = starred;
  renderContactsPage();
};
(window as any).deleteContact = async (id: string) => {
  if (!confirm("Bu mesajı silmək istəyirsiniz?")) return;
  await api(`/api/contacts/${id}`, { method: "DELETE" });
  contacts = contacts.filter(x=>x.id!==id);
  updateBadge("contacts", contacts.filter(c=>!c.read).length);
  renderContactsPage();
};

// ─── CHAT LOGS ────────────────────────────────────────────────────────────────
async function loadChats() {
  const data = await api<ChatLog[]>("/api/chats");
  if (data) chats = data;
  renderChatsPage();
}

function renderChatsPage() {
  setMain(`
  <div class="page-header">
    <h1>🤖 AI Konsultant Söhbətləri</h1>
    <span>${chats.length} söhbət</span>
  </div>
  <div class="chat-grid">
    <div class="chat-list-panel">
      ${chats.length === 0 ? '<div class="empty-state">Söhbət yoxdur</div>' :
        chats.map(c => `
        <div class="chat-item ${activeChat?.id===c.id?'active':''}" onclick="openChat('${c.id}')">
          <div class="chat-item-top">
            <span class="chat-lang lang-${c.lang}">${c.lang}</span>
            <span class="chat-time">${fmt(c.timestamp)}</span>
          </div>
          <div class="chat-ip">${c.ip}</div>
          <div class="chat-preview">${c.messages.length} mesaj</div>
        </div>`).join("")}
    </div>
    <div class="chat-detail-panel" id="chat-detail">
      <div class="empty-state">Söhbəti seçin</div>
    </div>
  </div>`);
  if (activeChat) openChatDetail(activeChat);
}

(window as any).openChat = (id: string) => {
  activeChat = chats.find(c=>c.id===id) ?? null;
  renderChatsPage();
};

function openChatDetail(c: ChatLog) {
  const panel = document.getElementById("chat-detail");
  if (!panel) return;
  panel.innerHTML = `
  <div class="chat-detail-header">
    <div><span class="chat-lang lang-${c.lang}">${c.lang}</span> · ${c.ip} · ${fmt(c.timestamp)}</div>
    <button class="btn-sm btn-danger" onclick="deleteChat('${c.id}')">Sil</button>
  </div>
  <div class="chat-messages">
    ${c.messages.map(m => `
    <div class="msg msg-${m.role}">
      <span class="msg-role">${m.role === "user" ? "👤 İstifadəçi" : "🤖 AI"}</span>
      <div class="msg-text">${esc(m.content)}</div>
    </div>`).join("")}
  </div>`;
}

(window as any).deleteChat = async (id: string) => {
  if (!confirm("Bu söhbəti silmək istəyirsiniz?")) return;
  await api(`/api/chats/${id}`, { method: "DELETE" });
  chats = chats.filter(x=>x.id!==id);
  activeChat = null;
  renderChatsPage();
};

// ─── TRANSLATIONS EDITOR ─────────────────────────────────────────────────────
async function loadTranslations() {
  const data = await api<{content:string}>("/api/site/translations");
  translationContent = data?.content ?? "";
  setMain(`
  <div class="page-header">
    <h1>✎ Sayt Mətnləri (data.ts)</h1>
    <div class="header-actions">
      <button class="btn-primary" onclick="saveTranslations()">💾 Saxla</button>
      <button class="btn-secondary" onclick="loadTranslations()">↺ Yenilə</button>
    </div>
  </div>
  <div class="editor-wrap">
    <div class="editor-info">
      ⚠️ Bu fayl birbaşa saytın <code>src/data.ts</code> faylıdır. Dəyişiklik etdikdən sonra saytı yenidən başladın (<code>npm run dev</code>).
    </div>
    <textarea class="code-editor" id="trans-editor" spellcheck="false">${esc(translationContent)}</textarea>
  </div>`);
}

(window as any).saveTranslations = async () => {
  const content = (document.getElementById("trans-editor") as HTMLTextAreaElement).value;
  const r = await api<{ok:boolean}>("/api/site/translations", {
    method: "POST", body: JSON.stringify({ content })
  });
  if (r?.ok) showToast("✓ data.ts uğurla saxlanıldı!", "success");
  else showToast("❌ Xəta baş verdi", "danger");
};

// ─── VISITORS ─────────────────────────────────────────────────────────────────
async function loadVisitors() {
  const data = await api<{total:number;recent:Visitor[]}>("/api/visitors");
  if (data) { visitors = data.recent; }
  setMain(`
  <div class="page-header">
    <h1>👁 Ziyarətçi Statistikası</h1>
    <span class="big-num">${data?.total ?? 0} ümumi ziyarət</span>
  </div>
  <div class="card">
    <h3 class="card-title">Son Ziyarətçilər</h3>
    <table class="data-table">
      <thead><tr><th>Yol</th><th>Dil</th><th>IP</th><th>Vaxt</th></tr></thead>
      <tbody>
        ${visitors.map(v=>`
        <tr>
          <td><code>${esc(v.path)}</code></td>
          <td>${v.lang}</td>
          <td class="mono">${v.ip.slice(0,20)}</td>
          <td>${fmt(v.timestamp)}</td>
        </tr>`).join("") || '<tr><td colspan="4" class="empty">Ziyarətçi yoxdur</td></tr>'}
      </tbody>
    </table>
  </div>`);
}

// ─── SECURITY ────────────────────────────────────────────────────────────────
async function loadSecurity() {
  const data = await api<SecEvent[]>("/api/security");
  if (data) secEvents = data;
  renderSecurityPage();
}

function renderSecurityPage() {
  setMain(`
  <div class="page-header">
    <h1>🛡 Kibertəhlükəsizlik</h1>
    <button class="btn-secondary" onclick="clearSecurity()">🗑 Hamısını Sil</button>
  </div>
  <div class="card">
    <div class="sec-legend">
      <span style="color:#ff4455">● Yüksək</span>
      <span style="color:#ffb340">● Orta</span>
      <span style="color:#40c4ff">● Aşağı</span>
    </div>
    <table class="data-table">
      <thead><tr><th>Növ</th><th>IP</th><th>Detal</th><th>Vaxt</th></tr></thead>
      <tbody>
        ${secEvents.map(ev=>`
        <tr>
          <td><span class="sec-badge" style="color:${severityColor(ev.severity)}">${ev.type}</span></td>
          <td class="mono">${ev.ip.slice(0,20)}</td>
          <td>${esc(ev.detail)}</td>
          <td>${fmt(ev.timestamp)}</td>
        </tr>`).join("") || '<tr><td colspan="4" class="empty">Hadisə yoxdur</td></tr>'}
      </tbody>
    </table>
  </div>`);
}

(window as any).clearSecurity = async () => {
  if (!confirm("Bütün təhlükəsizlik qeydlərini silmək istəyirsiniz?")) return;
  await api("/api/security", { method: "DELETE" });
  secEvents = [];
  renderSecurityPage();
  showToast("Qeydlər silindi", "success");
};

// ─── LOGS ────────────────────────────────────────────────────────────────────
async function loadLogs() {
  const data = await api<{lines:string[]}>("/api/logs");
  logsLines = data?.lines ?? [];
  setMain(`
  <div class="page-header">
    <h1>📋 Server Logları</h1>
    <button class="btn-secondary" onclick="loadLogs()">↺ Yenilə</button>
  </div>
  <div class="card">
    <div class="log-box">
      ${logsLines.map(l => `<div class="log-line ${l.includes("ERROR")||l.includes("FAIL")?"log-err":l.includes("LOGIN OK")?"log-ok":""}">${esc(l)}</div>`).join("") || '<div class="empty">Log yoxdur</div>'}
    </div>
  </div>`);
}

// ─── HEALTH ──────────────────────────────────────────────────────────────────
async function loadHealth() {
  const data = await api<any>("/api/health");
  if (!data) return;
  setMain(`
  <div class="page-header">
    <h1>💚 Server Sağlamlığı</h1>
    <button class="btn-secondary" onclick="loadHealth()">↺ Yenilə</button>
  </div>
  <div class="stats-grid">
    ${statCard("⏱","Uptime",Math.floor(data.uptime/3600),"Saat","cyan")}
    ${statCard("🧠","Heap",Math.round(data.memory.heapUsed/1024/1024),"MB istifadə","violet")}
    ${statCard("💾","RSS",Math.round(data.memory.rss/1024/1024),"MB ümumi","emerald")}
    ${statCard("✓","Status",1,"Aktiv","green")}
  </div>
  <div class="card">
    <h3 class="card-title">Sistem Məlumatları</h3>
    <div class="kv-list">
      <div class="kv"><span>Node.js</span><span class="mono">${data.node}</span></div>
      <div class="kv"><span>Server Vaxtı</span><span>${fmt(data.time)}</span></div>
      <div class="kv"><span>Sayt Yolu</span><span class="mono" style="font-size:12px">${esc(data.site)}</span></div>
      <div class="kv"><span>Heap Cəmi</span><span>${fmtB(data.memory.heapTotal)}</span></div>
    </div>
  </div>`);
}

// ─── INIT ────────────────────────────────────────────────────────────────────
async function init() {
  const me = await api<{username:string}>("/api/auth/me");
  if (me?.username) renderApp();
  else renderLogin();
}

init();
