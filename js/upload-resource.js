const uploadForm = document.querySelector(".upload-left form");
const resourceFile = document.getElementById("resourceFile");
const categorySelect = document.getElementById("category");

async function loadResourceCategories() {
  try {
    const response = await fetch("/api/resources/categories", { credentials: "same-origin" });
    if (!response.ok) throw new Error("Unable to load categories.");
    const result = await response.json();
    categorySelect.innerHTML = '<option value="">Select category</option>';
    result.categories.forEach(category => {
      const option = document.createElement("option");
      option.value = category.id;
      option.textContent = category.name;
      categorySelect.appendChild(option);
    });
  } catch (error) {
    console.error(error);
  }
}

if (categorySelect) loadResourceCategories();

if (uploadForm) {
  uploadForm.addEventListener("submit", async event => {
    event.preventDefault();
    const file = resourceFile.files[0];
    const title = document.getElementById("title").value.trim();
    const categoryId = categorySelect.value;
    const department = document.getElementById("department").value;
    const course = document.getElementById("course").value;
    const semester = document.getElementById("semester").value;
    const description = document.getElementById("description").value.trim();

    if (!title || !categoryId || !department || !semester || !file) {
      alert("Please complete all required fields and select a file.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      alert("File size must not exceed 15 MB.");
      return;
    }

    const data = new FormData();
    data.append("title", title);
    data.append("category_id", categoryId);
    data.append("department", department);
    data.append("course", course);
    data.append("semester", semester);
    data.append("description", description);
    data.append("resourceFile", file);

    const button = uploadForm.querySelector('button[type="submit"]');
    const original = button.innerHTML;
    button.disabled = true;
    button.textContent = "Uploading...";

    try {
      const response = await fetch("/api/resources", {
        method: "POST",
        credentials: "same-origin",
        body: data
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Upload failed.");
      alert(result.message);
      uploadForm.reset();
    } catch (error) {
      alert(error.message);
    } finally {
      button.disabled = false;
      button.innerHTML = original;
    }
  });
}