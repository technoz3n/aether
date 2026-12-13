import { apiRequest } from "./api.js";

const settingsButton = document.querySelector(".settings-btn");
const settingsDialog = document.querySelector("#settings-dialog");
const saveButton = document.querySelector("#save-settings");
const cancelButton = document.querySelector("#cancel-settings");
const status = document.querySelector("#settings-status");
const closeButton = document.querySelector("#close-settings");

const fields = {
    motd: document.querySelector("#setting-motd"),
    "max-players": document.querySelector("#setting-max-players"),
    difficulty: document.querySelector("#setting-difficulty"),
    gamemode: document.querySelector("#setting-gamemode"),
    "view-distance": document.querySelector("#setting-view-distance"),
    "simulation-distance": document.querySelector("#setting-simulation-distance"),
    pvp: document.querySelector("#setting-pvp"),
    "white-list": document.querySelector("#setting-white-list"),
    "online-mode": document.querySelector("#setting-online-mode")
};

function populateSettings(settings) {
    for (const [key, field] of Object.entries(fields)) {
        const value = settings[key];
        if (field.tagName === "MD-SWITCH") {
            field.selected = value === "true";
        } else {
            field.value = value;
        }
    }
}

function collectSettings() {
    const settings = {};
    for (const [key, field] of Object.entries(fields)) {
        if (field.tagName === "MD-SWITCH") {
            settings[key] = String(field.selected);
        } else {
            settings[key] = field.value;
        }
    }
    return settings;
}

async function openSettings() {
    settingsDialog.show();
    saveButton.disabled = true;
    status.textContent = "loading settings...";
    status.className = "";
    try {
        const settings = await apiRequest("/api/settings");
        populateSettings(settings);
        status.textContent = "";
    } catch (error) {
        status.textContent = `failed to load settings: ${error.message}`;
    } finally {
        saveButton.disabled = false;
    }
}

async function saveSettings() {
    saveButton.disabled = true;
    status.textContent = "saving settings...";
    try {
        await apiRequest("/api/settings", "PUT", collectSettings());
        status.className = "success";
        status.textContent = "settings saved. restart required to apply changes.";
    } catch (error) {
        status.className = "error";
        status.textContent = `failed to save settings: ${error.message}`;
    } finally {
        saveButton.disabled = false;
    }
}

settingsButton.addEventListener("click", openSettings);
saveButton.addEventListener("click", saveSettings);
cancelButton.addEventListener("click", () => settingsDialog.close());
closeButton.addEventListener("click", () => settingsDialog.close());