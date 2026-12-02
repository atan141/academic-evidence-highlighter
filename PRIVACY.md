# Privacy Policy for Agate: Academic Evidence Highlighter

Effective date: December 1, 2026

Agate: Academic Evidence Highlighter is a Chrome extension that helps users find candidate evidence in scholarly search results, article pages, and PDFs. This policy explains what information the extension uses and how it handles that information.

## Summary

Agate: Academic Evidence Highlighter processes page text locally in the user's browser to provide its evidence-highlighting features. The extension does not sell user data, does not use user data for advertising, and does not send paper text, research questions, browsing activity, or PDF text to the developer's servers.

## Information the Extension Uses

The extension may use the following information when the user opens or scans a page:

- Page text from the active tab, such as article text, abstracts, visible search results, and citation/reference sections.
- For dynamic pages where scanning is allowed, scroll events can trigger another local check of newly loaded visible text. Results from loaded sections are accumulated in memory for the current page and research settings.
- In scholarly-only mode, the page address is checked against known scholarly publisher domains and academic URL patterns before the page-reading script is loaded. External article-result links clicked on Google Scholar also qualify their destination without using article language as a criterion. If a page is not recognized, its content is not read unless the user explicitly chooses **Scan this page once** and the address is not on the blocked list.
- PDF text from accessible online PDFs or from PDF files the user manually selects with **Scan saved PDF**.
- The active tab title and URL, used to label results and exports.
- When an external Google Scholar result link is clicked, the side panel temporarily keeps the source tab ID and click time in memory. It uses this to recognize the destination tab as scholarly; it does not keep the clicked link URL or page text in browser storage or send it outside the browser. The click record expires after 60 seconds, and the destination eligibility is cleared when the tab navigates or closes.
- The visible search field value or search query in the active page URL may be checked locally while the side panel is open on a page eligible for automatic scanning, so a newly selected page search can update the research question and concepts.
- User-entered research settings, including the research question, concept fields, extra terms, sort preference, and filter preference.
- Website block rules entered by the user. These are compared locally with the active tab's address before the extension requests page text or injects its page-reading script. A matching address is not scanned, including after a manual scan request. Domain rules cover that domain and its subdomains; path rules cover the selected path and its child paths. A path rule cannot distinguish an in-page view that does not change the address.
- Scroll events from a page where the page-reading script has been loaded, used only to request another scan of newly loaded content when automatic scanning is enabled. Scroll events are not logged or sent to the developer.
- Scan mode, pause state, and whether the one-time version 0.17.0 notice was dismissed.
- Candidate evidence results generated from the current page or PDF.
- A separate set of research fields for each open tab, held in Chrome session storage so switching tabs restores that tab's question and concepts. This tab-to-settings map is cleared when a tab closes or the browser session ends.

## How the Information Is Used

This information is used only to provide and improve the extension's single purpose: helping users identify candidate evidence in research materials for human review.

Specifically, the extension uses page/PDF text to:

- Find sentences that may relate to the user's research question.
- Highlight candidate evidence on readable web pages.
- Show evidence cards in the side panel.
- Export a CSV file when the user chooses to export results.
- Detect references/bibliographies so those results can be labeled separately.

## Language

The side panel interface is available in English, Simplified Chinese, Japanese, and Spanish. Chrome selects the interface language from the browser's language setting; other languages fall back to English. Question matching automatically combines space-separated words with locally segmented Chinese, Japanese, or Korean terms when those scripts appear in the question or page. The browser's built-in segmenter is used locally; text is not sent to a translation service. A small built-in alias maps bamboo to 竹子 and 竹材. This is not general-purpose translation: the paper's sentences, the user's research question and concepts, and matched terms are not translated.

## Storage

The extension uses Chrome storage to remember:

- Research question
- Concept 1
- Concept 2
- Extra terms
- Sort preference
- Filter preference
- Automatic scan mode
- Pause state
- One-time version notice dismissal state
- Blocked website and path rules

Chrome Sync stores the current research fields and interface settings. The block rules are stored separately in Chrome local storage for this browser profile and are not put in Chrome Sync. Separately, Chrome session storage maps each open tab to its own research question, concepts, and extra terms so switching tabs restores that tab's context. The tab map is memory-only and is cleared when a tab closes or the browser session ends. Depending on the user's Chrome settings, the current field values may sync across signed-in Chrome browsers; the developer does not receive this stored information.

Candidate evidence results are kept in the extension side panel and in memory in the current page while the user is working, so results from content loaded during scrolling can be accumulated. They are not uploaded to the developer. CSV files are created only when the user clicks **Export CSV**.

## Sharing and Selling Data

Agate: Academic Evidence Highlighter does not sell user data.

The extension does not send page text, PDF text, research questions, or generated results to the developer or to advertising, analytics, data-broker, or AI services. Research fields and interface preferences are stored through Chrome Storage Sync, which may sync them across the user's signed-in Chrome browsers according to Chrome's sync settings. The developer does not receive those synced values.

The extension currently has no backend server and no external AI API connection. If a future version adds optional cloud or AI features, this policy should be updated before that version is published.

## Website and PDF Access

The page-reading script is not loaded on every website. Before any page text is requested, the extension checks the active address against the user's local blocked-address list. Matching pages are skipped in every scan mode, including manual scans. A domain rule covers that domain and its subdomains; a path rule covers that path and child paths. Path rules depend on the page address, so a private view that keeps the same URL requires blocking the whole site. In **Scholarly pages only** mode, the extension first checks the active tab's address locally; recognized scholarly publisher domains, academic URL patterns, and external result pages opened from Google Scholar are eligible for automatic scanning. Eligibility does not depend on the article language. For an unrecognized address, the extension does not load its page-reading script, inspect page text or search fields, or request scroll scans. The side panel offers a one-time scan that runs only if the user chooses it, unless the address matches a blocked rule. User block rules and known non-scholarly communication/social domains take priority over the Google Scholar result-link exception. In **Any page** mode, visible text on the active page may be scanned automatically; this may include personal communications displayed on a page the user has chosen to scan, such as email or chat messages, unless that address is blocked. **Only when I click Scan** waits for a manual scan action. On pages where automatic scanning is allowed, scrolling can trigger scans of newly loaded visible text. Users can pause automatic scanning. The extension does not bypass paywalls, subscriptions, publisher access controls, or DRM. Infinite feeds only expose content after the site loads it; users may need to scroll to load more.

When the extension attempts to fetch an accessible PDF link, the browser may include the user's existing site cookies or login session for that request. The extension does not read, store, or transmit those cookies.

## User Control

Users can:

- Edit or clear research settings in the side panel.
- Use **Clear all** to clear fields, results, and page highlights.
- Each open tab restores its own research question and concepts when you return to it; **Clear all** clears those fields for the current tab.
- Pause automatic scanning in the side panel, use manual-only mode, or choose which pages are scanned. Pausing clears current results and page highlights from open tabs while keeping the research settings. If the user starts a scan while paused, the extension asks before turning pause off; resuming scans the active eligible page.
- If a user starts a page or saved-PDF scan while paused, the extension asks before turning pause off; confirming **Resume and scan** resumes scanning and proceeds. Resuming from the pause button scans the active eligible page automatically.
- Add or remove blocked domains and paths in the **Blocked sites** panel section. Removing a rule makes the address eligible under the selected scan mode; users can remove rules at any time.
- Remove the extension from Chrome at any time.

## Limited Use Statement

The use of information received from Google APIs will adhere to the Chrome Web Store User Data Policy, including the Limited Use requirements.

## Contact

For privacy questions, contact the developer through the support contact listed on the Chrome Web Store listing.
