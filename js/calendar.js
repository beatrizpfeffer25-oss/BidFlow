
/* =========================================
   BIDFLOW - CALENDAR MODULE
   ========================================= */

const CALENDAR_STORAGE_KEY = "bidflow_calendar_events_v1";

const calendarDays = document.getElementById("calendarDays");
const eventModal = document.getElementById("eventModal");
const eventForm = document.getElementById("eventForm");

let events = [];
let displayedDate = new Date();
let selectedDate = null;

/* =========================================
   DATE HELPERS
   ========================================= */

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseLocalDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function getToday() {
  return formatLocalDate(new Date());
}

function formatMonth(date) {
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric"
  });
}

function formatShortDate(dateString) {
  return parseLocalDate(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric"
  });
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[character];
  });
}

function getEventClass(type) {
  return {
    "Deadline": "deadline",
    "Meeting": "meeting",
    "Follow-up": "follow-up",
    "Task": "task"
  }[type] || "task";
}

/* =========================================
   OPPORTUNITY DEADLINES (read-only, from the shared store)
   ========================================= */

function getOpportunityDeadlines() {
  return window.BidFlowStore.load()
    .filter(r => r && r.deadline && /^\d{4}-\d{2}-\d{2}$/.test(r.deadline) && !window.BidFlowStore.isClosed(r.status))
    .map(r => ({
      id: `OPP-${r.id}`,
      title: `Deadline: ${r.title}`,
      type: "Deadline",
      date: r.deadline,
      time: "",
      status: "Pending",
      opportunity: r.title,
      description: `${r.agency || ""} · ${r.status}`,
      fromOpportunity: true
    }));
}

// Manual calendar events plus deadlines coming from Opportunities.
function getAllEvents() {
  return [...events, ...getOpportunityDeadlines()];
}

function fillOpportunityOptions() {
  const list = document.getElementById("opportunityOptions");
  if (!list) return;
  list.innerHTML = window.BidFlowStore.load()
    .map(r => `<option value="${escapeHTML(r.title)}"></option>`).join("");
}

/* =========================================
   SAMPLE EVENTS
   ========================================= */

function generateSampleEvents() {
  const today = new Date();

  function offsetDate(days) {
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + days
    );

    return formatLocalDate(date);
  }

  return [
    {
      id: "EVT-001",
      title: "Proposal review meeting",
      type: "Task",
      date: offsetDate(2),
      time: "17:00",
      status: "Pending",
      opportunity: "Network Modernization",
      description: "Final review and submission of the proposal."
    },
    {
      id: "EVT-002",
      title: "Partner meeting",
      type: "Meeting",
      date: offsetDate(3),
      time: "10:00",
      status: "Pending",
      opportunity: "Cybersecurity Operations Support",
      description: "Discuss potential teaming arrangements."
    },
    {
      id: "EVT-003",
      title: "Follow up with agency",
      type: "Follow-up",
      date: offsetDate(5),
      time: "14:00",
      status: "Pending",
      opportunity: "Cloud Infrastructure Support",
      description: "Check the status of the agency response."
    },
    {
      id: "EVT-004",
      title: "Review solicitation documents",
      type: "Task",
      date: offsetDate(7),
      time: "09:00",
      status: "Pending",
      opportunity: "IT Support Services",
      description: "Review the RFP requirements and compliance matrix."
    },
    {
      id: "EVT-005",
      title: "Technical proposal draft due",
      type: "Task",
      date: offsetDate(10),
      time: "16:00",
      status: "Pending",
      opportunity: "Application Development Services",
      description: "Submit the technical proposal."
    },
    {
      id: "EVT-006",
      title: "Supplier qualification call",
      type: "Meeting",
      date: offsetDate(12),
      time: "11:00",
      status: "Pending",
      opportunity: "",
      description: "Review supplier capabilities and certifications."
    }
  ];
}

/* =========================================
   INITIALIZATION
   ========================================= */

function initializeCalendar() {
  const savedEvents = localStorage.getItem(CALENDAR_STORAGE_KEY);

  if (savedEvents !== null) {
    try {
      events = JSON.parse(savedEvents);

      if (!Array.isArray(events)) {
        events = [];
      }

      // Drop malformed entries (e.g. from an imported backup).
      events = events.filter(item =>
        item && typeof item === "object" &&
        item.id && /^\d{4}-\d{2}-\d{2}$/.test(String(item.date || ""))
      );
    } catch (error) {
      console.error("Error loading calendar events:", error);
      events = [];
    }
  } else {
    events = generateSampleEvents();
    saveEvents();
  }

  renderCalendar();
  renderUpcomingEvents();
  updateCalendarMetrics();
  setupCalendarEvents();
}

/* =========================================
   STORAGE
   ========================================= */

function saveEvents() {
  localStorage.setItem(
    CALENDAR_STORAGE_KEY,
    JSON.stringify(events)
  );
}

/* =========================================
   CALENDAR RENDERING
   ========================================= */

function renderCalendar() {
  const year = displayedDate.getFullYear();
  const month = displayedDate.getMonth();

  const monthTitle = formatMonth(displayedDate);

  document.getElementById("calendarMonthTitle").textContent = monthTitle;
  document.getElementById("topbarMonth").textContent = monthTitle;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const previousMonthDays = new Date(year, month, 0).getDate();

  const today = getToday();

  let html = "";

  // Always display six calendar rows.
  for (let index = 0; index < 42; index++) {

    let day;
    let cellDate;
    let isOtherMonth = false;

    if (index < firstDay) {

      day = previousMonthDays - firstDay + index + 1;

      const previousDate = new Date(year, month - 1, day);
      cellDate = formatLocalDate(previousDate);

      isOtherMonth = true;

    } else if (index >= firstDay + daysInMonth) {

      day = index - firstDay - daysInMonth + 1;

      const nextDate = new Date(year, month + 1, day);
      cellDate = formatLocalDate(nextDate);

      isOtherMonth = true;

    } else {

      day = index - firstDay + 1;

      const currentDate = new Date(year, month, day);
      cellDate = formatLocalDate(currentDate);
    }

    const dayEvents = getAllEvents()
      .filter(event => event.date === cellDate)
      .sort((a, b) => (a.time || "").localeCompare(b.time || ""));

    const classes = [
      "calendar-day",
      isOtherMonth ? "other-month" : "",
      cellDate === today ? "today" : "",
      cellDate === selectedDate ? "selected" : ""
    ].filter(Boolean).join(" ");

    const visibleEvents = dayEvents.slice(0, 3);

    const eventHTML = visibleEvents.map(event => `
      <button
        type="button"
        class="calendar-event ${getEventClass(event.type)}"
        data-action="edit"
        data-id="${escapeHTML(event.id)}"
        title="${escapeHTML(event.title)}"
      >
        ${escapeHTML(event.title)}
      </button>
    `).join("");

    const moreHTML = dayEvents.length > 3
      ? `<span class="more-events">+${dayEvents.length - 3} more</span>`
      : "";

    html += `
      <div
        class="${classes}"
        data-date="${cellDate}"
      >
        <div class="calendar-day-header">
          <span class="day-number">${day}</span>

          <button
            type="button"
            class="add-day-event"
            data-action="add"
            data-date="${cellDate}"
            title="Add event"
            aria-label="Add event on ${cellDate}"
          >+</button>
        </div>

        ${eventHTML}
        ${moreHTML}
      </div>
    `;
  }

  calendarDays.innerHTML = html;
}

/* =========================================
   UPCOMING EVENTS
   ========================================= */

function renderUpcomingEvents() {
  const today = getToday();

  const upcoming = getAllEvents()
    .filter(event =>
      event.date >= today &&
      event.status !== "Completed"
    )
    .sort((a, b) => {
      const dateComparison = a.date.localeCompare(b.date);

      if (dateComparison !== 0) return dateComparison;

      return (a.time || "").localeCompare(b.time || "");
    })
    .slice(0, 7);

  const container = document.getElementById("upcomingList");

  if (upcoming.length === 0) {
    container.innerHTML = `
      <div class="upcoming-empty">
        No upcoming events.<br>
        Add an event to start organizing your schedule.
      </div>
    `;

    return;
  }

  container.innerHTML = upcoming.map(event => {
    const date = parseLocalDate(event.date);

    const day = date.getDate();

    const month = date.toLocaleDateString("en-US", {
      month: "short"
    });

    return `
      <div class="upcoming-item">

        <div class="upcoming-date">
          <strong>${day}</strong>
          <span>${month}</span>
        </div>

        <div class="upcoming-content">

          <strong>${escapeHTML(event.title)}</strong>

          <p>
            ${event.time ? escapeHTML(event.time) + " · " : ""}
            ${escapeHTML(event.opportunity || event.description || "No additional details")}
          </p>

          <span class="upcoming-type ${getEventClass(event.type)}">
            ${escapeHTML(event.type)}
          </span>

          <button
            type="button"
            class="upcoming-edit"
            data-action="edit"
            data-id="${escapeHTML(event.id)}"
          >
            ${event.fromOpportunity ? "View opportunity" : "View / Edit"}
          </button>

        </div>

      </div>
    `;
  }).join("");
}

/* =========================================
   METRICS
   ========================================= */

function updateCalendarMetrics() {
  const today = getToday();

  const currentMonth = displayedDate.getMonth();
  const currentYear = displayedDate.getFullYear();

  const allEvents = getAllEvents();

  const upcoming = allEvents.filter(event =>
    event.date >= today &&
    event.status !== "Completed"
  );

  const monthly = allEvents.filter(event => {
    const date = parseLocalDate(event.date);

    return (
      date.getMonth() === currentMonth &&
      date.getFullYear() === currentYear
    );
  });

  const deadlines = upcoming.filter(event =>
    event.type === "Deadline"
  );

  document.getElementById("totalEvents").textContent =
    allEvents.length;

  document.getElementById("upcomingEvents").textContent =
    upcoming.length;

  document.getElementById("monthlyEvents").textContent =
    monthly.length;

  document.getElementById("deadlineEvents").textContent =
    deadlines.length;
}

/* =========================================
   OPEN EVENT MODAL
   ========================================= */

function openEventModal(event = null, date = null) {
  eventForm.reset();
  fillOpportunityOptions();

  const deleteButton = document.getElementById("deleteEventButton");

  if (deleteButton) {
    deleteButton.remove();
  }

  if (event) {

    document.getElementById("eventFormTitle").textContent =
      "Edit event";

    document.getElementById("eventFormEyebrow").textContent =
      "EDIT RECORD";

    eventForm.elements.eventId.value = event.id;
    eventForm.elements.title.value = event.title || "";
    eventForm.elements.type.value = event.type || "Task";
    eventForm.elements.date.value = event.date || "";
    eventForm.elements.time.value = event.time || "";
    eventForm.elements.status.value = event.status || "Pending";
    eventForm.elements.opportunity.value = event.opportunity || "";
    eventForm.elements.description.value = event.description || "";

    addDeleteButton(event.id);

  } else {

    document.getElementById("eventFormTitle").textContent =
      "Add event";

    document.getElementById("eventFormEyebrow").textContent =
      "NEW RECORD";

    eventForm.elements.eventId.value = "";
    eventForm.elements.type.value = "Deadline";
    eventForm.elements.status.value = "Pending";

    eventForm.elements.date.value =
      date || selectedDate || getToday();
  }

  eventModal.showModal();
}

function closeEventModal() {
  eventModal.close();
  eventForm.reset();
}

/* =========================================
   DELETE BUTTON IN MODAL
   ========================================= */

function addDeleteButton(eventId) {
  const actions = eventModal.querySelector(".dialog-actions");

  const button = document.createElement("button");

  button.type = "button";
  button.id = "deleteEventButton";
  button.className = "secondary-button";
  button.textContent = "Delete event";

  button.addEventListener("click", () => {
    deleteEvent(eventId);
  });

  actions.prepend(button);
}

/* =========================================
   CREATE / UPDATE EVENT
   ========================================= */

function handleEventSubmit(event) {
  event.preventDefault();

  const formData = new FormData(eventForm);

  const eventId = formData.get("eventId");

  const eventData = {
    title: formData.get("title").trim(),
    type: formData.get("type"),
    date: formData.get("date"),
    time: formData.get("time"),
    status: formData.get("status"),
    opportunity: formData.get("opportunity").trim(),
    description: formData.get("description").trim()
  };

  if (eventId) {

    events = events.map(item =>
      item.id === eventId
        ? { ...item, ...eventData }
        : item
    );

  } else {

    events.push({
      id: `EVT-${crypto.randomUUID()}`,
      ...eventData
    });
  }

  selectedDate = eventData.date;

  saveEvents();
  closeEventModal();
  refreshCalendar();
}

/* =========================================
   DELETE EVENT
   ========================================= */

function deleteEvent(id) {
  const event = events.find(item => item.id === id);

  if (!event) return;

  const confirmed = confirm(
    `Are you sure you want to delete "${event.title}"?`
  );

  if (!confirmed) return;

  events = events.filter(item => item.id !== id);

  saveEvents();
  closeEventModal();
  refreshCalendar();
}

/* =========================================
   REFRESH ALL CALENDAR COMPONENTS
   ========================================= */

function refreshCalendar() {
  renderCalendar();
  renderUpcomingEvents();
  updateCalendarMetrics();
}

/* =========================================
   CALENDAR NAVIGATION
   ========================================= */

function changeMonth(amount) {
  displayedDate = new Date(
    displayedDate.getFullYear(),
    displayedDate.getMonth() + amount,
    1
  );

  selectedDate = null;

  refreshCalendar();
}

function goToToday() {
  displayedDate = new Date();
  selectedDate = getToday();

  refreshCalendar();
}

/* =========================================
   CALENDAR CLICK ACTIONS
   ========================================= */

function handleCalendarClick(event) {

  const actionButton = event.target.closest("[data-action]");

  if (actionButton) {

    const action = actionButton.dataset.action;

    if (action === "add") {
      openEventModal(null, actionButton.dataset.date);
      return;
    }

    if (action === "edit") {
      if (String(actionButton.dataset.id).startsWith("OPP-")) {
        window.location.href = "opportunities.html";
        return;
      }

      const selectedEvent = events.find(
        item => item.id === actionButton.dataset.id
      );

      if (selectedEvent) {
        openEventModal(selectedEvent);
      }

      return;
    }
  }

  const dayCell = event.target.closest(".calendar-day");

  if (dayCell) {
    selectedDate = dayCell.dataset.date;

    refreshCalendar();
  }
}

/* =========================================
   MOBILE MENU
   ========================================= */

function setupMobileMenu() {
  const mobileMenu = document.getElementById("mobileMenu");
  const sidebar = document.getElementById("sidebar");

  if (!mobileMenu || !sidebar) return;

  mobileMenu.addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });
}

/* =========================================
   EVENT LISTENERS
   ========================================= */

function setupCalendarEvents() {

  document
    .getElementById("openCreateEvent")
    .addEventListener("click", () => {
      openEventModal();
    });

  document
    .getElementById("closeEventModal")
    .addEventListener("click", closeEventModal);

  document
    .getElementById("cancelEventModal")
    .addEventListener("click", closeEventModal);

  eventForm.addEventListener(
    "submit",
    handleEventSubmit
  );

  document
    .getElementById("previousMonth")
    .addEventListener("click", () => {
      changeMonth(-1);
    });

  document
    .getElementById("nextMonth")
    .addEventListener("click", () => {
      changeMonth(1);
    });

  document
    .getElementById("goToToday")
    .addEventListener("click", goToToday);

  calendarDays.addEventListener(
    "click",
    handleCalendarClick
  );

  document
    .getElementById("upcomingList")
    .addEventListener("click", handleCalendarClick);

  window.addEventListener("storage", storageEvent => {
    if (storageEvent.key === window.BidFlowStore.KEY) {
      refreshCalendar();
    }
  });

  setupMobileMenu();
}

/* =========================================
   START APPLICATION
   ========================================= */

initializeCalendar();
