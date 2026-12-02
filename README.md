# Advent.Calendar

Calendario de adviento para regalar: una persona crea el calendario, elige temática y contenido; otra lo abre día a día.

Monorepo local:

- API en la raíz (`src/`) — Node.js · Express · TypeScript · MongoDB
- Frontend en `frontend/` — Vue 3 · TypeScript · Vite

## Requisitos

- Node.js 20+
- MongoDB local o Atlas (`MONGODB_URI`)
- Opcional: Docker para Mongo con `docker compose up -d`

## Setup API

```bash
cp .env.example .env
npm install
docker compose up -d
npm run dev
```

API en `http://localhost:4000`.

`JWT_SECRET` debe tener al menos 32 caracteres (48+ en producción).

## Setup frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Front en `http://localhost:5173` (proxy a la API en `/api` y `/health`).

## Scripts API

| Comando | Descripción |
| --- | --- |
| `npm run dev` | API en watch mode |
| `npm run build` | Compila a `dist/` |
| `npm start` | Corre el build |
| `npm run typecheck` | TypeScript sin emitir |
| `npm run smoke` | Prueba de flujo con Mongo en memoria |
| `npm run seed:themes` | Re-siembra temas |

## Seguridad (API)

- Rate limiting global, más estricto en auth y acceso público
- Contraseñas mín. 10 caracteres con letra y número; bcrypt cost 12
- Login con comparación de timing constante (usuario inexistente)
- JWT solo con algoritmo `HS256`
- Códigos de acceso hasheados; preferir header `X-Access-Code` (query también funciona)
- Logs de Morgan redactan `accessCode` en la URL
- URLs de contenido solo `http`/`https`
- Validación de ObjectId, slug, timezone y body reducido (`200kb`)
- `Cache-Control: no-store` en endpoints públicos
- `TRUST_PROXY=true` si hay reverse proxy (para rate limit correcto)

## Temas seed

- `friendship` — Amistad
- `love` — Amor
- `family` — Familia
- `custom` — Personalizado
- `classic` — Navidad clásica

## Endpoints

### Salud
- `GET /health`

### Auth (creador)
- `POST /api/auth/register` `{ email, password, name }`
- `POST /api/auth/login` `{ email, password }`

### Temas
- `GET /api/themes`

### Calendarios (Bearer JWT)
- `GET /api/calendars`
- `POST /api/calendars` `{ themeSlug, title, recipientName, timezone?, startDate?, endDate? }`
- `GET /api/calendars/:id`
- `PATCH /api/calendars/:id`
- `PUT /api/calendars/:id/doors/:dayIndex` `{ contentType, payload }`
- `POST /api/calendars/:id/publish` → devuelve `shareSlug` + `accessCode` (una vez)

### Público (receptor)
- `GET /api/public/:slug` con header `X-Access-Code` (o `?accessCode=`)
- `POST /api/public/:slug/doors/:dayIndex/open` `{ accessCode }` o header `X-Access-Code`

Las casillas bloqueadas **nunca** incluyen `payload` en la respuesta pública. El desbloqueo usa el `timezone` del calendario.

## CORS

`CORS_ORIGIN` acepta uno o varios orígenes separados por coma:

```env
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
```

## Modelo breve

- **User** — quien crea/regala
- **Theme** — tokens visuales + copy
- **Calendar** — metadata + `doors[]` embebidas (MVP)
