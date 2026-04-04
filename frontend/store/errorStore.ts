import { create } from 'zustand'

export interface AppError {
  id: string
  type: 'connection' | 'chat' | 'permission' | 'general'
  message: string
  timestamp: Date
  details?: string
}

interface ErrorStore {
  errors: AppError[]
  lastError: AppError | null
  addError: (type: AppError['type'], message: string, details?: string) => void
  removeError: (id: string) => void
  clearErrors: () => void
}

let errorId = 0

export const useErrorStore = create<ErrorStore>((set) => ({
  errors: [],
  lastError: null,

  addError: (type, message, details) => {
    const error: AppError = {
      id: `error-${++errorId}`,
      type,
      message,
      timestamp: new Date(),
      details,
    }
    set((state) => ({
      errors: [...state.errors, error],
      lastError: error,
    }))
  },

  removeError: (id) => {
    set((state) => ({
      errors: state.errors.filter((e) => e.id !== id),
    }))
  },

  clearErrors: () => {
    set({ errors: [], lastError: null })
  },
}))
