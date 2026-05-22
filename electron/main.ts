import { app, BrowserWindow, ipcMain } from 'electron'
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import os from 'os'
import windowStateKeeper from 'electron-window-state';
import bonjour from 'bonjour';

const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const bj = bonjour();
let currentService: any = null;



process.env.APP_ROOT = path.join(__dirname, '..')
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null

function createWindow() {

  const mainWindowState = windowStateKeeper({
    defaultWidth: 850,
    defaultHeight: 700
  })

  win = new BrowserWindow({
    x: mainWindowState.x,
    y: mainWindowState.y,
    width: mainWindowState.width,
    height: mainWindowState.height,

    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
  })

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
  })
  win.webContents.openDevTools();

  mainWindowState.manage(win);

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})



app.whenReady().then(() => {
  createWindow();


  ipcMain.handle('getHostName', () => {
    return os.hostname();
  });

  ipcMain.handle('publishHost', async (event, port: number, name: string) => {
    if(currentService){
      currentService.stop();
      currentService = null;
      await new Promise(resolve =>
        setTimeout(resolve, 500)
      );
    }

    currentService = bj.publish({
      name: `${name}-${Date.now()}`,
      type: 'electron-share',
      port
    });

    return {
      success: true,
      name: currentService.name,
      port
    };
  });


  ipcMain.handle('getAllDevices', async (event) => {
    return new Promise((resolve) => {
      const devices:any[] = [];
      const browser = bj.find({
        type: 'electron-share'
      });
      browser.on('up', (service) => {
        devices.push({
          name: service.name,
          host: service.host,
          port: service.port,
          addresses: service.addresses,
        });
      });
      setTimeout(() => {
        browser.stop();
        resolve(devices);
      }, 3000);
    });
  });
})
