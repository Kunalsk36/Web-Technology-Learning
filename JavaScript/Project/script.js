const CATEGORIES = [
  "fiction",
  "science_fiction",
  "philosophy",
  "classics",
  "history",
  "fantasy",
  "mystery",
  "biography",
];

const CATEGORY_LABELS = {
  fiction: "Fiction",
  science_fiction: "Sci-Fi",
  philosophy: "Philosophy",
  classics: "Classics",
  history: "History",
  fantasy: "Fantasy",
  mystery: "Mystery",
  biography: "Biography",
};

const DEFAULT_COVER = "./assets/default-cover.png";
const BOTD_STORAGE_PREFIX = "botd_";
const CARD_WIDTH = 120;
const CARD_GAP = 20;
const POPULAR_FETCH_LIMIT = 40;
const POPULAR_MAX_VISIBLE_ROWS = 4;
const SUBJECT_PAGE_LIMIT = 24;
const SURPRISE_FETCH_LIMIT = 20;
const SEARCH_PAGE_LIMIT = 30;

// Search DOM elements
const searchField = document.getElementById("searchField");
const magnifierBtn = document.getElementById("magnifier");
const searchResultsSection = document.getElementById("searchResultsSection");
const searchResultsHeading = document.getElementById("searchResultsHeading");
const searchBooksContainer = document.getElementById("searchBooksContainer");
const searchClearBtn = document.getElementById("searchClearBtn");
const searchViewMoreBtn = document.getElementById("searchViewMoreBtn");

// Category Filter DOM elements
const categoriesContainer = document.getElementById("categories");
const categoryButtons = categoriesContainer
  ? Array.from(categoriesContainer.querySelectorAll("button"))
  : [];
const categoryResultsSection = document.getElementById("categoryResultsSection");
const categoryResultsHeading = document.getElementById("categoryResultsHeading");
const categoryBooksContainer = document.getElementById("categoryBooksContainer");
const categoryViewMoreBtn = document.getElementById("categoryViewMoreBtn");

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

// Surprise Me & Book Detail Modal DOM elements
const surpriseMeBtn = document.getElementById("surpriseMeBtn");
const bookModal = document.getElementById("bookModal");
const modalCloseBtn = document.getElementById("modalCloseBtn");
const modalBookCover = document.getElementById("modalBookCover");
const modalBookCategory = document.getElementById("modalBookCategory");
const modalBookYear = document.getElementById("modalBookYear");
const modalBookTitle = document.getElementById("modalBookTitle");
const modalBookAuthor = document.getElementById("modalBookAuthor");
const modalBookSubjects = document.getElementById("modalBookSubjects");
const modalReadBtn = document.getElementById("modalReadBtn");
const modalSurpriseAgainBtn = document.getElementById("modalSurpriseAgainBtn");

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

let currentModalReadUrl = null;
let isSurpriseLoading = false;
let lastSurpriseKey = null;
const seenSurpriseKeys = new Set();

let activeCategorySlug = "all";
let categoryState = null;
let categoryBooks = [];
let categoryVisibleCount = 0;
let categorySeenKeys = new Set();
let isCategoryLoading = false;
let categoryRequestId = 0;

let searchQuery = "";
let searchBooks = [];
let searchVisibleCount = 0;
let searchSeenTitles = new Set();
let searchPage = 1;
let searchHasMorePages = false;
let isSearchLoading = false;
let searchRequestId = 0;
let searchDebounceTimerId = null;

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
    ? `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg?default=false`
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

function applyDefaultCover(imgElement) {
  if (!imgElement || imgElement.dataset.fallbackApplied === "true") return;
  imgElement.dataset.fallbackApplied = "true";
  imgElement.src = DEFAULT_COVER;
}

function attachCoverFallback(imgElement) {
  if (!imgElement || imgElement.dataset.fallbackBound === "true") return;
  imgElement.dataset.fallbackBound = "true";

  imgElement.addEventListener("error", () => {
    applyDefaultCover(imgElement);
  });

  imgElement.addEventListener("load", () => {
    if (imgElement.naturalWidth <= 1 || imgElement.naturalHeight <= 1) {
      applyDefaultCover(imgElement);
    }
  });
}

function setCoverImage(imgElement, coverUrl, altText) {
  if (!imgElement) return;
  attachCoverFallback(imgElement);
  imgElement.dataset.fallbackApplied = "";
  imgElement.referrerPolicy = "no-referrer";
  imgElement.alt = altText;
  imgElement.src = coverUrl || DEFAULT_COVER;
}

function createBookCard(book) {
  const card = document.createElement("div");
  card.className = "bookCard";
  card.title = `${book.title} — ${book.author}`;

  const cover = document.createElement("img");
  setCoverImage(cover, book.coverUrl, `${book.title} cover`);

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

  setCoverImage(botdCover, book.coverUrl, `${book.title} cover`);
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

function formatBookFromSearchDoc(doc, coverSize = "M") {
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
    coverUrl: buildCoverUrl(doc.cover_i, coverSize),
    readUrl,
    iaId,
    firstPublishYear: doc.first_publish_year || null,
    subjects: Array.isArray(doc.subject) ? doc.subject.slice(0, 4) : [],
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

    popularBooks = selectedDocs.map((doc) => formatBookFromSearchDoc(doc, "M"));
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

function appendUniqueBooks(targetList, seenSet, books) {
  for (const book of books) {
    const dedupeKey = book.key || `${book.title}::${book.author}`;
    if (seenSet.has(dedupeKey)) continue;
    seenSet.add(dedupeKey);
    targetList.push(book);
  }
}

function updatePaginatedButton(button, isLoading, hasMore) {
  if (!button) return;
  if (isLoading) {
    button.textContent = "Loading...";
    button.disabled = true;
    return;
  }
  button.textContent = hasMore ? "View More" : "No More Books";
  button.disabled = !hasMore;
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
    appendUniqueBooks(browseBooks, browseSeenKeys, batch);
  }
}

function updateBrowseButtonState() {
  const moreAvailable =
    browseVisibleCount < browseBooks.length || hasMoreBrowsePages();
  updatePaginatedButton(browseViewMoreBtn, isBrowseLoading, moreAvailable);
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
    appendUniqueBooks(browseBooks, browseSeenKeys, interleaveLists(initialBatches));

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

// ---------- Surprise Me & Book Detail Modal ----------

function setSurpriseButtonsDisabled(disabled) {
  if (surpriseMeBtn) surpriseMeBtn.disabled = disabled;
  if (modalSurpriseAgainBtn) modalSurpriseAgainBtn.disabled = disabled;
}

function setBookModalLoading() {
  if (!bookModal) return;
  bookModal.hidden = false;
  bookModal.setAttribute("aria-hidden", "false");

  if (modalBookCover) {
    modalBookCover.src = DEFAULT_COVER;
    modalBookCover.alt = "Loading book cover";
  }
  if (modalBookCategory) modalBookCategory.textContent = "Surprise Pick";
  if (modalBookYear) modalBookYear.textContent = "";
  if (modalBookTitle) modalBookTitle.textContent = "Finding a surprise book...";
  if (modalBookAuthor) modalBookAuthor.textContent = "OpenShelf";
  if (modalBookSubjects) modalBookSubjects.textContent = "";

  currentModalReadUrl = null;
  if (modalReadBtn) modalReadBtn.disabled = true;
}

function openBookModal(book) {
  if (!bookModal) return;
  bookModal.hidden = false;
  bookModal.setAttribute("aria-hidden", "false");

  if (modalBookCover) {
    setCoverImage(modalBookCover, book.coverUrl, `${book.title} cover`);
  }
  if (modalBookCategory) {
    modalBookCategory.textContent = book.categoryLabel || "Trending";
  }
  if (modalBookYear) {
    modalBookYear.textContent = book.firstPublishYear
      ? `First published ${book.firstPublishYear}`
      : "";
  }
  if (modalBookTitle) modalBookTitle.textContent = book.title;
  if (modalBookAuthor) modalBookAuthor.textContent = book.author;
  if (modalBookSubjects) {
    modalBookSubjects.textContent =
      book.subjects?.length > 0 ? `Subjects: ${book.subjects.join(" · ")}` : "";
  }

  currentModalReadUrl = book.readUrl || null;
  if (modalReadBtn) modalReadBtn.disabled = !currentModalReadUrl;
}

function closeBookModal() {
  if (!bookModal) return;
  bookModal.hidden = true;
  bookModal.setAttribute("aria-hidden", "true");
}

function pickNextSurpriseDoc(docs) {
  const withCoverAndReader = docs.filter(
    (doc) => doc.cover_i && Array.isArray(doc.ia) && doc.ia.length > 0
  );
  const pool = withCoverAndReader.length > 0 ? withCoverAndReader : docs;
  if (pool.length === 0) return null;

  const getDocId = (doc) => doc.key || doc.title;
  let candidate = pool.find((doc) => {
    const id = getDocId(doc);
    return id !== lastSurpriseKey && !seenSurpriseKeys.has(id);
  });

  if (!candidate) {
    seenSurpriseKeys.clear();
    const differentFromLast = pool.filter(
      (doc) => getDocId(doc) !== lastSurpriseKey
    );
    const fallbackPool = differentFromLast.length > 0 ? differentFromLast : pool;
    candidate = fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
  }

  const chosenId = getDocId(candidate);
  seenSurpriseKeys.add(chosenId);
  lastSurpriseKey = chosenId;
  return candidate;
}

async function handleSurpriseMe() {
  if (isSurpriseLoading) return;

  isSurpriseLoading = true;
  setSurpriseButtonsDisabled(true);
  setBookModalLoading();

  const endpoint =
    `https://openlibrary.org/search.json?q=ebook_access:public+AND+trending_score_hourly_sum:[5+TO+*]` +
    `&sort=random&fields=key,title,author_name,cover_i,ia,first_publish_year,subject&limit=${SURPRISE_FETCH_LIMIT}`;

  try {
    const response = await fetch(endpoint, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Surprise Me request failed (${response.status})`);
    }

    const data = await response.json();
    const docs = Array.isArray(data.docs) ? data.docs : [];
    const chosenDoc = pickNextSurpriseDoc(docs);
    if (!chosenDoc) {
      throw new Error("No surprise books returned");
    }

    openBookModal(formatBookFromSearchDoc(chosenDoc, "L"));
  } catch (error) {
    console.error("Failed to fetch a Surprise Me book:", error);
    if (modalBookTitle) modalBookTitle.textContent = "Unable to load a book";
    if (modalBookAuthor) modalBookAuthor.textContent = "Please try again";
  } finally {
    isSurpriseLoading = false;
    setSurpriseButtonsDisabled(false);
  }
}

// ---------- Category Filter Section ----------

function setActiveCategoryButton(selectedButton) {
  for (const button of categoryButtons) {
    button.classList.toggle("active", button === selectedButton);
  }
}

function updateCategoryButtonState() {
  const moreAvailable =
    categoryVisibleCount < categoryBooks.length ||
    Boolean(categoryState && !categoryState.exhausted);
  updatePaginatedButton(categoryViewMoreBtn, isCategoryLoading, moreAvailable);
}

function renderCategoryBooks() {
  if (!categoryBooksContainer) return;

  renderBookGrid(
    categoryBooksContainer,
    categoryBooks.slice(0, categoryVisibleCount),
    "No books found in this category."
  );
  updateCategoryButtonState();
}

function clearCategoryResults() {
  categoryRequestId += 1;
  activeCategorySlug = "all";
  categoryState = null;
  categoryBooks = [];
  categoryVisibleCount = 0;
  categorySeenKeys = new Set();
  isCategoryLoading = false;

  if (categoryResultsSection) {
    categoryResultsSection.hidden = true;
  }
  if (categoryBooksContainer) {
    categoryBooksContainer.replaceChildren();
  }
}

async function selectCategory(slug, clickedButton) {
  setActiveCategoryButton(clickedButton);

  if (!slug || slug === "all") {
    clearCategoryResults();
    return;
  }

  if (slug === activeCategorySlug && !categoryResultsSection?.hidden && categoryBooks.length > 0) {
    return;
  }

  const requestId = ++categoryRequestId;
  activeCategorySlug = slug;
  categoryState = { slug, offset: 0, exhausted: false };
  categoryBooks = [];
  categoryVisibleCount = 0;
  categorySeenKeys = new Set();
  isCategoryLoading = true;

  if (categoryResultsSection) {
    categoryResultsSection.hidden = false;
  }
  if (categoryResultsHeading) {
    categoryResultsHeading.textContent = `${formatCategoryLabel(slug)} Books`;
  }
  updateCategoryButtonState();
  setContainerStatus(
    categoryBooksContainer,
    `Loading ${formatCategoryLabel(slug)} books...`
  );

  try {
    const books = await fetchSubjectPage(categoryState);
    if (requestId !== categoryRequestId) return;

    appendUniqueBooks(categoryBooks, categorySeenKeys, books);
    const perRow = getCardsPerRow(categoryBooksContainer);
    categoryVisibleCount = Math.min(perRow * 2, categoryBooks.length);
  } catch (error) {
    if (requestId !== categoryRequestId) return;
    console.error(`Failed to load category "${slug}":`, error);
    setContainerStatus(
      categoryBooksContainer,
      `Unable to load ${formatCategoryLabel(slug)} books.`
    );
  } finally {
    if (requestId === categoryRequestId) {
      isCategoryLoading = false;
      if (categoryBooks.length > 0) {
        renderCategoryBooks();
      } else {
        updateCategoryButtonState();
      }
    }
  }
}

async function handleCategoryViewMore() {
  if (
    isCategoryLoading ||
    !categoryState ||
    !categoryBooksContainer ||
    activeCategorySlug === "all"
  ) {
    return;
  }

  const requestId = categoryRequestId;
  const perRow = getCardsPerRow(categoryBooksContainer);
  const targetCount = categoryVisibleCount + perRow * 2;

  isCategoryLoading = true;
  updateCategoryButtonState();

  try {
    while (
      categoryBooks.length < targetCount &&
      categoryState &&
      !categoryState.exhausted
    ) {
      const batch = await fetchSubjectPage(categoryState);
      if (requestId !== categoryRequestId) return;
      appendUniqueBooks(categoryBooks, categorySeenKeys, batch);
    }

    if (requestId !== categoryRequestId) return;
    categoryVisibleCount = Math.min(targetCount, categoryBooks.length);
  } catch (error) {
    if (requestId !== categoryRequestId) return;
    console.error("Failed to load more category books:", error);
  } finally {
    if (requestId === categoryRequestId) {
      isCategoryLoading = false;
      renderCategoryBooks();
    }
  }
}

function adjustVisibleCountForResize(container, visibleCount, totalCount) {
  const perRow = getCardsPerRow(container);
  const currentRows = Math.max(2, Math.ceil(visibleCount / perRow));
  return Math.min(currentRows * perRow, totalCount);
}

// ---------- Search Bar (Title or Author) ----------

function updateSearchViewMoreButton() {
  if (!searchViewMoreBtn) return;
  const moreAvailable =
    searchVisibleCount < searchBooks.length || searchHasMorePages;
  searchViewMoreBtn.hidden = !moreAvailable && !isSearchLoading;
  updatePaginatedButton(searchViewMoreBtn, isSearchLoading, moreAvailable);
}

function renderSearchEmptyState(query) {
  if (!searchBooksContainer) return;

  const wrapper = document.createElement("div");
  wrapper.className = "emptyState";

  const heading = document.createElement("h3");
  heading.textContent = `"${query}" is not available for free reading`;

  const description = document.createElement("p");
  description.textContent =
    "OpenShelf only displays public-domain and openly licensed books that can be read immediately without borrowing or copyright restrictions.";

  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.textContent = "Browse Available Books";
  resetBtn.addEventListener("click", resetSearch);

  wrapper.append(heading, description, resetBtn);
  searchBooksContainer.replaceChildren(wrapper);
}

function renderSearchBooks() {
  if (!searchBooksContainer) return;

  if (searchBooks.length === 0) {
    renderSearchEmptyState(searchQuery);
    if (searchViewMoreBtn) searchViewMoreBtn.hidden = true;
    return;
  }

  renderBookGrid(
    searchBooksContainer,
    searchBooks.slice(0, searchVisibleCount),
    "No matching free books found."
  );
  updateSearchViewMoreButton();
}

function resetSearch() {
  clearTimeout(searchDebounceTimerId);
  searchRequestId += 1;
  searchQuery = "";
  searchBooks = [];
  searchVisibleCount = 0;
  searchSeenTitles = new Set();
  searchPage = 1;
  searchHasMorePages = false;
  isSearchLoading = false;

  if (searchField) {
    searchField.value = "";
  }
  if (searchResultsSection) {
    searchResultsSection.hidden = true;
  }
  if (searchBooksContainer) {
    searchBooksContainer.replaceChildren();
  }
  if (searchViewMoreBtn) {
    searchViewMoreBtn.hidden = true;
  }
}

async function fetchSearchPage(query, page) {
  const clauses = [`(${query})`, "ebook_access:public"];
  const encodedQuery = encodeURIComponent(clauses.join(" AND "));
  const url =
    `https://openlibrary.org/search.json?q=${encodedQuery}` +
    `&fields=key,title,author_name,cover_i,ia,ebook_access,first_publish_year,subject` +
    `&limit=${SEARCH_PAGE_LIMIT}&page=${page}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Search request failed (${response.status})`);
  }

  const data = await response.json();
  const docs = Array.isArray(data.docs) ? data.docs : [];

  const filteredBooks = [];
  for (const doc of docs) {
    if (doc.ebook_access !== "public") continue;
    if (!Array.isArray(doc.ia) || doc.ia.length === 0) continue;
    if (!doc.title) continue;

    const titleKey = doc.title.toLowerCase().trim();
    if (searchSeenTitles.has(titleKey)) continue;
    searchSeenTitles.add(titleKey);

    filteredBooks.push(formatBookFromSearchDoc(doc, "M"));
  }

  const totalFetched = page * SEARCH_PAGE_LIMIT;
  const numFound = typeof data.numFound === "number" ? data.numFound : 0;
  searchHasMorePages = docs.length === SEARCH_PAGE_LIMIT && totalFetched < numFound;

  return filteredBooks;
}

async function handleSearch(rawQuery) {
  const query = rawQuery.trim();
  if (!query) {
    resetSearch();
    return;
  }

  const requestId = ++searchRequestId;
  searchQuery = query;
  searchBooks = [];
  searchVisibleCount = 0;
  searchSeenTitles = new Set();
  searchPage = 1;
  searchHasMorePages = false;
  isSearchLoading = true;

  if (searchResultsSection) {
    searchResultsSection.hidden = false;
  }
  if (searchResultsHeading) {
    searchResultsHeading.textContent = `Search Results for "${query}"`;
  }
  if (searchViewMoreBtn) {
    searchViewMoreBtn.hidden = true;
  }
  setContainerStatus(
    searchBooksContainer,
    "Searching free public-domain books..."
  );

  try {
    const books = await fetchSearchPage(query, searchPage);
    if (requestId !== searchRequestId) return;

    searchBooks.push(...books);
    const perRow = getCardsPerRow(searchBooksContainer);
    searchVisibleCount = Math.min(perRow * 2, searchBooks.length);
    renderSearchBooks();
  } catch (error) {
    if (requestId !== searchRequestId) return;
    console.error("Search error:", error);
    setContainerStatus(
      searchBooksContainer,
      "Unable to reach Open Library right now. Please try again."
    );
  } finally {
    if (requestId === searchRequestId) {
      isSearchLoading = false;
      if (searchBooks.length > 0) {
        updateSearchViewMoreButton();
      }
    }
  }
}

async function handleSearchViewMore() {
  if (isSearchLoading || !searchQuery || !searchBooksContainer) return;

  const requestId = searchRequestId;
  const perRow = getCardsPerRow(searchBooksContainer);
  const targetCount = searchVisibleCount + perRow * 2;

  isSearchLoading = true;
  updateSearchViewMoreButton();

  try {
    while (searchBooks.length < targetCount && searchHasMorePages) {
      searchPage += 1;
      const batch = await fetchSearchPage(searchQuery, searchPage);
      if (requestId !== searchRequestId) return;
      searchBooks.push(...batch);
    }

    if (requestId !== searchRequestId) return;
    searchVisibleCount = Math.min(targetCount, searchBooks.length);
  } catch (error) {
    if (requestId !== searchRequestId) return;
    console.error("Failed to load more search results:", error);
  } finally {
    if (requestId === searchRequestId) {
      isSearchLoading = false;
      renderSearchBooks();
    }
  }
}

// ---------- Event Listeners ----------

attachCoverFallback(botdCover);
attachCoverFallback(modalBookCover);

if (searchField) {
  searchField.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      clearTimeout(searchDebounceTimerId);
      handleSearch(searchField.value);
    }
  });

  searchField.addEventListener("input", () => {
    clearTimeout(searchDebounceTimerId);
    const value = searchField.value.trim();
    if (!value) {
      resetSearch();
      return;
    }
    searchDebounceTimerId = setTimeout(() => {
      handleSearch(value);
    }, 450);
  });
}

if (magnifierBtn && searchField) {
  magnifierBtn.addEventListener("click", () => {
    clearTimeout(searchDebounceTimerId);
    handleSearch(searchField.value);
  });
}

if (searchClearBtn) {
  searchClearBtn.addEventListener("click", resetSearch);
}

if (searchViewMoreBtn) {
  searchViewMoreBtn.addEventListener("click", handleSearchViewMore);
}

for (const button of categoryButtons) {
  button.addEventListener("click", () => {
    const slug =
      button.dataset.category ||
      button.textContent.trim().toLowerCase().replace(/\s+/g, "_");
    selectCategory(slug, button);
  });
}

if (categoryViewMoreBtn) {
  categoryViewMoreBtn.addEventListener("click", handleCategoryViewMore);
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

if (surpriseMeBtn) {
  surpriseMeBtn.addEventListener("click", handleSurpriseMe);
}

if (modalSurpriseAgainBtn) {
  modalSurpriseAgainBtn.addEventListener("click", handleSurpriseMe);
}

if (modalReadBtn) {
  modalReadBtn.addEventListener("click", () => {
    if (currentModalReadUrl) {
      window.open(currentModalReadUrl, "_blank", "noopener,noreferrer");
    }
  });
}

if (modalCloseBtn) {
  modalCloseBtn.addEventListener("click", closeBookModal);
}

if (bookModal) {
  bookModal.addEventListener("click", (event) => {
    if (event.target === bookModal) {
      closeBookModal();
    }
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && bookModal && !bookModal.hidden) {
    closeBookModal();
  }
});

let resizeTimerId = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimerId);
  resizeTimerId = setTimeout(() => {
    if (
      searchQuery &&
      searchBooks.length > 0 &&
      searchBooksContainer &&
      !searchResultsSection?.hidden
    ) {
      searchVisibleCount = adjustVisibleCountForResize(
        searchBooksContainer,
        searchVisibleCount,
        searchBooks.length
      );
      renderSearchBooks();
    }
    if (
      activeCategorySlug !== "all" &&
      categoryBooks.length > 0 &&
      categoryBooksContainer
    ) {
      categoryVisibleCount = adjustVisibleCountForResize(
        categoryBooksContainer,
        categoryVisibleCount,
        categoryBooks.length
      );
      renderCategoryBooks();
    }
    if (popularBooks.length > 0) {
      renderPopularBooks();
    }
    if (browseBooks.length > 0 && browseContainer) {
      browseVisibleCount = adjustVisibleCountForResize(
        browseContainer,
        browseVisibleCount,
        browseBooks.length
      );
      renderBrowseBooks();
    }
  }, 150);
});

document.addEventListener("DOMContentLoaded", () => {
  initBookOfTheDay();
  initPopularBooks();
  initBrowseAllBooks();
});
