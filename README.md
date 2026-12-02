# Advent.Calendar API

Backend del calendario de adviento (regalo de una persona a otra).  
Stack: **Node.js · Express · TypeScript · MongoDB**.

Este repositorio es **solo el API**. El frontend Vue vivirá en otro repo y consumirá estos endpoints.

## Requisitos

- Node.js 20+
- MongoDB local o Atlas (`MONGODB_URI`)
- Opcional: Docker para levantar Mongo con `docker compose up -d`

## Setup

```bash
cp .env.example .env
npm install
docker compose up -d
npm run dev
```

API en `http://localhost:4000`.

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | API en watch mode |
| `npm run build` | Compila a `dist/` |
| `npm start` | Corre el build |
| `npm run typecheck` | TypeScript sin emitir |
| `npm run smoke` | Prueba de flujo con Mongo en memoria |
| `npm run seed:themes` | Re-siembra temas |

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
- `GET /api/public/:slug?accessCode=XXXX` (o header `x-access-code`)
- `POST /api/public/:slug/doors/:dayIndex/open` `{ accessCode }`

Las casillas bloqueadas **nunca** incluyen `payload` en la respuesta pública. El desbloqueo usa el `timezone` del calendario.

## CORS

`CORS_ORIGIN` acepta uno o varios orígenes separados por coma, por ejemplo:

```env
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
```

## Modelo breve

- **User** — quien crea/regala
- **Theme** — tokens visuales + copy
- **Calendar** — metadata + `doors[]` embebidas (MVP)

## Frontend (otro repo)

Consumir `VITE_API_URL=http://localhost:4000` desde Vue 3.
