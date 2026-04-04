import { create } from 'zustand'

export interface SessionSummary {
  id: string
  name?: string
  createdAt: string
  updatedAt: string
  pageCount: number
  screenshotCount: number
  linkCount: number
  formCount: number
}

interface SessionStore {
  sessions: SessionSummary[]
  isLoading: boolean
  error: string | null

  setSessions: (sessions: SessionSummary[]) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  removeSession: (sessionId: string) => void
  updateSessionName: (sessionId: string, name: string) => void
}

export const useSessionStore = create<SessionStore>((set) => ({
  sessions: [],
  isLoading: false,
  error: null,

  setSessions: (sessions) => set({ sessions }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),

  removeSession: (sessionId) =>
    set((state) => ({
      sessions: state.sessions.filter((s) => s.id !== sessionId),
    })),

  updateSessionName: (sessionId, name) =>
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === sessionId ? { ...s, name } : s
      ),
    })),
}))
