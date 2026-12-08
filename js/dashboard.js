(async function() {
    const user = await loadCurrentUser();
    if (!user) return;

    try {
        const data = await apiRequest("/api/system/dashboard");
        const welcome = document.querySelector(".welcome-text h1");
        if (welcome) welcome.textContent = "Welcome, " + user.fullName;

        const list = document.querySelector(".resource-list");
        if (list) {
            list.replaceChildren();
            for (const resource of data.recentResources) {
                const item = document.createElement("article");
                item.className = "resource-item";

                const title = document.createElement("h3");
                title.textContent = resource.title;

                const meta = document.createElement("p");
                meta.textContent = resource.status + " • " +
                    new Date(resource.created_at).toLocaleDateString();

                const link = document.createElement("a");
                link.textContent = "View my uploads";
                link.href = "/my-uploads.html";

                item.append(title, meta, link);
                list.append(item);
            }
            if (!data.recentResources.length) {
                list.textContent = "You have not uploaded any resources yet.";
            }
        }

        const activity = document.querySelector(".recent-activity");
        if (activity) {
            activity.replaceChildren();
            const entries = [
                ...data.recentRequests.map(request => ({
                    label: "Book request: " + request.title,
                    status: request.status,
                    date: request.created_at
                })),
                ...data.recentResources.map(resource => ({
                    label: "Resource uploaded: " + resource.title,
                    status: resource.status,
                    date: resource.created_at
                }))
            ];
            entries.sort((a, b) => new Date(b.date) - new Date(a.date));
            for (const entry of entries.slice(0, 8)) {
                const item = document.createElement("p");
                item.textContent = entry.label + " — " + entry.status + " (" +
                    new Date(entry.date).toLocaleDateString() + ")";
                activity.append(item);
            }
            if (!entries.length) {
                activity.textContent = "Your recent activity will appear here.";
            }
        }

        const searchInput = document.querySelector(".search-box input");
        const searchButton = document.querySelector(".search-button");
        const categorySelect = document.querySelector(".search-category");
        if (searchInput && searchButton && categorySelect) {
            const searchResources = () => {
                const query = searchInput.value.toLowerCase().trim();
                const category = categorySelect.value.toLowerCase();
                for (const item of document.querySelectorAll(".resource-list .resource-item")) {
                    const text = item.textContent.toLowerCase();
                    item.style.display = text.includes(query) &&
                        (category === "all" || text.includes(category)) ? "" : "none";
                }
            };
            searchButton.addEventListener("click", searchResources);
            searchInput.addEventListener("keydown", event => {
                if (event.key === "Enter") searchResources();
            });
            categorySelect.addEventListener("change", searchResources);
        }
    } catch (error) {
        console.error(error);
        alert(error.message);
    }
})();
