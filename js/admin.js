// Check admin login

startAdmin();

function startAdmin() {

    const sections = {
        Dashboard: [
            "resources", "layout-dashboard",
            ["title", "uploader", "category", "status"],
            ["Approve", "Reject"]
        ],

        "Manage Resources": [
            "resources", "files",
            ["title", "uploader", "category", "status"],
            ["Approve", "Reject", "Delete"]
        ],

        "Manage Students": [
            "users", "users",
            ["name", "email", "department", "semester"],
            []
        ],

        "Physical Books": [
            "books", "book-open",
            ["title", "author", "owner", "status"],
            ["Delete"]
        ],

        "Book Requests": [
            "bookRequests", "clipboard-list",
            ["bookTitle", "requesterEmail", "status"],
            []
        ],

        Reports: [
            "reports", "flag",
            ["title", "reason", "reporter", "status"],
            ["Resolve", "Reject"]
        ],

        "Password Reset": [
            "passwordResetRequests", "key-round",
            ["email", "date", "status"],
            ["Approve", "Reject"]
        ],

        "Support Messages": [
            "supportMessages", "message-square",
            ["subject", "sender", "status"],
            ["Resolve"]
        ]
    };

    const $ = id => document.getElementById(id);

    let current = "Dashboard";

    function pending(record) {
        return /^pending/i.test(record.status || "");
    }

    function element(tag, text, className = "") {
        let node = document.createElement(tag);
        node.textContent = text;
        node.className = className;
        return node;
    }

    // Sidebar Menu

    for (let name in sections) {

        let button = element("button", "", "menu-item");

        button.innerHTML = `
            <span class="menu-icon">
                <i data-lucide="${sections[name][1]}"></i>
            </span>
            ${name}
        `;

        button.onclick = function () {
            current = name;
            $("search").value = "";
            $("filter").value = "";
            render();
        };

        $("menu").append(button);
    }

    // Dashboard Statistics

    function showStats() {

        $("stats").replaceChildren();

        if (current !== "Dashboard") return;

        let cards = [
            ["Registered Students", getData("users").filter(u => u.role !== "admin").length],
            ["Total Resources", getData("resources").length],
            ["Pending Approvals", getData("resources").filter(pending).length],
            ["Open Reports", getData("reports").filter(pending).length]
        ];

        for (let [label, count] of cards) {

            let card = element("div", "", "admin-stat");

            card.append(
                element("span", label),
                element("strong", count)
            );

            $("stats").append(card);
        }
    }

    // View Details

    function view(record) {

        $("detailBody").replaceChildren();

        for (let key in record) {

            if (/password|token|secret/i.test(key)) continue;
            if (typeof record[key] === "object") continue;

            $("detailBody").append(
                element("dt", key),
                element("dd", record[key] ?? "")
            );
        }

        $("details").showModal();
    }

    // Update Records

    function update(key, index, record, action) {

        let rows = getData(key);

        if (JSON.stringify(rows[index]) !== JSON.stringify(record)) {
            render();
            return alert("Record changed. Try again.");
        }

        if (!confirm(action + " this record?")) return;

        if (action === "Delete") {
            rows.splice(index, 1);
        } else if (action === "Approve") {
            rows[index].status = "Approved";
        } else if (action === "Reject") {
            rows[index].status = "Rejected";
        } else if (action === "Resolve") {
            rows[index].status = "Resolved";
        }

        saveData(key, rows);
        render();

        $("message").textContent = "Record updated.";
    }

    // Display Records

    function render() {

        let [key, icon, fields, actions] = sections[current];

        let rows = getData(key);

        $("heading").textContent = current === "Dashboard"
            ? "Admin Dashboard" : current;

        $("tableTitle").textContent = current === "Dashboard"
            ? "Pending Resource Approvals" : current;

        for (let button of $("menu").children) {
            button.classList.toggle(
                "active",
                button.textContent.trim() === current
            );
        }

        showStats();

        // Status Filter

        let selected = $("filter").value;

        $("filter").replaceChildren(
            new Option("All statuses", "")
        );

        let statuses = new Set(
            rows.map(r => r.status || "Not specified")
        );

        for (let status of statuses) {
            $("filter").add(new Option(status, status));
        }

        if ([...$("filter").options].some(o => o.value === selected)) {
            $("filter").value = selected;
        }

        // Table Headings

        let head = element("tr", "");

        for (let field of [...fields, "Actions"]) {
            head.append(
                element("th", field.replace(/([A-Z])/g, " $1"))
            );
        }

        $("thead").replaceChildren(head);
        $("tbody").replaceChildren();

        let count = 0;

        // Table Rows

        rows.forEach((record, index) => {

            if (current === "Dashboard" && !pending(record)) return;

            if (key === "users" && record.role === "admin") return;

            if ($("filter").value &&
                (record.status || "Not specified") !== $("filter").value) {
                return;
            }

            let query = $("search").value.toLowerCase();

            let match = fields.some(field =>
                String(record[field] || "").toLowerCase().includes(query)
            );

            if (!match) return;

            let row = element("tr", "");

            for (let field of fields) {
                row.append(element("td", record[field] ?? "—"));
            }

            let cell = element("td", "");

            let button = element("button", "View");

            button.onclick = () => view(record);

            cell.append(button);

            // Action Buttons

            for (let action of actions) {

                if (["Approve", "Reject"].includes(action) &&
                    !pending(record)) continue;

                if (action === "Resolve" &&
                    record.status === "Resolved") continue;

                let className = "";

                if (action === "Approve") {
                    className = "approve";
                } else if (action === "Delete" || action === "Reject") {
                    className = "danger";
                }

                let button = element("button", action, className);

                button.onclick = () => update(key, index, record, action);

                cell.append(button);
            }

            row.append(cell);
            $("tbody").append(row);

            count++;
        });

        $("empty").hidden = count !== 0;
        $("count").textContent = "Showing " + count + " records";

        if (window.lucide) {
            lucide.createIcons();
        }
    }

    // Event Listeners

    $("search").oninput = render;
    $("filter").onchange = render;

    $("closeDetails").onclick = function () {
        $("details").close();
    };

    $("logout").onclick = function () {
        localStorage.removeItem("loggedInUser");
        location.href = "login.html";
    };

    window.addEventListener("storage", render);

    render();
}