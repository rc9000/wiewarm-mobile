import type { ResourceRef } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { LoadingErrorComponent } from '../../shared/layout/loading-error/loading-error';
import { NewsSectionComponent } from './news-section/news-section';
import { ImpressionsSectionComponent } from './impressions-section/impressions-section';
import { BadResourceService } from '../../shared/services/bad.service';
import type { BadItem } from '../../shared/services/interfaces/bad-item.interface';
import { FavoriteService } from '../../shared/services/storage/favorite.service';
import { ListPreferencesService } from '../../shared/services/storage/list-preferences.service';
import {
  createBadSearchIndex,
  suggestBadSearchTerm,
  type BadSearchIndex,
} from '../../shared/util/bad-search.util';
import { isOlderThanOneMonth, isThisYear, toTimestamp } from '../../shared/util/date.util';
import { sortItems } from '../../shared/util/list.util';
import { formatTemperature } from '../../shared/util/temperature.util';
import { stationLabel } from '../../shared/util/station-label.util';
import { waterKind, waterProp } from '../../shared/util/water-kind.util';
import { StationFocusService } from '../../shared/services/station-focus.service';
import { FavoriteButtonComponent } from '../../shared/layout/favorite-button/favorite-button.component';
import { WaterHeroComponent } from '../../shared/layout/water-hero/water-hero';

import { SearchService } from '../../shared/services/search/search.service';
import { SearchQueryService } from '../../shared/services/search/search-query.service';
import { BadItemComponent } from './bad-item/bad-item';
import { FilterSortControlsComponent } from './filter-sort-controls/filter-sort-controls';

@Component({
  selector: 'main[app-bad-overview]',
  templateUrl: './bad-overview.html',
  styleUrl: './bad-overview.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    WaterHeroComponent,
    FavoriteButtonComponent,
    BadItemComponent,
    FilterSortControlsComponent,
    NewsSectionComponent,
    ImpressionsSectionComponent,
    LoadingErrorComponent,
  ],
  host: { role: 'main', class: 'bad-overview' },
  providers: [SearchService],
})
export class BadOverviewComponent {
  private readonly badService = inject(BadResourceService);
  private readonly overviewSearch = inject(SearchService);
  readonly listPreferences = inject(ListPreferencesService);
  readonly focus = inject(StationFocusService);
  protected readonly favoriteService = inject(FavoriteService);

  readonly badResource: ResourceRef<BadItem[] | undefined> =
    this.badService.badResource;
  readonly listHeading = computed(() =>
    this.listPreferences.filterField() === 'aktuell'
      ? 'Aktuelle Temperaturen'
      : 'Alle Temperaturen',
  );

  protected readonly search = inject(SearchQueryService);
  private readonly searchInput = this.search.query;
  private readonly isSearching = computed(() => this.searchInput() !== '');
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly searchIndex = signal<BadSearchIndex | null>(null);
  private searchIndexBuildId = 0;

  private readonly heroElement = viewChild('heroElement', {
    read: ElementRef<HTMLElement>,
  });
  protected readonly heroVisible = signal(true);

  constructor() {
    // The hits start right below the header, not behind the big number or the keyboard.
    afterRenderEffect(() => {
      if (this.isSearching()) this.list().nativeElement.scrollIntoView();
    });

    afterRenderEffect((onCleanup) => {
      const element = this.heroElement()?.nativeElement;
      if (!element) return;
      const observer = new IntersectionObserver(([entry]) =>
        this.heroVisible.set(entry.isIntersecting),
      );
      observer.observe(element);
      onCleanup(() => observer.disconnect());
    });

    effect(() => {
      const items = this.badService.getBadItems();
      const buildId = ++this.searchIndexBuildId;
      void createBadSearchIndex(items).then((index) => {
        if (buildId === this.searchIndexBuildId) {
          this.searchIndex.set(index);
        }
      });
    });
  }

  private readonly searchItems = computed(() => {
    const index = this.searchIndex();
    return index
      ? this.overviewSearch.search(index, this.searchInput())
      : this.badService.getBadItems();
  });

  readonly searchSuggestion = computed(() => {
    const index = this.searchIndex();
    return index && this.searchItems().length === 0
      ? suggestBadSearchTerm(index, this.searchInput())
      : null;
  });

  readonly filteredItems = computed(() => {
    let list = this.searchItems();

    // Custom filter (Fresh data, "nur aktuell")
    if (this.listPreferences.filterField() === 'aktuell') {
      list = list.filter((item) => isThisYear(item.date ?? null));
    }

    // Sort (renders the list)
    const sorted = sortItems(
      list,
      this.listPreferences.sortField() as keyof BadItem,
      this.listPreferences.sortDirection(),
    );
    // Readings from last summer say nothing about today.
    return [
      ...sorted.filter((item) => !isOlderThanOneMonth(item.date)),
      ...sorted.filter((item) => isOlderThanOneMonth(item.date)),
    ];
  });

  /** The list in one or two parts: current readings, then older ones below a heading of their own. */
  protected readonly listParts = computed(() => {
    const items = this.filteredItems();
    const split = items.findIndex((item) => isOlderThanOneMonth(item.date));
    if (split <= 0) return [{ older: false, items }];
    return [
      { older: false, items: items.slice(0, split) },
      { older: true, items: items.slice(split) },
    ];
  });

  /** Above the list, out of the way while searching. */
  protected readonly favorites = computed(() =>
    this.isSearching() ? [] : this.favoriteService.favoriteItems(),
  );

  /** The tapped station while it is listed, else the first search hit, the first favourite or the newest reading. */
  private readonly focusedItem = computed<BadItem | undefined>(() => {
    const listed = this.filteredItems();
    const items = listed.length ? listed : this.badService.getBadItems();
    const chosen = items.find((item) => item.beckenid === this.focus.beckenid());
    if (chosen) return chosen;
    if (listed.length && this.searchInput().trim()) return listed[0];
    return (
      items.find((item) => this.favoriteService.isFavorite(item)) ??
      items.reduce<BadItem | undefined>(
        (newest, item) =>
          newest && toTimestamp(newest.date, null) >= toTimestamp(item.date, null)
            ? newest
            : item,
        undefined,
      )
    );
  });

  protected readonly hero = computed(() => {
    const item = this.focusedItem();
    return item
      ? {
          item,
          ...stationLabel(item),
          kind: waterKind(item.becken, item.bad),
          prop: waterProp(item.becken, item.bad),
          temperature: formatTemperature(item.temp),
          stale: isOlderThanOneMonth(item.date),
        }
      : null;
  });

  protected scrollToHero(): void {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  }
}
