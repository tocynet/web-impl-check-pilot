import { create } from 'zustand'

export interface PermissionRequest {
  id: string
  sessionId: string
  toolName: string
  toolUseId: string
  input: Record<string, unknown>
  description: string
  status: 'pending' | 'approved' | 'denied'
  createdAt: string
}

interface PermissionStore {
  pendingRequests: PermissionRequest[]
  addRequest: (request: PermissionRequest) => void
  removeRequest: (id: string) => void
  clearRequests: () => void
}

export const usePermissionStore = create<PermissionStore>((set) => ({
  pendingRequests: [],

  addRequest: (request) => {
    set((state) => ({
      pendingRequests: [...state.pendingRequests, request],
    }))
  },

  removeRequest: (id) => {
    set((state) => ({
      pendingRequests: state.pendingRequests.filter((r) => r.id !== id),
    }))
  },

  clearRequests: () => {
    set({ pendingRequests: [] })
  },
}))
