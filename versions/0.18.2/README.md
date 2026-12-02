# Agate: Academic Evidence Highlighter 0.18.2

Latest version snapshot. The previous 0.17.13 snapshot remains available.

- `extension/`: source files for loading the unpacked extension in Chrome.
- `agate-0.18.2.zip`: packaged extension ZIP for the Chrome Web Store release.
- `manifest.json`: repository-layout manifest for this snapshot.

## What changed in 0.18.2

- Adds a compact blocked-sites popover with removable domain and path rules.
- Checks blocked addresses before requesting page text, including during manual scans; domain rules cover subdomains and path rules cover child paths.
- Sorts blocked-site rules alphabetically and keeps them in local browser storage rather than Chrome Sync.
- Follows the system light/dark preference with a grayscale theme.
- Updates the store description and privacy/data-use documentation for the block list and theme behavior.
