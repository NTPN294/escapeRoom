import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Group, groups as sampleGroups } from '../../sampledata/groups';
import { AvailableGame, availableGames } from '../../sampledata/games';
import { activeGameIndex } from '../shared/time';

export interface GroupInput {
  name: string;
  members: string[];
  gameNames: string[];
}

@Injectable({ providedIn: 'root' })
export class GroupService {
  private readonly _groups = signal<Group[]>(structuredClone(sampleGroups));

  readonly groups = this._groups.asReadonly();
  private readonly _games = signal<AvailableGame[]>(structuredClone(availableGames));
  readonly games = this._games.asReadonly();

  constructor() {
    // Elke seconde: de eerste niet-afgeronde game van elke groep telt 1 seconde op
    const timer = setInterval(() => this.tick(), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  private tick(): void {
    this._groups.update(groups =>
      groups.map(group => {
        const index = activeGameIndex(group);
        if (index === -1) {
          return group;
        }
        return {
          ...group,
          games: group.games.map((g, i) => (i === index ? { ...g, time: g.time + 1 } : g))
        };
      })
    );
  }

  addGame(name: string, description: string): void {
    const id = Math.max(0, ...this._games().map(g => g.id)) + 1;
    this._games.update(games => [...games, { id, name, description }]);
  }

  /** Aantal groepen per game */
  readonly gameUsage = computed(() => {
    const usage = new Map<string, number>();
    for (const group of this._groups()) {
      for (const game of group.games) {
        usage.set(game.name, (usage.get(game.name) ?? 0) + 1);
      }
    }
    return usage;
  });

  addGroup(input: GroupInput): void {
    const id = Math.max(0, ...this._groups().map(g => g.id)) + 1;
    const group: Group = {
      id,
      name: input.name,
      members: [...input.members],
      games: input.gameNames.map(name => ({ name, time: 0, completed: false }))
    };
    this._groups.update(groups => [...groups, group]);
  }

  /** Werkt een groep bij; bestaande games houden hun tijd en status. */
  updateGroup(groupId: number, input: GroupInput): void {
    this._groups.update(groups =>
      groups.map(group => {
        if (group.id !== groupId) {
          return group;
        }
        return {
          ...group,
          name: input.name,
          members: [...input.members],
          games: input.gameNames.map(
            name => group.games.find(g => g.name === name) ?? { name, time: 0, completed: false }
          )
        };
      })
    );
  }

  setGameCompleted(groupId: number, gameName: string, completed: boolean): void {
    this._groups.update(groups =>
      groups.map(group =>
        group.id !== groupId
          ? group
          : {
              ...group,
              games: group.games.map(g => (g.name === gameName ? { ...g, completed } : g))
            }
      )
    );
  }

  removeGroup(groupId: number): void {
    this._groups.update(groups => groups.filter(g => g.id !== groupId));
  }
}
