const borrowButton = document.querySelector(".primary-btn");
const params = new URLSearchParams(window.location.search);
const bookId = params.get("id");
const conditionLabels = { new: "New", like_new: "Like New", good: "Good", fair: "Fair" };

function setText(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value || "—";
}

async function loadBook() {
  if (!bookId) {
    showMessage("Select a book from the physical books page first.");
    window.location.assign("physical-books.html");
    return;
  }
  try {
    const [{ book }, { user }] = await Promise.all([
      apiFetch(`/api/books/${encodeURIComponent(bookId)}`),
      apiFetch("/api/users/profile")
    ]);

    document.querySelector(".book-cover strong").textContent = book.title;
    document.querySelector(".tag-row .tag.blue").textContent = book.department || "Department not provided";
    document.querySelector(".tag-row .tag:not(.blue)").textContent = book.semester || "Semester not provided";
    setText(".book-overview h2", book.title);
    setText(".book-subtitle", book.description);
    setText(".book-overview .status", book.availability === "available" ? "Available to Borrow" : "Currently Unavailable");
    setText(".condition", `${conditionLabels[book.condition_label] || book.condition_label} condition`);
    setText(".body-copy", book.description || "No description provided.");
    const facts = document.querySelectorAll(".facts strong");
    const values = [
      book.title,
      book.department || "—",
      book.semester || "—",
      conditionLabels[book.condition_label] || book.condition_label,
      new Date(book.created_at).toLocaleDateString(),
      book.pickup_location || "To be arranged"
    ];
    facts.forEach((element, index) => { element.textContent = values[index] || "—"; });
    const owner = document.querySelector(".owner");
    owner.querySelector(".owner-avatar").textContent = book.owner.split(/\s+/).map(part => part[0]).join("").slice(0, 2).toUpperCase();
    owner.querySelector("strong").textContent = book.owner;
    setText(".owner-location", book.pickup_location || "Sukkur IBA University");
    borrowButton.disabled = book.availability !== "available" || String(book.owner_id) === String(user.id);
    document.querySelector(".demo-note").textContent =
      String(book.owner_id) === String(user.id) ? "This is your book listing." : "Requests are sent to the book owner for approval.";
    borrowButton.addEventListener("click", async () => {
      borrowButton.disabled = true;
      try {
        const result = await apiFetch(`/api/books/${encodeURIComponent(book.id)}/requests`, {
          method: "POST",
          body: {}
        });
        showMessage(result.message);
        window.location.assign("my-requests.html");
      } catch (error) {
        showMessage(error.message);
        borrowButton.disabled = false;
      }
    });
  } catch (error) {
    showMessage(error.message);
    window.location.assign("physical-books.html");
  }
}

loadBook();
