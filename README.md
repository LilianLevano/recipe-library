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

- Docker en Docker Compose
- Node.js 24 (alleen nodig voor de tests en om te starten zonder Docker)

De poorten 3000, 3001, 3002, 5432, 5673 en 15673 moeten vrij zijn.

## Opstarten met Docker

Dit is de eenvoudigste manier. Eén commando start de drie servers, PostgreSQL en RabbitMQ:

```bash
docker compose up -d --build
```

Een `.env` is niet nodig: `docker-compose.yml` bevat standaardwaarden voor ontwikkeling.
Bij de start maken de services zelf hun tabellen aan, met een admin-account en een voorbeeldrecept.

| Adres                            | Wat                                         |
| -------------------------------- | ------------------------------------------- |
| `http://localhost:3000`          | de front-end                                |
| `http://localhost:3000/api-docs` | de API-documentatie (Swagger)               |
| `http://localhost:15673`         | RabbitMQ management-UI (`guest` / `guest`)  |

Stoppen kan met `docker compose down`. Met `docker compose down -v` wordt ook de database gewist.

`npm run build` bouwt alleen de Docker-images, zonder ze te starten.

## Opstarten zonder Docker

Met `npm run run` draaien de drie servers rechtstreeks op je pc. PostgreSQL en RabbitMQ blijven in Docker.

**1. Installeren**

```bash
npm install
npm run db:generate --workspaces
```

Het tweede commando maakt de Prisma Client aan. Die code staat niet in Git, en zonder die code werken de servers en de tests niet.

**2. De `.env`-bestanden aanmaken**

```bash
cp gateway/.env.example gateway/.env
cp recipe-service/.env.example recipe-service/.env
cp pdf-service/.env.example pdf-service/.env
```

De waarden werken meteen op je eigen pc. `PDF_SERVICE_API_KEY` (gateway) en `ADMIN_API_KEY` (PDF-service) moeten altijd gelijk zijn.

**3. De databases klaarzetten**

Start alles één keer met Docker, zodat de tabellen en de voorbeeldgegevens worden aangemaakt.
Stop daarna de drie servers, want ze gebruiken dezelfde poorten:

```bash
docker compose up -d --build
docker compose stop gateway recipe-service pdf-service
```

**4. De servers starten**

```bash
npm run run
```

## Testaccounts

| Account   | Email                 | Wachtwoord  | Rechten                                                               |
| --------- | --------------------- | ----------- | --------------------------------------------------------------------- |
| Admin     | `admin@recipes.local` | `Admin123!` | alles, ook recepten beheren en API-keys aanmaken                      |
| Gebruiker | zelf registreren      | min. 8 tekens | recepten bekijken, favorieten, beoordelingen en PDF's               |

Het admin-account wordt aangemaakt bij de eerste start met Docker. Een nieuw account krijgt altijd de rol `user`.

Voor de PDF-service is de hoofdsleutel `dev-only-api-key` in Docker, en `change_me` als je de `.env.example`-bestanden kopieert.

Deze gegevens zijn alleen bedoeld om lokaal te testen.

## Testen

### Automatische tests

```bash
npm install
npm run db:generate --workspaces
npm test
```

`npm test` voert de tests van de drie services uit. Voor één service: `npm test -w gateway`, `-w recipe-service` of `-w pdf-service`.
Docker, de database en RabbitMQ zijn niet nodig: de tests vervangen ze door mocks.

| Soort       | Map                 | Wat wordt er getest                                                                       | Gateway | Recipe-service | PDF-service |
| ----------- | ------------------- | ----------------------------------------------------------------------------------------- | ------- | -------------- | ----------- |
| Unit        | `tests/unit`        | één functie apart, zonder HTTP                                                            | 24      | 4              | 11          |
| Integratie  | `tests/integration` | een echte request door de hele app met `supertest`: route, validatie, rechten, statuscode | 70      | 9              | 19          |
| Contract    | `tests/contract`    | het formaat van de antwoorden van de PDF-service, zie [Contract test](#contract-test)     | -       | -              | 8           |

Sommige tests simuleren een fout, bv. een service die uitstaat. De foutmeldingen (`stderr`) in de terminal horen daarbij.
Alleen de samenvatting onderaan telt.

### Met de hand testen

Start alles met Docker en open `http://localhost:3000`.

1. **Zonder account:** bekijk en zoek recepten.
2. **Als gebruiker:** registreer en log in. Bewaar een recept als favoriet en geef het een score.
3. **PDF:** open een recept en klik op "PDF", of kies recepten in de lijst en klik op "Shopping list". Na ongeveer 3 seconden is de PDF klaar.
4. **Events:** na elke PDF gaat de teller onderaan de pagina omhoog. Die telling komt via RabbitMQ.
5. **Als admin:** log in met het admin-account. Maak, wijzig en verwijder een recept, en maak een API-key aan.
6. **Externe service rechtstreeks:** stuur met Postman `GET http://localhost:3002/ping` met de header `X-API-Key` en je nieuwe sleutel. Dat geeft `200`. Trek de sleutel in en probeer opnieuw: nu krijg je `403`.
7. **Een service die uitstaat:** voer `docker compose stop recipe-service` uit en herlaad de pagina. De front-end toont "Recipe service unavailable" (status `502`). Start hem weer met `docker compose start recipe-service`.

Let op de [limieten](#rate-limiting): 10 keer inloggen of registreren per 15 minuten en 5 PDF's per 10 minuten.
Met `docker compose restart gateway` begint de telling opnieuw.

## API-documentatie

De volledige documentatie staat op de gateway: **`http://localhost:3000/api-docs`** (ook via de link "API docs" onderaan de front-end).
Ze toont alle routes van de gateway, de recipe-service en de PDF-service, met de body, de antwoorden en de statuscodes.

De documentatie wordt gemaakt met `swagger-jsdoc`: boven elke route staat een `@openapi`-commentaar.
Bij de start leest de gateway die commentaren uit de drie services (`gateway/src/swagger.ts`) en toont ze met Swagger UI.

Een beveiligde route testen:

1. Voer `POST /api/auth/login` uit met "Try it out" en kopieer de token.
2. Klik bovenaan op "Authorize" en plak de token bij `bearerAuth`, zonder `Bearer` ervoor.

"Try it out" werkt alleen voor de routes van de gateway.
De routes op poort 3001 en 3002 staan er als documentatie: de browser blokkeert die requests (CORS). Test ze met Postman.

### Overzicht van de gateway

| Route                                                | Toegang                    | Wat                                            |
| ---------------------------------------------------- | -------------------------- | ---------------------------------------------- |
| `POST /api/auth/register`, `POST /api/auth/login`    | publiek                    | account aanmaken, inloggen                     |
| `GET /api/me`                                        | ingelogd                   | het eigen account                              |
| `GET /api/recipes`, `GET /api/recipes/:id`           | publiek                    | recepten bekijken, zoeken met `?search=`       |
| `POST /api/recipes`, `PUT` en `DELETE /api/recipes/:id` | admin                   | recepten beheren                               |
| `GET` en `POST /api/favorites`, `DELETE /api/favorites/:recipeId` | ingelogd      | eigen favorieten                               |
| `GET` en `PUT /api/ratings/:recipeId`                | ingelogd                   | gemiddelde score, zelf een score van 1 tot 5 geven |
| `POST /api/pdf/jobs`, `GET /api/pdf/jobs/:id`, `GET /api/pdf/jobs/:id/pdf` | ingelogd | PDF aanmaken, status opvragen, downloaden |
| `GET` en `POST /api/admin/api-keys`, `DELETE /api/admin/api-keys/:id` | admin     | API-keys beheren                               |
| `GET /api/stats`                                     | publiek                    | aantal gemaakte en mislukte PDF's              |
| `GET /api/health`                                    | publiek                    | status van de gateway en zijn database         |

Elke fout heeft hetzelfde formaat: `{ "error": { "status": 404, "message": "Recipe not found" } }`.
Bij ongeldige invoer (`400`) staat in `details` welke velden fout zijn.

## Authenticatie en rechten

Na het inloggen krijgt de gebruiker een JWT, die standaard 1 uur geldig is. De client stuurt hem mee in de header `Authorization: Bearer <token>`.
In de token staan alleen het id en de rol van de gebruiker. Het wachtwoord wordt gehasht met bcrypt en nooit teruggestuurd.

| Status             | Betekenis                                                         |
| ------------------ | ----------------------------------------------------------------- |
| `401 Unauthorized` | geen token, of de token is ongeldig of verlopen                   |
| `403 Forbidden`    | wel ingelogd, maar geen admin                                     |

## Recipe-service en proxy

De recipe-service is de interne microservice, met een eigen database en een volledige CRUD van recepten en ingrediënten.
De gateway stuurt `/api/recipes` door met een proxy (`http-proxy-middleware`):

```
client → gateway (controleert token en rol) → recipe-service → database "recipes"
```

- De gateway controleert wie de request doet. De recipe-service controleert de gegevens zelf (`400`) en of het recept bestaat (`404`).
- Een `PUT` vervangt alle ingrediënten van het recept.
- Staat de recipe-service uit, dan antwoordt de gateway `502`.

De service heeft zelf geen authenticatie. Poort 3001 is alleen open om lokaal te testen; in productie zou enkel de gateway hem kunnen bereiken.

## Front-end

De front-end staat in `gateway/public/`: gewone HTML, CSS en JavaScript, zonder framework. De gateway serveert ze met `express.static`.

- Alle API's van de gateway worden aangeroepen met `fetch`.
- Knoppen die niet mogen, zijn verborgen: beheer is alleen zichtbaar voor een admin. De echte controle gebeurt altijd op de server.
- Fouten van de API verschijnen als melding op de pagina, met de velden die fout zijn. Bij een verlopen token moet je opnieuw inloggen.
- De token wordt bewaard in `localStorage`, zodat je ingelogd blijft na het herladen.

## Rate limiting

De gateway beperkt het aantal requests per IP-adres met `express-rate-limit`.
Wie de limiet overschrijdt, krijgt status `429 Too Many Requests` met een JSON-fout
in hetzelfde formaat als de andere fouten, en een `Retry-After`-header.

| Limiter          | Routes                                                                    | Limiet                | Waarom                                                                            |
| ---------------- | ------------------------------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------- |
| `generalLimiter` | alle routes onder `/api`                                                  | 100 requests / 15 min | beschermt de server tegen één client die te veel requests stuurt                  |
| `authLimiter`    | `POST /api/auth/register` en `POST /api/auth/login` (één gedeelde teller) | 10 requests / 15 min  | bemoeilijkt brute force (wachtwoorden raden) en het massaal aanmaken van accounts |
| `pdfLimiter`     | `POST /api/pdf/jobs` (een PDF aanmaken via de gateway)                    | 5 requests / 10 min   | het genereren van een PDF kost veel rekenkracht                                   |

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
| Gewone sleutel | aangemaakt door een admin, opgeslagen in de tabel `api_keys`                                   | alleen de gewone routes (`/jobs` en `GET /ping`)              |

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

De routes voor PDF's (`/jobs`) staan in [PDF's en boodschappenlijsten](#pdfs-en-boodschappenlijsten).

### Routes van de gateway (alleen admins)

| Route                            | Beveiligd met     | Roept aan          |
| -------------------------------- | ----------------- | ------------------ |
| `GET /api/admin/api-keys`        | JWT + rol `admin` | `GET /keys`        |
| `POST /api/admin/api-keys`       | JWT + rol `admin` | `POST /keys`       |
| `DELETE /api/admin/api-keys/:id` | JWT + rol `admin` | `DELETE /keys/:id` |

Zonder token geeft de gateway `401`, met een gewone gebruiker `403`.
Als de PDF-service niet bereikbaar is of de sleutel van de gateway weigert, antwoordt de gateway `502`.
Antwoordt de PDF-service niet binnen 5 seconden, dan is het `504` (zie [502 of 504](#502-of-504)).

## PDF's en boodschappenlijsten

De PDF-service maakt met `pdfkit` een PDF van één of meer recepten (`recipe`, één pagina per recept)
of een boodschappenlijst (`shoppingList`, de ingrediënten van alle recepten samengevoegd op één pagina).
Zoals een echte externe API kent de service onze recepten niet: de client stuurt alles mee wat op de PDF moet komen.

### Waarom een job met `202`?

Een PDF maken mag lang duren. Daarom wacht de request niet tot de PDF klaar is:

1. `POST /jobs` slaat een job op met status `pending` en antwoordt meteen `202 Accepted`, met het id van de job
   en de header `Location: /jobs/<id>`.
2. De PDF wordt op de achtergrond gemaakt. Daarna krijgt de job de status `done` of `failed`.
3. De client vraagt `GET /jobs/:id` opnieuw op (polling) tot de status niet meer `pending` is.
4. Bij `done` downloadt de client de PDF met `GET /jobs/:id/pdf`. Zolang de PDF niet klaar is of als hij mislukt is, geeft die route `409 Conflict`.

| Status    | Betekenis                                                 |
| --------- | --------------------------------------------------------- |
| `pending` | de job is aangemaakt, de PDF wordt nog gemaakt            |
| `done`    | de PDF staat klaar om te downloaden                       |
| `failed`  | er ging iets mis, de reden staat in `error`               |

Het id van een job is een UUID, zodat niemand de job van iemand anders kan raden.
De PDF zelf wordt in de database bewaard (kolom `pdf`, type `bytea`) en zit nooit in de JSON-antwoorden.
De gegevens van de recepten worden niet opgeslagen: als de service herstart terwijl een job loopt, blijft die job `pending`.

### Routes

Alle routes zijn beveiligd met `X-API-Key` (hoofdsleutel of gewone sleutel).

| Route               | Antwoorden                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| `POST /jobs`        | `202 { job }` + header `Location`, `400`, `401`, `403`                                                 |
| `GET /jobs/:id`     | `200 { job }` (`id`, `type`, `status`, `error`, `createdAt`, `finishedAt`), `400`, `404`, `401`, `403` |
| `GET /jobs/:id/pdf` | `200` met het PDF-bestand (`application/pdf`), `404`, `409` (nog niet klaar of mislukt), `401`, `403`  |

Een id dat geen UUID is (bv. `abc`) geeft `400`.

Voorbeeld van een body voor `POST /jobs` (1 tot 10 recepten, elk recept minstens één ingrediënt):

```json
{
  "type": "shoppingList",
  "recipes": [
    {
      "title": "Pancakes",
      "servings": 4,
      "prepTimeMinutes": 20,
      "instructions": "Alles mengen en bakken in een hete pan.",
      "ingredients": [
        { "name": "bloem", "quantity": 250, "unit": "g" },
        { "name": "zout", "quantity": null, "unit": null }
      ]
    }
  ]
}
```

`servings`, `prepTimeMinutes` en `instructions` zijn optioneel. Een ontbrekende `quantity` of `unit` wordt `null`.

### Ingrediënten samenvoegen

Voor de boodschappenlijst worden ingrediënten met dezelfde naam én dezelfde eenheid één regel, en hun hoeveelheden worden opgeteld.

- De naam wordt vergeleken zonder hoofdletters en spaties aan het begin en einde: `Sugar` en ` sugar` zijn hetzelfde.
- Eenheden worden niet omgerekend: `200 g` en `1 kg` bloem blijven twee regels.
- Een hoeveelheid `null` ("naar smaak") telt niet mee: `null` + `null` blijft `null`, `null` + `3` wordt `3`.

### `PDF_DELAY_MS`

Een PDF met `pdfkit` is in een paar milliseconden klaar. Om te tonen dat de service een langere taak aankan,
wacht hij bewust `PDF_DELAY_MS` milliseconden voor hij de PDF maakt (standaard `3000`).
Zo is de status `pending` zichtbaar in Postman en in de front-end. In de tests staat de wachttijd op `0`.

## PDF's via de gateway

Een gebruiker praat nooit rechtstreeks met de PDF-service, maar altijd met de gateway:

```
client (JWT) → gateway → recipe-service (recepten ophalen)
                       → PDF-service (job aanmaken, met X-API-Key)
```

- De client bewijst met zijn JWT wie hij is. De gateway voegt zelf de sleutel `X-API-Key` toe, die dus op de server blijft.
- De client stuurt alleen de id's van de recepten. De gateway haalt de recepten op en stuurt enkel door wat op de PDF moet komen.

### Routes

| Route                       | Beveiligd met      | Antwoorden                                                                  |
| --------------------------- | ------------------ | --------------------------------------------------------------------------- |
| `POST /api/pdf/jobs`        | JWT + `pdfLimiter` | `202 { job }` + header `Location`, `400`, `401`, `404`, `429`, `502`, `504` |
| `GET /api/pdf/jobs/:id`     | JWT                | `200 { job }`, `400`, `401`, `404`, `502`, `504`                            |
| `GET /api/pdf/jobs/:id/pdf` | JWT                | `200` met het PDF-bestand, `400`, `401`, `404`, `409`, `502`, `504`         |

Voorbeeld van een body voor `POST /api/pdf/jobs` (`type` is `recipe` of `shoppingList`, met 1 tot 10 id's):

```json
{ "type": "shoppingList", "recipeIds": [1, 2] }
```

Bestaat een van de recepten niet, dan antwoordt de gateway `404` (bv. `Recipe 99 not found`) en wordt er geen job aangemaakt.

Alleen het aanmaken van een PDF is beperkt door `pdfLimiter`: de status meerdere keren opvragen is normaal.

Elke ingelogde gebruiker die het id van een job kent, kan die job opvragen.
Dat volstaat hier: het id is een UUID die in de praktijk niet te raden is, en de recepten zijn publiek.

### 502 of 504

| Status                | Betekenis                                                                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------- |
| `502 Bad Gateway`     | de andere service is niet bereikbaar of geeft een onverwacht antwoord (bv. ze weigert onze sleutel)        |
| `504 Gateway Timeout` | de andere service is wel bereikbaar, maar antwoordt niet binnen 5 seconden                                 |

`PDF_DELAY_MS` veroorzaakt geen `504`: de PDF wordt op de achtergrond gemaakt en de `202` vertrekt meteen.

### Waarom `error` niet wordt doorgestuurd

De PDF-service zet in het veld `error` een technische melding, bv. `Database is down`.
De gateway haalt dat veld weg: de gebruiker heeft er niets aan, en het verraadt hoe het systeem vanbinnen werkt.
Aan de status `failed` ziet de client genoeg.

## Contract test

De gateway en de PDF-service moeten het eens zijn over het formaat van hun berichten: welke velden, welke types.
Die afspraak staat op één plaats, in `contracts/pdfServiceContract.ts`, en de tests van **beide** services gebruiken ze:

| Test                                 | Controleert                                                        |
| ------------------------------------ | ------------------------------------------------------------------ |
| `pdf-service/tests/contract/contract.test.ts` | de echte antwoorden van de PDF-service volgen het contract         |
| `gateway/tests/unit/pdfJobClient.test.ts` | wat de gateway verstuurt volgt het contract, en de nagebootste job ook |

Verandert één kant het formaat, dan faalt een test nog voor de fout in de applicatie opduikt.
Het contract gebruikt `z.strictObject`: niet alleen een ontbrekend veld, maar ook een extra veld laat de test falen.

```
npm test -w pdf-service
npm test -w gateway
```

## Events met RabbitMQ

Als een job klaar is, stuurt de PDF-service een event naar de gateway. De gateway telt zo hoeveel PDF's er gemaakt en mislukt zijn.

```
PDF-service → queue "pdf-events" (RabbitMQ) → gateway → tabel pdf_stats → GET /api/stats
```

### Waarom events?

De PDF-service hoeft de gateway niet te kennen en niet op een antwoord te wachten.
Staat de gateway uit, dan bewaart RabbitMQ de berichten tot ze weer draait. Bij een gewone HTTP-request zou de telling verloren gaan.

### De queue en het bericht

Er is één queue, `pdf-events`. Ze is `durable` en de berichten zijn `persistent`: beide overleven een herstart van RabbitMQ.
Een bericht is JSON:

```json
{ "event": "pdf.generated", "jobId": "3f9a1c2e-8b4d-4e1f-9a2b-7c6d5e4f3a2b" }
```

| Event           | Wanneer                                        |
| --------------- | ---------------------------------------------- |
| `pdf.generated` | de PDF is opgeslagen, de job is `done`         |
| `pdf.failed`    | er ging iets mis, de job is `failed`           |

### Verwerking in de gateway

De gateway controleert elk bericht met zod, net als de body van een request, en antwoordt daarna aan RabbitMQ:

- `ack`: de telling is opgeslagen, het bericht mag weg.
- `nack` zonder requeue: het bericht kon niet verwerkt worden. Het wordt gelogd en weggegooid,
  want een ongeldig bericht zou anders eindeloos terugkomen. Een geldig event gaat dus ook verloren als de database op dat moment uitstaat.

RabbitMQ kan hetzelfde bericht twee keer afleveren. Daarom is `jobId` uniek in `pdf_stats` en gebruikt de gateway een `upsert`: elke job telt maar één keer.

### Als RabbitMQ uitstaat

Beide services blijven werken en maken vanzelf opnieuw verbinding zodra RabbitMQ terug is.
PDF's worden gewoon gemaakt, maar events uit die periode gaan verloren en worden niet geteld. De PDF-service logt ze wel.

### Route

| Route            | Beveiligd met | Antwoord                                      |
| ---------------- | ------------- | --------------------------------------------- |
| `GET /api/stats` | publiek       | `200 { stats: { generated: 3, failed: 1 } }` |

De route is publiek omdat ze alleen twee totalen toont, zonder persoonlijke gegevens.

De queue bekijken kan in de management-UI op `http://localhost:15673` (`guest` / `guest`).
Vanaf je eigen pc luistert RabbitMQ op poort `5673`, binnen Docker op `5672`.
