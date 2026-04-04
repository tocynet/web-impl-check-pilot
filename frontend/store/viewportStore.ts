import { create } from 'zustand'
import type { ViewportPreset } from '@/types'

interface ViewportStore {
  currentViewport: ViewportPreset | null
  customWidth: number
  customHeight: number
  isChanging: boolean
  recentViewports: ViewportPreset[]

  setCurrentViewport: (preset: ViewportPreset | null) => void
  setCustomSize: (width: number, height: number) => void
  setChangingStatus: (status: boolean) => void
  addRecentViewport: (preset: ViewportPreset) => void
  resetViewport: () => void
}

export const useViewportStore = create<ViewportStore>((set) => ({
  currentViewport: null,
  customWidth: 1280,
  customHeight: 720,
  isChanging: false,
  recentViewports: [],

  setCurrentViewport: (preset) => {
    set({ currentViewport: preset })
  },

  setCustomSize: (width, height) => {
    set({ customWidth: width, customHeight: height })
  },

  setChangingStatus: (status) => {
    set({ isChanging: status })
  },

  addRecentViewport: (preset) => {
    set((state) => {
      const filtered = state.recentViewports.filter((p) => p.id !== preset.id)
      return {
        recentViewports: [preset, ...filtered].slice(0, 5),
      }
    })
  },

  resetViewport: () => {
    set({ currentViewport: null })
  },
}))
