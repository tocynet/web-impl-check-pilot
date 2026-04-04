import { create } from 'zustand'
import type { FormInputValue, FormInputHistory } from '@/types'

interface FormInputStore {
  inputHistory: FormInputHistory[]
  currentValues: FormInputValue[]
  selectedFormSelector: string | null
  isLoading: boolean
  isFilling: boolean
  fillProgress: { current: number; total: number }
  lastError: string | null

  setCurrentValues: (values: FormInputValue[]) => void
  updateFieldValue: (fieldId: string, value: string) => void
  setSelectedFormSelector: (selector: string | null) => void
  addHistory: (history: FormInputHistory) => void
  setLoading: (loading: boolean) => void
  setFilling: (filling: boolean) => void
  setFillProgress: (progress: { current: number; total: number }) => void
  setLastError: (error: string | null) => void
  getHistoryForForm: (formSelector: string) => FormInputHistory[]
  clearCurrentValues: () => void
}

export const useFormInputStore = create<FormInputStore>((set, get) => ({
  inputHistory: [],
  currentValues: [],
  selectedFormSelector: null,
  isLoading: false,
  isFilling: false,
  fillProgress: { current: 0, total: 0 },
  lastError: null,

  setCurrentValues: (values) => {
    set({ currentValues: values })
  },

  updateFieldValue: (fieldId, value) => {
    set((state) => ({
      currentValues: state.currentValues.map((field) =>
        field.fieldId === fieldId ? { ...field, suggestedValue: value } : field
      ),
    }))
  },

  setSelectedFormSelector: (selector) => {
    set({ selectedFormSelector: selector })
  },

  addHistory: (history) => {
    set((state) => ({
      inputHistory: [history, ...state.inputHistory].slice(0, 50),
    }))
  },

  setLoading: (loading) => {
    set({ isLoading: loading })
  },

  setFilling: (filling) => {
    set({ isFilling: filling })
  },

  setFillProgress: (progress) => {
    set({ fillProgress: progress })
  },

  setLastError: (error) => {
    set({ lastError: error })
  },

  getHistoryForForm: (formSelector) => {
    return get().inputHistory.filter((h) => h.formId === formSelector)
  },

  clearCurrentValues: () => {
    set({
      currentValues: [],
      selectedFormSelector: null,
      lastError: null,
    })
  },
}))
