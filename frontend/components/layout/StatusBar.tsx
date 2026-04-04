'use client'

import { useState } from 'react'
import { useChatStore } from '@/store/chatStore'
import { useConnectionStore } from '@/store/connectionStore'
import { useLinkStore } from '@/store/linkStore'
import { useWebSocketContext } from '@/providers'
import {
  ChevronUp,
  ChevronDown,
  Send,
  Square,
  Loader2,
  Wifi,
  WifiOff,
  Globe,
  Activity
} from 'lucide-react'
import clsx from 'clsx'

export function StatusBar() {
  const [isExpanded, setIsExpanded] = useState(false)
  const [inputMessage, setInputMessage] = useState('')

  const { messages, isLoading, currentStreamingContent } = useChatStore()
  const { status, browserConnected, currentUrl } = useConnectionStore()
  const { isCrawling, crawlProgress } = useLinkStore()
  const { sendMessage, stopGeneration } = useWebSocketContext()

  // ストリーミング中かどうか
  const isStreaming = isLoading && currentStreamingContent.length > 0

  // 最新のステータスメッセージを取得
  const getStatusText = () => {
    if (isLoading) {
      if (currentStreamingContent) {
        // ストリーミング中は最新の行を表示
        const lines = currentStreamingContent.split('\n').filter(l => l.trim())
        const lastLine = lines[lines.length - 1] || ''
        // 100文字以内に切り詰め
        return lastLine.length > 100 ? lastLine.slice(0, 100) + '...' : lastLine
      }
      return '処理中...'
    }

    if (isCrawling) {
      return `クロール中: ${crawlProgress.current}/${crawlProgress.total}`
    }

    if (currentUrl) {
      return currentUrl
    }

    if (messages.length > 0) {
      const lastMsg = messages[messages.length - 1]
      if (lastMsg.role === 'assistant') {
        const text = lastMsg.content
        return text.length > 100 ? text.slice(0, 100) + '...' : text
      }
    }

    return '待機中'
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputMessage.trim() || isLoading) return
    sendMessage(inputMessage)
    setInputMessage('')
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  return (
    <div className={clsx(
      'fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg transition-all duration-300 z-40',
      isExpanded ? 'h-64' : 'h-10'
    )}>
      {/* コラプスドステータスバー */}
      <div
        className="h-10 px-4 flex items-center gap-3 cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {/* 接続状態インジケーター */}
        <div className="flex items-center gap-1.5">
          {status === 'connected' ? (
            <Wifi className="w-4 h-4 text-green-500" />
          ) : (
            <WifiOff className="w-4 h-4 text-red-500" />
          )}
          {browserConnected && (
            <Globe className="w-4 h-4 text-blue-500" />
          )}
        </div>

        {/* ローディングインジケーター */}
        {(isLoading || isStreaming) && (
          <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
        )}

        {/* クロール進捗 */}
        {isCrawling && (
          <div className="flex items-center gap-1 text-xs text-orange-600">
            <Activity className="w-3 h-3" />
            <span>{crawlProgress.current}/{crawlProgress.total}</span>
          </div>
        )}

        {/* ステータステキスト */}
        <div className="flex-1 text-sm text-gray-600 truncate">
          {getStatusText()}
        </div>

        {/* 展開/折りたたみボタン */}
        <button className="p-1 hover:bg-gray-200 rounded">
          {isExpanded ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronUp className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* 展開時のコンテンツ */}
      {isExpanded && (
        <div className="h-[calc(100%-2.5rem)] flex flex-col">
          {/* メッセージ履歴（簡易表示） */}
          <div className="flex-1 overflow-y-auto px-4 py-2 text-sm space-y-2">
            {messages.slice(-5).map((msg, idx) => (
              <div
                key={idx}
                className={clsx(
                  'px-3 py-1.5 rounded max-w-[80%]',
                  msg.role === 'user'
                    ? 'bg-primary-100 text-primary-800 ml-auto'
                    : 'bg-gray-100 text-gray-700'
                )}
              >
                <div className="text-xs opacity-60 mb-0.5">
                  {msg.role === 'user' ? 'あなた' : 'アシスタント'}
                </div>
                <div className="line-clamp-3">{msg.content}</div>
              </div>
            ))}

            {/* ストリーミング中のコンテンツ */}
            {isStreaming && currentStreamingContent && (
              <div className="bg-gray-100 text-gray-700 px-3 py-1.5 rounded max-w-[80%]">
                <div className="text-xs opacity-60 mb-0.5">アシスタント</div>
                <div className="line-clamp-3">{currentStreamingContent}</div>
              </div>
            )}
          </div>

          {/* 入力エリア */}
          <form onSubmit={handleSubmit} className="px-4 py-2 border-t border-gray-100">
            <div className="flex gap-2">
              <textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="メッセージを入力... (Enter で送信)"
                rows={1}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg resize-none text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                disabled={isLoading}
              />
              {isLoading ? (
                <button
                  type="button"
                  onClick={stopGeneration}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                >
                  <Square className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!inputMessage.trim()}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
