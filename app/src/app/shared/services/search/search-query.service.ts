import { Injectable, signal } from '@angular/core';

/** What is typed into the header's search field; the overview filters its list by it. */
@Injectable({ providedIn: 'root' })
export class SearchQueryService {
  readonly query = signal('');
}
