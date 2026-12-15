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
