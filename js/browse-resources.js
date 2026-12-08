const search = document.querySelector(".browse-search input");
const topSearch = document.querySelector(".search-box input");
const searchButton = document.querySelector(".search-button");
const topCategory = document.querySelector(".search-category");
const category = document.getElementById("category-filter");
const department = document.getElementById("department-filter");
const semester = document.getElementById("semester-filter");
const sort = document.getElementById("sort-filter");
const grid = document.querySelector(".resources-grid");
const results = document.querySelector(".browse-results");
const pagination = document.querySelector(".browse-pagination");
const gridViewButton = document.querySelector(".grid-view");
const listViewButton = document.querySelector('[aria-label="List View"]');
const perPage = 8;
let currentPage = 1;
let resources = [];
let bookmarks = new Set();

function setOptions(select, label, values) {
  select.replaceChildren(new Option(label, ""));
  [...new Set(values.filter(Boolean))].sort().forEach(value => select.add(new Option(value, value)));
}

function filteredResources() {
  const query = search.value.trim().toLowerCase();
  return resources.filter(resource =>
    (!query || `${resource.title} ${resource.course || ""} ${resource.description || ""}`.toLowerCase().includes(query)) &&
    (!category.value || resource.category === category.value) &&
    (!department.value || resource.department === department.value) &&
    (!semester.value || resource.semester === semester.value)
  ).sort((a, b) => {
    if (sort.value === "title") return a.title.localeCompare(b.title);
    if (sort.value === "downloads") return Number(b.download_count) - Number(a.download_count);
    const dateOrder = new Date(b.created_at) - new Date(a.created_at);
    return sort.value === "oldest" ? -dateOrder : dateOrder;
  });
}

function render() {
  const matches = filteredResources();
  const totalPages = Math.ceil(matches.length / perPage);
  if (currentPage > totalPages) currentPage = 1;
  const start = (currentPage - 1) * perPage;
  const visibleIds = new Set(matches.slice(start, start + perPage).map(item => String(item.id)));

  grid.querySelectorAll(".resource-card").forEach(card => {
    card.hidden = !visibleIds.has(String(card.dataset.id));
  });
  results.textContent = matches.length
    ? `Showing ${matches.length} resources`
    : "No resources found.";

  pagination.replaceChildren();
  for (let page = 1; page <= totalPages; page++) {
    const link = document.createElement("a");
    link.href = "#";
    link.textContent = String(page);
    if (page === currentPage) link.className = "selected";
    link.addEventListener("click", event => {
      event.preventDefault();
      currentPage = page;
      render();
    });
    pagination.appendChild(link);
  }
}

function setView(isList) {
  grid.classList.toggle("list-view", isList);
  gridViewButton.classList.toggle("selected", !isList);
  listViewButton.classList.toggle("selected", isList);
  gridViewButton.setAttribute("aria-pressed", String(!isList));
  listViewButton.setAttribute("aria-pressed", String(isList));
}

async function loadBookmarks() {
  const result = await apiFetch("/api/users/bookmarks");
  bookmarks = new Set(result.bookmarks.map(String));
  grid.querySelectorAll(".bookmark").forEach(button => {
    const saved = bookmarks.has(String(button.dataset.resourceId));
    button.classList.toggle("saved", saved);
    button.setAttribute("aria-pressed", String(saved));
  });
}

grid.addEventListener("click", async event => {
  const button = event.target.closest(".bookmark");
  if (!button) return;
  const resourceId = String(button.dataset.resourceId);
  const saved = bookmarks.has(resourceId);
  button.disabled = true;
  try {
    await apiFetch(`/api/users/bookmarks/${resourceId}`, { method: saved ? "DELETE" : "PUT" });
    if (saved) bookmarks.delete(resourceId);
    else bookmarks.add(resourceId);
    button.classList.toggle("saved", !saved);
    button.setAttribute("aria-pressed", String(!saved));
  } catch (error) {
    showMessage(error.message);
  } finally {
    button.disabled = false;
  }
});

search.addEventListener("input", () => { currentPage = 1; render(); });
category.addEventListener("change", () => { currentPage = 1; render(); });
department.addEventListener("change", () => { currentPage = 1; render(); });
semester.addEventListener("change", () => { currentPage = 1; render(); });
sort.addEventListener("change", () => { currentPage = 1; render(); });
searchButton.addEventListener("click", () => {
  search.value = topSearch.value;
  category.value = topCategory.value === "All" ? "" : topCategory.value;
  currentPage = 1;
  render();
});
topSearch.addEventListener("keydown", event => {
  if (event.key === "Enter") searchButton.click();
});

gridViewButton.addEventListener("click", () => setView(false));
listViewButton.addEventListener("click", () => setView(true));
setView(false);

window.resourcesListPromise.then(async loaded => {
  resources = loaded;
  setOptions(category, "All Categories", resources.map(item => item.category));
  setOptions(department, "All Departments", resources.map(item => item.department));
  setOptions(semester, "All Semesters", resources.map(item => item.semester));
  const categories = [...new Set(resources.map(item => item.category).filter(Boolean))];
  topCategory.replaceChildren(new Option("All", "All"), ...categories.map(value => new Option(value, value)));
  render();
  try {
    await loadBookmarks();
  } catch (error) {
    console.error("Could not load bookmarks:", error.message);
  }
});
