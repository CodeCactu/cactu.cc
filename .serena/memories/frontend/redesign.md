# Frontend redesign (port of project/demo/v3)

Plan + status: `frontend/REDESIGN.md` (steps 1-8, slice table mapping v3 functions to target slices, data the backend lacks, open decisions, legacy list).
- Reference = `project/demo/v3/` (`index.html` home, `jam.html` CactuJam); behaviour/look to match, code not to copy (classic global scripts).
- Legacy removed with the new home page (steps 2, 4-6 done); still from before: `features/backends/`, `lib/core/functions`.
- Home hero/roster -> `pages/_page/`; jam header/terms/board -> `pages/cactu-jam/_page/`; `features/cactuJam/` holds only the edition data/phase both pages show.
- Not served by the backend: edition metadata (`features/cactuJam/edition.ts`), category/rating texts (jam page + translation dictionary).
- Steps 1–7 done (step 3's dragDrop with step 7). Step 7's review follow-ups (deadline only in cached HTML and not checked by the backend, page 500 without the backend, comment flush on pagehide, …) are listed in REDESIGN.md under step 7; start there.
- Mark finished steps in REDESIGN.md, not here.
