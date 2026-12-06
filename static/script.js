
let latestAnalysis = null;

const requestBox = document.getElementById("projectRequest");
const charCount = document.getElementById("charCount");
const analyzeBtn = document.getElementById("analyzeBtn");
const message = document.getElementById("message");

requestBox.addEventListener("input", function () {
    charCount.textContent =
        `${requestBox.value.length} / 5000 characters`;
});

// Safely create evidence cards
function showEvidence(id, items) {
    const container = document.getElementById(id);
    container.replaceChildren();

    if (!items.length) {
        const empty = document.createElement("p");
        empty.textContent = "No items identified.";
        container.appendChild(empty);
        return;
    }

    items.forEach(item => {
        const card = document.createElement("div");
        card.className = "evidence-item";

        const title = document.createElement("h4");
        title.textContent = item.requirement;

        const evidence = document.createElement("p");
        evidence.className = "evidence-text";
        evidence.textContent = "Evidence: " + item.evidence;

        const reason = document.createElement("p");
        reason.className = "reason-text";
        reason.textContent = "Analysis: " + item.reason;

        card.append(title, evidence, reason);

        if (item.question) {
            const question = document.createElement("p");
            question.className = "question-text";
            question.textContent = "Ask client: " + item.question;
            card.appendChild(question);
        }

        container.appendChild(card);
    });
}

function showList(id, items) {
    const list = document.getElementById(id);

    list.value = (items || []).map(item =>
        typeof item === "string"
            ? item
            : item.requirement || item.task || ""
    ).join("\n");
}

function showChecklist(items) {
    const container = document.getElementById("checklist");
    container.replaceChildren();

    items.forEach(item => {
        const label = document.createElement("label");
        label.className = "checklist-item";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = item.completed;

        const text = document.createElement("input");
        text.type = "text";
        text.value = item.task;
        text.className = "editable-checklist-task";

        checkbox.addEventListener("change", () => {
            text.classList.toggle("completed-task", checkbox.checked);
        });

        label.append(checkbox, text);
        container.appendChild(label);
    });
}

analyzeBtn.addEventListener("click", async function () {

    const request = requestBox.value.trim();

    if (request.length < 20) {
        message.textContent =
            "Please enter at least 20 characters.";
        requestBox.focus();
        return;
    }

    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "Analysing...";
    message.textContent = "Preparing your project report...";

    try {

        const response = await fetch("/analyze", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                request: request
            })
        });

        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {

            throw new Error(
                "Server returned HTML instead of JSON. Check Render logs."
            );
        }

        const data = await response.json();
        latestAnalysis = data;


        if (!response.ok) {
            throw new Error(data.error || "Analysis failed.");
        }

        showEvidence("confirmedList", data.confirmed);
        showEvidence("unclearList", data.unclear);
        showEvidence("missingList", data.missing);

        showList("questionsList", data.questions);
        showList("scopeList", data.brief.scope);
        showList("pendingList", data.brief.pending);
        showList("deliverablesList", data.deliverables);

        document.getElementById("generatedBrief").value =
        data.brief.overview;

        showChecklist(data.checklist);

        document.getElementById("results").hidden = false;

        message.textContent =
            "Your project analysis is ready!";

        document.getElementById("results").scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {

        message.textContent = error.message;

    } finally {

        analyzeBtn.disabled = false;
        analyzeBtn.textContent = "✦ Analyse Request";

    }
});

function createProjectReport() {
    if (!latestAnalysis) {
        message.textContent = "Please analyse a project first.";
        return null;
    }

    const data = latestAnalysis;
    data.brief.overview =
      document.getElementById("generatedBrief").value;
    
    data.questions =
      document.getElementById("questionsList").value
      .split("\n").filter(x => x.trim());

    data.brief.scope =
      document.getElementById("scopeList").value
      .split("\n").filter(x => x.trim());

    data.brief.pending =
      document.getElementById("pendingList").value
      .split("\n").filter(x => x.trim());

    data.deliverables =
      document.getElementById("deliverablesList").value
      .split("\n").filter(x => x.trim());

    data.brief.overview =
    document.getElementById("generatedBrief").value;

    const section = (title, items) => `
        <h2>${title}</h2>
        <ul>
            ${(items || []).map(item =>
                `<li>${escapeHTML(item.requirement || item)}</li>`
            ).join("")}
        </ul>
    `;

    const checklist = [...document.querySelectorAll(
        "#checklist .checklist-item"
    )].map(label => {
        const checkbox = label.querySelector('input[type="checkbox"]');
        const text = label.querySelector('input[type="text"]');

        return `<li>${checkbox.checked ? "✓" : "□"} ${escapeHTML(text.value)}</li>`;
    }).join("");

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>BriefReady Project Report</title>

        <style>
            body {
                font-family: Arial, sans-serif;
                color: #20233a;
                margin: 40px;
                line-height: 1.6;
            }

            header {
                background: #5b42c3;
                color: white;
                padding: 25px;
                border-radius: 12px;
            }

            h1 { margin: 0; }

            h2 {
                color: #5b42c3;
                border-bottom: 2px solid #eee;
                padding-bottom: 6px;
                margin-top: 28px;
            }

            li { margin-bottom: 8px; }

            .overview {
                background: #f5f3ff;
                padding: 18px;
                border-radius: 8px;
            }

            footer {
                margin-top: 40px;
                text-align: center;
                color: #777;
                font-size: 12px;
            }

            @media print {
                body { margin: 15mm; }
                h2 { break-after: avoid; }
                li { break-inside: avoid; }
            }
        </style>
    </head>

    <body>
        <header>
            <h1>BriefReady</h1>
            <p>Professional Project Analysis Report</p>
        </header>

        <h2>Project Overview</h2>
        <div class="overview">
            ${escapeHTML(data.brief.overview)}
        </div>

        ${section("Confirmed Requirements", data.confirmed)}
        ${section("Unclear Requirements", data.unclear)}
        ${section("Missing Information", data.missing)}
        ${section("Client Clarification Questions", data.questions)}
        ${section("Project Scope", data.brief.scope)}
        ${section("Pending Clarifications", data.brief.pending)}
        ${section("Suggested Next Steps", data.deliverables)}

        <h2>Project Checklist</h2>
        <ul>${checklist}</ul>

        <footer>
            Generated by BriefReady | Clear Projects Start Here
        </footer>
    </body>
    </html>`;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
} 


document.getElementById("copyReport").addEventListener("click", async () => {

    const report = createProjectReport();
    if (!report) return;

    try {
        await navigator.clipboard.writeText(report);
        message.textContent = "Project report copied successfully!";
    } catch (error) {
        message.textContent = "Copy failed. Please use Download Report.";
    }
});

document.getElementById("downloadReport").addEventListener("click", async () => {
    if (!latestAnalysis) {
        message.textContent = "Analyse a project first.";
        return;
    }

    try {
        const response = await fetch("/download-pdf", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(latestAnalysis)
        });

        if (!response.ok) {
            throw new Error("PDF generation failed");
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = "BriefReady-Project-Report.pdf";
        link.click();

        URL.revokeObjectURL(url);
        message.textContent = "PDF downloaded successfully!";
    } catch (error) {
        console.error(error);
        message.textContent = error.message;
    }
});

document.getElementById("printReport").addEventListener("click", () => {
    const report = createProjectReport();
    if (!report) return;

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        message.textContent = "Allow popups first.";
        return;
    }

    printWindow.document.open();
    printWindow.document.write(report);
    printWindow.document.close();

    printWindow.onload = () => {
        printWindow.focus();
        printWindow.print();
    };
});
document.getElementById("saveBrief").addEventListener("click", () => {

    if (!latestAnalysis) {
        message.textContent = "Please analyse a project first.";
        return;
    }

    // Save edited overview
    latestAnalysis.brief.overview =
        document.getElementById("generatedBrief").value;

    // Save edited text sections
    latestAnalysis.questions =
        document.getElementById("questionsList").value
        .split("\n").filter(item => item.trim());

    latestAnalysis.brief.scope =
        document.getElementById("scopeList").value
        .split("\n").filter(item => item.trim());

    latestAnalysis.brief.pending =
        document.getElementById("pendingList").value
        .split("\n").filter(item => item.trim());

    latestAnalysis.deliverables =
        document.getElementById("deliverablesList").value
        .split("\n").filter(item => item.trim());

    // Save edited checklist
    latestAnalysis.checklist = [
        ...document.querySelectorAll("#checklist .checklist-item")
    ].map(label => {
        const checkbox = label.querySelector('input[type="checkbox"]');
        const taskInput = label.querySelector('input[type="text"]');

        return {
            task: taskInput.value,
            completed: checkbox.checked
        };
    });

    message.textContent = "✓ Changes saved successfully!";
});
