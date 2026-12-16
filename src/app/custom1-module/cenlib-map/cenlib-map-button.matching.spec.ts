import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';

import { CenlibMapButtonComponent } from './cenlib-map-button.component';
import { ShelfMappingService } from './services/shelf-mapping.service';

/**
 * Issue #149, end to end through the button: a holding whose English display name Alma has
 * reworded must still show the Shelf Map, and the shelf lookup must use our canonical Hebrew
 * names (the mapping.csv keys), never the text Primo shows.
 */
describe('CenlibMapButtonComponent — matching by Alma code', () => {
  let fixture: ComponentFixture<CenlibMapButtonComponent>;
  let hasMapping: jasmine.Spy;

  const HE_LIB = 'הספרייה המרכזית סוראסקי';
  const HE_CL1 = "CL1 השאלה מוגבלת - קומה א'2 (ארונות 106,107,108)";

  function render(location: Record<string, string>): CenlibMapButtonComponent {
    hasMapping = jasmine.createSpy('hasMappingAsync').and.returnValue(of(true));
    TestBed.configureTestingModule({
      imports: [CenlibMapButtonComponent],
      providers: [
        { provide: MatDialog, useValue: { open: () => undefined } },
        {
          provide: ShelfMappingService,
          useValue: {
            hasMappingAsync: hasMapping,
            removeCutter: (cn: string) => cn.replace(/\s+[A-Za-zא-ת].*$/, '').trim(),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(CenlibMapButtonComponent);
    fixture.componentInstance.hostComponent = { location };
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('shows on the English UI after Alma reworded CL1, and looks up the Hebrew keys', () => {
    const button = render({
      libraryCode: 'AC1',
      mainLocation: 'Sourasky Central Library',
      subLocationCode: 'CL1',
      subLocation: 'CL1 Limited Loan. Reading room 1B – 1 st. floor (stacks 106,107,108)',
      callNumber: '882 מננ',
    });
    expect(hasMapping).toHaveBeenCalledWith(HE_LIB, HE_CL1, '882');
    expect(button.shouldShow).toBeTrue();
  });

  it('does the same lookup on the Hebrew UI', () => {
    const button = render({
      libraryCode: 'AC1',
      mainLocation: HE_LIB,
      subLocationCode: 'CL1',
      subLocation: HE_CL1 + ';',
      callNumber: '882 מננ',
    });
    expect(hasMapping).toHaveBeenCalledWith(HE_LIB, HE_CL1, '882');
    expect(button.shouldShow).toBeTrue();
  });

  it('still works by name when the host gives no codes', () => {
    const button = render({
      mainLocation: 'Sourasky Central Library',
      subLocation: 'Reading room 2 A - 2nd floor',
      callNumber: '933.1 LIV',
    });
    expect(hasMapping).toHaveBeenCalledWith(HE_LIB, "אולם קריאה ב'1, קומה שניה", '933.1');
    expect(button.shouldShow).toBeTrue();
  });

  it('stays hidden for a collection we do not map', () => {
    const button = render({
      libraryCode: 'AC1',
      mainLocation: 'Sourasky Central Library',
      subLocationCode: 'CR',
      subLocation: 'CR Rare Book Collection',
      callNumber: '100 ABC',
    });
    expect(hasMapping).not.toHaveBeenCalled();
    expect(button.shouldShow).toBeFalse();
  });
});
