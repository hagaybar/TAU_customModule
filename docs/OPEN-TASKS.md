# Open tasks

Last updated: 2026-12-16

## Next, in order
1. #151 (Shelf Map button missing on the English interface: match collections by Alma code; closes #149) — production bug; test on NDE_TEST, then merge and upload to NDE
2. #152 (research: automated pre-ship test of NDE_TEST, guidelines) — protects every later production change, above all the Angular 20 merge (#139, after 7.2.27)
3. #150 (shelf data file mapping.csv: add Alma codes) — not urgent; #151 already works around names

## PRs
- #151 (Shelf Map: match collections by Alma code, not display name) — waiting for the owner's NDE_TEST check

## Issues
- #149 (Shelf Map button missing on the English UI after Alma reworded location names) — fixed in #151
- #150 (mapping.csv: add Alma collection codes, stop depending on names) — after #151; owner decided 2026-12-16 to keep the CSV as is for now
- #152 (research: automated pre-ship test of the NDE_TEST view) — research, writes the guidelines
- #110 (Shelf Map missing buttons reported 11.11.26) — 4 of 7 fixed and verified live; cases 1, 4, 7 (B1 copies mapped only in B2), cabinet 52A `792.75` typo and Simchoni `355.1` gap wait on staff; not urgent, recheck on report
- #75 (Primo NDE Angular 20 upgrade, Feb 2027) — live NDE on Angular 19 since 10.12 (#142); Angular 20 build ready on branch `upgrade/angular-20` (#135 done). Next: #138 (sandbox tests) from 24.1.27, when the Primo sandbox gets Angular 20 (a cloud reminder task fires that day and comments on #138); optional before then: #137 (local checks of the Angular 20 build); after 7.2.27: #139 (merge, upload to NDE, drop old token names)
- #14 (call-number handling tied to Central Library conventions) — research; needed before a second library
- #47 (let Alma Sandbox origin fetch Shelf Map data from CloudFront) — CORS change is infrastructure; needs the user
- #27 (onboard Neiman library to Shelf Map) — on hold until the user calls for it

## Other
- NDE_MAPS_MANGER#205 (reject floor-plan SVGs with script content at upload) — open in that repo; say when to build it
- #110 case 7 side note: the Shelf Map button shows even when every copy is on loan — product decision for staff, not filed
