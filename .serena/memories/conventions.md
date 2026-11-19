# Conventions

User-enforced style (also in `eslint-config-eye`, run by Oxlint through the root `oxlint.config.ts`); apply to all TS/JS/Svelte/Astro:
- Spaces inside call/definition/index parens & brackets: `fn( a, b )`, `arr[ i ]`; sole object/array arg hugs: `fn({ a:1 })`.
- Dense inline objects `{ a:1, b:2 }`; destructuring with inner spaces `const { a } = x`.
- Param types without space after colon: `fn( req:Bun.BunRequest )`.
- Strings: template literals by default (also for imports' non-path strings, keys, CSS values); double quotes only where impossible.
- Guards one line, no braces: `if (!x) return`, placed directly under the variable they check; blank line between groups.
- Ternaries: when the first branch is long (or multi-line) and the second short, negate the condition so the short one comes first: `!edition ? null : await load( … )`, `fromBottom >= corner ? 0 : Math.round( … )`.
- Lambdas: `x => ...` without parens for a single plain param; `(a, b) =>` with no inner spaces.
- `type` over `interface`; `function` declarations over const arrows; no nested named functions (use a function variable inside).
- No `void` operator; no return type annotations unless required.
- Loading state encoding: `undefined` = not initialized, `null` = no data, `Promise` = loading, value = loaded (see `authRune.svelte.ts`).
- Descriptive names (no abbreviations except ctx, i, etc.). File order: imports, types, constants, main export, helpers.
- Code grouped into small blank-line-separated sections; comment directly above the group.
- Comments only for what the name and type don't say (a rule, a reason, a unit, a non-obvious contract like "at least one"). No comments restating a field or function (`slug`, `editionNumber`, "The user's votes in the jam"); an id's purpose belongs in its type name (branded `GameId`), not a comment. Notes about a list's order go on the function that returns it, not on the item type.
- Comments: on code -> `//` lines (never `/* */`); standalone (file header, section title, followed by an empty line) -> `/* */`; describing a top-level declaration (function, constant, type, component props) -> JSDoc `/** */`. No HTML comments in templates (Astro ships them to the page).
- Function names imperative (`createGrid`, `measureDistance`); a file is named after its main export; named exports (default only where the framework needs it: components, generated `_translation`).
- Type literals in TS types keep lint's spacing `{ name: string }` (Oxlint enforces it), unlike value objects `{ a:1 }`.

Project patterns:
- Feature-folder organisation (`src/features/<name>/`), imports via `@fet/`, `@lib/`, `@/` aliases.
- Backend endpoints named `<verb><Thing>Endpoint`; API errors `{ code }` in UPPER_SNAKE.
- Brand names keep their case everywhere, also in the cactu font: `CactuJam` (always PascalCase), `CactuWiki`, `Cactu`.
- Tests: runs of consecutive single-line ``test( `name`, () => … )`` are aligned so `() =>` starts in one column (pad after the name); multi-line tests keep the normal layout.
- Markdown (docs, memories, chat): inline code that contains backticks (template literals) uses a double-backtick span, ``fn( `x` )``; with a backtick at its start or end, pad it with spaces: `` `x` ``.
- Translation YAML: a text containing `#` is wrapped in double quotes (` #` starts a YAML comment and silently cuts the text); no comments; keys grouped by kind of text, same names in every slice: `meta`, `nav`, `headings`, `labels`, `actions`, `phrases` (+ domain groups like the jam's `categories`).
- Frontend styles in co-located `*.module.css` (PascalCase file name matching the component). One declaration per line (`property: value;`), never several on one line; an empty line between sibling rules.
