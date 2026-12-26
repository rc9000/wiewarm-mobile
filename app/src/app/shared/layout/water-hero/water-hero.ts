import type { ElementRef } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  NgZone,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../services/storage/theme.service';
import { formatTemperature } from '../../util/temperature.util';
import type { WaterKind, WaterProp } from '../../util/water-kind.util';
import { waterWarmth } from '../../util/water-kind.util';
import type { Reflection, WaterRenderer } from '../../util/water-renderer.util';
import { createWaterRenderer } from '../../util/water-renderer.util';
import { WaterPropComponent } from './water-prop';

/** The brand element: a big, perfectly still temperature standing on water that carries its moving reflection. */
@Component({
  selector: 'app-water-hero',
  templateUrl: './water-hero.html',
  styleUrl: './water-hero.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, WaterPropComponent],
})
export class WaterHeroComponent {
  readonly name = input.required<string>();
  readonly place = input.required<string>();
  readonly canton = input('');
  /** Measuring time as shown, for example «heute, 13:59». */
  readonly measured = input.required<string>();
  readonly date = input<string>();
  readonly stale = input(false);
  readonly temperature = input.required<number>();
  readonly kind = input.required<WaterKind>();
  readonly prop = input.required<WaterProp | null>();
  readonly link = input.required<string>();

  protected readonly value = computed(() => formatTemperature(this.temperature()));

  private readonly theme = inject(ThemeService);
  private readonly zone = inject(NgZone);
  private readonly digits = viewChild.required<ElementRef<HTMLElement>>('digits');
  private readonly water = viewChild.required<ElementRef<HTMLCanvasElement>>('water');
  private readonly renderer = signal<WaterRenderer | null>(null);

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Outside the zone, otherwise every animation frame would trigger change detection.
    afterNextRender(() => this.zone.runOutsideAngular(() => this.start(destroyRef)));

    afterRenderEffect((onCleanup) => {
      const renderer = this.renderer();
      const kind = this.kind();
      const value = this.value();
      const warmth = waterWarmth(this.temperature());
      this.theme.darkMode();
      if (!renderer) return;

      let current = true;
      onCleanup(() => (current = false));
      this.zone.runOutsideAngular(() => {
        const show = () => {
          if (current) renderer.show(kind, warmth, this.readReflection());
        };
        const { font } = this.readReflection();
        // Draw the reflection only once the web font is there, otherwise it would show other digits than the number.
        if (document.fonts.check(font, value)) show();
        else document.fonts.load(font, value).then(show, show);
      });
    });
  }

  private start(destroyRef: DestroyRef): void {
    const canvas = this.water().nativeElement;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const options = { still: motion.matches };
    this.renderer.set(createWaterRenderer(canvas, options));
    if (!this.renderer()) return;

    const redraw = () => this.renderer()?.resize(this.readReflection());
    const onMotionChange = () => {
      options.still = motion.matches;
      redraw();
    };
    const observer = new ResizeObserver(redraw);
    observer.observe(canvas);
    motion.addEventListener('change', onMotionChange);
    // Browsers take the context away to save memory, mostly on phones. The flat colour stands in until it is back.
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault(); // otherwise it never comes back
      canvas.hidden = true;
      this.renderer()?.destroy();
      this.renderer.set(null);
    });
    canvas.addEventListener('webglcontextrestored', () => {
      canvas.hidden = false;
      this.renderer.set(createWaterRenderer(canvas, options));
    });
    destroyRef.onDestroy(() => {
      observer.disconnect();
      motion.removeEventListener('change', onMotionChange);
      this.renderer()?.destroy();
    });
  }

  /** Reads where the browser placed each character, so the reflection meets the number exactly. */
  private readReflection(): Reflection {
    const digits = this.digits().nativeElement;
    const style = getComputedStyle(digits);
    const left = this.water().nativeElement.getBoundingClientRect().left;
    const node = digits.firstChild;
    const range = document.createRange();
    const glyphs = node
      ? (node.textContent ?? '').split('').map((char, index) => {
          range.setStart(node, index);
          range.setEnd(node, index + 1);
          return { char, x: range.getBoundingClientRect().left - left };
        })
      : [];
    return {
      glyphs,
      font: `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
      fontSize: Number.parseFloat(style.fontSize),
      light: this.theme.darkMode(),
    };
  }
}
