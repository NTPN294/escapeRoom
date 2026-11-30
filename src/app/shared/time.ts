import { Group, GroupGame } from '../models';

/** Gespeelde seconden van een game, inclusief de lopende periode. */
export function gameSeconds(game: GroupGame, now: number): number {
  const running = game.startedAt ? Math.max(0, (now - Date.parse(game.startedAt)) / 1000) : 0;
  return Math.floor(game.timeSpent + running);
}

export function totalSeconds(group: Group, now: number): number {
  return group.games.reduce((sum, game) => sum + gameSeconds(game, now), 0);
}

/** Index van de game die nu loopt (-1 = geen) */
export function activeGameIndex(group: Group): number {
  return group.games.findIndex(g => !!g.startedAt);
}

export type GroupStatus = 'running' | 'waiting' | 'done' | 'empty';

/**
 * running = speelt een game, waiting = volgende game is bezet door een andere groep,
 * done = alle games klaar, empty = geen games gekoppeld.
 */
export function groupStatus(group: Group): GroupStatus {
  if (!group.games.length) return 'empty';
  if (group.games.some(g => g.startedAt)) return 'running';
  return group.games.every(g => g.completed) ? 'done' : 'waiting';
}

/** Index van de game waarop een wachtende groep wacht (-1 = wacht niet) */
export function waitingGameIndex(group: Group): number {
  return groupStatus(group) === 'waiting' ? group.games.findIndex(g => !g.completed) : -1;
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
