import { create } from 'zustand'
import type { LayoutNode, FormData } from '@/types'

type InspectorTab = 'layout' | 'forms'

interface InspectorStore {
  activeTab: InspectorTab
  layoutNodes: LayoutNode[]
  forms: FormData[]
  isLoadingLayout: boolean
  isLoadingForms: boolean
  expandedNodes: Set<string>
  highlightedSelector: string | null

  setActiveTab: (tab: InspectorTab) => void
  setLayoutNodes: (nodes: LayoutNode[]) => void
  setForms: (forms: FormData[]) => void
  setLoadingLayout: (loading: boolean) => void
  setLoadingForms: (loading: boolean) => void
  toggleNodeExpanded: (nodeId: string) => void
  setHighlightedSelector: (selector: string | null) => void
  clearInspectorData: () => void
}

export const useInspectorStore = create<InspectorStore>((set) => ({
  activeTab: 'layout',
  layoutNodes: [],
  forms: [],
  isLoadingLayout: false,
  isLoadingForms: false,
  expandedNodes: new Set<string>(),
  highlightedSelector: null,

  setActiveTab: (tab) => {
    set({ activeTab: tab })
  },

  setLayoutNodes: (nodes) => {
    set({ layoutNodes: nodes, isLoadingLayout: false })
  },

  setForms: (forms) => {
    set({ forms, isLoadingForms: false })
  },

  setLoadingLayout: (loading) => {
    set({ isLoadingLayout: loading })
  },

  setLoadingForms: (loading) => {
    set({ isLoadingForms: loading })
  },

  toggleNodeExpanded: (nodeId) => {
    set((state) => {
      const newExpanded = new Set(state.expandedNodes)
      if (newExpanded.has(nodeId)) {
        newExpanded.delete(nodeId)
      } else {
        newExpanded.add(nodeId)
      }
      return { expandedNodes: newExpanded }
    })
  },

  setHighlightedSelector: (selector) => {
    set({ highlightedSelector: selector })
  },

  clearInspectorData: () => {
    set({
      layoutNodes: [],
      forms: [],
      expandedNodes: new Set<string>(),
      highlightedSelector: null,
    })
  },
}))
