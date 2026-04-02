import { create } from 'zustand'
import type { ConnectionStatus } from '@/types'

interface ConnectionStore {
  status: ConnectionStatus
  browserConnected: boolean
  currentUrl: string | null
  sessionId: string | null

  setStatus: (status: ConnectionStatus) => void
  setBrowserStatus: (connected: boolean, url?: string) => void
  setSessionId: (id: string | null) => void
}

export const useConnectionStore = create<ConnectionStore>((set) => ({
  status: 'disconnected',
  browserConnected: false,
  currentUrl: null,
  sessionId: null,

  setStatus: (status) => {
    set({ status })
  },

  setBrowserStatus: (connected, url) => {
    set({ browserConnected: connected, currentUrl: url || null })
  },

  setSessionId: (id) => {
    set({ sessionId: id })
  },
}))
