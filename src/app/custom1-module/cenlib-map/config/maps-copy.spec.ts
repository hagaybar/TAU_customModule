import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { CenlibMapDialogComponent } from '../cenlib-map-dialog/cenlib-map-dialog.component';
import { ShelfMappingService } from '../services/shelf-mapping.service';
import { LIBRARY_CONFIG } from './library.config';
import { logBootBanner } from '../../../services/debug.util';
import { ingestMapsSwitch, mapsBannerLine } from './maps-copy';

/**
 * Issue #168: `tauMaps=sandbox` in the Primo address makes the Shelf Map read the
 * practice copy's data in that browser tab.
 *
 * Boundaries: which addresses the add-on asks for, and what the map window shows.
 * A page load is `ingestMapsSwitch(<the address's query>)`, as at bootstrap.
 */
const LIVE = 'https://d3h8i7y9p8lyw7.cloudfront.net';
const SANDBOX = 'https://d29ni316d51tfx.cloudfront.net';
const CSV =
  'libraryName,libraryNameHe,collectionName,collectionNameHe,rangeStart,rangeEnd,svgCode,description,descriptionHe,floor,shelfLabel,shelfLabelHe,notes,notesHe\n' +
  'Test Library,,Test Collection,,000,999,X_0,Section,,1,,,,\n';
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect id="X_0" width="5" height="5"/></svg>';

describe('the maps switch in the address (#168)', () => {
  let http: HttpTestingController;
  let originalLang: string | null;

  beforeEach(() => {
    sessionStorage.clear();
    // Opening the map window reports usage: never let a test reach the real statistics.
    spyOn(window, 'fetch').and.returnValue(Promise.resolve(new Response('{}')));
    originalLang = document.documentElement.getAttribute('lang');
    TestBed.configureTestingModule({
      imports: [CenlibMapDialogComponent, HttpClientTestingModule, NoopAnimationsModule],
      providers: [
        { provide: MatDialogRef, useValue: { close: () => {} } },
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            callNumber: '500',
            rawCallNumber: '500 ABC',
            libraryName: 'Test Library',
            collectionName: 'Test Collection',
            svgPath: LIBRARY_CONFIG[0].svgPath,
          },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    sessionStorage.clear();
    ingestMapsSwitch('');
    if (originalLang === null) document.documentElement.removeAttribute('lang');
    else document.documentElement.setAttribute('lang', originalLang);
  });

  /** The one shelf-table request a load makes; answers which copy it went to. */
  function shelfTableHost(): string {
    TestBed.inject(ShelfMappingService).loadMappings().subscribe();
    const req = http.expectOne((r) => r.url.endsWith('/data/mapping.csv'));
    req.flush(CSV);
    return new URL(req.request.url).origin;
  }

  function openMap(lang = 'en'): ComponentFixture<CenlibMapDialogComponent> {
    document.documentElement.setAttribute('lang', lang);
    const fixture = TestBed.createComponent(CenlibMapDialogComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('without the switch, reads the live shelf table', () => {
    ingestMapsSwitch('?vid=972TAU_INST:NDE_TEST&lang=en');
    expect(shelfTableHost()).toBe(LIVE);
  });

  it('with tauMaps=sandbox, reads the sandbox shelf table', () => {
    ingestMapsSwitch('?vid=972TAU_INST:NDE_TEST&tauMaps=sandbox');
    expect(shelfTableHost()).toBe(SANDBOX);
  });

  it('remembers the choice on the next page load, after Primo dropped the word', () => {
    ingestMapsSwitch('?tauMaps=sandbox');
    ingestMapsSwitch('?query=any,contains,history');
    expect(shelfTableHost()).toBe(SANDBOX);
  });

  it('remembers it for this tab only: nothing is left in localStorage', () => {
    const before = JSON.stringify(localStorage);
    ingestMapsSwitch('?tauMaps=sandbox');
    expect(JSON.stringify(localStorage)).toBe(before);
  });

  it('tauMaps=live ends it, also for later page loads', () => {
    ingestMapsSwitch('?tauMaps=sandbox');
    ingestMapsSwitch('?tauMaps=live');
    ingestMapsSwitch('');
    expect(shelfTableHost()).toBe(LIVE);
  });

  ['', 'SANDBOX', 'sandbox2', '1', 'https://example.org', '//example.org'].forEach((value) => {
    it(`any other value ("${value}") means live`, () => {
      ingestMapsSwitch(`?tauMaps=${encodeURIComponent(value)}`);
      expect(shelfTableHost()).toBe(LIVE);
    });
  });

  it('a value planted in the tab storage is never used as an address', () => {
    ingestMapsSwitch('?tauMaps=sandbox');
    for (const key of Object.keys(sessionStorage)) sessionStorage.setItem(key, 'https://example.org');
    ingestMapsSwitch('');
    expect(shelfTableHost()).toBe(LIVE);
  });

  it('works for this page load when the browser blocks storage', () => {
    spyOn(Storage.prototype, 'setItem').and.throwError('blocked');
    ingestMapsSwitch('?tauMaps=sandbox');
    expect(shelfTableHost()).toBe(SANDBOX);
  });

  it('a failed sandbox read gives no shelves and never asks for the packed copy of live data', () => {
    ingestMapsSwitch('?tauMaps=sandbox');
    spyOn(console, 'error');
    let found = -1;
    TestBed.inject(ShelfMappingService).loadMappings().subscribe((m) => (found = m.length));
    http.expectOne(`${SANDBOX}/data/mapping.csv`).error(new ProgressEvent('error'));
    http.verify();
    expect(found).toBe(0);
  });

  ([['en', 'practice'], ['he', 'סביבת ניסוי']] as const).forEach(([lang, words]) => {
    it(`the map window takes the floor plan from the sandbox and says SANDBOX (${lang})`, () => {
      ingestMapsSwitch('?tauMaps=sandbox');
      const fixture = openMap(lang);
      http.expectOne(`${SANDBOX}/data/mapping.csv`).flush(CSV);
      fixture.detectChanges();
      http.expectOne(`${SANDBOX}/maps/floor_1.svg`).flush(SVG);
      fixture.detectChanges();
      http.verify();
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('SANDBOX');
      expect(text).toContain(words);
    });
  });

  it('a failed sandbox floor plan shows no map, not the packed one', () => {
    ingestMapsSwitch('?tauMaps=sandbox');
    spyOn(console, 'error');
    const fixture = openMap();
    http.expectOne(`${SANDBOX}/data/mapping.csv`).flush(CSV);
    fixture.detectChanges();
    http.expectOne(`${SANDBOX}/maps/floor_1.svg`).error(new ProgressEvent('error'));
    fixture.detectChanges();
    http.verify();
    expect((fixture.nativeElement as HTMLElement).querySelector('tau-shelf-map-svg svg')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('could not be loaded');
  });

  describe('what the browser console says when the page starts', () => {
    function consoleText(search: string, showWhenLive: boolean): string {
      const log = spyOn(console, 'log');
      ingestMapsSwitch(search);
      logBootBanner(mapsBannerLine(showWhenLive));
      expect(log).toHaveBeenCalledTimes(1);
      return log.calls.mostRecent().args.join(' ');
    }

    it('sandbox on: says so, and how to go back, even where logging is off', () => {
      const text = consoleText('?tauMaps=sandbox', false);
      expect(text).toContain('[TAU] custom module');
      expect(text).toContain('maps: SANDBOX');
      expect(text).toContain('&tauMaps=live');
    });

    it('live, where logging is on (the test view): says how to switch to the sandbox', () => {
      const text = consoleText('', true);
      expect(text).toContain('maps: live');
      expect(text).toContain('&tauMaps=sandbox');
    });

    it('live, where logging is off (patrons): says nothing about the switch', () => {
      expect(consoleText('', false)).not.toContain('tauMaps');
    });
  });

  it('without the switch, the map window reads live and has no SANDBOX label', () => {
    ingestMapsSwitch('');
    const fixture = openMap();
    http.expectOne(`${LIVE}/data/mapping.csv`).flush(CSV);
    fixture.detectChanges();
    http.expectOne(`${LIVE}/maps/floor_1.svg`).flush(SVG);
    fixture.detectChanges();
    http.verify();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('SANDBOX');
  });
});
