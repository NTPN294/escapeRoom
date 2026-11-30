import { Component, computed, inject, signal } from '@angular/core';
import { Game, Group } from '../../../sampledata/groups';
import { GroupService } from '../../services/group.service';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { activeGameIndex, formatTime, gameColumnIndexes, totalTime } from '../../shared/time';

@Component({
  selector: 'app-home',
  imports: [ConfirmDialog],
  templateUrl: './home.html',
  styleUrls: ['../../shared/group-table.css', './home.css']
})
export class Home {
  private readonly groupService = inject(GroupService);

  protected readonly groups = this.groupService.groups;
  protected readonly gameColumns = computed(() => gameColumnIndexes(this.groups()));

  protected readonly totalTime = totalTime;
  protected readonly formatTime = formatTime;
  protected readonly activeGameIndex = activeGameIndex;

  // Game op klaar / niet klaar zetten (met bevestiging)
  protected readonly pendingToggle = signal<{ group: Group; game: Game } | null>(null);

  protected askToggle(group: Group, game: Game): void {
    this.pendingToggle.set({ group, game });
  }

  protected confirmToggle(): void {
    const pending = this.pendingToggle();
    if (pending) {
      this.groupService.setGameCompleted(pending.group.id, pending.game.name, !pending.game.completed);
    }
    this.pendingToggle.set(null);
  }
}
