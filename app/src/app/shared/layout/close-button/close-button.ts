import { ChangeDetectionStrategy, Component, output } from '@angular/core';

@Component({
  selector: 'app-close-button',
  template: `<button
    type="button"
    class="close-button"
    (click)="close()"
    [attr.aria-label]="'Schliessen'"
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 5l14 14M19 5L5 19" />
    </svg>
  </button> `,
  styleUrl: './close-button.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CloseButtonComponent {
  readonly closed = output<void>();
  readonly close = () => this.closed.emit();
}
