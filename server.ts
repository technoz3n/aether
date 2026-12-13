const server = Bun.serve({
  port: 3000,
  hostname: "127.0.0.1",

  async fetch(req: Request) {
    const url = new URL(req.url);
    const path = url.pathname === "/" ? "/index.html" : url.pathname;

    const file = Bun.file(`./public${path}`);

    if (await file.exists()) {
      return new Response(file);
    }

    return new Response("not found", { status: 404 });
  }
});

console.log(`aether running at http://localhost:${server.port}`);