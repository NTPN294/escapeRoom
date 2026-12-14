import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL, POLL_INTERVAL_MS } from '../api.config';
import { Game, Group, GroupInput } from '../models';

/**
 * Praat met de n8n-webhooks. Zie docs/n8n-backend.md voor de endpoints.
 */
@Injectable({ providedIn: 'root' })
export class GroupService {
  private readonly http = inject(HttpClient);

  private readonly _groups = signal<Group[]>([]);
  private readonly _games = signal<Game[]>([]);

  readonly groups = this._groups.asReadonly();
  readonly games = this._games.asReadonly();

  /** true tot de eerste keer data binnen is */
  readonly loading = signal(true);
  /** Foutmelding als n8n niet bereikbaar is */
  readonly error = signal<string | null>(null);

  /** Huidige tijd (ms), tikt elke seconde zodat lopende games live optellen */
  readonly now = signal(Date.now());

  readonly gameById = computed(() => new Map(this._games().map(g => [g.id, g])));

  /** Welke groep speelt welke game nu (game-id → groep) */
  readonly runningGroupByGame = computed(() => {
    const map = new Map<number, Group>();
    for (const group of this._groups()) {
      const running = group.games.find(g => g.startedAt);
      if (running) {
        map.set(running.gameId, group);
      }
    }
    return map;
  });

  /** Aantal groepen per game-id */
  readonly gameUsage = computed(() => {
    const usage = new Map<number, number>();
    for (const group of this._groups()) {
      for (const game of group.games) {
        usage.set(game.gameId, (usage.get(game.gameId) ?? 0) + 1);
      }
    }
    return usage;
  });

  constructor() {
    this.refresh();
    const clock = setInterval(() => this.now.set(Date.now()), 1000);
    const poll = setInterval(() => this.refresh(), POLL_INTERVAL_MS);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(clock);
      clearInterval(poll);
    });
  }

  gameName(gameId: number): string {
    return this.gameById().get(gameId)?.name ?? 'Onbekende game';
  }

  /** Haalt games en groepen opnieuw op bij n8n. */
  async refresh(): Promise<void> {
    try {
      const [games, groups] = await Promise.all([
        firstValueFrom(this.http.get<{ games: Game[] }>(`${API_BASE_URL}/games`)),
        firstValueFrom(this.http.get<{ groups: Group[] }>(`${API_BASE_URL}/groups`))
      ]);
      this._games.set(games.games ?? []);
      this._groups.set(groups.groups ?? []);
      this.error.set(null);
    } catch (err) {
      this.error.set(this.describeError(err));
    } finally {
      this.loading.set(false);
    }
  }

  addGame(name: string, description: string): Promise<void> {
    return this.post('/games', { name, description });
  }

  updateGame(id: number, name: string, description: string): Promise<void> {
    return this.post('/games/update', { id, name, description });
  }

  /** Verwijdert de game en haalt hem ook uit alle groepen die hem hadden. */
  deleteGame(id: number): Promise<void> {
    return this.post('/games/delete', { id });
  }

  addGroup(input: GroupInput): Promise<void> {
    return this.post('/groups', input);
  }

  updateGroup(id: number, input: GroupInput): Promise<void> {
    return this.post('/groups/update', { id, ...input });
  }

  removeGroup(id: number): Promise<void> {
    return this.post('/groups/delete', { id });
  }

  setGameCompleted(groupId: number, gameId: number, completed: boolean): Promise<void> {
    return this.post('/game-status', { groupId, gameId, completed });
  }

  /** POST naar n8n en daarna alles opnieuw ophalen. Gooit een Error met leesbare tekst bij falen. */
  private async post(path: string, body: unknown): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${API_BASE_URL}${path}`, body));
    } catch (err) {
      throw new Error(this.describeError(err));
    }
    await this.refresh();
  }

  private describeError(err: unknown): string {
    const status = (err as { status?: number })?.status;
    // Foutmelding die n8n zelf meestuurt, bijv. { ok: false, error: '...' }
    const serverMessage = (err as { error?: { error?: string } })?.error?.error;
    if (serverMessage) {
      return serverMessage;
    }
    if (status === 0) {
      return 'Kan n8n niet bereiken. Draait n8n en staan de workflows op actief?';
    }
    if (status === 404) {
      return 'Webhook niet gevonden (404). Is de workflow actief en klopt het pad?';
    }
    if (status) {
      return `n8n gaf een fout terug (status ${status}).`;
    }
    return 'Er ging iets mis bij het verbinden met n8n.';
  }
}
