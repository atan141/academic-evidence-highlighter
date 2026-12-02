# Agate: Academic Evidence Highlighter 0.19.16

Current selected candidate for the next Chrome Web Store update. The owner has identified this as the version to publish after their developer testing. It has not been submitted or published to the Web Store.

- `extension/`: unpacked extension source for local Chrome developer testing.
- `agate-0.19.16.zip`: packaged extension ZIP matching the developer-test build.
- `manifest.json`: repository-layout copy of the extension manifest.
- `STORE_NOTES.md`: draft listing copy and concise change notes for the eventual Web Store update.

## Included changes

- Matches space-separated words alongside Chinese, Japanese, and Korean text in mixed-language pages and PDFs; CJK matches tolerate spacing differences.
- Uses browser-local script-aware word and sentence segmentation. A small bamboo alias links bamboo with 竹子 and 竹材; this is not general translation.
- Splits extra terms on comma and semicolon punctuation variants, including full-width and ideographic forms, while preserving spaces inside phrases.
- Expands scholarly-page recognition with selected regional journal platforms. Recognition is domain and URL heuristic based, not language detection. Existing blocked-site rules still take priority.
- Improves reference handling: citation-rich article prose is not classified as a reference solely because it contains citations, and reference entries are excluded from in-page highlights.
- Lets users click page highlights to locate their corresponding result cards.
- Adds localized help text and preserves the established blocked-sites, pause, theme, and side-panel behavior.

See [`STORE_NOTES.md`](STORE_NOTES.md) for suggested public-facing copy. Confirm final listing text and package contents before submitting this candidate.
