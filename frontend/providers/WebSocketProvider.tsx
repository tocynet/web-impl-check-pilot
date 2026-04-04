'use client'

import { createContext, useContext, useEffect, useRef, useCallback, ReactNode } from 'react'
import { io, Socket } from 'socket.io-client'
import { useChatStore } from '@/store/chatStore'
import { useScreenshotStore } from '@/store/screenshotStore'
import { useInspectorStore } from '@/store/inspectorStore'
import { useConnectionStore } from '@/store/connectionStore'
import { usePermissionStore } from '@/store/permissionStore'
import { useErrorStore } from '@/store/errorStore'
import { useToastStore } from '@/store/toastStore'
import { useLinkStore } from '@/store/linkStore'
import { useSessionStore } from '@/store/sessionStore'
import { usePageStore } from '@/store/pageStore'
import { useChatStore as useChatStoreForRestore } from '@/store/chatStore'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4001'

interface WebSocketContextType {
  sendMessage: (message: string) => void
  stopGeneration: () => void
  requestScreenshot: () => void
  requestLayoutInspect: () => void
  requestFormsInspect: () => void
  requestLinkExtract: () => void
  highlightElement: (cssSelector: string) => void
  // ナビゲーション（Go機能）
  navigateToUrl: (url: string) => void
  // セッション管理
  requestSessionList: () => void
  loadSession: (sessionId: string) => void
  deleteSession: (sessionId: string) => void
  renameSession: (sessionId: string, name: string) => void
}

const WebSocketContext = createContext<WebSocketContextType | null>(null)

export function WebSocketProvider({ children }: { children: ReactNode }) {
  const socketRef = useRef<Socket | null>(null)
  const { appendToken, finalizeStreaming, setLoading } = useChatStore()
  const { addScreenshot } = useScreenshotStore()
  const { setLayoutNodes, setForms } = useInspectorStore()
  const { setStatus, setBrowserStatus, sessionId } = useConnectionStore()
  const { addRequest, removeRequest } = usePermissionStore()
  const { addError } = useErrorStore()
  const { addToast } = useToastStore()
  const { setLinks, setExtractingStatus, setCurrentUrl } = useLinkStore()
  const { setSessions, setLoading: setSessionLoading, setError: setSessionError, removeSession: removeSessionFromStore, updateSessionName } = useSessionStore()

  useEffect(() => {
    console.log('WebSocket Provider: Initializing connection to', BACKEND_URL)

    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      autoConnect: true,
    })

    socketRef.current = socket

    socket.on('connect', () => {
      setStatus('connected')
      console.log('WebSocket connected, socket id:', socket.id)
    })

    socket.on('disconnect', () => {
      setStatus('disconnected')
      console.log('WebSocket disconnected')
    })

    socket.on('connect_error', (error) => {
      setStatus('error')
      console.error('WebSocket connect error:', error)
      addError('connection', 'サーバーへの接続に失敗しました', error.message)
      addToast('error', 'サーバーに接続できません')
    })

    // チャットイベント
    socket.on('chat:token', ({ token }) => {
      console.log('Received token:', token?.slice(0, 50))
      appendToken(token)
    })

    socket.on('chat:done', () => {
      console.log('Chat done')
      finalizeStreaming()
    })

    socket.on('chat:error', ({ error }) => {
      console.error('Chat error:', error)
      setLoading(false)
      addError('chat', 'チャットエラーが発生しました', error)
      addToast('error', error || 'エラーが発生しました')
    })

    // スクリーンショットイベント
    socket.on('screenshot:new', ({ screenshot, url }) => {
      console.log('Screenshot received:', screenshot.id, 'url:', url)
      addScreenshot(screenshot)
      // ページストアにも追加
      if (url) {
        const pageStore = usePageStore.getState()
        pageStore.addScreenshotToPage(url, screenshot)
      }
      addToast('success', 'スクリーンショットを撮影しました')
    })

    // インスペクターイベント
    socket.on('inspect:layout:result', ({ nodes, url }) => {
      setLayoutNodes(nodes)
      // ページストアにも追加
      if (url) {
        const pageStore = usePageStore.getState()
        pageStore.updatePageLayoutNodes(url, nodes)
      }
    })

    socket.on('inspect:forms:result', ({ forms, url }) => {
      setForms(forms)
      // ページストアにも追加
      if (url) {
        const pageStore = usePageStore.getState()
        pageStore.updatePageForms(url, forms)
      }
    })

    // ブラウザ状態イベント
    socket.on('browser:status', ({ connected, url }) => {
      setBrowserStatus(connected, url)
      if (url) {
        setCurrentUrl(url)
        // ページストアのアクティブURLも更新
        const pageStore = usePageStore.getState()
        pageStore.setActivePageUrl(url)
      }
    })

    // リンク抽出イベント
    socket.on('links:extract:result', ({ links }) => {
      console.log('Links extracted:', links)
      setLinks(links)
      setExtractingStatus(false)
      addToast('success', `${links.length}件のリンクを抽出しました`)
    })

    // クロール進捗イベント
    socket.on('crawl:progress', ({ current, total }) => {
      console.log('Crawl progress:', current, '/', total)
      const linkStore = useLinkStore.getState()
      linkStore.setCrawlProgress({ current, total })
      // 完了したらクロール状態を解除
      if (current >= total) {
        linkStore.setCrawlingStatus(false)
        addToast('success', `${total}件のクロールが完了しました`)
      }
    })

    // ページ追加イベント（クロール時など）
    socket.on('page:added', ({ url }) => {
      console.log('Page added:', url)
      const pageStore = usePageStore.getState()
      // ページが存在しなければ追加
      if (!pageStore.pages[url]) {
        pageStore.addPage(url)
      }
    })

    // パーミッションイベント
    socket.on('permission:request', (request) => {
      console.log('Permission request received in WebSocket Provider:', request)
      addRequest(request)
    })

    socket.on('permission:resolved', (data) => {
      console.log('Permission resolved:', data)
      removeRequest(data.id)
    })

    // セッション管理イベント
    socket.on('session:list', ({ sessions }) => {
      console.log('Session list received:', sessions.length)
      setSessions(sessions)
      setSessionLoading(false)
    })

    socket.on('session:loaded', ({ session }) => {
      console.log('Session loaded:', session.id)

      // ページデータを復元
      const pageStore = usePageStore.getState()
      if (session.pages) {
        pageStore.setPages(session.pages)
        // 最新のページを選択
        const pageUrls = Object.keys(session.pages)
        if (pageUrls.length > 0) {
          // lastVisitedでソートして最新を選択
          const sortedUrls = pageUrls.sort((a, b) => {
            const pageA = session.pages[a]
            const pageB = session.pages[b]
            return new Date(pageB.lastVisited).getTime() - new Date(pageA.lastVisited).getTime()
          })
          pageStore.selectPage(sortedUrls[0])
        }
      }

      // リンクを復元
      if (session.links) {
        setLinks(session.links)
      }

      // チャット履歴を復元
      if (session.chatHistory) {
        const chatStore = useChatStoreForRestore.getState()
        chatStore.setMessages(session.chatHistory)
      }

      // 後方互換性: 旧形式のデータも復元（pagesがない場合）
      if (!session.pages || Object.keys(session.pages).length === 0) {
        if (session.screenshots) {
          const screenshotStore = useScreenshotStore.getState()
          screenshotStore.setScreenshots(session.screenshots)
        }
        if (session.layoutNodes) {
          setLayoutNodes(session.layoutNodes)
        }
        if (session.forms) {
          setForms(session.forms)
        }
      }

      // セッションIDを更新
      const connectionStore = useConnectionStore.getState()
      connectionStore.setSessionId(session.id)

      setSessionLoading(false)
      addToast('success', 'セッションを復元しました')
    })

    socket.on('session:deleted', ({ sessionId }) => {
      console.log('Session deleted:', sessionId)
      removeSessionFromStore(sessionId)
      addToast('success', 'セッションを削除しました')
    })

    socket.on('session:renamed', ({ sessionId, name }) => {
      console.log('Session renamed:', sessionId, name)
      updateSessionName(sessionId, name)
    })

    socket.on('session:error', ({ error }) => {
      console.error('Session error:', error)
      setSessionError(error)
      setSessionLoading(false)
      addToast('error', error)
    })

    return () => {
      console.log('WebSocket Provider: Cleaning up connection')
      socket.disconnect()
    }
  }, [appendToken, finalizeStreaming, setLoading, addScreenshot, setLayoutNodes, setForms, setStatus, setBrowserStatus, addRequest, removeRequest, addError, addToast, setLinks, setExtractingStatus, setCurrentUrl, setSessions, setSessionLoading, setSessionError, removeSessionFromStore, updateSessionName])

  const sendMessage = useCallback((message: string) => {
    if (socketRef.current && sessionId) {
      setLoading(true)
      socketRef.current.emit('chat:send', { message, sessionId })
    }
  }, [sessionId, setLoading])

  const stopGeneration = useCallback(() => {
    if (socketRef.current && sessionId) {
      socketRef.current.emit('chat:stop', { sessionId })
      setLoading(false)
    }
  }, [sessionId, setLoading])

  const requestScreenshot = useCallback(() => {
    if (socketRef.current && sessionId) {
      socketRef.current.emit('screenshot:request', { sessionId })
    }
  }, [sessionId])

  const requestLayoutInspect = useCallback(() => {
    if (socketRef.current && sessionId) {
      socketRef.current.emit('inspect:layout', { sessionId })
    }
  }, [sessionId])

  const requestFormsInspect = useCallback(() => {
    if (socketRef.current && sessionId) {
      socketRef.current.emit('inspect:forms', { sessionId })
    }
  }, [sessionId])

  const highlightElement = useCallback((cssSelector: string) => {
    if (socketRef.current && sessionId) {
      socketRef.current.emit('highlight:element', { cssSelector, sessionId })
    }
  }, [sessionId])

  const requestLinkExtract = useCallback(() => {
    if (socketRef.current && sessionId) {
      setExtractingStatus(true)
      socketRef.current.emit('links:extract', { sessionId })
    }
  }, [sessionId, setExtractingStatus])

  // URLに遷移して自動でスクショ・解析を実行
  const navigateToUrl = useCallback((url: string) => {
    if (socketRef.current && sessionId) {
      setLoading(true)
      socketRef.current.emit('navigate:go', { url, sessionId })
    }
  }, [sessionId, setLoading])

  // セッション管理関数
  const requestSessionList = useCallback(() => {
    if (socketRef.current) {
      setSessionLoading(true)
      socketRef.current.emit('session:list')
    }
  }, [setSessionLoading])

  const loadSession = useCallback((loadSessionId: string) => {
    if (socketRef.current) {
      setSessionLoading(true)
      socketRef.current.emit('session:load', { sessionId: loadSessionId })
    }
  }, [setSessionLoading])

  const deleteSession = useCallback((deleteSessionId: string) => {
    if (socketRef.current) {
      socketRef.current.emit('session:delete', { sessionId: deleteSessionId })
    }
  }, [])

  const renameSession = useCallback((renameSessionId: string, name: string) => {
    if (socketRef.current) {
      socketRef.current.emit('session:rename', { sessionId: renameSessionId, name })
    }
  }, [])

  const value: WebSocketContextType = {
    sendMessage,
    stopGeneration,
    requestScreenshot,
    requestLayoutInspect,
    requestFormsInspect,
    requestLinkExtract,
    highlightElement,
    navigateToUrl,
    requestSessionList,
    loadSession,
    deleteSession,
    renameSession,
  }

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  )
}

export function useWebSocketContext() {
  const context = useContext(WebSocketContext)
  if (!context) {
    throw new Error('useWebSocketContext must be used within a WebSocketProvider')
  }
  return context
}
