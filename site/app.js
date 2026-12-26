// The review page. Progress lives in this browser's localStorage; nothing is sent anywhere.

import { GRADES, daysBetween, today } from "./src/schedule.js";
import { emptyProgress, readProgress, recordAnswer } from "./src/progress.js";
import { buildQueue, courseStats, inCourse, nextReview, requeue } from "./src/session.js";

const PROGRESS_KEY = "recall-lab:progress:v1";
const SETTINGS_KEY = "recall-lab:settings:v1";
const MAX_NEW = 200;

const $ = (id) => document.getElementById(id);
const ui = {
  course: $("course"),
  summary: $("summary"),
  notice: $("notice"),
  study: $("study"),
  place: $("card-place"),
  state: $("card-state"),
  strip: $("strip"),
  question: $("card-question"),
  answer: $("card-answer"),
  reveal: $("reveal"),
  grades: $("grades"),
  rest: $("rest"),
  restTitle: $("rest-title"),
  restBody: $("rest-body"),
  ledger: $("ledger"),
  newPerDay: $("new-per-day"),
  exportButton: $("export"),
  importInput: $("import"),
  clearButton: $("clear"),
};

let deck = { courses: [], cards: [], problems: [] };
let cardsById = new Map();
let titles = new Map();
let progress = emptyProgress();
let settings = { newPerDay: 10, course: "all" };
let day = today();
let queue = [];
let current = null;
let revealed = false;
let lastAnswer = "";
let sessionGrades = [];

// Storage

// Cache the parsed document so an unchanged snapshot keeps its identity. If storage
// fails, stay in this tab's memory: never replace unsaved answers with an older read.
let cachedRaw;
let cachedProgress;
let memoryOnly = false;
const storageWarning = "This tab is not saving progress. Use Download progress in Settings before you close it.";

function notify(message) {
  const text = [message, memoryOnly && storageWarning].filter(Boolean).join(" ");
  ui.notice.textContent = text;
  ui.notice.hidden = !text;
}

function latestProgress() {
  if (memoryOnly) return progress;
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw === cachedRaw) return cachedProgress;
    let parsed;
    try {
      parsed = raw === null ? emptyProgress() : readProgress(JSON.parse(raw));
    } catch {
      // Do not overwrite unreadable history unless a recovery copy can be kept.
      localStorage.setItem(`${PROGRESS_KEY}:unreadable`, raw);
      parsed = emptyProgress();
      notify(`Saved progress could not be read. The old copy is kept under ${PROGRESS_KEY}:unreadable.`);
    }
    cachedRaw = raw;
    cachedProgress = parsed;
    return parsed;
  } catch {
    memoryOnly = true;
    notify("");
    return progress;
  }
}

// All changes to the shared document read, decide and write inside the same lock.
// Without Web Locks the fresh read still helps sequential use, but is not atomic.
async function withLatest(change) {
  const run = () => change(latestProgress());
  try {
    if (memoryOnly || !navigator.locks) return run();
    await navigator.locks.request(PROGRESS_KEY, run);
  } catch {
    notify("Could not finish the progress update. Please try again.");
  }
}

function saveProgress(next) {
  progress = next;
  if (memoryOnly) return;
  try {
    const raw = JSON.stringify(next);
    localStorage.setItem(PROGRESS_KEY, raw);
    cachedRaw = raw;
    cachedProgress = next;
  } catch {
    memoryOnly = true;
    notify("");
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Settings fall back to their defaults next time; progress has its own warning.
  }
}

function loadSaved() {
  progress = latestProgress();
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "null");
    if (saved && typeof saved === "object") {
      if (Number.isInteger(saved.newPerDay)) settings.newPerDay = clampNew(saved.newPerDay);
      if (typeof saved.course === "string") settings.course = saved.course;
    }
  } catch {
    // Invalid or unavailable settings do not affect study history.
  }
  if (!memoryOnly && !navigator.locks && !ui.notice.textContent) {
    notify("This browser cannot coordinate simultaneous updates. Review in one tab at a time.");
  }
}

function clampNew(value) {
  return Math.min(MAX_NEW, Math.max(0, Math.round(value)));
}

// Card text: line breaks, inline `code` and fenced code blocks, always as text, never as HTML.

function appendInline(container, text) {
  text.split(/(`[^`\n]+`)/).forEach((part, index) => {
    if (index % 2 === 1) {
      const code = document.createElement("code");
      code.textContent = part.slice(1, -1);
      container.append(code);
    } else if (part) {
      container.append(part);
    }
  });
}

function renderText(container, text) {
  container.replaceChildren();
  let prose = [];
  let code = null;
  let fence = null;

  const flushProse = () => {
    if (prose.length) appendInline(container, prose.join("\n"));
    prose = [];
  };
  const flushCode = () => {
    const pre = document.createElement("pre");
    const inner = document.createElement("code");
    inner.textContent = code.join("\n");
    pre.append(inner);
    container.append(pre);
    code = null;
    fence = null;
  };

  for (const line of text.split("\n")) {
    if (code) {
      if (line.startsWith(fence)) flushCode();
      else code.push(line);
      continue;
    }
    const opening = line.match(/^(```|~~~)/);
    if (opening) {
      flushProse();
      fence = opening[1];
      code = [];
    } else {
      prose.push(line);
    }
  }
  if (code) flushCode();
  flushProse();
}

// Words

function plural(count, one, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}

function whenIs(target) {
  const gap = daysBetween(day, target);
  if (gap <= 0) return "today";
  if (gap === 1) return "tomorrow";
  const [year, month, date] = target.split("-").map(Number);
  const options = gap < 7
    ? { weekday: "long", timeZone: "UTC" }
    : { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" };
  return `on ${new Intl.DateTimeFormat(undefined, options).format(new Date(Date.UTC(year, month - 1, date)))}`;
}

// Rendering

function renderSummary() {
  const reviews = queue.filter((id) => progress.cards[id]).length;
  const fresh = queue.length - reviews;
  const left = queue.length
    ? `${plural(reviews, "review")} and ${plural(fresh, "new card")} left today.`
    : "";
  ui.summary.textContent = [lastAnswer, left].filter(Boolean).join(" ");
}

function renderRest() {
  const cards = inCourse(deck, settings.course);
  if (!cards.length) {
    ui.restTitle.textContent = deck.cards.length ? "This course has no cards yet" : "No cards yet";
    ui.restBody.textContent =
      "Add a line beginning with Q: and a line beginning with A: to a notes file in courses/, then reload this page.";
    return;
  }
  const unseen = cards.filter((card) => !progress.cards[card.id]).length;
  const next = nextReview(deck, progress, { day, course: settings.course });
  ui.restTitle.textContent = "Done for today";
  const parts = [];
  if (next) parts.push(`Your next review is ${whenIs(next)}.`);
  if (unseen && settings.newPerDay === 0) {
    parts.push(`${plural(unseen, "card")} you haven't studied yet will wait until you raise New cards per day in Settings.`);
  } else if (unseen) {
    parts.push(`${plural(unseen, "new card")} ${unseen === 1 ? "is" : "are"} waiting for the coming days.`);
  }
  if (!parts.length) parts.push("Every card is scheduled. Add more cards to your notes to keep going.");
  ui.restBody.textContent = parts.join(" ");
}

function renderCard() {
  const card = cardsById.get(current);
  const course = titles.get(card.course) ?? card.course;
  ui.place.textContent = card.topic ? `${course} › ${card.topic}` : course;
  const state = progress.cards[current];
  const late = state ? daysBetween(state.due, day) : 0;
  ui.state.textContent = !state ? "New card" : late > 0 ? `Review, ${plural(late, "day")} late` : "Review";
  ui.state.dataset.kind = state ? "review" : "new";
  renderText(ui.question, card.question);
  renderText(ui.answer, card.answer);
  ui.answer.hidden = !revealed;
  ui.reveal.hidden = revealed;
  ui.grades.hidden = !revealed;
}

function renderLedger() {
  const rows = courseStats(deck, progress, { day }).map((stats) => {
    const row = document.createElement("tr");
    const cells = [
      stats.title,
      stats.cards,
      stats.studied,
      stats.due,
      stats.recallRate === null ? "—" : `${Math.round(stats.recallRate * 100)}%`,
    ];
    cells.forEach((value, index) => {
      const cell = document.createElement(index === 0 ? "th" : "td");
      if (index === 0) cell.scope = "row";
      cell.textContent = String(value);
      row.append(cell);
    });
    return row;
  });
  if (!rows.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.textContent = "No courses yet. Copy courses/_template to start one.";
    row.append(cell);
    rows.push(row);
  }
  ui.ledger.replaceChildren(...rows);
}

// One segment per card in today's session, coloured by the grade it got.
function renderStrip() {
  const total = sessionGrades.length + queue.length;
  ui.strip.hidden = total === 0;
  const segment = (className, title) => {
    const span = document.createElement("span");
    span.className = className;
    if (title) span.title = title;
    return span;
  };
  ui.strip.replaceChildren(
    ...sessionGrades.map((grade) => segment(`seg ${grade}`, grade[0].toUpperCase() + grade.slice(1))),
    ...queue.map((_, index) => segment(index === 0 ? "seg now" : "seg")),
  );
}

function render() {
  renderStrip();
  ui.study.hidden = !current;
  ui.rest.hidden = Boolean(current);
  if (current) renderCard();
  else renderRest();
  renderSummary();
  renderLedger();
}

// Session

function rebuild() {
  day = today();
  queue = buildQueue(deck, progress, { day, course: settings.course, newPerDay: settings.newPerDay });
  sessionGrades = [];
  current = queue[0] ?? null;
  revealed = false;
  render();
}

function reveal() {
  if (!current || revealed) return;
  revealed = true;
  renderCard();
  ui.answer.focus();
}

function answer(grade) {
  if (!current || !revealed) return;
  const cardId = current;
  const answerDay = day;
  return withLatest((latest) => {
    // Ignore a repeated click or a course/day change while this tab waited.
    if (!revealed || current !== cardId || day !== answerDay) return;
    if (today() !== day) {
      progress = latest;
      lastAnswer = "A new day started, so today's cards were reloaded.";
      rebuild();
      return;
    }
    if (latest !== progress) {
      const sameCard = (id) => JSON.stringify(progress.cards[id]) === JSON.stringify(latest.cards[id]);
      const answersToday = (state) => state.log.filter((entry) => entry.id === cardId && entry.day === day).length;
      const changedCard = !sameCard(cardId) || answersToday(progress) !== answersToday(latest);
      const eligible = new Set(buildQueue(deck, latest, { day, course: settings.course, newPerDay: settings.newPerDay }));
      // Preserve this session's Again cards even though their calendar due date is tomorrow.
      const remaining = queue.filter((id) => eligible.has(id) || (progress.cards[id]?.due > day && sameCard(id)));
      queue = [...new Set([...remaining, ...eligible])];
      progress = latest;
      if (changedCard || !queue.includes(cardId)) {
        lastAnswer = "Progress changed in another tab. This answer wasn't counted; your queue is up to date.";
        current = queue[0] ?? null;
        revealed = false;
        render();
        if (current) ui.reveal.focus();
        return;
      }
    }
    const result = recordAnswer(latest, cardId, grade, day);
    saveProgress(result.progress);
    sessionGrades.push(grade);

    if (grade === "again") {
      queue = requeue(queue, current);
      lastAnswer = "That card comes back later in this session.";
    } else {
      queue = queue.filter((id) => id !== current);
      lastAnswer = `That card comes back ${whenIs(result.state.due)}.`;
    }
    current = queue[0] ?? null;
    revealed = false;
    render();
    if (current) ui.reveal.focus();
  });
}

// Controls

function fillCourses() {
  const options = deck.courses.map((course) => {
    const option = document.createElement("option");
    option.value = course.id;
    option.textContent = course.title;
    return option;
  });
  ui.course.replaceChildren(new Option("All courses", "all"), ...options);
  ui.course.value = settings.course;
  ui.course.disabled = false;
  ui.course.closest("label").hidden = deck.courses.length < 2;
}

function exportProgress() {
  const snapshot = latestProgress();
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `recall-lab-progress-${day}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  notify(`Downloaded progress for ${plural(Object.keys(snapshot.cards).length, "card")}.`);
}

async function importProgress(file) {
  try {
    const loaded = readProgress(JSON.parse(await file.text()));
    const count = Object.keys(loaded.cards).length;
    await withLatest((latest) => {
      const studied = Object.keys(latest.cards).length;
      if (studied && !confirm(`Replace progress for ${plural(studied, "card")} in this browser with ${file.name} (${plural(count, "card")})?`)) {
        return;
      }
      saveProgress(loaded);
      lastAnswer = "";
      rebuild();
      notify(`Loaded progress for ${plural(count, "card")} from ${file.name}.`);
    });
  } catch (error) {
    notify(error instanceof SyntaxError ? `${file.name} is not a JSON file. Choose a file made with Download progress.` : error.message);
  }
}

function clearProgress() {
  return withLatest((latest) => {
    const studied = Object.keys(latest.cards).length;
    if (!studied) {
      notify("There is no progress to clear yet.");
      return;
    }
    if (!confirm(`Clear progress for ${plural(studied, "card")}? This deletes your review history in this browser and cannot be undone.`)) return;
    saveProgress(emptyProgress());
    lastAnswer = "";
    rebuild();
    notify("Cleared progress. Every card is new again.");
  });
}

function isTextField(target) {
  return target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement;
}

function bind() {
  ui.reveal.addEventListener("click", reveal);
  ui.grades.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-grade]");
    if (button) answer(button.dataset.grade);
  });

  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || !current) return;
    if (isTextField(event.target)) return;
    const onControl = event.target.closest?.("button, summary, a, label");
    if (!revealed && (event.key === " " || event.key === "Enter") && !onControl) {
      event.preventDefault();
      reveal();
    } else if (revealed && /^[1-4]$/.test(event.key)) {
      event.preventDefault();
      answer(GRADES[Number(event.key) - 1]);
    }
  });

  ui.course.addEventListener("change", () => {
    settings.course = ui.course.value;
    saveSettings();
    lastAnswer = "";
    rebuild();
  });

  ui.newPerDay.value = String(settings.newPerDay);
  ui.newPerDay.addEventListener("change", () => {
    const value = Number(ui.newPerDay.value);
    settings.newPerDay = Number.isFinite(value) ? clampNew(value) : 10;
    ui.newPerDay.value = String(settings.newPerDay);
    saveSettings();
    lastAnswer = "";
    rebuild();
  });

  ui.exportButton.addEventListener("click", exportProgress);
  ui.importInput.addEventListener("change", async () => {
    const [file] = ui.importInput.files;
    if (file) await importProgress(file);
    ui.importInput.value = "";
  });
  ui.clearButton.addEventListener("click", clearProgress);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && today() !== day && !revealed) {
      lastAnswer = "";
      rebuild();
    }
  });
}

async function start() {
  loadSaved();
  try {
    const response = await fetch("./deck.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    deck = await response.json();
  } catch {
    ui.summary.textContent =
      "The cards could not be loaded. Run npm start in the repository and open http://127.0.0.1:4173.";
    return;
  }

  cardsById = new Map(deck.cards.map((card) => [card.id, card]));
  titles = new Map(deck.courses.map((course) => [course.id, course.title]));
  if (settings.course !== "all" && !titles.has(settings.course)) settings.course = "all";

  if (deck.problems?.length) {
    notify(`${plural(deck.problems.length, "problem")} in your notes kept some cards out. Run npm run check to see where.`);
  }
  fillCourses();
  bind();
  rebuild();
}

start();
