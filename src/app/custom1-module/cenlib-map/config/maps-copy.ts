/**
 * Which copy of the shelf-map app this page reads: live, or the practice copy (sandbox).
 *
 * `tauMaps=sandbox` in the Primo address chooses the sandbox for this browser tab;
 * `tauMaps=live` (or any other value) goes back to live (#168). How to use it:
 * docs/features/map_cenlib_shelves/README.md.
 *
 * Only the word is ever read, from the address or from storage. The addresses below are
 * the only ones the Shelf Map can use, so a link can't point it at another site.
 */

/** The live app's public address (AWS CloudFront). */
export const AWS_CDN_BASE_URL = 'https://d3h8i7y9p8lyw7.cloudfront.net';

/** The practice copy's public address. It has no packed fallback, on purpose. */
const SANDBOX_BASE_URL = 'https://d29ni316d51tfx.cloudfront.net';

const MAPS_KEY = 'tauMaps';
const SANDBOX = 'sandbox';

/** Set once per page load, so the shelf table, the floor plan and the label always agree. */
let sandbox = false;

/**
 * Read the switch. Call once at bootstrap, before any component loads map data.
 *
 * Remembered because Primo is a single-page app and drops query parameters it doesn't
 * know. In sessionStorage, not localStorage, so it ends with the tab.
 */
export function ingestMapsSwitch(search: string = window.location.search): void {
  const word = new URLSearchParams(search).get(MAPS_KEY);
  if (word === null) {
    sandbox = readStored() === SANDBOX;
    return;
  }
  sandbox = word === SANDBOX;
  try {
    if (sandbox) sessionStorage.setItem(MAPS_KEY, SANDBOX);
    else sessionStorage.removeItem(MAPS_KEY);
  } catch {
    // Storage blocked: the choice holds for this page load only.
  }
}

function readStored(): string | null {
  try {
    return sessionStorage.getItem(MAPS_KEY);
  } catch {
    return null;
  }
}

/** True when this page reads the practice copy. */
export function isSandboxMaps(): boolean {
  return sandbox;
}

/** A live map address, moved to the copy this page reads. Anything else is left alone. */
export function inCurrentCopy(url: string): string {
  return sandbox && url.startsWith(`${AWS_CDN_BASE_URL}/`)
    ? SANDBOX_BASE_URL + url.slice(AWS_CDN_BASE_URL.length)
    : url;
}

/**
 * The maps line of the console's boot banner: which copy is on, and how to change it.
 * With the sandbox on it always shows. On live it shows only where asked (the test view,
 * or debug logging on), so patrons' consoles stay as they were.
 */
export function mapsBannerLine(showWhenLive: boolean): string {
  if (sandbox) {
    return 'maps: SANDBOX (practice copy) in this tab — back to live: add &tauMaps=live to the URL, or close the tab';
  }
  return showWhenLive ? 'maps: live — practice copy: add &tauMaps=sandbox to the URL' : '';
}
