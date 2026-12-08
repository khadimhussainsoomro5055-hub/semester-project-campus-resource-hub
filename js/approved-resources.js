
const resourcesGrid = document.querySelector(".resources-grid");

window.resourcesListPromise = (async function () {
    if (!resourcesGrid) return [];

    try {
        const result = await apiFetch("/api/resources");
        const resources = result.resources;

        resourcesGrid.replaceChildren();

        const coverNames = ["one",
            "two",
            "three",
            "four",
            "five",
            "six",
            "seven",
            "eight"
        ];

        resources.forEach(function (resource, index) {
            const card = document.createElement("article");
            card.className = "resource-card";

            card.dataset.id = resource.id;
            card.dataset.title = resource.title;
            card.dataset.category = resource.category;
            card.dataset.department = resource.department || "";
            card.dataset.semester = resource.semester || "";
            card.dataset.downloads = resource.download_count;
            card.dataset.createdAt = resource.created_at;

            const cover = document.createElement("div");

            const fallbackCoverClass = `cover-${coverNames[index % coverNames.length]}`;

            cover.className = `resource-cover ${fallbackCoverClass}`;

            if (resource.coverUrl) {
                cover.classList.add("has-photo");

                const coverImage = document.createElement("img");
                coverImage.className = "resource-cover-image";
                coverImage.src = resource.coverUrl;
                coverImage.alt = `${resource.title} cover`;

                coverImage.addEventListener("error", () => {
                    coverImage.remove();
                    cover.classList.remove("has-photo");
                }, { once: true });

                cover.appendChild(coverImage);
            }

            const titleOnCover = document.createElement("h2");
            titleOnCover.textContent = resource.course || resource.title;

            const bookmark = document.createElement("button");
            bookmark.type = "button";
            bookmark.className = "bookmark";
            bookmark.dataset.resourceId = resource.id;
            bookmark.setAttribute("aria-label", "Bookmark resource");
            bookmark.innerHTML = '<i data-lucide="bookmark"></i>';

            // File extension label
            const fileLabel = document.createElement("span");

            const fileName = String(resource.original_file_name || "");

            const extension = (
                fileName.includes(".")
                    ? fileName.split(".").pop()
                    : "FILE"
            ).toLowerCase();

            fileLabel.className = `file-label ${
                extension === "pdf"
                    ? "pdf"
                    : ["ppt", "pptx"].includes(extension)
                        ? "ppt"
                        : "doc"
            }`;

            fileLabel.textContent = extension.toUpperCase();

            cover.append(bookmark, titleOnCover, fileLabel);

            const info = document.createElement("div");
            info.className = "resource-info";

            const title = document.createElement("h3");
            title.textContent = resource.title;

            const tags = document.createElement("div");
            tags.className = "resource-tags";

            [
                resource.department || "—",
                resource.semester || "—",
                resource.category
            ].forEach(value => {
                const tag = document.createElement("span");
                tag.textContent = value;

                tags.appendChild(tag);
            });

            const meta = document.createElement("div");
            meta.className = "resource-meta";

            [
                resource.uploader,
                new Date(resource.created_at).toLocaleDateString()
            ].forEach(value => {
                const item = document.createElement("span");
                item.textContent = value || "";

                meta.appendChild(item);
            });

            const downloads = document.createElement("div");
            downloads.className = "download-info";
            downloads.textContent = `${resource.download_count} downloads`;

            const download = document.createElement("a");
            download.className = "download-button";
            download.href = `/api/resources/${resource.id}/download`;
            download.textContent = "Download";

            info.append(
                title,
                tags,
                meta,
                downloads,
                download
            );

            card.append(cover, info);

            resourcesGrid.appendChild(card);
        });

        if (window.lucide) {
            lucide.createIcons();
        }

        return resources;

    } catch (error) {
        resourcesGrid.replaceChildren();

        const message = document.createElement("p");
        message.className = "resources-load-error";
        message.textContent = error.message;

        resourcesGrid.appendChild(message);

        return [];
    }
})();
