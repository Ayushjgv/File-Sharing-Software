declare module 'bonjour' {
  export type BonjourService = {
    name: string
    host: string
    port: number
    addresses: string[]
  }

  export type BonjourBrowser = {
    on(event: 'up' | 'down', listener: (service: BonjourService) => void): BonjourBrowser
    stop(): void
  }

  export type PublishedBonjourService = {
    on(event: 'up', listener: () => void): PublishedBonjourService
    on(event: 'error', listener: (error: unknown) => void): PublishedBonjourService
    stop(): void
  }

  export type BonjourInstance = {
    find(options: { type: string }): BonjourBrowser
    publish(options: { name: string; type: string; port: number }): PublishedBonjourService
  }

  export default function bonjour(): BonjourInstance
}
