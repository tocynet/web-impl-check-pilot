'use client'

import { useState, useCallback, useEffect } from 'react'
import { Header, LeftPane, RightPane, PaneResizer } from '@/components/layout'
import { useConnectionStore } from '@/store/connectionStore'

const MIN_LEFT_WIDTH = 400
const MIN_RIGHT_WIDTH = 360

export default function Home() {
  const [leftWidth, setLeftWidth] = useState(600)
  const { setSessionId } = useConnectionStore()

  useEffect(() => {
    // 新しいセッションIDを生成
    setSessionId(crypto.randomUUID())
  }, [setSessionId])

  const handleResize = useCallback((deltaX: number) => {
    setLeftWidth((prev) => {
      const newWidth = prev + deltaX
      const maxWidth = window.innerWidth - MIN_RIGHT_WIDTH - 4 // resizer width
      return Math.max(MIN_LEFT_WIDTH, Math.min(newWidth, maxWidth))
    })
  }, [])

  return (
    <div className="h-screen flex flex-col">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <div
          className="flex flex-col border-r border-gray-200"
          style={{ width: leftWidth, minWidth: MIN_LEFT_WIDTH }}
        >
          <LeftPane />
        </div>
        <PaneResizer onResize={handleResize} />
        <div className="flex-1 flex flex-col" style={{ minWidth: MIN_RIGHT_WIDTH }}>
          <RightPane />
        </div>
      </div>
    </div>
  )
}
