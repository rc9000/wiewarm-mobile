import { LowerCasePipe, NgOptimizedImage, UpperCasePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type { BadItem } from 'src/app/shared/services/interfaces/bad-item.interface';
import { isOlderThanOneMonth } from 'src/app/shared/util/date.util';
import { stationLabel } from 'src/app/shared/util/station-label.util';

/** One station in the list. The name links to its page, the rest of the row shows it big at the top. */
@Component({
  selector: 'app-bad-item',
  templateUrl: './bad-item.html',
  styleUrl: './bad-item.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NgOptimizedImage, LowerCasePipe, UpperCasePipe],
  host: { role: 'listitem', '[class.is-focused]': 'focused()' },
})
export class BadItemComponent {
  readonly item = input.required<BadItem>();
  readonly focused = input(false);
  readonly selected = output<void>();

  protected readonly label = computed(() => stationLabel(this.item()));
  protected readonly stale = computed(() => isOlderThanOneMonth(this.item().date));
}
