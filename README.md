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
