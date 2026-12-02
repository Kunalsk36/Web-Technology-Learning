const CATEGORIES = [
  "fiction",
  "science_fiction",
  "philosophy",
  "classics",
  "history",
];

const DEFAULT_COVER = "./assets/default-cover.png";
const BOTD_STORAGE_PREFIX = "botd_";

const botdCard = document.getElementById("bookOfTheDayCard");
const botdCover = botdCard?.querySelector("img");
const botdTitle = botdCard?.querySelector("h2");
const botdAuthor = botdCard?.querySelector("h3");
const botdReadBtn = botdCard?.querySelector("button");

let currentBotdUrl = null;
let midnightTimerId = null;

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
    localStorage.setItem(`${BOTD_STORAGE_PREFIX}${todayKey}`, JSON.stringify(book));
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

function renderBookOfTheDay(book) {
  if (!botdCard || !botdCover || !botdTitle || !botdAuthor || !botdReadBtn) return;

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

function formatBookFromWork(work, category) {
  const author =
    work.authors
      ?.map((item) => item?.name)
      .filter(Boolean)
      .join(", ") || "Unknown Author";

  const iaId = Array.isArray(work.ia)
    ? work.ia[0]
    : work.ia || work.availability?.identifier || null;

  const readUrl = iaId
    ? `https://archive.org/details/${encodeURIComponent(iaId)}`
    : work.key
      ? `https://openlibrary.org${work.key}`
      : null;

  const coverUrl = work.cover_id
    ? `https://covers.openlibrary.org/b/id/${work.cover_id}-L.jpg`
    : DEFAULT_COVER;

  return {
    category,
    title: work.title || "Untitled",
    author,
    coverUrl,
    readUrl,
    key: work.key || null,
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

  return formatBookFromWork(chosenWork, category);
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
  const msUntilMidnight = nextMidnight.getTime() - now.getTime();

  midnightTimerId = setTimeout(() => {
    initBookOfTheDay();
  }, msUntilMidnight);
}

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

document.addEventListener("DOMContentLoaded", initBookOfTheDay);
