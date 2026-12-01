
/* =========================================
   BIDFLOW - REPORTS PAGE
   Procurement reports and analytics
========================================= */

document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "bidflow_opportunities_v1";

  const periodFilter = document.getElementById("periodFilter");
  const searchInput = document.getElementById("reportSearch");
  const statusFilter = document.getElementById("reportStatusFilter");
  const tableBody = document.getElementById("reportTableBody");
  const exportButton = document.getElementById("exportReport");

  let monthlyChart = null;
  let statusChart = null;

  // One color per stage, in pipeline order (8 stages).
  const chartColors = [
    "#6488c8", // Identified
    "#9276c5", // Under Review
    "#a98fd6", // Go / No-Go
    "#e5a04f", // In Proposal
    "#43a681", // Submitted
    "#4e9bb7", // Tracking
    "#2f8f6b", // Awarded
    "#cf7777"  // Lost
  ];

  // -----------------------------------------
  // HELPERS
  // -----------------------------------------

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function getOpportunities() {
    return window.BidFlowStore.load();
  }

  function getTitle(item) {
    return item.title || item.name || item.opportunity || "Untitled opportunity";
  }

  function getAgency(item) {
    return item.agency || item.department || "Not specified";
  }

  function getSolicitation(item) {
    return item.solicitation || item.solicitationNumber ||
      item.solicitation_number || item.noticeId || item.id || "—";
  }

  function getStatus(item) {
    return item.status || "Identified";
  }

  function getDeadline(item) {
    return item.deadline || item.dueDate || item.due_date || "";
  }

  function getPublicationDate(item) {
    return item.publicationDate || item.publishedDate ||
      item.createdAt || item.dateCreated || item.created_at || "";
  }

  function getValue(item) {
    const raw = item.estimatedValue ?? item.value ??
      item.estimated_value ?? item.contractValue ?? 0;

    if (typeof raw === "number") {
      return raw;
    }

    const cleaned = String(raw).replace(/[^0-9,.-]/g, "").replace(/,/g, "");
    const parsed = Number(cleaned);

    return Number.isFinite(parsed) ? parsed : 0;
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0
    }).format(value || 0);
  }

  function formatDate(dateString) {
    if (!dateString) return "—";

    const date = new Date(`${dateString}T12:00:00`);

    if (Number.isNaN(date.getTime())) {
      return "—";
    }

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  function normalizeStatus(status) {
    return String(status).trim().toLowerCase().replace(/\s+/g, " ");
  }

  function getStatusClass(status) {
    const normalized = normalizeStatus(status);

    const classes = {
      "identified": "identified",
      "under review": "under-review",
      "go / no-go": "go-no-go",
      "in proposal": "in-proposal",
      "submitted": "submitted",
      "tracking": "tracking",
      "awarded": "awarded",
      "lost": "lost"
    };

    return classes[normalized] || "identified";
  }

  // Parse YYYY-MM-DD as a local date (avoids the UTC off-by-one-day shift).
  function parseDay(dateString) {
    return new Date(`${String(dateString).slice(0, 10)}T12:00:00`);
  }

  function getPeriodStart() {
    const period = periodFilter.value;

    if (period === "all") {
      return null;
    }

    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - Number(period));

    return start;
  }

  function isWithinPeriod(item, startDate) {
    if (!startDate) return true;

    const dateString = getPublicationDate(item);

    if (!dateString) return true;

    const date = parseDay(dateString);

    if (Number.isNaN(date.getTime())) return true;

    date.setHours(0, 0, 0, 0);

    return date >= startDate;
  }

  function getFilteredData() {
    const startDate = getPeriodStart();

    return getOpportunities().filter(item =>
      isWithinPeriod(item, startDate)
    );
  }

  // -----------------------------------------
  // METRICS
  // -----------------------------------------

  function updateMetrics(data) {
    const total = data.length;

    const totalValue = data.reduce((sum, item) =>
      sum + getValue(item), 0
    );

    const submitted = data.filter(item =>
      normalizeStatus(getStatus(item)) === "submitted"
    ).length;

    const awarded = data.filter(item =>
      normalizeStatus(getStatus(item)) === "awarded"
    ).length;

    const active = data.filter(item => {
      const status = normalizeStatus(getStatus(item));
      return !["awarded", "lost"].includes(status);
    }).length;

    const inProposal = data.filter(item =>
      normalizeStatus(getStatus(item)) === "in proposal"
    ).length;

    const lost = data.filter(item =>
      normalizeStatus(getStatus(item)) === "lost"
    ).length;

    const decided = awarded + lost;
    const winRate = decided > 0
      ? Math.round((awarded / decided) * 100)
      : 0;

    document.getElementById("reportTotal").textContent = total;
    document.getElementById("reportValue").textContent = formatCurrency(totalValue);
    document.getElementById("reportSubmitted").textContent = submitted;
    document.getElementById("reportWon").textContent = awarded;
    document.getElementById("winRate").textContent = `${winRate}% win rate`;

    document.getElementById("activeCount").textContent = active;
    document.getElementById("proposalCount").textContent = inProposal;
    document.getElementById("submittedCount").textContent = submitted;
    document.getElementById("lostCount").textContent = lost;
  }

  // -----------------------------------------
  // MONTHLY CHART
  // -----------------------------------------

  function getMonthlyData(data) {
    const labels = [];
    const counts = [];

    const months = periodFilter.value === "30" ? 2 :
      periodFilter.value === "90" ? 4 : 12;

    const now = new Date();

    for (let i = months - 1; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);

      labels.push(date.toLocaleDateString("en-US", {
        month: "short",
        year: "2-digit"
      }));

      counts.push(0);
    }

    const monthKeys = [];

    for (let i = months - 1; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      monthKeys.push(`${date.getFullYear()}-${date.getMonth()}`);
    }

    data.forEach(item => {
      const dateString = getPublicationDate(item);
      if (!dateString) return;

      const date = parseDay(dateString);
      if (Number.isNaN(date.getTime())) return;

      const key = `${date.getFullYear()}-${date.getMonth()}`;
      const index = monthKeys.indexOf(key);

      if (index !== -1) {
        counts[index]++;
      }
    });

    return { labels, counts };
  }

  function renderMonthlyChart(data) {
    const canvas = document.getElementById("monthlyChart");
    if (!canvas || typeof Chart === "undefined") return;

    const monthly = getMonthlyData(data);

    if (monthlyChart) {
      monthlyChart.destroy();
    }

    monthlyChart = new Chart(canvas, {
      type: "line",
      data: {
        labels: monthly.labels,
        datasets: [{
          label: "Opportunities",
          data: monthly.counts,
          borderColor: "#6488c8",
          backgroundColor: "rgba(100, 136, 200, 0.12)",
          fill: true,
          tension: 0.35,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: "#6488c8"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#263449",
            padding: 10,
            displayColors: false
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: "#98a2b3",
              font: { size: 10 }
            }
          },
          y: {
            beginAtZero: true,
            ticks: {
              precision: 0,
              color: "#98a2b3",
              font: { size: 10 }
            },
            grid: { color: "#edf0f4" }
          }
        }
      }
    });
  }

  // -----------------------------------------
  // STATUS CHART
  // -----------------------------------------

  function renderStatusChart(data) {
    const canvas = document.getElementById("reportStatusChart");
    if (!canvas || typeof Chart === "undefined") return;

    const statuses = [
      "Identified",
      "Under Review",
      "Go / No-Go",
      "In Proposal",
      "Submitted",
      "Tracking",
      "Awarded",
      "Lost"
    ];

    const counts = statuses.map(status =>
      data.filter(item =>
        normalizeStatus(getStatus(item)) === normalizeStatus(status)
      ).length
    );

    if (statusChart) {
      statusChart.destroy();
    }

    statusChart = new Chart(canvas, {
      type: "doughnut",
      data: {
        labels: statuses,
        datasets: [{
          data: counts,
          backgroundColor: chartColors,
          borderWidth: 0,
          hoverOffset: 5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "72%",
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#263449",
            padding: 10
          }
        }
      }
    });

    document.getElementById("statusSummary").innerHTML =
      statuses.map((status, index) => `
        <div class="status-summary-item">
          <span class="status-summary-dot" style="background:${chartColors[index]}"></span>
          <span>${escapeHTML(status)}</span>
          <strong>${counts[index]}</strong>
        </div>
      `).join("");
  }

  // -----------------------------------------
  // AGENCY RANKING
  // -----------------------------------------

  function renderAgencyRanking(data) {
    const container = document.getElementById("agencyRanking");

    const agencyCounts = {};

    data.forEach(item => {
      const agency = getAgency(item);
      agencyCounts[agency] = (agencyCounts[agency] || 0) + 1;
    });

    const ranking = Object.entries(agencyCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    if (!ranking.length) {
      container.innerHTML = `
        <div class="report-empty-state">No agency data available for this period.</div>
      `;
      return;
    }

    const max = ranking[0][1];

    container.innerHTML = ranking.map(([agency, count]) => {
      const percentage = Math.max(5, (count / max) * 100);

      return `
        <div class="agency-row">
          <span class="agency-name" title="${escapeHTML(agency)}">${escapeHTML(agency)}</span>
          <div class="agency-progress">
            <span style="width:${percentage}%"></span>
          </div>
          <strong class="agency-count">${count}</strong>
        </div>
      `;
    }).join("");
  }

  // -----------------------------------------
  // OPPORTUNITY TABLE
  // -----------------------------------------

  function renderTable() {
    const data = getFilteredData();
    const searchTerm = searchInput.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;

    const filtered = data.filter(item => {
      const searchable = [
        getTitle(item),
        getAgency(item),
        getSolicitation(item),
        getStatus(item)
      ].join(" ").toLowerCase();

      const matchesSearch = searchable.includes(searchTerm);

      const matchesStatus = selectedStatus === "all" ||
        normalizeStatus(getStatus(item)) === normalizeStatus(selectedStatus);

      return matchesSearch && matchesStatus;
    });

    if (!filtered.length) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="5" class="report-empty">
            No opportunities found. Try changing your filters.
          </td>
        </tr>
      `;
    } else {
      tableBody.innerHTML = filtered.map(item => {
        const status = getStatus(item);

        return `
          <tr>
            <td>
              <span class="report-opportunity-name">${escapeHTML(getTitle(item))}</span>
              <span class="report-opportunity-id">${escapeHTML(getSolicitation(item))}</span>
            </td>
            <td>${escapeHTML(getAgency(item))}</td>
            <td class="report-value">${formatCurrency(getValue(item))}</td>
            <td>
              <span class="report-status ${getStatusClass(status)}">
                ${escapeHTML(status)}
              </span>
            </td>
            <td>${formatDate(getDeadline(item))}</td>
          </tr>
        `;
      }).join("");
    }

    document.getElementById("reportResultsCount").textContent =
      `Showing ${filtered.length} of ${data.length} opportunities`;
  }

  // -----------------------------------------
  // CSV EXPORT
  // -----------------------------------------

  function exportCSV() {
    const data = getFilteredData();

    if (!data.length) {
      alert("There are no opportunities to export.");
      return;
    }

    const headers = [
      "Opportunity",
      "Solicitation",
      "Agency",
      "Estimated Value",
      "Status",
      "Publication Date",
      "Deadline"
    ];

    const rows = data.map(item => [
      getTitle(item),
      getSolicitation(item),
      getAgency(item),
      getValue(item),
      getStatus(item),
      getPublicationDate(item),
      getDeadline(item)
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(window.BidFlowStore.csvCell).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "bidflow-procurement-report.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  // -----------------------------------------
  // PAGE REFRESH
  // -----------------------------------------

  function updateReport() {
    const data = getFilteredData();

    updateMetrics(data);
    renderMonthlyChart(data);
    renderStatusChart(data);
    renderAgencyRanking(data);
    renderTable();
  }

  // -----------------------------------------
  // HEADER DATE
  // -----------------------------------------

  const dateLabel = document.getElementById("reportDateLabel");

  if (dateLabel) {
    dateLabel.textContent = new Date().toLocaleDateString("en-US", {
      month: "long",
      year: "numeric"
    });
  }

  // -----------------------------------------
  // MOBILE MENU
  // -----------------------------------------

  const mobileMenu = document.getElementById("mobileMenu");
  const sidebar = document.getElementById("sidebar");

  if (mobileMenu && sidebar) {
    mobileMenu.addEventListener("click", () => {
      sidebar.classList.toggle("open");
    });
  }

  // -----------------------------------------
  // EVENTS
  // -----------------------------------------

  periodFilter.addEventListener("change", updateReport);
  searchInput.addEventListener("input", renderTable);
  statusFilter.addEventListener("change", renderTable);
  exportButton.addEventListener("click", exportCSV);

  // Update when opportunities are changed in another BidFlow tab.
  window.addEventListener("storage", event => {
    if (event.key === STORAGE_KEY) {
      updateReport();
    }
  });

  // Initial render
  updateReport();
});