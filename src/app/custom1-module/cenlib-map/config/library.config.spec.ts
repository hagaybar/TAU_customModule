import { findLibraryConfig, findLocationConfig, LIBRARY_CONFIG } from './library.config';

/**
 * Issue #149: the Shelf Map button vanished on the English UI after Alma's English name for CL1
 * gained the word "stacks". Lookups now go by Alma code first and fall back to names.
 */
describe('library.config lookups', () => {
  const sourasky = LIBRARY_CONFIG[0];
  const RENAMED_CL1 = 'CL1 Limited Loan. Reading room 1B – 1 st. floor (stacks 106,107,108)';

  describe('findLibraryConfig', () => {
    it('finds the library by its Alma code, whatever the name says', () => {
      expect(findLibraryConfig('Some Renamed Library', 'AC1')).toBe(sourasky);
    });

    it('falls back to the Hebrew or English name when no code is given', () => {
      expect(findLibraryConfig('הספרייה המרכזית סוראסקי')).toBe(sourasky);
      expect(findLibraryConfig('Sourasky Central Library', '')).toBe(sourasky);
    });

    it('falls back to the name when the code is unknown', () => {
      expect(findLibraryConfig('Sourasky Central Library', 'ZZZ')).toBe(sourasky);
    });

    it('finds nothing when neither code nor name match', () => {
      expect(findLibraryConfig('Other Library', 'ZZZ')).toBeUndefined();
    });
  });

  describe('findLocationConfig', () => {
    it('finds CL1 by code even though its English display name was reworded', () => {
      const loc = findLocationConfig(sourasky, RENAMED_CL1, 'CL1');
      expect(loc?.code).toBe('CL1');
      expect(loc?.nameHe).toBe("CL1 השאלה מוגבלת - קומה א'2 (ארונות 106,107,108)");
    });

    it('gives the same location for the Hebrew and the English holding', () => {
      const he = findLocationConfig(sourasky, "CL1 השאלה מוגבלת - קומה א'2 (ארונות 106,107,108)", 'CL1');
      const en = findLocationConfig(sourasky, RENAMED_CL1, 'CL1');
      expect(en).toBe(he);
    });

    it('matches codes case-insensitively and ignores surrounding spaces', () => {
      expect(findLocationConfig(sourasky, '', ' kb1 ')?.code).toBe('KB1');
    });

    it('falls back to the name when no code is given', () => {
      expect(findLocationConfig(sourasky, 'Reading room 2 A - 2nd floor')?.code).toBe('KB1');
      expect(findLocationConfig(sourasky, "אולם קריאה ב'1, קומה שניה", '')?.code).toBe('KB1');
    });

    it('falls back to the name when the code is not configured', () => {
      expect(findLocationConfig(sourasky, 'CK Science collection. 2nd floor', 'XX')?.code).toBe('CK');
    });

    it('does not show for an unconfigured location whose name is unknown', () => {
      expect(findLocationConfig(sourasky, RENAMED_CL1)).toBeUndefined();
      expect(findLocationConfig(sourasky, 'CR Rare Book Collection', 'CR')).toBeUndefined();
    });
  });

  describe('the configured codes', () => {
    it('gives every library and location a code', () => {
      for (const lib of LIBRARY_CONFIG) {
        expect(lib.code).withContext(lib.name).toBeTruthy();
        for (const loc of lib.locations) expect(loc.code).withContext(loc.name).toBeTruthy();
      }
    });

    it('never gives two locations of one library the same code', () => {
      for (const lib of LIBRARY_CONFIG) {
        const codes = lib.locations.map((l) => l.code.toUpperCase());
        expect(new Set(codes).size).withContext(lib.name).toBe(codes.length);
      }
    });

    it('holds the 19 Sourasky codes from Alma\'s location list', () => {
      expect(sourasky.locations.map((l) => l.code).sort()).toEqual(
        ['CB', 'CB1', 'CB2', 'CBG', 'CC', 'CCG', 'CFA', 'CHI', 'CJ', 'CK', 'CL1', 'CL2', 'CS', 'CTW', 'CY',
         'KA1', 'KA2', 'KB1', 'KB2'].sort()
      );
    });
  });
});
