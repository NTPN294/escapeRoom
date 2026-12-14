import { Component, ElementRef, HostListener, computed, effect, inject, signal, viewChild } from '@angular/core';
import { N8N_PUBLIC_URL } from '../../api.config';
import { Game, Group, GroupGame } from '../../models';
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
  selector: 'app-admin',
  imports: [ConfirmDialog],
  templateUrl: './admin.html',
  styleUrls: ['../../shared/group-table.css', './admin.css']
})
export class Admin {
  private readonly groupService = inject(GroupService);

  protected readonly groups = this.groupService.groups;
  protected readonly games = this.groupService.games;
  protected readonly loading = this.groupService.loading;
  protected readonly gameUsage = this.groupService.gameUsage;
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

  // Klaar-link per game (voor het apparaat bij de game)
  protected readonly runningGroupByGame = this.groupService.runningGroupByGame;
  protected readonly copiedGameId = signal<number | null>(null);

  protected completeLink(gameId: number): string {
    return `${N8N_PUBLIC_URL}/game-complete?gameId=${gameId}`;
  }

  protected async copyLink(gameId: number): Promise<void> {
    const ok = await this.copyToClipboard(this.completeLink(gameId));
    if (!ok) {
      return;
    }
    this.copiedGameId.set(gameId);
    setTimeout(() => {
      if (this.copiedGameId() === gameId) {
        this.copiedGameId.set(null);
      }
    }, 2000);
  }

  /**
   * navigator.clipboard bestaat alleen op https of localhost. Draait de site via
   * http://<ip>, dan valt dit terug op een verborgen textarea + execCommand('copy').
   */
  private async copyToClipboard(text: string): Promise<boolean> {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // door naar de fallback
      }
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(textarea);

    if (!ok) {
      window.prompt('Kopiëren lukt niet automatisch, kopieer de link hier:', text);
    }
    return ok;
  }

  // Popup: groep toevoegen / bewerken
  protected readonly popupOpen = signal(false);
  /** null = nieuwe groep, anders het id van de groep die bewerkt wordt */
  protected readonly editingId = signal<number | null>(null);
  protected readonly formName = signal('');
  protected readonly formMembers = signal<string[]>([]);
  /** Game-ids in volgorde (bovenste = Game 1) */
  protected readonly formGames = signal<number[]>([]);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);

  protected openNew(): void {
    this.editingId.set(null);
    this.formName.set('');
    this.formMembers.set([]);
    this.formGames.set([]);
    this.openGroupPopup();
  }

  protected openEdit(group: Group): void {
    this.editingId.set(group.id);
    this.formName.set(group.name);
    this.formMembers.set([...group.members]);
    this.formGames.set(group.games.map(g => g.gameId));
    this.openGroupPopup();
  }

  private openGroupPopup(): void {
    this.gameMenuOpen.set(false);
    this.saveError.set(null);
    this.popupOpen.set(true);
  }

  protected closePopup(): void {
    this.popupOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  protected closeAllPopups(): void {
    if (this.saving()) {
      return;
    }
    this.closePopup();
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

  protected addGame(gameId: number): void {
    if (!this.formGames().includes(gameId)) {
      this.formGames.update(games => [...games, gameId]);
    }
    this.gameMenuOpen.set(false);
  }

  protected removeGame(gameId: number): void {
    this.formGames.update(games => games.filter(g => g !== gameId));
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

  protected async save(): Promise<void> {
    const name = this.formName().trim();
    if (!name || this.saving()) {
      return;
    }
    const input = { name, members: this.formMembers(), gameIds: this.formGames() };
    const id = this.editingId();
    this.saving.set(true);
    this.saveError.set(null);
    try {
      if (id === null) {
        await this.groupService.addGroup(input);
      } else {
        await this.groupService.updateGroup(id, input);
      }
      this.closePopup();
    } catch (err) {
      this.saveError.set((err as Error).message);
    } finally {
      this.saving.set(false);
    }
  }

  protected async removeGroup(group: Group): Promise<void> {
    if (!confirm(`Weet je zeker dat je ${group.name} wilt verwijderen?`)) {
      return;
    }
    try {
      await this.groupService.removeGroup(group.id);
    } catch (err) {
      this.groupService.error.set((err as Error).message);
    }
  }

  // Popup: nieuwe game
  protected readonly gamePopupOpen = signal(false);
  protected readonly gameFormName = signal('');
  protected readonly gameFormDescription = signal('');
  /** null = nieuwe game, anders het id van de game die bewerkt wordt */
  protected readonly gameEditingId = signal<number | null>(null);
  protected readonly gameNameTaken = computed(() => {
    const name = this.gameFormName().trim().toLowerCase();
    const editing = this.gameEditingId();
    return !!name && this.games().some(g => g.id !== editing && g.name.toLowerCase() === name);
  });

  protected openNewGame(): void {
    this.gameEditingId.set(null);
    this.gameFormName.set('');
    this.gameFormDescription.set('');
    this.saveError.set(null);
    this.gamePopupOpen.set(true);
  }

  protected openEditGame(game: Game): void {
    this.gameEditingId.set(game.id);
    this.gameFormName.set(game.name);
    this.gameFormDescription.set(game.description);
    this.saveError.set(null);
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

  protected async saveGame(): Promise<void> {
    const name = this.gameFormName().trim();
    if (!name || this.gameNameTaken() || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.saveError.set(null);
    try {
      const description = this.gameFormDescription().trim();
      const id = this.gameEditingId();
      if (id === null) {
        await this.groupService.addGame(name, description);
      } else {
        await this.groupService.updateGame(id, name, description);
      }
      this.closeGamePopup();
    } catch (err) {
      this.saveError.set((err as Error).message);
    } finally {
      this.saving.set(false);
    }
  }

  // Game verwijderen (met bevestiging)
  protected readonly pendingGameDelete = signal<Game | null>(null);

  protected async confirmDeleteGame(): Promise<void> {
    const game = this.pendingGameDelete();
    this.pendingGameDelete.set(null);
    if (!game) {
      return;
    }
    try {
      await this.groupService.deleteGame(game.id);
    } catch (err) {
      this.groupService.error.set((err as Error).message);
    }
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
