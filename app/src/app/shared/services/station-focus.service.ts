import { Injectable, signal } from '@angular/core';

/** The station shown big on the overview. Kept while the app is open, so it is still there after a detail page. */
@Injectable({ providedIn: 'root' })
export class StationFocusService {
  readonly beckenid = signal<number | null>(null);
}
