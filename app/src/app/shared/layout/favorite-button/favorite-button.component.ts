import { Component, inject, input } from '@angular/core';
import type { BadItem } from '../../services/interfaces/bad-item.interface';
import { FavoriteService } from '../../services/storage/favorite.service';
import { IconComponent } from '../icon/icon';

@Component({
  selector: 'app-favorite-button',
  imports: [IconComponent],
  template: `
    <button
      type="button"
      class="favorite-button"
      [disabled]="!item()"
      [attr.aria-label]="
        (item()?.becken ?? '') + (isFavorite() ? ' als Favorit entfernen' : ' als Favorit speichern')
      "
      (click)="toggle($event)"
    >
      <app-icon
        class="favorite-icon"
        [symbolId]="isFavorite() ? '#favorite_on' : '#favorite_off'"
      />
    </button>
  `,
  styleUrl: './favorite-button.component.scss',
})
export class FavoriteButtonComponent {
  readonly item = input<BadItem | null>(null);

  private readonly favoriteService = inject(FavoriteService);

  protected isFavorite(): boolean {
    const item = this.item();
    return item ? this.favoriteService.isFavorite(item) : false;
  }

  protected toggle(event: Event): void {
    event.stopPropagation();

    const item = this.item();
    if (!item) return;

    this.favoriteService.toggleFavorite(item);
  }
}
