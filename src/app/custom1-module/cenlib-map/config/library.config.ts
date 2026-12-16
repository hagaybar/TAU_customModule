/**
 * Library Configuration
 * Defines supported libraries and their locations for the CenLib Map feature
 *
 * MDM (Multi-Dimensional Mapping): Each library can have multiple locations,
 * and each library has its own SVG floor plan.
 *
 * Matching (issue #149): a holding is matched by its Alma codes first — `code` on the library
 * (Alma library code) and on each location (Alma location code). Primo passes these codes to the
 * button with every holding, and they are the same in Hebrew and English, so rewording a
 * location's display name in Alma no longer hides the button. Names (`nameHe`, `name`) are the
 * fallback, used only when no code arrives (e.g. when the button has to read the page text).
 * Codes come from Alma's location list for the library (docs/sourasky locations/locationList.xlsx)
 * and were each checked on a live record in both UI languages.
 *
 * After a match, `nameHe` is the key used in the shelf data file (mapping.csv), so it must still
 * equal that file's `collectionNameHe` / `libraryNameHe`.
 *
 * Map SVG files: Loaded dynamically from AWS CloudFront CDN
 */
import { MAP_CONFIG } from './data-source.config';

/**
 * Configuration for a single location within a library
 */
export interface LocationConfig {
  /** Alma location code, e.g. "CL1" — the primary lookup key */
  code: string;

  /** Display name in Hebrew: name-fallback key, and the key into mapping.csv */
  nameHe: string;

  /** Display name in English (for UI display) */
  name: string;
}

/**
 * Configuration for a library
 */
export interface LibraryConfig {
  /** Alma library code, e.g. "AC1" — the primary lookup key */
  code: string;

  /** Display name in Hebrew: name-fallback key, and the key into mapping.csv */
  nameHe: string;

  /** Display name in English (for UI display) */
  name: string;

  /** URL or path to library's floor plan SVG (supports absolute URLs from AWS CDN) */
  svgPath: string;

  /** Supported locations for this library */
  locations: LocationConfig[];
}

/**
 * Configuration for all supported libraries
 *
 * To add a new library:
 * 1. Take the library's and its locations' Alma codes from Alma's location list
 * 2. Add a new entry with `code` and the exact Hebrew name as displayed in Primo (.getit-library-title)
 * 3. Add the locations with their `code` and exact Hebrew names from [data-qa="location-sub-location"]
 * 4. Create an SVG floor plan and upload to AWS CloudFront
 * 5. Update the mapping CSV on AWS CloudFront
 */
export const LIBRARY_CONFIG: LibraryConfig[] = [
  {
    code: 'AC1',
    nameHe: 'הספרייה המרכזית סוראסקי',
    name: 'Sourasky Central Library',
    // SVG maps loaded from AWS CloudFront CDN - floor is determined dynamically from CSV mapping
    svgPath: MAP_CONFIG.getFloorMapUrl(2),
    locations: [
      // Reading Rooms (Main Collections)
      { code: 'KA1', nameHe: "אולם קריאה א'1, קומה ראשונה", name: 'Reading room 1 A - 1st floor' },
      { code: 'KA2', nameHe: "אולם קריאה א'2, קומה ראשונה", name: 'Reading room 1 B - 1st floor' },
      { code: 'KB1', nameHe: "אולם קריאה ב'1, קומה שניה", name: 'Reading room 2 A - 2nd floor' },
      { code: 'KB2', nameHe: "אולם קריאה ב'2, קומה שניה", name: 'Reading room 2 B - 2nd floor' },

      // Special Collections - Entrance Floor
      { code: 'CB', nameHe: 'CB פנו לדלפק היעץ בקומת הכניסה', name: 'CB Bibliography Collection. Apply to the Reference Department, entrance floor' },
      { code: 'CBG', nameHe: 'CBG פורמט גדול. פנו לדלפק היעץ בקומת הכניסה', name: 'CBG Reference Oversized Books. Apply to the Reference Department entrance floor' },

      // Special Collections - 1st Floor
      { code: 'CC', nameHe: "CC תרבות קלאסית. קומה א'", name: 'CC Classical studies. 1st floor' },
      { code: 'CCG', nameHe: "CCG תרבות קלאסית פורמט גדול. אולם קריאה א'2 קומה א", name: 'CCG Classical studies, oversized books - Reading room 1 B - 1st floor' },
      { code: 'CS', nameHe: "CS אוסף שמחוני. קומה א'", name: 'CS Simchoni Collection. 1st floor' },
      { code: 'CL1', nameHe: "CL1 השאלה מוגבלת - קומה א'2 (ארונות 106,107,108)", name: 'CL1 Limited Loan. Reading room 1B – 1 st. floor (106,107,108)' },
      { code: 'CB1', nameHe: "CB1   ספרי יעץ - קומה א'2 ארון 108", name: 'CB1 Reference Books. Reading room 1B – 1 st. floor (108)' },

      // Special Collections - 2nd Floor
      { code: 'CFA', nameHe: "CFA אוסף פייטלוביץ. קומה ב'", name: 'CFA Faitlovitch Collection. 2nd floor' },
      { code: 'CY', nameHe: "CY אוסף מרגוליס, ספרות יידיש. קומה ב'", name: 'CY Yiddish Collection. 2nd floor' },
      { code: 'CHI', nameHe: "CHI אוסף בסינית. קומה ב'", name: 'CHI Chinese collection. 2nd floor' },
      { code: 'CJ', nameHe: 'CJ אוסף ביפנית, אולם קריאה ב-2 (ארון 90)', name: 'CJ Japanese collection. Reading room 2 B (90), 2nd floor' },
      { code: 'CK', nameHe: "CK אוסף מדעים. קומה ב'", name: 'CK Science collection. 2nd floor' },
      { code: 'CTW', nameHe: "CTW אוסף טאיוואן - קומה ב'", name: 'CTW Taiwan Collection. 2nd floor' },
      { code: 'CL2', nameHe: "CL2 השאלה מוגבלת - קומה ב' 2 (ארונות 89,90)", name: 'CL2 Limited Loan. Reading room 2 B – 2 nd. floor (89,90)' },
      { code: 'CB2', nameHe: "CB2 ספרי ייעץ - קומה ב' 2 (ארון 89)", name: 'CB2 Reference Books. Reading room 2B – 2 nd. floor (in the closet 89)' },
    ],
  },
];

/** Normalized code comparison (trim, case-insensitive). Empty codes never match. */
function sameCode(a: string | undefined, b: string | undefined): boolean {
  const x = (a ?? '').trim().toUpperCase();
  return !!x && x === (b ?? '').trim().toUpperCase();
}

/**
 * Find a library config: by Alma library code first, then by name (Hebrew or English).
 * Name comparison is normalized (trim, lowercase, collapse whitespace).
 */
export function findLibraryConfig(
  libraryName: string,
  libraryCode?: string
): LibraryConfig | undefined {
  const byCode = LIBRARY_CONFIG.find((lib) => sameCode(libraryCode, lib.code));
  if (byCode) return byCode;
  const normalized = normalizeForComparison(libraryName);
  return LIBRARY_CONFIG.find(
    (lib) =>
      normalizeForComparison(lib.nameHe) === normalized ||
      normalizeForComparison(lib.name) === normalized
  );
}

/**
 * Find a location config within a library: by Alma location code first, then by name
 * (Hebrew or English). Name comparison is normalized (trim, lowercase, collapse whitespace).
 */
export function findLocationConfig(
  library: LibraryConfig,
  collectionName: string,
  subLocationCode?: string
): LocationConfig | undefined {
  const byCode = library.locations.find((loc) => sameCode(subLocationCode, loc.code));
  if (byCode) return byCode;
  const normalized = normalizeForComparison(collectionName);
  return library.locations.find(
    (loc) =>
      normalizeForComparison(loc.nameHe) === normalized ||
      normalizeForComparison(loc.name) === normalized
  );
}

/**
 * Normalize a string for comparison
 * - Trims whitespace
 * - Converts to lowercase
 * - Collapses multiple whitespace to single space
 */
export function normalizeForComparison(str: string): string {
  if (!str) return '';
  return str.trim().toLowerCase().replace(/\s+/g, ' ');
}
