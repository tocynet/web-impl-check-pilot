import { create } from 'zustand'
import type { PageData, Screenshot, LayoutNode, FormData, FormInputHistory } from '@/types'

interface PageStore {
  // 全ページデータ (URL -> PageData)
  pages: Record<string, PageData>
  // 現在選択中のページURL
  selectedPageUrl: string | null
  // 現在アクティブな（ブラウザで開いている）ページURL
  activePageUrl: string | null

  // ページ操作
  setPages: (pages: Record<string, PageData>) => void
  addPage: (url: string, title?: string) => void
  selectPage: (url: string | null) => void
  setActivePageUrl: (url: string | null) => void

  // ページデータの更新
  addScreenshotToPage: (url: string, screenshot: Screenshot) => void
  updatePageLayoutNodes: (url: string, nodes: LayoutNode[]) => void
  updatePageForms: (url: string, forms: FormData[]) => void
  addPageFormInputHistory: (url: string, history: FormInputHistory) => void
  updatePageTitle: (url: string, title: string) => void

  // ユーティリティ
  getPage: (url: string) => PageData | undefined
  getSelectedPage: () => PageData | undefined
  getActivePage: () => PageData | undefined
  getPageList: () => PageData[]
  clearPages: () => void
}

// URLを正規化
function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'file:') {
      return parsed.pathname
    }
    return `${parsed.origin}${parsed.pathname}${parsed.search}`.replace(/\/+$/, '')
  } catch {
    return url
  }
}

// 空のページデータを作成
function createEmptyPage(url: string): PageData {
  return {
    url: normalizeUrl(url),
    lastVisited: new Date(),
    screenshots: [],
    layoutNodes: [],
    forms: [],
    formInputHistory: [],
  }
}

export const usePageStore = create<PageStore>((set, get) => ({
  pages: {},
  selectedPageUrl: null,
  activePageUrl: null,

  setPages: (pages) => set({ pages }),

  addPage: (url, title) => {
    const normalizedUrl = normalizeUrl(url)
    set((state) => {
      // 既に存在する場合は何もしない
      if (state.pages[normalizedUrl]) {
        return state
      }
      const newPage = createEmptyPage(normalizedUrl)
      if (title) {
        newPage.title = title
      }
      return {
        pages: {
          ...state.pages,
          [normalizedUrl]: newPage,
        },
      }
    })
  },

  selectPage: (url) => set({ selectedPageUrl: url ? normalizeUrl(url) : null }),

  setActivePageUrl: (url) => {
    const normalizedUrl = url ? normalizeUrl(url) : null
    set((state) => {
      // アクティブページが変わったら、そのページがなければ作成
      if (normalizedUrl && !state.pages[normalizedUrl]) {
        return {
          activePageUrl: normalizedUrl,
          selectedPageUrl: normalizedUrl,
          pages: {
            ...state.pages,
            [normalizedUrl]: createEmptyPage(normalizedUrl),
          },
        }
      }
      return { activePageUrl: normalizedUrl, selectedPageUrl: normalizedUrl }
    })
  },

  addScreenshotToPage: (url, screenshot) => {
    const normalizedUrl = normalizeUrl(url)
    set((state) => {
      const page = state.pages[normalizedUrl] || createEmptyPage(normalizedUrl)
      return {
        pages: {
          ...state.pages,
          [normalizedUrl]: {
            ...page,
            screenshots: [...page.screenshots, screenshot],
            lastVisited: new Date(),
          },
        },
      }
    })
  },

  updatePageLayoutNodes: (url, nodes) => {
    const normalizedUrl = normalizeUrl(url)
    set((state) => {
      const page = state.pages[normalizedUrl] || createEmptyPage(normalizedUrl)
      return {
        pages: {
          ...state.pages,
          [normalizedUrl]: {
            ...page,
            layoutNodes: nodes,
            lastVisited: new Date(),
          },
        },
      }
    })
  },

  updatePageForms: (url, forms) => {
    const normalizedUrl = normalizeUrl(url)
    set((state) => {
      const page = state.pages[normalizedUrl] || createEmptyPage(normalizedUrl)
      return {
        pages: {
          ...state.pages,
          [normalizedUrl]: {
            ...page,
            forms: forms,
            lastVisited: new Date(),
          },
        },
      }
    })
  },

  addPageFormInputHistory: (url, history) => {
    const normalizedUrl = normalizeUrl(url)
    set((state) => {
      const page = state.pages[normalizedUrl] || createEmptyPage(normalizedUrl)
      return {
        pages: {
          ...state.pages,
          [normalizedUrl]: {
            ...page,
            formInputHistory: [...page.formInputHistory, history],
            lastVisited: new Date(),
          },
        },
      }
    })
  },

  updatePageTitle: (url, title) => {
    const normalizedUrl = normalizeUrl(url)
    set((state) => {
      const page = state.pages[normalizedUrl]
      if (!page) return state
      return {
        pages: {
          ...state.pages,
          [normalizedUrl]: {
            ...page,
            title,
          },
        },
      }
    })
  },

  getPage: (url) => {
    const normalizedUrl = normalizeUrl(url)
    return get().pages[normalizedUrl]
  },

  getSelectedPage: () => {
    const { selectedPageUrl, pages } = get()
    return selectedPageUrl ? pages[selectedPageUrl] : undefined
  },

  getActivePage: () => {
    const { activePageUrl, pages } = get()
    return activePageUrl ? pages[activePageUrl] : undefined
  },

  getPageList: () => {
    return Object.values(get().pages).sort(
      (a, b) => new Date(b.lastVisited).getTime() - new Date(a.lastVisited).getTime()
    )
  },

  clearPages: () => set({ pages: {}, selectedPageUrl: null, activePageUrl: null }),
}))
