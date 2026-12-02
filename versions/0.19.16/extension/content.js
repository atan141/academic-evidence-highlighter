(() => {
if (globalThis.__EEH_CONTENT_LOADED__) {
  return;
}
globalThis.__EEH_CONTENT_LOADED__ = true;

// Localized generated summary templates: the template words come from
// _locales via chrome.i18n, while user terms and paper text stay verbatim
// as placeholders. Matching stays local; the selected language controls token
// and sentence segmentation without translating user or page text.
const t = (key, subs) => chrome.i18n.getMessage(key, subs);

if (isGoogleScholarUrl(location.href)) {
  document.addEventListener("click", reportGoogleScholarResultClick, true);
  document.addEventListener("auxclick", reportGoogleScholarResultClick, true);
}
document.addEventListener("click", handleEvidenceHighlightClick, true);

let scrollIdleTimer = 0;
let lastScrollSignalAt = 0;
let pageReaderDisabled = false;
let accumulatedSettingsKey = "";
const accumulatedResults = new Map();

const RELATION_TERMS = [
  "related",
  "relationship",
  "associated",
  "association",
  "correlated",
  "correlation",
  "linked",
  "increased",
  "decreased",
  "higher",
  "lower",
  "more",
  "less",
  "greater",
  "reduced",
  "effect",
  "effects",
  "influence",
  "influenced",
  "impact",
  "impacts",
  "predict",
  "predicts",
  "driven",
  "caused",
  "mediated",
  "varied",
  "varies",
  "compared",
  "whereas"
];

const EVIDENCE_PATTERNS = [
  { type: "care guidance", terms: ["care", "guide", "should", "must", "require", "provide", "avoid", "housing", "bedding", "feeding", "veterinary"] },
  { type: "relationship", terms: ["related", "relationship", "associated", "association", "correlated", "linked"] },
  { type: "increase/decrease", terms: ["increased", "decreased", "higher", "lower", "more", "less", "greater", "reduced"] },
  { type: "food evidence", terms: ["eat", "eats", "eaten", "ate", "feed", "feeding", "fed on", "foraging", "consume", "consumed", "diet consists", "prey", "stomach contents", "algae", "shrimp", "crustaceans", "insects", "fish", "seeds", "fruit", "nectar"] },
  { type: "effect", terms: ["effect", "effects", "influence", "impact", "predict", "caused", "driven"] },
  { type: "comparison", terms: ["compared", "whereas", "than", "between"] },
  { type: "candidate evidence", terms: [] }
];

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.expectedUrl && location.href !== message.expectedUrl) {
    sendResponse({ ok: false, skipped: true, title: document.title, url: location.href });
    return true;
  }

  if (message?.type === "EEH_SUGGEST") {
    sendResponse({
      ok: true,
      suggestion: suggestSettingsFromPage(),
      title: document.title,
      url: location.href,
      isPdfLike: location.href.toLowerCase().includes(".pdf"),
      pdfLinks: findPdfLinks()
    });
    return true;
  }

  if (message?.type === "EEH_DISABLE") {
    pageReaderDisabled = true;
    window.removeEventListener("scroll", handlePageScroll, true);
    clearHighlights();
    accumulatedSettingsKey = "";
    accumulatedResults.clear();
    sendResponse({ ok: true, disabled: true });
    return true;
  }

  if (message?.type === "EEH_SCAN") {
    if (message.automatic && message.expectedUrl && location.href !== message.expectedUrl) {
      sendResponse({ ok: false, skipped: true, title: document.title, url: location.href });
      return true;
    }
    if (pageReaderDisabled && !message.automatic && !message.explicitScan) {
      sendResponse({ ok: false, skipped: true, title: document.title, url: location.href });
      return true;
    }
    pageReaderDisabled = !message.automatic && !message.allowScroll;
    if (pageReaderDisabled) window.removeEventListener("scroll", handlePageScroll, true);
    else window.addEventListener("scroll", handlePageScroll, { capture: true, passive: true });
    const scan = scanPage(message.settings || {});
    sendResponse({
      ok: true,
      results: scan.results,
      pageTextLength: scan.pageTextLength,
      pageBodyTextLength: scan.pageBodyTextLength,
      pageBlockCount: scan.pageBlockCount,
      title: document.title,
      url: location.href,
      isPdfLike: location.href.toLowerCase().includes(".pdf"),
      pdfLinks: findPdfLinks()
    });
    return true;
  }

  if (message?.type === "EEH_CLEAR") {
    clearHighlights();
    accumulatedSettingsKey = "";
    accumulatedResults.clear();
    sendResponse({ ok: true });
    return true;
  }

  if (message?.type === "EEH_GET_CACHED_RESULTS") {
    const settingsKey = JSON.stringify({ url: location.href, settings: message.settings || {} });
    sendResponse({
      ok: true,
      results: settingsKey === accumulatedSettingsKey ? [...accumulatedResults.values()] : [],
      title: document.title,
      url: location.href,
      isPdfLike: location.href.toLowerCase().includes(".pdf")
    });
    return true;
  }

  if (message?.type === "EEH_FOCUS") {
    const found = focusHighlight(message.id, message.sentence);
    sendResponse({ ok: true, found });
    return true;
  }
});

function isGoogleScholarUrl(value) {
  try {
    return /(^|\.)scholar\.google\./i.test(new URL(value).hostname);
  } catch {
    return false;
  }
}

function reportGoogleScholarResultClick(event) {
  const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!target || !target.closest(".gs_r, .gs_rt, .gs_or_ggsm")) return;
  try {
    const destination = new URL(target.href, location.href);
    if (!/^https?:$/.test(destination.protocol) || destination.hostname === location.hostname) return;
    chrome.runtime.sendMessage({ type: "EEH_SCHOLAR_LINK_CLICKED" }).catch(() => {});
  } catch {
    // Ignore malformed or non-web links.
  }
}

function handlePageScroll(event) {
  if (pageReaderDisabled) return;
  if (!event.isTrusted) return;
  const reportScroll = () => {
    lastScrollSignalAt = Date.now();
    try {
      chrome.runtime.sendMessage({ type: "EEH_SCROLL_ACTIVITY" }).catch(() => {});
    } catch {
      // The extension may be reloading while this page is open.
    }
  };
  if (Date.now() - lastScrollSignalAt >= 1500) reportScroll();
  window.clearTimeout(scrollIdleTimer);
  scrollIdleTimer = window.setTimeout(() => {
    if (Date.now() - lastScrollSignalAt >= 1000) reportScroll();
  }, 1300);
}

function scanPage(settings) {
  clearHighlights();

  const settingsKey = JSON.stringify({ url: location.href, settings });
  if (settingsKey !== accumulatedSettingsKey) {
    accumulatedSettingsKey = settingsKey;
    accumulatedResults.clear();
  }
  accumulatedResults.forEach((result) => { result.canHighlight = false; });

  const intent = inferIntent(settings);
  const conceptTerms = normalizeTerms([
    settings.conceptOne,
    settings.conceptTwo
  ]);
  const questionTerms = termsFromText(settings.question || "");
  const extraTerms = parseExtraTerms(settings.extraTerms || "");
  const allTerms = [...new Set([...conceptTerms, ...questionTerms, ...extraTerms])];

  const blocks = getReadableBlocks();
  const candidates = [];
  const pageTextLength = blocks.reduce((total, block) => total + normalizeSpaces(block.innerText || "").length, 0);
  const pageBodyTextLength = normalizeSpaces(document.body?.innerText || "").length;

  blocks.forEach((block, blockIndex) => {
    const text = normalizeSpaces(block.innerText || "");
    if (!text || (block.isVideoTitle ? text.length < 4 : isShortTextBlock(text))) return;
    const context = getTargetContext(settings, text);
    const isReference = isReferenceBlock(block, text);

    const sentences = block.isVideoTitle ? [text] : splitSentences(text);
    sentences.forEach((sentence) => {
      const scored = block.isVideoTitle
        ? scoreVideoTitle(sentence, allTerms, intent)
        : scoreSentence(sentence, conceptTerms, allTerms, intent, context);
      if (scored.score < intent.threshold) return;
      const answerTerms = extractAnswerTerms(sentence, intent);

      const id = `eeh-${Date.now()}-${blockIndex}-${candidates.length}-${Math.random().toString(36).slice(2, 7)}`;
      candidates.push({
        id,
        sentence,
        answerTerms,
        summary: block.isVideoTitle
          ? "This YouTube video title matches your search terms. A title is not evidence; scan the description or transcript for study findings."
          : summarizeSentence(sentence, settings, intent),
        concepts: conceptLabel(settings, scored.matches),
        evidenceType: block.isVideoTitle ? "video title (not evidence)" : (isReference ? "reference" : inferEvidenceType(sentence)),
        confidence: block.isVideoTitle ? "low" : (isReference ? "reference" : confidenceFromScore(scored.score, intent, scored.directness)),
        score: scored.score,
        order: candidates.length,
        matchedTerms: scored.matches,
        pageTitle: document.title,
        url: location.href,
        ...(block.isVideoTitle ? { sourceType: "video_title" } : {})
      });
    });
  });

  const deduped = dedupeCandidates(candidates).slice(0, 80);
  deduped.forEach((candidate) => {
    const block = blocks.find((item) => normalizeSpaces(item.innerText || "").includes(candidate.sentence));
    const element = block?.element || block;
    candidate.canHighlight = Boolean(
      candidate.confidence !== "reference"
      && element
      && !block?.isTextFallback
      && highlightSentence(element, candidate)
    );
    const key = normalizeSpaces(candidate.sentence).toLowerCase();
    accumulatedResults.set(key, candidate);
  });

  while (accumulatedResults.size > 1000) {
    accumulatedResults.delete(accumulatedResults.keys().next().value);
  }

  return { results: deduped, pageTextLength, pageBodyTextLength, pageBlockCount: blocks.length };
}

function isReferenceBlock(block, text) {
  const referenceContainer = block.closest?.([
    "[id='refs' i]", "[id='references' i]", "[id^='references-' i]", "[id^='ref-list' i]", "[id='reference-list' i]",
    "[class~='references' i]", "[class~='reference-list' i]", "[class~='ref-list' i]",
    "[id*='bibliography' i]", "[class*='bibliography' i]"
  ].join(","));
  if (referenceContainer) {
    return true;
  }
  return /^(?:references|reference list|bibliography|literature cited|works cited|referencias|bibliografía|bibliografia|referências|literaturverzeichnis|список литературы|литература|参考文献|参考資料|文献|참고문헌)\s*[:：]?$/iu.test(normalizeSpaces(text));
}

function getReadableBlocks() {
  const selector = [
    "p",
    "li",
    "td",
    "blockquote",
    ".gs_rs",
    ".gs_a",
    ".abstract",
    "[id*='abstract' i]",
    "[class*='abstract' i]",
    "[class~='abs']",
    "[id='Abs' i]",
    ".article p",
    ".article",
    ".body p",
    ".content p"
  ].join(",");

  const articleBlocks = [...document.querySelectorAll(selector)]
    .filter((el) => isVisible(el))
    .filter((el) => {
      const text = normalizeSpaces(el.innerText || "");
      // Long abstract paragraphs are common on journal pages. Sentence
      // splitting below handles them; dropping them hid the actual findings
      // while shorter bibliography entries were still scanned.
      return text.length >= 35 && text.length <= 8000;
    })
    .filter((el) => {
      const childText = [...el.querySelectorAll(selector)]
        .filter((child) => child !== el)
        .map((child) => normalizeSpaces(child.innerText || ""))
        .join(" ");
      const ownText = normalizeSpaces(el.innerText || "");
      return !childText || childText.length < ownText.length * 0.75;
    });

  const articleTextLength = articleBlocks.reduce(
    (total, block) => total + normalizeSpaces(block.innerText || "").length,
    0
  );
  const videoTitleBlocks = getYouTubeVideoTitleBlocks();
  if (articleBlocks.length && articleTextLength >= 500) return [...videoTitleBlocks, ...articleBlocks];

  // Modern social and single-page apps often put visible copy in generic
  // containers rather than paragraphs. Use their explicit text containers
  // (not the entire page body) as a conservative fallback.
  const fallbackSelector = [
    "[dir='auto']",
    "[role='main']",
    "[role='article']",
    "main",
    "article",
    "section"
  ].join(",");
  const fallbackCandidates = [...document.querySelectorAll(fallbackSelector)]
    .filter((el) => isVisible(el))
    .filter((el) => {
      const text = normalizeSpaces(el.innerText || "");
      return text.length >= 35 && text.length <= 1200;
    });
  const fallbackSet = new Set(fallbackCandidates);
  const appBlocks = fallbackCandidates.filter((el) => {
    const childText = [...el.querySelectorAll(fallbackSelector)]
      .filter((child) => fallbackSet.has(child))
      .map((child) => normalizeSpaces(child.innerText || ""))
      .join(" ");
    const ownText = normalizeSpaces(el.innerText || "");
    return !childText || childText.length < ownText.length * 0.75;
  });
  if (appBlocks.length) return [...videoTitleBlocks, ...articleBlocks, ...appBlocks];

  // Last resort for accessible pages built without semantic text blocks.
  // The side panel still controls when these blocks are scanned. These text
  // blocks support result cards, but cannot always be highlighted in place.
  const bodyLines = (document.body?.innerText || "")
    .split(/\n+/)
    .map((line) => normalizeSpaces(line))
    .filter((line) => line.length >= 3);
  const textBlocks = [];
  let current = "";
  bodyLines.forEach((line) => {
    const next = current ? `${current} ${line}` : line;
    if (next.length > 800 && current.length >= 20) {
      textBlocks.push(current);
      current = line;
    } else {
      current = next;
    }
  });
  if (current.length >= 20) textBlocks.push(current);
  if (textBlocks.length) {
    return [
      ...videoTitleBlocks,
      ...articleBlocks,
      ...textBlocks.map((innerText) => ({ innerText, isTextFallback: true })),
    ];
  }
  return [...videoTitleBlocks, ...articleBlocks];
}

function getYouTubeVideoTitleBlocks() {
  if (!/(^|\.)youtube\.com$/i.test(location.hostname) || !location.pathname.startsWith("/results")) return [];
  const selector = [
    "ytd-video-renderer #video-title",
    "ytd-rich-grid-media #video-title",
    "ytd-compact-video-renderer #video-title",
    "yt-lockup-view-model #video-title",
    "a#video-title",
    "a#video-title-link",
    "a.yt-lockup-metadata-view-model__title"
  ].join(",");
  const seen = new Set();
  return [...document.querySelectorAll(selector)]
    .filter((element) => !seen.has(element) && seen.add(element))
    .filter((element) => isVisible(element))
    .map((element) => ({ element, innerText: normalizeSpaces(element.innerText || element.textContent || ""), isVideoTitle: true }))
    .filter((block) => block.innerText.length >= 4 && block.innerText.length <= 300);
}

function scoreSentence(sentence, conceptTerms, allTerms, intent = inferIntent({}), context = {}) {
  const lower = sentence.toLowerCase();
  const matches = [];
  let score = 0;

  const conceptMatches = conceptTerms.filter((term) => includesTerm(lower, term));
  if (conceptMatches.length === 1) score += 3;
  if (conceptMatches.length >= 2) score += 8;
  matches.push(...conceptMatches);

  for (const term of allTerms) {
    if (!conceptMatches.includes(term) && includesTerm(lower, term)) {
      score += containsCjkScript(term) ? 3 : (term.length > 8 ? 2 : 1);
      matches.push(term);
    }
  }

  const relationMatches = RELATION_TERMS.filter((term) => includesTerm(lower, term));
  if (relationMatches.length) {
    score += Math.min(4, relationMatches.length + 1);
    matches.push(...relationMatches.slice(0, 3));
  }

  if (conceptTerms.length >= 2 && conceptMatches.length < 2 && relationMatches.length === 0) {
    score -= 2;
  }

  if (intent.kind === "food") {
    const foodEvidence = classifyFoodEvidence(sentence, context);
    if (foodEvidence.directness === "direct") {
      score += 12;
      matches.push(...foodEvidence.matches.slice(0, 4));
    } else if (foodEvidence.directness === "method") {
      score += 2;
      matches.push(...foodEvidence.matches.slice(0, 3));
    } else if (foodEvidence.directness === "behavior") {
      score -= 1;
      matches.push(...foodEvidence.matches.slice(0, 2));
    } else {
      score -= 6;
    }

    if (foodEvidence.offTopic) score -= 18;
    return { score, matches: [...new Set(matches)].slice(0, 10), directness: foodEvidence.directness };
  }

  if (intent.kind === "guide") {
    const guideEvidence = classifyGuideEvidence(sentence);
    if (guideEvidence.directness === "direct") {
      score += 10;
      matches.push(...guideEvidence.matches.slice(0, 5));
    } else if (guideEvidence.directness === "topic") {
      score += 4;
      matches.push(...guideEvidence.matches.slice(0, 4));
    } else {
      score -= 4;
    }
    return { score, matches: [...new Set(matches)].slice(0, 10), directness: guideEvidence.directness };
  }

  return { score, matches: [...new Set(matches)].slice(0, 10), directness: "general" };
}

function scoreVideoTitle(title, allTerms, intent) {
  const matches = allTerms.filter((term) => includesTerm(title.toLowerCase(), term));
  return { score: matches.length ? intent.threshold : 0, matches, directness: "title" };
}

function splitSentences(text) {
  let chunks = [text];
  if (containsCjkScript(text)) {
    const locale = getCjkLocale(text);
    if (typeof Intl.Segmenter === "function") {
      const segmenter = new Intl.Segmenter(locale, { granularity: "sentence" });
      chunks = [...segmenter.segment(text)].map(({ segment }) => normalizeSpaces(segment));
    } else {
      chunks = text.split(/(?<=[。！？!?])\s*|\n+/u).map(normalizeSpaces);
    }
  }
  return [...new Set(chunks.flatMap((chunk) => {
    const westernSentences = splitWesternSentences(chunk);
    return westernSentences.length > 1 ? westernSentences : [chunk];
  }).map(normalizeSpaces))]
    .filter((sentence) => {
      const minLength = containsCjkScript(sentence) ? 8 : 20;
      return codePointLength(sentence) >= minLength && codePointLength(sentence) <= 800;
    });
}

function splitWesternSentences(text) {
  const marker = "\u0000";
  const abbreviations = /\b(?:e\.g|i\.e|et al|fig|eq|dr|prof|vs|no|inc|approx|dept|vol|pp)\./gi;
  const protectedText = text.replace(/\s+/g, " ").replace(abbreviations, (match) => match.replaceAll(".", marker));
  return protectedText
    .split(/(?<=[.!?])\s+(?=[A-Z0-9(])/)
    .map((sentence) => sentence.replaceAll(marker, ".").trim())
    .filter((sentence) => sentence.length >= 20 && sentence.length <= 800);
}

function summarizeSentence(sentence, settings, intent = inferIntent(settings)) {
  const trimmed = sentence.replace(/\s+/g, " ").trim();
  const conceptOne = settings.conceptOne?.trim();
  const conceptTwo = settings.conceptTwo?.trim();

  if (intent.kind === "food" && conceptOne) {
    const food = inferFoodAnswer(trimmed);
    return food ? t("summary_food", [conceptOne, food]) : compressSentence(trimmed);
  }

  if (intent.kind === "guide") {
    const topic = extractGuideTopic(trimmed);
    return topic ? t("summary_care", topic) : compressSentence(trimmed);
  }

  if (conceptOne && conceptTwo) {
    const direction = inferDirection(trimmed);
    return t("summary_relation", [conceptOne, direction, conceptTwo]);
  }

  if (settings.question?.trim()) {
    return compressSentence(trimmed);
  }

  return compressSentence(trimmed);
}

const FOOD_EVIDENCE_TERMS = [
  "eat",
  "eats",
  "eaten",
  "ate",
  "feed",
  "feeds",
  "feeding",
  "fed on",
  "forage",
  "forages",
  "foraging",
  "consume",
  "consumes",
  "consumed",
  "diet consists",
  "diet included",
  "prey",
  "stomach contents",
  "crop contents",
  "algae",
  "brine shrimp",
  "plankton",
  "shrimp",
  "crustaceans",
  "insects",
  "fish",
  "seeds",
  "fruit",
  "nectar"
];

function inferIntent(settings) {
  const text = `${settings.question || ""} ${settings.conceptTwo || ""} ${settings.extraTerms || ""}`.toLowerCase();
  if (/\b(what|which).*\b(eat|eats|food|diet|feed|prey)\b/.test(text) || /\b(food|diet|prey|feeding)\b/.test(text)) {
    return { kind: "food", threshold: 5 };
  }
  if (/\b(care|guide|husbandry|handling|housing|bedding|cage|enrichment|veterinary|health|cleaning)\b/.test(text)) {
    return { kind: "guide", threshold: 6 };
  }
  return { kind: "relationship", threshold: 3 };
}

function inferFoodAnswer(sentence) {
  const patterns = [
    /\b(?:eat|eats|eaten|ate|feed(?:s|ing)? on|fed on|forage(?:s|d)? on|consume[sd]?)\s+([^.;:,()]{3,90})/i,
    /\bdiet (?:consists of|included|includes|was composed of)\s+([^.;:,()]{3,90})/i,
    /\b(?:prey|food items?) (?:included|include|were|was)\s+([^.;:,()]{3,90})/i
  ];

  for (const pattern of patterns) {
    const match = sentence.match(pattern);
    if (match?.[1]) return cleanAnswer(match[1]);
  }

  const foods = sentence.match(/\b(algae|brine shrimp|shrimp|crustaceans?|insects?|fish|mollusks?|seeds?|fruits?|nectar|plants?)\b/gi);
  return foods ? [...new Set(foods.map((item) => item.toLowerCase()))].slice(0, 4).join(", ") : "";
}

function extractAnswerTerms(sentence, intent = inferIntent({})) {
  if (intent.kind === "food") {
    const foods = sentence.match(/\b(algae|diatoms?|cyanobacteria|brine shrimp|shrimp|crustaceans?|copepods?|mollusks?|insects?|larvae|fish|seeds?|fruits?|nectar|plants?|plankton)\b/gi) || [];
    if (foods.length) return [...new Set(foods.map((item) => item.toLowerCase()))].slice(0, 8);

    const object = sentence.match(/\b(?:eat|eats|eaten|ate|feed(?:s|ing)? on|fed on|forage(?:s|d)? on|consume[sd]?|diet (?:consists of|included|includes|was composed of))\s+([^.;:,()]{3,90})/i);
    if (object?.[1]) return splitAnswerPhrase(object[1]);

    if (/\bfilter feeding|filter-feeding\b/i.test(sentence)) return ["filter feeding"];
    return [];
  }

  if (intent.kind === "guide") {
    const terms = sentence.match(/\b(housing|cage|enclosure|bedding|substrate|nesting|food|feeding|water|diet|handling|social|solitary|exercise|wheel|enrichment|cleaning|hygiene|temperature|humidity|veterinary|illness|disease|stress|avoid|provide|required|should|must)\b/gi) || [];
    return [...new Set(terms.map((term) => term.toLowerCase()))].slice(0, 8);
  }

  const relation = sentence.match(/\b(?:related to|associated with|correlated with|increased|decreased|higher|lower|greater|reduced|influenced|affected|predicted)\s+([^.;:,()]{3,90})/i);
  return relation?.[1] ? splitAnswerPhrase(relation[1]) : [];
}

function classifyGuideEvidence(sentence) {
  const careTopics = sentence.match(/\b(housing|cage|enclosure|bedding|substrate|nesting|food|feeding|water|diet|handling|social|solitary|exercise|wheel|enrichment|cleaning|hygiene|temperature|humidity|veterinary|illness|disease|stress)\b/gi) || [];
  const actionWords = sentence.match(/\b(should|must|require[sd]?|need[sd]?|provide[sd]?|avoid(?:ed)?|keep|kept|clean(?:ed)?|monitor(?:ed)?|recommend(?:ed)?|suitable|appropriate|essential|important|safe|unsafe)\b/gi) || [];
  const genericOnly = /\b(book|chapter|website|guide|handbook|study|analysis|review)\b/i.test(sentence) && !careTopics.length;

  if (genericOnly) return { directness: "none", matches: [] };
  if (careTopics.length && actionWords.length) {
    return {
      directness: "direct",
      matches: [...new Set([...careTopics, ...actionWords].map((item) => item.toLowerCase()))]
    };
  }
  if (careTopics.length) {
    return {
      directness: "topic",
      matches: [...new Set(careTopics.map((item) => item.toLowerCase()))]
    };
  }
  return { directness: "none", matches: [] };
}

function extractGuideTopic(sentence) {
  const match = sentence.match(/\b(?:should|must|require[sd]?|need[sd]?|provide[sd]?|avoid(?:ed)?|keep|kept|recommend(?:ed)?)\s+([^.;:,]{4,110})/i);
  if (match?.[1]) return cleanAnswer(match[1]);
  const terms = sentence.match(/\b(housing|cage|enclosure|bedding|food|feeding|water|handling|exercise|enrichment|cleaning|temperature|veterinary|illness|stress)\b/gi);
  return terms ? [...new Set(terms.map((term) => term.toLowerCase()))].slice(0, 4).join(", ") : "";
}

function splitAnswerPhrase(value) {
  return value
    .replace(/\b(?:and|or|the|a|an|of|from|their|its|such as|including)\b/gi, ",")
    .split(/[,;/]+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 2 && part.length < 45)
    .slice(0, 8);
}

function classifyFoodEvidence(sentence, context = {}) {
  const specificFoods = sentence.match(/\b(algae|diatoms?|cyanobacteria|brine shrimp|shrimp|crustaceans?|copepods?|mollusks?|insects?|larvae|fish|seeds?|fruits?|nectar|plants?)\b/gi) || [];
  const directDietPhrase = /\b(diet (?:consists of|included|includes|was composed of)|prey (?:included|include|were|was)|food items? (?:included|include|were|was)|stomach contents? (?:contained|included))\b/i.test(sentence);
  const directEatingObject = /\b(eat|eats|eaten|ate|consume[sd]?|fed on|feed(?:s|ing)? on|forage(?:s|d)? on)\s+([^.;:,()]{3,90})/i.test(sentence);
  const methodOnly = /\bfilter feeding|filter-feeding|filter feeders?|filter-feeders?\b/i.test(sentence);
  const behaviorOnly = /\b(feed(?:ing|s)?|forag(?:e|es|ed|ing))\b/i.test(sentence);
  const habitatOrAbundanceOnly = /\b(habitat|habitats|wetland|wetlands|mudflat|mudflats|water depth|agricultural fields?|paddy fields?|abundance|density|distribution|spatial|disturbance|food resources?)\b/i.test(sentence);
  const colorOnly = /\b(color|colour|plumage|pigment|carotenoid|pink|red|orange|ornament|feather)\b/i.test(sentence);

  if (specificFoods.length && (directDietPhrase || directEatingObject || /\b(prey|food items?|stomach contents?|diet)\b/i.test(sentence))) {
    return {
      directness: "direct",
      matches: [...new Set([...specificFoods.map((item) => item.toLowerCase()), "direct food item"])],
      offTopic: targetMismatch(sentence, context)
    };
  }

  if (specificFoods.length && !colorOnly && !habitatOrAbundanceOnly) {
    return {
      directness: "direct",
      matches: [...new Set(specificFoods.map((item) => item.toLowerCase()))],
      offTopic: targetMismatch(sentence, context)
    };
  }

  if (methodOnly) {
    return { directness: "method", matches: ["filter feeding"], offTopic: false };
  }

  if (behaviorOnly) {
    return {
      directness: "behavior",
      matches: ["feeding/foraging behavior"],
      offTopic: habitatOrAbundanceOnly || colorOnly
    };
  }

  return { directness: "none", matches: [], offTopic: habitatOrAbundanceOnly || colorOnly || targetMismatch(sentence, context) };
}

function getTargetContext(settings, blockText = "") {
  const aliases = targetAliases(settings.conceptOne || "");
  return {
    aliases,
    blockHasTarget: aliases.some((alias) => includesTerm(blockText.toLowerCase(), alias))
  };
}

function targetMismatch(sentence, context = {}) {
  if (!context.aliases?.length) return false;
  const lower = sentence.toLowerCase();
  if (context.aliases.some((alias) => includesTerm(lower, alias))) return false;
  if (context.blockHasTarget && !mentionsOtherLikelyBird(lower, context.aliases)) return false;
  return true;
}

function targetAliases(rawTarget) {
  const target = rawTarget.toLowerCase().trim();
  if (!target) return [];
  const aliases = new Set([target]);
  target.split(/\s+/).filter((word) => word.length > 3).forEach((word) => {
    aliases.add(word.endsWith("s") ? word.slice(0, -1) : word);
  });

  const known = {
    "black phoebe": ["black phoebe", "phoebe", "sayornis nigricans"],
    "pink flamingo": ["pink flamingo", "flamingo", "flamingos"],
    "pink flamingos": ["pink flamingo", "flamingo", "flamingos"],
    "greater flamingo": ["greater flamingo", "flamingo", "flamingos", "phoenicopterus roseus"]
  };
  (known[target] || []).forEach((alias) => aliases.add(alias));
  return [...aliases];
}

function mentionsOtherLikelyBird(lowerSentence, targetAliasesList) {
  const birdWords = [
    "flamingo", "flamingos", "phoebe", "phoebes", "gull", "gulls", "seagull", "seagulls",
    "robin", "robins", "duck", "ducks", "goose", "geese", "warbler", "warblers",
    "sparrow", "sparrows", "heron", "herons", "egret", "egrets", "ibis", "ibises",
    "shorebird", "shorebirds", "sandpiper", "sandpipers", "tern", "terns"
  ];
  return birdWords.some((bird) => lowerSentence.includes(bird) && !targetAliasesList.some((alias) => includesTerm(lowerSentence, alias)));
}

function cleanAnswer(value) {
  return value
    .replace(/\b(?:and|or|the|a|an|of|from|their|its)\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function inferDirection(sentence) {
  if (/\b(higher|greater|more|increased|increase|positive|positively)\b/i.test(sentence)) {
    return t("direction_increase");
  }
  if (/\b(lower|less|decreased|decrease|reduced|negative|negatively)\b/i.test(sentence)) {
    return t("direction_decrease");
  }
  if (/\b(no|not|neither|unrelated|not associated|no association|no relationship)\b/i.test(sentence)) {
    return t("direction_unclear");
  }
  return t("direction_general");
}

function compressSentence(sentence) {
  const clean = sentence.replace(/\([^)]{35,}\)/g, "").replace(/\s+/g, " ").trim();
  if (clean.length <= 150) return clean;
  return `${clean.slice(0, 147).replace(/\s+\S*$/, "")}...`;
}

function inferEvidenceType(sentence) {
  const lower = sentence.toLowerCase();
  for (const pattern of EVIDENCE_PATTERNS) {
    if (pattern.terms.some((term) => includesTerm(lower, term))) return pattern.type;
  }
  return "candidate evidence";
}

function conceptLabel(settings, matches) {
  const concepts = [settings.conceptOne, settings.conceptTwo]
    .map((item) => item?.trim())
    .filter(Boolean);
  return concepts.length ? concepts.join(" + ") : matches.slice(0, 4).join(" + ");
}

function highlightSentence(block, candidate) {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || parent.closest("script, style, textarea, input, .eeh-highlight")) {
        return NodeFilter.FILTER_REJECT;
      }
      return normalizeSpaces(node.nodeValue || "").length ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    }
  });

  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);

  // Publisher pages often split a sentence across inline elements (emphasis,
  // links, superscripts). Match normalized text across nodes, then wrap each
  // text fragment separately so Range.surroundContents never crosses markup.
  let normalized = "";
  const positions = [];
  let pendingSpace = null;
  for (const node of nodes) {
    const text = node.nodeValue || "";
    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];
      if (/\s/.test(char)) {
        if (normalized && !normalized.endsWith(" ") && !pendingSpace) pendingSpace = { node, index };
        continue;
      }
      if (pendingSpace) {
        normalized += " ";
        positions.push(pendingSpace);
        pendingSpace = null;
      }
      normalized += char.toLowerCase();
      positions.push({ node, index });
    }
  }

  const target = normalizeSpaces(candidate.sentence).toLowerCase();
  const matchStart = normalized.indexOf(target);
  if (matchStart < 0) return false;
  const matchEnd = matchStart + target.length;
  const fragments = [];
  for (let position = matchStart; position < matchEnd; position += 1) {
    const { node, index } = positions[position];
    const previous = fragments[fragments.length - 1];
    if (previous && previous.node === node && previous.end === index) previous.end += 1;
    else fragments.push({ node, start: index, end: index + 1 });
  }

  for (const fragment of fragments.reverse()) {
    const range = document.createRange();
    range.setStart(fragment.node, fragment.start);
    range.setEnd(fragment.node, fragment.end);
    const mark = document.createElement("mark");
    mark.className = "eeh-highlight";
    mark.dataset.eehId = candidate.id;
    mark.dataset.confidence = candidate.confidence;
    range.surroundContents(mark);
    emphasizeAnswerTerms(mark, candidate.answerTerms || []);
  }
  return fragments.length > 0;
}

function clearHighlights() {
  document.querySelectorAll(".eeh-answer").forEach((span) => {
    span.replaceWith(document.createTextNode(span.textContent || ""));
  });
  document.querySelectorAll("mark.eeh-highlight").forEach((mark) => {
    mark.replaceWith(document.createTextNode(mark.textContent || ""));
  });
  document.querySelectorAll(".eeh-highlight").forEach((el) => {
    el.classList.remove("eeh-highlight", "eeh-active");
    delete el.dataset.eehId;
    delete el.dataset.confidence;
  });
}

function focusHighlight(id, sentence = "") {
  document.querySelectorAll(".eeh-active").forEach((el) => el.classList.remove("eeh-active"));
  let el = document.querySelector(`[data-eeh-id="${CSS.escape(id)}"]`);
  if (!el && sentence) {
    el = findElementContainingSentence(sentence);
  }
  if (!el) return false;
  el.classList.add("eeh-active");
  el.classList.remove("eeh-pulse");
  el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
  window.setTimeout(() => {
    el.classList.add("eeh-pulse");
    window.setTimeout(() => el.classList.remove("eeh-pulse"), 1800);
  }, 350);
  return true;
}

function handleEvidenceHighlightClick(event) {
  const target = event.target instanceof Element ? event.target : event.target?.parentElement;
  const highlight = target?.closest("mark.eeh-highlight[data-eeh-id]");
  if (!highlight) return;
  event.preventDefault();
  event.stopPropagation();
  chrome.runtime.sendMessage({
    type: "EEH_HIGHLIGHT_CLICKED",
    id: highlight.dataset.eehId,
    url: location.href
  }).catch(() => {});
}

function findElementContainingSentence(sentence) {
  const target = normalizeSpaces(sentence);
  if (!target) return null;
  const blocks = getReadableBlocks();
  const block = blocks.find((item) => normalizeSpaces(item.innerText || "").includes(target));
  return block?.element || block || null;
}

function emphasizeAnswerTerms(container, terms) {
  const uniqueTerms = [...new Set(terms.map((term) => term.trim()).filter((term) => term.length > 2))]
    .sort((a, b) => b.length - a.length)
    .slice(0, 8);
  if (!uniqueTerms.length) return;

  uniqueTerms.forEach((term) => wrapTerm(container, term));
}

function wrapTerm(container, term) {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (node.parentElement?.closest(".eeh-answer")) return NodeFilter.FILTER_REJECT;
      return node.nodeValue?.toLowerCase().includes(term.toLowerCase()) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    }
  });
  const node = walker.nextNode();
  if (!node) return;

  const text = node.nodeValue || "";
  const index = text.toLowerCase().indexOf(term.toLowerCase());
  if (index < 0) return;

  const range = document.createRange();
  range.setStart(node, index);
  range.setEnd(node, index + term.length);
  const span = document.createElement("span");
  span.className = "eeh-answer";
  range.surroundContents(span);
}

function confidenceFromScore(score, intent = inferIntent({}), directness = "general") {
  if (intent.kind === "food") {
    if (directness === "direct" && score >= 14) return "high";
    if (directness === "direct" && score >= 9) return "medium";
    if (directness === "method") return "medium";
    return "low";
  }
  if (intent.kind === "guide") {
    if (directness === "direct" && score >= 12) return "high";
    if (directness === "direct" || directness === "topic") return "medium";
    return "low";
  }
  if (score >= 10) return "high";
  if (score >= 6) return "medium";
  return "low";
}

function dedupeCandidates(candidates) {
  const seen = new Set();
  return candidates.filter((candidate) => {
    const key = candidate.sentence.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function termsFromText(text) {
  const stopWords = new Set([
    "about",
    "after",
    "again",
    "against",
    "also",
    "and",
    "are",
    "because",
    "been",
    "between",
    "does",
    "for",
    "from",
    "has",
    "have",
    "how",
    "into",
    "its",
    "that",
    "the",
    "their",
    "then",
    "there",
    "this",
    "with",
    "what",
    "when",
    "where",
    "whether",
    "which",
    "why"
  ]);

  const latinTerms = text.split(/[^\p{L}\p{N}-]+/u).filter((word) => {
    return word.length > 2 && !stopWords.has(word.toLowerCase());
  });
  const cjkTerms = containsCjkScript(text) ? cjkTermsFromText(text, stopWords) : [];
  return normalizeTerms([...latinTerms, ...cjkTerms]);
}

function cjkTermsFromText(text, latinStopWords = new Set()) {
  const stopWords = new Set([...latinStopWords,
    "的", "了", "和", "是", "在", "与", "及", "或", "把", "被", "这", "那", "什么", "如何", "怎么", "吗", "呢", "啊",
    "の", "は", "が", "を", "に", "で", "と", "も", "へ", "から", "まで", "です", "ます", "する", "した", "いる", "ある", "こと",
    "은", "는", "이", "가", "을", "를", "에", "의", "와", "과", "도", "로", "으로", "하다", "합니다", "것", "수"
  ]);
  if (typeof Intl.Segmenter === "function") {
    const segmenter = new Intl.Segmenter(getCjkLocale(text), { granularity: "word" });
    return normalizeTerms([...segmenter.segment(text)]
      .filter((part) => part.isWordLike)
      .map((part) => part.segment)
      .filter((term) => !stopWords.has(term.toLowerCase())));
  }
  const pieces = text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]+|[A-Za-z0-9-]{3,}/gu) || [];
  return normalizeTerms(pieces.filter((term) => !stopWords.has(term.toLowerCase())));
}

function containsCjkScript(text) {
  return /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(text);
}

function getCjkLocale(text) {
  if (/\p{Script=Hangul}/u.test(text)) return "ko";
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) return "ja";
  return "zh";
}

function codePointLength(text) {
  return [...text].length;
}

function isShortTextBlock(text) {
  if (containsCjkScript(text)) return codePointLength(text) < 8;
  return text.length < 35;
}

function suggestSettingsFromPage() {
  const queryInfo = getSearchQuery();
  if (!queryInfo.query) {
    return { question: "", conceptOne: "", conceptTwo: "", extraTerms: "", source: "none" };
  }

  const concepts = containsCjkScript(queryInfo.query)
    ? termsFromText(queryInfo.query).slice(0, 6)
    : inferConceptsFromQuery(queryInfo.query);
  if (containsCjkScript(queryInfo.query) && !concepts.length) concepts.push(queryInfo.query.trim());
  return {
    question: queryInfo.query,
    conceptOne: concepts[0] || "",
    conceptTwo: concepts[1] || "",
    extraTerms: concepts.slice(2, 6).join(", "),
    source: queryInfo.source
  };
}

function getSearchQuery() {
  const searchInputs = [
    ...document.querySelectorAll(
      "input[name='q'], input[type='search'], textarea[name='q'], input[role='combobox'], [role='combobox'] input, input[aria-label*='search' i], input[placeholder*='search' i]"
    )
  ];
  const activeSearchInput = searchInputs.find((input) => input === document.activeElement && isVisible(input) && input.value?.trim());
  const searchInput = activeSearchInput || searchInputs.find((input) => isVisible(input) && input.value?.trim());
  const inputValue = searchInput?.value?.trim();
  if (inputValue) return { query: inputValue, source: "search_input" };

  const url = new URL(location.href);
  const q = url.searchParams.get("q") || url.searchParams.get("query") || url.searchParams.get("search");
  if (q) return { query: q.trim(), source: "url_query" };

  return { query: "", source: "none" };
}

function inferConceptsFromQuery(query) {
  const commaParts = query
    .split(/[,;]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (commaParts.length >= 2) {
    const mainConcept = commaParts[0];
    const targetConcept = commaParts.slice(1).join(" / ");
    return [mainConcept, targetConcept, ...relatedTermsFor([mainConcept, targetConcept])];
  }

  const quoted = [...query.matchAll(/"([^"]+)"/g)]
    .map((match) => match[1].trim())
    .filter(Boolean);
  if (quoted.length >= 2) return [...quoted, ...relatedTermsFor(quoted)];

  const topicSplit = splitConceptAndTopic(query);
  if (topicSplit) return topicSplit;

  const cleaned = query
    .replace(/["()]/g, " ")
    .replace(/\b(relationship|relation|related|association|associated|correlation|effect|effects|impact|influence|between|versus|vs|and|with|of|on|in|to|for|the|a|an|does|do|is|are|how|what|when|where|why)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const words = cleaned.split(" ").filter((word) => word.length > 2);
  if (words.length <= 2) return words;

  const first = words.slice(0, Math.min(2, Math.ceil(words.length / 2))).join(" ");
  const second = words.slice(Math.min(2, Math.ceil(words.length / 2)), Math.min(words.length, 4)).join(" ");
  const rest = words.slice(4);
  return [first, second, ...rest, ...relatedTermsFor([first, second])].filter(Boolean);
}

function splitConceptAndTopic(query) {
  const topicWords = new Set([
    "diet",
    "food",
    "foods",
    "care",
    "guide",
    "guides",
    "husbandry",
    "handling",
    "housing",
    "bedding",
    "cage",
    "enrichment",
    "health",
    "veterinary",
    "eat",
    "eats",
    "eating",
    "fed",
    "feed",
    "feeds",
    "feeding",
    "prey",
    "forage",
    "foraging",
    "stomach",
    "contents"
  ]);
  const cleaned = query
    .replace(/[?]/g, " ")
    .replace(/\b(what|which|does|do|did|is|are|the|a|an|of|on|in|for|about|relationship|effect|impact)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const naturalEatQuestion = query.match(/\bwhat\s+(?:does|do|did)?\s*(.+?)\s+(?:eat|eats|feed on|prey on)\b/i);
  if (naturalEatQuestion?.[1]) {
    const mainConcept = naturalEatQuestion[1]
      .replace(/\b(the|a|an)\b/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (mainConcept) return [mainConcept, "food / diet", ...relatedTermsFor([mainConcept, "food / diet"])];
  }

  const words = cleaned.split(/\s+/).filter(Boolean);
  const firstTopicIndex = words.findIndex((word) => topicWords.has(word.toLowerCase()));
  if (firstTopicIndex <= 0) return null;

  const mainConcept = words.slice(0, firstTopicIndex).join(" ");
  const targetConcept = words.slice(firstTopicIndex).filter((word) => topicWords.has(word.toLowerCase())).join(" / ");
  if (!mainConcept || !targetConcept) return null;
  return [mainConcept, targetConcept, ...relatedTermsFor([mainConcept, targetConcept])];
}

function findPdfLinks() {
  return [...document.querySelectorAll("a[href]")]
    .map((link) => link.href)
    .filter((href) => /\.pdf(?:$|[?#])/i.test(href))
    .slice(0, 10);
}

function relatedTermsFor(concepts) {
  const text = concepts.join(" ").toLowerCase();
  const related = [];

  if (/\b(food|diet|feed|feeding|eat|eating|prey)\b/.test(text)) {
    related.push("feeding", "prey", "foraging", "stomach contents", "consumed");
  }

  if (/\b(care|guide|husbandry|handling|housing|bedding|cage|enrichment|health|veterinary)\b/.test(text)) {
    related.push("housing", "bedding", "feeding", "water", "handling", "enrichment", "cleaning", "veterinary");
  }

  if (/\b(climate|temperature|warming|rainfall|precipitation|drought)\b/.test(text)) {
    related.push("temperature", "precipitation", "warming", "drought", "seasonal");
  }

  if (/\b(forest|tree|canopy|habitat|cover)\b/.test(text)) {
    related.push("canopy", "habitat", "forest cover", "vegetation", "woodland");
  }

  if (/\b(tick|ticks|mite|mites|parasite|parasites)\b/.test(text)) {
    related.push("abundance", "density", "prevalence", "infestation", "host");
  }

  if (/\b(black phoebe|phoebe)\b/.test(text)) {
    related.push("Sayornis nigricans", "phoebe");
  }

  return [...new Set(related)].slice(0, 8);
}

function normalizeTerms(terms) {
  return [...new Set(terms.map((term) => term?.trim().toLowerCase()).filter(Boolean))];
}

function parseExtraTerms(value) {
  const terms = [];
  const quotes = new Map([
    ['"', '"'], ["'", "'"], ["“", "”"], ["‘", "’"], ["「", "」"], ["『", "』"]
  ]);
  const separators = /[,，、﹐﹑;；؛،]/u;
  let token = "";
  let closingQuote = "";
  const flush = () => {
    const term = token.trim();
    if (term) terms.push(term);
    token = "";
  };

  for (const char of String(value || "")) {
    if (closingQuote) {
      if (char === closingQuote) closingQuote = "";
      else token += char;
      continue;
    }
    if (quotes.has(char) && !token.trim()) {
      closingQuote = quotes.get(char);
      continue;
    }
    if (separators.test(char)) flush();
    else token += char;
  }
  flush();
  return normalizeTerms(terms);
}

function includesTerm(lowerText, term) {
  if (!term) return false;
  const normalized = term.toLowerCase().trim();
  const aliases = termAliases(normalized);
  if (aliases.some((alias) => matchesWholeTerm(lowerText, alias))) return true;
  if (containsCjkScript(normalized)) {
    const compactTerm = normalized.replace(/\s+/g, "");
    const compactText = lowerText.replace(/\s+/g, "");
    if (compactText.includes(compactTerm)) return true;
  }
  const words = normalized.split(/\s+/).filter((word) => word.length > 2);
  return words.length > 1 && words.some((word) => termAliases(word).some((alias) => matchesWholeTerm(lowerText, alias)));
}

function termAliases(term) {
  const bambooTerms = ["bamboo", "bamboos", "竹子", "竹材"];
  return bambooTerms.includes(term) ? bambooTerms : [term];
}

function matchesWholeTerm(lowerText, term) {
  if (containsCjkScript(term)) return lowerText.includes(term);
  if (matchesTermBoundary(lowerText, term)) return true;
  return term.endsWith("s") && matchesTermBoundary(lowerText, term.slice(0, -1));
}

function matchesTermBoundary(text, term) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}\\p{N}_])${escaped}(?=$|[^\\p{L}\\p{N}_])`, "u").test(text);
}

function normalizeSpaces(text) {
  return text.replace(/\s+/g, " ").trim();
}

function compactForSearch(text) {
  return normalizeSpaces(text).toLowerCase();
}

function isVisible(el) {
  const style = window.getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
}
})();
