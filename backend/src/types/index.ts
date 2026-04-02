export interface Session {
  id: string
  createdAt: Date
  targetUrl: string
  screenshots: Screenshot[]
  chatHistory: ChatMessage[]
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  attachedScreenshotId?: string
}

export interface Screenshot {
  id: string
  filename: string
  timestamp: Date
  path: string
  sessionId: string
}

export interface LayoutNode {
  id: string
  tagName: string
  attributes: {
    id?: string
    className?: string
    ariaLabel?: string
    role?: string
  }
  cssSelector: string
  childCount: number
  children?: LayoutNode[]
  isBlock: boolean
}

export type FormFieldType =
  | 'text' | 'email' | 'password' | 'tel' | 'number' | 'url' | 'date'
  | 'checkbox' | 'radio' | 'select' | 'textarea' | 'file'
  | 'hidden' | 'submit' | 'button' | 'reset'

export interface FormField {
  type: FormFieldType
  tagName: string
  name?: string
  id?: string
  value?: string
  placeholder?: string
  required: boolean
  disabled: boolean
  checked?: boolean
  options?: SelectOption[]
  label?: string
  cssSelector: string
}

export interface SelectOption {
  value: string
  label: string
  selected: boolean
}

export interface FormData {
  id?: string
  name?: string
  action?: string
  method?: string
  cssSelector: string
  fields: FormField[]
}
