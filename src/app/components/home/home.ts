import { Component, computed, inject, signal } from '@angular/core';
import { Group, GroupGame } from '../../models';
import { GroupService } from '../../services/group.service';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import {
  activeGameIndex,
  formatTime,
  gameColumnIndexes,
  gameSeconds,
  groupStatus,
  totalSeconds,
  waitingGameIndex
} from '../../shared/time';

@Component({
  selector: 'app-home',
  imports: [ConfirmDialog],
  templateUrl: './home.html',
  styleUrls: ['../../shared/group-table.css', './home.css']
})
export class Home {
  private readonly groupService = inject(GroupService);

  protected readonly groups = this.groupService.groups;
  protected readonly loading = this.groupService.loading;
  protected readonly gameColumns = computed(() => gameColumnIndexes(this.groups()));

  protected readonly formatTime = formatTime;
  protected readonly activeGameIndex = activeGameIndex;
  protected readonly waitingGameIndex = waitingGameIndex;
  protected readonly groupStatus = groupStatus;

  protected gameName(gameId: number): string {
    return this.groupService.gameName(gameId);
  }

  protected gameTime(game: GroupGame): number {
    return gameSeconds(game, this.groupService.now());
  }

  protected totalTime(group: Group): number {
    return totalSeconds(group, this.groupService.now());
  }

  // Game op klaar / niet klaar zetten (met bevestiging)
  protected readonly pendingToggle = signal<{ group: Group; game: GroupGame } | null>(null);

  protected askToggle(group: Group, game: GroupGame): void {
    this.pendingToggle.set({ group, game });
  }

  protected async confirmToggle(): Promise<void> {
    const pending = this.pendingToggle();
    this.pendingToggle.set(null);
    if (!pending) {
      return;
    }
    try {
      await this.groupService.setGameCompleted(pending.group.id, pending.game.gameId, !pending.game.completed);
    } catch (err) {
      this.groupService.error.set((err as Error).message);
    }
  }
}
