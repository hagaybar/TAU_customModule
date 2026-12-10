# Angular Material 20: design-token renames

Primo NDE moves to Angular 20 in the February 2027 release (sandbox 24 Jan 2027, production
7 Feb 2027). Angular Material 20 renames some of the CSS variables ("design tokens") that style
its components. Any CSS of ours that sets an old name stops having an effect on the Angular 20
host. Tracking: issue #75 (Angular 20 upgrade), #136 (our token fix).

## Sources (Ex Libris)

- Article: [Release Changes Requiring Customization Review → Preparing for the Angular 20 Upgrade in February 2027](https://knowledge.exlibrisgroup.com/Primo/Release_Notes/002Primo_VE/2026/Release_Changes_Requiring_Customization_Review#Preparing_for_the_Angular_20_Upgrade_in_February_2027)
- Guide (Word file, linked from the article): [Angular Material 20: Custom CSS/SCSS Migration Guide](https://knowledge.exlibrisgroup.com/@api/deki/files/213685/Angular_Material_20_Technical_Migration_Guide.docx?revision=1) (revision 1, read 2026-12-10)

Ex Libris edits these pages; check the live versions before relying on the summary below.

## Summary of the guide

1. Find every override: search our CSS/SCSS for variables starting `--mdc-` or `--mat-`.
2. `--mdc-` tokens become `--mat-` tokens.
3. Some `--mat-` prefixes are renamed, mostly to put the component name first:

| Old prefix | New prefix |
|---|---|
| `--mat-filled-button-` / `outlined-button-` / `protected-button-` / `text-button-` / `tonal-button-` | `--mat-button-filled-` / `button-outlined-` / `button-protected-` / `button-text-` / `button-tonal-` |
| `--mat-elevated-card-` / `outlined-card-` | `--mat-card-elevated-` / `card-outlined-` |
| `--mat-extended-fab-` | `--mat-fab-extended-` |
| `--mat-filled-text-field-` / `outlined-text-field-` | `--mat-form-field-filled-` / `form-field-outlined-` |
| `--mat-full-pseudo-checkbox-` / `minimal-pseudo-checkbox-` | `--mat-pseudo-checkbox-full-` / `pseudo-checkbox-minimal-` |
| `--mat-standard-button-toggle-` / `legacy-button-toggle-` | `--mat-button-toggle-` / `button-toggle-legacy-` |
| `--mat-secondary-navigation-tab-`, `--mat-tab-header-`, `--mat-tab-header-with-background-`, `--mat-tab-indicator-` | `--mat-tab-` |
| `--mat-circular-progress-` | `--mat-progress-spinner-` |
| `--mat-linear-progress-` | `--mat-progress-bar-` |
| `--mat-plain-tooltip-` | `--mat-tooltip-` |
| `--mat-switch-` | `--mat-slide-toggle-` |

4. Test in the Primo sandbox after its Angular 20 upgrade: buttons, checkboxes and toggles, tabs,
   form fields, cards.
5. Rebuilding the custom module for Angular 20 is recommended after the release, not required
   for it.

**Caution:** the prefix rules are not complete. The plain `--mdc-` → `--mat-` swap gives
`--mat-snackbar-container-color`, which does not exist; Angular Material 20's name is
`--mat-snack-bar-container-color`. Check every new name against the Angular Material 20 package
itself (e.g. `npm pack @angular/material@20`, then search its files), not only the guide.

## Our overrides (checked 2026-12-10)

New names checked against `@angular/material` 20.2.14.

| File | Old name | Angular Material 20 name |
|---|---|---|
| `src/assets/views/nde/css/custom.css` | `--mdc-snackbar-container-color` | `--mat-snack-bar-container-color` |
| `src/app/custom1-module/cenlib-map/cenlib-map-button.component.scss` | `--mdc-filled-button-container-color` | `--mat-button-filled-container-color` |
| same | `--mdc-filled-button-label-text-color` | `--mat-button-filled-label-text-color` |
| same | `--mat-filled-button-state-layer-color` | `--mat-button-filled-state-layer-color` |

No overrides in the `tma` family. Re-check before the fix:
`grep -rnE -- '--(mdc|mat)-' src/assets/views src/app`

Done in #136: old and new names side by side, so the CSS works on both the Angular 19 and the
Angular 20 host. Drop the old names once the live package is an Angular 20 build.

Which ones matter on 7 Feb: the **snackbar** is Primo's own component, so it reads the new name
as soon as the host is on Angular 20; the live package must carry it by then. The **Shelf Map
button** is rendered by this module's own bundled Angular Material (Material is not shared with
the host in `webpack.config.js`), so it keeps reading the old names until we build with
Material 20; it also sets `background-color`/`color` directly as a fallback.

The class selectors our CSS targets (`.mat-mdc-snack-bar-container`, `.mdc-snackbar__surface`,
`.mdc-button__label`, `.mat-mdc-unelevated-button`, `.mat-mdc-card-title`,
`.mat-mdc-card-actions`) still exist in Angular Material 20.2.14.
