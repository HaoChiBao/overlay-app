// main.js
const {
  app,
  BrowserWindow,
  screen,
  ipcMain,
  globalShortcut,
  Menu,
} = require("electron");
const path = require("path");

let DEBUG = false;
// DEBUG = true

let win;
const TOP_MARGIN = 10; // pixels down from the top of the display's work area

function topCenterRectOnDisplay(display, width, height) {
  const wa = display.workArea; // avoids taskbar/dock
  const x = Math.round(wa.x + (wa.width - width) / 2);
  const y = Math.max(wa.y + TOP_MARGIN, wa.y); // stick to top + small margin
  return { x, y, width, height };
}

function createWindow() {
  win = new BrowserWindow({
    width: 420,
    height: 50,
    frame: false,
    transparent: true,
    backgroundColor: "rgba(0, 0, 0, 0)",
    resizable: false,
    movable: true,
    skipTaskbar: true,
    // Set to false if you want a true HUD that won’t be focusable (helps avoid share lists)
    focusable: true, // <- flip to false for “stealth overlay” mode
    acceptFirstMouse: true,
    alwaysOnTop: true,
    hasShadow: false,
    fullscreenable: false,
    minimizable: false,
    useContentSize: false,
    type: 'panel', // Helps macOS treat this as a floating panel
    webPreferences: {
      backgroundThrottling: false,
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "src", "preload.js"),
    },
  });

  // 1) Block screen capture of this window (Zoom/Meet/OBS etc. will show black or omit it)
  win.setContentProtection(true);

  // 2) Hide Dock icon on macOS to reduce visibility in pickers
  if (process.platform === 'darwin' && app.dock) app.dock.hide();

  // Place top-center
  const [w, h] = win.getSize();
  const primary = screen.getPrimaryDisplay();
  win.setBounds(topCenterRectOnDisplay(primary, w, h), false);

  win.setIgnoreMouseEvents(false);
  
  // Apply initial settings
  const enforceOverlay = () => {
    if (!win || win.isDestroyed()) return;
    win.setAlwaysOnTop(true, "screen-saver");
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  };

  win.once('ready-to-show', enforceOverlay);
  
  // Heartbeat: Re-apply settings every 2 seconds to handle desktop switches
  setInterval(enforceOverlay, 2000);
  
  // Initial apply
  enforceOverlay();

  win.loadFile("src/index.html");

  if (DEBUG) win.webContents.openDevTools({ mode: "detach" });

  win.on("resize", () => {
    const [cw, ch] = win.getSize();
    console.log(`[main] resized to: ${cw}x${ch}`);
  });
}

/** Instant resize + recenter (top, horizontally centered) on current display. */
ipcMain.handle("toggle-window-size", (_evt, args = {}) => {
  if (!win) return { error: "no-window" };

  const [curW, curH] = win.getSize();

  const wantW = Number(args.width);
  const wantH = Number(args.height);

  // Guard against NaN: fall back to current size if not provided/invalid
  const safeW = Number.isFinite(wantW) ? wantW : curW;
  const safeH = Number.isFinite(wantH) ? wantH : curH;

  const target = [Math.max(1, safeW), Math.max(1, safeH)];

  const currentDisplay = screen.getDisplayMatching(win.getBounds());
  const rect = topCenterRectOnDisplay(currentDisplay, target[0], target[1]);

  const wasResizable = win.isResizable();
  if (!wasResizable) win.setResizable(true);

  // Instant jump to top-center (no animation)
  win.setBounds(rect, false);

  if (!wasResizable) win.setResizable(false);

  const after = win.getSize();
  console.log(
    `[main] after resize (top-center): ${after[0]}x${after[1]} @ (${rect.x},${rect.y})`
  );
  return {
    from: [curW, curH],
    to: after,
    requested: target,
    at: [rect.x, rect.y],
  };
});

app.whenReady().then(() => {
  // Remove default menu (prevents built-in Cmd/Ctrl+W "Close")
  Menu.setApplicationMenu(Menu.buildFromTemplate([]));

  // Block Cmd/Ctrl+W explicitly
  const ok = globalShortcut.register("CommandOrControl+W", () => {
    if (win) console.log("[main] Blocked CommandOrControl+W");
  });
  if (!ok)
    console.warn("[main] Failed to register CommandOrControl+W shortcut");

  createWindow();
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

app.on("window-all-closed", () => app.quit());
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
