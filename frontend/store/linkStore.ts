import { create } from 'zustand'
import type { ExtractedLink, PageTransition, LinkMap } from '@/types'

interface LinkStore {
  links: ExtractedLink[]
  transitions: PageTransition[]
  isExtracting: boolean
  isCrawling: boolean
  crawlProgress: { current: number; total: number }
  currentUrl: string | null

  setLinks: (links: ExtractedLink[]) => void
  addLink: (link: ExtractedLink) => void
  addTransition: (transition: PageTransition) => void
  setExtractingStatus: (status: boolean) => void
  setCrawlingStatus: (status: boolean) => void
  setCrawlProgress: (progress: { current: number; total: number }) => void
  setCurrentUrl: (url: string | null) => void
  updateLinkScreenshot: (linkId: string, screenshotId: string) => void
  clearLinks: () => void
  exportLinkMap: (sessionId: string) => LinkMap
}

export const useLinkStore = create<LinkStore>((set, get) => ({
  links: [],
  transitions: [],
  isExtracting: false,
  isCrawling: false,
  crawlProgress: { current: 0, total: 0 },
  currentUrl: null,

  setLinks: (links) => {
    set({ links })
  },

  addLink: (link) => {
    set((state) => ({
      links: [...state.links, link],
    }))
  },

  addTransition: (transition) => {
    set((state) => ({
      transitions: [...state.transitions, transition],
    }))
  },

  setExtractingStatus: (status) => {
    set({ isExtracting: status })
  },

  setCrawlingStatus: (status) => {
    set({ isCrawling: status })
  },

  setCrawlProgress: (progress) => {
    set({ crawlProgress: progress })
  },

  setCurrentUrl: (url) => {
    set({ currentUrl: url })
  },

  updateLinkScreenshot: (linkId, screenshotId) => {
    set((state) => ({
      links: state.links.map((link) =>
        link.id === linkId ? { ...link, screenshotId } : link
      ),
    }))
  },

  clearLinks: () => {
    set({
      links: [],
      transitions: [],
      crawlProgress: { current: 0, total: 0 },
    })
  },

  exportLinkMap: (sessionId) => {
    const state = get()
    return {
      sessionId,
      baseUrl: state.currentUrl || '',
      links: state.links,
      transitions: state.transitions,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
  },
}))
