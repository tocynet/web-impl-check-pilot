'use client'

import { useEffect, useRef } from 'react'
import { ChatMessage } from './ChatMessage'
import { useChatStore } from '@/store/chatStore'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export function ChatOutput() {
  const { messages, currentStreamingContent, isLoading } = useChatStore()
  const scrollRef = useRef<HTMLDivElement>(null)

  console.log('ChatOutput render - messages:', messages.length, 'streaming:', currentStreamingContent.length, 'loading:', isLoading)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, currentStreamingContent])

  return (
    <div
      ref={scrollRef}
      className="flex-1 overflow-y-auto p-4 space-y-2"
    >
      {messages.length === 0 && !currentStreamingContent && (
        <div className="flex items-center justify-center h-full text-gray-400">
          <p>チャットを開始してください</p>
        </div>
      )}

      {messages.map((message) => (
        <ChatMessage key={message.id} message={message} />
      ))}

      {currentStreamingContent && (
        <div className="flex w-full justify-start mb-3">
          <div className="max-w-[85%] rounded-lg px-4 py-2 bg-gray-100 text-gray-900">
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {currentStreamingContent}
              </ReactMarkdown>
            </div>
          </div>
        </div>
      )}

      {isLoading && !currentStreamingContent && (
        <div className="flex w-full justify-start">
          <div className="bg-gray-100 rounded-lg px-4 py-2">
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
