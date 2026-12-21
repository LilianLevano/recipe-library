# Recipe Library

Receptenbibliotheek gebouwd voor het eindproject Advanced Web Technologies.
Gebruikers kunnen recepten bekijken, als favoriet bewaren en beoordelen,
en een recept of boodschappenlijst als PDF laten genereren.

## Architectuur

| Service                 | Map               | Poort | Rol                                                                                                                  |
| ----------------------- | ----------------- | ----- | -------------------------------------------------------------------------------------------------------------------- |
| API Gateway + front-end | `gateway/`        | 3000  | Authenticatie (JWT), favorieten, beoordelingen, rate limiting, proxy naar de andere services, front-end in `public/` |
| Recipe-service (intern) | `recipe-service/` | 3001  | Volledige CRUD van recepten en ingrediënten                                                                          |
| PDF-service (extern)    | `pdf-service/`    | 3002  | Genereert recept-PDF's en boodschappenlijsten, beveiligd met `X-API-Key`                                             |

Elke service is opgedeeld in een `data`-, `business`- en `api`-laag en heeft een eigen database.
De PDF-service stuurt events via RabbitMQ terug naar de gateway, die het aantal gegenereerde PDF's bijhoudt.

**Technologieën:** Node.js, Express, TypeScript, Prisma, PostgreSQL, RabbitMQ, Docker.

## Rate limiting

De gateway beperkt het aantal requests per IP-adres met `express-rate-limit`.
Wie de limiet overschrijdt, krijgt status `429 Too Many Requests` met een JSON-fout
in hetzelfde formaat als de andere fouten, en een `Retry-After`-header.

| Limiter          | Routes                                                                    | Limiet                | Waarom                                                                            |
| ---------------- | ------------------------------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------- |
| `generalLimiter` | alle routes onder `/api`                                                  | 100 requests / 15 min | beschermt de server tegen één client die te veel requests stuurt                  |
| `authLimiter`    | `POST /api/auth/register` en `POST /api/auth/login` (één gedeelde teller) | 10 requests / 15 min  | bemoeilijkt brute force (wachtwoorden raden) en het massaal aanmaken van accounts |
| `pdfLimiter`     | de PDF-route (komt later, met de PDF-service)                             | 5 requests / 10 min   | het genereren van een PDF kost veel rekenkracht                                   |

- De statische bestanden in `public/` en `GET /health` worden niet beperkt.
- Ook ongeldige requests tellen mee: de limiters staan vóór de validatie.
- Elke response van `/api` bevat de standaardheaders `RateLimit` en `RateLimit-Policy` (IETF draft 8),
  zodat een client ziet hoeveel requests er nog overblijven.
- De tellers staan in het geheugen van de gateway en worden gereset bij een herstart.
  Dat volstaat omdat er maar één gateway-instantie draait; met meerdere instanties is een gedeelde store (bv. Redis) nodig.

## PDF-service en API-keys

De PDF-service is de externe service: elke request moet een geldige sleutel meesturen in de header `X-API-Key`.

| Sleutel        | Waar staat hij                                                                                 | Wat mag hij                                                   |
| -------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Hoofdsleutel   | `ADMIN_API_KEY` in de PDF-service, met dezelfde waarde als `PDF_SERVICE_API_KEY` in de gateway | sleutels beheren (`/keys`) én de gewone routes gebruiken      |
| Gewone sleutel | aangemaakt door een admin, opgeslagen in de tabel `api_keys`                                   | alleen de gewone routes (nu `GET /ping`, later de PDF-routes) |

De gateway gebruikt de hoofdsleutel om de PDF-service aan te roepen.
Die sleutel komt nooit in de front-end: alles wat de browser ontvangt, kan iedereen lezen.
In Docker Compose krijgen beide services automatisch dezelfde waarde (`PDF_SERVICE_API_KEY`, standaard `dev-only-api-key`);
een eigen waarde zet je in een `.env` in de hoofdmap van het project.

### Een sleutel aanmaken als admin

1. Log in als admin met `POST /api/auth/login` en kopieer de token.
2. Stuur `POST /api/admin/api-keys` met de header `Authorization: Bearer <token>` en de body `{ "name": "mijn-app" }`.
3. Het antwoord (`201`) bevat de sleutel in `key`, bv. `pdf_3f9a1c2e…`. Hij wordt maar één keer getoond: bewaar hem meteen.
4. Stuur hem mee in elke request naar de PDF-service: `X-API-Key: pdf_3f9a1c2e…`.

| Situatie                                                           | Status             |
| ------------------------------------------------------------------ | ------------------ |
| geen header `X-API-Key`                                            | `401 Unauthorized` |
| onbekende of ingetrokken sleutel, of een gewone sleutel op `/keys` | `403 Forbidden`    |

### Waarom gehasht?

In de database staan alleen de SHA-256-hash van de sleutel (`keyHash`) en de eerste 12 tekens (`prefix`), om hem te herkennen in de lijst.
Wie de database kan lezen, kan met een hash niets doen.
SHA-256 volstaat hier (bcrypt is voor wachtwoorden): de sleutel bestaat uit 24 willekeurige bytes en is dus niet te raden,
en SHA-256 geeft voor dezelfde sleutel altijd dezelfde hash, zodat de PDF-service hem direct kan opzoeken.

### Intrekken

Een sleutel wordt nooit verwijderd: `revokedAt` wordt ingevuld, zodat de geschiedenis (naam, aangemaakt, laatst gebruikt) bewaard blijft.
Een ingetrokken sleutel geeft `403`. Een sleutel twee keer intrekken geeft opnieuw `204`, de eerste datum blijft staan.

### Routes van de PDF-service

| Route                        | Beveiligd met        | Antwoorden                                        |
| ---------------------------- | -------------------- | ------------------------------------------------- |
| `GET /keys`                  | hoofdsleutel         | `200 { apiKeys }`, `401`, `403`                   |
| `POST /keys` body `{ name }` | hoofdsleutel         | `201 { apiKey }` (met `key`), `400`, `401`, `403` |
| `DELETE /keys/:id`           | hoofdsleutel         | `204`, `400`, `404`, `401`, `403`                 |
| `GET /ping`                  | elke geldige sleutel | `200 { status: "ok" }`, `401`, `403`              |

### Routes van de gateway (alleen admins)

| Route                            | Beveiligd met     | Roept aan          |
| -------------------------------- | ----------------- | ------------------ |
| `GET /api/admin/api-keys`        | JWT + rol `admin` | `GET /keys`        |
| `POST /api/admin/api-keys`       | JWT + rol `admin` | `POST /keys`       |
| `DELETE /api/admin/api-keys/:id` | JWT + rol `admin` | `DELETE /keys/:id` |

Zonder token geeft de gateway `401`, met een gewone gebruiker `403`.
Als de PDF-service niet bereikbaar is of de sleutel van de gateway weigert, antwoordt de gateway `502`.

## Vereisten

- Node.js 20 of hoger
- Docker en Docker Compose

## Installatie

```bash
npm install
```

Kopieer in elke service `.env.example` naar `.env` en vul de waarden in.

## Opstarten

```bash
npm run run
```

TODO: opstarten met Docker Compose.

## Testen

```bash
npm test
```

TODO: welke tests er zijn en wat ze controleren.

## API-documentatie

TODO: link naar de documentatie op de gateway.

## Testaccounts

TODO
