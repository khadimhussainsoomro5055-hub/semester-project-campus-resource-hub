const welcomeName = document.querySelector(".welcome-text h1");
const resourceList = document.querySelector(".resource-list");
const activitySection = document.querySelector(".recent-activity");
const announcementsSection = document.querySelector(".announcements");
const searchInput = document.querySelector(".search-box input");
const searchButton = document.querySelector(".search-button");
const categorySelect = document.querySelector(".search-category");

function resourceItem(resource) {
  const item = document.createElement("article");
  item.className = "resource-item";
  const fileName = String(resource.original_file_name || "");
  const extension = (fileName.includes(".") ? fileName.split(".").pop() : "FILE").toUpperCase();
  const icon = document.createElement("div");
  icon.className = `file-icon file-${extension === "PDF" ? "pdf" : ["PPT", "PPTX"].includes(extension) ? "ppt" : "green"}`;
  icon.textContent = extension;
  let cover = icon;
  if (resource.coverUrl) {
    cover = document.createElement("img");
    cover.className = "file-icon resource-cover-photo";
    cover.src = resource.coverUrl;
    cover.alt = `${resource.title} cover`;
    cover.addEventListener("error", () => cover.replaceWith(icon), { once: true });
  }

  const details = document.createElement("div");
  details.className = "resource-details";
  const title = document.createElement("h3");
  title.textContent = resource.title;
  const tags = document.createElement("div");
  tags.className = "resource-tags";
    [resource.department || "—", resource.semester || "—", resource.category].forEach(value => {
      const tag = document.createElement("span");
      tag.textContent = value;
      tags.appendChild(tag);
    });
  const uploader = document.createElement("p");
  uploader.className = "uploaded-by";
  uploader.textContent = `Uploaded by ${resource.uploader}`;
  details.append(title, tags, uploader);

  const meta = document.createElement("div");
  meta.className = "resource-meta";
  const date = document.createElement("p");
  date.textContent = new Date(resource.created_at).toLocaleDateString();
  const downloads = document.createElement("span");
  downloads.className = "download-count";
  downloads.textContent = `${resource.download_count} downloads`;
  meta.append(date, downloads);

  const link = document.createElement("a");
  link.className = "download-button";
  link.href = `/api/resources/${resource.id}/download`;
  link.textContent = "Download";
  item.append(cover, details, meta, link);
  return item;
}

function activityItem(text, date, kind) {
  const item = document.createElement("div");
  item.className = "activity-item";
  const icon = document.createElement("span");
  icon.className = `activity-icon activity-${kind.color}`;
  const iconElement = document.createElement("i");
  iconElement.setAttribute("data-lucide", kind.icon);
  icon.appendChild(iconElement);
  const description = document.createElement("p");
  description.textContent = text;
  const time = document.createElement("small");
  time.textContent = new Date(date).toLocaleDateString();
  item.append(icon, description, time);
  return item;
}

async function loadDashboard() {
  resourceList.replaceChildren();
  activitySection.querySelectorAll(".activity-item").forEach(item => item.remove());
  announcementsSection.querySelectorAll(".announcement-item").forEach(item => item.remove());

  const requests = [
    apiFetch("/api/users/profile"),
    apiFetch("/api/resources"),
    apiFetch("/api/resources/mine"),
    apiFetch("/api/books/requests/mine"),
    apiFetch("/api/users/reports"),
    apiFetch("/api/announcements")
  ];
  const results = await Promise.allSettled(requests);
  const value = index => results[index].status === "fulfilled" ? results[index].value : null;
  const error = index => results[index].status === "rejected" ? results[index].reason : null;

  const profileResult = value(0);
  if (profileResult?.user) {
    welcomeName.textContent = profileResult.user.fullName || "";
  } else if (error(0)) {
    welcomeName.textContent = "Welcome";
  }

  const announcementResult = value(5);
  const announcements = Array.isArray(announcementResult?.announcements)
    ? announcementResult.announcements
    : [];
  announcements.forEach((announcement, index) => {
    const item = document.createElement("div");
    item.className = "announcement-item";
    const dot = document.createElement("span");
    dot.className = `announcement-dot dot-${["blue", "green", "orange"][index % 3]}`;
    const content = document.createElement("div");
    const title = document.createElement("p");
    title.textContent = announcement.title;
    const date = document.createElement("small");
    date.textContent = new Date(announcement.created_at).toLocaleDateString();
    const message = document.createElement("p");
    message.textContent = announcement.message;
    content.append(title, message, date);
    item.append(dot, content);
    announcementsSection.appendChild(item);
  });
  if (!announcements.length) {
    const emptyAnnouncements = document.createElement("p");
    emptyAnnouncements.textContent = error(5)
      ? "Announcements could not be loaded."
      : "There are no current announcements.";
    announcementsSection.appendChild(emptyAnnouncements);
  }

  const resourceResult = value(1);
  const allResources = Array.isArray(resourceResult?.resources) ? resourceResult.resources : [];
  const resources = allResources.slice(0, 5);
  resources.forEach(resource => resourceList.appendChild(resourceItem(resource)));
  if (!resources.length) {
    const empty = document.createElement("p");
    empty.textContent = error(1)
      ? "Recent resources could not be loaded."
      : "No approved resources have been shared yet.";
    resourceList.appendChild(empty);
  }

  const uploadsResult = value(2);
  const requestsResult = value(3);
  const reportsResult = value(4);
  const activities = [];
  (Array.isArray(uploadsResult?.resources) ? uploadsResult.resources : []).forEach(resource => activities.push({
    date: resource.created_at,
    text: `You uploaded ${resource.title}`,
    kind: { icon: "upload", color: "green" }
  }));
  (Array.isArray(requestsResult?.requests) ? requestsResult.requests : []).forEach(request => activities.push({
    date: request.created_at,
    text: `You requested ${request.title}`,
    kind: { icon: "book-open", color: "purple" }
  }));
  (Array.isArray(reportsResult?.reports) ? reportsResult.reports : []).forEach(report => activities.push({
    date: report.created_at,
    text: `You reported ${report.title}`,
    kind: { icon: "flag", color: "red" }
  }));
  activities.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5).forEach(activity => {
    activitySection.appendChild(activityItem(activity.text, activity.date, activity.kind));
  });
  if (!activities.length) {
    const empty = document.createElement("p");
    empty.textContent = [2, 3, 4].some(index => error(index))
      ? "Recent activity could not be fully loaded."
      : "Your recent activity will appear here.";
    activitySection.appendChild(empty);
  }

  const categories = [...new Set(allResources.map(item => item.category).filter(Boolean))].sort();
  categorySelect.replaceChildren(new Option("All", "All"), ...categories.map(value => new Option(value, value)));
  if (window.lucide) lucide.createIcons();
}

function filterDashboardResources() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedCategory = categorySelect.value;
  resourceList.querySelectorAll(".resource-item").forEach(item => {
    const matchesText = item.textContent.toLowerCase().includes(query);
    const matchesCategory = selectedCategory === "All" ||
      item.querySelectorAll(".resource-tags span")[2]?.textContent === selectedCategory;
    item.hidden = !matchesText || !matchesCategory;
  });
}

searchButton.addEventListener("click", filterDashboardResources);
searchInput.addEventListener("keydown", event => {
  if (event.key === "Enter") filterDashboardResources();
});
categorySelect.addEventListener("change", filterDashboardResources);
loadDashboard();
