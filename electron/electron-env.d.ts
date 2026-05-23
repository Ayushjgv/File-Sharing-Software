/// <reference types="vite-plugin-electron/electron-env" />

declare namespace NodeJS {
  interface ProcessEnv {
    /**
     * The built directory structure
     *
     * ```tree
     * ├─┬─┬ dist
     * │ │ └── index.html
     * │ │
     * │ ├─┬ dist-electron
     * │ │ ├── main.js
     * │ │ └── preload.js
     * │
     * ```
     */
    APP_ROOT: string
    /** /dist/ or /public/ */
    VITE_PUBLIC: string
  }
}

type NetworkDevice = {
  id: string
  name: string
  host: string
  port: number
  addresses: string[]
}

type PublishResponse = {
  success: boolean
  name: string
  port: number
}

type IpcRendererApi = {
  on: import('electron').IpcRenderer['on']
  off: import('electron').IpcRenderer['off']
  send: import('electron').IpcRenderer['send']
  invoke: import('electron').IpcRenderer['invoke']
  getHostName(): Promise<string>
  publishHost(port: number, name: string): Promise<PublishResponse>
  getAllDevices(): Promise<NetworkDevice[]>
  onServiceUp(callback: (device: NetworkDevice) => void): () => void
  onServiceDown(callback: (device: NetworkDevice) => void): () => void
}

// Used in Renderer process, exposed in `preload.ts`
interface Window {
  ipcRenderer: IpcRendererApi
}
