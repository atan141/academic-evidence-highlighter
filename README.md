# Agate: Academic Evidence Highlighter

A Chrome extension prototype for finding candidate evidence while reading research pages.

The working extension folder is version 0.19.16. It automatically matches space-separated words alongside Chinese, Japanese, and Korean text, including mixed-language pages and PDFs. CJK terms can match despite spacing differences. CJK words and sentences are segmented locally with the browser’s built-in language segmenter. Page highlights can be clicked to locate their corresponding result card. Reference entries stay out of in-page highlights. Citation-rich sentences in article prose are no longer labeled as reference entries solely because they contain several citations. A small built-in bilingual alias links bamboo with 竹子 and 竹材; this is not general-purpose translation. Extra terms are split by comma and semicolon punctuation variants, including full-width and ideographic marks, regardless of interface language; spaces remain within each phrase. Scholarly-page recognition includes selected regional journal platforms in Chinese, Japanese, Korean, Spanish/Portuguese, Russian, and German-language publishing, alongside existing publisher and article-page checks. This is a domain-based heuristic, not language detection. Localized help buttons show definitions on hover, focus, or click, and the header stays on one line in the side panel. It retains the interface translations, removable blocked-sites list, and automatic grayscale theme from 0.18.2. Block rules are checked against the active address before page text is read. A domain blocks the full domain and its subdomains; a path blocks that path and child paths. Path rules cannot distinguish a message view that keeps the same address, so block the whole site in that case. The list is stored locally in the browser profile.

The 0.17.13 baseline scans scholarly search results, visible article text, modern web-app text, and accessible PDFs; splits long article paragraphs into candidate sentences; highlights likely evidence sentences when the page layout supports it; creates review cards; and exports a CSV. Automatic scanning defaults to scholarly pages only. Pause clears current results and page highlights while keeping research settings; trying to scan while paused asks before resuming, and resuming automatically scans the active eligible page. Scholarly-only mode checks the page address against known scholarly publishers and academic URL patterns before loading the page-reading script. Unrecognized pages are not read for scanning; the panel explains this and offers a one-time scan button. Any page mode can scan visible text on the current page, including personal communications displayed there; scrolling on an allowed page can trigger scans of newly loaded text. YouTube search results in Any page mode can show matching video titles as title matches clearly marked not evidence. Each open tab can keep its own research question and concepts for the browser session, so returning to a tab restores that tab's search. In dynamic feeds, the extension rescans as the user scrolls and accumulates results in page memory; switching tabs does not clear them. Reloading, closing the tab, or navigating away ends that page's in-memory result session. No results database or cloud result storage is used. The paper's sentences and the user's own question and concepts are never translated — only the extension's buttons, instructions, labels, and summary templates change language. Script detection allows space-separated and CJK terms to be matched together locally. The built-in bamboo alias covers bamboo, 竹子, and 竹材; the extension does not translate arbitrary terms or guarantee semantic equivalence.

## Version Snapshots

The extension packages and version snapshots are in [`versions/`](versions/README.md): [0.16.3](versions/0.16.3/), [0.17.11](versions/0.17.11/), and [0.17.12](versions/0.17.12/) are earlier finalized Web Store versions. [0.18.2](versions/0.18.2/) contains the blocked-sites controls, alphabetical block list, and automatic grayscale theme. [0.19.16](versions/0.19.16/) is the current selected candidate for a future Web Store update; it includes the source, developer-test ZIP, and reusable store notes. It has not been submitted or published. These are folders in the repository, not separate branches. Branches are temporary lines of development; folders keep multiple version snapshots together.

## Load It In Chrome

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Choose this folder:

   `extension`

5. Open Google Scholar, another scholarly search page, an article abstract page, or an HTML full-text article.
6. Click the extension icon. On scholarly pages, it can fill the question/concepts from the search and scan automatically. Use **Pause scanning** to clear current results and highlights while keeping your research settings. If you choose to scan while paused, confirm **Resume and scan**; resuming from the pause button automatically scans the active eligible page.

## What Works Now

- Tries to fill the research question and concepts from the current search page.
- Updates the research question/concepts when the active page search query changes.
- Watches scrolling on the active page, scans newly loaded content, and accumulates unique results in memory for that page and question. On fast-moving feeds, scroll at a pace that lets each loaded section be scanned; content that was never loaded cannot be scanned.
- Restores an open page's in-memory results when returning to its tab; pausing clears current results and page highlights while keeping research settings.
- Remembers separate research questions and concepts for each open tab and restores that tab's search when you return. These tab associations live only for the browser session.
- Includes long abstract paragraphs in text scanning, then splits them into sentences so findings in lengthy abstracts are not skipped while shorter references are scanned.
- Parses one-word and multi-word organism searches like `seagull food diet`, `black phoebe food diet`, and `what does seagull eat`.
- Adds guide mode for broad searches like `hamster care guide`, prioritizing practical care recommendations about housing, feeding, bedding, handling, hygiene, health, and veterinary care.
- Guards the page script against duplicate injection when Chrome already loaded it.
- Keeps PDF parser fallback quiet so expected fallback behavior does not appear as an extension error.
- Detects reference/bibliography sections and labels those matches as `reference` instead of high/medium/low evidence.
- Remembers the research question, two concepts, and extra terms.
- Automatically combines space-separated and Chinese, Japanese, or Korean terms in questions, concepts, webpages, and PDFs. It uses local script-aware word and sentence segmentation and a small built-in bamboo alias (bamboo, 竹子, 竹材); it does not translate arbitrary words.
- Uses the research question to change the filter. For example, "what does pink flamingo eat?" prioritizes eating/food evidence and downranks diet-color sentences that do not answer the question.
- For food questions, checks that the sentence or nearby text is actually about the target organism, so food evidence for another species is penalized.
- Scans article/full-text HTML pages, visible page text, and tries the first accessible PDF link when page text has no matches.
- If an online PDF blocks extension access, use **Scan saved PDF** to scan a locally saved PDF file in the sidebar. Saved PDFs are parsed with bundled PDF.js first, with a rough parser as fallback.
- PDF results include page numbers. For accessible online PDF tabs, clicking a PDF result tries to jump Chrome's PDF viewer to that page; for saved local PDFs, the card shows the page number to inspect manually.
- Highlights candidate evidence sentences on the page when it can wrap the exact sentence.
- Extra-highlights extracted answer words inside the sentence, such as possible food items or relationship terms.
- Lets the sidebar sort results by paper order or highest compatibility, and filter by confidence. The default filter is **All except references**, with separate options for **References only** and **All including references**.
- Clicking a result card jumps to the matching highlight on the page when the result came from page text.
- Auto-clears stale results and scans the newly active page when you switch to a different research paper tab.
- Starts in **Scholarly pages only** automatic scanning mode. Change it to **Any page** or **Only when I click Scan** in the side panel.
- Recognizes scholarly publishers and academic URL patterns before loading the page-reading script. External result pages opened from Google Scholar are also eligible, regardless of article language; blocked sites and known non-scholarly communication/social domains still take priority. Other unrecognized pages are not inspected in scholarly-only mode unless you explicitly choose **Scan this page once**.
- Provides a visible **Pause scanning** control, a paused toolbar badge, and the `Alt+Shift+P` keyboard shortcut. Pausing clears results and highlights from open tabs while keeping saved research settings. A manual scan while paused asks before turning pause off; resuming automatically scans the active eligible page.
- Loads the page-reading script only when automatic scanning is allowed or you explicitly scan, rather than injecting it into every website on browser startup.
- Distinguishes pages with no readable text from pages whose text simply has no candidates for the current research question.
- In Scholarly pages only mode, checks the address before loading the page-reading script. Unrecognized pages are not read unless you choose **Scan this page once**. In Any page mode, YouTube search-title matches are labeled as titles and explicitly not evidence; descriptions and transcripts should be scanned for study findings.
- Remembers sidebar sort/filter preferences, such as Highest compatibility, across tabs and reloads.
- Shows the side panel interface in English, Simplified Chinese, Japanese, or Spanish, following the browser's Chrome language setting (other languages fall back to English). The paper's sentences, the user's question and concepts, and matched terms are never translated; only interface words, card tags, and summary templates change language. The matcher automatically combines space-separated and Chinese, Japanese, or Korean text without a separate language selector.
- Lets users add removable domain-wide or path-specific blocked addresses. Rules are checked before the extension requests page text or injects its page reader; matching pages are skipped in every scan mode. Rules stay in local browser storage. A path rule depends on the address changing, so block the whole domain when a private view does not have its own URL.
- **Clear all** clears the search fields, results, and page highlights.
- Creates sidebar cards with:
  - one-sentence summary
  - concepts
  - evidence type
  - confidence
  - exact sentence
- Exports a CSV table for later checking.

## Important Limitation

Chrome's built-in PDF viewer and embedded site viewers such as JSTOR are protected or iframe-heavy, so normal content scripts cannot reliably draw highlights inside every PDF the same way they can highlight article HTML pages. This prototype now tries to fetch direct/accessible PDF links and extract text for evidence cards. If a publisher returns `403`, the browser can display the PDF but the extension is blocked from fetching it directly; use **Scan saved PDF** as the fallback. Scanned image PDFs and encrypted PDFs may still fail because there is no selectable text to extract.

## Policy Documents

- `PRIVACY.md` explains what information the extension uses and how it is handled.
- `TERMS.md` explains candidate-evidence limits, user responsibilities, and copyright/paywall expectations.
- `DATA_USAGE.md` contains Chrome Web Store privacy-form notes and permission justifications.
- `SUBMISSION_CHECKLIST.md` contains upload and listing text suggestions.
- `MAINTENANCE_CHECKLIST.md` is the required review checklist for future code, privacy, policy, and release changes.

Current submitted public privacy policy URL:

`https://docs.google.com/document/d/1-CyYBNFgZTvN7RcAJ7G5qynrXcyXUMSCYMdSgZMPfEs/edit?usp=sharing`

## Best Next Step

The most useful product path is:

1. Keep this sidebar workflow.
2. Build a PDF.js Evidence Reader that renders pages and highlights inside the extension, instead of only producing sidebar evidence cards.
3. Add optional AI extraction through a small backend, so API keys and paper text are handled safely.
4. Add project folders and deduped exports across many papers.
