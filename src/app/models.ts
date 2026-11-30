/** Een game zoals hij in de n8n-tabel `escaperoom_games` staat. */
export interface Game {
  id: number;
  name: string;
  description: string;
}

/** Een game die aan een groep gekoppeld is (opgeslagen als JSON in `escaperoom_groups.games`). */
export interface GroupGame {
  gameId: number;
  completed: boolean;
  /** Opgebouwde tijd in seconden, exclusief de lopende periode */
  timeSpent: number;
  /** ISO-tijdstip waarop de game (opnieuw) is gestart; null als hij niet loopt */
  startedAt: string | null;
}

/** Een groep zoals de n8n-webhook hem teruggeeft. */
export interface Group {
  id: number;
  name: string;
  members: string[];
  games: GroupGame[];
}

export interface GroupInput {
  name: string;
  members: string[];
  /** Game-ids in volgorde: de eerste is Game 1 */
  gameIds: number[];
}
