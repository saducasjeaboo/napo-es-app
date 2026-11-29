/**
 * Napo ES desktop shell.
 *
 * One implementation, three apps: the public site, the admin panel and (from
 * its own repository) NES Dev. `scripts/prepare.js` copies the chosen
 * `src/targets/<name>.json` to `src/app-config.json` before electron-builder
 * runs, so each installer carries exactly one target and nothing else.
 *
 * The window loads the live site in the visitor's own Chromium, which keeps
 * sessions, uploads and service-worker caching behaving exactly as they do in
 * a browser. Everything that is not the school's own site opens in the normal
 * browser instead, where the visitor is actually signed in to GitHub, Gmail
 * and the rest.
 */
const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'app-config.json'), 'utf8'));
const OFFLINE_PAGE = path.join(__dirname, 'offline.html');
const site = new URL(config.url);
const siteHost = site.host;

let mainWindow = null;

app.setAppUserModelId(config.appId);

/**
 * Hands a link to Windows: the visitor's browser for http(s), their mail or
 * phone app for mailto:/tel:. Anything else (file:, about:, …) is ignored.
 */
function openExternally(url) {
  if (/^(https?:|mailto:|tel:)/i.test(url)) shell.openExternal(url);
}

/** True when `url` belongs to the school's own site (either scheme). */
function isSiteUrl(url) {
  try {
    const parsed = new URL(url);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && parsed.host === siteHost;
  } catch (err) {
    return false;
  }
}

function loadSite() {
  if (!mainWindow) return;
  mainWindow.loadURL(config.url);
}

function showOffline() {
  if (!mainWindow) return;
  mainWindow.loadFile(OFFLINE_PAGE, {
    query: { url: config.url, app: config.title },
  });
}

function showAbout() {
  dialog.showMessageBox(mainWindow, {
    type: 'info',
    title: 'About ' + config.title,
    message: config.title,
    detail:
      'Version ' + app.getVersion() + '\n' + config.url +
      '\n\n© ' + new Date().getFullYear() + ' Napo Elementary School',
    buttons: ['OK'],
    noLink: true,
  });
}

function buildMenu() {
  return Menu.buildFromTemplate([
    {
      label: 'File',
      submenu: [
        { label: 'Home', accelerator: 'CmdOrCtrl+H', click: loadSite },
        {
          label: 'Open ' + siteHost + ' in browser',
          click: () => shell.openExternal(config.url),
        },
        { type: 'separator' },
        { role: 'close' },
        { role: 'quit' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Help',
      submenu: [{ label: 'About ' + config.title, click: showAbout }],
    },
  ]);
}

function createWindow() {
  const windowSize = config.window || {};

  mainWindow = new BrowserWindow({
    width: windowSize.width || 1280,
    height: windowSize.height || 860,
    minWidth: 900,
    minHeight: 600,
    title: config.title,
    backgroundColor: config.background || '#ffffff',
    icon: path.join(__dirname, '..', config.icon),
    useContentSize: true,
    autoHideMenuBar: false,
    webPreferences: {
      // Each app keeps its own cookies, so signing in to the admin panel does
      // not sign the public app in, and vice versa.
      partition: 'persist:' + config.partition,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });

  mainWindow.setMenu(buildMenu());

  const contents = mainWindow.webContents;

  // target="_blank" links: stay inside the app for the school's own pages,
  // hand everything else to the real browser.
  contents.setWindowOpenHandler(({ url }) => {
    if (isSiteUrl(url)) {
      contents.loadURL(url);
    } else {
      openExternally(url);
    }
    return { action: 'deny' };
  });

  contents.on('will-navigate', (event, url) => {
    if (isSiteUrl(url)) return;
    event.preventDefault();
    openExternally(url);
  });

  // Losing the connection should look like the school's app, not like Chrome.
  contents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame) return;
    if (errorCode === -3) return; // aborted because a redirect took over
    showOffline();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  loadSite();
}

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
