<h1 align="center">æther</h1>
<p align="center">a small self hosted minecraft server frontend</p>
<br>
<div align='center'>
<p>æther is a lightweight, locally hosted dashboard for managing a minecraft java edition server</p>
<p>it provides a web interface for server controls, console access, and configuration management</p>
<p>(built with vanilla html, css, typescript, and javascript, powered by bun and material web)</p>
</div>
<h5 align='center'>made by techy <3</h5>

# requirements
- bun
- java, compatible with the minecraft server version you're running
- a minecraft java edition server jar

# getting started
- clone the repository and install dependencies:
```bash
git clone https://github.com/technoz3n/aether.git
cd aether
bun install
```
place your minecraft server jar at `minecraft/server.jar`
start the server once to generate its configuration files, then make sure to review and accept the minecraft eula in minecraft/eula.txt before starting it again

# running æther
## production
- build the frontend, and start the backend
```bash
bun run start
```
the dashboard will then be available at `http://127.0.0.1:3000`

## development
- development uses two seperate processes
terminal 1, you would want to start the frontend build watcher:
```bash
bun run dev:build
```
terminal 2, starts the backend
```bash
bun run dev:server
```
the frontend bundle will automatically rebuild when source files change, and (preferably, hard) refresh the browser to load the updated bundle

# notes
- æther is intended to run locally, not as a publicly accessible server management panel
- minecraft server files and generated frontend bundles are excluded from version control