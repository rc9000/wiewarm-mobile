import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { WaterKind } from '../../util/water-kind.util';

/** The one red detail per water, cut out of the printed concept: swimmer, buoy or lane line. */
@Component({
  selector: 'app-water-prop',
  templateUrl: './water-prop.html',
  styleUrl: './water-prop.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WaterPropComponent {
  readonly kind = input.required<WaterKind>();
}
