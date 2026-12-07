// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: blue; icon-glyph: cloud-download-alt;
// YE DAILY — 1-Tap Installer / Updater for Scriptable (iOS)
// Works over local Wi-Fi from Windows OR from your Azure server.

const SERVER_URL = "http://YOUR_PC_OR_AZURE_IP:8787";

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
  alert.message = "Saved to Scriptable:\n" + ok.join("\n") + "\n\nNow run 'YeDaily' or add a Scriptable widget to your Home Screen!";
  alert.addAction("Done");
  await alert.presentAlert();
  Script.complete();
})().catch(async (err) => {
  const alert = new Alert();
  alert.title = "Install Failed";
  alert.message = String(err && err.message ? err.message : err) + "\n\nCheck SERVER_URL and make sure iPhone & server can connect.";
  alert.addCancelAction("OK");
  await alert.presentAlert();
  Script.complete();
});
