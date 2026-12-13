// eventually, ill move this to one global config, but i'm currently too lazy for that, and this may not ever be mainstream
const propertiesPath = "./minecraft/server.properties";

// adjust these to what you want to be exposed on the frontend
const editableSettings = ["motd", "max-players", "difficulty", "gamemode", "view-distance", "simulation-distance", "pvp", "white-list", "online-mode"] as const;

type SettingKey = typeof editableSettings[number];

export type ServerSettings = Record<SettingKey, string>;

export async function getServerSettings(): Promise<ServerSettings> {
    const file = Bun.file(propertiesPath);
    if (!(await file.exists())) {
        throw new Error("yo server.properties does not exist, start the minecraft server first");
    }
    const contents = await file.text();
    const settings = {} as ServerSettings;
    for (const line of contents.split(/\r?\n/)) {
        const separator = line.indexOf("=");
        if (separator === -1) continue;
        const key = line.slice(0, separator);
        const value = line.slice(separator + 1);
        if (editableSettings.includes(key as SettingKey)) {
            settings[key as SettingKey] = value;
        }
    }
    return settings;
}

export async function updateServerSettings(updates: Partial<ServerSettings>) {
    const file = Bun.file(propertiesPath);
    if (!(await file.exists())) {
        throw new Error("yo server.properties does not exist");
    }
    const contents = await file.text();
    const lines = contents.split(/\r?\n/);

    for (const [key, value] of Object.entries(updates)) {
        if (!editableSettings.includes(key as SettingKey)) {
            throw new Error(`unknown setting: ${key}`);
        }
        if (typeof value !== "string") {
            throw new Error(`invalid value for ${key}`);
        }
        if (value.includes("\n") || value.includes("\r")) {
            throw new Error(`invalid value for ${key}`);
        }
        switch (key) {
            case "max-players":
            case "view-distance":
            case "simulation-distance": {
                const number = Number(value);
                if (!Number.isInteger(number) || number < 1 || number > 10000) {
                    throw new Error(`invalid numeric value for ${key}`);
                }
                break;
            }
            case "difficulty":
                if (!["peaceful", "easy", "normal", "hard"].includes(value)) {
                    throw new Error("invalid difficulty");
                }
                break;
            case "gamemode":
                if (!["survival", "creative", "adventure", "spectator"].includes(value)) {
                    throw new Error("invalid gamemode");
                }
                break;
            case "pvp":
            case "white-list":
            case "online-mode":
                if (!["true", "false"].includes(value)) {
                    throw new Error(`invalid boolean value for ${key}`);
                }
                break;
            case "motd":
                if (value.length > 256) {
                    throw new Error("motd is too long!");
                }
                break;
        }
    }

    const updatedKeys = new Set<string>();
    const updatedLines = lines.map((line) => {
        const separator = line.indexOf("=");
        if (separator === -1) return line;
        const key = line.slice(0, separator);
        if (!(key in updates)) return line;
        updatedKeys.add(key);
        return `${key}=${updates[key as SettingKey]}`;
    });

    for (const [key, value] of Object.entries(updates)) {
        if (!updatedKeys.has(key)) {
            updatedLines.push(`${key}=${value}`);
        }
    }

    await Bun.write(file, updatedLines.join("\n"));

    return { success: true };
}
