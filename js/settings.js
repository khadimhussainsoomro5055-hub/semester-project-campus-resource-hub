const fullName = document.getElementById("full-name");
const email = document.getElementById("email");
const department = document.getElementById("department");
const semester = document.getElementById("semester");
const phone = document.getElementById("phone");
const campus = document.getElementById("campus");
const bio = document.getElementById("bio");
const editButton = document.querySelector(".edit-profile-button");
const saveButton = document.querySelector(".save-changes-button");
const profilePhoto = document.getElementById("profile-photo");
const profileAvatar = document.querySelector(".large-profile-avatar");
const currentPassword = document.getElementById("current-password");
const newPassword = document.getElementById("new-password");
const confirmPassword = document.getElementById("confirm-password");
const updatePasswordButton = document.querySelector(".update-password-button");
const logoutButton = document.getElementById("logout");
let loggedInUser = null;
let preferences = { notifications: [], privacy: [] };

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  try {
    const result = await apiFetch("/api/auth/logout", { method: "POST" });
    window.location.assign(result.redirect || "/landing-page.html");
  } catch (error) {
    showMessage(error.message);
    logoutButton.disabled = false;
  }
});

function setProfileEditing(editable) {
  fullName.disabled = !editable;
  semester.disabled = !editable;
  phone.disabled = !editable;
  campus.disabled = !editable;
  bio.disabled = !editable;
  saveButton.disabled = !editable;
  editButton.style.display = editable ? "none" : "inline-flex";
}

async function loadProfile() {
  try {
    const result = await apiFetch("/api/users/profile");
    loggedInUser = result.user;
    fullName.value = loggedInUser.fullName || "";
    email.value = loggedInUser.email || "";
    department.value = loggedInUser.department || "";
    semester.value = loggedInUser.semester || "";
    phone.value = loggedInUser.phone || "";
    campus.value = loggedInUser.campus || "";
    bio.value = loggedInUser.bio || "";
    profileAvatar.textContent = loggedInUser.fullName.charAt(0).toUpperCase();
    if (loggedInUser.profilePhoto) {
      profileAvatar.style.backgroundImage = `url("/api/users/profile-photo?v=${Date.now()}")`;
      profileAvatar.style.backgroundSize = "cover";
      profileAvatar.style.backgroundPosition = "center";
      profileAvatar.textContent = "";
    }
    setProfileEditing(false);
  } catch (error) {
    showMessage(error.message);
    window.location.assign("/login.html");
  }
}

editButton.addEventListener("click", () => setProfileEditing(true));

saveButton.addEventListener("click", async () => {
  if (!fullName.value.trim()) {
    showMessage("Please enter your name.");
    return;
  }
  saveButton.disabled = true;
  try {
    const result = await apiFetch("/api/users/profile", {
      method: "PUT",
      body: {
        fullName: fullName.value.trim(),
        semester: semester.value,
        phone: phone.value.trim(),
        campus: campus.value.trim(),
        bio: bio.value.trim()
      }
    });
    loggedInUser.fullName = fullName.value.trim();
    loggedInUser.semester = semester.value;
    loggedInUser.phone = phone.value.trim();
    loggedInUser.campus = campus.value.trim();
    loggedInUser.bio = bio.value.trim();
    showMessage(result.message);
    setProfileEditing(false);
  } catch (error) {
    showMessage(error.message);
    saveButton.disabled = false;
  }
});

updatePasswordButton.addEventListener("click", async () => {
  if (!currentPassword.value || !newPassword.value || !confirmPassword.value) {
    showMessage("Please fill in all password fields.");
    return;
  }
  if (newPassword.value !== confirmPassword.value) {
    showMessage("New passwords do not match.");
    return;
  }
  if (currentPassword.value === newPassword.value) {
    showMessage("Please choose a different password.");
    return;
  }
  updatePasswordButton.disabled = true;
  try {
    const result = await apiFetch("/api/users/password", {
      method: "POST",
      body: { currentPassword: currentPassword.value, newPassword: newPassword.value }
    });
    currentPassword.value = "";
    newPassword.value = "";
    confirmPassword.value = "";
    showMessage(result.message);
  } catch (error) {
    showMessage(error.message);
  } finally {
    updatePasswordButton.disabled = false;
  }
});

document.querySelectorAll(".password-toggle").forEach(button => {
  button.addEventListener("click", () => {
    const input = button.parentElement.querySelector("input");
    input.type = input.type === "password" ? "text" : "password";
  });
});

profilePhoto.addEventListener("change", async () => {
  const file = profilePhoto.files[0];
  if (!file) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
    showMessage("Choose a JPG, PNG or WebP image smaller than 2 MB.");
    profilePhoto.value = "";
    return;
  }
  const formData = new FormData();
  formData.append("photo", file);
  try {
    await apiFetch("/api/users/profile-photo", { method: "POST", body: formData });
    profileAvatar.style.backgroundImage = `url("/api/users/profile-photo?v=${Date.now()}")`;
    profileAvatar.style.backgroundSize = "cover";
    profileAvatar.style.backgroundPosition = "center";
    profileAvatar.textContent = "";
  } catch (error) {
    showMessage(error.message);
  }
});

async function savePreferences() {
  preferences.notifications = Array.from(
    document.querySelectorAll(".notification-card .setting-option input"),
    input => input.checked
  );
  preferences.privacy = Array.from(
    document.querySelectorAll(".privacy-card .setting-option input"),
    input => input.checked
  );
  try {
    await apiFetch("/api/users/preferences", { method: "PUT", body: preferences });
  } catch (error) {
    showMessage(error.message);
  }
}

async function loadPreferences() {
  try {
    const result = await apiFetch("/api/users/preferences");
    preferences = result.preferences;
    document.querySelectorAll(".notification-card .setting-option input").forEach((input, index) => {
      input.checked = preferences.notifications[index] ?? input.checked;
    });
    document.querySelectorAll(".privacy-card .setting-option input").forEach((input, index) => {
      input.checked = preferences.privacy[index] ?? input.checked;
    });
  } catch (error) {
    showMessage(error.message);
  }
}

document.querySelectorAll(".notification-card .setting-option input, .privacy-card .setting-option input")
  .forEach(input => input.addEventListener("change", savePreferences));

Promise.all([loadProfile(), loadPreferences()]);
