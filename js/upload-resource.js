const uploadForm = document.querySelector(".upload-left form");
const resourceFile = document.getElementById("resourceFile");
const coverImage = document.getElementById("coverImage");
const categorySelect = document.getElementById("category");
const coverPreview = document.querySelector(".cover-preview");
let coverPreviewUrl = null;

function clearCoverPreview(resetInput) {
  if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
  coverPreviewUrl = null;
  coverPreview?.querySelector("img")?.remove();
  coverPreview?.classList.remove("has-photo");
  if (resetInput && coverImage) coverImage.value = "";
}

if (coverImage && coverPreview) {
  coverImage.addEventListener("change", () => {
    clearCoverPreview(false);

    const file = coverImage.files[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      coverImage.value = "";
      showMessage("Choose a JPG, PNG or WebP cover photo smaller than 2 MB.");
      return;
    }

    coverPreviewUrl = URL.createObjectURL(file);
    const image = document.createElement("img");
    image.src = coverPreviewUrl;
    image.alt = "Selected resource cover photo";
    image.addEventListener("error", () => {
      clearCoverPreview(true);
      showMessage("The selected cover photo could not be previewed. Choose a valid image.");
    }, { once: true });
    coverPreview.prepend(image);
    coverPreview.classList.add("has-photo");
  });
}

async function loadResourceCategories() {
  try {
    const result = await apiFetch("/api/resources/categories");
    categorySelect.innerHTML = '<option value="">Select category</option>';
    result.categories.forEach(category => {
      const option = document.createElement("option");
      option.value = category.id;
      option.textContent = category.name;
      categorySelect.appendChild(option);
    });
  } catch (error) {
    categorySelect.disabled = true;
    showMessage(error.message);
  }
}

if (categorySelect) loadResourceCategories();

if (uploadForm) {
  uploadForm.addEventListener("reset", () => clearCoverPreview(true));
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
    if (coverImage.files[0]?.size > 2 * 1024 * 1024) {
      alert("Cover photos must be smaller than 2 MB.");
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
    if (coverImage.files[0]) data.append("coverImage", coverImage.files[0]);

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
      clearCoverPreview(true);
    } catch (error) {
      alert(error.message);
    } finally {
      button.disabled = false;
      button.innerHTML = original;
    }
  });
}