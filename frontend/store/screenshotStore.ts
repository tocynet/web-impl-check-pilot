import { create } from 'zustand'
import type { Screenshot } from '@/types'

interface ScreenshotStore {
  screenshots: Screenshot[]
  selectedId: string | null
  isDrawerOpen: boolean

  addScreenshot: (screenshot: Screenshot) => void
  selectScreenshot: (id: string | null) => void
  deleteScreenshot: (id: string) => void
  deleteAllScreenshots: () => void
  toggleDrawer: () => void
  setDrawerOpen: (open: boolean) => void
  setScreenshots: (screenshots: Screenshot[]) => void
}

export const useScreenshotStore = create<ScreenshotStore>((set) => ({
  screenshots: [],
  selectedId: null,
  isDrawerOpen: false,

  addScreenshot: (screenshot) => {
    set((state) => ({
      screenshots: [screenshot, ...state.screenshots],
      selectedId: screenshot.id,
    }))
  },

  selectScreenshot: (id) => {
    set({ selectedId: id })
  },

  deleteScreenshot: (id) => {
    set((state) => ({
      screenshots: state.screenshots.filter((s) => s.id !== id),
      selectedId: state.selectedId === id ? null : state.selectedId,
    }))
  },

  deleteAllScreenshots: () => {
    set({ screenshots: [], selectedId: null })
  },

  toggleDrawer: () => {
    set((state) => ({ isDrawerOpen: !state.isDrawerOpen }))
  },

  setDrawerOpen: (open) => {
    set({ isDrawerOpen: open })
  },

  setScreenshots: (screenshots) => {
    set({ screenshots, selectedId: screenshots.length > 0 ? screenshots[0].id : null })
  },
}))
