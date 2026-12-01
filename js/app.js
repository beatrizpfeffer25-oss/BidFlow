// BidFlow Dashboard
// Reads the shared opportunity records (js/store.js), so every number, chart and
// list on this page reflects what is saved in Opportunities and the Pipeline.
const store = window.BidFlowStore;
store.applyDefaultView();

const { STATUSES, isClosed, statusKey } = store;
let records = store.load();

// One color per pipeline stage (same order as STATUSES).
const STAGE_COLORS = ["#4d82ed", "#9278e8", "#a98fd6", "#f0a45d", "#43b78a", "#4e9bb7", "#2f8f6b", "#cf7777"];

const rows = document.getElementById("opportunityRows");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const resultsCount = document.getElementById("resultsCount");

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function money(value) {
  const amount = Number(value) || 0;
  if (amount >= 1000000) return "$" + (amount / 1000000).toFixed(2).replace(/\.00$/, "") + "M";
  return "$" + amount.toLocaleString("en-US");
}

// YYYY-MM-DD -> local Date (noon avoids timezone day shifts).
function parseDay(value) {
  const date = new Date(`${String(value || "").slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateLabel(value) {
  const date = parseDay(value);
  return date ? date.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "—";
}

function initialsOf(name) {
  return String(name || "?").replace(/^(U\.S\.|Department of the|Department of)\s+/i, "")
    .split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
}

function today() {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d;
}

function daysUntil(value) {
  const date = parseDay(value);
  return date ? Math.round((date - today()) / 86400000) : null;
}

/* ---------------- Metrics ---------------- */

function renderMetrics() {
  const sum = list => list.reduce((total, r) => total + (Number(r.value) || 0), 0);
  const open = records.filter(r => !isClosed(r.status));
  const submitted = records.filter(r => r.status === "Submitted");
  const won = records.filter(r => r.status === "Awarded");
  const lost = records.filter(r => r.status === "Lost");

  document.getElementById("totalMetric").textContent = records.length;
  document.getElementById("openMetric").textContent = open.length;
  document.getElementById("submittedMetric").textContent = submitted.length;
  document.getElementById("wonMetric").textContent = won.length;

  document.getElementById("totalFootA").textContent = money(sum(records));
  document.getElementById("openFootA").textContent = money(sum(open));
  document.getElementById("submittedFootA").textContent = money(sum(submitted));
  const decided = won.length + lost.length;
  document.getElementById("wonFootA").textContent = decided ? Math.round(won.length / decided * 100) + "%" : "—";
}

/* ---------------- Opportunities table ---------------- */

function renderOpportunities() {
  const term = searchInput.value.toLowerCase().trim();
  const status = statusFilter.value;
  const filtered = records.filter(item => {
    const text = `${item.title} ${item.solicitation} ${item.agency}`.toLowerCase();
    return text.includes(term) && (status === "all" || !status || item.status === status);
  });

  if (!filtered.length) {
    rows.innerHTML = '<tr><td colspan="5" class="empty-state">No opportunities match your search.</td></tr>';
  } else {
    rows.innerHTML = filtered.map(item => {
      const known = STATUSES.includes(item.status) ? item.status : "Identified";
      return `<tr>
        <td>${escapeHTML(item.title)}<br><span style="font-size:10px;color:#a0a9b6;font-weight:400">${escapeHTML(item.solicitation || "")}</span></td>
        <td><div class="agency-cell"><span class="agency-logo">${escapeHTML(initialsOf(item.agency))}</span>${escapeHTML(item.agency)}</div></td>
        <td>${escapeHTML(dateLabel(item.deadline))}</td>
        <td>${escapeHTML(money(item.value))}</td>
        <td><span class="status-pill status-${statusKey(known)}">${escapeHTML(item.status)}</span></td>
      </tr>`;
    }).join("");
  }
  resultsCount.textContent = `Showing ${filtered.length} of ${records.length} opportunities`;
}

/* ---------------- Charts ---------------- */

function monthlySeries(months) {
  const now = new Date();
  const labels = [], keys = [], counts = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    labels.push(d.toLocaleDateString("en-US", { month: "short" }));
    keys.push(`${d.getFullYear()}-${d.getMonth()}`);
    counts.push(0);
  }
  records.forEach(r => {
    const d = parseDay(r.published);
    if (!d) return;
    const index = keys.indexOf(`${d.getFullYear()}-${d.getMonth()}`);
    if (index !== -1) counts[index]++;
  });
  return { labels, counts };
}

const chartsAvailable = typeof Chart !== "undefined";
let opportunityChart = null;
let statusChart = null;

function buildCharts() {
  if (!chartsAvailable) return;

  const months = Number(document.getElementById("chartPeriod").value) || 6;
  const series = monthlySeries(months);
  opportunityChart = new Chart(document.getElementById("opportunityChart"), {
    type: "line",
    data: {
      labels: series.labels,
      datasets: [{
        label: "Opportunities",
        data: series.counts,
        borderColor: "#4c80ed",
        backgroundColor: "rgba(76,128,237,.10)",
        fill: true, tension: .38, borderWidth: 2,
        pointRadius: 3, pointHoverRadius: 5,
        pointBackgroundColor: "#fff", pointBorderColor: "#4c80ed", pointBorderWidth: 2
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { backgroundColor: "#1d3150", padding: 10, displayColors: false } },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { color: "#9aa4b2", font: { family: "DM Sans", size: 10 } } },
        y: { beginAtZero: true, border: { display: false }, grid: { color: "#edf0f4" }, ticks: { precision: 0, color: "#9aa4b2", font: { family: "DM Sans", size: 10 } } }
      }
    }
  });

  statusChart = new Chart(document.getElementById("statusChart"), {
    type: "doughnut",
    data: {
      labels: STATUSES,
      datasets: [{ data: statusCounts(), backgroundColor: STAGE_COLORS, borderWidth: 0, hoverOffset: 4 }]
    },
    options: { responsive: true, maintainAspectRatio: false, cutout: "76%", plugins: { legend: { display: false }, tooltip: { backgroundColor: "#1d3150", padding: 10 } } }
  });
}

function statusCounts() {
  return STATUSES.map(s => records.filter(r => r.status === s).length);
}

function renderCharts() {
  const counts = statusCounts();
  document.getElementById("donutTotal").textContent = records.length;
  document.getElementById("statusLegend").innerHTML = STATUSES.map((s, i) => `
    <div>
      <span class="legend-dot" style="background:${STAGE_COLORS[i]}"></span>
      ${escapeHTML(s)}
      <strong>${counts[i]}</strong>
    </div>`).join("");

  if (!chartsAvailable) return;
  const series = monthlySeries(Number(document.getElementById("chartPeriod").value) || 6);
  opportunityChart.data.labels = series.labels;
  opportunityChart.data.datasets[0].data = series.counts;
  opportunityChart.update();
  statusChart.data.datasets[0].data = counts;
  statusChart.update();
}

document.getElementById("chartPeriod").addEventListener("change", renderCharts);

/* ---------------- Upcoming deadlines ---------------- */

function renderDeadlines() {
  const upcoming = records
    .filter(r => !isClosed(r.status) && daysUntil(r.deadline) !== null && daysUntil(r.deadline) >= 0)
    .sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)))
    .slice(0, 4);

  const list = document.getElementById("deadlineList");
  if (!upcoming.length) {
    list.innerHTML = '<div class="empty-state">No upcoming deadlines.</div>';
    return;
  }
  list.innerHTML = upcoming.map(r => {
    const date = parseDay(r.deadline);
    const days = daysUntil(r.deadline);
    const tag = days === 0 ? "Today" : days === 1 ? "1 day" : `${days} days`;
    return `<div class="deadline-item">
      <div class="calendar-date">
        <span>${escapeHTML(date.toLocaleDateString("en-US", { month: "short" }).toUpperCase())}</span>
        <strong>${String(date.getDate()).padStart(2, "0")}</strong>
      </div>
      <div class="deadline-copy">
        <strong>${escapeHTML(r.title)}</strong>
        <span>${escapeHTML(r.agency)}</span>
        <small>${escapeHTML(r.status)}</small>
      </div>
      <span class="deadline-tag ${days <= 3 ? "urgent" : ""}">${tag}</span>
    </div>`;
  }).join("");
}

/* ---------------- Refresh ---------------- */

function refresh() {
  renderMetrics();
  renderOpportunities();
  renderCharts();
  renderDeadlines();
  const badge = document.querySelector('.main-nav a[href="opportunities.html"] .nav-count');
  if (badge) badge.textContent = records.length;
}

searchInput.addEventListener("input", renderOpportunities);
statusFilter.addEventListener("change", renderOpportunities);

// Keep the dashboard in sync when records change in another tab.
window.addEventListener("storage", event => {
  if (event.key === store.KEY) {
    records = store.load();
    refresh();
  }
});

/* ---------------- Add opportunity (saved to the shared store) ---------------- */

const dialog = document.getElementById("opportunityDialog");
document.getElementById("addOpportunity").addEventListener("click", () => dialog.showModal());
document.getElementById("cancelDialog").addEventListener("click", () => dialog.close());
document.getElementById("opportunityForm").addEventListener("submit", event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const value = Number(String(form.get("value") || "").replace(/[$,\s]/g, ""));
  if (!Number.isFinite(value) || value < 0) {
    alert("Enter a valid non-negative estimated value in USD.");
    return;
  }
  records = store.load();
  records.unshift({
    id: store.nextId(records),
    title: form.get("title").trim(),
    solicitation: "NEW-" + String(Date.now()).slice(-6),
    agency: form.get("agency").trim(),
    naics: "", psc: "",
    source: "Agency Portal",
    value,
    published: new Date().toISOString().slice(0, 10),
    deadline: form.get("deadline"),
    status: form.get("status"),
    priority: "Medium",
    notes: ""
  });
  if (!store.save(records)) alert("Could not save changes to this browser's storage.");
  refresh();
  event.currentTarget.reset();
  dialog.close();
});

/* ---------------- Mobile navigation ---------------- */

document.getElementById("mobileMenu").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});
document.addEventListener("click", event => {
  const sidebar = document.getElementById("sidebar");
  if (window.innerWidth <= 650 && sidebar.classList.contains("open") &&
      !sidebar.contains(event.target) && !event.target.closest("#mobileMenu")) {
    sidebar.classList.remove("open");
  }
});

buildCharts();
refresh();
