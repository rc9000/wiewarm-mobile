import { Component, computed, input } from '@angular/core';
import type { BadDetailPool } from '../../../shared/services/interfaces/bad-detail.interface';
import { IconComponent } from "src/app/shared/layout/icon/icon";
import type { BadItem } from '../../../shared/services/interfaces/bad-item.interface';
import { FavoriteButtonComponent } from '../../../shared/layout/favorite-button/favorite-button.component';
import { isOlderThanOneMonth } from 'src/app/shared/util/date.util';
import { formatTemperature } from '../../../shared/util/temperature.util';
import { poolStatus } from '../../../shared/util/pool-status.util';

@Component({
  selector: 'li[app-pool-item]',
  imports: [IconComponent, FavoriteButtonComponent],
  styleUrls: ['./pool-item.scss'],
  templateUrl: './pool-item.html',
})
export class PoolItemComponent {
  readonly showStatus = input(true);
  readonly showDate = input(true);
  readonly pool = input.required<BadDetailPool>();
  /** The basin's list entry; with it the row gets its own star. */
  readonly item = input<BadItem | null>(null);

  protected readonly temperature = computed(() => {
    const temp = this.pool().temp;
    return temp === null ? null : formatTemperature(temp);
  });
  protected readonly stale = computed(() => isOlderThanOneMonth(this.pool().date));
  protected readonly status = computed(() => this.showStatus() ? poolStatus(this.pool()) : null);
}
