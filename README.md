# Prospectador IG 🤖

Agente que cada mañana busca clientes potenciales en Instagram para tu consultoría:
los filtra con IA, te redacta el primer mensaje y te los deja listos en un Google Sheet.

Corre solo en **Cloudflare Workers** (24/7, sin tu compu prendida).

> ⚠️ El agente **NO manda los DM** (eso quema la cuenta de IG y la API de Instagram
> no permite mensajes en frío). Te deja la lista lista-para-enviar; tú copias/pegas
> y mandas desde tu Instagram. Es lo seguro.

---

## Qué hace (cada día 8:00am Bogotá)

1. **Scrape** — Apify jala publicaciones recientes de tus hashtags (rota 4/día).
2. **Perfil** — scrapea bio + seguidores de cada candidato.
3. **Filtro** — Claude descarta a quien no es tu cliente ideal (ICP + mín. seguidores).
4. **Redacta** — Claude escribe el primer DM personalizado, con tu tono.
5. **Guarda** — una fila por prospecto en tu Google Sheet.
6. **Avisa** — WhatsApp con el resumen del día.

Recuerda a quién ya prospectó para no repetir.

---

## Arquitectura

```
hashtags ─▶ Apify (scrape posts + perfiles) ─▶ Claude (filtra ICP)
        ─▶ Claude (redacta DM) ─▶ Google Sheet ─▶ WhatsApp (CallMeBot)
```

Stack: Cloudflare Agents SDK (Durable Object) · Apify · Anthropic (Claude) ·
Google Apps Script (webhook a Sheet) · CallMeBot.

---

## Setup desde cero (replicable)

### 1. Clonar e instalar
```bash
git clone <este-repo> && cd prospectador-ig
npm install
```

### 2. Conseguir las credenciales
| Credencial | Dónde |
|---|---|
| `APIFY_TOKEN` | [console.apify.com](https://console.apify.com) → Settings → Integrations |
| `ANTHROPIC_API_KEY` | [console.anthropic.com](https://console.anthropic.com) → API Keys (carga saldo) |
| `SHEET_WEBHOOK_URL` | ver paso 3 |
| `CALLMEBOT_PHONE` / `CALLMEBOT_APIKEY` | [callmebot.com](https://www.callmebot.com/blog/free-api-whatsapp-messages/) |
| `RUN_TOKEN` | genera uno: `openssl rand -hex 16` |

Copia el ejemplo y rellena:
```bash
cp .dev.vars.example .dev.vars   # edita con tus valores
```

### 3. Google Sheet (webhook)
1. Crea un Google Sheet nuevo.
2. **Extensiones → Apps Script**, pega [`apps-script/Code.gs`](apps-script/Code.gs).
3. **Implementar → Nueva implementación → Aplicación web**.
4. **Quién tiene acceso: `Cualquier usuario`** (NO "con cuenta de Google" — esa pide login).
5. Copia la URL `/exec` → es tu `SHEET_WEBHOOK_URL`.

### 4. Probar en local
```bash
npm run dev
curl -X POST "http://localhost:8787/run?key=TU_RUN_TOKEN"
```
Debe responder `{"ok":true,...}`, escribir en el Sheet y mandarte WhatsApp.

### 5. Publicar
```bash
npx wrangler login
npm run deploy
# subir cada credencial como secret:
for k in APIFY_TOKEN ANTHROPIC_API_KEY SHEET_WEBHOOK_URL CALLMEBOT_PHONE CALLMEBOT_APIKEY RUN_TOKEN; do
  npx wrangler secret put $k
done
```

### 6. Disparo diario
El plan **Workers Free** topa en **5 cron triggers por cuenta**. Si ya los tienes
ocupados, usa un cron externo gratis ([cron-job.org](https://cron-job.org)):

- **URL:** `https://<tu-worker>.workers.dev/run?key=<RUN_TOKEN>`
- **Método:** `POST`
- **Horario:** diario 13:00 UTC (= 8am Bogotá)

O si tienes slot libre / Workers Paid, reactiva el cron nativo en
[`wrangler.jsonc`](wrangler.jsonc): `"triggers": { "crons": ["0 13 * * *"] }`.

---

## Personalizar

Todo lo editable está en [`src/config.ts`](src/config.ts): hashtags, cuentas
competidoras, tipos de cliente ideal (ICP), mínimo de seguidores, cuántos
prospectos por día y el tono de los mensajes. Tras editar: `npm run deploy`.

## Comandos

```bash
npm run dev                                   # probar en tu compu
npm run deploy                                # publicar
curl -X POST "<url>/run?key=<RUN_TOKEN>"      # disparar manual
curl "<url>/state"                            # ver estado / a quién ya prospectó
```

## Seguridad

- `.dev.vars` está en `.gitignore` — las credenciales nunca salen a git.
- El endpoint `/run` exige `?key=<RUN_TOKEN>`; sin token responde `401`.
