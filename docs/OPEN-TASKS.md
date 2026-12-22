# Open tasks

Last updated: 2026-12-22

## Next, in order
1. #168 (Shelf Map can show the practice copy's data, by a word in the address) — small; the maps app's sandbox is running and waits for it; the owner confirms "Decide first"
2. #152 (research: automated pre-ship test of NDE_TEST, guidelines) — protects every later production change, above all the Angular 20 merge (#139, after 7.2.27)
3. #150 (shelf data file mapping.csv: add Alma codes) — not urgent; #151 already works around names
4. #159 (Primo's own top banner, Feb 2027: use it for future announcements?) — can't start before the sandbox gets the February release (24.1.27); check it then, alongside #138

## PRs
- none open

## Issues
- #168 (Shelf Map can show the practice copy's data) — waits for the owner's yes
- #150 (mapping.csv: add Alma collection codes, stop depending on names) — owner decided 2026-12-16 to keep the CSV as is for now
- #152 (research: automated pre-ship test of the NDE_TEST view) — research, writes the guidelines
- #159 (Primo's native top banner vs our announcement strip) — opened 21.12; our strip was removed 22.12 (#163); check on the sandbox from 24.1.27, then the owner decides
- #110 (Shelf Map missing buttons reported 11.11.26) — 4 of 7 fixed and verified live; cases 1, 4, 7 (B1 copies mapped only in B2), cabinet 52A `792.75` typo and Simchoni `355.1` gap wait on staff; not urgent, recheck on report
- #75 (Primo NDE Angular 20 upgrade, Feb 2027) — live NDE on Angular 19 since 10.12 (#142); Angular 20 build ready on branch `upgrade/angular-20` (#135 done), versions aligned with Ex Libris' own Angular 20 template on 21.12 (#158); Primo sandbox still on Angular 19.1.3 on 21.12. Next: #138 (sandbox tests) from 24.1.27, when the Primo sandbox gets Angular 20 (a cloud reminder task fires that day and comments on #138); optional before then: #137 (local checks of the Angular 20 build); after 7.2.27: #139 (merge, upload to NDE, drop old token names)
- #14 (call-number handling tied to Central Library conventions) — research; needed before a second library
- #47 (let Alma Sandbox origin fetch Shelf Map data from CloudFront) — CORS change is infrastructure; needs the user
- #27 (onboard Neiman library to Shelf Map) — on hold until the user calls for it

## Done recently
- 2026-12-22: #157 (weekly Ex Libris watch) — removed, not repaired: Ex Libris moved its updates to a new portal. Read the month's [release notes](https://knowledge.ag-software.clarivate.com/primo/en-us/Release_Notes/Primo_VE/2027/January.html) by hand before a release, and say "check upstream" for template changes. The owner asked Ex Libris for an MCP server for its release notes
- 2026-12-22: #161 (all Hebrew menu labels bold) merged in #162; #163 (welcome strip removed, staff approved); both live on NDE (package b15c63a), checked in Hebrew and English
- 2026-12-22: #165 (Angular 20 leaked into live packages) — live is back on Angular 19; the build now refuses a mismatch
- 2026-12-17: #153 (Shelf Map label vanished on hover) — fixed in #154, live on NDE (package 09f040f), checked by the owner and in Hebrew and English
- 2026-12-16: #149 (Shelf Map button missing on the English UI) — fixed in #151, live on NDE (package c50ae37), all 19 collections verified in both languages

## Other
- NDE_MAPS_MANGER#205 (reject floor-plan SVGs with script content at upload) — open in that repo; say when to build it
- #110 case 7 side note: the Shelf Map button shows even when every copy is on loan — product decision for staff, not filed
