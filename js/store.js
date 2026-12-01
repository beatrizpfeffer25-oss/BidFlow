// BidFlow shared opportunity store
// Single source of truth for the storage key, pipeline stages, sample data and
// safe load/save, used by Opportunities, Pipeline and Reports.
(function () {
  const KEY = "bidflow_opportunities_v1";
  const STATUSES = ["Identified","Under Review","Go / No-Go","In Proposal","Submitted","Tracking","Awarded","Lost"];
  const CLOSED = ["Awarded","Lost"];

  const SEED = [
    {id:1,title:"IT Support Services",solicitation:"36C10B26R0001",agency:"Department of Veterans Affairs",naics:"541512",psc:"D302",source:"SAM.gov",value:2500000,published:"2026-10-20",deadline:"2026-11-25",status:"Under Review",priority:"High",notes:"Review staffing requirements and incumbent details."},
    {id:2,title:"Cybersecurity Operations Support",solicitation:"75N98126R00014",agency:"Department of Health and Human Services",naics:"541512",psc:"D310",source:"HigherGov",value:1800000,published:"2026-10-22",deadline:"2026-11-28",status:"In Proposal",priority:"High",notes:"Potential fit for cybersecurity operations and compliance."},
    {id:3,title:"Cloud Infrastructure Support",solicitation:"123A9426R0012",agency:"Department of Agriculture",naics:"518210",psc:"D302",source:"SAM.gov",value:950000,published:"2026-11-01",deadline:"2026-12-03",status:"Identified",priority:"Medium",notes:"Initial screening pending."},
    {id:4,title:"Data Analytics Platform",solicitation:"75FCMC26R0031",agency:"Centers for Medicare & Medicaid Services",naics:"541511",psc:"DA01",source:"GovWin",value:3200000,published:"2026-10-15",deadline:"2026-12-08",status:"Submitted",priority:"High",notes:"Proposal submitted; monitor agency updates."},
    {id:5,title:"Network Modernization",solicitation:"W912DR26R0048",agency:"U.S. Army Corps of Engineers",naics:"541513",psc:"D316",source:"SAM.gov",value:640000,published:"2026-11-04",deadline:"2026-12-12",status:"Under Review",priority:"Medium",notes:"Check geographic performance requirements."},
    {id:6,title:"IT Operations and Maintenance",solicitation:"HHS-OCIO-26-011",agency:"Department of Health and Human Services",naics:"541519",psc:"D399",source:"Agency Portal",value:1450000,published:"2026-10-28",deadline:"2026-12-18",status:"Go / No-Go",priority:"Medium",notes:"Awaiting technical team's fit assessment."},
    {id:7,title:"Security Compliance Assessment",solicitation:"NOAA-26-RFI-009",agency:"National Oceanic and Atmospheric Administration",naics:"541690",psc:"R408",source:"HigherGov",value:780000,published:"2026-11-05",deadline:"2027-01-09",status:"Tracking",priority:"Low",notes:"RFI stage. Confirm whether a formal solicitation is expected."},
    {id:8,title:"Application Development Services",solicitation:"USDA-OCIO-26-220",agency:"Department of Agriculture",naics:"541511",psc:"D307",source:"SAM.gov",value:1100000,published:"2026-11-07",deadline:"2027-01-15",status:"Identified",priority:"Medium",notes:"Review labor categories and past performance requirements."}
  ];

  function clone(list) { return list.map(item => ({...item})); }

  function load() {
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) { console.warn("localStorage unavailable.", e); }
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter(r => r && typeof r === "object");
      } catch (e) { console.warn("Could not parse saved BidFlow records.", e); }
    }
    const fresh = clone(SEED);
    save(fresh);
    return fresh;
  }

  function save(records) {
    try { localStorage.setItem(KEY, JSON.stringify(records)); return true; }
    catch (e) { console.warn("Could not save BidFlow records.", e); return false; }
  }

  // Unique numeric id (max + 1), safe against same-millisecond collisions.
  function nextId(records) {
    return records.reduce((max, r) => Math.max(max, Number(r.id) || 0), 0) + 1;
  }

  function isClosed(status) { return CLOSED.includes(status); }

  // CSS-friendly key: "Go / No-Go" -> "Go-No-Go"
  function statusKey(status) {
    return String(status).replaceAll(" / ", "-").replaceAll(" ", "-");
  }

  // Neutralise spreadsheet formula injection in CSV cells.
  function csvCell(value) {
    let text = String(value ?? "");
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return `"${text.replace(/"/g, '""')}"`;
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }

  function initials(name) {
    return String(name || "").trim().split(/\s+/).slice(0, 2)
      .map(w => w.charAt(0)).join("").toUpperCase() || "BF";
  }

  // Shared sidebar: admin profile (Settings) and navigation counters.
  function applyShell() {
    const workspace = readJSON("bidflow_workspace_settings_v1", {}) || {};
    if (workspace.adminName) {
      document.querySelectorAll(".profile-copy strong").forEach(el => { el.textContent = workspace.adminName; });
      document.querySelectorAll(".profile .avatar").forEach(el => { el.textContent = initials(workspace.adminName); });
    }
    if (workspace.workspaceName) {
      document.querySelectorAll(".workspace-label:not(.tools-label)").forEach(el => { el.textContent = workspace.workspaceName.toUpperCase(); });
    }
    const counts = {
      "opportunities.html": load().length,
      "suppliers.html": (() => { const l = readJSON("bidflow_suppliers_v1", null); return Array.isArray(l) ? l.length : null; })()
    };
    Object.entries(counts).forEach(([page, count]) => {
      if (count === null) return;
      const badge = document.querySelector(`.main-nav a[href="${page}"] .nav-count`);
      if (badge) badge.textContent = count;
    });
  }

  // "Default view" preference: redirect once per browser session, from the dashboard only.
  function applyDefaultView() {
    const prefs = readJSON("bidflow_preferences_v1", {}) || {};
    const target = String(prefs.defaultView || "");
    const onIndex = /(^|\/)(index\.html)?$/.test(location.pathname);
    try {
      if (onIndex && /^[a-z]+\.html$/.test(target) && target !== "index.html" && !sessionStorage.getItem("bidflow_view_applied")) {
        sessionStorage.setItem("bidflow_view_applied", "1");
        location.replace(target);
        return;
      }
      sessionStorage.setItem("bidflow_view_applied", "1");
    } catch (e) { /* storage blocked: skip redirect */ }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", applyShell);
  else applyShell();

  window.BidFlowStore = {KEY, STATUSES, SEED, load, save, nextId, isClosed, statusKey, csvCell, readJSON, applyDefaultView, applyShell};
})();
