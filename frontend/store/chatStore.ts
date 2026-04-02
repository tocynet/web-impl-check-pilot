import { create } from 'zustand'
import type { ChatMessage } from '@/types'

interface ChatStore {
  messages: ChatMessage[]
  isLoading: boolean
  currentStreamingContent: string

  addMessage: (message: ChatMessage) => void
  appendToken: (token: string) => void
  finalizeStreaming: () => void
  clearMessages: () => void
  setLoading: (loading: boolean) => void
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
    set((state) => ({
      currentStreamingContent: state.currentStreamingContent + token,
    }))
  },

  finalizeStreaming: () => {
    const { currentStreamingContent, messages } = get()
    if (currentStreamingContent) {
      const newMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: currentStreamingContent,
        timestamp: new Date(),
      }
      set({
        messages: [...messages, newMessage],
        currentStreamingContent: '',
        isLoading: false,
      })
    }
  },

  clearMessages: () => {
    set({ messages: [], currentStreamingContent: '' })
  },

  setLoading: (loading) => {
    set({ isLoading: loading })
  },
}))
