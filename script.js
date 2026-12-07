/* =========================================
   HABITLY — WEEK 4
   Daily habit tracker with saved theme,
   expanded emoji picker, statistics and chart.
========================================= */

const HABITS_STORAGE_KEY = "habitlyHabits";
const THEME_STORAGE_KEY = "habitlyTheme";

const defaultHabits = [
  { id: "default-1", name: "Read Books", emoji: "📚", completedDates: [] },
  { id: "default-2", name: "Drink Water", emoji: "💧", completedDates: [] },
  { id: "default-3", name: "Daily Exercise", emoji: "🏃", completedDates: [] },
  { id: "default-4", name: "Learn Coding", emoji: "💻", completedDates: [] },
  { id: "default-5", name: "Sleep Early", emoji: "😴", completedDates: [] }
];

let habits = loadHabits();
let activeFilter = "all";
let selectedEmoji = "📚";
let previousBestStreak = 0;

const elements = {
  currentDate: document.getElementById("currentDate"),
  greeting: document.getElementById("greeting"),
  themeToggle: document.getElementById("themeToggle"),
  habitForm: document.getElementById("habitForm"),
  habitName: document.getElementById("habitName"),
  habitEmoji: document.getElementById("habitEmoji"),
  emojiPicker: document.getElementById("emojiPicker"),
  habitGrid: document.getElementById("habitGrid"),
  habitCount: document.getElementById("habitCount"),
  doneToday: document.getElementById("doneToday"),
  bestStreak: document.getElementById("bestStreak"),
  weeklyProgress: document.getElementById("weeklyProgress"),
  weeklyChart: document.getElementById("weeklyChart"),
  quote: document.getElementById("quote"),
  quoteAuthor: document.getElementById("quoteAuthor"),
  announcer: document.getElementById("announcer")
};

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDateOffset(offset) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date;
}

function formatDate(date) {
  return date.toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });
}

function isCompletedToday(habit) {
  return habit.completedDates.includes(getLocalDateKey());
}

function loadHabits() {
  try {
    const saved = localStorage.getItem(HABITS_STORAGE_KEY);
    if (!saved) return defaultHabits.map(habit => ({ ...habit, completedDates: [] }));

    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return defaultHabits.map(habit => ({ ...habit, completedDates: [] }));

    return parsed.map((habit, index) => {
      const dates = Array.isArray(habit.completedDates)
        ? habit.completedDates
        : Array.isArray(habit.history)
          ? habit.history
          : habit.completed ? [getLocalDateKey()] : [];

      return {
        id: habit.id || `habit-${Date.now()}-${index}`,
        name: String(habit.name || "My Habit"),
        emoji: habit.emoji || "✨",
        completedDates: [...new Set(dates.filter(date => typeof date === "string"))]
      };
    });
  } catch (error) {
    console.error("Could not load habits:", error);
    return defaultHabits.map(habit => ({ ...habit, completedDates: [] }));
  }
}

function saveHabits() {
  try {
    localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(habits));
  } catch (error) {
    console.error("Could not save habits:", error);
    announce("Your changes could not be saved on this device.");
  }
}

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch (error) {
    console.warn("Could not read saved theme:", error);
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme, saveChoice = true) {
  document.documentElement.dataset.theme = theme;
  const isDark = theme === "dark";
  elements.themeToggle.innerHTML = `
    <span class="theme-icon" aria-hidden="true">${isDark ? "☀️" : "☾"}</span>
    <span class="theme-text">${isDark ? "Light mode" : "Dark mode"}</span>`;
  elements.themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  elements.themeToggle.title = isDark ? "Switch to light mode" : "Switch to dark mode";
  if (saveChoice) {
    try { localStorage.setItem(THEME_STORAGE_KEY, theme); }
    catch (error) { console.warn("Could not save theme:", error); }
  }
}

function toggleTheme() {
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
}

function updateGreeting() {
  const hour = new Date().getHours();
  elements.greeting.textContent = hour < 12 ? "Good morning!" : hour < 17 ? "Good afternoon!" : "Good evening!";
  elements.currentDate.textContent = formatDate(new Date());
}

function announce(message) {
  if (elements.announcer) elements.announcer.textContent = message;
}

function updateEmojiSelection(emoji) {
  selectedEmoji = emoji;
  elements.habitEmoji.value = emoji;
  elements.emojiPicker.querySelectorAll(".emoji-option").forEach(button => {
    const selected = button.dataset.emoji === emoji;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

function setupEmojiPicker() {
  elements.emojiPicker.addEventListener("click", event => {
    const button = event.target.closest(".emoji-option");
    if (!button || !elements.emojiPicker.contains(button)) return;
    updateEmojiSelection(button.dataset.emoji);
  });
}

function addHabit(event) {
  event.preventDefault();
  const name = elements.habitName.value.trim();
  if (!name) {
    elements.habitName.focus();
    return;
  }

  habits.unshift({
    id: `habit-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name,
    emoji: selectedEmoji,
    completedDates: []
  });

  saveHabits();
  elements.habitForm.reset();
  updateEmojiSelection("📚");
  activeFilter = "all";
  updateFilterButtons();
  renderApp();
  elements.habitName.focus();
  announce(`${name} added to your habits.`);
}

function toggleHabit(habitId) {
  const habit = habits.find(item => item.id === habitId);
  if (!habit) return;

  const today = getLocalDateKey();
  const completed = habit.completedDates.includes(today);
  habit.completedDates = completed
    ? habit.completedDates.filter(date => date !== today)
    : [...habit.completedDates, today];

  saveHabits();
  renderApp();
  announce(completed ? `${habit.name} marked as pending.` : `${habit.name} completed. Great job!`);

  if (!completed) {
    const card = [...elements.habitGrid.querySelectorAll(".habit-card")]
      .find(item => item.dataset.habitId === habitId);
    if (card) {
      card.classList.remove("completion-pop");
      void card.offsetWidth;
      card.classList.add("completion-pop");
    }
  }
}

function deleteHabit(habitId) {
  const habit = habits.find(item => item.id === habitId);
  if (!habit) return;
  if (!window.confirm(`Are you sure you want to delete "${habit.name}"?`)) return;
  habits = habits.filter(item => item.id !== habitId);
  saveHabits();
  renderApp();
  announce(`${habit.name} deleted.`);
}

function updateFilterButtons() {
  document.querySelectorAll(".filter-btn").forEach(button => {
    const active = button.dataset.filter === activeFilter;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function setupFilters() {
  document.querySelectorAll(".filter-btn").forEach(button => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;
      updateFilterButtons();
      renderHabits();
    });
  });
}

function getFilteredHabits() {
  if (activeFilter === "done") return habits.filter(isCompletedToday);
  if (activeFilter === "pending") return habits.filter(habit => !isCompletedToday(habit));
  return habits;
}

function renderHabits() {
  const filtered = getFilteredHabits();
  elements.habitCount.textContent = `${habits.length} ${habits.length === 1 ? "habit" : "habits"}`;
  elements.habitGrid.replaceChildren();

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    const emoji = document.createElement("span");
    emoji.textContent = activeFilter === "done" ? "🌱" : "📝";
    emoji.setAttribute("aria-hidden", "true");
    const message = document.createElement("p");
    message.textContent = activeFilter === "done"
      ? "No completed habits yet. Start with one small step!"
      : activeFilter === "pending"
        ? "Amazing! All your habits are completed."
        : "No habits yet. Add your first habit above!";
    empty.append(emoji, message);
    elements.habitGrid.appendChild(empty);
    return;
  }

  filtered.forEach((habit, index) => {
    const completed = isCompletedToday(habit);
    const card = document.createElement("article");
    card.className = `habit-card${completed ? " completed" : ""}`;
    card.dataset.habitId = habit.id;
    card.style.animationDelay = `${Math.min(index * 45, 300)}ms`;

    const emoji = document.createElement("div");
    emoji.className = "habit-emoji";
    emoji.textContent = habit.emoji;
    emoji.setAttribute("aria-hidden", "true");

    const info = document.createElement("div");
    info.className = "habit-info";
    const title = document.createElement("h3");
    title.textContent = habit.name;
    const status = document.createElement("p");
    status.className = completed ? "habit-status" : "";
    status.textContent = completed ? "Completed today ✓" : "Not completed yet";
    info.append(title, status);

    const actions = document.createElement("div");
    actions.className = "habit-actions";
    const complete = document.createElement("button");
    complete.type = "button";
    complete.className = `complete-btn${completed ? " is-complete" : ""}`;
    complete.textContent = completed ? "✓" : "○";
    complete.setAttribute("aria-label", completed ? `Undo completion of ${habit.name}` : `Complete ${habit.name}`);
    complete.title = completed ? "Undo completion" : "Complete habit";
    complete.addEventListener("click", () => toggleHabit(habit.id));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-btn";
    remove.textContent = "🗑️";
    remove.setAttribute("aria-label", `Delete ${habit.name}`);
    remove.title = "Delete habit";
    remove.addEventListener("click", () => deleteHabit(habit.id));

    actions.append(complete, remove);
    card.append(emoji, info, actions);
    elements.habitGrid.appendChild(card);
  });
}

function calculateBestStreak(habit) {
  const dates = [...new Set(habit.completedDates)].sort();
  let best = 0;
  let current = 0;
  let previous = null;

  dates.forEach(key => {
    const date = new Date(`${key}T12:00:00`);
    if (Number.isNaN(date.getTime())) return;
    if (previous) {
      const gap = Math.round((date - previous) / 86400000);
      current = gap === 1 ? current + 1 : 1;
    } else current = 1;
    best = Math.max(best, current);
    previous = date;
  });
  return best;
}

function updateStatistics() {
  const total = habits.length;
  const done = habits.filter(isCompletedToday).length;
  const todayPercent = total ? Math.round(done / total * 100) : 0;
  elements.doneToday.textContent = `${done}/${total}`;

  const todayFill = document.getElementById("todayProgressFill");
  const todayBar = document.getElementById("todayProgressBar");
  const todayText = document.getElementById("todayProgressText");
  if (todayFill) todayFill.style.width = `${todayPercent}%`;
  if (todayBar) todayBar.setAttribute("aria-valuenow", String(todayPercent));
  if (todayText) {
    todayText.textContent = done === 0 ? "You're just getting started"
      : done === total ? "Amazing! All habits completed 🎉"
      : "Keep going! You're making progress 💪";
  }

  const best = habits.reduce((value, habit) => Math.max(value, calculateBestStreak(habit)), 0);
  elements.bestStreak.innerHTML = `${best} <small>${best === 1 ? "day" : "days"}</small>`;
  if (best !== previousBestStreak) {
    elements.bestStreak.classList.remove("streak-bump");
    void elements.bestStreak.offsetWidth;
    elements.bestStreak.classList.add("streak-bump");
    previousBestStreak = best;
  }

  const weekKeys = Array.from({ length: 7 }, (_, index) => getLocalDateKey(getDateOffset(index - 6)));
  const possible = total * 7;
  const completedWeek = habits.reduce((count, habit) => count + habit.completedDates.filter(key => weekKeys.includes(key)).length, 0);
  const weekPercent = possible ? Math.min(100, Math.round(completedWeek / possible * 100)) : 0;
  elements.weeklyProgress.textContent = `${weekPercent}%`;
  const weekFill = document.getElementById("weekProgressFill");
  const weekBar = document.getElementById("weekProgressBar");
  if (weekFill) weekFill.style.width = `${weekPercent}%`;
  if (weekBar) weekBar.setAttribute("aria-valuenow", String(weekPercent));
}

function renderWeeklyChart() {
  elements.weeklyChart.replaceChildren();
  const days = Array.from({ length: 7 }, (_, index) => getDateOffset(index - 6));
  const counts = days.map(date => {
    const key = getLocalDateKey(date);
    return habits.reduce((sum, habit) => sum + (habit.completedDates.includes(key) ? 1 : 0), 0);
  });
  const maximum = Math.max(...counts, 1);

  days.forEach((date, index) => {
    const day = document.createElement("div");
    day.className = "chart-day";
    const value = document.createElement("span");
    value.className = "chart-value";
    value.textContent = String(counts[index]);
    const track = document.createElement("div");
    track.className = "chart-bar-track";
    const bar = document.createElement("div");
    bar.className = `chart-bar${index === 6 ? " today" : ""}`;
    bar.style.height = `${counts[index] === 0 ? 3 : Math.max(8, counts[index] / maximum * 100)}%`;
    const label = document.createElement("span");
    label.className = "chart-label";
    label.textContent = date.toLocaleDateString("en-IN", { weekday: "short" });
    track.appendChild(bar);
    day.append(value, track, label);
    elements.weeklyChart.appendChild(day);
  });
}

function updateQuote() {
  const quotes = [
    { text: "Great things are done by a series of small things brought together.", author: "Vincent van Gogh" },
    { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
    { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
    { text: "Success is the sum of small efforts repeated day in and day out.", author: "Robert Collier" },
    { text: "Small daily improvements are the key to staggering long-term results.", author: "James Clear" }
  ];
  const dayNumber = Math.floor(new Date().setHours(0, 0, 0, 0) / 86400000);
  const quote = quotes[dayNumber % quotes.length];
  elements.quote.textContent = quote.text;
  elements.quoteAuthor.textContent = `— ${quote.author}`;
}

function renderApp() {
  renderHabits();
  updateStatistics();
  renderWeeklyChart();
}

function initializeApp() {
  applyTheme(getInitialTheme(), false);
  updateGreeting();
  updateQuote();
  setupEmojiPicker();
  setupFilters();
  elements.themeToggle.addEventListener("click", toggleTheme);
  elements.habitForm.addEventListener("submit", addHabit);
  updateEmojiSelection("📚");
  renderApp();
}

initializeApp();
