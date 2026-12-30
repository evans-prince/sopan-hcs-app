// Sopan for Windows and Mac: a safe window around the live app, so new versions arrive by themselves.
// The page gets no access to the computer: sandbox on, no Node, no preload script.
const { app, BrowserWindow, shell, Menu, session } = require('electron');
const path = require('path');
const SITE = process.env.SOPAN_TEST_SITE || 'https://princeevans.dev/sopan-hcs-app/';
const CODE = /^sopan:\/\/account\/([\w-]{1,60})\/?$/;
let win = null, waiting = null; // waiting: a sign-in code that came before the window was ready

const outside = u => { try { const x = new URL(u); if (['https:', 'http:', 'mailto:', 'upi:'].includes(x.protocol)) shell.openExternal(x.href); } catch {} };
const isApp = u => u.startsWith(SITE);
const isLogin = u => { try { const x = new URL(u); return x.pathname === '/login' && x.searchParams.has('challenge'); } catch { return false; } };

function open() {
  win = new BrowserWindow({ width: 1280, height: 860, minWidth: 380, minHeight: 560, title: 'Sopan', backgroundColor: '#F6F6F3', autoHideMenuBar: true, icon: path.join(__dirname, 'icon.png'),
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, webviewTag: false } });
  const w = win.webContents; w.setUserAgent(w.getUserAgent() + ' SopanDesktop/' + app.getVersion());
  // Google does not allow sign-in inside an app window, so it opens in the normal browser and comes back through sopan://
  w.on('will-navigate', (e, u) => { if (isApp(u)) return; e.preventDefault(); outside(isLogin(u) ? u + '&to=app' : u); });
  w.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; });
  w.on('did-fail-load', (e, code, text, url, main) => { if (main && code !== -3) win.loadFile(path.join(__dirname, 'offline.html')); });
  win.on('closed', () => { win = null; });
  win.loadURL(SITE + (waiting ? '#/account/' + waiting : '')); waiting = null;
}
function signedIn(link) {
  const code = CODE.exec(link || '')?.[1]; if (!code) return;
  if (!win) { waiting = code; if (app.isReady()) open(); return; }
  if (win.isMinimized()) win.restore(); win.focus(); win.loadURL(SITE + '#/account/' + code);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  if (process.defaultApp) app.setAsDefaultProtocolClient('sopan', process.execPath, [path.resolve(process.argv[1] || '.')]); else app.setAsDefaultProtocolClient('sopan');
  app.on('open-url', (e, u) => { e.preventDefault(); signedIn(u); });                                  // Mac
  app.on('second-instance', (e, argv) => { const l = argv.find(a => CODE.test(a)); if (l) signedIn(l); else if (win) { if (win.isMinimized()) win.restore(); win.focus(); } }); // Windows
  app.whenReady().then(() => {
    app.setAppUserModelId('dev.princeevans.sopan');
    const okay = new Set(['notifications', 'clipboard-sanitized-write', 'fullscreen']);
    session.defaultSession.setPermissionRequestHandler((wc, p, done) => done(okay.has(p) && isApp(wc.getURL())));
    session.defaultSession.setPermissionCheckHandler((wc, p, origin) => okay.has(p) && SITE.startsWith(origin));
    Menu.setApplicationMenu(Menu.buildFromTemplate([...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : [{ label: 'File', submenu: [{ role: 'quit' }] }]), { role: 'editMenu' },
      { label: 'View', submenu: [{ label: 'Reload', accelerator: 'CmdOrCtrl+R', click: () => win && (isApp(win.webContents.getURL()) ? win.reload() : win.loadURL(SITE)) }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' }] }, { role: 'windowMenu' }]));
    waiting ||= CODE.exec(process.argv.find(a => CODE.test(a)) || '')?.[1] || null; if (!win) open();
    app.on('activate', () => { if (!win) open(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
