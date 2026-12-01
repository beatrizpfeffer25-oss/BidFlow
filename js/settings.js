
/* =========================================
   BIDFLOW - SETTINGS PAGE
   Workspace preferences and data management
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  // -----------------------------------------
  // STORAGE KEYS
  // -----------------------------------------

  const STORAGE_KEYS = {
    opportunities: "bidflow_opportunities_v1",
    suppliers: "bidflow_suppliers_v1",
    calendar: "bidflow_calendar_events_v1",
    workspace: "bidflow_workspace_settings_v1",
    preferences: "bidflow_preferences_v1",
    sources: "bidflow_sources_v1"
  };

  const MANAGED_KEYS = Object.values(STORAGE_KEYS);

  // -----------------------------------------
  // ELEMENTS
  // -----------------------------------------

  const workspaceForm = document.getElementById("workspaceForm");
  const preferencesForm = document.getElementById("preferencesForm");

  const workspaceFeedback = document.getElementById("workspaceFeedback");
  const preferencesFeedback = document.getElementById("preferencesFeedback");
  const sourcesFeedback = document.getElementById("sourcesFeedback");
  const dataFeedback = document.getElementById("dataFeedback");

  const exportBackupButton = document.getElementById("exportBackup");
  const importBackupButton = document.getElementById("importBackupButton");
  const importBackupFile = document.getElementById("importBackupFile");
  const resetDataButton = document.getElementById("resetData");

  // -----------------------------------------
  // HELPERS
  // -----------------------------------------

  function readStorage(key, fallback = {}) {
    try {
      const stored = localStorage.getItem(key);

      if (!stored) return fallback;

      return JSON.parse(stored);
    } catch (error) {
      console.error(`Could not read ${key}:`, error);
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Could not save ${key}:`, error);
      return false;
    }
  }

  function showFeedback(element, message, type = "success") {
    if (!element) return;

    element.textContent = message;
    element.className = `settings-feedback visible ${type}`;

    if (element.classList.contains("save-feedback")) {
      element.textContent = message;
    }
  }

  function showInlineFeedback(element, message) {
    if (!element) return;

    element.textContent = message;

    window.setTimeout(() => {
      element.textContent = "";
    }, 3500);
  }

  // -----------------------------------------
  // WORKSPACE PROFILE
  // -----------------------------------------

  function loadWorkspace() {
    const workspace = readStorage(STORAGE_KEYS.workspace, {});

    document.getElementById("workspaceName").value =
      workspace.workspaceName || "BidFlow Workspace";

    document.getElementById("adminName").value =
      workspace.adminName || "Beatriz Pfeffer";

    document.getElementById("adminEmail").value =
      workspace.adminEmail || "";

    document.getElementById("organization").value =
      workspace.organization || "";

    document.getElementById("workspaceDescription").value =
      workspace.workspaceDescription || "";

    const identity = document.querySelector(".workspace-identity strong");

    if (identity) {
      identity.textContent = workspace.workspaceName || "BidFlow Workspace";
    }
  }

  workspaceForm.addEventListener("submit", event => {
    event.preventDefault();

    const workspace = {
      workspaceName: document.getElementById("workspaceName").value.trim(),
      adminName: document.getElementById("adminName").value.trim(),
      adminEmail: document.getElementById("adminEmail").value.trim(),
      organization: document.getElementById("organization").value.trim(),
      workspaceDescription: document.getElementById("workspaceDescription").value.trim()
    };

    if (!workspace.workspaceName || !workspace.adminName) {
      showInlineFeedback(workspaceFeedback, "Please fill in the required fields.");
      return;
    }

    if (!saveStorage(STORAGE_KEYS.workspace, workspace)) {
      showInlineFeedback(workspaceFeedback, "Could not save your workspace information.");
      return;
    }

    const identity = document.querySelector(".workspace-identity strong");

    if (identity) {
      identity.textContent = workspace.workspaceName;
    }

    if (window.BidFlowStore) window.BidFlowStore.applyShell();

    showInlineFeedback(workspaceFeedback, "Workspace information saved successfully.");
  });

  // -----------------------------------------
  // PREFERENCES
  // -----------------------------------------

  function loadPreferences() {
    const preferences = readStorage(STORAGE_KEYS.preferences, {});

    document.getElementById("languagePreference").value =
      preferences.language || "en";

    document.getElementById("datePreference").value =
      preferences.dateFormat || "MM/DD/YYYY";

    document.getElementById("currencyPreference").value =
      preferences.currency || "USD";

    document.getElementById("defaultView").value =
      preferences.defaultView || "opportunities.html";
  }

  preferencesForm.addEventListener("submit", event => {
    event.preventDefault();

    const preferences = {
      language: document.getElementById("languagePreference").value,
      dateFormat: document.getElementById("datePreference").value,
      currency: document.getElementById("currencyPreference").value,
      defaultView: document.getElementById("defaultView").value
    };

    if (!saveStorage(STORAGE_KEYS.preferences, preferences)) {
      showInlineFeedback(preferencesFeedback, "Could not save your preferences.");
      return;
    }

    showInlineFeedback(
      preferencesFeedback,
      "Preferences saved. Some display settings are stored for future integration."
    );
  });

  // -----------------------------------------
  // OPPORTUNITY SOURCES
  // -----------------------------------------

  function loadSources() {
    const savedSources = readStorage(STORAGE_KEYS.sources, null);

    if (!savedSources || !Array.isArray(savedSources)) {
      return;
    }

    document.querySelectorAll('input[name="source"]').forEach(input => {
      input.checked = savedSources.includes(input.value);
    });
  }

  document.getElementById("saveSources").addEventListener("click", () => {
    const selectedSources = Array.from(
      document.querySelectorAll('input[name="source"]:checked')
    ).map(input => input.value);

    if (!selectedSources.length) {
      showInlineFeedback(
        sourcesFeedback,
        "Select at least one opportunity source."
      );
      return;
    }

    if (!saveStorage(STORAGE_KEYS.sources, selectedSources)) {
      showInlineFeedback(sourcesFeedback, "Could not save source preferences.");
      return;
    }

    showInlineFeedback(sourcesFeedback, "Source preferences saved successfully.");
  });

  // -----------------------------------------
  // EXPORT BACKUP
  // -----------------------------------------

  function exportBackup() {
    const backup = {
      application: "BidFlow",
      backupVersion: 1,
      exportedAt: new Date().toISOString(),
      data: {}
    };

    MANAGED_KEYS.forEach(key => {
      const stored = localStorage.getItem(key);

      if (stored !== null) {
        try {
          backup.data[key] = JSON.parse(stored);
        } catch (error) {
          console.error(`Invalid stored data for ${key}:`, error);
        }
      } else {
        backup.data[key] = null;
      }
    });

    const json = JSON.stringify(backup, null, 2);
    const blob = new Blob([json], {
      type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const date = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `bidflow-backup-${date}.json`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    showFeedback(dataFeedback, "Your workspace backup was downloaded successfully.");
  }

  exportBackupButton.addEventListener("click", exportBackup);

  // -----------------------------------------
  // IMPORT BACKUP
  // -----------------------------------------

  importBackupButton.addEventListener("click", () => {
    importBackupFile.click();
  });

  function validateBackup(backup) {
    if (
      !backup ||
      backup.application !== "BidFlow" ||
      !backup.data ||
      typeof backup.data !== "object" ||
      Array.isArray(backup.data)
    ) {
      return false;
    }

    const hasKnownKey = MANAGED_KEYS.some(key =>
      Object.prototype.hasOwnProperty.call(backup.data, key)
    );

    if (!hasKnownKey) return false;

    const arrayKeys = [
      STORAGE_KEYS.opportunities,
      STORAGE_KEYS.suppliers,
      STORAGE_KEYS.calendar
    ];

    for (const key of arrayKeys) {
      if (
        Object.prototype.hasOwnProperty.call(backup.data, key) &&
        backup.data[key] !== null &&
        (
          !Array.isArray(backup.data[key]) ||
          !backup.data[key].every(item =>
            item && typeof item === "object" && !Array.isArray(item)
          )
        )
      ) {
        return false;
      }
    }

    if (
      Object.prototype.hasOwnProperty.call(backup.data, STORAGE_KEYS.workspace) &&
      backup.data[STORAGE_KEYS.workspace] !== null &&
      (
        typeof backup.data[STORAGE_KEYS.workspace] !== "object" ||
        Array.isArray(backup.data[STORAGE_KEYS.workspace])
      )
    ) {
      return false;
    }

    if (
      Object.prototype.hasOwnProperty.call(backup.data, STORAGE_KEYS.preferences) &&
      backup.data[STORAGE_KEYS.preferences] !== null &&
      (
        typeof backup.data[STORAGE_KEYS.preferences] !== "object" ||
        Array.isArray(backup.data[STORAGE_KEYS.preferences])
      )
    ) {
      return false;
    }

    if (
      Object.prototype.hasOwnProperty.call(backup.data, STORAGE_KEYS.sources) &&
      backup.data[STORAGE_KEYS.sources] !== null &&
      !Array.isArray(backup.data[STORAGE_KEYS.sources])
    ) {
      return false;
    }

    return true;
  }

  importBackupFile.addEventListener("change", async event => {
    const file = event.target.files[0];

    if (!file) return;

    try {
      if (file.size > 5 * 1024 * 1024) {
        showFeedback(dataFeedback, "This file is too large to be a BidFlow backup.", "error");
        return;
      }

      const content = await file.text();
      const backup = JSON.parse(content);

      if (!validateBackup(backup)) {
        showFeedback(
          dataFeedback,
          "This file is not a valid BidFlow backup.",
          "error"
        );
        return;
      }

      const confirmed = confirm(
        "Importing this backup will replace the corresponding local BidFlow data. Continue?"
      );

      if (!confirmed) return;

      // Keep a copy so the previous data can be restored if import fails.
      const previousData = {};

      MANAGED_KEYS.forEach(key => {
        previousData[key] = localStorage.getItem(key);
      });

      try {
        MANAGED_KEYS.forEach(key => {
          if (Object.prototype.hasOwnProperty.call(backup.data, key)) {
            const value = backup.data[key];

            if (value === null) {
              localStorage.removeItem(key);
            } else {
              localStorage.setItem(key, JSON.stringify(value));
            }
          }
        });
      } catch (error) {
        MANAGED_KEYS.forEach(key => {
          const previousValue = previousData[key];

          if (previousValue === null) {
            localStorage.removeItem(key);
          } else {
            localStorage.setItem(key, previousValue);
          }
        });

        throw error;
      }

      showFeedback(
        dataFeedback,
        "Backup imported successfully. Reloading BidFlow..."
      );

      window.setTimeout(() => {
        window.location.reload();
      }, 1200);

    } catch (error) {
      console.error("Backup import error:", error);

      showFeedback(
        dataFeedback,
        "Could not import this file. Check that it is a valid BidFlow JSON backup.",
        "error"
      );
    } finally {
      importBackupFile.value = "";
    }
  });

  // -----------------------------------------
  // RESET DEMONSTRATION DATA
  // -----------------------------------------

  resetDataButton.addEventListener("click", () => {
    const confirmed = confirm(
      "Are you sure you want to reset BidFlow? This will delete locally stored opportunities, suppliers, calendar events and settings from this browser. Export a backup first if you want to keep your data."
    );

    if (!confirmed) return;

    try {
      MANAGED_KEYS.forEach(key => {
        localStorage.removeItem(key);
      });

      showFeedback(
        dataFeedback,
        "Local BidFlow data has been cleared. Reloading the application..."
      );

      window.setTimeout(() => {
        window.location.href = "index.html";
      }, 1200);

    } catch (error) {
      console.error("Could not reset BidFlow:", error);

      showFeedback(
        dataFeedback,
        "An error occurred while resetting local data.",
        "error"
      );
    }
  });

  // -----------------------------------------
  // SETTINGS SECTION NAVIGATION
  // -----------------------------------------

  const settingsLinks = document.querySelectorAll(".settings-nav-link");

  settingsLinks.forEach(link => {
    link.addEventListener("click", () => {
      settingsLinks.forEach(item => item.classList.remove("active"));
      link.classList.add("active");
    });
  });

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
  // HEADER DATE
  // -----------------------------------------

  const settingsDate = document.getElementById("settingsDate");

  if (settingsDate) {
    settingsDate.textContent = new Date().toLocaleDateString("en-US", {
      month: "long",
      year: "numeric"
    });
  }

  // -----------------------------------------
  // INITIAL LOAD
  // -----------------------------------------

  loadWorkspace();
  loadPreferences();
  loadSources();

});