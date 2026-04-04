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

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4001'

interface WebSocketContextType {
  sendMessage: (message: string) => void
  stopGeneration: () => void
  requestScreenshot: () => void
  requestLayoutInspect: () => void
  requestFormsInspect: () => void
  requestLinkExtract: () => void
  highlightElement: (cssSelector: string) => void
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
    socket.on('screenshot:new', ({ screenshot }) => {
      addScreenshot(screenshot)
    })

    // インスペクターイベント
    socket.on('inspect:layout:result', ({ nodes }) => {
      setLayoutNodes(nodes)
    })

    socket.on('inspect:forms:result', ({ forms }) => {
      setForms(forms)
    })

    // ブラウザ状態イベント
    socket.on('browser:status', ({ connected, url }) => {
      setBrowserStatus(connected, url)
      if (url) {
        setCurrentUrl(url)
      }
    })

    // リンク抽出イベント
    socket.on('links:extract:result', ({ links }) => {
      console.log('Links extracted:', links)
      setLinks(links)
      setExtractingStatus(false)
      addToast('success', `${links.length}件のリンクを抽出しました`)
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

    return () => {
      console.log('WebSocket Provider: Cleaning up connection')
      socket.disconnect()
    }
  }, [appendToken, finalizeStreaming, setLoading, addScreenshot, setLayoutNodes, setForms, setStatus, setBrowserStatus, addRequest, removeRequest, addError, addToast, setLinks, setExtractingStatus, setCurrentUrl])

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

  const value: WebSocketContextType = {
    sendMessage,
    stopGeneration,
    requestScreenshot,
    requestLayoutInspect,
    requestFormsInspect,
    requestLinkExtract,
    highlightElement,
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
