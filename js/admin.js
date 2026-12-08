const sections = {
  Dashboard: {
    api: "resources",
    fields: ["title", "uploader", "category", "status"],
    actions: ["Approve", "Reject"]
  },
  "Manage Resources": {
    api: "resources",
    fields: ["title", "uploader", "category", "status"],
    actions: ["Approve", "Reject", "Delete"]
  },
  "Manage Students": {
    api: "students",
    fields: ["name", "email", "department", "semester", "status"],
    actions: []
  },
  "Physical Books": {
    api: "books",
    fields: ["title", "author", "owner", "status"],
    actions: ["Delete"]
  },
  "Book Requests": {
    api: "requests",
    fields: ["bookTitle", "requesterEmail", "status"],
    actions: []
  },
  Reports: {
    api: "reports",
    fields: ["title", "contentType", "reason", "reporter", "status"],
    actions: ["Resolve", "Dismiss"]
  },
  "Password Reset": {
    api: "passwordResets",
    fields: ["email", "date", "status"],
    actions: []
  },
  "Support Messages": {
    api: "support",
    fields: ["subject", "sender", "senderEmail", "message", "status"],
    actions: ["Resolve"]
  },
  Announcements: {
    api: "announcements",
    fields: ["title", "message", "status", "created_at"],
    actions: ["Delete"]
  }
};

const $ = id => document.getElementById(id);
let current = "Dashboard";
let records = [];

function element(tag, text, className = "") {
  const node = document.createElement(tag);
  node.textContent = text == null ? "" : String(text);
  node.className = className;
  return node;
}

async function loadStats() {
  const { stats } = await apiFetch("/api/admin/overview");
  $("stats").replaceChildren();
  [
    ["Registered Students", stats.students],
    ["Total Resources", stats.resources],
    ["Pending Approvals", stats.pendingResources],
    ["Open Reports", stats.openReports]
  ].forEach(([label, count]) => {
    const card = element("div", "", "admin-stat");
    card.append(element("span", label), element("strong", count));
    $("stats").appendChild(card);
  });
}

function view(record) {
  $("detailBody").replaceChildren();
  Object.entries(record).forEach(([key, value]) => {
    if (value && typeof value === "object") return;
    $("detailBody").append(element("dt", key), element("dd", value ?? ""));
  });
  $("details").showModal();
}

async function update(record, action) {
  if (!confirm(`${action} this record?`)) return;
  const endpointAction = action.toLowerCase();
  try {
    const result = await apiFetch(`/api/admin/${sections[current].api}/${record.id}`, {
      method: "PATCH",
      body: { action: endpointAction }
    });
    $("message").textContent = result.message;
    await render();
  } catch (error) {
    $("message").textContent = error.message;
  }
}

function actionButton(record, action) {
  if (["Approve", "Reject"].includes(action) && record.status !== "pending") return null;
  if (action === "Resolve" && record.status !== "pending" && record.status !== "open") return null;
  if (action === "Dismiss" && record.status !== "open") return null;
  if (action === "Delete" && record.status === "removed") return null;
  if (action === "Delete" && current === "Announcements" && record.status !== "active") return null;
  const button = element("button", action, ["Delete", "Reject", "Dismiss"].includes(action) ? "danger" : "");
  button.type = "button";
  button.addEventListener("click", () => update(record, action));
  return button;
}

function renderTable() {
  const section = sections[current];
  const fields = section.fields;
  const query = $("search").value.trim().toLowerCase();
  const selectedStatus = $("filter").value;
  $("heading").textContent = current === "Dashboard" ? "Admin Dashboard" : current;
  $("tableTitle").textContent = current === "Dashboard" ? "Pending Resource Approvals" : current;
  renderAnnouncementForm();

  const statuses = [...new Set(records.map(record => record.status || "not specified"))];
  $("filter").replaceChildren(new Option("All statuses", ""));
  statuses.forEach(status => $("filter").add(new Option(status, status)));
  if (statuses.includes(selectedStatus)) $("filter").value = selectedStatus;

  const heading = element("tr", "");
  [...fields, "Actions"].forEach(field => heading.appendChild(element("th", field.replace(/([A-Z])/g, " $1"))));
  $("thead").replaceChildren(heading);
  $("tbody").replaceChildren();

  let count = 0;
  records.forEach(record => {
    if (current === "Dashboard" && record.status !== "pending") return;
    if (selectedStatus && record.status !== selectedStatus) return;
    if (!fields.some(field => String(record[field] ?? "").toLowerCase().includes(query))) return;
    const row = element("tr", "");
    fields.forEach(field => row.appendChild(element("td", record[field] ?? "—")));
    const actions = element("td", "");
    const detailButton = element("button", "View");
    detailButton.type = "button";
    detailButton.addEventListener("click", () => view(record));
    actions.appendChild(detailButton);
    section.actions.forEach(action => {
      const button = actionButton(record, action);
      if (button) actions.appendChild(button);
    });
    row.appendChild(actions);
    $("tbody").appendChild(row);
    count++;
  });
  $("empty").hidden = count !== 0;
  $("count").textContent = `Showing ${count} records`;
  if (window.lucide) lucide.createIcons();
}

function renderAnnouncementForm() {
  const existing = document.querySelector("#announcementForm");
  if (current !== "Announcements") {
    if (existing) existing.remove();
    return;
  }
  if (existing) return;
  const form = document.createElement("form");
  form.id = "announcementForm";
  const title = document.createElement("input");
  title.name = "title";
  title.placeholder = "Announcement title";
  title.maxLength = 180;
  title.required = true;
  const message = document.createElement("textarea");
  message.name = "message";
  message.placeholder = "Announcement message";
  message.maxLength = 1000;
  message.required = true;
  const submit = element("button", "Publish");
  submit.type = "submit";
  form.append(title, message, submit);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    submit.disabled = true;
    try {
      const result = await apiFetch("/api/admin/announcements", {
        method: "POST",
        body: { title: title.value.trim(), message: message.value.trim() }
      });
      $("message").textContent = result.message;
      await render();
    } catch (error) {
      $("message").textContent = error.message;
      submit.disabled = false;
    }
  });
  document.querySelector(".admin-panel").insertBefore(form, document.querySelector(".table-wrap"));
}

async function render() {
  $("message").textContent = "";
  try {
    const section = sections[current];
    const result = await apiFetch(`/api/admin/${section.api}`);
    records = result.records;
    renderTable();
  } catch (error) {
    records = [];
    renderTable();
    $("message").textContent = error.message;
  }
}

Object.keys(sections).forEach(name => {
  const button = element("button", name, "menu-item");
  button.type = "button";
  button.addEventListener("click", () => {
    current = name;
    $("search").value = "";
    $("filter").value = "";
    document.querySelectorAll("#menu .menu-item").forEach(item => item.classList.toggle("active", item === button));
    render();
  });
  $("menu").appendChild(button);
});

$("search").addEventListener("input", renderTable);
$("filter").addEventListener("change", renderTable);
$("closeDetails").addEventListener("click", () => $("details").close());
$("logout").addEventListener("click", async () => {
  try {
    const result = await apiFetch("/api/auth/logout", { method: "POST" });
    window.location.assign(result.redirect);
  } catch (error) {
    showMessage(error.message);
  }
});

Promise.all([loadStats(), render()]).catch(error => {
  $("message").textContent = error.message;
});
