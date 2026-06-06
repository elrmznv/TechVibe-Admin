(function(){const a=document.createElement("link").relList;if(a&&a.supports&&a.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))e(i);new MutationObserver(i=>{for(const l of i)if(l.type==="childList")for(const x of l.addedNodes)x.tagName==="LINK"&&x.rel==="modulepreload"&&e(x)}).observe(document,{childList:!0,subtree:!0});function s(i){const l={};return i.integrity&&(l.integrity=i.integrity),i.referrerPolicy&&(l.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?l.credentials="include":i.crossOrigin==="anonymous"?l.credentials="omit":l.credentials="same-origin",l}function e(i){if(i.ep)return;i.ep=!0;const l=s(i);fetch(i.href,l)}})();let f="dashboard",$=null,k=0,d=[],c=[],g=[],E=[],L=null,M="",C=[],h=null;async function n(t,a){try{const s=await fetch(t,{credentials:"include",...a,headers:{"Content-Type":"application/json",...(a==null?void 0:a.headers)??{}}});if(s.status===401)return H(),null;if(!s.ok)throw new Error(`HTTP ${s.status}`);return s.json()}catch(s){return console.error(t,s),null}}function O(){const t=location.protocol==="https:"?"wss":"ws";$=new WebSocket(`${t}://${location.host}`),$.onopen=()=>{k=0,I(!0)},$.onclose=()=>{I(!1),k<10&&setTimeout(()=>{k++,O()},2e3*k+1e3)},$.onmessage=a=>{try{const s=JSON.parse(a.data);D(s)}catch{}}}function D(t){switch(t.type){case"new_contact":d.unshift(t.data),y("contacts",d.filter(a=>!a.read).length),f==="contacts"&&b(),m(`📬 Yeni mesaj: ${t.data.name}`,"info");break;case"new_chat":c.unshift(t.data),y("chats",c.length),f==="chats"&&S(),m(`💬 Yeni söhbət: ${t.data.lang}`,"info");break;case"security_event":g.unshift(t.data),y("security",g.filter(a=>a.severity==="high").length),f==="security"&&T(),t.data.severity==="high"&&m(`🚨 Təhlükəsizlik: ${t.data.type}`,"danger");break;case"visitor":E.unshift(t.data),f==="dashboard"&&A();break;case"file_updated":m(`📝 ${t.file} yeniləndi`,"success");break}}function I(t){const a=document.getElementById("ws-dot"),s=document.getElementById("ws-txt");!a||!s||(a.className=`ws-dot ${t?"ws-on":"ws-off"}`,s.textContent=t?"LIVE":"OFFLINE")}function y(t,a){const s=document.querySelector(`[data-badge="${t}"]`);s&&(a>0?(s.textContent=String(a),s.classList.remove("hidden")):s.classList.add("hidden"))}function m(t,a="info"){const s=document.getElementById("toasts");if(!s)return;const e=document.createElement("div");e.className=`toast toast-${a}`,e.textContent=t,s.appendChild(e),setTimeout(()=>e.classList.add("show"),10),setTimeout(()=>{e.classList.remove("show"),setTimeout(()=>e.remove(),300)},3500)}const r=t=>new Date(t).toLocaleString("az-AZ"),w=t=>(t/1024/1024).toFixed(1)+"MB",N=t=>{const a=Math.floor(t/3600),s=Math.floor(t%3600/60);return`${a}s ${s}d`},o=t=>t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"),j=t=>t==="high"?"#ff4455":t==="medium"?"#ffb340":"#40c4ff";function H(){document.body.innerHTML=`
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
  </div>`,document.getElementById("login-form").addEventListener("submit",async t=>{t.preventDefault();const a=document.getElementById("l-user").value,s=document.getElementById("l-pass").value,e=document.getElementById("l-err");e.classList.add("hidden");const i=await n("/api/auth/login",{method:"POST",body:JSON.stringify({username:a,password:s})});i!=null&&i.ok?P():(e.textContent="İstifadəçi adı və ya şifrə yanlışdır.",e.classList.remove("hidden"))})}function P(){document.body.innerHTML=`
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
        ${p("dashboard","⬡","Dashboard")}
        ${p("contacts","✉","Mesajlar","contacts")}
        ${p("chats","🤖","AI Söhbətlər","chats")}
        ${p("translations","✎","Mətnlər & Dil")}
        ${p("visitors","👁","Ziyarətçilər")}
        ${p("security","🛡","Kibertəhlükəsizlik","security")}
        ${p("logs","📋","Server Logları")}
        ${p("health","💚","Server Sağlamlığı")}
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
  <div id="modal-overlay" class="modal-overlay hidden"></div>`,document.querySelectorAll("[data-page]").forEach(t=>{t.addEventListener("click",()=>B(t.dataset.page))}),document.getElementById("logout-btn").addEventListener("click",async()=>{await n("/api/auth/logout",{method:"POST"}),location.reload()}),O(),B("dashboard")}function p(t,a,s,e){return`<button class="nav-item" data-page="${t}">
    <span class="nav-icon">${a}</span>
    <span class="nav-label">${s}</span>
    ${e?`<span class="nav-badge hidden" data-badge="${e}">0</span>`:""}
  </button>`}function B(t){switch(f=t,document.querySelectorAll(".nav-item").forEach(a=>{a.classList.toggle("active",a.dataset.page===t)}),t){case"dashboard":A();break;case"contacts":z();break;case"chats":V();break;case"translations":Z();break;case"visitors":F();break;case"security":q();break;case"logs":R();break;case"health":G();break}}function v(t){document.getElementById("main-content").innerHTML=t}async function A(){if(L=await n("/api/dashboard"),!L)return;const t=L;v(`
  <div class="page-header">
    <h1>Dashboard</h1>
    <span class="page-time">${r(t.time)}</span>
  </div>

  <div class="stats-grid">
    ${u("✉","Mesajlar",t.contacts.total,`${t.contacts.unread} oxunmamış`,"cyan")}
    ${u("🤖","AI Söhbətlər",t.chats.total,"Bu günə qədər","violet")}
    ${u("👁","Ziyarətçilər",t.visitors.total,"Ümumi","emerald")}
    ${u("🛡","Hücum",t.security.high,"Yüksək prioritet","red")}
  </div>

  <div class="dash-grid">
    <div class="card">
      <h3 class="card-title">⚙ Server Vəziyyəti</h3>
      <div class="kv-list">
        <div class="kv"><span>Uptime</span><span class="val-cyan">${N(t.uptime)}</span></div>
        <div class="kv"><span>Heap İstifadə</span><span>${w(t.memory.heapUsed)} / ${w(t.memory.heapTotal)}</span></div>
        <div class="kv"><span>RSS</span><span>${w(t.memory.rss)}</span></div>
        <div class="kv"><span>Status</span><span class="val-green">✓ Aktiv</span></div>
      </div>
    </div>

    <div class="card">
      <h3 class="card-title">🛡 Son Təhlükəsizlik Hadisələri</h3>
      ${t.security.events.length===0?'<p class="empty">Hadisə yoxdur</p>':t.security.events.map(a=>`
        <div class="sec-row">
          <span class="sec-badge" style="color:${j(a.severity)}">${a.type}</span>
          <span class="sec-detail">${o(a.detail)}</span>
          <span class="sec-time">${r(a.timestamp)}</span>
        </div>`).join("")}
    </div>

    <div class="card">
      <h3 class="card-title">👁 Son Ziyarətçilər</h3>
      ${t.visitors.recent.slice(0,6).map(a=>`
      <div class="visitor-row">
        <span class="v-path">${o(a.path)}</span>
        <span class="v-lang">${a.lang}</span>
        <span class="v-time">${r(a.timestamp)}</span>
      </div>`).join("")||'<p class="empty">Ziyarətçi yoxdur</p>'}
    </div>
  </div>`)}function u(t,a,s,e,i){return`<div class="stat-card stat-${i}">
    <div class="stat-icon">${t}</div>
    <div class="stat-body">
      <div class="stat-val">${s}</div>
      <div class="stat-label">${a}</div>
      <div class="stat-sub">${e}</div>
    </div>
  </div>`}async function z(){const t=await n("/api/contacts");t&&(d=t),b()}function b(){v(`
  <div class="page-header">
    <h1>✉ Müştəri Mesajları</h1>
    <span>${d.filter(t=>!t.read).length} oxunmamış</span>
  </div>
  <div class="contact-list">
    ${d.length===0?'<div class="empty-state">Hələ mesaj yoxdur</div>':d.map(t=>`
      <div class="contact-card ${t.read?"":"unread"}" data-id="${t.id}">
        <div class="contact-top">
          <div>
            <span class="contact-name">${o(t.name)}</span>
            ${t.starred?'<span class="star">★</span>':""}
            ${t.read?"":'<span class="unread-dot"></span>'}
          </div>
          <span class="contact-time">${r(t.timestamp)}</span>
        </div>
        <div class="contact-email">${o(t.email)}</div>
        <div class="contact-msg">${o(t.message)}</div>
        <div class="contact-actions">
          <button class="btn-sm" onclick="markContact('${t.id}', ${!t.read})">${t.read?"Oxunmamış işarələ":"Oxundu işarələ"}</button>
          <button class="btn-sm btn-star" onclick="starContact('${t.id}', ${!t.starred})">${t.starred?"★ Seçilmiş":"☆ Seç"}</button>
          <button class="btn-sm btn-danger" onclick="deleteContact('${t.id}')">Sil</button>
        </div>
      </div>`).join("")}
  </div>`)}window.markContact=async(t,a)=>{await n(`/api/contacts/${t}`,{method:"PATCH",body:JSON.stringify({read:a})});const s=d.find(e=>e.id===t);s&&(s.read=a),y("contacts",d.filter(e=>!e.read).length),b()};window.starContact=async(t,a)=>{await n(`/api/contacts/${t}`,{method:"PATCH",body:JSON.stringify({starred:a})});const s=d.find(e=>e.id===t);s&&(s.starred=a),b()};window.deleteContact=async t=>{confirm("Bu mesajı silmək istəyirsiniz?")&&(await n(`/api/contacts/${t}`,{method:"DELETE"}),d=d.filter(a=>a.id!==t),y("contacts",d.filter(a=>!a.read).length),b())};async function V(){const t=await n("/api/chats");t&&(c=t),S()}function S(){v(`
  <div class="page-header">
    <h1>🤖 AI Konsultant Söhbətləri</h1>
    <span>${c.length} söhbət</span>
  </div>
  <div class="chat-grid">
    <div class="chat-list-panel">
      ${c.length===0?'<div class="empty-state">Söhbət yoxdur</div>':c.map(t=>`
        <div class="chat-item ${(h==null?void 0:h.id)===t.id?"active":""}" onclick="openChat('${t.id}')">
          <div class="chat-item-top">
            <span class="chat-lang lang-${t.lang}">${t.lang}</span>
            <span class="chat-time">${r(t.timestamp)}</span>
          </div>
          <div class="chat-ip">${t.ip}</div>
          <div class="chat-preview">${t.messages.length} mesaj</div>
        </div>`).join("")}
    </div>
    <div class="chat-detail-panel" id="chat-detail">
      <div class="empty-state">Söhbəti seçin</div>
    </div>
  </div>`),h&&Y(h)}window.openChat=t=>{h=c.find(a=>a.id===t)??null,S()};function Y(t){const a=document.getElementById("chat-detail");a&&(a.innerHTML=`
  <div class="chat-detail-header">
    <div><span class="chat-lang lang-${t.lang}">${t.lang}</span> · ${t.ip} · ${r(t.timestamp)}</div>
    <button class="btn-sm btn-danger" onclick="deleteChat('${t.id}')">Sil</button>
  </div>
  <div class="chat-messages">
    ${t.messages.map(s=>`
    <div class="msg msg-${s.role}">
      <span class="msg-role">${s.role==="user"?"👤 İstifadəçi":"🤖 AI"}</span>
      <div class="msg-text">${o(s.content)}</div>
    </div>`).join("")}
  </div>`)}window.deleteChat=async t=>{confirm("Bu söhbəti silmək istəyirsiniz?")&&(await n(`/api/chats/${t}`,{method:"DELETE"}),c=c.filter(a=>a.id!==t),h=null,S())};async function Z(){const t=await n("/api/site/translations");M=(t==null?void 0:t.content)??"",v(`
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
    <textarea class="code-editor" id="trans-editor" spellcheck="false">${o(M)}</textarea>
  </div>`)}window.saveTranslations=async()=>{const t=document.getElementById("trans-editor").value,a=await n("/api/site/translations",{method:"POST",body:JSON.stringify({content:t})});a!=null&&a.ok?m("✓ data.ts uğurla saxlanıldı!","success"):m("❌ Xəta baş verdi","danger")};async function F(){const t=await n("/api/visitors");t&&(E=t.recent),v(`
  <div class="page-header">
    <h1>👁 Ziyarətçi Statistikası</h1>
    <span class="big-num">${(t==null?void 0:t.total)??0} ümumi ziyarət</span>
  </div>
  <div class="card">
    <h3 class="card-title">Son Ziyarətçilər</h3>
    <table class="data-table">
      <thead><tr><th>Yol</th><th>Dil</th><th>IP</th><th>Vaxt</th></tr></thead>
      <tbody>
        ${E.map(a=>`
        <tr>
          <td><code>${o(a.path)}</code></td>
          <td>${a.lang}</td>
          <td class="mono">${a.ip.slice(0,20)}</td>
          <td>${r(a.timestamp)}</td>
        </tr>`).join("")||'<tr><td colspan="4" class="empty">Ziyarətçi yoxdur</td></tr>'}
      </tbody>
    </table>
  </div>`)}async function q(){const t=await n("/api/security");t&&(g=t),T()}function T(){v(`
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
        ${g.map(t=>`
        <tr>
          <td><span class="sec-badge" style="color:${j(t.severity)}">${t.type}</span></td>
          <td class="mono">${t.ip.slice(0,20)}</td>
          <td>${o(t.detail)}</td>
          <td>${r(t.timestamp)}</td>
        </tr>`).join("")||'<tr><td colspan="4" class="empty">Hadisə yoxdur</td></tr>'}
      </tbody>
    </table>
  </div>`)}window.clearSecurity=async()=>{confirm("Bütün təhlükəsizlik qeydlərini silmək istəyirsiniz?")&&(await n("/api/security",{method:"DELETE"}),g=[],T(),m("Qeydlər silindi","success"))};async function R(){const t=await n("/api/logs");C=(t==null?void 0:t.lines)??[],v(`
  <div class="page-header">
    <h1>📋 Server Logları</h1>
    <button class="btn-secondary" onclick="loadLogs()">↺ Yenilə</button>
  </div>
  <div class="card">
    <div class="log-box">
      ${C.map(a=>`<div class="log-line ${a.includes("ERROR")||a.includes("FAIL")?"log-err":a.includes("LOGIN OK")?"log-ok":""}">${o(a)}</div>`).join("")||'<div class="empty">Log yoxdur</div>'}
    </div>
  </div>`)}async function G(){const t=await n("/api/health");t&&v(`
  <div class="page-header">
    <h1>💚 Server Sağlamlığı</h1>
    <button class="btn-secondary" onclick="loadHealth()">↺ Yenilə</button>
  </div>
  <div class="stats-grid">
    ${u("⏱","Uptime",Math.floor(t.uptime/3600),"Saat","cyan")}
    ${u("🧠","Heap",Math.round(t.memory.heapUsed/1024/1024),"MB istifadə","violet")}
    ${u("💾","RSS",Math.round(t.memory.rss/1024/1024),"MB ümumi","emerald")}
    ${u("✓","Status",1,"Aktiv","green")}
  </div>
  <div class="card">
    <h3 class="card-title">Sistem Məlumatları</h3>
    <div class="kv-list">
      <div class="kv"><span>Node.js</span><span class="mono">${t.node}</span></div>
      <div class="kv"><span>Server Vaxtı</span><span>${r(t.time)}</span></div>
      <div class="kv"><span>Sayt Yolu</span><span class="mono" style="font-size:12px">${o(t.site)}</span></div>
      <div class="kv"><span>Heap Cəmi</span><span>${w(t.memory.heapTotal)}</span></div>
    </div>
  </div>`)}async function J(){const t=await n("/api/auth/me");t!=null&&t.username?P():H()}J();
