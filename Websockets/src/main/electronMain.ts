import path from "path";
import { existsSync } from "fs";
import { app, BrowserWindow, dialog, ipcMain, Menu, shell, Tray } from "electron";
import { fileURLToPath, pathToFileURL } from "url";
import { Bridge } from "./bridge";

const legacyScriptAssets = new Set([
  "JS/jquery.textfill.js",
  "JS/rl-websocket.js",
  "JS/tempWS.js",
  "JS/OBS.js",
  "JS/controller.js",
  "JS/series_setup.js"
]);
let mainWindow: BrowserWindow | undefined;
let bridge: Bridge | undefined;
let tray: Tray | undefined;
let isQuitting = false;

function getApplicationIconPath(): string {
  return app.isPackaged
    ? path.join(process.resourcesPath, "legacy-ui", "Images", "rli_logo.ico")
    : path.resolve(app.getAppPath(), "..", "Images", "rli_logo.ico");
}

function getUserLogoDirectory(): string {
  return path.join(app.getPath("userData"), "Images", "teams");
}

function isManagedLogoFileUrl(assetPath: string): boolean {
  try {
    const logoPath = path.resolve(fileURLToPath(assetPath));
    const relativePath = path.relative(path.resolve(getUserLogoDirectory()), logoPath);
    return relativePath !== "" &&
      !relativePath.startsWith(`..${path.sep}`) &&
      relativePath !== ".." &&
      !path.isAbsolute(relativePath) &&
      /^[a-zA-Z0-9_-]+\.(png|jpe?g|gif|webp)$/i.test(relativePath);
  } catch {
    return false;
  }
}

ipcMain.handle("legacy-asset-url", (_event, assetPath: string) => {
  if (typeof assetPath !== "string") {
    throw new Error("Invalid broadcast control asset.");
  }

  if (assetPath.startsWith("file:")) {
    if (!isManagedLogoFileUrl(assetPath)) {
      throw new Error("Unknown broadcast control asset.");
    }
    return assetPath;
  }

  const isScriptAsset = legacyScriptAssets.has(assetPath);
  const isLogoAsset = assetPath === "Images/rli_logo.png";
  const isTeamLogoAsset = /^Images\/teams\/[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(assetPath);
  if (!isScriptAsset && !isLogoAsset && !isTeamLogoAsset) {
    throw new Error("Unknown broadcast control asset.");
  }

  const legacyUiRoot = app.isPackaged
    ? path.join(process.resourcesPath, "legacy-ui")
    : path.resolve(app.getAppPath(), "..");
  return pathToFileURL(path.join(legacyUiRoot, ...assetPath.split("/"))).toString();
});

ipcMain.handle("open-overlay-pages-folder", async () => {
  const overlayPagesDirectory = app.isPackaged
    ? path.join(path.dirname(process.execPath), "Overlay Pages")
    : path.resolve(app.getAppPath(), "..");
  if (!existsSync(overlayPagesDirectory)) {
    throw new Error(`Overlay pages folder does not exist: ${overlayPagesDirectory}`);
  }

  const error = await shell.openPath(overlayPagesDirectory);
  if (error) {
    throw new Error(`Unable to open overlay pages folder: ${error}`);
  }
});

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 1000,
    minWidth: 1200,
    minHeight: 800,
    title: "Rocket League Broadcast Control",
    icon: getApplicationIconPath(),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(app.getAppPath(), "src/renderer/index.html"));

  bridge?.attachWindow(mainWindow);
}

function createTray(): void {
  tray = new Tray(getApplicationIconPath());
  tray.setToolTip("RL to SOS Converter");
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: "Show",
        click: () => {
          mainWindow?.show();
          mainWindow?.focus();
        }
      },
      {
        label: "Quit",
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ])
  );
  tray.on("click", () => {
    mainWindow?.show();
    mainWindow?.focus();
  });
}

app.whenReady().then(async () => {
  try {
    bridge = new Bridge(app.getPath("userData"));
    await bridge.start();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    dialog.showErrorBox(
      "Unable to start broadcast services",
      `${message}\n\nClose any other app using ports 49122 or 49322, then try again.`
    );
    bridge?.stop();
    app.quit();
    return;
  }

  Menu.setApplicationMenu(null);
  createTray();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("before-quit", () => {
  isQuitting = true;
  bridge?.stop();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
