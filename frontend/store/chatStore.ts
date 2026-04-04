import { create } from 'zustand'
import type { ChatMessage } from '@/types'
import { generateId } from '@/lib/utils'

interface ChatStore {
  messages: ChatMessage[]
  isLoading: boolean
  currentStreamingContent: string

  addMessage: (message: ChatMessage) => void
  appendToken: (token: string) => void
  finalizeStreaming: () => void
  clearMessages: () => void
  setLoading: (loading: boolean) => void
  setMessages: (messages: ChatMessage[]) => void
}

export const useChatStore = create<ChatStore>((set, get) => ({
  messages: [],
  isLoading: false,
  currentStreamingContent: '',

  addMessage: (message) => {
    set((state) => ({
      messages: [...state.messages, message],
    }))
  },

  appendToken: (token) => {
    set((state) => {
      const newContent = state.currentStreamingContent + token
      console.log('appendToken - new content length:', newContent.length)
      return { currentStreamingContent: newContent }
    })
  },

  finalizeStreaming: () => {
    const { currentStreamingContent, messages } = get()
    console.log('finalizeStreaming - content length:', currentStreamingContent.length)
    if (currentStreamingContent) {
      const newMessage: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: currentStreamingContent,
        timestamp: new Date(),
      }
      console.log('Adding assistant message:', newMessage.content.slice(0, 50))
      set({
        messages: [...messages, newMessage],
        currentStreamingContent: '',
        isLoading: false,
      })
    } else {
      // ストリーミングコンテンツがなくてもローディングは解除
      set({ isLoading: false })
    }
  },

  clearMessages: () => {
    set({ messages: [], currentStreamingContent: '' })
  },

  setLoading: (loading) => {
    set({ isLoading: loading })
  },

  setMessages: (messages) => {
    set({ messages, currentStreamingContent: '' })
  },
}))
