// BidFlow Opportunities module
// Prototype storage: localStorage keeps sample changes in this browser only.
// In the next backend phase, this will be replaced with PHP + MySQL.

const {STATUSES, load, save, nextId, isClosed, statusKey, csvCell} = window.BidFlowStore;
let records = load();
const tbody = document.getElementById("opportunityBody");
const modal = document.getElementById("opportunityModal");
const form = document.getElementById("opportunityForm");
const search = document.getElementById("search");
const agencyFilter = document.getElementById("agencyFilter");
const statusFilter = document.getElementById("statusFilter");
const sourceFilter = document.getElementById("sourceFilter");

function persist() {
  if (!save(records)) alert("Could not save changes to this browser's storage.");
}
function money(value) {
  const amount = Number(value) || 0;
  if (amount >= 1000000) return "$" + (amount / 1000000).toFixed(2).replace(/\.00$/, "") + "M";
  return "$" + amount.toLocaleString("en-US");
}
function dateLabel(value) {
  if (!value) return "—";
  const date = new Date(value + "T12:00:00");
  return date.toLocaleDateString("en-US", {month:"short",day:"2-digit",year:"numeric"});
}
function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));
}
function statusClass(status) {
  return "status-" + statusKey(STATUSES.includes(status) ? status : "Identified");
}
function populateAgencyFilter() {
  const selected = agencyFilter.value;
  const agencies = [...new Set(records.map(r => r.agency))].sort();
  agencyFilter.innerHTML = '<option value="">All agencies</option>' + agencies.map(a => `<option value="${safe(a)}">${safe(a)}</option>`).join("");
  agencyFilter.value = agencies.includes(selected) ? selected : "";
}
function render() {
  populateAgencyFilter();
  const term = search.value.toLowerCase().trim();
  const filtered = records.filter(r => {
    const searchable = [r.title,r.solicitation,r.agency,r.naics,r.psc,r.source].join(" ").toLowerCase();
    return searchable.includes(term)
      && (!agencyFilter.value || r.agency === agencyFilter.value)
      && (!statusFilter.value || r.status === statusFilter.value)
      && (!sourceFilter.value || r.source === sourceFilter.value);
  });
  tbody.innerHTML = "";
  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-row">No opportunities found. Try changing your search or filters.</td></tr>';
  } else {
    filtered.forEach(r => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><div class="opp-title">${safe(r.title)}</div><div class="opp-sub">${safe(r.solicitation)}</div></td>
        <td>${safe(r.agency)}</td>
        <td>${safe(r.naics || "—")}<div class="opp-sub">${safe(r.psc || "—")}</div></td>
        <td><span class="source-label">${safe(r.source)}</span></td>
        <td>${dateLabel(r.deadline)}</td>
        <td>${money(r.value)}</td>
        <td><span class="status-pill ${statusClass(r.status)}">${safe(r.status)}</span><div class="opp-sub priority ${safe(r.priority)}">${safe(r.priority)} priority</div></td>
        <td><div class="action-wrap"><button class="row-actions" data-action="menu" data-id="${r.id}" aria-label="Record actions">•••</button><div class="action-menu" id="menu-${r.id}" hidden><button data-action="edit" data-id="${r.id}">Edit record</button><button data-action="delete" data-id="${r.id}">Delete record</button></div></div></td>`;
      tbody.appendChild(tr);
    });
  }
  document.getElementById("shownCount").textContent = `Showing ${filtered.length} of ${records.length} opportunities`;
  document.getElementById("navCount").textContent = records.length;
  document.getElementById("allCount").textContent = records.length;
  document.getElementById("openCount").textContent = records.filter(r => !isClosed(r.status)).length;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const soon = records.filter(r => {
    const deadline = new Date(r.deadline + "T12:00:00");
    const days = (deadline - today) / 86400000;
    return days >= 0 && days <= 14 && !isClosed(r.status);
  }).length;
  document.getElementById("closingCount").textContent = soon;
  const total = records.reduce((sum,r) => sum + (Number(r.value)||0),0);
  document.getElementById("valueCount").textContent = total >= 1000000 ? "$" + (total/1000000).toFixed(1) + "M" : money(total);
}

function openCreate() {
  form.reset();
  form.elements.recordId.value = "";
  document.getElementById("formEyebrow").textContent = "NEW RECORD";
  document.getElementById("formTitle").textContent = "Add opportunity";
  modal.showModal();
}
function openEdit(id) {
  const r = records.find(x => x.id === Number(id));
  if (!r) return;
  form.reset();
  Object.entries(r).forEach(([key,value]) => {
    if (form.elements[key]) form.elements[key].value = value ?? "";
  });
  form.elements.recordId.value = r.id;
  document.getElementById("formEyebrow").textContent = "EDIT RECORD";
  document.getElementById("formTitle").textContent = "Edit opportunity";
  modal.showModal();
}

document.getElementById("openCreate").addEventListener("click", openCreate);
document.getElementById("closeModal").addEventListener("click", () => modal.close());
document.getElementById("cancelModal").addEventListener("click", () => modal.close());
form.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(form);
  const rawValue = String(data.get("value") || "").replace(/[$,\s]/g,"");
  const value = Number(rawValue);
  if (!Number.isFinite(value) || value < 0) {
    alert("Enter a valid non-negative estimated value in USD.");
    return;
  }
  const id = data.get("recordId");
  const record = {
    id: id ? Number(id) : nextId(records),
    title: data.get("title").trim(),
    solicitation: data.get("solicitation").trim(),
    agency: data.get("agency").trim(),
    naics: data.get("naics").trim(),
    psc: data.get("psc").trim(),
    source: data.get("source"),
    value,
    published: data.get("published"),
    deadline: data.get("deadline"),
    status: data.get("status"),
    priority: data.get("priority"),
    notes: data.get("notes").trim()
  };
  const index = records.findIndex(r => r.id === record.id);
  if (index >= 0) records[index] = record;
  else records.unshift(record);
  persist();
  render();
  modal.close();
});

tbody.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  const action = button.dataset.action;
  if (action === "menu") {
    const menu = document.getElementById(`menu-${id}`);
    document.querySelectorAll(".action-menu").forEach(m => { if (m !== menu) m.hidden = true; });
    menu.hidden = !menu.hidden;
  } else if (action === "edit") {
    openEdit(id);
  } else if (action === "delete") {
    const record = records.find(r => r.id === id);
    if (record && confirm(`Delete "${record.title}"? This cannot be undone.`)) {
      records = records.filter(r => r.id !== id);
      persist();
      render();
    }
  }
});
[search,agencyFilter,statusFilter,sourceFilter].forEach(el => el.addEventListener(el === search ? "input" : "change", render));

document.getElementById("exportCsv").addEventListener("click", () => {
  const headers = ["Title","Solicitation Number","Agency","NAICS","PSC","Source","Estimated Value USD","Publication Date","Deadline","Status","Priority","Notes"];
  const rows = records.map(r => [r.title,r.solicitation,r.agency,r.naics,r.psc,r.source,r.value,r.published,r.deadline,r.status,r.priority,r.notes]);
  const csv = [headers,...rows].map(row => row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], {type:"text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "bidflow-opportunities.csv"; link.click();
  URL.revokeObjectURL(url);
});

document.getElementById("mobileMenu").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
document.addEventListener("click", event => {
  const sidebar = document.getElementById("sidebar");
  if (window.innerWidth <= 650 && sidebar.classList.contains("open") && !sidebar.contains(event.target) && !event.target.closest("#mobileMenu")) sidebar.classList.remove("open");
});
render();
