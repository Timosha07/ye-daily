#!/usr/bin/env node
"use strict";

const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { build, generateInstallerScript } = require("./build_dist");

const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const DIST_SUB = path.join(DIST, "YeDaily");

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "0.0.0.0";

function getLanIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === "IPv4" && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

function send(res, status, contentType, body) {
  res.writeHead(status, {
    "Content-Type": contentType,
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(body);
}

function renderInstallLanding(baseUrl) {
  const installerCode = generateInstallerScript(baseUrl);
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Install YE DAILY on iPhone</title>
<style>
  body { margin: 0; background: #000; color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; padding: 24px 18px 60px; max-width: 640px; margin-inline: auto; line-height: 1.5; }
  h1 { font-size: 22px; letter-spacing: .12em; margin: 0 0 6px; }
  p { color: #9ca3af; font-size: 14px; }
  .card { background: #0b0b0d; border: 1px solid #202227; border-radius: 16px; padding: 16px; margin: 16px 0; }
  .btn { display: inline-block; background: #fff; color: #000; font-weight: 700; padding: 11px 16px; border-radius: 12px; border: none; font-size: 14px; cursor: pointer; text-decoration: none; }
  .btn.sec { background: #141518; color: #fff; border: 1px solid #2f3336; margin-left: 8px; }
  pre { background: #000; border: 1px solid #202227; border-radius: 12px; padding: 12px; overflow-x: auto; font-size: 11.5px; color: #d1d5db; max-height: 280px; }
  ol { padding-left: 20px; color: #d1d5db; font-size: 14px; }
  li { margin-bottom: 8px; }
</style>
</head>
<body>
  <h1>YE DAILY · iOS INSTALL</h1>
  <p>Zero Apple Developer account. Zero 7-day re-signing. Works offline forever inside Scriptable.</p>
  <div class="card">
    <ol>
      <li>Install free <strong>Scriptable</strong> from the iOS App Store.</li>
      <li>Tap <strong>Copy Installer Script</strong> below.</li>
      <li>Open Scriptable → tap <strong>+</strong> → paste → tap <strong>▶ Play</strong>.</li>
      <li>Done! Long-press iPhone Home Screen → <strong>+</strong> → <strong>Scriptable</strong> → choose <strong>Medium</strong> or <strong>Large</strong> → tap widget → select script <strong>YeDaily</strong>.</li>
    </ol>
    <button class="btn" id="copy-btn">Copy Installer Script</button>
    <a class="btn sec" href="/">Open Web App</a>
  </div>
  <pre id="code">${esc(installerCode)}</pre>
  <script>
    document.getElementById("copy-btn").onclick = async () => {
      const code = document.getElementById("code").textContent;
      await navigator.clipboard.writeText(code);
      document.getElementById("copy-btn").textContent = "Copied! Paste into Scriptable";
    };
  </script>
</body>
</html>`;
}

function createServer() {
  if (!fs.existsSync(path.join(DIST, "YeDaily.js"))) {
    build();
  }

  return http.createServer((req, res) => {
    const reqPath = (req.url || "/").split("?")[0];
    const proto = req.headers["x-forwarded-proto"] || "http";
    const hostHeader = req.headers.host || `localhost:${PORT}`;
    const baseUrl = `${proto}://${hostHeader}`;

    if (reqPath === "/health") {
      return send(res, 200, "application/json; charset=utf-8", JSON.stringify({ ok: true, app: "ye-daily" }));
    }
    if (reqPath === "/" || reqPath === "/index.html") {
      return send(res, 200, "text/html; charset=utf-8", fs.readFileSync(path.join(DIST_SUB, "ye_app.html")));
    }
    if (reqPath === "/install") {
      return send(res, 200, "text/html; charset=utf-8", renderInstallLanding(baseUrl));
    }
    if (reqPath === "/api/archive" || reqPath === "/ios/ye_archive.json") {
      return send(res, 200, "application/json; charset=utf-8", fs.readFileSync(path.join(DIST_SUB, "ye_archive.json")));
    }
    if (reqPath === "/api/avatars" || reqPath === "/ios/ye_avatars.json") {
      return send(res, 200, "application/json; charset=utf-8", fs.readFileSync(path.join(DIST_SUB, "ye_avatars.json")));
    }
    if (reqPath === "/ios/YeDaily.js") {
      return send(res, 200, "application/javascript; charset=utf-8", fs.readFileSync(path.join(DIST, "YeDaily.js")));
    }
    if (reqPath === "/ios/ye_app.html") {
      return send(res, 200, "text/html; charset=utf-8", fs.readFileSync(path.join(DIST_SUB, "ye_app.html")));
    }
    if (reqPath === "/ios/YeDaily_Install.js") {
      return send(res, 200, "application/javascript; charset=utf-8", generateInstallerScript(baseUrl));
    }

    return send(res, 404, "text/plain; charset=utf-8", "Not found");
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(PORT, HOST, () => {
    const ips = getLanIPs();
    console.log(`\nYE DAILY server listening on http://localhost:${PORT}`);
    console.log(`  - Web App Preview:   http://localhost:${PORT}/`);
    console.log(`  - iPhone Installer:  http://localhost:${PORT}/install`);
    if (ips.length > 0) {
      for (const ip of ips) {
        console.log(`  - LAN (for iPhone):  http://${ip}:${PORT}/install`);
      }
    }
    console.log("\nPress Ctrl+C to stop.\n");
  });
}

module.exports = { createServer };
