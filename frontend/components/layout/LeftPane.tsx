'use client'

import { ChatInput, ChatOutput } from '@/components/chat'
import { useChatStore } from '@/store/chatStore'
import { useWebSocketContext } from '@/providers'
import { generateId } from '@/lib/utils'

export function LeftPane() {
  const { isLoading, addMessage } = useChatStore()
  const { sendMessage } = useWebSocketContext()

  const handleSend = (message: string) => {
    addMessage({
      id: generateId(),
      role: 'user',
      content: message,
      timestamp: new Date(),
    })
    sendMessage(message)
  }

  return (
    <div className="flex flex-col h-full">
      {/* チャット出力エリア */}
      <div className="flex-1 min-h-0 flex flex-col">
        <ChatOutput />
      </div>

      {/* チャット入力 */}
      <ChatInput
        onSend={handleSend}
        isLoading={isLoading}
        placeholder="メッセージを入力... (Shift+Enterで改行)"
      />
    </div>
  )
}
