// セッション関連
export interface Session {
  id: string
  createdAt: Date
  targetUrl: string
  screenshots: Screenshot[]
  chatHistory: ChatMessage[]
  inspectedElements: {
    layout: LayoutNode[]
    forms: FormData[]
  }
}

// チャット関連
export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  attachedScreenshotId?: string
}

// スクリーンショット関連
export interface Screenshot {
  id: string
  filename: string
  timestamp: Date
  path: string
  dataUrl: string
  sessionId: string
}

// レイアウトツリー関連
export interface LayoutNode {
  id: string
  tagName: string
  attributes: {
    id?: string
    className?: string
    ariaLabel?: string
    role?: string
    dataAttributes?: Record<string, string>
  }
  cssSelector: string
  childCount: number
  children?: LayoutNode[]
  isBlock: boolean
  rect?: DOMRect
}

// フォーム関連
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
  validationAttrs?: {
    pattern?: string
    min?: string | number
    max?: string | number
    minLength?: number
    maxLength?: number
  }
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

// WebSocket イベント
export interface WebSocketEvents {
  // クライアント → サーバー
  'chat:send': { message: string; sessionId: string }
  'chat:stop': { sessionId: string }
  'screenshot:request': { sessionId: string }
  'inspect:layout': { sessionId: string }
  'inspect:forms': { sessionId: string }
  'highlight:element': { cssSelector: string }

  // サーバー → クライアント
  'chat:token': { token: string; sessionId: string }
  'chat:done': { sessionId: string }
  'chat:error': { error: string; sessionId: string }
  'screenshot:new': { screenshot: Screenshot }
  'inspect:layout:result': { nodes: LayoutNode[] }
  'inspect:forms:result': { forms: FormData[] }
  'browser:status': { connected: boolean; url?: string }
}

// 接続状態
export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error'
