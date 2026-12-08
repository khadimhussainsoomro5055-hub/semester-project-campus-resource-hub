const requestsList = document.querySelector(".requests-list");
const searchInput = document.querySelector(".request-search input");
const requestTabs = document.querySelectorAll(".request-tab");
const summaryCards = document.querySelectorAll(".summary-info h3");
const totalRequestLabel = document.querySelector(".total-request-label");
let requests = [];
let currentFilter = "all";

const labels = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  cancelled: "Cancelled",
  returned: "Returned"
};
const classNames = {
  pending: "pending",
  accepted: "approved",
  rejected: "rejected",
  cancelled: "rejected",
  returned: "returned"
};

function renderRequests() {
  requestsList.replaceChildren();
  requests.forEach(request => {
    const card = document.createElement("article");
    card.className = "request-card";
    card.dataset.status = request.status;

    const book = document.createElement("div");
    book.className = "request-book";
    const info = document.createElement("div");
    info.className = "request-book-info";
    const title = document.createElement("h3");
    title.textContent = request.title;
    const type = document.createElement("span");
    type.className = "book-type";
    type.textContent = "Physical Book";
    info.append(title, type);
    book.appendChild(info);

    const owner = document.createElement("div");
    owner.className = "request-owner";
    const ownerLabel = document.createElement("span");
    ownerLabel.className = "detail-label";
    ownerLabel.textContent = request.is_owner ? "REQUESTER" : "BOOK OWNER";
    const ownerName = document.createElement("h4");
    ownerName.textContent = request.is_owner ? request.borrower : request.owner;
    owner.append(ownerLabel, ownerName);

    const date = document.createElement("div");
    date.className = "request-date";
    const dateLabel = document.createElement("span");
    dateLabel.className = "detail-label";
    dateLabel.textContent = "REQUEST DATE";
    const dateText = document.createElement("p");
    dateText.textContent = new Date(request.created_at).toLocaleDateString();
    date.append(dateLabel, dateText);

    const statusBox = document.createElement("div");
    statusBox.className = "request-status";
    const status = document.createElement("span");
    status.className = `status-badge ${classNames[request.status] || "pending"}-status`;
    status.textContent = labels[request.status] || request.status;
    statusBox.appendChild(status);

    const actions = document.createElement("div");
    actions.className = "request-actions";
    const addAction = (text, endpoint, body) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = text;
      button.addEventListener("click", async () => {
        button.disabled = true;
        try {
          const result = await apiFetch(endpoint, { method: "PATCH", body });
          showMessage(result.message);
          await loadRequests();
        } catch (error) {
          showMessage(error.message);
          button.disabled = false;
        }
      });
      actions.appendChild(button);
    };

    if (request.status === "pending" && request.is_owner) {
      addAction("Accept", `/api/books/requests/${request.id}/respond`, { status: "accepted" });
      addAction("Reject", `/api/books/requests/${request.id}/respond`, { status: "rejected" });
    } else if (request.status === "pending") {
      addAction("Cancel Request", `/api/books/requests/${request.id}/cancel`, {});
    } else if (request.status === "accepted" && request.is_owner) {
      addAction("Mark as Returned", `/api/books/requests/${request.id}/return`, {});
    }

    card.append(book, owner, date, statusBox, actions);
    requestsList.appendChild(card);
  });

  const counts = {
    all: requests.length,
    pending: requests.filter(item => item.status === "pending").length,
    accepted: requests.filter(item => item.status === "accepted").length,
    rejected: requests.filter(item => item.status === "rejected").length,
    cancelled: requests.filter(item => item.status === "cancelled").length,
    returned: requests.filter(item => item.status === "returned").length
  };
  [counts.all, counts.pending, counts.accepted, counts.returned].forEach((count, index) => {
    if (summaryCards[index]) summaryCards[index].textContent = count;
  });
  if (totalRequestLabel) totalRequestLabel.textContent = `${requests.length} Requests`;

  requestTabs.forEach(tab => {
    const status = tab.dataset.status || tab.textContent.trim().split(/\s+/)[0].toLowerCase();
    const count = tab.querySelector("span");
    if (count) count.textContent = counts[status] ?? 0;
  });
  filterRequests();
}

function filterRequests() {
  const query = searchInput.value.trim().toLowerCase();
  let visibleCount = 0;
  requestsList.querySelectorAll(".request-card").forEach(card => {
    const matchesText = card.textContent.toLowerCase().includes(query);
    const matchesStatus = currentFilter === "all" || card.dataset.status === currentFilter;
    card.hidden = !matchesText || !matchesStatus;
    if (!card.hidden) visibleCount++;
  });
  let emptyMessage = requestsList.querySelector(".requests-empty");
  if (!emptyMessage) {
    emptyMessage = document.createElement("p");
    emptyMessage.className = "requests-empty";
    emptyMessage.textContent = "No requests found.";
    requestsList.appendChild(emptyMessage);
  }
  emptyMessage.hidden = visibleCount > 0;
}

async function loadRequests() {
  try {
    const result = await apiFetch("/api/books/requests/mine");
    requests = result.requests;
    renderRequests();
  } catch (error) {
    requestsList.replaceChildren();
    const message = document.createElement("p");
    message.textContent = error.message;
    requestsList.appendChild(message);
  }
}

searchInput.addEventListener("input", filterRequests);
requestTabs.forEach(tab => tab.addEventListener("click", event => {
  event.preventDefault();
  currentFilter = tab.dataset.status || tab.textContent.trim().split(/\s+/)[0].toLowerCase();
  requestTabs.forEach(item => item.classList.toggle("active-tab", item === tab));
  filterRequests();
}));

loadRequests();
