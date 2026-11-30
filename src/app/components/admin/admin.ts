import { Component, ElementRef, HostListener, computed, effect, inject, signal, viewChild } from '@angular/core';
import { Game, Group } from '../../../sampledata/groups';
import { GroupService } from '../../services/group.service';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { activeGameIndex, formatTime, gameColumnIndexes, totalTime } from '../../shared/time';

@Component({
  selector: 'app-admin',
  imports: [ConfirmDialog],
  templateUrl: './admin.html',
  styleUrls: ['../../shared/group-table.css', './admin.css']
})
export class Admin {
  private readonly groupService = inject(GroupService);

  protected readonly groups = this.groupService.groups;
  protected readonly games = this.groupService.games;
  protected readonly gameUsage = this.groupService.gameUsage;
  protected readonly gameColumns = computed(() => gameColumnIndexes(this.groups()));

  protected readonly totalTime = totalTime;
  protected readonly formatTime = formatTime;
  protected readonly activeGameIndex = activeGameIndex;

  // Popup
  protected readonly popupOpen = signal(false);
  /** null = nieuwe groep, anders het id van de groep die bewerkt wordt */
  protected readonly editingId = signal<number | null>(null);
  protected readonly formName = signal('');
  protected readonly formMembers = signal<string[]>([]);
  protected readonly formGames = signal<string[]>([]);

  protected openNew(): void {
    this.editingId.set(null);
    this.formName.set('');
    this.formMembers.set([]);
    this.formGames.set([]);
    this.gameMenuOpen.set(false);
    this.popupOpen.set(true);
  }

  protected openEdit(group: Group): void {
    this.editingId.set(group.id);
    this.formName.set(group.name);
    this.formMembers.set([...group.members]);
    this.formGames.set(group.games.map(g => g.name));
    this.gameMenuOpen.set(false);
    this.popupOpen.set(true);
  }

  protected closePopup(): void {
    this.popupOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  protected closeAllPopups(): void {
    this.closePopup();
    this.closeGamePopup();
  }

  // Popup: nieuwe game
  protected readonly gamePopupOpen = signal(false);
  protected readonly gameFormName = signal('');
  protected readonly gameFormDescription = signal('');
  protected readonly gameNameTaken = computed(() => {
    const name = this.gameFormName().trim().toLowerCase();
    return !!name && this.games().some(g => g.name.toLowerCase() === name);
  });

  protected openNewGame(): void {
    this.gameFormName.set('');
    this.gameFormDescription.set('');
    this.gamePopupOpen.set(true);
  }

  protected closeGamePopup(): void {
    this.gamePopupOpen.set(false);
  }

  protected onGameNameInput(event: Event): void {
    this.gameFormName.set((event.target as HTMLInputElement).value);
  }

  protected onGameDescriptionInput(event: Event): void {
    this.gameFormDescription.set((event.target as HTMLTextAreaElement).value);
  }

  protected saveGame(): void {
    const name = this.gameFormName().trim();
    if (!name || this.gameNameTaken()) {
      return;
    }
    this.groupService.addGame(name, this.gameFormDescription().trim());
    this.closeGamePopup();
  }

  protected onNameInput(event: Event): void {
    this.formName.set((event.target as HTMLInputElement).value);
  }

  protected addMember(input: HTMLInputElement): void {
    const name = input.value.trim();
    if (name && !this.formMembers().includes(name)) {
      this.formMembers.update(members => [...members, name]);
    }
    input.value = '';
    input.focus();
  }

  protected removeMember(name: string): void {
    this.formMembers.update(members => members.filter(m => m !== name));
  }

  // Games in de popup
  protected readonly gameMenuOpen = signal(false);
  protected readonly gameSearch = signal('');
  protected readonly filteredGames = computed(() => {
    const query = this.gameSearch().trim().toLowerCase();
    return this.games().filter(g => g.name.toLowerCase().includes(query));
  });

  private readonly gameSearchInput = viewChild<ElementRef<HTMLInputElement>>('gameSearchInput');

  constructor() {
    // Zoekbalk automatisch focussen zodra het menu opent
    effect(() => this.gameSearchInput()?.nativeElement.focus());
  }

  protected toggleGameMenu(): void {
    this.gameSearch.set('');
    this.gameMenuOpen.update(open => !open);
  }

  protected onGameSearch(event: Event): void {
    this.gameSearch.set((event.target as HTMLInputElement).value);
  }

  protected addGame(gameName: string): void {
    if (!this.formGames().includes(gameName)) {
      this.formGames.update(games => [...games, gameName]);
    }
    this.gameMenuOpen.set(false);
  }

  protected removeGame(gameName: string): void {
    this.formGames.update(games => games.filter(g => g !== gameName));
  }

  // Slepen om de volgorde te wijzigen (bovenste = Game 1)
  protected readonly dragIndex = signal<number | null>(null);
  protected readonly dragOverIndex = signal<number | null>(null);

  protected onDragStart(event: DragEvent, index: number): void {
    this.dragIndex.set(index);
    event.dataTransfer?.setData('text/plain', String(index));
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  protected onDragOver(event: DragEvent, index: number): void {
    event.preventDefault();
    this.dragOverIndex.set(index);
  }

  protected onDrop(event: DragEvent, index: number): void {
    event.preventDefault();
    const from = this.dragIndex();
    if (from !== null && from !== index) {
      this.formGames.update(games => {
        const result = [...games];
        const [moved] = result.splice(from, 1);
        result.splice(index, 0, moved);
        return result;
      });
    }
    this.onDragEnd();
  }

  protected onDragEnd(): void {
    this.dragIndex.set(null);
    this.dragOverIndex.set(null);
  }

  protected save(): void {
    const name = this.formName().trim();
    if (!name) {
      return;
    }
    const input = { name, members: this.formMembers(), gameNames: this.formGames() };
    const id = this.editingId();
    if (id === null) {
      this.groupService.addGroup(input);
    } else {
      this.groupService.updateGroup(id, input);
    }
    this.closePopup();
  }

  protected removeGroup(group: Group): void {
    if (confirm(`Weet je zeker dat je ${group.name} wilt verwijderen?`)) {
      this.groupService.removeGroup(group.id);
    }
  }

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
