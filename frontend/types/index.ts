// 画面（URL）単位のデータ
export interface PageData {
  url: string
  title?: string
  lastVisited: Date
  screenshots: Screenshot[]
  layoutNodes: LayoutNode[]
  forms: FormData[]
  formInputHistory: FormInputHistory[]
}

// セッション関連
export interface Session {
  id: string
  createdAt: Date
  updatedAt: Date
  name?: string
  chatHistory: ChatMessage[]
  pages: Record<string, PageData>
  links: ExtractedLink[]
  viewport?: ViewportPreset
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
  sourceUrl?: string
  pageTitle?: string
  viewportSize?: { width: number; height: number }
}

// インスペクタータブ
export type InspectorTab = 'pages' | 'layout' | 'forms' | 'links' | 'screenshots' | 'formFill' | 'viewport' | 'sessions'

// リンク関連
export interface ExtractedLink {
  id: string
  url: string
  text: string
  href: string
  absoluteUrl: string
  cssSelector: string
  isExternal: boolean
  screenshotId?: string
}

export interface PageTransition {
  id: string
  sourceUrl: string
  targetUrl: string
  linkText: string
  timestamp: Date
  screenshotId?: string
}

export interface LinkMap {
  sessionId: string
  baseUrl: string
  links: ExtractedLink[]
  transitions: PageTransition[]
  createdAt: Date
  updatedAt: Date
}

// ビューポート関連
export interface ViewportPreset {
  id: string
  name: string
  width: number
  height: number
  deviceScaleFactor?: number
  isMobile?: boolean
  hasTouch?: boolean
  category: 'desktop' | 'tablet' | 'mobile' | 'custom'
}

// フォーム入力関連
export interface FormInputValue {
  fieldId: string
  fieldName?: string
  fieldType: string
  cssSelector: string
  suggestedValue: string
  actualValue?: string
  inputtedAt?: Date
  error?: string
}

export interface FormInputHistory {
  id: string
  formId: string
  formName?: string
  formAction?: string
  sessionId: string
  fields: FormInputValue[]
  timestamp: Date
  success: boolean
  errorMessage?: string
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

// ビューポートプリセット
export const VIEWPORT_PRESETS: ViewportPreset[] = [
  // Desktop
  { id: 'desktop-fhd', name: 'Full HD (1920×1080)', width: 1920, height: 1080, category: 'desktop' },
  { id: 'desktop-hd', name: 'HD (1366×768)', width: 1366, height: 768, category: 'desktop' },
  { id: 'desktop-macbook', name: 'MacBook Pro 14"', width: 1512, height: 982, category: 'desktop' },
  { id: 'desktop-4k', name: '4K (3840×2160)', width: 3840, height: 2160, category: 'desktop' },

  // Tablet
  { id: 'tablet-ipad-pro', name: 'iPad Pro 12.9"', width: 1024, height: 1366, isMobile: true, hasTouch: true, category: 'tablet' },
  { id: 'tablet-ipad', name: 'iPad (10th gen)', width: 820, height: 1180, isMobile: true, hasTouch: true, category: 'tablet' },
  { id: 'tablet-ipad-mini', name: 'iPad Mini', width: 768, height: 1024, isMobile: true, hasTouch: true, category: 'tablet' },

  // Mobile
  { id: 'mobile-iphone14-pro', name: 'iPhone 14 Pro', width: 393, height: 852, deviceScaleFactor: 3, isMobile: true, hasTouch: true, category: 'mobile' },
  { id: 'mobile-iphone-se', name: 'iPhone SE', width: 375, height: 667, deviceScaleFactor: 2, isMobile: true, hasTouch: true, category: 'mobile' },
  { id: 'mobile-pixel7', name: 'Pixel 7', width: 412, height: 915, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, category: 'mobile' },
  { id: 'mobile-galaxy-s23', name: 'Galaxy S23', width: 360, height: 780, deviceScaleFactor: 3, isMobile: true, hasTouch: true, category: 'mobile' },
]
