import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BadResourceService } from '../../shared/services/bad.service';
import { AuthService } from '../../shared/services/auth/auth.service';
import { WeatherService } from '../../shared/services/weather.service';
import { NewsSectionComponent } from '../bad-overview/news-section/news-section';
import { BadDetailComponent } from './bad-detail';

describe('BadDetail layout', () => {
  const station = {
    badname: 'Freibad Meierwiesen',
    ort: 'Wetzikon',
    email: 'reservierungen-fuer-schwimmunterricht@example.ch',
    becken: {
      1: { beckenid: 1, beckenname: 'Nichtschwimmerübungsbecken', temp: 23, status: 'geöffnet', date_pretty: '17.09.' },
    },
  };

  let data = { ...station, becken: Object.values(station.becken), bilder: [] as { image: string; text: string }[] };

  let badItems: object[] = [];

  beforeEach(() => {
    badItems = [];
    data = { ...station, becken: Object.values(station.becken), bilder: [] };
    TestBed.configureTestingModule({
      imports: [BadDetailComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { canEdit: () => false } },
        { provide: WeatherService, useValue: { getCurrentWeatherResource: () => ({ value: () => undefined }) } },
        { provide: BadResourceService, useValue: {
          getBadItems: () => badItems,
          getDetailResource: () => ({
            value: () => data, hasValue: () => true, isLoading: () => false, error: () => undefined,
          }),
        } },
      ],
    }).overrideComponent(BadDetailComponent, {
      remove: { imports: [NewsSectionComponent] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
  });

  it('groups a shared reading and status and shows the station photo', () => {
    const pool = { ...station.becken[1], status: 'geschlossen' };
    data.becken = [pool, { ...pool, beckenid: 2 }];
    data.bilder = [{ image: 'test.jpg', text: 'Becken am Fluss' }];
    const fixture = TestBed.createComponent(BadDetailComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('.station-status')?.textContent).toContain('Alle 2 Becken geschlossen');
    expect(host.querySelector('.station-reading')?.textContent).toContain('Stand 17.09.');
    expect(host.querySelector('.station-photo')?.getAttribute('alt')).toBe('Becken am Fluss');
    expect(host.querySelector('li')?.textContent).not.toContain('geschlossen');
    host.querySelector('img')?.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(host.querySelector('.station-photo')).toBeNull();
  });

  it('keeps mixed status and measurement dates next to the individual readings', () => {
    data.becken.push({ ...station.becken[1], beckenid: 2, status: 'geschlossen', date_pretty: '15.08.' });
    const fixture = TestBed.createComponent(BadDetailComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('.station-status, .station-reading, .station-photo')).toBeNull();
    expect(host.querySelectorAll('li')[1].textContent).toContain('geschlossen');
    expect(host.querySelectorAll('li')[1].textContent).toContain('15.08.');
  });

  it('marks a reading from last season and does not call the bath open', () => {
    const pool = { ...station.becken[1], date: '2020-09-17 12:00:00' };
    data.becken = [pool, { ...pool, beckenid: 2 }];
    const fixture = TestBed.createComponent(BadDetailComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.textContent).not.toContain('geöffnet');
    expect(host.querySelector('.station-reading.is-stale')?.textContent).toContain('älter als ein Monat');
  });

  it('gives every basin of a bath its own star', () => {
    data.becken.push({ ...station.becken[1], beckenid: 2 });
    badItems = [1, 2].map((beckenid) => ({ beckenid, becken: 'Becken ' + beckenid, badid_text: '' }));
    const fixture = TestBed.createComponent(BadDetailComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('.station-title app-favorite-button')).toBeNull();
    const labels = [...host.querySelectorAll('li button')].map((button) => button.getAttribute('aria-label'));
    expect(labels).toEqual(['Becken 1 als Favorit speichern', 'Becken 2 als Favorit speichern']);
  });

  for (const width of [320, 768, 965, 1440, 2048]) {
    it(`aligns measurements and fits contact details at ${width}px`, () => {
      const fixture = TestBed.createComponent(BadDetailComponent);
      const host: HTMLElement = fixture.nativeElement;
      host.style.width = width + 'px';
      fixture.detectChanges();
      const element = (selector: string) => host.querySelector<HTMLElement>(selector)!;
      const bounds = (selector: string) => element(selector).getBoundingClientRect();

      expect(element('h1').textContent).toContain(station.badname);
      expect(element('ul > li').textContent).toContain('23');
      expect(host.scrollWidth).toBeLessThanOrEqual(width);
      expect(bounds('.temperature').right).toBeCloseTo(bounds('#becken-heading').right, 0);
      expect(bounds('.description').right).toBeLessThanOrEqual(bounds('.reading').left);
      if (width < 864) {
        expect(bounds('#address-heading').top).toBeGreaterThan(bounds('li').bottom);
      } else {
        expect(bounds('#address-heading').left).toBeGreaterThan(bounds('#becken-heading').right);
      }
      const back = element('.back-link');
      back.focus();
      expect(document.activeElement).toBe(back);
      expect(back.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    });
  }
});
