
/* =========================================
   BIDFLOW - SUPPLIERS MODULE
   ========================================= */

const SUPPLIER_STORAGE_KEY = "bidflow_suppliers_v1";

const supplierForm = document.getElementById("supplierForm");
const supplierModal = document.getElementById("supplierModal");
const supplierTableBody = document.getElementById("supplierTableBody");

let suppliers = [];

/* =========================================
   SAMPLE DATA
   ========================================= */

const sampleSuppliers = [
  {
    id: "SUP-001",
    company: "Apex Technology Solutions",
    contact: "Michael Carter",
    email: "michael@apex.example",
    phone: "+1 202 555 0101",
    website: "https://apex.example",
    businessType: "Small Business",
    naics: "541512, 541511",
    psc: "D302, D307",
    capabilities: "Cloud computing, cybersecurity, IT modernization and systems integration.",
    certifications: ["8(a)", "SDB"],
    status: "Active",
    notes: "Potential technology subcontractor."
  },
  {
    id: "SUP-002",
    company: "Northstar Consulting Group",
    contact: "Sarah Johnson",
    email: "sarah@northstar.example",
    phone: "+1 202 555 0102",
    website: "https://northstar.example",
    businessType: "Small Business",
    naics: "541611, 541618",
    psc: "R408",
    capabilities: "Management consulting, program management and business process improvement.",
    certifications: ["WOSB", "EDWOSB"],
    status: "Active",
    notes: "Experience in federal consulting."
  },
  {
    id: "SUP-003",
    company: "Global Infrastructure Partners",
    contact: "David Miller",
    email: "david@globalinfra.example",
    phone: "+1 202 555 0103",
    website: "https://globalinfra.example",
    businessType: "Large Business",
    naics: "541330, 541690",
    psc: "C219",
    capabilities: "Infrastructure engineering, technical services and facilities management.",
    certifications: [],
    status: "Active",
    notes: "Potential prime contractor."
  },
  {
    id: "SUP-004",
    company: "Community Impact Foundation",
    contact: "Emily Wilson",
    email: "emily@community.example",
    phone: "+1 202 555 0104",
    website: "https://community.example",
    businessType: "Nonprofit",
    naics: "813319",
    psc: "",
    capabilities: "Community development, workforce training and social programs.",
    certifications: [],
    status: "Pending",
    notes: "Awaiting documentation review."
  },
  {
    id: "SUP-005",
    company: "SecurePath Cyber Solutions",
    contact: "Robert Davis",
    email: "robert@securepath.example",
    phone: "+1 202 555 0105",
    website: "https://securepath.example",
    businessType: "Small Business",
    naics: "541512, 541519",
    psc: "D310, D399",
    capabilities: "Cybersecurity, risk management, compliance and cloud security.",
    certifications: ["HUBZone", "SDVOSB"],
    status: "Active",
    notes: "Potential cybersecurity teaming partner."
  },
  {
    id: "SUP-006",
    company: "BrightPath Professional Services",
    contact: "Jennifer Brown",
    email: "jennifer@brightpath.example",
    phone: "+1 202 555 0106",
    website: "https://brightpath.example",
    businessType: "Small Business",
    naics: "541611, 541618",
    psc: "R408, R499",
    capabilities: "Administrative support, staffing and professional services.",
    certifications: ["VOSB"],
    status: "Inactive",
    notes: "Not currently available for new partnerships."
  }
];

/* =========================================
   INITIALIZATION
   ========================================= */

function initializeSuppliers() {
  const savedData = localStorage.getItem(SUPPLIER_STORAGE_KEY);

  if (savedData !== null) {
    try {
      suppliers = JSON.parse(savedData);

      if (!Array.isArray(suppliers)) {
        suppliers = [];
      }

      suppliers = suppliers.filter(item => item && typeof item === "object" && item.id);
    } catch (error) {
      console.error("Error loading suppliers:", error);
      suppliers = [];
    }
  } else {
    suppliers = sampleSuppliers;
    saveSuppliers();
  }

  renderSuppliers();
  updateSupplierMetrics();
  setupSupplierEvents();
}

/* =========================================
   STORAGE
   ========================================= */

function saveSuppliers() {
  localStorage.setItem(
    SUPPLIER_STORAGE_KEY,
    JSON.stringify(suppliers)
  );
}

/* =========================================
   SECURITY / HTML ESCAPING
   ========================================= */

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

/* =========================================
   SUPPLIER INITIALS
   ========================================= */

function getSupplierInitials(company) {
  return String(company || "S")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0))
    .join("")
    .toUpperCase();
}

/* =========================================
   RENDER TABLE
   ========================================= */

function renderSuppliers() {
  const search = document
    .getElementById("supplierSearch")
    .value.toLowerCase()
    .trim();

  const businessType = document
    .getElementById("businessTypeFilter")
    .value;

  const status = document
    .getElementById("supplierStatusFilter")
    .value;

  const certification = document
    .getElementById("certificationFilter")
    .value;

  const filteredSuppliers = suppliers.filter(supplier => {

    const searchableText = [
      supplier.company,
      supplier.contact,
      supplier.email,
      supplier.naics,
      supplier.psc,
      supplier.capabilities
    ].join(" ").toLowerCase();

    const matchesSearch = searchableText.includes(search);

    const matchesBusinessType =
      !businessType || supplier.businessType === businessType;

    const matchesStatus =
      !status || supplier.status === status;

    const matchesCertification =
      !certification ||
      (supplier.certifications || []).includes(certification);

    return (
      matchesSearch &&
      matchesBusinessType &&
      matchesStatus &&
      matchesCertification
    );
  });

  if (filteredSuppliers.length === 0) {
    supplierTableBody.innerHTML = `
      <tr>
        <td colspan="7" class="supplier-empty">
          <strong>No suppliers found</strong>
          Try changing your search or filters.
        </td>
      </tr>
    `;
  } else {
    supplierTableBody.innerHTML = filteredSuppliers
      .map(createSupplierRow)
      .join("");
  }

  document.getElementById("supplierShownCount").textContent =
    `Showing ${filteredSuppliers.length} of ${suppliers.length} suppliers`;

  updateSupplierMetrics();
}

/* =========================================
   CREATE TABLE ROW
   ========================================= */

function createSupplierRow(supplier) {

  const businessTypeClass = {
    "Small Business": "small-business",
    "Large Business": "large-business",
    "Nonprofit": "nonprofit"
  }[supplier.businessType] || "";

  const statusClass = {
    "Active": "active",
    "Pending": "pending",
    "Inactive": "inactive"
  }[supplier.status] || "inactive";

  const certifications = Array.isArray(supplier.certifications)
    ? supplier.certifications
    : [];

  const certificationHTML = certifications.length
    ? certifications.map(cert => `
        <span class="certification-tag">
          ${escapeHTML(cert)}
        </span>
      `).join("")
    : `<span class="no-certification">No certifications</span>`;

  return `
    <tr>
      <td>
        <div class="supplier-company">
          <div class="supplier-avatar">
            ${escapeHTML(getSupplierInitials(supplier.company))}
          </div>

          <div class="supplier-company-info">
            <strong>${escapeHTML(supplier.company)}</strong>
            <span>${escapeHTML(supplier.id)}</span>
          </div>
        </div>
      </td>

      <td>
        <div class="supplier-contact">
          <strong>${escapeHTML(supplier.contact || "Not provided")}</strong>
          <span>${escapeHTML(supplier.email || "No email")}</span>
        </div>
      </td>

      <td>
        <span class="business-type ${businessTypeClass}">
          ${escapeHTML(supplier.businessType)}
        </span>
      </td>

      <td>
        <div class="supplier-codes">
          <span><strong>NAICS:</strong> ${escapeHTML(supplier.naics || "—")}</span>
          <span><strong>PSC:</strong> ${escapeHTML(supplier.psc || "—")}</span>
        </div>
      </td>

      <td>
        <div class="supplier-certifications">
          ${certificationHTML}
        </div>
      </td>

      <td>
        <span class="supplier-status ${statusClass}">
          ${escapeHTML(supplier.status)}
        </span>
      </td>

      <td>
        <div class="supplier-actions">
          <button
            type="button"
            class="supplier-action-btn"
            data-action="edit"
            data-id="${escapeHTML(supplier.id)}"
            title="Edit supplier"
            aria-label="Edit supplier"
          >✎</button>

          <button
            type="button"
            class="supplier-action-btn delete"
            data-action="delete"
            data-id="${escapeHTML(supplier.id)}"
            title="Delete supplier"
            aria-label="Delete supplier"
          >×</button>
        </div>
      </td>
    </tr>
  `;
}

/* =========================================
   METRICS
   ========================================= */

function updateSupplierMetrics() {

  const total = suppliers.length;

  const active = suppliers.filter(
    supplier => supplier.status === "Active"
  ).length;

  const pending = suppliers.filter(
    supplier => supplier.status === "Pending"
  ).length;

  const certified = suppliers.filter(
    supplier =>
      Array.isArray(supplier.certifications) &&
      supplier.certifications.length > 0
  ).length;

  document.getElementById("totalSuppliers").textContent = total;
  document.getElementById("activeSuppliers").textContent = active;
  document.getElementById("pendingSuppliers").textContent = pending;
  document.getElementById("certifiedSuppliers").textContent = certified;

  document.getElementById("supplierNavCount").textContent = total;
}

/* =========================================
   MODAL
   ========================================= */

function openSupplierModal(supplier = null) {

  supplierForm.reset();

  if (supplier) {

    document.getElementById("supplierFormTitle").textContent =
      "Edit supplier";

    document.getElementById("supplierFormEyebrow").textContent =
      "EDIT RECORD";

    supplierForm.elements.supplierId.value = supplier.id;

    supplierForm.elements.company.value = supplier.company || "";
    supplierForm.elements.contact.value = supplier.contact || "";
    supplierForm.elements.email.value = supplier.email || "";
    supplierForm.elements.phone.value = supplier.phone || "";
    supplierForm.elements.website.value = supplier.website || "";

    supplierForm.elements.businessType.value =
      supplier.businessType || "Small Business";

    supplierForm.elements.status.value =
      supplier.status || "Active";

    supplierForm.elements.naics.value = supplier.naics || "";
    supplierForm.elements.psc.value = supplier.psc || "";

    supplierForm.elements.capabilities.value =
      supplier.capabilities || "";

    supplierForm.elements.notes.value = supplier.notes || "";

    const selectedCertifications = supplier.certifications || [];

    supplierForm
      .querySelectorAll('input[name="certifications"]')
      .forEach(checkbox => {
        checkbox.checked = selectedCertifications.includes(
          checkbox.value
        );
      });

  } else {

    document.getElementById("supplierFormTitle").textContent =
      "Add supplier";

    document.getElementById("supplierFormEyebrow").textContent =
      "NEW RECORD";

    supplierForm.elements.supplierId.value = "";
    supplierForm.elements.status.value = "Active";
    supplierForm.elements.businessType.value = "Small Business";
  }

  supplierModal.showModal();
}

function closeSupplierModal() {
  supplierModal.close();
  supplierForm.reset();
}

/* =========================================
   CREATE / UPDATE SUPPLIER
   ========================================= */

function handleSupplierSubmit(event) {

  event.preventDefault();

  const formData = new FormData(supplierForm);

  const supplierId = formData.get("supplierId");

  const certifications = formData.getAll("certifications");

  const supplierData = {
    company: formData.get("company").trim(),
    contact: formData.get("contact").trim(),
    email: formData.get("email").trim(),
    phone: formData.get("phone").trim(),
    website: formData.get("website").trim(),
    businessType: formData.get("businessType"),
    status: formData.get("status"),
    naics: formData.get("naics").trim(),
    psc: formData.get("psc").trim(),
    capabilities: formData.get("capabilities").trim(),
    certifications,
    notes: formData.get("notes").trim()
  };

  if (supplierId) {

    suppliers = suppliers.map(supplier =>
      supplier.id === supplierId
        ? { ...supplier, ...supplierData }
        : supplier
    );

  } else {

    const newSupplier = {
      id: `SUP-${crypto.randomUUID()}`,
      ...supplierData
    };

    suppliers.unshift(newSupplier);
  }

  saveSuppliers();
  renderSuppliers();
  closeSupplierModal();
}

/* =========================================
   DELETE SUPPLIER
   ========================================= */

function deleteSupplier(id) {

  const supplier = suppliers.find(item => item.id === id);

  if (!supplier) return;

  const confirmed = confirm(
    `Are you sure you want to delete "${supplier.company}"?`
  );

  if (!confirmed) return;

  suppliers = suppliers.filter(item => item.id !== id);

  saveSuppliers();
  renderSuppliers();
}

/* =========================================
   TABLE ACTIONS
   ========================================= */

function handleTableActions(event) {

  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const id = button.dataset.id;
  const action = button.dataset.action;

  if (action === "edit") {

    const supplier = suppliers.find(item => item.id === id);

    if (supplier) {
      openSupplierModal(supplier);
    }

  } else if (action === "delete") {

    deleteSupplier(id);
  }
}

/* =========================================
   CSV EXPORT
   ========================================= */

function exportSuppliersCSV() {

  if (suppliers.length === 0) {
    alert("There are no suppliers to export.");
    return;
  }

  const headers = [
    "Supplier ID",
    "Company",
    "Contact",
    "Email",
    "Phone",
    "Website",
    "Business Type",
    "NAICS",
    "PSC",
    "Capabilities",
    "Certifications",
    "Status",
    "Notes"
  ];

  const rows = suppliers.map(supplier => [
    supplier.id,
    supplier.company,
    supplier.contact,
    supplier.email,
    supplier.phone,
    supplier.website,
    supplier.businessType,
    supplier.naics,
    supplier.psc,
    supplier.capabilities,
    (supplier.certifications || []).join("; "),
    supplier.status,
    supplier.notes
  ]);

  const escapeCSV = value =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;

  const csvContent = [
    headers.map(escapeCSV).join(","),
    ...rows.map(row => row.map(escapeCSV).join(","))
  ].join("\r\n");

  const blob = new Blob(
    ["\uFEFF" + csvContent],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = "bidflow_suppliers.csv";

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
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

function setupSupplierEvents() {

  document
    .getElementById("openCreateSupplier")
    .addEventListener("click", () => openSupplierModal());

  document
    .getElementById("closeSupplierModal")
    .addEventListener("click", closeSupplierModal);

  document
    .getElementById("cancelSupplierModal")
    .addEventListener("click", closeSupplierModal);

  supplierForm.addEventListener(
    "submit",
    handleSupplierSubmit
  );

  supplierTableBody.addEventListener(
    "click",
    handleTableActions
  );

  document
    .getElementById("supplierSearch")
    .addEventListener("input", renderSuppliers);

  document
    .getElementById("businessTypeFilter")
    .addEventListener("change", renderSuppliers);

  document
    .getElementById("supplierStatusFilter")
    .addEventListener("change", renderSuppliers);

  document
    .getElementById("certificationFilter")
    .addEventListener("change", renderSuppliers);

  document
    .getElementById("exportSuppliersCsv")
    .addEventListener("click", exportSuppliersCSV);

  setupMobileMenu();
}

/* =========================================
   START APPLICATION
   ========================================= */

initializeSuppliers();
