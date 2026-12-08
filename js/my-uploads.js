const uploadsGrid = document.querySelector(".uploads-grid");
const search = document.querySelector(".upload-search input");
const filters = document.querySelectorAll(".uploads-filters select");
const categoryFilter = filters[0];
const statusFilter = filters[1];
const sortFilter = filters[2];
const results = document.querySelector(".results-text");
const emptyMessage = document.querySelector(".uploads-empty");
let resources = [];

function renderUploads() {
  const query = search.value.trim().toLowerCase();
  const selectedCategory = categoryFilter.value;
  const selectedStatus = statusFilter.value.toLowerCase();
  const sortDirection = sortFilter.value === "Oldest First" ? 1 : -1;
  const visible = resources.filter(resource =>
    resource.title.toLowerCase().includes(query) &&
    (selectedCategory === "All Categories" || resource.category === selectedCategory) &&
    (selectedStatus === "all status" || resource.status === selectedStatus)
  ).sort((a, b) => sortDirection * (new Date(a.created_at) - new Date(b.created_at)));

  uploadsGrid.replaceChildren();
  visible.forEach(resource => {
    const card = document.createElement("article");
    card.className = "upload-card";
    const content = document.createElement("div");
    content.className = "upload-card-content";
    const cover = document.createElement("div");
    cover.className = "book-cover cover-one";
    if (resource.coverUrl) {
      cover.classList.add("has-photo");
      const coverImage = document.createElement("img");
      coverImage.className = "upload-cover-image";
      coverImage.src = resource.coverUrl;
      coverImage.alt = `${resource.title} cover`;
      coverImage.addEventListener("error", () => {
        coverImage.remove();
        cover.classList.remove("has-photo");
      }, { once: true });
      cover.appendChild(coverImage);
    }
    const coverTitle = document.createElement("span");
    coverTitle.textContent = resource.title;
    cover.appendChild(coverTitle);

    const details = document.createElement("div");
    details.className = "book-details";
    const status = document.createElement("span");
    status.className = `status ${resource.status}`;
    status.textContent = resource.status[0].toUpperCase() + resource.status.slice(1);
    const title = document.createElement("h3");
    title.textContent = resource.title;
    const department = document.createElement("p");
    department.textContent = resource.department || "Department not provided";
    const semester = document.createElement("p");
    semester.textContent = resource.semester || "Semester not provided";
    const date = document.createElement("p");
    date.textContent = new Date(resource.created_at).toLocaleDateString();
    const category = document.createElement("span");
    category.className = "resource-type";
    category.textContent = resource.category;
    details.append(status, title, department, semester, date, category);
    content.append(cover, details);

    const actions = document.createElement("div");
    actions.className = "card-actions";
    if (resource.status !== "removed") {
      const download = document.createElement("a");
      download.href = `/api/resources/${resource.id}/download`;
      download.textContent = "Download";
      actions.appendChild(download);
    }
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete";
    remove.textContent = "Delete";
    remove.addEventListener("click", async () => {
      if (!confirm("Delete this uploaded resource?")) return;
      remove.disabled = true;
      try {
        await apiFetch(`/api/resources/mine/${resource.id}`, { method: "DELETE" });
        resources = resources.filter(item => item.id !== resource.id);
        renderUploads();
      } catch (error) {
        showMessage(error.message);
        remove.disabled = false;
      }
    });
    if (resource.status !== "removed") actions.appendChild(remove);
    card.append(content, actions);
    uploadsGrid.appendChild(card);
  });

  results.textContent = `Showing ${visible.length} uploads`;
  emptyMessage.hidden = visible.length !== 0;
  emptyMessage.style.display = visible.length ? "none" : "block";
}

search.addEventListener("input", renderUploads);
categoryFilter.addEventListener("change", renderUploads);
statusFilter.addEventListener("change", renderUploads);
sortFilter.addEventListener("change", renderUploads);

apiFetch("/api/resources/mine")
  .then(result => {
    resources = result.resources;
    const categories = [...new Set(resources.map(item => item.category).filter(Boolean))].sort();
    categoryFilter.replaceChildren(new Option("All Categories", "All Categories"),
      ...categories.map(value => new Option(value, value)));
    statusFilter.replaceChildren(
      new Option("All Status", "All Status"),
      ...[...new Set(resources.map(item => item.status))].sort().map(value =>
        new Option(value[0].toUpperCase() + value.slice(1), value)
      )
    );
    renderUploads();
  })
  .catch(error => {
    results.textContent = error.message;
    uploadsGrid.replaceChildren();
    emptyMessage.hidden = false;
    emptyMessage.style.display = "block";
  });
