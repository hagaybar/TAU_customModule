# CenLib Shelf Map (Sourasky Central Library)

**Status:** ✅ Production (integrated into `main` via [PR #16](https://github.com/hagaybar/TAU_customModule/pull/16); bootstrap fix in [PR #17](https://github.com/hagaybar/TAU_customModule/pull/17))
**Code:** `src/app/custom1-module/cenlib-map/`
**Mount point:** `nde-location-top` → `CenlibMapButtonComponent`

> **Button design — decided 12 Aug 2026: option B, "Pin it"** ([issue #41](https://github.com/hagaybar/TAU_customModule/issues/41)).
> The button is now a **filled tonal pill** — `--sys-primary-container` fill,
> `--sys-primary` text, `location_on` glyph — matching the geometry of the native
> *View Items* button beside it. All four candidates are mocked up at 1:1 in both
> languages in [`shelf-map-button-options.html`](./shelf-map-button-options.html)
> (open it in a browser); it is kept as the record of what was weighed.
>
> The change also fixed three defects measured on the live production button:
> the hard-coded `#1976d2` measured **4.15:1** against the location card's `#f3f3f3`
> and failed WCAG AA for normal text (the theme colour measures **5.82:1**); the
> button was a 4px-radius outlined rectangle among borderless pills; and a
> `flex-direction: row-reverse` rule under RTL put the icon *after* the label in
> Hebrew while it led in English.

---

## Testing against the practice copy (`tauMaps=sandbox`)

The maps app has a practice copy (sandbox) with its own shelf table and floor plans. To see its data
on a real book page, add `&tauMaps=sandbox` to the Primo address and press Enter:

`https://tau.primo.exlibrisgroup.com/nde/home?vid=972TAU_INST:NDE_TEST&lang=en&tauMaps=sandbox`

- It lasts for that browser tab, although Primo soon drops the word from the address. A new tab
  usually starts on live, so add the word there too. `&tauMaps=live` or closing the tab ends it.
- The map window shows a red SANDBOX label. No label means live.
- The browser console (F12) says which copy is on and how to change it, in the `[TAU]` line printed at
  each page load. With the sandbox on it says so in every view; on live, only in `NDE_TEST` or with
  debug logging on.
- If the sandbox can't be read, no Shelf Map button appears. If only the floor plan fails, the window
  says so. The copy of live's data packed in the add-on is never used.
- It works in every view whose package includes it. Only the exact word counts; an address in the
  link is ignored. Code: `cenlib-map/config/maps-copy.ts` (#168).

---

## Overview

The **CenLib Shelf Map** feature adds an interactive **"Shelf Map"** button to each holding
location in a Primo NDE full-record display. When a patron clicks it, a modal dialog opens
showing exactly where the item sits on the shelf: its library, collection, call-number
section, floor, shelf label, and a **highlighted floor-plan SVG** with the target shelf(es)
called out.

It is currently configured for the **Sourasky Central Library** (`הספרייה המרכזית סוראסקי`)
and its reading rooms and special collections, but the architecture is **multi-library /
multi-location** (referred to in the code as *MDM — Multi-Dimensional Mapping*) and can be
extended to other libraries by adding configuration + data.

The button **replaces the native ExLibris "Locate" button** at each location where a mapping
exists, and falls back to the native button everywhere else.

---

## What the patron sees

1. On a full-record page, each physical location normally shows a native **"Locate"** button.
2. Where TAU has shelf-map data for that *library + collection + call number*, the custom
   module hides "Locate" and shows a **"Shelf Map"** button instead
   (Hebrew UI: **"מפת מדף"**).
3. Clicking it opens the **Shelf Location Map** dialog (Hebrew: **"מפת מיקום המדף"**) which shows:
   - Library and collection (in the current UI language),
   - Call number (raw, as displayed in Primo),
   - Section description, floor, shelf label, and librarian notes,
   - A **floor-plan SVG** with the matching shelf element(s) highlighted.
4. When a call number matches **more than one** shelf (overlapping ranges), the dialog lists
   all candidate shelves ("The item should be in one of these shelves: …").

The UI is **bilingual (English / Hebrew)**; language is detected from the `lang` URL parameter.

---

## Architecture

```
nde-location-top  ─mounts→  CenlibMapButtonComponent   (tau-cenlib-map-button)
                                     │  reads DOM: library title, sub-location, call number
                                     │  asks ShelfMappingService "is there a mapping?"
                                     ▼
                            CenlibMapDialogComponent    (tau-cenlib-map-dialog)
                                     │  resolves all matching mappings + primary floor
                                     ▼
                            ShelfMapSvgComponent         (renders + highlights the SVG)

ShelfMappingService  ──HTTP──►  AWS CloudFront CDN
                                  • /data/mapping.csv       (shelf-mapping table)
                                  • /maps/floor_{n}.svg     (floor-plan drawings)
```

### Components

| File | Role |
|------|------|
| `cenlib-map-button.component.ts` | Location-level button. Extracts DOM data, checks for a mapping, hides/restores the native "Locate" button, opens the dialog. |
| `cenlib-map-dialog/cenlib-map-dialog.component.ts` | Modal dialog. Resolves all matching mappings, scopes them to a single floor, and drives the SVG view. |
| `shelf-map-svg/shelf-map-svg.component.ts` | Loads the floor-plan SVG and highlights the matched `svgCode` element(s). |
| `services/shelf-mapping.service.ts` | Loads/caches the CSV from the CDN (with a same-origin bundled fallback), builds a fast lookup index, and performs Dewey call-number range matching. |
| `services/svg-sanitizer.ts` | Cleans every floor-plan SVG before it is rendered (issue #101). See *SVG sanitising* below. |
| `services/map-asset-fallback.ts` | Shared CDN→bundled-fallback policy: `cdnAssetToLocalPath()` maps a CDN asset URL to its `src/assets/cenlib-map/` copy; `fetchTextWithFallback()` fetches the CDN URL and retries the bundled same-origin copy on any error. Used by both the CSV and SVG loaders. |

### Configuration files (`cenlib-map/config/`)

| File | What it holds |
|------|---------------|
| `library.config.ts` | Whitelist of supported libraries and their locations. Each has an Alma `code` (the primary match, issue #149) and a `nameHe` (the name fallback, and the key into the CSV, so it must equal the CSV's `libraryNameHe` / `collectionNameHe`). |
| `shelf-mapping.config.ts` | The `ShelfMapping` interface (CSV schema) plus legacy/fallback data. Production data comes from the CDN CSV. |
| `data-source.config.ts` | AWS CloudFront base URL, CSV URL, floor-SVG URL builder, and cache duration (5 min). |

---

## Data model (MDM)

A shelf lookup is keyed on three dimensions:

```
library name  +  collection / sub-location name  +  call-number range  →  svgCode (+ metadata)
```

The shelf-mapping table (CSV on the CDN) has these columns:

| Column | Meaning |
|--------|---------|
| `libraryName` / `libraryNameHe` | Library display name (EN / HE). The button looks up by `libraryNameHe`, which must equal the config's `nameHe` |
| `collectionName` / `collectionNameHe` | Collection / sub-location name (EN / HE). The button looks up by `collectionNameHe`, which must equal the config's `nameHe` |
| `rangeStart`, `rangeEnd` | Inclusive call-number range (strings, e.g. `892.4`) |
| `svgCode` | ID of the shelf element to highlight in the floor SVG |
| `description` / `descriptionHe` | Human-readable section label |
| `floor` | Floor the shelf is on (selects which `floor_{n}.svg` to show) |
| `shelfLabel` / `shelfLabelHe` | Physical shelf label |
| `notes` / `notesHe` | Optional librarian notes |

The service indexes every mapping under **both** its English and Hebrew library/collection
names. Since issue #149 the button always looks up with the config's canonical Hebrew names,
whatever the UI language, so the CSV's English names no longer have to match what Primo shows.
(Adding an Alma-code column to the CSV, so the file stops depending on names at all, is a
planned follow-up.)

### Call-number matching

Call numbers are matched with a **canonical Dewey string comparison** that is kept
behaviourally identical to the Primo Maps **producer** repo (`NDE_MAPS_MANGER`, issue #100),
so the consumer's in-range decision matches the producer's exactly:

- The **cutter** is stripped from the DOM call number (`892.413 מאו` → `892.413`).
- The leading integer (main class) is **zero-padded to 3 digits** so magnitude sorts
  correctly under string comparison (`99.5` → `099.5`).
- `(` sorts before `.` so a parenthetical sub-classification sorts right after its base.
- **Exception:** the `ML` / `MT` prefixes are compared by the *natural* number after the
  prefix (`ML5 < ML113`), not by zero-padded string.

See `compareDeweyNumbers()` / `isInDeweyRange()` in `shelf-mapping.service.ts` for the
authoritative implementation.

---

## Data source (AWS CloudFront CDN) — with same-origin fallback

Both the mapping data and the floor drawings are served from CloudFront:

- **CSV:** `https://d3h8i7y9p8lyw7.cloudfront.net/data/mapping.csv`
- **SVGs:** `https://d3h8i7y9p8lyw7.cloudfront.net/maps/floor_{n}.svg` (floors 0, 1, 2)

> **CORS:** CloudFront serves `Access-Control-Allow-Origin: *` for these public assets. The S3
> bucket has **no** CORS of its own — it was removed after a cache-poisoning outage where
> CloudFront (`CachingOptimized`, no `Origin` in the cache key) froze one origin's
> `Access-Control-Allow-Origin` and served it to every requester, blocking the addon. See the
> producer repo's `AWS-INFRASTRUCTURE.md`; **do not re-add S3 CORS.**

The service caches the parsed CSV for **5 minutes**.

### Offline fallback ([PR #23](https://github.com/hagaybar/TAU_customModule/pull/23))

If a CDN fetch fails (outage, CORS regression, network), the loaders retry a **bundled
same-origin copy** shipped inside the custom package under `src/assets/cenlib-map/` instead of
giving up. The shared `services/map-asset-fallback.ts` owns this policy — `cdnAssetToLocalPath()`
maps a CDN asset URL to its bundled path, and `fetchTextWithFallback()` does *CDN → bundled
retry → propagate if both fail*:

- **CDN healthy** → loads from CloudFront (unchanged).
- **CDN down, bundle present** → loads the last-synced bundled copy; the button and map keep
  working (one gated `dwarn`).
- **Both fail** → the CSV resolves to an empty result and the button stays hidden (the original
  fail-safe — no broken UI).

**Bundled runtime files** (`src/assets/cenlib-map/`): `mapping.txt`, `floor_0.svg`,
`floor_1.svg`, `floor_2.svg`. The mapping is bundled as **`.txt`, not `.csv`** — Alma's
custom-package upload rejects `.csv` files; the content is still CSV, read as text and parsed.
Refresh the whole snapshot from CloudFront before a deploy:

```bash
npm run sync:map-assets
```

> **Authoring/source copies** live separately under `docs/features/map_cenlib_shelves/`
> (`Floor_0.svg`, `Floor_1.SVG`, `Floor_2.SVG`, `Gallary.SVG`, and the `Shelf No._Dewey.xlsx`
> spreadsheet). Those are the human-authored sources; the CloudFront bundle and the
> `src/assets/cenlib-map/` runtime fallback are what the app actually uses.

---

## Button visibility & lifecycle

The button renders **only** when all three checks pass:

1. The library is present in `LIBRARY_CONFIG`, matched by its Alma library code (`AC1`), or by
   name when no code is available.
2. The collection is a configured location of that library, matched by its Alma location code
   (e.g. `CL1`), or by name when no code is available.
3. The CDN mapping data contains at least one row matching *library + collection + call
   number* (`ShelfMappingService.hasMappingAsync`), looked up with the config's canonical
   Hebrew names.

**Why codes (issue #149).** On 2026-12-16 the button vanished on the English UI for the CL1
collection: Alma's English display name had gained the word "stacks", so it no longer matched
our list, while the unchanged Hebrew name kept working. The Alma codes come with every
holding, are the same in both languages, and don't change when a name is reworded. The codes
were taken from Alma's location list (`docs/sourasky locations/locationList.xlsx`). Each was
checked on a live record in Hebrew and English; CK and CBG on records the owner supplied, as
Primo's search found none.

**Hover tint (issue #153).** The button's Material styles read how strong its hover, focus and
press tint is from theme tokens (`--mat-button-filled-*-state-layer-opacity`). Our theme
stylesheet is not loaded inside Primo, so on the live page those were undefined, the tint went
fully opaque in the label's own colour, and the label vanished on hover. The button's own SCSS
now sets them (0.08 hover, 0.12 focus and press, under the old and new token names); a unit test
pins the values.

**Where library, collection and call number come from** (`services/location-source.ts`, issue
#38). First choice is the host's own holding: Ex Libris passes each custom component a
`hostComponent` input, and inside `<nde-location>` its `location` property is the holding from the
`Delivery` store slice (`mainLocation`, `subLocation`, `callNumber`, plus `libraryCode` and
`subLocationCode`). If that object is missing or reshaped, the button falls back to scraping the
rendered text (`.getit-library-title`, `[data-qa="location-sub-location"]` with its trailing `;`
stripped, `[data-qa="location-call-number"]`). Only the host source carries the Alma codes; the
text fallback gives display names only, so in that case the button matches by name as before.
With debug logging on, the console line "Location from host" or "Location from DOM" says which
source was used.

Because NDE creates several component instances for the same location, ownership of a
location's "shelf-map slot" is recorded on the `<nde-location>` element via the
`data-tau-shelf-map-owner` attribute. Only the owning instance shows the button and hides the
native "Locate" button; extra instances render nothing. On destroy, the native "Locate"
button is restored **only** if no other shelf-map button remains — this prevents the failure
mode where a location was left with "Locate" hidden and no "Shelf Map" button in its place.

### Floor scoping (issue #12)

A single Dewey call-number range must never span floors. If a lookup returns matches on more
than one floor, that indicates a **data error** in the CSV. The dialog keeps only the primary
(first-match) floor, drops the off-floor matches, and logs a loud `console.error` so library
staff can fix the mapping data — rather than silently handing off-floor codes to a floor SVG
that can never highlight them.

---

## SVG sanitising (issue #101)

Floor plans are uploaded by staff through Primo Maps and rendered with `[innerHTML]` with
Angular's sanitizer **bypassed**. The bypass is necessary because Angular strips SVG entirely.
So `ShelfMapSvgComponent.toTrustedSvg()` is the only route to the template, and it runs
`sanitizeSvgMarkup()` first:

- **Elements: an allowlist.** Shapes, text, `g`/`defs`/`use`, patterns, clip paths, gradients,
  filters, `image`, plus Inkscape's `sodipodi:namedview`. Anything else (`script`,
  `foreignObject`, `a`, `style`, animation elements…) is removed together with its contents.
- **Attributes:** `on*` handlers are removed, as is anything containing `javascript:`, and any
  `url(…)` that is not a same-document `#ref`. `href` may only be a `#ref` or an embedded
  `data:image/png|jpeg|gif|webp`.
- **Content that is not a well-formed SVG** counts as a failed download: the bundled copy is
  tried, then the error state shows. Raw text is never rendered.

Checked 10.11.26 against the three live CloudFront floor plans and the bundled copies:
**0 removals**, every `id` and embedded image kept. If a future upload loses something
legitimate, the debug log (`?tauDebug=1`) prints
`Removed N unsafe element(s)/attribute(s)`. Extend the allowlist in `svg-sanitizer.ts` with a
test, rather than bypassing it. Upload-time validation in `NDE_MAPS_MANGER` is the second
layer, tracked from #101.

---

## Hebrew UI / RTL (issue #49)

The floor SVGs are **drawings, not prose**: every label is its own absolutely-positioned
`<text x="…">` and none of them sets `text-anchor`. The default `text-anchor: start` resolves
against the *inline base direction*, so an SVG that inherits `direction: rtl` from the Hebrew
dialog gets anchored on each label's **right** edge — every label slides left by its own
advance width. In the Hebrew UI that turned `1-4` into `1 4`, collapsed `5-12` into an
overlapping blob, split `CL1` into `CL 1`, and detached the geresh from `אולם קריאה א'`.

Two rules keep it correct:

- **`direction: ltr` on the injected `<svg>`** (`.map-content ::ng-deep svg` in
  `shelf-map-svg.component.scss`). Safe because every Hebrew label inside the floor files
  carries its own `direction="rtl"` presentation attribute and keeps it.
- **No `flex-direction: row-reverse` for RTL.** `dir="rtl"` already reverses a flex `row`;
  the component's old `:host-context([dir='rtl'])` overrides were a second flip that cancelled
  the mirroring, so the zoom controls, legend and floor tabs came out in English order.

Both are guarded by `shelf-map-svg.rtl-layout.spec.ts`. Those are *layout* assertions — they
need the real layout engine of the Karma/Chrome target (`npm test`) and would silently pass
under jsdom.

**When adding a new floor SVG:** do not rely on the producer emitting `direction`/`text-anchor`.
Assume labels are coordinate-anchored and let the consumer pin the direction, as above.

---

## Runtime dependency (issue / PR #17)

The service uses Angular's `HttpClient` to fetch the CSV. `HttpClientModule` is provided in
the application bootstrap (`src/app/app.module.ts`). Without it the button never mounts
(dependency-injection failure), which is exactly the bug fixed in **PR #17**.

---

## Extending to another library / collection

1. Take the library's and each collection's **Alma code** from Alma's location list, and the
   exact names as Primo displays them in Hebrew and English (the Get It panel's library title and
   sub-location), for the name fallback.
2. Add a `LibraryConfig` entry (with `code` and matching `nameHe`) and its `locations` (each
   with `code`) to `library.config.ts`. The `nameHe` values must equal the CSV's Hebrew names.
3. Draw the floor-plan SVG(s), give each shelf a stable element `id` (= `svgCode`), and
   upload them to the CDN `/maps/` path.
4. Add the shelf-mapping rows (library, collection, ranges, `svgCode`, floor, labels) to the
   CDN CSV.
5. Validate that every `svgCode` in the CSV exists as an element ID in the SVG (see the
   validation report below).
6. Refresh the bundled offline fallback so it includes the new library/floors: run
   `npm run sync:map-assets`, then commit the updated `src/assets/cenlib-map/` files.

---

## Validation

- **[validation/mismatch-report.md](validation/mismatch-report.md)** — cross-checks each
  `svgCode` in the CSV against the element IDs present in the corresponding floor SVG and
  flags mismatches (e.g. `cl1_*` in the CSV vs. `cl_*` in the SVG).

---

## Companion repository: Primo Maps (`NDE_MAPS_MANGER`)

The shelf-map feature is one half of a **producer / consumer** pair. This custom module is the
**consumer** — it downloads a published data bundle and renders it. The data itself is
**produced and maintained in a separate companion repository, `NDE_MAPS_MANGER`** (the
"Primo Maps" manager), which is developed and versioned independently of this repo.

### Who does what

| | **Primo Maps** (`NDE_MAPS_MANGER`) — producer | **This repo** (custom module) — consumer |
|---|---|---|
| **Role** | Authoring, validation, and publishing of the map data | Downloading and rendering the data in NDE |
| **Owns** | The shelf-mapping CSV and the floor-plan SVG bundle | The location button, dialog, and SVG-highlighting components |
| **Tooling** | Librarian-facing admin UI + a validation AWS Lambda | Angular components + `ShelfMappingService` |
| **Publishes to** | AWS CloudFront CDN (`/data/mapping.csv`, `/maps/floor_{n}.svg`) | — (reads from that CDN at runtime) |
| **Does *not*** | Touch the NDE UI | Author or mutate the map data |

### The shared contract

Because the two repos are decoupled but must agree exactly, a few invariants are kept in
lock-step. Any change to these on the producer side must be mirrored here (and vice-versa):

1. **Call-number ordering.** The consumer's `compareDeweyNumbers()` /
   `isInDeweyRange()` (in `shelf-mapping.service.ts`) are kept behaviourally identical to the
   producer's `compareCallNumbers` / `isCallNumberInRange`
   (`lambda/range-validation.mjs`, `admin/utils/range-filter.js`,
   `admin/services/data-model.js`). Parity is protected by the consumer's spec
   (`shelf-mapping.service.spec.ts`), which mirrors the producer's own test suites
   (`admin/__tests__/call-number-ordering.test.js`,
   `lambda/__tests__/range-validation-compare.test.mjs`). Origin: **issue #100**.
   *TAU addition over the producer:* DOM call numbers may not arrive 3-digit padded, so the
   consumer canonicalizes a short leading integer before comparing.
2. **`svgCode` ↔ SVG element id (exact match).** Every `svgCode` in the CSV must exist as an
   element `id` in the matching floor SVG. The producer enforces this at publish time
   (`validateBundle.mjs`: `set.has(svgCode)`); the consumer matches **exact ids only** (no
   fuzzy fallback) so producer↔consumer drift surfaces as a visible "Shelf(s) not found"
   warning instead of silently highlighting the wrong shelf. See issue #13.
3. **CSV schema.** The column set the consumer parses (see [Data model](#data-model-mdm)) is
   the shape the producer emits.

> **Note on the name:** `NDE_MAPS_MANGER` is the repository's actual identifier (the "manager"
> spelling in the code/history). It is referred to as "Primo Maps" in conversation.

---

## Related

- `docs/features/map_cenlib_shelves/Shelf No._Dewey.xlsx` — Dewey → shelf source spreadsheet.
- **[validation/mismatch-report.md](validation/mismatch-report.md)** — `svgCode` ↔ SVG-id
  cross-check (the consumer-side view of invariant #2 above).
- Companion repo **`NDE_MAPS_MANGER`** (Primo Maps, issue #100) — produces the CSV/SVG bundle
  and owns the call-number comparison rules this feature mirrors.
</content>
</invoke>
