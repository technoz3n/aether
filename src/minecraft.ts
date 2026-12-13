
import type { Subprocess } from "bun";

type MinecraftProcess = Subprocess & {
    stdin: Bun.FileSink;
};

type OutputListener = (message: string) => void;

const maxLogLines = 500; // change this at your will

let minecraftProcess: MinecraftProcess | null = null;

const outputListeners = new Set<OutputListener>();
const logHistory: string[] = [];
function emitOutput(message: string) {
    logHistory.push(message);
    if (logHistory.length > maxLogLines) {
        logHistory.shift();
    }
    for (const listener of outputListeners) {
        listener(message);
    }
}
async function readOutput(stream: ReadableStream<Uint8Array> | number | undefined, source: "stdout" | "stderr") {
    if (!(stream instanceof ReadableStream)) return;
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? "";
        for (const line of lines) {
            emitOutput(source === "stderr" ? `[stderr] ${line}` : line);
        }
    }
    buffer += decoder.decode();
    if (buffer) {
        emitOutput(source === "stderr" ? `[stderr] ${buffer}` : buffer);
    }
}
export function onOutput(listener: OutputListener) {
    outputListeners.add(listener);
    return () => outputListeners.delete(listener);
}
export function getLogHistory() {
    return [...logHistory];
}
export function getStatus() {
    return {
        running: minecraftProcess !== null && minecraftProcess.exitCode === null
    };
}
export function startServer() {
    console.log("Starting Minecraft from PID:", process.pid);
    if (minecraftProcess && minecraftProcess.exitCode === null) {
        throw new Error("minecraft server is already running!");
    }
    const currentProcess = Bun.spawn(
        ["java", "-Xms1G", "-Xmx2G", "-jar", "server.jar", "nogui"],
        {
            cwd: "./minecraft",
            stdin: "pipe",
            stdout: "pipe",
            stderr: "pipe"
        }
    ) as MinecraftProcess;
    minecraftProcess = currentProcess;
    emitOutput("status:running");
    readOutput(currentProcess.stdout, "stdout");
    readOutput(currentProcess.stderr, "stderr");
    currentProcess.exited.then((exitCode) => {
        console.log(`minecraft exited with code ${exitCode}`);
        if (minecraftProcess === currentProcess) {
            minecraftProcess = null;
        }
        emitOutput(`minecraft exited with code ${exitCode}`);
        emitOutput("status:stopped");
    });
    return getStatus();
}
export function stopServer() {
    if (!minecraftProcess || minecraftProcess.exitCode !== null) {
        throw new Error("minecraft server is not running!");
    }
    minecraftProcess.stdin.write("stop\n");
    return { success: true };
}
export function sendCommand(command: string) {
    console.log({
        processExists: minecraftProcess !== null,
        exitCode: minecraftProcess?.exitCode,
        status: getStatus()
    });
    if (!minecraftProcess || minecraftProcess.exitCode !== null) {
        throw new Error("minecraft server is not running!");
    }
    if (!command.trim() || /[\r\n]/.test(command)) {
        throw new Error("invalid command");
    }
    minecraftProcess.stdin.write(`${command.trim()}\n`);
    return { success: true };
}
