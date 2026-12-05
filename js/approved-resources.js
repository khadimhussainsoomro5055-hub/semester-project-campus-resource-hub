const approvedGrid = document.querySelector(".resources-grid");

approvedGrid.replaceChildren();

let approvedResources = getData("resources");

for (let resource of approvedResources) {

    if (resource.status !== "Approved") continue;

    let card = document.createElement("article");

    card.className = "resource-card";

    card.innerHTML = `
        <div class="resource-cover cover-one">
            <h2></h2>
            <span class="file-label pdf"></span>
        </div>

        <div class="resource-info">

            <h3></h3>

            <div class="resource-tags">
                <span></span>
                <span></span>
                <span></span>
            </div>

            <div class="resource-meta">
                <span></span>
                <span></span>
            </div>

            <div class="download-info"></div>

        </div>
    `;

    card.querySelector("h2").textContent =
        resource.course || resource.title;

    card.querySelector("h3").textContent =
        resource.title;

    card.querySelector(".file-label").textContent =
        (resource.fileName || "").split(".").pop().toUpperCase() || "FILE";

    let tags = card.querySelectorAll(".resource-tags span");

    tags[0].textContent = resource.department;

    tags[1].textContent = /^semester/i.test(resource.semester)
        ? resource.semester
        : "Semester " + resource.semester;

    tags[2].textContent = resource.category;

    let meta = card.querySelectorAll(".resource-meta span");

    meta[0].textContent = resource.uploader;
    meta[1].textContent = resource.date;

    card.querySelector(".download-info").textContent =
        (resource.downloads || 0) + " downloads";

    approvedGrid.append(card);
}

window.addEventListener("storage", function (event) {
    if (event.key === "resources") {
        location.reload();
    }
});