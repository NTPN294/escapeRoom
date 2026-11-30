import { Group } from '../../sampledata/groups';

export function totalTime(group: Group): number {
  return group.games.reduce((sum, game) => sum + game.time, 0);
}

/** Index van de game die nu loopt: de eerste die nog niet klaar is (-1 = alles klaar) */
export function activeGameIndex(group: Group): number {
  return group.games.findIndex(g => !g.completed);
}

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Indexen voor de game-kolommen: het hoogste aantal games van één groep */
export function gameColumnIndexes(groups: Group[]): number[] {
  return Array.from({ length: Math.max(0, ...groups.map(g => g.games.length)) }, (_, i) => i);
}
