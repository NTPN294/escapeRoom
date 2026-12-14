# n8n-backend voor de escaperoom

De site praat alleen met n8n-webhooks. n8n slaat alles op in twee **Data Tables**.

De volledige workflow staat in [n8n/escaperoom-workflow.json](../n8n/escaperoom-workflow.json).

**Importeren:**
1. Maak in n8n een nieuwe workflow en kies **⋯ → Import from File…**.
2. Sla de workflow op en zet hem op **Active**.

**Bereikbaarheid:**
- **Lokaal:** `ng serve` stuurt `/webhook/...` via [proxy.conf.json](../proxy.conf.json) door naar n8n.
- **Klaar-links voor apparaten:** die gebruiken de volledige n8n-URL uit `N8N_PUBLIC_URL` in [src/app/api.config.ts](../src/app/api.config.ts).

---

## 1. Data Tables

`id`, `createdAt` en `updatedAt` maakt n8n zelf aan.

### `escaperoom_games` (`CAXA9ykEhtP1WUjG`)

| Kolom         | Type   |
|---------------|--------|
| `name`        | string |
| `description` | string |

### `escaperoom_groups` (`lF1RIVRjKQe6Wx0R`)

| Kolom     | Type   | Inhoud                                              |
|-----------|--------|-----------------------------------------------------|
| `name`    | string | `groep1`                                            |
| `members` | string | JSON-array: `["john","sara"]`                       |
| `games`   | string | JSON-array in **vaste speelvolgorde** (zie hieronder) |

```json
[
  { "gameId": 1, "completed": true,  "timeSpent": 1520.4, "startedAt": null },
  { "gameId": 2, "completed": false, "timeSpent": 0,      "startedAt": "2026-11-30T11:20:00.000Z" }
]
```

**Zo werkt de tijd:**
- `timeSpent` is het aantal seconden dat al is opgebouwd.
- `startedAt` is gevuld zolang de game loopt.
- De site rekent live `timeSpent + (nu − startedAt)` uit.

---

## 2. Planner: wie speelt wat

Na **elke** wijziging (groep aanmaken, bewerken of verwijderen, een game op klaar zetten) draait in n8n de functie `schedule()` over **alle** groepen:

1. **Volgorde:** een groep speelt altijd zijn eerste game die nog niet klaar is. De volgorde ligt vast.
2. **Eén game per groep:** een groep speelt maximaal één game tegelijk.
3. **Eén groep per game:** een game wordt maximaal door één groep tegelijk gespeeld.
4. **Wachten:** speelt een andere groep die game al, dan krijgt de groep de status **wacht**. Wachttijd telt niet mee in de totale tijd.
5. **Vrijgekomen game:** zodra een game vrij is, krijgt de wachtende groep met het laagste id hem.

Een nieuwe groep begint dus meteen, of wacht als zijn eerste game bezet is.

---

## 3. Endpoints

Alle paden beginnen met `/webhook/escaperoom`.

| Methode | Pad                         | Body / query                                    | Gebruikt door |
|---------|-----------------------------|-------------------------------------------------|---------------|
| GET     | `/games`                    | –                                               | site |
| POST    | `/games`                    | `{ "name", "description" }`                     | site (admin) |
| POST    | `/games/update`             | `{ "id", "name", "description" }`             | site (admin) |
| POST    | `/games/delete`             | `{ "id" }` (haalt de game ook uit alle groepen) | site (admin) |
| GET     | `/groups`                   | –                                               | site (elke 5 s) |
| POST    | `/groups`                   | `{ "name", "members": [..], "gameIds": [..] }`  | site (admin) |
| POST    | `/groups/update`            | `{ "id", "name", "members", "gameIds" }`        | site (admin) |
| POST    | `/groups/delete`            | `{ "id" }`                                      | site (admin) |
| POST    | `/game-status`              | `{ "groupId", "gameId", "completed" }`          | site (klik op game) |
| GET     | `/game-complete?gameId=2`   | –                                               | **apparaat bij de game** |

### Klaar-link per game

Elke game heeft een vaste link. Die staat op de Admin-pagina bij de game, met een kopieerknop:

```
http://192.168.1.46:5678/webhook/escaperoom/game-complete?gameId=2
```

- **Hoe het werkt:** het apparaat bij de game hoeft alleen die link te openen. Er is geen groep-id nodig, want n8n zoekt zelf de groep die deze game nu speelt.
- **Na afronden:** n8n zet de game op klaar en start de volgende game van die groep, of laat de groep wachten als die bezet is.
- **Eerste wachtende groep:** als er een groep op deze game wachtte, begint die meteen.

**Antwoord bij succes:**

```json
{ "ok": true, "group": "groep1", "gameId": 2, "completed": true, "nextGameId": 3, "groupStatus": "running" }
```

`groupStatus` is `running`, `waiting` of `done`.

**Antwoord als niemand deze game speelt** (statuscode 404):

```json
{ "ok": false, "error": "Game 2 wordt nu door geen enkele groep gespeeld" }
```

### `/game-status`

Dit is wat de site gebruikt als je op een game klikt.
- Met `"completed": false` zet je een game terug op niet klaar. De groep speelt hem dan later opnieuw, als hij volgens de volgorde weer aan de beurt is.
- Laat je `groupId` weg, dan werkt het net als `/game-complete`: n8n zoekt de groep die de game nu speelt.

---

## 4. Opbouw van de workflow

Elke endpoint is een eigen rij in de workflow. De endpoints die groepen wijzigen, zien er zo uit:

```
Webhook → Get all groups → Code (wijziging + schedule) → Respond to Webhook → Update groups
```

- **Code-node:** geeft per groep één item terug. Het eerste item bevat ook `_status` en `_response` voor het antwoord aan de aanvrager.
- **Respond to Webhook:** stuurt `_response` terug met statuscode `_status`.
- **Update groups:** schrijft daarna alle groepen terug naar de tabel.
- **Planner-code:** de planner (`schedule`, `applyStatus`) staat bovenaan elke Code-node die groepen wijzigt. Pas je de regels aan, doe dat dan in elke node, of genereer de JSON opnieuw.

---

## 5. Beveiliging

De webhooks zijn open: iedereen in het netwerk die de URL kent, kan ze aanroepen. Voor later kun je in de Webhook-nodes **Authentication → Header Auth** aanzetten. De site en de apparaten moeten die header dan meesturen.
