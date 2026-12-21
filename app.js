const timeline = document.querySelector("#timeline");
const count = document.querySelector("#count");
const search = document.querySelector("#search");
const sort = document.querySelector("#sort");
const filters = document.querySelector("#filters");

let media = [];
let activeTypes = new Set();

const esc = (value) => String(value ?? "")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;");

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
  return `<article class="entry">
    <span class="year">${esc(item.year)}</span>
    <span class="type">${esc(item.typeName)}</span>
    <span class="title">${esc(item.title)}</span>
    <span class="author">${esc(item.author)}</span>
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
