import { startServer, stopServer, getStatus, sendCommand, onOutput, getLogHistory } from "./src/minecraft.ts";
import { getServerSettings, updateServerSettings } from "./src/config.ts";

const allowedHosts = new Set([
    "127.0.0.1:3000",
    "localhost:3000"
]);

function validateRequest(req: Request, url: URL): Response | null {
    const host = req.headers.get("host")?.toLowerCase();
    if (!host || !allowedHosts.has(host)) {
        return new Response("forbidden host", { status: 403 });
    }
    const isMutation = !["GET", "HEAD"].includes(req.method);
    if (url.pathname.startsWith("/api/") && isMutation) {
        const origin = req.headers.get("origin");
        if (origin !== `http://${host}`) {
            return new Response("forbidden origin", { status: 403 });
        }
        const contentType = req.headers.get("content-type")
            ?.split(";")[0]
            .trim()
            .toLowerCase();
        if (contentType !== "application/json") {
            return new Response("content type must be application/json", {
                status: 415
            });
        }
    }
    return null;
}

Bun.serve({
    hostname: "127.0.0.1",
    port: 3000,

    async fetch(req: Request) {
        const url = new URL(req.url);
        const rejection = validateRequest(req, url);
        if (rejection) return rejection;

        if (url.pathname === "/api/console/stream" && req.method === "GET") {
            const encoder = new TextEncoder();
            let unsubscribe: (() => void) | undefined;
            let closed = false;
            const stream = new ReadableStream({
                start(controller) {
                    unsubscribe = onOutput((message) => {
                        if (closed) return;
                        try {
                            controller.enqueue(
                                encoder.encode(`data: ${JSON.stringify({ message })}\n\n`)
                            );
                        } catch {
                            closed = true;
                            unsubscribe?.();
                        }
                    });
                },
                cancel() {
                    closed = true;
                    unsubscribe?.();
                }
            });
            return new Response(stream, {
                headers: {
                    "Content-Type": "text/event-stream",
                    "Cache-Control": "no-cache",
                    "Connection": "keep-alive",
                    "X-Accel-Buffering": "no"
                }
            });
        }
        if (url.pathname === "/api/settings" && req.method === "GET") {
            try {
                return Response.json(await getServerSettings());
            } catch (error) {
                return Response.json(
                    { error: error instanceof Error ? error.message : "unknown error" },
                    { status: 500 }
                );
            }
        }
        if (url.pathname === "/api/settings" && req.method === "PUT") {
            let body;

            try {
                body = await req.json();
            } catch {
                return Response.json({ error: "invalid JSON" }, { status: 400 });
            }

            try {
                await updateServerSettings(body);
                return Response.json({ success: true, restartRequired: true });
            } catch (error) {
                return Response.json(
                    { error: error instanceof Error ? error.message : "unknown error" },
                    { status: 400 }
                );
            }
        }
        if (url.pathname === "/api/console" && req.method === "POST") {
            let body;
            try {
                body = await req.json();
            } catch {
                return Response.json({ error: "invalid JSON" }, { status: 400 });
            }
            if (!body || typeof body !== "object" || Array.isArray(body)) {
                return Response.json({ error: "invalid object" }, { status: 400 });
            }
            const command = body.command;
            if (typeof command !== "string" || !command.trim()) {
                return Response.json({ error: "invalid command" }, { status: 400 });
            }
            if (command.length > 256 || /[\r\n]/.test(command)) {
                return Response.json({ error: "invalid command format" }, { status: 400 });
            }
            try {
                sendCommand(command.trim());
                return Response.json({ success: true });
            } catch (error) {
                return Response.json(
                    { error: error instanceof Error ? error.message : "unknown error" },
                    { status: 409 }
                );
            }
        }
        if (url.pathname === "/api/console/history" && req.method === "GET") {
            return Response.json(getLogHistory());
        }
        if (url.pathname === "/api/status" && req.method === "GET") {
            return Response.json(getStatus());
        }

        if (url.pathname === "/api/server/start" && req.method === "POST") {
            try {
                return Response.json(startServer());
            } catch (error) {
                return Response.json(
                    { error: error instanceof Error ? error.message : "unknown error" },
                    { status: 409 }
                );
            }
        }

        if (url.pathname === "/api/server/stop" && req.method === "POST") {
            try {
                return Response.json(stopServer());
            } catch (error) {
                return Response.json(
                    { error: error instanceof Error ? error.message : "unknown error" },
                    { status: 409 }
                );
            }
        }
        const path = url.pathname === "/" ? "/index.html" : url.pathname;
        const file = Bun.file(`./public${path}`);
        if (await file.exists()) {
            return new Response(file);
        }
        return new Response("not found", { status: 404 });
    }
});

console.log("aether running at http://localhost:3000");