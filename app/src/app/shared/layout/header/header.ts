import {
  Component,
  computed,
  ElementRef,
  HostBinding,
  HostListener,
  inject,
  signal,
} from '@angular/core';
import type { AfterViewInit } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { IconComponent } from '../icon/icon';
import { AuthDialogComponent } from '../auth-dialog/auth-dialog';
import { MenuBarComponent } from '../menu-bar/menu-bar';
import { AuthService } from '../../services/auth/auth.service';
import { SearchQueryService } from '../../services/search/search-query.service';

@Component({
  selector: 'header[app-header]',
  templateUrl: './header.html',
  styleUrls: ['./header.scss'],
  imports: [RouterLink, IconComponent, MenuBarComponent, AuthDialogComponent],
  host: {
    role: 'banner', // a11y: Landmark
    class: 'app-header',
  },
})
export class HeaderComponent implements AfterViewInit {
  protected title = 'wiewarm.ch';

  protected readonly auth = inject(AuthService);
  protected readonly showLogin = signal(false);

  protected readonly search = inject(SearchQueryService);
  protected readonly searchFocused = signal(false);
  private readonly router = inject(Router);
  private readonly onOverview = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.split(/[?#]/)[0] === '/'),
    ),
    { initialValue: true },
  );
  /** Stays open while it filters the list, also without focus. */
  protected readonly searchOpen = computed(
    () => this.searchFocused() || (this.onOverview() && this.search.query() !== ''),
  );

  protected onSearch(value: string) {
    this.search.query.set(value);
    if (!this.onOverview()) void this.router.navigateByUrl('/');
  }

  protected closeSearch(input: HTMLInputElement) {
    this.search.query.set('');
    this.searchFocused.set(false);
    input.blur();
  }

  openLogin() {
    this.showLogin.set(true);
  }

  closeLogin() {
    this.showLogin.set(false);
  }

  private readonly elRef = inject(ElementRef<HTMLElement>);

  private lastScrollY = 0;
  private readonly nearTopPx = 8;
  private readonly minDeltaPx = 4;

  @HostBinding('class.is-hidden')
  protected isHidden = false;

  ngAfterViewInit(): void {
    this.updateHeaderHeight();
    this.lastScrollY = window.scrollY || 0;
  }

  /**
   * The component uses a CSS custom property `--app-header-height` to communicate its height to the rest of the application.
   * The header automatically hides when the user scrolls down more than {@link minDeltaPx} pixels and is not near the top,
   * and shows when the user scrolls up or is within {@link nearTopPx} pixels from the top.
   */
  @HostListener('window:resize')
  onResize = () => this.updateHeaderHeight();

  @HostListener('window:scroll')
  onScroll() {
    const current = window.scrollY || 0;
    const delta = current - this.lastScrollY;
    const hide = !this.isNearTop(current) && delta > this.minDeltaPx;
    const show = this.isNearTop(current) || delta < -this.minDeltaPx;

    if (hide && !this.searchOpen()) this.isHidden = true;
    if (show) this.isHidden = false;

    this.lastScrollY = current;
  }

  private updateHeaderHeight() {
    const height = this.elRef.nativeElement.offsetHeight;
    document.documentElement.style.setProperty(
      '--app-header-height',
      `${height}px`,
    );
  }

  private isNearTop(scrollY: number) {
    return scrollY < this.nearTopPx;
  }
}
