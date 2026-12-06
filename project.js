/* ==========================================================
   CRIMEWATCH
   Anonymous Crime Reporting Portal
   Local Storage Based Application
========================================================== */

"use strict";


/* ==========================================================
   01. APPLICATION CONFIGURATION
========================================================== */

const CONFIG = {

    MAX_FILES: 3,

    MAX_FILE_SIZE: 5 * 1024 * 1024,

    ALLOWED_TYPES: [
        "image/jpeg",
        "image/png",
        "application/pdf"
    ],

    STORAGE_KEY: "crimeWatchReports",

    CATEGORIES: [
        "Theft",
        "Cyber Crime",
        "Fraud",
        "Harassment",
        "Assault",
        "Vandalism",
        "Other"
    ],

    STATUSES: [
        "Pending",
        "Under Review",
        "Resolved",
        "Rejected"
    ],

    // Demonstration credentials only.
    // This is NOT secure authentication.
    ADMIN_USERNAME: "admin",
    ADMIN_PASSWORD: "admin123"

};


let token = sessionStorage.getItem("adminToken") || "";

let selectedReport = null;

let catChart = null;

let statusChart = null;

let categories = CONFIG.CATEGORIES;

let statuses = CONFIG.STATUSES;


/* ==========================================================
   02. DOM HELPER FUNCTIONS
========================================================== */

const getElement = (id) => document.getElementById(id);


function showElement(element) {

    if (!element) return;

    element.hidden = false;

    element.classList.remove("hidden");

}


function hideElement(element) {

    if (!element) return;

    element.hidden = true;

    element.classList.add("hidden");

}


function setText(element, value) {

    if (!element) return;

    element.textContent = value ?? "";

}


function showError(element, message) {

    setText(element, message || "");

}


function setButtonLoading(button, loading, normalText, loadingText) {

    if (!button) return;

    button.disabled = loading;

    button.textContent = loading ? loadingText : normalText;

}


/* ==========================================================
   03. LOCAL STORAGE FUNCTIONS
========================================================== */

// Get all saved reports

function getReports() {

    try {

        return JSON.parse(
            localStorage.getItem(CONFIG.STORAGE_KEY)
        ) || [];

    } catch (error) {

        console.error("Storage error:", error);

        return [];

    }

}


// Save reports

function saveReports(reports) {

    localStorage.setItem(
        CONFIG.STORAGE_KEY,
        JSON.stringify(reports)
    );

}


// Generate unique report ID

function generateReportId() {

    return "CW" +
        Date.now().toString().slice(-8) +
        Math.floor(Math.random() * 1000);

}


// Generate internal ID

function generateInternalId() {

    return "ID" + Date.now() + Math.random()
        .toString(36)
        .substring(2, 7);

}


/* ==========================================================
   04. ADMIN AUTHENTICATION
========================================================== */

function logout(redirect = true) {

    token = "";

    sessionStorage.removeItem("adminToken");

    selectedReport = null;

    hideElement(getElement("detail"));

    const logoutButton = getElement("logoutBtn");

    if (logoutButton) {

        logoutButton.hidden = true;

    }

    if (redirect) {

        showPage("home");

    }

}


/* ==========================================================
   05. PAGE NAVIGATION
========================================================== */

function showPage(pageName) {

    if (pageName === "admin" && !token) {

        pageName = "login";

    }

    document.querySelectorAll(".page").forEach((page) => {

        hideElement(page);

    });

    const targetPage = getElement(pageName);

    if (!targetPage) {

        console.error("Page not found:", pageName);

        return;

    }

    showElement(targetPage);

    const logoutButton = getElement("logoutBtn");

    if (logoutButton) {

        logoutButton.hidden = !token;

    }

    window.scrollTo({

        top: 0,

        behavior: "smooth"

    });

    if (pageName === "admin") {

        loadAdmin();

    }

    if (pageName === "report") {

        resetReportForm();

    }

}


/* ==========================================================
   06. DATE CONFIGURATION
========================================================== */

function getLocalDate() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, "0");

    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


function formatDate(dateValue) {

    if (!dateValue) {

        return "Not available";

    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {

        return "Not available";

    }

    return date.toLocaleDateString("en-IN", {

        day: "2-digit",

        month: "short",

        year: "numeric"

    });

}


/* ==========================================================
   07. LOAD APPLICATION METADATA
========================================================== */

function loadMetadata() {

    fillSelect(
        getElement("category"),
        categories,
        "Select a category"
    );

    fillSelect(
        getElement("fCategory"),
        categories,
        "All Categories"
    );

    fillSelect(
        getElement("dCategory"),
        categories,
        "Select a category"
    );

    fillSelect(
        getElement("fStatus"),
        statuses,
        "All Statuses"
    );

    fillSelect(
        getElement("dStatus"),
        statuses,
        "Select a status"
    );

}


function fillSelect(selectElement, items, placeholder) {

    if (!selectElement) return;

    selectElement.replaceChildren();

    const defaultOption = document.createElement("option");

    defaultOption.value = "";

    defaultOption.textContent = placeholder;

    selectElement.appendChild(defaultOption);

    items.forEach((item) => {

        const option = document.createElement("option");

        option.value = item;

        option.textContent = item;

        selectElement.appendChild(option);

    });

}


/* ==========================================================
   08. REPORT FORM RESET
========================================================== */

function resetReportForm() {

    const form = getElement("reportForm");

    if (form) {

        form.reset();

        showElement(form);

    }

    hideElement(getElement("reportDone"));

    showError(getElement("reportErr"), "");

    const copyButton = getElement("copyBtn");

    if (copyButton) {

        copyButton.textContent = "Copy Report ID";

    }

}


/* ==========================================================
   09. REPORT FORM VALIDATION
========================================================== */

function validateReport() {

    const category = getElement("category");

    const location = getElement("location");

    const date = getElement("incidentDate");

    const description = getElement("description");

    const evidence = getElement("evidence");

    if (!category || !location || !date || !description || !evidence) {

        return "Some report form fields are missing.";

    }

    const categoryValue = category.value.trim();

    const locationValue = location.value.trim();

    const dateValue = date.value;

    const descriptionValue = description.value.trim();

    const files = evidence.files;

    if (
        !categoryValue ||
        !locationValue ||
        !dateValue ||
        !descriptionValue
    ) {

        return "Please complete all required fields.";

    }

    if (!categories.includes(categoryValue)) {

        return "Please select a valid category.";

    }

    if (locationValue.length < 3) {

        return "Please enter a valid location.";

    }

    if (dateValue > getLocalDate()) {

        return "Incident date cannot be in the future.";

    }

    if (descriptionValue.length < 20) {

        return "Description must contain at least 20 characters.";

    }

    if (files.length > CONFIG.MAX_FILES) {

        return `Maximum ${CONFIG.MAX_FILES} files are allowed.`;

    }

    for (const file of files) {

        if (file.size > CONFIG.MAX_FILE_SIZE) {

            return `${file.name} exceeds the 5 MB limit.`;

        }

        if (!CONFIG.ALLOWED_TYPES.includes(file.type)) {

            return `${file.name} has an unsupported file type.`;

        }

    }

    return "";

}


/* ==========================================================
   10. SUBMIT INCIDENT REPORT
========================================================== */

function submitReport(event) {

    event.preventDefault();

    const errorElement = getElement("reportErr");

    const submitButton = getElement("submitBtn");

    showError(errorElement, "");

    const validationError = validateReport();

    if (validationError) {

        showError(errorElement, validationError);

        return;

    }

    setButtonLoading(
        submitButton,
        true,
        "Submit Report →",
        "Submitting..."
    );

    try {

        const report = {

            _id: generateInternalId(),

            reportId: generateReportId(),

            category: getElement("category").value,

            location: getElement("location").value.trim(),

            incidentDate: getElement("incidentDate").value,

            description: getElement("description").value.trim(),

            status: "Pending",

            isSpam: false,

            evidence: [],

            createdAt: new Date().toISOString(),

            updatedAt: new Date().toISOString()

        };

        // Save report in Local Storage

        const reports = getReports();

        reports.push(report);

        saveReports(reports);

        // Display generated Report ID

        setText(
            getElement("ridBox"),
            report.reportId
        );

        hideElement(getElement("reportForm"));

        showElement(getElement("reportDone"));

        console.log("Report saved:", report);

    } catch (error) {

        console.error(error);

        showError(
            errorElement,
            "Unable to save report. Please try again."
        );

    } finally {

        setButtonLoading(
            submitButton,
            false,
            "Submit Report →",
            "Submitting..."
        );

    }

}


/* ==========================================================
   11. COPY REPORT ID
========================================================== */

async function copyReportId() {

    const reportId = getElement("ridBox")?.textContent.trim();

    if (!reportId) return;

    const button = getElement("copyBtn");

    try {

        await navigator.clipboard.writeText(reportId);

        if (button) {

            button.textContent = "Copied!";

        }

    } catch (error) {

        console.error(error);

        showError(
            getElement("reportErr"),
            "Please copy the Report ID manually."
        );

    }

}


/* ==========================================================
   12. TRACK REPORT
========================================================== */

function trackReport(event) {

    event.preventDefault();

    const reportId = getElement("trackId")?.value.trim();

    const errorElement = getElement("trackErr");

    const resultElement = getElement("trackResult");

    showError(errorElement, "");

    hideElement(resultElement);

    if (!reportId) {

        showError(errorElement, "Please enter your Report ID.");

        return;

    }

    const reports = getReports();

    const report = reports.find((item) =>

        item.reportId.toLowerCase() === reportId.toLowerCase()

    );

    if (!report) {

        showError(
            errorElement,
            "No report found with this Report ID."
        );

        return;

    }

    renderTrackResult(report);

    showElement(resultElement);

}


/* ==========================================================
   13. DISPLAY TRACKING INFORMATION
========================================================== */

function renderTrackResult(report) {

    const info = getElement("trackInfo");

    const dates = getElement("trackDates");

    const badge = getElement("trackBadge");

    if (!info || !dates || !badge) return;

    info.replaceChildren();

    dates.replaceChildren();

    const details = [

        ["Report ID", report.reportId],

        ["Category", report.category],

        ["Status", report.status],

        ["Submitted On", formatDate(report.createdAt)],

        ["Last Updated", formatDate(report.updatedAt)]

    ];

    details.forEach(([label, value]) => {

        const item = document.createElement("div");

        item.className = "track-info-item";

        const heading = document.createElement("span");

        heading.textContent = label;

        const content = document.createElement("strong");

        content.textContent = value || "Not available";

        item.append(heading, content);

        info.appendChild(item);

    });

    setText(badge, report.status || "Unknown");

    badge.className = "badge";

    const statusClass = String(report.status || "")
        .replace(/[^a-zA-Z0-9]/g, "");

    if (statusClass) {

        badge.classList.add(statusClass);

    }

    const statusText = document.createElement("p");

    statusText.textContent =
        `Current report status: ${report.status}`;

    dates.appendChild(statusText);

}


/* ==========================================================
   14. ADMIN LOGIN
========================================================== */

function adminLogin(event) {

    event.preventDefault();

    const username = getElement("user")?.value.trim();

    const password = getElement("pass")?.value;

    const errorElement = getElement("loginErr");

    const loginButton = getElement("loginForm")
        ?.querySelector('button[type="submit"]');

    showError(errorElement, "");

    if (!username || !password) {

        showError(
            errorElement,
            "Please enter your login details."
        );

        return;

    }

    setButtonLoading(
        loginButton,
        true,
        "Login to Dashboard",
        "Logging in..."
    );

    if (
        username === CONFIG.ADMIN_USERNAME &&
        password === CONFIG.ADMIN_PASSWORD
    ) {

        token = "demo-session";

        sessionStorage.setItem("adminToken", token);

        getElement("loginForm")?.reset();

        showPage("admin");

    } else {

        showError(
            errorElement,
            "Invalid username or password."
        );

    }

    setButtonLoading(
        loginButton,
        false,
        "Login to Dashboard",
        "Logging in..."
    );

}


/* ==========================================================
   15. LOAD ADMIN DASHBOARD
========================================================== */

function loadAdmin() {

    if (!token) {

        showPage("login");

        return;

    }

    const reports = getReports();

    const stats = {

        total: reports.length,

        spam: reports.filter(report => report.isSpam).length,

        duplicates: 0,

        byCategory: [],

        byStatus: []

    };

    categories.forEach((category) => {

        const count = reports.filter(report =>

            report.category === category

        ).length;

        stats.byCategory.push({

            _id: category,

            n: count

        });

    });

    statuses.forEach((status) => {

        const count = reports.filter(report =>

            report.status === status

        ).length;

        stats.byStatus.push({

            _id: status,

            n: count

        });

    });

    renderStatistics(stats);

    renderCharts(stats);

    loadReports();

}


/* ==========================================================
   16. ADMIN STATISTICS
========================================================== */

function renderStatistics(stats) {

    const container = getElement("statCards");

    if (!container) return;

    container.replaceChildren();

    const statistics = [

        {
            title: "Total Reports",
            value: stats.total,
            icon: "📋"
        },

        {
            title: "Spam Reports",
            value: stats.spam,
            icon: "⚠️"
        },

        {
            title: "Possible Duplicates",
            value: stats.duplicates,
            icon: "🔁"
        }

    ];

    statistics.forEach((item) => {

        const card = document.createElement("div");

        card.className = "card stat-card";

        const icon = document.createElement("div");

        icon.className = "stat-icon";

        icon.textContent = item.icon;

        const title = document.createElement("p");

        title.textContent = item.title;

        const value = document.createElement("h2");

        value.textContent = item.value;

        card.append(icon, title, value);

        container.appendChild(card);

    });

}


/* ==========================================================
   17. ADMIN CHARTS
========================================================== */

function renderCharts(stats) {

    if (typeof Chart === "undefined") {

        console.warn("Chart.js is not loaded.");

        return;

    }

    const categoryCanvas = getElement("catChart");

    const statusCanvas = getElement("statusChart");

    if (!categoryCanvas || !statusCanvas) return;

    if (catChart) {

        catChart.destroy();

    }

    if (statusChart) {

        statusChart.destroy();

    }

    catChart = new Chart(categoryCanvas, {

        type: "bar",

        data: {

            labels: stats.byCategory.map(item => item._id),

            datasets: [{

                label: "Number of Reports",

                data: stats.byCategory.map(item => item.n),

                backgroundColor: "#19a89b",

                borderRadius: 6

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: false
                }

            },

            scales: {

                y: {
                    beginAtZero: true
                }

            }

        }

    });


    statusChart = new Chart(statusCanvas, {

        type: "doughnut",

        data: {

            labels: stats.byStatus.map(item => item._id),

            datasets: [{

                data: stats.byStatus.map(item => item.n),

                backgroundColor: [

                    "#19a89b",
                    "#3979b8",
                    "#d69b32",
                    "#c94c4c"

                ],

                borderWidth: 2,

                borderColor: "#ffffff"

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    position: "bottom"
                }

            }

        }

    });

}


/* ==========================================================
   18. LOAD ADMIN REPORTS
========================================================== */

function loadReports() {

    let reports = getReports();

    const selectedStatus = getElement("fStatus")?.value || "";

    const selectedCategory = getElement("fCategory")?.value || "";

    const selectedFlag = getElement("fFlag")?.value || "";

    if (selectedStatus) {

        reports = reports.filter(report =>

            report.status === selectedStatus

        );

    }

    if (selectedCategory) {

        reports = reports.filter(report =>

            report.category === selectedCategory

        );

    }

    if (selectedFlag === "true") {

        reports = reports.filter(report => report.isSpam);

    }

    if (selectedFlag === "false") {

        reports = reports.filter(report => !report.isSpam);

    }

    renderReports(reports);

}


/* ==========================================================
   19. DISPLAY ADMIN REPORT TABLE
========================================================== */

function renderReports(reports) {

    const tableBody = getElement("rows");

    if (!tableBody) return;

    tableBody.replaceChildren();

    if (!reports.length) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 6;

        cell.textContent = "No reports found.";

        row.appendChild(cell);

        tableBody.appendChild(row);

        return;

    }

    reports.forEach((report) => {

        const row = document.createElement("tr");

        const values = [

            report.reportId,

            report.category,

            report.location,

            formatDate(report.incidentDate),

            report.status

        ];

        values.forEach((value) => {

            const cell = document.createElement("td");

            cell.textContent = value || "N/A";

            row.appendChild(cell);

        });

        const actionCell = document.createElement("td");

        const actionButton = document.createElement("button");

        actionButton.type = "button";

        actionButton.className = "btn";

        actionButton.textContent = "View";

        actionButton.addEventListener("click", () => {

            showDetail(report);

        });

        actionCell.appendChild(actionButton);

        row.appendChild(actionCell);

        tableBody.appendChild(row);

    });

}


/* ==========================================================
   20. REPORT FILTERS
========================================================== */

function filterReports() {

    loadReports();

}


/* ==========================================================
   21. DISPLAY REPORT DETAILS
========================================================== */

function showDetail(report) {

    selectedReport = report;

    const detail = getElement("detail");

    if (!detail) return;

    showElement(detail);

    setText(
        getElement("dId"),
        report.reportId
    );

    setText(

        getElement("dMeta"),

        `${report.category} | ${report.location} | ` +
        `${formatDate(report.incidentDate)}`

    );

    setText(

        getElement("dDesc"),

        report.description

    );

    const status = getElement("dStatus");

    const category = getElement("dCategory");

    const spam = getElement("dSpam");

    if (status) {

        status.value = report.status;

    }

    if (category) {

        category.value = report.category;

    }

    if (spam) {

        spam.value = String(Boolean(report.isSpam));

    }

    renderEvidence(report.evidence);

    detail.scrollIntoView({

        behavior: "smooth",

        block: "start"

    });

}


/* ==========================================================
   22. DISPLAY EVIDENCE FILES
========================================================== */

function renderEvidence(evidence) {

    const container = getElement("dFiles");

    if (!container) return;

    container.replaceChildren();

    const message = document.createElement("p");

    message.textContent =
        "Evidence files are not permanently stored in this demo.";

    container.appendChild(message);

}


/* ==========================================================
   23. UPDATE REPORT
========================================================== */

function updateReport() {

    if (!selectedReport) {

        alert("Please select a report first.");

        return;

    }

    const status = getElement("dStatus")?.value;

    const category = getElement("dCategory")?.value;

    const isSpam = getElement("dSpam")?.value === "true";

    if (!status || !category) {

        alert("Please select both status and category.");

        return;

    }

    const updateButton = getElement("updateReportBtn");

    setButtonLoading(
        updateButton,
        true,
        "Update Report",
        "Updating..."
    );

    const reports = getReports();

    const index = reports.findIndex(report =>

        report._id === selectedReport._id

    );

    if (index === -1) {

        alert("Report not found.");

        setButtonLoading(
            updateButton,
            false,
            "Update Report",
            "Updating..."
        );

        return;

    }

    reports[index].status = status;

    reports[index].category = category;

    reports[index].isSpam = isSpam;

    reports[index].updatedAt = new Date().toISOString();

    saveReports(reports);

    alert("Report updated successfully.");

    selectedReport = null;

    hideElement(getElement("detail"));

    loadAdmin();

    setButtonLoading(
        updateButton,
        false,
        "Update Report",
        "Updating..."
    );

}


/* ==========================================================
   24. INITIALIZE EVENT LISTENERS
========================================================== */

function initializeEventListeners() {

    // Navigation

    document.querySelectorAll("[data-go]").forEach((button) => {

        button.addEventListener("click", (event) => {

            event.preventDefault();

            showPage(button.dataset.go);

        });

    });


    // Logout

    getElement("logoutBtn")?.addEventListener("click", () => {

        logout();

    });


    // Report form

    getElement("reportForm")?.addEventListener(
        "submit",
        submitReport
    );


    // Copy Report ID

    getElement("copyBtn")?.addEventListener(
        "click",
        copyReportId
    );


    // Track Report

    getElement("trackForm")?.addEventListener(
        "submit",
        trackReport
    );


    // Admin Login

    getElement("loginForm")?.addEventListener(
        "submit",
        adminLogin
    );


    // Report Filters

    [
        "fStatus",
        "fCategory",
        "fFlag"

    ].forEach((id) => {

        getElement(id)?.addEventListener(
            "change",
            filterReports
        );

    });


    // Update Report

    getElement("updateReportBtn")?.addEventListener(
        "click",
        updateReport
    );

}


/* ==========================================================
   25. APPLICATION INITIALIZATION
========================================================== */

function initializeApplication() {

    console.log("CrimeWatch Local Storage Application Started.");

    initializeEventListeners();

    loadMetadata();

    const dateInput = getElement("incidentDate");

    if (dateInput) {

        dateInput.max = getLocalDate();

    }

    showPage("home");

}


/* ==========================================================
   26. START APPLICATION
========================================================== */

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        initializeApplication,

        { once: true }

    );

} else {

    initializeApplication();

}