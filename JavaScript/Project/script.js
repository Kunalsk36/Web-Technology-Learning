const CATEGORIES = [
  "fiction",
  "science_fiction",
  "philosophy",
  "classics",
  "history",
];

const CATEGORY_LABELS = {
  fiction: "Fiction",
  science_fiction: "Sci-Fi",
  philosophy: "Philosophy",
  classics: "Classics",
  history: "History",
};

const DEFAULT_COVER = "./assets/default-cover.png";
const BOTD_STORAGE_PREFIX = "botd_";
const CARD_WIDTH = 120;
const CARD_GAP = 20;
const POPULAR_FETCH_LIMIT = 40;
const POPULAR_MAX_VISIBLE_ROWS = 4;
const SUBJECT_PAGE_LIMIT = 24;

// Book of the Day DOM elements
const botdCard = document.getElementById("bookOfTheDayCard");
const botdCover = botdCard?.querySelector("img");
const botdTitle = botdCard?.querySelector("h2");
const botdAuthor = botdCard?.querySelector("h3");
const botdReadBtn = botdCard?.querySelector("button");

// Most Popular & Browse All DOM elements
const popularContainer = document.getElementById("popularBooksContainer");
const popularViewAllBtn = document.getElementById("popularViewAllBtn");
const browseContainer = document.getElementById("browseBooksContainer");
const browseViewMoreBtn = document.getElementById("browseViewMoreBtn");

let currentBotdUrl = null;
let midnightTimerId = null;

let popularBooks = [];
let popularExpanded = false;

let browseBooks = [];
let browseVisibleCount = 0;
let browseCategoryStates = [];
let browseCursor = 0;
let browseSeenKeys = new Set();
let isBrowseLoading = false;

// ---------- Shared Helpers ----------

function formatCategoryLabel(slug) {
  if (!slug) return "Book";
  if (CATEGORY_LABELS[slug]) return CATEGORY_LABELS[slug];
  return slug
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function buildCoverUrl(coverId, size = "M") {
  return coverId
    ? `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`
    : DEFAULT_COVER;
}

function buildReaderUrl(ia, key, availability) {
  const iaId = Array.isArray(ia)
    ? ia[0]
    : ia || availability?.identifier || null;

  if (iaId) {
    return {
      iaId,
      readUrl: `https://archive.org/details/${encodeURIComponent(iaId)}`,
    };
  }

  return {
    iaId: null,
    readUrl: key ? `https://openlibrary.org${key}` : null,
  };
}

function getCardsPerRow(container) {
  if (!container || container.clientWidth <= 0) return 8;
  return Math.max(
    1,
    Math.floor((container.clientWidth + CARD_GAP) / (CARD_WIDTH + CARD_GAP))
  );
}

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function setContainerStatus(container, message) {
  if (!container) return;
  const msg = document.createElement("p");
  msg.className = "booksStatusMsg";
  msg.textContent = message;
  container.replaceChildren(msg);
}

function createBookCard(book) {
  const card = document.createElement("div");
  card.className = "bookCard";
  card.title = `${book.title} — ${book.author}`;

  const cover = document.createElement("img");
  cover.src = book.coverUrl || DEFAULT_COVER;
  cover.alt = `${book.title} cover`;
  cover.loading = "lazy";
  cover.addEventListener("error", () => {
    if (!cover.src.endsWith("default-cover.png")) {
      cover.src = DEFAULT_COVER;
    }
  });

  const badge = document.createElement("p");
  badge.textContent = book.categoryLabel || "Book";

  const title = document.createElement("h1");
  title.textContent = book.title;

  const author = document.createElement("h2");
  author.textContent = book.author;

  card.append(cover, badge, title, author);

  if (book.readUrl) {
    card.addEventListener("click", () => {
      window.open(book.readUrl, "_blank", "noopener,noreferrer");
    });
  }

  return card;
}

function renderBookGrid(container, books, emptyMessage) {
  if (!container) return;
  if (!books || books.length === 0) {
    setContainerStatus(container, emptyMessage);
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const book of books) {
    fragment.appendChild(createBookCard(book));
  }
  container.replaceChildren(fragment);
}

// ---------- Book of the Day (12:00 AM Swap) ----------

function getTodayDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

function getSeededIndex(seedString, length) {
  let hash = 2166136261;
  for (let i = 0; i < seedString.length; i += 1) {
    hash ^= seedString.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % length;
}

function clearOldBotdCache(todayKey) {
  const currentKey = `${BOTD_STORAGE_PREFIX}${todayKey}`;
  for (let i = localStorage.length - 1; i >= 0; i -= 1) {
    const key = localStorage.key(i);
    if (key && key.startsWith(BOTD_STORAGE_PREFIX) && key !== currentKey) {
      localStorage.removeItem(key);
    }
  }
}

function getCachedBookOfTheDay(todayKey) {
  try {
    const raw = localStorage.getItem(`${BOTD_STORAGE_PREFIX}${todayKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.title || !parsed.readUrl) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveBookOfTheDay(todayKey, book) {
  try {
    localStorage.setItem(
      `${BOTD_STORAGE_PREFIX}${todayKey}`,
      JSON.stringify(book)
    );
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

function renderBookOfTheDay(book) {
  if (!botdCard || !botdCover || !botdTitle || !botdAuthor || !botdReadBtn) {
    return;
  }

  botdCover.src = book.coverUrl || DEFAULT_COVER;
  botdCover.alt = `${book.title} cover`;
  botdTitle.textContent = book.title;
  botdAuthor.textContent = book.author;
  currentBotdUrl = book.readUrl || null;
  botdReadBtn.disabled = !currentBotdUrl;
}

function setBotdLoadingState() {
  if (!botdTitle || !botdAuthor || !botdReadBtn || !botdCover) return;
  botdCover.src = DEFAULT_COVER;
  botdCover.alt = "Loading book cover";
  botdTitle.textContent = "Loading today's pick...";
  botdAuthor.textContent = "OpenShelf";
  currentBotdUrl = null;
  botdReadBtn.disabled = true;
}

function formatBookFromWork(work, categorySlug) {
  const author =
    work.authors
      ?.map((item) => item?.name)
      .filter(Boolean)
      .join(", ") || "Unknown Author";

  const { iaId, readUrl } = buildReaderUrl(
    work.ia,
    work.key,
    work.availability
  );

  return {
    key: work.key || null,
    category: categorySlug,
    categoryLabel: formatCategoryLabel(categorySlug),
    title: work.title || "Untitled",
    author,
    coverUrl: buildCoverUrl(work.cover_id, "M"),
    readUrl,
    iaId,
  };
}

function formatBookFromSearchDoc(doc) {
  const author =
    doc.author_name?.filter(Boolean).join(", ") || "Unknown Author";
  const { iaId, readUrl } = buildReaderUrl(doc.ia, doc.key);

  const matchedSlug = CATEGORIES.find((slug) =>
    doc.subject?.some((subj) =>
      subj.toLowerCase().includes(slug.replace("_", " "))
    )
  );
  const categoryLabel = matchedSlug
    ? formatCategoryLabel(matchedSlug)
    : doc.subject?.[0] || "Trending";

  return {
    key: doc.key || null,
    categoryLabel,
    title: doc.title || "Untitled",
    author,
    coverUrl: buildCoverUrl(doc.cover_i, "M"),
    readUrl,
    iaId,
  };
}

async function fetchBookOfTheDay(todayKey) {
  const category = CATEGORIES[getSeededIndex(todayKey, CATEGORIES.length)];
  const endpoint = `https://openlibrary.org/subjects/${category}.json?ebooks=true&limit=30`;

  const response = await fetch(endpoint);
  if (!response.ok) {
    throw new Error(`Open Library request failed (${response.status})`);
  }

  const data = await response.json();
  const works = Array.isArray(data.works) ? data.works : [];
  if (works.length === 0) {
    throw new Error(`No readable works found for category "${category}"`);
  }

  const readableWithCovers = works.filter(
    (work) => work.cover_id && (work.ia?.length || work.availability?.identifier)
  );
  const pool = readableWithCovers.length > 0 ? readableWithCovers : works;
  const chosenWork = pool[getSeededIndex(`${todayKey}_book`, pool.length)];

  const formatted = formatBookFromWork(chosenWork, category);
  formatted.coverUrl = buildCoverUrl(chosenWork.cover_id, "L");
  return formatted;
}

async function initBookOfTheDay() {
  if (!botdCard) return;

  const todayKey = getTodayDateKey();
  clearOldBotdCache(todayKey);

  const cached = getCachedBookOfTheDay(todayKey);
  if (cached) {
    renderBookOfTheDay(cached);
    scheduleMidnightRotation();
    return;
  }

  setBotdLoadingState();

  try {
    const book = await fetchBookOfTheDay(todayKey);
    saveBookOfTheDay(todayKey, book);
    renderBookOfTheDay(book);
  } catch (error) {
    console.error("Failed to load Book of the Day:", error);
    if (botdTitle && botdAuthor) {
      botdTitle.textContent = "Unable to load Book of the Day";
      botdAuthor.textContent = "Please try refreshing";
    }
  } finally {
    scheduleMidnightRotation();
  }
}

function scheduleMidnightRotation() {
  if (midnightTimerId) {
    clearTimeout(midnightTimerId);
  }

  const now = new Date();
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    1
  );

  midnightTimerId = setTimeout(() => {
    initBookOfTheDay();
  }, nextMidnight.getTime() - now.getTime());
}

// ---------- Most Popular Books ----------

function renderPopularBooks() {
  if (!popularContainer || !popularViewAllBtn) return;

  const perRow = getCardsPerRow(popularContainer);
  const visibleLimit = popularExpanded
    ? Math.min(popularBooks.length, perRow * POPULAR_MAX_VISIBLE_ROWS)
    : Math.min(popularBooks.length, perRow);

  renderBookGrid(
    popularContainer,
    popularBooks.slice(0, visibleLimit),
    "No popular books found right now."
  );

  const canExpand = popularBooks.length > perRow;
  popularViewAllBtn.style.display = canExpand ? "inline-block" : "none";
  popularViewAllBtn.textContent = popularExpanded ? "Show Less" : "View All";
}

async function initPopularBooks() {
  if (!popularContainer || !popularViewAllBtn) return;

  popularViewAllBtn.disabled = true;
  setContainerStatus(popularContainer, "Loading popular books...");

  const endpoint =
    `https://openlibrary.org/search.json?q=ebook_access:public+AND+trending_score_hourly_sum:[1+TO+*]` +
    `&sort=trending&fields=key,title,author_name,cover_i,ia,first_publish_year,subject&limit=${POPULAR_FETCH_LIMIT}`;

  try {
    const response = await fetch(endpoint);
    if (!response.ok) {
      throw new Error(`Popular books request failed (${response.status})`);
    }

    const data = await response.json();
    const docs = Array.isArray(data.docs) ? data.docs : [];
    const withCoversAndReader = docs.filter(
      (doc) => doc.cover_i && Array.isArray(doc.ia) && doc.ia.length > 0
    );
    const selectedDocs =
      withCoversAndReader.length >= 16 ? withCoversAndReader : docs;

    popularBooks = selectedDocs.map(formatBookFromSearchDoc);
    popularExpanded = false;
    popularViewAllBtn.disabled = false;
    renderPopularBooks();
  } catch (error) {
    console.error("Failed to load Most Popular Books:", error);
    setContainerStatus(popularContainer, "Unable to load popular books.");
    popularViewAllBtn.style.display = "none";
  }
}

// ---------- Browse All Books (Default "All" Mix) ----------

async function fetchSubjectPage(state) {
  const endpoint =
    `https://openlibrary.org/subjects/${state.slug}.json` +
    `?ebooks=true&limit=${SUBJECT_PAGE_LIMIT}&offset=${state.offset}`;

  const response = await fetch(endpoint);
  if (!response.ok) {
    throw new Error(
      `Subject "${state.slug}" request failed (${response.status})`
    );
  }

  const data = await response.json();
  const works = Array.isArray(data.works) ? data.works : [];

  state.offset += SUBJECT_PAGE_LIMIT;
  if (works.length < SUBJECT_PAGE_LIMIT) {
    state.exhausted = true;
  }

  return works.map((work) => formatBookFromWork(work, state.slug));
}

function appendUniqueBrowseBooks(books) {
  for (const book of books) {
    const dedupeKey = book.key || `${book.title}::${book.author}`;
    if (browseSeenKeys.has(dedupeKey)) continue;
    browseSeenKeys.add(dedupeKey);
    browseBooks.push(book);
  }
}

function interleaveLists(lists) {
  const merged = [];
  const maxLen = Math.max(0, ...lists.map((list) => list.length));
  for (let i = 0; i < maxLen; i += 1) {
    for (const list of lists) {
      if (i < list.length) merged.push(list[i]);
    }
  }
  return merged;
}

function hasMoreBrowsePages() {
  return browseCategoryStates.some((state) => !state.exhausted);
}

async function ensureBrowseBooksAvailable(targetCount) {
  let safetyRounds = browseCategoryStates.length * 2;
  while (
    browseBooks.length < targetCount &&
    hasMoreBrowsePages() &&
    safetyRounds > 0
  ) {
    safetyRounds -= 1;
    const state = browseCategoryStates[browseCursor % browseCategoryStates.length];
    browseCursor += 1;

    if (state.exhausted) continue;

    const batch = await fetchSubjectPage(state);
    appendUniqueBrowseBooks(batch);
  }
}

function updateBrowseButtonState() {
  if (!browseViewMoreBtn) return;

  if (isBrowseLoading) {
    browseViewMoreBtn.textContent = "Loading...";
    browseViewMoreBtn.disabled = true;
    return;
  }

  const moreAvailable =
    browseVisibleCount < browseBooks.length || hasMoreBrowsePages();

  browseViewMoreBtn.textContent = moreAvailable ? "View More" : "No More Books";
  browseViewMoreBtn.disabled = !moreAvailable;
}

function renderBrowseBooks() {
  if (!browseContainer) return;

  renderBookGrid(
    browseContainer,
    browseBooks.slice(0, browseVisibleCount),
    "No books available right now."
  );
  updateBrowseButtonState();
}

async function initBrowseAllBooks() {
  if (!browseContainer || !browseViewMoreBtn) return;

  browseBooks = [];
  browseVisibleCount = 0;
  browseSeenKeys = new Set();
  browseCursor = 0;
  browseCategoryStates = shuffleArray(CATEGORIES).map((slug) => ({
    slug,
    offset: 0,
    exhausted: false,
  }));

  isBrowseLoading = true;
  updateBrowseButtonState();
  setContainerStatus(browseContainer, "Loading books...");

  try {
    // Pick 2 random category slugs on load for a varied mix of classics.
    const initialStates = browseCategoryStates.slice(0, 2);
    browseCursor = initialStates.length;

    const initialBatches = await Promise.all(
      initialStates.map((state) => fetchSubjectPage(state))
    );
    appendUniqueBrowseBooks(interleaveLists(initialBatches));

    const perRow = getCardsPerRow(browseContainer);
    browseVisibleCount = Math.min(perRow * 2, browseBooks.length);
  } catch (error) {
    console.error("Failed to load Browse All Books:", error);
    setContainerStatus(browseContainer, "Unable to load books.");
  } finally {
    isBrowseLoading = false;
    if (browseBooks.length > 0) {
      renderBrowseBooks();
    } else {
      updateBrowseButtonState();
    }
  }
}

async function handleBrowseViewMore() {
  if (isBrowseLoading || !browseContainer) return;

  const perRow = getCardsPerRow(browseContainer);
  const targetCount = browseVisibleCount + perRow * 2;

  isBrowseLoading = true;
  updateBrowseButtonState();

  try {
    await ensureBrowseBooksAvailable(targetCount);
    browseVisibleCount = Math.min(targetCount, browseBooks.length);
  } catch (error) {
    console.error("Failed to load more books:", error);
  } finally {
    isBrowseLoading = false;
    renderBrowseBooks();
  }
}

// ---------- Event Listeners ----------

if (botdCover) {
  botdCover.addEventListener("error", () => {
    if (!botdCover.src.endsWith("default-cover.png")) {
      botdCover.src = DEFAULT_COVER;
    }
  });
}

if (botdReadBtn) {
  botdReadBtn.addEventListener("click", () => {
    if (currentBotdUrl) {
      window.open(currentBotdUrl, "_blank", "noopener,noreferrer");
    }
  });
}

if (popularViewAllBtn) {
  popularViewAllBtn.addEventListener("click", () => {
    popularExpanded = !popularExpanded;
    renderPopularBooks();
  });
}

if (browseViewMoreBtn) {
  browseViewMoreBtn.addEventListener("click", handleBrowseViewMore);
}

let resizeTimerId = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimerId);
  resizeTimerId = setTimeout(() => {
    if (popularBooks.length > 0) {
      renderPopularBooks();
    }
    if (browseBooks.length > 0 && browseContainer) {
      const perRow = getCardsPerRow(browseContainer);
      const currentRows = Math.max(2, Math.ceil(browseVisibleCount / perRow));
      browseVisibleCount = Math.min(currentRows * perRow, browseBooks.length);
      renderBrowseBooks();
    }
  }, 150);
});

document.addEventListener("DOMContentLoaded", () => {
  initBookOfTheDay();
  initPopularBooks();
  initBrowseAllBooks();
});
