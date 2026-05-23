import { app, BrowserWindow, ipcMain } from 'electron'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import os from 'os'
import windowStateKeeper from 'electron-window-state';
import bonjour from 'bonjour';
import type { BonjourService, PublishedBonjourService } from 'bonjour';

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const bj = bonjour();
let currentService: PublishedBonjourService | null = null;

type NetworkDevice = {
  id: string
  name: string
  host: string
  port: number
  addresses: string[]
}

function mapServiceToDevice(service: BonjourService): NetworkDevice {
  return {
    id: `${service.name}-${service.host}-${service.port}`,
    name: service.name,
    host: service.host,
    port: service.port,
    addresses: service.addresses,
  }
}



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



//bonjour send signals

const browser = bj.find({ type: 'http' });

browser.on('up', (service) => {
  console.log('Service up:', service);
  win?.webContents.send('service-up', mapServiceToDevice(service));
});

browser.on('down', (service) => {
  console.log('Service down:', service);
  win?.webContents.send('service-down', mapServiceToDevice(service));
});







app.whenReady().then(() => {
  createWindow();


  ipcMain.handle('getHostName', () => {
    return os.hostname();
  });

  ipcMain.handle(
    'publishHost',
    async (_event, port: number, name: string) => {
      try {
        if (currentService) {
          currentService.stop();
          currentService = null;

          await new Promise(resolve => setTimeout(resolve, 500));
        }

        const serviceName = `${name}-${Date.now()}`;

        currentService = bj.publish({
          name: serviceName,
          type: 'http',
          port,
        });

        await new Promise<void>((resolve, reject) => {
          currentService!.on('up', () => resolve());
          currentService!.on('error', reject);
        });

        return {
          success: true,
          name: serviceName,
          port,
        };
      } catch (err) {
        console.error(err);

        return {
          success: false,
          name: err instanceof Error ? err.message : 'Unknown publish error',
          port,
        };
      }
    }
  );

  ipcMain.handle('getAllDevices', async () => {
    return new Promise<NetworkDevice[]>((resolve) => {
      const devices: NetworkDevice[] = [];
      const browser = bj.find({
        type: 'http'
      });
      browser.on('up', (service) => {
        const device = mapServiceToDevice(service);

        if (!devices.some((existingDevice) => existingDevice.id === device.id)) {
          devices.push(device);
        }
      });
      browser.on('down', (service) => {
        const device = mapServiceToDevice(service);
        const index = devices.findIndex((existingDevice) => existingDevice.id === device.id);

        if (index !== -1) {
          devices.splice(index, 1);
        }
      })
      setTimeout(() => {
        browser.stop();
        resolve(devices);
      }, 3000);
    });
  });




});
