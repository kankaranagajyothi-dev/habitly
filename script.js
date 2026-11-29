const defaultHabits = [
    { id: 1, name: "Read Books", emoji: "📚", completedDates: [] },
    { id: 2, name: "Drink Water", emoji: "💧", completedDates: [] },
    { id: 3, name: "Daily Exercise", emoji: "🏃", completedDates: [] },
    { id: 4, name: "Learn Coding", emoji: "💻", completedDates: [] },
    { id: 5, name: "Sleep Early", emoji: "🌙", completedDates: [] }
];

const STORAGE_KEY = "habitlyHabits";
let habits;
let activeFilter = "all";

try {
    const savedHabits = localStorage.getItem(STORAGE_KEY);
    habits = savedHabits ? JSON.parse(savedHabits) : defaultHabits;
    if (!Array.isArray(habits)) habits = defaultHabits;

    // Keep saved data from older versions compatible with this version.
    habits = habits.map((habit, index) => ({
        ...habit,
        id: habit.id ?? Date.now() + index,
        name: habit.name || "New Habit",
        emoji: habit.emoji || "🌟",
        completedDates: Array.isArray(habit.completedDates)
            ? [...new Set(habit.completedDates)]
            : []
    }));
} catch {
    habits = defaultHabits.map(habit => ({ ...habit }));
}

function getDateDaysAgo(daysAgo = 0) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - daysAgo);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getToday() {
    return getDateDaysAgo(0);
}

function saveHabits() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
    } catch (error) {
        console.error("Could not save habits:", error);
    }
}

function showDate() {
    const today = new Date();

    document.getElementById("currentDate").textContent =
        today.toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    const hour = today.getHours();
    let greeting = "Good evening! 👋";

    if (hour < 12) {
        greeting = "Good morning! 👋";
    } else if (hour < 17) {
        greeting = "Good afternoon! 👋";
    }

    document.getElementById("greeting").textContent = greeting;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// Calculate the current consecutive-day streak from completion history.
// A completion yesterday still counts as an active streak until today ends.
function getCurrentStreak(habit) {
    const completed = new Set(habit.completedDates || []);
    let checkDate = completed.has(getToday()) ? 0 : 1;
    let streak = 0;

    while (completed.has(getDateDaysAgo(checkDate))) {
        streak++;
        checkDate++;
    }

    return streak;
}

// Find the longest consecutive-day run across all recorded completion dates.
function getBestStreak(habit) {
    const dates = [...new Set(habit.completedDates || [])].sort();
    if (dates.length === 0) return 0;

    let best = 1;
    let current = 1;

    for (let index = 1; index < dates.length; index++) {
        const previous = new Date(`${dates[index - 1]}T00:00:00`);
        const currentDate = new Date(`${dates[index]}T00:00:00`);
        const difference = Math.round(
            (currentDate - previous) / (1000 * 60 * 60 * 24)
        );

        if (difference === 1) {
            current++;
        } else if (difference > 1) {
            current = 1;
        }

        best = Math.max(best, current);
    }

    return best;
}

function getHabitsForCurrentFilter() {
    const today = getToday();

    if (activeFilter === "done") {
        return habits.filter(habit => habit.completedDates.includes(today));
    }

    if (activeFilter === "pending") {
        return habits.filter(habit => !habit.completedDates.includes(today));
    }

    return habits;
}

function renderHabits() {
    const habitGrid = document.getElementById("habitGrid");
    const today = getToday();
    const visibleHabits = getHabitsForCurrentFilter();

    habitGrid.innerHTML = "";

    if (visibleHabits.length === 0) {
        const message = activeFilter === "done"
            ? "No habits completed today yet. You can do it! 💪"
            : activeFilter === "pending"
                ? "Great work! All your habits are complete today. 🎉"
                : "No habits yet. Add your first habit above!";
        habitGrid.innerHTML = `<p class="empty-message">${message}</p>`;
    }

    visibleHabits.forEach(habit => {
        const completed = habit.completedDates.includes(today);
        const streak = getCurrentStreak(habit);

        const card = document.createElement("div");
        card.className = `habit-card ${completed ? "completed" : ""}`;

        card.innerHTML = `
            <span class="habit-emoji">${escapeHTML(habit.emoji)}</span>

            <div class="habit-info">
                <h3>${escapeHTML(habit.name)}</h3>
                <p>🔥 ${streak} day streak</p>
                <p>${completed ? "Completed today ✓" : "Not completed yet"}</p>
            </div>

            <div class="habit-actions">
                <button class="complete-btn" data-action="complete" data-id="${Number(habit.id)}">
                    ${completed ? "Undo" : "Complete"}
                </button>

                <button class="delete-btn" data-action="delete" data-id="${Number(habit.id)}">
                    Delete
                </button>
            </div>
        `;

        habitGrid.appendChild(card);
    });

    updateStats();
    renderWeeklyChart();
    updateFilterButtons();
}

function updateStats() {
    const today = getToday();

    const completedToday = habits.filter(habit =>
        habit.completedDates.includes(today)
    ).length;

    document.getElementById("doneToday").textContent =
        `${completedToday}/${habits.length}`;

    // Best streak is the longest consecutive run in each habit's full history.
    const bestStreak = habits.length
        ? Math.max(...habits.map(getBestStreak))
        : 0;

    document.getElementById("bestStreak").textContent =
        `${bestStreak} Days`;

    let completedThisWeek = 0;

    habits.forEach(habit => {
        completedThisWeek += habit.completedDates.filter(date =>
            date >= getDateDaysAgo(6) && date <= today
        ).length;
    });

    const totalPossible = habits.length * 7;
    const percentage = totalPossible
        ? Math.round((completedThisWeek / totalPossible) * 100)
        : 0;

    document.getElementById("weeklyProgress").textContent =
        `${Math.min(percentage, 100)}%`;
}

function renderWeeklyChart() {
    const chart = document.getElementById("weeklyChart");
    const days = [];

    // Build the last seven calendar days, oldest first.
    for (let offset = 6; offset >= 0; offset--) {
        const dateKey = getDateDaysAgo(offset);
        const date = new Date(`${dateKey}T00:00:00`);
        const completedCount = habits.filter(habit =>
            habit.completedDates.includes(dateKey)
        ).length;

        const percentage = habits.length
            ? Math.round((completedCount / habits.length) * 100)
            : 0;

        days.push({
            label: date.toLocaleDateString("en-IN", { weekday: "short" }),
            dateLabel: date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
            completedCount,
            percentage
        });
    }

    chart.innerHTML = days.map(day => {
        const barHeight = day.percentage === 0 ? 3 : day.percentage;
        return `
            <div class="chart-day" title="${day.dateLabel}: ${day.completedCount} of ${habits.length} habits completed">
                <span class="chart-value">${day.completedCount}/${habits.length}</span>
                <div class="chart-bar-track">
                    <div class="chart-bar" style="height: ${barHeight}%"></div>
                </div>
                <span class="chart-label">${day.label}</span>
            </div>
        `;
    }).join("");
}

function updateFilterButtons() {
    document.querySelectorAll(".filter-btn").forEach(button => {
        const selected = button.dataset.filter === activeFilter;
        button.classList.toggle("active", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
}

// Keep track of the emoji selected in the clickable emoji area.
let selectedEmoji = "🌟";
const emojiInput = document.getElementById("habitEmoji");
const emojiButtons = document.querySelectorAll(".emoji-option");

emojiButtons.forEach(button => {
    button.addEventListener("click", function() {
        selectedEmoji = this.dataset.emoji;
        emojiInput.value = selectedEmoji;

        emojiButtons.forEach(emojiButton => {
            const isSelected = emojiButton === this;
            emojiButton.classList.toggle("selected", isSelected);
            emojiButton.setAttribute("aria-pressed", String(isSelected));
        });
    });
});

document.getElementById("habitForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const nameInput = document.getElementById("habitName");
    const name = nameInput.value.trim();
    const emoji = selectedEmoji || "🌟";

    if (!name) return;

    habits.push({
        id: Date.now(),
        name,
        emoji,
        completedDates: []
    });

    saveHabits();
    renderHabits();

    nameInput.value = "";
    selectedEmoji = "🌟";
    emojiInput.value = selectedEmoji;

    emojiButtons.forEach(button => {
        const isDefault = button.dataset.emoji === selectedEmoji;
        button.classList.toggle("selected", isDefault);
        button.setAttribute("aria-pressed", String(isDefault));
    });
});

document.getElementById("habitGrid").addEventListener("click", function(event) {
    const button = event.target.closest("button");
    if (!button) return;

    const id = Number(button.dataset.id);
    const action = button.dataset.action;
    const habit = habits.find(item => Number(item.id) === id);

    if (!habit) return;

    if (action === "complete") {
        const today = getToday();
        const index = habit.completedDates.indexOf(today);

        if (index === -1) {
            habit.completedDates.push(today);
        } else {
            habit.completedDates.splice(index, 1);
        }
    }

    if (action === "delete") {
        habits = habits.filter(item => Number(item.id) !== id);
    }

    saveHabits();
    renderHabits();
});

document.querySelector(".habit-filters").addEventListener("click", function(event) {
    const button = event.target.closest(".filter-btn");
    if (!button) return;

    activeFilter = button.dataset.filter;
    renderHabits();
});

async function fetchQuote() {
    const quoteElement = document.getElementById("quote");
    const authorElement = document.getElementById("quoteAuthor");

    try {
        const response = await fetch("https://dummyjson.com/quotes/random");

        if (!response.ok) {
            throw new Error("Could not fetch quote");
        }

        const data = await response.json();
        quoteElement.textContent = `"${data.quote}"`;
        authorElement.textContent = `— ${data.author}`;
    } catch (error) {
        quoteElement.textContent =
            '"Success is the sum of small efforts repeated day in and day out."';
        authorElement.textContent = "— Robert Collier";
    }
}

showDate();
renderHabits();
fetchQuote();
