import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { WaterKind } from '../../util/water-kind.util';

let laneCount = 0;

/** The one small detail per water, drawn in flat shapes like the water itself. */
@Component({
  selector: 'app-water-prop',
  templateUrl: './water-prop.html',
  styleUrl: './water-prop.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WaterPropComponent {
  readonly kind = input.required<WaterKind>();
  protected readonly laneId = `water-lane-${laneCount++}`;
  protected readonly floats = Array.from({ length: 10 }, (_, index) => ({
    x: index * 15 + 1,
    red: index < 5,
  }));
}
