import '@material/web/button/filled-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/iconbutton/icon-button.js';
import '@material/web/iconbutton/filled-icon-button.js';
import '@material/web/icon/icon.js';
import '@material/web/textfield/outlined-text-field.js';

import { styles as typographyStyles } from
  '@material/web/typography/md-typescale-styles.js';

document.adoptedStyleSheets.push(typographyStyles.styleSheet);

function sendCommand() {
    const command = document.querySelector("#terminal-command").value.trim();

    if (!command) return;

    console.log("command:", command);

    document.querySelector("#terminal-command").value = "";
}

document.querySelector("#send-command").addEventListener("click", sendCommand);

document.querySelector("#terminal-command").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        sendCommand();
    }
});