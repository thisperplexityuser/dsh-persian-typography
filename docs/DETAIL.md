# Persian typography for DeepSeek Harness

`@local/dsh-persian-typography` is a client-only DSH bundle that applies the eight static **Iran Yekan** font weights (`100, 300, 400, 500, 700, 800, 900, 950`) and a transparency-first **weighted RTL/LTR direction classifier** to the text surfaces of DeepSeek Harness.

## Version 1.0.1 fix

Direction application is now idempotent. Version 1.0.0 called `setAttribute('dir', ...)` on the To-dos header and on every `li` on every re-scan, even when the value was unchanged. While assistant text streamed, the mutation observer scheduled a scan every frame and rewrote those attributes continuously (measured 369 attribute mutations in 180 frames on a To-dos fixture, 41 per element), invalidating style and making the To-dos panel jitter. The runtime now compares the current `dir` attribute and direction class before writing, so steady-state scans produce zero DOM writes.

## Version 1.0.2 fix

The expanded To-dos list could oscillate because of scrollbar feedback, not DOM writes. Its host CSS is `overflow-y: auto` with `overflow-x` computed to `auto`. RTL list items move the in-progress `StateDot` spinner to the right edge; the rotating spinner box protrudes 1-2 px past the list's right edge depending on rotation angle. That toggles a horizontal scrollbar, which changes the list's client height, which in turn resizes the vertical scrollbar; with fewer than 7 items the panel height itself alternates by 5 px. Reproduced in Edge with real 5 px scrollbars: 3 distinct layouts across 60 frames, e.g. `listH 104` with no horizontal bar versus `listH 109` with the bar. The injected stylesheet now forces `overflow-x: hidden !important` on `[data-testid="todo-panel"] ul`; rows already ellipsize with `white-space: nowrap`, so no horizontal scrolling is needed. After the fix the fixture keeps a single stable layout.

## Covered surfaces

| Surface | DOM hook | What is changed |
|---|---|---|
| Assistant replies | `.markdown` roots (`[class*="markdown"]`) | Each `p`, heading, block quote, list, table, cell, `dt` and `dd` gets its own direction; code and math stay untouched |
| User messages | `[data-message-bubble]` | The bubble text gets direction and font; the surrounding flex stack keeps its original alignment |
| Composer | `[data-composer-input]`, `[data-composer-placeholder]` | The Lexical contenteditable root and placeholder are classified from their readable text; chips and quote nodes are excluded |
| **To-dos panel** | `[data-testid="todo-panel"]` | Header button and each `li` item get their own direction; the panel root gets the font |
| **Ongoing Goal bar** | `[data-goal-bar]` | Label, objective and error spans get their own direction; the inline edit `textarea` is classified from its value; icons and action buttons stay in place |
| Memory tab and Memory settings | `.pm-root` including `.pm-root.pm-side-root`, `.pm-root.pm-dialog-root`, `.pm-root.pm-composer-panel` | Semantic text blocks (`p`, headings, `li`, `dt`, `dd`, `label`, titled/text blocks) are classified independently; text inputs and textareas get direction and font; the panel root gets the font |
| Snitch reports | `[data-four-role-narrator-panel]`, `[data-four-role-narrator-toggle]` | Snitch message paragraphs, metadata, status, empty states, title and header toggle get the font; paragraphs get a weighted `dir` and `unicode-bidi: isolate` that overrides the panel's `plaintext` rule |

The plugin also adds a font class to the assistant Markdown root, user stack, composer, To-do panel, Goal bar, every `.pm-root` and the Snitch panel/toggle. Font rules explicitly exclude `code`, `pre`, `kbd`, `samp`, KaTeX, code cards, code blocks, contenteditable chips/quotes, SVG/canvas/math, aria-hidden icons and non-text input types.

## Direction model

1. Readable text is collected from each target block. Descendants matching excluded code/math/chip/icon selectors are skipped.
2. Text is split on whitespace. Edge punctuation/symbols are trimmed.
3. Tokens without Arabic-script or Latin-script letters (numbers, punctuation, emoji, URLs, paths, e-mail, semver, all-caps acronyms 2-5 characters, known technical abbreviations and file names) carry zero weight.
4. A pure Persian/Arabic word gets weight 1 on the RTL side; a pure Latin word gets weight 1 on the LTR side. A mixed word splits weight by its letter counts.
5. If RTL weight is greater, the block gets `dir="rtl"`; if LTR weight is greater, it gets `dir="ltr"`. On an exact tie, the first strong token decides. With no strong tokens the element is left untouched and inherits its direction.
6. Direction is applied with classes using `direction`, `text-align: start`, and `unicode-bidi: isolate` with `!important`, so inline styles from existing panels (for example Snitch's `plaintext` and `rtl` styles) cannot defeat the decision.

Original `dir` attributes and class tokens are tracked per element. Disabling/unloading the plugin removes all injected classes, attributes, style and font faces without rewriting any message text.

## Fonts and fallback

The bundle embeds the eight TTF files from the user's Iran Yekan directory as base64 and registers them with `FontFace` under the unique family name `DSH IranYekan`. The stack is:

```
"DSH IranYekan", "IRANYekan", "Segoe UI", Tahoma, "Noto Sans Arabic", system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"
```

The supplied TTF files cover 511 code points each: ASCII, Latin-1, Persian/Arabic letters, ZWNJ and Persian/Arabic digits. They do not cover most special punctuation (`« » — … “ ”`), arrows or emoji, so the fallback stack is mandatory. The eight files total 476,520 bytes; the built client bundle is approximately 658 KB.

Check the redistribution terms of Iran Yekan before publishing the bundle publicly. The TTF directory provided for this build contains no licence file.

## Installation

Install the bundle from GitHub with **Plugins → Add plugin** (for example `github:<owner>/<repo>`). Before enabling it, remove or disable `ai-rtl-dsh`, because that plugin writes direction and Vazirmatn font rules to overlapping DOM nodes with its own observers and would fight this plugin's state.

The bundle supports DSH `^0.3.0-rc.4` (`engines.dsh`). In the desktop profile it is loaded by the running Desktop/Web client; no `app.asar` rebuild is required. For the personalized fork, a local bundle installed in `D:\DSH\home\profiles\desktop` is picked up by the local window. The separate Server window loads the remote DSH origin and only receives the plugin if the bundle is installed on that remote Host as well.

## Rebuild from source

```powershell
$node = 'D:\DSH\home\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe'
Set-Location 'D:\DSH\workstation-1\plugins\dsh-persian-typography'
& $node scripts/build.mjs
& $node --test tests/engine.test.mjs tests/runtime.test.mjs
```

`scripts/build.mjs` reads `D:\Iran-Yekan-Fonts` (override with `IRAN_YEKAN_FONT_DIR`), validates the `OS/2.usWeight` values `100,300,400,500,700,800,900,950`, generates `src/font-data.js` and bundles `src/engine.js`, `src/font-data.js` and `src/runtime.js` into the DSH client loader file `client.js`.

## Known limits

- Direction is applied to text blocks; the Memory plugin's hard-coded left padding, left borders and horizontal flex geometry are not mirrored in this version. Persian text is right-aligned inside its block, while the surrounding card chrome remains left-anchored.
- Native Electron menus, tray labels and dialogs are outside the DOM and are not affected.
- The Server/Remote window is a separate renderer that loads the remote origin; install the bundle on that Host to style it.
- The plugin has no in-app settings button in version 1.0.2. Enable/disable it from **Plugins**; unloading restores original `dir` attributes and removes injected font/style resources.
- Only Arabic-script and Latin-script letters contribute to the score; other scripts and all technical tokens are neutral.
