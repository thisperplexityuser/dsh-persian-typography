# DSH Persian typography

Iran Yekan fonts (weights 100, 300, 400, 500, 700, 800, 900, 950) plus weighted RTL/LTR direction for DeepSeek Harness `0.3.0-rc.4`.

Version `1.0.2` fixes the expanded To-dos panel oscillation caused by the rotating in-progress spinner toggling a horizontal scrollbar in RTL list rows (`1.0.1` had made direction writes idempotent).

## What it covers

- Main session: assistant Markdown blocks, user message bubbles and the composer.
- **To-dos** card above the composer.
- **Ongoing Goal** bar above the composer, including its inline edit textarea.
- **Memory** tab, Memory pages, dialogs, composer popover and Memory settings (`.pm-root` surfaces).
- **Snitch** report panel and header toggle.

Code blocks, inline code, KaTeX, code cards, composer chips/quotes, icons and non-text inputs are explicitly excluded from direction and font overrides.

## Direction rule

Each text block is classified independently. Technical tokens (URL, e-mail, path, file name, semver, acronyms 2-5 uppercase letters, known abbreviations) and tokens without Arabic or Latin letters carry zero weight. Pure Arabic-script words and pure Latin words weigh 1; mixed words split their weight by letter count. Higher weight wins. Exact ties fall back to the first strong token. Fonts are registered with `FontFace` and the plugin cleans up its classes, `dir` attributes, style and font faces on dispose.

## Install

In DSH open **Plugins → Add plugin** and enter your GitHub repository (for example `github:thisperplexityuser/dsh-persian-typography`). Remove or disable `ai-rtl-dsh` before enabling this plugin to avoid two observers writing direction and font rules to the same nodes.

See [docs/DETAIL.md](docs/DETAIL.md) for the full surface map, build commands and known limits.

## Tests

```powershell
$node = 'D:\DSH\home\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe'
& $node --test tests/engine.test.mjs tests/runtime.test.mjs
```

## Licence

Plugin code is MIT. The embedded Iran Yekan TTF files are not covered by the plugin code licence; confirm their redistribution terms with the font provider before publishing the bundle publicly.
