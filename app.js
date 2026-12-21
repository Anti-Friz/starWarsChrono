const timeline = document.querySelector("#timeline");
const count = document.querySelector("#count");
const search = document.querySelector("#search");
const sort = document.querySelector("#sort");
const filters = document.querySelector("#filters");
const planningToggle = document.querySelector("#planning-toggle");
const modeSwitch = document.querySelector("#mode-switch");
const planningActions = document.querySelector("#planning-actions");
const exportPlanning = document.querySelector("#export-planning");
const importPlanning = document.querySelector("#import-planning");
const importPlanningFile = document.querySelector("#import-planning-file");

let media = [];
let activeTypes = new Set();
let planningMode = false;
let planningViewMode = "view";
let planningData = loadPlanningData();

try {
  const planningSettings = JSON.parse(localStorage.getItem("starWarsChronoSettings") || "{}");
  planningMode = planningSettings.planningMode === true;
  planningViewMode = planningSettings.viewMode === "edit" ? "edit" : "view";
  planningToggle.classList.toggle("active", planningMode);
  planningToggle.setAttribute("aria-pressed", String(planningMode));
  modeSwitch.hidden = !planningMode;
  planningActions.hidden = !planningMode;
  modeSwitch.dataset.active = planningViewMode;
  modeSwitch.querySelectorAll("[data-mode]").forEach(button =>
    button.classList.toggle("active", button.dataset.mode === planningViewMode)
  );
} catch {
  // Keep the default view when saved settings are invalid.
}

const esc = (value) => String(value ?? "")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;");

function getItemKey(item) {
  return `${item.era}::${item.year}::${item.title}`;
}

function loadPlanningData() {
  try {
    return JSON.parse(localStorage.getItem("starWarsChronoPlanning") || "{}");
  } catch {
    return {};
  }
}

function savePlanningData() {
  localStorage.setItem("starWarsChronoPlanning", JSON.stringify(planningData));
}

function savePlanningSettings() {
  localStorage.setItem("starWarsChronoSettings", JSON.stringify({
    planningMode,
    viewMode: planningViewMode,
  }));
}

function updatePlanningItem(input, field) {
  const key = input.dataset.key;
  planningData[key] ||= {};
  planningData[key][field] = field === "watched" ? input.checked : input.value;
  savePlanningData();
}

function setFilters() {
  const types = [...new Map(media.map(item => [item.typeKey, item.typeName])).entries()]
    .sort((a, b) => a[1].localeCompare(b[1], "uk"));

  filters.innerHTML = types.map(([key, name]) =>
    `<button class="filter${activeTypes.has(key) ? " active" : ""}" data-type="${esc(key)}">${esc(name)}</button>`
  ).join("");
}

function render() {
  const query = search.value.trim().toLocaleLowerCase("uk");
  let items = media.filter(item =>
    (activeTypes.size === 0 || activeTypes.has(item.typeKey)) &&
    (!query || [item.title, item.author, item.era, item.year, item.typeName]
      .some(value => String(value).toLocaleLowerCase("uk").includes(query)))
  );

  if (sort.value === "title") {
    items = [...items].sort((a, b) => a.title.localeCompare(b.title, "uk"));
  } else {
    items = [...items].sort((a, b) =>
      a.sort - b.sort ||
      a.era.localeCompare(b.era, "uk") ||
      a.title.localeCompare(b.title, "uk")
    );
  }

  count.textContent = `${items.length} ${items.length === 1 ? "запис" : "записів"}`;

  if (!items.length) {
    timeline.innerHTML = `<p>Нічого не знайдено.</p>`;
    return;
  }

  if (sort.value === "title") {
    timeline.innerHTML = `<div class="media-list">${items.map(entryTemplate).join("")}</div>`;
    return;
  }

  const groups = new Map();
  items.forEach(item => {
    if (!groups.has(item.era)) groups.set(item.era, []);
    groups.get(item.era).push(item);
  });

  timeline.innerHTML = [...groups.entries()].map(([era, entries]) =>
    `<section><h2 class="era">${esc(era)}</h2>
      <div class="media-list">${entries.map(entryTemplate).join("")}</div></section>`
  ).join("");
}

function entryTemplate(item) {
  const state = planningData[getItemKey(item)] || {};
  const planningColumns = planningMode ? `
    <span class="watched">
      ${planningViewMode === "edit"
        ? `<label><input type="checkbox" class="watched-input" data-key="${esc(getItemKey(item))}" ${state.watched ? "checked" : ""}> Переглянуто</label>`
        : (state.watched ? "Так" : "Ні")}
    </span>
    <span class="plan-date">
      ${planningViewMode === "edit"
        ? `<input type="date" class="date-input" data-key="${esc(getItemKey(item))}" value="${esc(state.date || "")}" aria-label="Дата перегляду">`
        : esc(state.date || "—")}
    </span>
    <span class="plan-note">
      ${planningViewMode === "edit"
        ? `<textarea class="note-input" data-key="${esc(getItemKey(item))}" rows="3" placeholder="Примітка" aria-label="Примітка">${esc(state.note || "")}</textarea>`
        : esc(state.note || "—")}
    </span>` : "";

  return `<article class="entry${planningMode ? " planning" : ""}">
    <span class="year">${esc(item.year)}</span>
    <span class="type">${esc(item.typeName)}</span>
    <span class="title">${esc(item.title)}</span>
    <span class="author">${esc(item.author)}</span>
    ${planningColumns}
  </article>`;
}

filters.addEventListener("click", event => {
  const button = event.target.closest("[data-type]");
  if (!button) return;
  const type = button.dataset.type;
  activeTypes.has(type) ? activeTypes.delete(type) : activeTypes.add(type);
  setFilters();
  render();
});

search.addEventListener("input", render);
sort.addEventListener("change", render);

planningToggle.addEventListener("click", () => {
  planningMode = !planningMode;
  planningToggle.classList.toggle("active", planningMode);
  planningToggle.setAttribute("aria-pressed", String(planningMode));
  modeSwitch.hidden = !planningMode;
  planningActions.hidden = !planningMode;
  savePlanningSettings();
  render();
});

modeSwitch.addEventListener("click", event => {
  const button = event.target.closest("[data-mode]");
  if (!button) return;
  planningViewMode = button.dataset.mode;
  modeSwitch.dataset.active = planningViewMode;
  modeSwitch.querySelectorAll("[data-mode]").forEach(item =>
    item.classList.toggle("active", item === button)
  );
  savePlanningSettings();
  render();
});

timeline.addEventListener("change", event => {
  if (!planningMode || planningViewMode !== "edit") return;
  if (event.target.matches(".watched-input")) {
    updatePlanningItem(event.target, "watched");
  } else if (event.target.matches(".date-input")) {
    updatePlanningItem(event.target, "date");
  } else if (event.target.matches(".note-input")) {
    updatePlanningItem(event.target, "note");
  }
});

timeline.addEventListener("input", event => {
  if (!planningMode || planningViewMode !== "edit") return;
  if (event.target.matches(".note-input")) {
    updatePlanningItem(event.target, "note");
  }
});

exportPlanning.addEventListener("click", () => {
  const payload = {
    format: "starWarsChronoPlanning",
    version: 1,
    exportedAt: new Date().toISOString(),
    planning: planningData,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `star-wars-chrono-planning-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
});

importPlanning.addEventListener("click", () => {
  importPlanningFile.click();
});

importPlanningFile.addEventListener("change", async () => {
  const [file] = importPlanningFile.files;
  if (!file) return;

  try {
    const payload = JSON.parse(await file.text());
    const importedPlanning = payload.format === "starWarsChronoPlanning"
      ? payload.planning
      : payload.planning || payload;

    if (!importedPlanning || typeof importedPlanning !== "object" || Array.isArray(importedPlanning)) {
      throw new Error("Файл не містить дані планування");
    }

    if (!window.confirm("Імпорт замінить поточні позначки та примітки. Продовжити?")) {
      importPlanningFile.value = "";
      return;
    }

    planningData = importedPlanning;
    savePlanningData();
    render();
  } catch (error) {
    window.alert(`Не вдалося імпортувати планування: ${error.message}`);
  } finally {
    importPlanningFile.value = "";
  }
});

fetch("media.json")
  .then(response => {
    if (!response.ok) throw new Error("Не вдалося завантажити media.json");
    return response.json();
  })
  .then(data => {
    media = data;
    setFilters();
    render();
  })
  .catch(error => {
    timeline.innerHTML = `<p>${esc(error.message)}. Відкрийте сайт через локальний веб-сервер.</p>`;
  });
