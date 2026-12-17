import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';

import { CenlibMapButtonComponent } from './cenlib-map-button.component';
import { ShelfMappingService } from './services/shelf-mapping.service';

/**
 * Issue #153: on the live page the label vanished on hover. Our Material button reads its
 * hover/focus/pressed tint strength from these tokens, but our global theme stylesheet is
 * not loaded inside Primo, so they were undefined there and the tint went fully opaque, in
 * the same colour as the label. The button must carry the values itself.
 */
describe('CenlibMapButtonComponent — state-layer opacity (hover label)', () => {
  it('sets its own hover, focus and pressed opacities, under both token names', () => {
    TestBed.configureTestingModule({
      imports: [CenlibMapButtonComponent],
      providers: [
        { provide: MatDialog, useValue: { open: () => undefined } },
        { provide: ShelfMappingService, useValue: { hasMappingAsync: () => of(true), removeCutter: (s: string) => s } },
      ],
    });
    const fixture = TestBed.createComponent(CenlibMapButtonComponent);
    fixture.componentInstance.hostComponent = {
      location: { libraryCode: 'AC1', subLocationCode: 'CL1', mainLocation: 'x', subLocation: 'y', callNumber: '882 מננ' },
    };
    fixture.detectChanges();
    const button: HTMLElement = fixture.nativeElement.querySelector('button.cenlib-map-button');
    expect(button).withContext('button rendered').toBeTruthy();

    const style = getComputedStyle(button);
    const read = (name: string) => style.getPropertyValue(name).trim();
    for (const prefix of ['--mat-button-filled', '--mat-filled-button']) {
      expect(read(`${prefix}-hover-state-layer-opacity`)).withContext(prefix + ' hover').toBe('0.08');
      expect(read(`${prefix}-focus-state-layer-opacity`)).withContext(prefix + ' focus').toBe('0.12');
      expect(read(`${prefix}-pressed-state-layer-opacity`)).withContext(prefix + ' pressed').toBe('0.12');
    }
  });
});
