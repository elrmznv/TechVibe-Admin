import express, { Request, Response, NextFunction } from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { WebSocketServer, WebSocket } from "ws";
import { createServer } from "http";
import { readFileSync, writeFileSync, existsSync, appendFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import crypto from "crypto";
import chokidar from "chokidar";

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const MAIN_SITE = resolve(__dirname, process.env.SITE_PATH ?? "../techvibe-hardened");

// ─── Config ──────────────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT ?? process.env.ADMIN_PORT ?? "4000", 10);
const HOST = "0.0.0.0";
const JWT_SECRET  = process.env.ADMIN_JWT_SECRET ?? crypto.randomBytes(32).toString("hex");
const ADMIN_USER  = process.env.ADMIN_USERNAME ?? "admin";
const ADMIN_HASH  = process.env.ADMIN_PASSWORD_HASH ?? bcrypt.hashSync("changeme123", 10);
const TOKEN_TTL   = "8h";
const COOKIE_NAME = "tv_admin_token";

// ─── In-memory stores (replace with DB for scale) ────────────────────────────
interface ContactMessage {
  id: string; name: string; email: string;
  message: string; timestamp: string; read: boolean; starred: boolean;
}
interface ChatLog {
  id: string; sessionId: string; ip: string;
  messages: { role: string; content: string }[];
  timestamp: string; lang: string;
}
interface SecurityEvent {
  id: string; type: string; ip: string;
  detail: string; timestamp: string; severity: "low"|"medium"|"high";
}
interface Visitor {
  id: string; ip: string; path: string;
  timestamp: string; userAgent: string; lang: string;
}

const contacts: ContactMessage[] = [];
const chatLogs: ChatLog[] = [];
const securityEvents: SecurityEvent[] = [];
const visitors: Visitor[] = [];
let visitorCount = 0;

// ─── Helpers ─────────────────────────────────────────────────────────────────
const log = (msg: string) => {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  try {
    appendFileSync(resolve(__dirname, "admin.log"), line + "\n");
  } catch {}
};

function addSecEvent(type: string, ip: string, detail: string, severity: "low"|"medium"|"high" = "medium") {
  const ev: SecurityEvent = {
    id: crypto.randomUUID(), type, ip, detail, severity,
    timestamp: new Date().toISOString()
  };
  securityEvents.unshift(ev);
  if (securityEvents.length > 500) securityEvents.splice(500);
  broadcast({ type: "security_event", data: ev });
}

function addVisitor(req: Request) {
  visitorCount++;
  const v: Visitor = {
    id: crypto.randomUUID(),
    ip: (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ?? req.socket.remoteAddress ?? "unknown",
    path: req.path,
    timestamp: new Date().toISOString(),
    userAgent: req.headers["user-agent"] ?? "",
    lang: (req.headers["accept-language"] ?? "").slice(0, 5)
  };
  visitors.unshift(v);
  if (visitors.length > 200) visitors.splice(200);
  broadcast({ type: "visitor", data: { ...v, total: visitorCount } });
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
function signToken(username: string): string {
  return jwt.sign({ sub: username, iat: Math.floor(Date.now()/1000) }, JWT_SECRET, { expiresIn: TOKEN_TTL });
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) { res.status(401).json({ error: "Unauthorized" }); return; }
  try {
    (req as any).admin = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.clearCookie(COOKIE_NAME);
    res.status(401).json({ error: "Session expired" });
  }
}

// ─── WebSocket broadcast ──────────────────────────────────────────────────────
const clients = new Set<WebSocket>();
function broadcast(data: object) {
  const msg = JSON.stringify(data);
  for (const ws of clients) {
    if (ws.readyState === WebSocket.OPEN) ws.send(msg);
  }
}

// ─── File helpers ─────────────────────────────────────────────────────────────
function readSiteFile(rel: string): string | null {
  try { return readFileSync(resolve(MAIN_SITE, rel), "utf8"); } catch { return null; }
}
function writeSiteFile(rel: string, content: string): boolean {
  try { writeFileSync(resolve(MAIN_SITE, rel), content, "utf8"); return true; } catch { return false; }
}

// ─── Express app ─────────────────────────────────────────────────────────────
const app = express();
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));

// Security headers
app.use((_req, res, next) => {
  res.removeHeader("X-Powered-By");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  next();
});

// ── POST /api/auth/login ──────────────────────────────────────────────────────
app.post("/api/auth/login", (req: Request, res: Response) => {
  const { username, password } = req.body ?? {};
  const ip = req.socket.remoteAddress ?? "?";

  if (!username || !password || typeof username !== "string" || typeof password !== "string") {
    addSecEvent("BAD_LOGIN", ip, "Malformed login attempt", "medium");
    res.status(400).json({ error: "Invalid credentials" }); return;
  }

  const userMatch = username === ADMIN_USER;
  const passMatch = bcrypt.compareSync(password, ADMIN_HASH);

  if (!userMatch || !passMatch) {
    addSecEvent("FAILED_LOGIN", ip, `Failed login for user: ${username}`, "high");
    log(`FAILED LOGIN from ${ip} user=${username}`);
    res.status(401).json({ error: "Invalid credentials" }); return;
  }

  const token = signToken(username);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true, sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: 8 * 60 * 60 * 1000
  });
  log(`LOGIN OK from ${ip}`);
  res.json({ ok: true, username });
});

// ── POST /api/auth/logout ─────────────────────────────────────────────────────
app.post("/api/auth/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ ok: true });
});

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({ username: (req as any).admin.sub });
});

// ── All /api/* routes below require auth ──────────────────────────────────────
app.use("/api", requireAuth);

// ── GET /api/dashboard ───────────────────────────────────────────────────────
app.get("/api/dashboard", (_req, res) => {
  res.json({
    contacts: { total: contacts.length, unread: contacts.filter(c => !c.read).length },
    chats: { total: chatLogs.length },
    visitors: { total: visitorCount, recent: visitors.slice(0, 10) },
    security: { events: securityEvents.slice(0, 5), high: securityEvents.filter(e => e.severity === "high").length },
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    time: new Date().toISOString()
  });
});

// ── CONTACTS ─────────────────────────────────────────────────────────────────
app.get("/api/contacts", (_req, res) => res.json(contacts));

app.patch("/api/contacts/:id", (req, res) => {
  const c = contacts.find(x => x.id === req.params.id);
  if (!c) { res.status(404).json({ error: "Not found" }); return; }
  if (typeof req.body.read === "boolean")    c.read = req.body.read;
  if (typeof req.body.starred === "boolean") c.starred = req.body.starred;
  res.json(c);
});

app.delete("/api/contacts/:id", (req, res) => {
  const idx = contacts.findIndex(x => x.id === req.params.id);
  if (idx === -1) { res.status(404).json({ error: "Not found" }); return; }
  contacts.splice(idx, 1);
  res.json({ ok: true });
});

// ── CHAT LOGS ────────────────────────────────────────────────────────────────
app.get("/api/chats", (_req, res) => res.json(chatLogs));
app.delete("/api/chats/:id", (req, res) => {
  const idx = chatLogs.findIndex(x => x.id === req.params.id);
  if (idx === -1) { res.status(404).json({ error: "Not found" }); return; }
  chatLogs.splice(idx, 1);
  res.json({ ok: true });
});

// ── SECURITY ──────────────────────────────────────────────────────────────────
app.get("/api/security", (_req, res) => res.json(securityEvents));
app.delete("/api/security", (_req, res) => {
  securityEvents.splice(0);
  res.json({ ok: true });
});

// ── VISITORS ─────────────────────────────────────────────────────────────────
app.get("/api/visitors", (_req, res) => res.json({ total: visitorCount, recent: visitors }));

// ── SERVER HEALTH ─────────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    time: new Date().toISOString(),
    node: process.version,
    site: MAIN_SITE
  });
});

// ── LOGS ─────────────────────────────────────────────────────────────────────
app.get("/api/logs", (_req, res) => {
  try {
    const logPath = resolve(__dirname, "admin.log");
    if (!existsSync(logPath)) { res.json({ lines: [] }); return; }
    const lines = readFileSync(logPath, "utf8").trim().split("\n").slice(-200).reverse();
    res.json({ lines });
  } catch { res.json({ lines: [] }); }
});

// ── SITE FILES — translations (data.ts) ──────────────────────────────────────
app.get("/api/site/translations", (_req, res) => {
  const content = readSiteFile("src/data.ts");
  if (!content) { res.status(404).json({ error: "data.ts not found. Check SITE_PATH in .env" }); return; }
  res.json({ content });
});

app.post("/api/site/translations", (req, res) => {
  const { content } = req.body;
  if (typeof content !== "string" || !content.includes("TRANSLATIONS")) {
    res.status(400).json({ error: "Invalid content" }); return;
  }
  const ok = writeSiteFile("src/data.ts", content);
  if (ok) {
    log(`data.ts updated by admin`);
    broadcast({ type: "file_updated", file: "data.ts" });
  }
  res.json({ ok });
});

// ── SITE FILES — services extract ────────────────────────────────────────────
app.get("/api/site/services-raw", (_req, res) => {
  const content = readSiteFile("src/data.ts");
  if (!content) { res.status(404).json({ error: "data.ts not found" }); return; }
  // Extract SERVICES array text
  const match = content.match(/export const SERVICES[\s\S]*?(?=\nexport const TRANSLATIONS)/);
  res.json({ raw: match?.[0] ?? content });
});

// ─── HTTP + WebSocket server ──────────────────────────────────────────────────
const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer });

wss.on("connection", (ws, req) => {
  // Verify JWT from cookie header
  const cookieHeader = req.headers.cookie ?? "";
  const tokenMatch = cookieHeader.match(new RegExp(`${COOKIE_NAME}=([^;]+)`));
  if (!tokenMatch) { ws.close(1008, "Unauthorized"); return; }
  try {
    jwt.verify(tokenMatch[1], JWT_SECRET);
  } catch {
    ws.close(1008, "Invalid token"); return;
  }
  clients.add(ws);
  ws.send(JSON.stringify({ type: "connected", time: new Date().toISOString() }));
  ws.on("close", () => clients.delete(ws));
});

// ─── Watch main site data.ts for changes ─────────────────────────────────────
const watchPath = resolve(MAIN_SITE, "src/data.ts");
if (existsSync(watchPath)) {
  chokidar.watch(watchPath, { ignoreInitial: true }).on("change", () => {
    broadcast({ type: "site_file_changed", file: "data.ts" });
  });
}

// ─── Public API for main site to push events ─────────────────────────────────
// These routes do NOT require admin auth — called from main site server internally
const internalKey = process.env.INTERNAL_API_KEY ?? crypto.randomBytes(16).toString("hex");

function requireInternal(req: Request, res: Response, next: NextFunction) {
  if (req.headers["x-internal-key"] !== internalKey) {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  next();
}

app.post("/internal/contact", requireInternal, (req, res) => {
  const { name, email, message } = req.body ?? {};
  const c: ContactMessage = {
    id: crypto.randomUUID(), name: name ?? "", email: email ?? "",
    message: message ?? "", timestamp: new Date().toISOString(),
    read: false, starred: false
  };
  contacts.unshift(c);
  if (contacts.length > 1000) contacts.splice(1000);
  broadcast({ type: "new_contact", data: c });
  log(`New contact from ${email}`);
  res.json({ ok: true });
});

app.post("/internal/chat", requireInternal, (req, res) => {
  const { sessionId, ip, messages, lang } = req.body ?? {};
  const existing = chatLogs.find(c => c.sessionId === sessionId);
  if (existing) {
    existing.messages = messages;
  } else {
    const cl: ChatLog = {
      id: crypto.randomUUID(), sessionId: sessionId ?? "", ip: ip ?? "",
      messages: messages ?? [], timestamp: new Date().toISOString(),
      lang: lang ?? "AZ"
    };
    chatLogs.unshift(cl);
    if (chatLogs.length > 500) chatLogs.splice(500);
    broadcast({ type: "new_chat", data: cl });
  }
  res.json({ ok: true });
});

app.post("/internal/visitor", requireInternal, (req, res) => {
  addVisitor(req);
  res.json({ ok: true });
});

app.post("/internal/security", requireInternal, (req, res) => {
  const { type, ip, detail, severity } = req.body ?? {};
  addSecEvent(type ?? "UNKNOWN", ip ?? "?", detail ?? "", severity ?? "medium");
  res.json({ ok: true });
});

// ─── Serve admin frontend (built) or fallback ────────────────────────────────
app.use(express.static(resolve(__dirname, "public")));
app.get("*", (_req, res) => {
  const idx = resolve(__dirname, "public/index.html");
  if (existsSync(idx)) res.sendFile(idx);
  else res.send(`
    <html><body style="background:#0a0a0f;color:#00f0ff;font-family:monospace;padding:2rem">
    <h2>TechVibe Admin API is running ✓</h2>
    <p>Port: ${PORT} | Internal key logged to console on first run.</p>
    <p>Build the frontend: <code>npm run build</code></p>
    </body></html>
  `);
});

httpServer.listen(PORT, HOST, () => {
  log(`TechVibe Admin running → http://127.0.0.1:${PORT}`);
  log(`INTERNAL_API_KEY=${internalKey}`);
  console.log(`\n[TechVibe Admin] 🔒 http://127.0.0.1:${PORT}`);
  console.log(`[TechVibe Admin] Internal key: ${internalKey}`);
  console.log(`[TechVibe Admin] SITE_PATH: ${MAIN_SITE}\n`);
});
