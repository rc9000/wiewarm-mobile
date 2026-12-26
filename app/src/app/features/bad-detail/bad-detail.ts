import type { ResourceRef } from '@angular/core';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { IconComponent } from '../../shared/layout/icon/icon';
import { FavoriteButtonComponent } from '../../shared/layout/favorite-button/favorite-button.component';
import { LoadingErrorComponent } from '../../shared/layout/loading-error/loading-error';
import { NewsSectionComponent } from '../bad-overview/news-section/news-section';
import { BadResourceService } from '../../shared/services/bad.service';
import type { BadDetail } from '../../shared/services/interfaces/bad-detail.interface';
import type { BadItem } from '../../shared/services/interfaces/bad-item.interface';
import { AddressItemComponent } from './address-item/address-item';
import { AddressItemEditComponent } from './address-item/address-item-edit/address-item-edit.component';
import { ImgItemComponent } from './img-item/img-item';
import { PoolItemComponent } from './pool-item/pool-item';
import { WeatherItemComponent } from './weather-item/weather-item';
import { resolveImageUrl } from '../../shared/util/mappers/news-story.mapper.utils';
import { isOlderThanOneMonth } from '../../shared/util/date.util';
import { formatTemperatureRange } from '../../shared/util/temperature.util';
import { poolStatus } from '../../shared/util/pool-status.util';
import { AuthService } from '../../shared/services/auth/auth.service';
import { WeatherService } from '../../shared/services/weather.service';

@Component({
  selector: 'main[app-bad-detail]',
  templateUrl: './bad-detail.html',
  styleUrl: './bad-detail.scss',
  host: {
    role: 'main', // a11y
    class: 'bad-detail',
  },
  imports: [
    TitleCasePipe,
    RouterModule,
    LoadingErrorComponent,
    AddressItemComponent,
    AddressItemEditComponent,
    PoolItemComponent,
    WeatherItemComponent,
    IconComponent,
    FavoriteButtonComponent,
    ImgItemComponent,
    NewsSectionComponent,
  ],
})
export class BadDetailComponent {
  readonly badId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  private readonly title = inject(Title);

  private readonly detailService = inject(BadResourceService);
  private readonly authService = inject(AuthService);
  private readonly weatherService = inject(WeatherService);

  readonly detailResource: ResourceRef<BadDetail | undefined> =
    this.detailService.getDetailResource(this.badId);
  readonly detail = computed(() =>
    this.detailResource.hasValue() ? this.detailResource.value() : undefined,
  );

  /** One entry per basin; favourites belong to a basin, not to the whole bath. */
  private readonly badItems = computed<BadItem[]>(() =>
    this.detailService.getBadItems().filter((i) => i.badid_text === this.badId),
  );
  protected readonly kanton = computed(() => this.badItems()[0]?.kanton);
  /** The star next to the title, only where it is clear which basin it means. */
  protected readonly onlyItem = computed(() =>
    this.pools().length === 1 ? this.itemOf(this.pools()[0].beckenid) : null,
  );

  readonly canEdit = computed(() =>
    this.authService.canEdit(this.detail()?.badid),
  );

  readonly weatherLocation = computed(() => {
    const detail = this.detail();
    const latitude = detail?.ortlat;
    const longitude = detail?.ortlong;

    return latitude !== undefined && longitude !== undefined
      ? { latitude, longitude }
      : undefined;
  });

  readonly currentWeather = this.weatherService.getCurrentWeatherResource(
    this.weatherLocation,
  );

  readonly dynamicPageTitle = effect(() => {
    const name = this.detail()?.badname?.trim();
    if (name) {
      this.title.setTitle(`wiewarm.ch - ${name}`);
    }
  });

  protected itemOf(beckenid: number): BadItem | null {
    return this.badItems().find((i) => i.beckenid === beckenid) ?? null;
  }

  refetchDetail() {
    this.detailResource.reload();
  }

  readonly pools = computed(() => Object.values(this.detail()?.becken ?? {}));
  readonly commonStatus = computed(() => {
    const pools = this.pools();
    const status = pools[0] ? poolStatus(pools[0]) : null;
    return (status === 'geschlossen' || status === 'geöffnet') && pools.every(pool => poolStatus(pool) === status)
      ? status : null;
  });
  readonly measured = computed(() => {
    const pools = this.pools();
    const date = pools[0]?.date_pretty;
    return date && pools.every(pool => pool.date_pretty === date) ? date : null;
  });
  /** True when the shared reading in the header is from last season. */
  protected readonly stale = computed(() => this.pools().some(pool => isOlderThanOneMonth(pool.date)));
  readonly waterReading = computed(() => {
    const values = this.pools().map(pool => pool.temp);
    if (!this.measured() || !values.length || !values.every(value => value !== null)) return null;
    const low = Math.min(...values);
    const high = Math.max(...values);
    return formatTemperatureRange(low, high);
  });

  protected readonly failedPhoto = signal<string | null>(null);
  protected readonly cover = computed(() => {
    const image = this.detail()?.bilder?.[0];
    const url = resolveImageUrl(image?.image);
    return url && url !== this.failedPhoto() ? { url, alt: image?.text || this.detail()?.badname } : null;
  });
}
