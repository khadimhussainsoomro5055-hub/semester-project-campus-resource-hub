
// Show a message on the screen
function showMessage(message) {
    alert(message);
}

async function apiFetch(url, options) {
    const request = Object.assign({ credentials: "same-origin" }, options || {});
    request.headers = Object.assign({}, request.headers || {});
    if (request.body && typeof request.body !== "string" && !(request.body instanceof FormData)) {
        request.headers["Content-Type"] = "application/json";
        request.body = JSON.stringify(request.body);
    }

    const response = await fetch(url, request);
    const result = await response.json();
    if (!response.ok) {
        throw new Error(result.message || "The request could not be completed.");
    }
    return result;
}

// Notification button
let notificationButton = document.querySelector(".notification-button");

if (notificationButton) {
    const notificationCount = notificationButton.querySelector(".notification-count");
    let notifications = [];

    apiFetch("/api/users/notifications")
        .then(function(result) {
            notifications = result.notifications;
            const unread = notifications.filter(item => !item.is_read).length;
            if (notificationCount) {
                notificationCount.textContent = unread ? String(unread) : "";
                notificationCount.hidden = unread === 0;
            }
        })
        .catch(function(error) {
            console.error("Could not load notifications:", error.message);
        });

    notificationButton.addEventListener("click", function () {
        const dialog = document.createElement("dialog");
        const heading = document.createElement("h2");
        heading.textContent = "Notifications";
        dialog.appendChild(heading);

        if (!notifications.length) {
            const empty = document.createElement("p");
            empty.textContent = "You have no notifications.";
            dialog.appendChild(empty);
        }

        notifications.forEach(function(item) {
            const entry = document.createElement("button");
            entry.type = "button";
            entry.className = "notification-entry";
            entry.textContent = `${item.title}: ${item.message}`;
            entry.addEventListener("click", async function() {
                if (!item.is_read) {
                    try {
                        await apiFetch(`/api/users/notifications/${item.id}/read`, { method: "PATCH" });
                        item.is_read = 1;
                        const unread = notifications.filter(notification => !notification.is_read).length;
                        if (notificationCount) {
                            notificationCount.textContent = unread ? String(unread) : "";
                            notificationCount.hidden = unread === 0;
                        }
                        entry.classList.add("read");
                    } catch (error) {
                        showMessage(error.message);
                    }
                }
            });
            dialog.appendChild(entry);
        });

        const close = document.createElement("button");
        close.type = "button";
        close.textContent = "Close";
        close.addEventListener("click", () => dialog.close());
        dialog.appendChild(close);
        dialog.addEventListener("close", () => dialog.remove());
        document.body.appendChild(dialog);
        dialog.showModal();
    });
}

const profileInfo = document.querySelector(".profile-info");
if (profileInfo) {
    apiFetch("/api/users/profile")
        .then(function(result) {
            const user = result.user;
            const name = profileInfo.querySelector("h4");
            const subtitle = profileInfo.querySelector("p");
            const avatar = profileInfo.querySelector(".profile-avatar");
            if (name) name.textContent = user.fullName;
            if (subtitle) subtitle.textContent = user.program || user.department ||
                (user.role === "admin" ? "Administrator" : "Student");
            if (avatar) {
                avatar.textContent = user.fullName.charAt(0).toUpperCase();
                if (user.profilePhoto) {
                    avatar.style.backgroundImage =
                        `url("/api/users/profile-photo?v=${encodeURIComponent(user.profilePhoto)}")`;
                    avatar.style.backgroundSize = "cover";
                    avatar.style.backgroundPosition = "center";
                    avatar.textContent = "";
                }
            }
        })
        .catch(function(error) {
            console.error("Could not load profile identity:", error.message);
        });
}
