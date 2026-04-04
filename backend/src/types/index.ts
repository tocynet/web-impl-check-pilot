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

export interface Session {
  id: string
  createdAt: Date
  updatedAt: Date
  name?: string
  chatHistory: ChatMessage[]
  // URL -> PageData のマップ（JSONでは Record<string, PageData> として保存）
  pages: Record<string, PageData>
  // セッション全体のリンク（複数ページにまたがる）
  links: ExtractedLink[]
  viewport?: ViewportPreset
}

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

export interface FormInputHistory {
  id: string
  formId: string
  formName?: string
  sessionId: string
  fields: FormInputValue[]
  timestamp: Date
  success: boolean
}

export interface FormInputValue {
  fieldId: string
  fieldName?: string
  fieldType: string
  cssSelector: string
  label?: string
  suggestedValue: string
  actualValue?: string
}

export interface ViewportPreset {
  id: string
  name: string
  width: number
  height: number
  deviceScaleFactor?: number
  isMobile?: boolean
  hasTouch?: boolean
  category: string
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
  path: string           // ファイルパス（バックエンド相対）
  sessionId: string
  sourceUrl?: string     // 撮影時のURL
  pageTitle?: string     // ページタイトル
  // dataUrlは永続化時には保存しない（リクエスト時に動的に読み込む）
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
