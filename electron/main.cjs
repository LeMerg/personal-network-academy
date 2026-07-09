/**
 * Processus principal Electron.
 *
 * En développement (npm run app:dev) : charge le serveur Vite (localhost:5173).
 * Empaquetée : sert l'app via le protocole app:// — l'interface depuis dist/ (dans l'asar),
 * et le contenu pédagogique depuis resources/content (fichiers en clair, modifiables).
 */
const { app, BrowserWindow, protocol, net, shell } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");

const DEV_URL = process.env.PNA_DEV_URL || "http://localhost:5173";
const isDev = !app.isPackaged;

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function resolveRequestPath(pathname) {
  const decoded = decodeURIComponent(pathname).replace(/^\/+/, "");

  // Contenu pédagogique : fichiers en clair dans resources/, modifiables sans rebuild complet.
  if (decoded === "content-manifest.json" || decoded.startsWith("content/")) {
    const external = path.join(process.resourcesPath, decoded);
    if (fs.existsSync(external)) return external;
  }

  const distDir = path.join(__dirname, "..", "dist");
  const candidate = path.join(distDir, decoded);
  if (
    decoded !== "" &&
    candidate.startsWith(distDir) &&
    fs.existsSync(candidate) &&
    fs.statSync(candidate).isFile()
  ) {
    return candidate;
  }
  return path.join(distDir, "index.html");
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 1000,
    minHeight: 640,
    backgroundColor: "#09090b",
    autoHideMenuBar: true,
    title: "Personal Network Academy",
    icon: isDev
      ? path.join(__dirname, "..", "build", "icon.ico")
      : path.join(process.resourcesPath, "icon.ico"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Les liens externes s'ouvrent dans le navigateur, jamais dans l'app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("http")) void shell.openExternal(url);
    return { action: "deny" };
  });

  win.webContents.on("console-message", (_event, level, message) => {
    if (level >= 2) console.log(`[renderer:${level === 3 ? "error" : "warn"}] ${message}`);
  });
  win.webContents.on("did-finish-load", () => {
    console.log("[main] fenêtre chargée : " + win.webContents.getURL());
  });

  if (isDev) {
    void win.loadURL(DEV_URL);
  } else {
    void win.loadURL("app://local/index.html");
  }
  return win;
}

app.whenReady().then(() => {
  if (!isDev) {
    protocol.handle("app", (request) => {
      const { pathname } = new URL(request.url);
      const filePath = resolveRequestPath(pathname);
      return net.fetch(pathToFileURL(filePath).toString());
    });
  }
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  app.quit();
});
