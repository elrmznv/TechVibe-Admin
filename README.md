# TechVibe Admin Panel

Tam funksional, ayrı repo kimi işləyən admin paneli.

## Quraşdırma

```bash
cd techvibe-admin
npm install
```

## .env faylı

`.env.example`-dən kopyala:

```bash
cp .env.example .env
```

Şifrə hash-i yarat:
```bash
node -e "const b=require('bcryptjs'); console.log(b.hashSync('oz_sifren',10))"
```

JWT açarı yarat:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

`.env` faylını doldur.

## İşə salma

```bash
npm run dev
```

Admin panel: **http://127.0.0.1:4000**

## Ana saytla inteqrasiya

Admin server işə başlayanda terminala `Internal key: xxxx` yazır.
Bu açarı ana saytın `.env` faylına əlavə et:

```
ADMIN_URL=http://127.0.0.1:4000
INTERNAL_API_KEY=xxxx
```

Ana saytın `server.ts`-inin aşağısına əlavə et:

```typescript
// Admin panel inteqrasiyası
const ADMIN_URL  = process.env.ADMIN_URL?.trim();
const INT_KEY    = process.env.INTERNAL_API_KEY?.trim();

async function notifyAdmin(path: string, body: object) {
  if (!ADMIN_URL || !INT_KEY) return;
  try {
    await fetch(`${ADMIN_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-internal-key": INT_KEY },
      body: JSON.stringify(body),
    });
  } catch {}
}
```

Sonra:
- Contact form göndəriləndə: `notifyAdmin("/internal/contact", { name, email, message })`
- AI söhbət bitəndə: `notifyAdmin("/internal/chat", { sessionId, ip, messages, lang })`
- Hər request-də: `notifyAdmin("/internal/visitor", { path: req.path })`
- Rate limit aşılanda: `notifyAdmin("/internal/security", { type:"RATE_LIMIT", ip, detail:"...", severity:"medium" })`

## Funksiyalar

| Səhifə | Funksiya |
|---|---|
| Dashboard | Ümumi statistika, son hadisələr, server vəziyyəti |
| Mesajlar | Kontakt formdan gələn mesajları oxu, işarələ, sil |
| AI Söhbətlər | Bütün AI konsultant söhbətlərini izlə |
| Mətnlər & Dil | `data.ts` faylını birbaşa redaktə et (AZ/EN/RU) |
| Ziyarətçilər | Real-time ziyarətçi statistikası |
| Kibertəhlükəsizlik | Hücumları, rate limit aşmalarını izlə |
| Server Logları | `admin.log` faylının son 200 sətri |
| Server Sağlamlığı | Uptime, yaddaş, Node.js məlumatları |

## Təhlükəsizlik

- Admin panel yalnız `127.0.0.1`-də dinləyir (local only)
- JWT cookie: httpOnly, sameSite=strict
- Bütün endpointlər auth tələb edir
- WebSocket da JWT ilə yoxlanır
- Daxili API `x-internal-key` ilə qorunur
