#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src");
const DATA = path.join(ROOT, "data");
const DIST = path.join(ROOT, "dist");
const DIST_SUB = path.join(DIST, "YeDaily");

function readUtf8(p) {
  return fs.readFileSync(p, "utf8");
}

function build() {
  fs.mkdirSync(DIST_SUB, { recursive: true });

  const archiveSrc = path.join(DATA, "ye_archive.json");
  if (!fs.existsSync(archiveSrc)) {
    throw new Error(`Missing ${archiveSrc}. Run 'python scripts/build_archive.py --offline' first.`);
  }
  const avatarsSrc = path.join(DATA, "ye_avatars.json");
  const avatarsJsonStr = fs.existsSync(avatarsSrc)
    ? readUtf8(avatarsSrc)
    : JSON.stringify({ version: 1, eras: {} });

  const engineJs = readUtf8(path.join(SRC, "engine.js"));
  const parserJs = readUtf8(path.join(SRC, "schedule_parser.js"));
  const geminiJs = readUtf8(path.join(SRC, "gemini.js"));
  const insightsJs = readUtf8(path.join(SRC, "insights.js"));
  const shareStudioJs = readUtf8(path.join(SRC, "share_studio.js"));
  const widgetJs = readUtf8(path.join(SRC, "widget.js"));
  const hostJs = readUtf8(path.join(SRC, "YeDaily.host.js"));

  const appHtmlTpl = readUtf8(path.join(SRC, "ui", "app.html"));
  const appCss = readUtf8(path.join(SRC, "ui", "app.css"));
  const appJs = readUtf8(path.join(SRC, "ui", "app.js"));

  // 1. Build dist/YeDaily.js (Scriptable single-file host + widget + engine)
  const inlinedModules = [
    "// --- [module: engine.js] ---",
    engineJs,
    "// --- [module: schedule_parser.js] ---",
    parserJs,
    "// --- [module: gemini.js] ---",
    geminiJs,
    "// --- [module: widget.js] ---",
    widgetJs,
  ].join("\n\n");

  const finalHostJs = hostJs.replace("/* __INLINED_MODULES__ */", () => inlinedModules);
  const hostOutPath = path.join(DIST, "YeDaily.js");
  fs.writeFileSync(hostOutPath, finalHostJs, "utf8");

  // 2. Build dist/YeDaily/ye_app.html (100% self-contained offline WebView & Browser UI with era avatars & EN/RU insights)
  const inlinedAppScripts = [
    `<script>window.YeAvatars = ${avatarsJsonStr};</script>`,
    `<script>\n${engineJs}\n</script>`,
    `<script>\n${parserJs}\n</script>`,
    `<script>\n${geminiJs}\n</script>`,
    `<script>\n${insightsJs}\n</script>`,
    `<script>\n${shareStudioJs}\n</script>`,
    `<script>\n${appJs}\n</script>`,
  ].join("\n");

  const finalHtml = appHtmlTpl
    .replace("<!-- __INLINED_CSS__ -->", () => `<style>\n${appCss}\n</style>`)
    .replace("<!-- __INLINED_JS__ -->", () => inlinedAppScripts);

  const htmlOutPath = path.join(DIST_SUB, "ye_app.html");
  fs.writeFileSync(htmlOutPath, finalHtml, "utf8");

  // 3. Copy dist/YeDaily/ye_archive.json & ye_avatars.json
  const archiveOutPath = path.join(DIST_SUB, "ye_archive.json");
  fs.copyFileSync(archiveSrc, archiveOutPath);
  const avatarsOutPath = path.join(DIST_SUB, "ye_avatars.json");
  fs.writeFileSync(avatarsOutPath, avatarsJsonStr, "utf8");

  // 4. Build dist/YeDaily_Install.js (tiny 1-run Scriptable installer for Wi-Fi or Azure)
  const installerJs = generateInstallerScript("http://YOUR_PC_OR_AZURE_IP:8787");
  const installerOutPath = path.join(DIST, "YeDaily_Install.js");
  fs.writeFileSync(installerOutPath, installerJs, "utf8");

  const sizes = {
    "YeDaily.js": fs.statSync(hostOutPath).size,
    "YeDaily/ye_app.html": fs.statSync(htmlOutPath).size,
    "YeDaily/ye_archive.json": fs.statSync(archiveOutPath).size,
    "YeDaily/ye_avatars.json": fs.statSync(avatarsOutPath).size,
    "YeDaily_Install.js": fs.statSync(installerOutPath).size,
  };
  console.log("[build_dist] Built YE DAILY release bundle in:", DIST);
  for (const [k, v] of Object.entries(sizes)) {
    console.log(`  - ${k}: ${(v / 1024).toFixed(1)} KB`);
  }
}

function generateInstallerScript(serverUrl) {
  return `// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: blue; icon-glyph: cloud-download-alt;
// YE DAILY — 1-Tap Installer / Updater for Scriptable (iOS)
// Works over local Wi-Fi from Windows OR from your Azure server.

const SERVER_URL = ${JSON.stringify(serverUrl)};

(async () => {
  let fm;
  try {
    fm = FileManager.iCloud();
    fm.documentsDirectory();
  } catch (_) {
    fm = FileManager.local();
  }

  const root = fm.documentsDirectory();
  const subDir = fm.joinPath(root, "YeDaily");
  if (!fm.fileExists(subDir)) fm.createDirectory(subDir, true);

  const files = [
    { url: SERVER_URL + "/ios/YeDaily.js", dest: fm.joinPath(root, "YeDaily.js") },
    { url: SERVER_URL + "/ios/ye_app.html", dest: fm.joinPath(subDir, "ye_app.html") },
    { url: SERVER_URL + "/ios/ye_archive.json", dest: fm.joinPath(subDir, "ye_archive.json") },
    { url: SERVER_URL + "/ios/ye_avatars.json", dest: fm.joinPath(subDir, "ye_avatars.json") },
  ];

  const ok = [];
  for (const f of files) {
    const req = new Request(f.url);
    req.timeoutInterval = 30;
    const text = await req.loadString();
    if (!text || text.length < 100) {
      throw new Error("Download failed or empty response: " + f.url);
    }
    fm.writeString(f.dest, text);
    ok.push(f.dest.split("/").pop() + " (" + Math.round(text.length / 1024) + " KB)");
  }

  const alert = new Alert();
  alert.title = "YE DAILY Installed";
  alert.message = "Saved to Scriptable:\\n" + ok.join("\\n") + "\\n\\nNow run 'YeDaily' or add a Scriptable widget to your Home Screen!";
  alert.addAction("Done");
  await alert.presentAlert();
  Script.complete();
})().catch(async (err) => {
  const alert = new Alert();
  alert.title = "Install Failed";
  alert.message = String(err && err.message ? err.message : err) + "\\n\\nCheck SERVER_URL and make sure iPhone & server can connect.";
  alert.addCancelAction("OK");
  await alert.presentAlert();
  Script.complete();
});
`;
}

if (require.main === module) {
  build();
}

module.exports = { build, generateInstallerScript };
