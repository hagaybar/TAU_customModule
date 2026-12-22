import { FilterAssistPanelComponent } from '../../custom1-module/filter-assist-panel/filter-assist-panel.component';
import { NoResultsExternalLinksComponent } from '../../custom1-module/no-results-external-links/no-results-external-links.component';
import { CenlibMapButtonComponent } from '../../custom1-module/cenlib-map/cenlib-map-button.component';
import { CollectionDiscoveryFilterComponent } from '../../custom1-module/collection-discovery-filter/collection-discovery-filter.component';

// The map of custom element selectors -> Angular components for the `nde` family
// (VIEW_ID=NDE and VIEW_ID=NDE_TEST). Using NDE official selectors with appropriate
// suffixes.
//
// Selected at build time by scripts/select-view.mjs, which re-exports this as
// `selectorComponentMap` from src/app/state/view.generated.ts. A family whose map is
// not selected is never imported, so its components never enter the bundle.
export const map = new Map<string, any>([
  // External search facet - displays in filter sidebar
  ['nde-filters-group-before', FilterAssistPanelComponent],

  // External-search panel renders as the LAST CHILD of <nde-search-no-results>.
  // Switched from full replacement ('nde-search-no-results') to the '-bottom'
  // extension slot per issue #4 — preserves ExLibris's default content
  // including the new <nde-expand-options> toggle.
  ['nde-search-no-results-bottom', NoResultsExternalLinksComponent],

  // CenLib Map button - displays at location level (next to Locate button area)
  ['nde-location-top', CenlibMapButtonComponent],

  // 'nde-header-before' is free: the announcement strip (issue #30) was removed on 22.12.26
  // (issue #163). The component is kept in custom1-module/announcement-banner/. To show an
  // announcement again: new text and a new DISMISS_KEY version there, and map it here.
  // Slot order and why this slot: README, 'Announcement Banner'.

  // Collection Discovery filter — hides configured collections by ID at every
  // level of /nde/collectionDiscovery, in every language. Renders nothing; it
  // uses the slot only to reach <nde-collection-discovery-gallery> and observe
  // it. Verified live through the dev proxy on 2026-09-07: NDE mounts it as
  // the gallery's first child, defined as
  // 'nde-collection-discovery-gallery-top-from-remote-<n>' inside an
  // 'ng-component' wrapper. Details in docs/features/collection-discovery-filter.md.
  ['nde-collection-discovery-gallery-top', CollectionDiscoveryFilterComponent],
]);
