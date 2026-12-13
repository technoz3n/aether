import '@material/web/button/filled-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/iconbutton/icon-button.js';
import '@material/web/iconbutton/filled-icon-button.js';
import '@material/web/icon/icon.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/dialog/dialog.js';
import '@material/web/switch/switch.js';
import '@material/web/select/outlined-select.js';
import '@material/web/select/select-option.js';
import '@material/web/button/text-button.js';

import { styles as typographyStyles } from
  '@material/web/typography/md-typescale-styles.js';

document.adoptedStyleSheets.push(typographyStyles.styleSheet);

const commandInput = document.querySelector("#terminal-command");
const sendButton = document.querySelector("#send-command");
const clearButton = document.querySelector(".terminal-btn");
const serverButton = document.querySelector(".server-start-btn");
const consoleLog = document.querySelector(".terminal-content-log");
const terminalBody = document.querySelector(".terminal-body");
const history = await apiRequest("/api/console/history");
const settingsButton = document.querySelector(".settings-btn");
const settingsDialog = document.querySelector("#settings-dialog");

if (history.length > 0) {
  consoleLog.textContent = history.join("\n");
} else {
  consoleLog.textContent = "nothing to display (yet)";
}
const consoleEvents = new EventSource("/api/console/stream");
function log(message) {
  if (consoleLog.textContent.trim() === "nothing to display (yet)") {
    consoleLog.textContent = "";
  }
  consoleLog.textContent += `${message}\n`;
  terminalBody.scrollTop = terminalBody.scrollHeight;
}
consoleEvents.onmessage = (event) => {
  const { message } = JSON.parse(event.data);
  if (message.startsWith("status:")) {
    serverRunning = message === "status:running";
    updateServerButton();
    return;
  }
  log(message);
};

async function apiRequest(endpoint, method = "GET", body = null) {
  const response = await fetch(endpoint, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : null
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || "request failed");
  }
  return result;
}

function clearInputError() {
  commandInput.error = false;
  commandInput.errorText = "";
}

async function sendCommand() {
  const command = commandInput.value.trim();
  clearInputError();
  if (!command) {
    commandInput.error = true;
    commandInput.errorText = "please enter a command";
    return;
  }
  try {
    await apiRequest("/api/console", "POST", { command });
    log(`> ${command}`);
    commandInput.value = "";
  } catch (error) {
    commandInput.error = true;
    commandInput.errorText = error.message;
  }
}

settingsButton.addEventListener("click", () => {
  settingsDialog.show();
});

sendButton.addEventListener("click", sendCommand);

commandInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    sendCommand();
  }
});

commandInput.addEventListener("input", clearInputError);

clearButton.addEventListener("click", () => {
  consoleLog.textContent = "nothing to display (yet)";
});

let serverRunning = false;
function updateServerButton() {
  serverButton.textContent = serverRunning ? "stop server" : "start server";
}
async function toggleServer() {
  serverButton.disabled = true;
  try {
    if (serverRunning) {
      await apiRequest("/api/server/stop", "POST");
      log("stopping minecraft server...");
    } else {
      await apiRequest("/api/server/start", "POST");
      log("starting minecraft server...");
    }
    serverRunning = !serverRunning;
    updateServerButton();
  } catch (error) {
    log(`error: ${error.message}`);
  } finally {
    serverButton.disabled = false;
  }
}
serverButton.addEventListener("click", toggleServer);

async function initialize() {
  try {
    const status = await apiRequest("/api/status");
    serverRunning = status.running;
    updateServerButton();
  } catch (error) {
    log(`failed to retrieve server status: ${error.message}`);
  }
}

initialize();
