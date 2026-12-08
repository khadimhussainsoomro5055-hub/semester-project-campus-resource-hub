const search = document.querySelector(".physical-search-box input");
const filterSelects = document.querySelectorAll(".physical-filter-row select");
const departmentFilter = filterSelects[0];
const semesterFilter = filterSelects[1];
const conditionFilter = filterSelects[2];
const sortFilter = filterSelects[3];
const booksGrid = document.querySelector(".physical-books-grid");
const resultText = document.querySelector(".physical-results p");
let books = [];

sortFilter.replaceChildren(
  new Option("Newest First", "newest"),
  new Option("Oldest First", "oldest"),
  new Option("Title A-Z", "title")
);

const conditionLabels = {
  new: "New",
  like_new: "Like New",
  good: "Good",
  fair: "Fair"
};
const coverNames = ["one", "two", "three", "four", "five", "six", "seven", "eight"];

function renderBooks() {
  const query = search.value.trim().toLowerCase();
  const selectedDepartment = departmentFilter.value;
  const selectedSemester = semesterFilter.value;
  const selectedCondition = conditionFilter.value;
  const visible = books.filter(book =>
    (!query || `${book.title} ${book.author || ""} ${book.description || ""}`.toLowerCase().includes(query)) &&
    (!selectedDepartment || book.department === selectedDepartment) &&
    (!selectedSemester || book.semester === selectedSemester) &&
    (!selectedCondition || conditionLabels[book.condition_label] === selectedCondition)
  ).sort((a, b) => {
    if (sortFilter.value === "title") return a.title.localeCompare(b.title);
    const dateOrder = new Date(b.created_at) - new Date(a.created_at);
    return sortFilter.value === "oldest" ? -dateOrder : dateOrder;
  });

  booksGrid.replaceChildren();
  visible.forEach((book, index) => {
    const card = document.createElement("article");
    card.className = "physical-book-card";
    card.dataset.id = book.id;

    const main = document.createElement("div");
    main.className = "physical-book-main";
    const cover = document.createElement("div");
    cover.className = `physical-cover cover-${coverNames[index % coverNames.length]}`;
    const coverTitle = document.createElement("h2");
    coverTitle.textContent = book.title;
    cover.appendChild(coverTitle);

    const details = document.createElement("div");
    details.className = "physical-book-details";
    const title = document.createElement("h3");
    title.textContent = book.title;
    const tags = document.createElement("div");
    tags.className = "physical-tags";
    [book.department || "—", book.semester || "—"].forEach(value => {
      const tag = document.createElement("span");
      tag.textContent = value;
      tags.appendChild(tag);
    });
    const author = document.createElement("p");
    author.textContent = book.author ? `Author: ${book.author}` : `Owner: ${book.owner}`;
    const date = document.createElement("p");
    date.textContent = new Date(book.created_at).toLocaleDateString();
    const location = document.createElement("p");
    location.textContent = book.pickup_location || "Pickup location to be arranged";
    details.append(title, tags, author, date, location);
    main.append(cover, details);

    const condition = document.createElement("span");
    condition.className = `book-condition ${book.condition_label.replace("_", "-")}`;
    condition.textContent = conditionLabels[book.condition_label] || book.condition_label;
    const actions = document.createElement("div");
    actions.className = "physical-book-actions";
    const view = document.createElement("a");
    view.href = `book-details.html?id=${encodeURIComponent(book.id)}`;
    view.textContent = "View Details";
    const request = document.createElement("button");
    request.type = "button";
    request.className = "borrow-button";
    request.dataset.bookId = book.id;
    request.textContent = "Request to Borrow";
    actions.append(view, request);
    card.append(main, condition, actions);
    booksGrid.appendChild(card);
  });
  resultText.textContent = `Showing ${visible.length} books`;
  if (!visible.length) {
    const empty = document.createElement("p");
    empty.textContent = "No books are currently available.";
    booksGrid.appendChild(empty);
  }
}

function setFilterOptions(select, label, values) {
  select.replaceChildren(new Option(label, ""));
  [...new Set(values.filter(Boolean))].sort().forEach(value => select.add(new Option(value, value)));
}

async function loadBooks() {
  try {
    const result = await apiFetch("/api/books");
    books = result.books;
    setFilterOptions(departmentFilter, "All Departments", books.map(book => book.department));
    setFilterOptions(semesterFilter, "All Semesters", books.map(book => book.semester));
    setFilterOptions(conditionFilter, "All Conditions", books.map(book => conditionLabels[book.condition_label]));
    renderBooks();
  } catch (error) {
    booksGrid.replaceChildren();
    resultText.textContent = error.message;
  }
}

const listingButton = document.createElement("button");
listingButton.type = "button";
listingButton.className = "list-book-button";
listingButton.textContent = "List a Book";
document.querySelector(".physical-heading").appendChild(listingButton);

const dialog = document.createElement("dialog");
dialog.className = "book-listing-dialog";
const form = document.createElement("form");
form.className = "book-listing-form";
const heading = document.createElement("h2");
heading.textContent = "List a Physical Book";
form.appendChild(heading);

function field(labelText, name, type, required) {
  const label = document.createElement("label");
  label.textContent = labelText;
  let input;
  if (type === "select") {
    input = document.createElement("select");
    (name === "condition" ? [
      ["good", "Good"], ["new", "New"], ["like_new", "Like New"], ["fair", "Fair"]
    ] : [["", "Select an option"]]).forEach(([value, text]) => input.add(new Option(text, value)));
  } else if (type === "textarea") {
    input = document.createElement("textarea");
  } else {
    input = document.createElement("input");
    input.type = type;
  }
  input.name = name;
  input.required = Boolean(required);
  label.appendChild(input);
  form.appendChild(label);
  return input;
}

const titleField = field("Title", "title", "text", true);
const authorField = field("Author", "author", "text", false);
const conditionField = field("Condition", "condition", "select", true);
const departmentField = field("Department", "department", "text", false);
const semesterField = field("Semester", "semester", "text", false);
const locationField = field("Pickup Location", "pickupLocation", "text", false);
const descriptionField = field("Description", "description", "textarea", false);
const submitListing = document.createElement("button");
submitListing.type = "submit";
submitListing.textContent = "Publish Listing";
const closeDialog = document.createElement("button");
closeDialog.type = "button";
closeDialog.textContent = "Cancel";
closeDialog.addEventListener("click", () => dialog.close());
form.append(submitListing, closeDialog);
dialog.appendChild(form);
document.body.appendChild(dialog);

listingButton.addEventListener("click", async () => {
  try {
    const { user } = await apiFetch("/api/users/profile");
    departmentField.value = user.department || "";
    semesterField.value = user.semester || "";
    dialog.showModal();
  } catch (error) {
    showMessage(error.message);
  }
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  submitListing.disabled = true;
  try {
    const result = await apiFetch("/api/books", {
      method: "POST",
      body: {
        title: titleField.value.trim(),
        author: authorField.value.trim(),
        condition: conditionField.value,
        department: departmentField.value.trim(),
        semester: semesterField.value.trim(),
        pickupLocation: locationField.value.trim(),
        description: descriptionField.value.trim()
      }
    });
    showMessage(result.message);
    form.reset();
    dialog.close();
    await loadBooks();
  } catch (error) {
    showMessage(error.message);
  } finally {
    submitListing.disabled = false;
  }
});

booksGrid.addEventListener("click", async event => {
  const button = event.target.closest(".borrow-button");
  if (!button) return;
  button.disabled = true;
  try {
    const result = await apiFetch(`/api/books/${button.dataset.bookId}/requests`, {
      method: "POST",
      body: {}
    });
    showMessage(result.message);
  } catch (error) {
    showMessage(error.message);
  } finally {
    button.disabled = false;
  }
});

search.addEventListener("input", renderBooks);
filterSelects.forEach(select => select.addEventListener("change", renderBooks));
document.querySelector(".physical-view-buttons button").addEventListener("click", () => {
  booksGrid.style.gridTemplateColumns = "";
});
document.querySelectorAll(".physical-view-buttons button")[1].addEventListener("click", () => {
  booksGrid.style.gridTemplateColumns = "1fr";
});
loadBooks();
