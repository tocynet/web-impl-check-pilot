'use client'

import { useEffect, useRef, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import { useChatStore } from '@/store/chatStore'
import { useScreenshotStore } from '@/store/screenshotStore'
import { useInspectorStore } from '@/store/inspectorStore'
import { useConnectionStore } from '@/store/connectionStore'
import { usePermissionStore } from '@/store/permissionStore'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4001'

export function useWebSocket() {
  const socketRef = useRef<Socket | null>(null)
  const { appendToken, finalizeStreaming, setLoading } = useChatStore()
  const { addScreenshot } = useScreenshotStore()
  const { setLayoutNodes, setForms } = useInspectorStore()
  const { setStatus, setBrowserStatus, sessionId } = useConnectionStore()
  const { addRequest, removeRequest } = usePermissionStore()

  useEffect(() => {
    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      autoConnect: true,
    })

    socketRef.current = socket

    socket.on('connect', () => {
      setStatus('connected')
      console.log('WebSocket connected')
    })

    socket.on('disconnect', () => {
      setStatus('disconnected')
      console.log('WebSocket disconnected')
    })

    socket.on('connect_error', () => {
      setStatus('error')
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
    })

    // パーミッションイベント
    socket.on('permission:request', (request) => {
      console.log('Permission request received:', request)
      addRequest(request)
    })

    socket.on('permission:resolved', (data) => {
      console.log('Permission resolved:', data)
      removeRequest(data.id)
    })

    return () => {
      socket.disconnect()
    }
  }, [appendToken, finalizeStreaming, setLoading, addScreenshot, setLayoutNodes, setForms, setStatus, setBrowserStatus, addRequest, removeRequest])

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
    if (socketRef.current) {
      socketRef.current.emit('highlight:element', { cssSelector })
    }
  }, [])

  return {
    sendMessage,
    stopGeneration,
    requestScreenshot,
    requestLayoutInspect,
    requestFormsInspect,
    highlightElement,
  }
}
