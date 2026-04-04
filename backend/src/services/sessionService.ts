import fs from 'fs/promises'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import type {
  Session,
  PageData,
  ChatMessage,
  Screenshot,
  LayoutNode,
  FormData,
  ExtractedLink,
  FormInputHistory,
  ViewportPreset,
} from '../types/index.js'

const SESSIONS_DIR = path.resolve(process.cwd(), 'sessions')
const SCREENSHOTS_DIR = path.resolve(process.cwd(), 'screenshots')

async function ensureSessionsDir(): Promise<void> {
  await fs.mkdir(SESSIONS_DIR, { recursive: true })
}

async function ensureScreenshotsDir(sessionId: string): Promise<string> {
  const dir = path.join(SCREENSHOTS_DIR, sessionId)
  await fs.mkdir(dir, { recursive: true })
  return dir
}

// URLを正規化（クエリパラメータを除去、末尾スラッシュを統一）
function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url)
    // file:// プロトコルの場合はパスのみ
    if (parsed.protocol === 'file:') {
      return parsed.pathname
    }
    // クエリパラメータを保持しつつ、末尾スラッシュを統一
    return `${parsed.origin}${parsed.pathname}${parsed.search}`.replace(/\/+$/, '')
  } catch {
    return url
  }
}

// ページデータを取得または作成
function getOrCreatePage(session: Session, url: string): PageData {
  const normalizedUrl = normalizeUrl(url)
  if (!session.pages[normalizedUrl]) {
    session.pages[normalizedUrl] = {
      url: normalizedUrl,
      lastVisited: new Date(),
      screenshots: [],
      layoutNodes: [],
      forms: [],
      formInputHistory: [],
    }
  }
  return session.pages[normalizedUrl]
}

export async function createSession(name?: string): Promise<Session> {
  await ensureSessionsDir()

  const now = new Date()
  const session: Session = {
    id: uuidv4(),
    createdAt: now,
    updatedAt: now,
    name: name || `セッション ${now.toLocaleString('ja-JP')}`,
    chatHistory: [],
    pages: {},
    links: [],
  }

  await saveSession(session)
  return session
}

export async function getSession(sessionId: string): Promise<Session | null> {
  const filePath = path.join(SESSIONS_DIR, `${sessionId}.json`)

  try {
    const data = await fs.readFile(filePath, 'utf-8')
    const session = JSON.parse(data)
    // 古い形式との互換性: pagesがない場合は空オブジェクトを設定
    if (!session.pages) {
      session.pages = {}
    }
    return session
  } catch {
    return null
  }
}

export async function saveSession(session: Session): Promise<void> {
  await ensureSessionsDir()
  session.updatedAt = new Date()
  const filePath = path.join(SESSIONS_DIR, `${session.id}.json`)
  await fs.writeFile(filePath, JSON.stringify(session, null, 2))
}

export async function deleteSession(sessionId: string): Promise<void> {
  const filePath = path.join(SESSIONS_DIR, `${sessionId}.json`)
  try {
    await fs.unlink(filePath)
  } catch {
    // ファイルが存在しない場合は無視
  }
}

export async function listSessions(): Promise<Session[]> {
  await ensureSessionsDir()

  try {
    const files = await fs.readdir(SESSIONS_DIR)
    const sessions: Session[] = []

    for (const file of files) {
      if (file.endsWith('.json')) {
        const data = await fs.readFile(path.join(SESSIONS_DIR, file), 'utf-8')
        const session = JSON.parse(data)
        // 古い形式との互換性
        if (!session.pages) {
          session.pages = {}
        }
        sessions.push(session)
      }
    }

    // 新しい順にソート
    sessions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    return sessions
  } catch {
    return []
  }
}

// チャットメッセージの追加
export async function addChatMessage(sessionId: string, message: ChatMessage): Promise<void> {
  const session = await getSession(sessionId)
  if (session) {
    session.chatHistory.push(message)
    await saveSession(session)
  }
}

// Base64データをファイルに保存
export async function saveScreenshotFile(
  sessionId: string,
  screenshotId: string,
  dataUrl: string
): Promise<string> {
  const dir = await ensureScreenshotsDir(sessionId)

  // data:image/png;base64,... 形式からBase64部分を抽出
  const matches = dataUrl.match(/^data:image\/(\w+);base64,(.+)$/)
  if (!matches) {
    throw new Error('Invalid data URL format')
  }

  const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1]
  const base64Data = matches[2]
  const filename = `${screenshotId}.${ext}`
  const filePath = path.join(dir, filename)

  // Base64をデコードしてファイルに書き込み
  const buffer = Buffer.from(base64Data, 'base64')
  await fs.writeFile(filePath, buffer)

  // 相対パスを返す（screenshots/sessionId/filename）
  return `screenshots/${sessionId}/${filename}`
}

// スクリーンショットファイルを読み込んでBase64として返す
export async function loadScreenshotFile(relativePath: string): Promise<string | null> {
  const filePath = path.resolve(process.cwd(), relativePath)

  try {
    const buffer = await fs.readFile(filePath)
    const ext = path.extname(filePath).slice(1)
    const mimeType = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`
    const base64 = buffer.toString('base64')
    return `data:${mimeType};base64,${base64}`
  } catch {
    return null
  }
}

// ページにスクリーンショットを追加（dataUrlをファイルに保存）
export async function addScreenshotToPage(
  sessionId: string,
  url: string,
  screenshot: Screenshot & { dataUrl?: string }
): Promise<Screenshot> {
  const session = await getSession(sessionId)
  if (!session) {
    throw new Error('Session not found')
  }

  // dataUrlがあればファイルに保存
  if (screenshot.dataUrl) {
    const relativePath = await saveScreenshotFile(sessionId, screenshot.id, screenshot.dataUrl)
    screenshot.path = relativePath
    // dataUrlはセッションデータには保存しない
    delete screenshot.dataUrl
  }

  const page = getOrCreatePage(session, url)
  page.screenshots.push(screenshot as Screenshot)
  page.lastVisited = new Date()
  await saveSession(session)

  return screenshot as Screenshot
}

// ページにレイアウトノードを設定
export async function updatePageLayoutNodes(
  sessionId: string,
  url: string,
  nodes: LayoutNode[]
): Promise<void> {
  const session = await getSession(sessionId)
  if (session) {
    const page = getOrCreatePage(session, url)
    page.layoutNodes = nodes
    page.lastVisited = new Date()
    await saveSession(session)
  }
}

// ページにフォームデータを設定
export async function updatePageForms(
  sessionId: string,
  url: string,
  forms: FormData[]
): Promise<void> {
  const session = await getSession(sessionId)
  if (session) {
    const page = getOrCreatePage(session, url)
    page.forms = forms
    page.lastVisited = new Date()
    await saveSession(session)
  }
}

// ページにフォーム入力履歴を追加
export async function addPageFormInputHistory(
  sessionId: string,
  url: string,
  history: FormInputHistory
): Promise<void> {
  const session = await getSession(sessionId)
  if (session) {
    const page = getOrCreatePage(session, url)
    page.formInputHistory.push(history)
    page.lastVisited = new Date()
    await saveSession(session)
  }
}

// ページタイトルを更新
export async function updatePageTitle(
  sessionId: string,
  url: string,
  title: string
): Promise<void> {
  const session = await getSession(sessionId)
  if (session) {
    const page = getOrCreatePage(session, url)
    page.title = title
    await saveSession(session)
  }
}

// セッション全体のリンクを更新
export async function updateLinks(sessionId: string, links: ExtractedLink[]): Promise<void> {
  const session = await getSession(sessionId)
  if (session) {
    session.links = links
    await saveSession(session)
  }
}

// ビューポートの更新
export async function updateViewport(sessionId: string, viewport: ViewportPreset): Promise<void> {
  const session = await getSession(sessionId)
  if (session) {
    session.viewport = viewport
    await saveSession(session)
  }
}

// セッション名の更新
export async function updateSessionName(sessionId: string, name: string): Promise<void> {
  const session = await getSession(sessionId)
  if (session) {
    session.name = name
    await saveSession(session)
  }
}

// ページ一覧を取得
export async function getPages(sessionId: string): Promise<PageData[]> {
  const session = await getSession(sessionId)
  if (session) {
    return Object.values(session.pages).sort(
      (a, b) => new Date(b.lastVisited).getTime() - new Date(a.lastVisited).getTime()
    )
  }
  return []
}

// 特定ページのデータを取得
export async function getPageData(sessionId: string, url: string): Promise<PageData | null> {
  const session = await getSession(sessionId)
  if (session) {
    const normalizedUrl = normalizeUrl(url)
    return session.pages[normalizedUrl] || null
  }
  return null
}

// === 後方互換性のための関数（非推奨、徐々に移行） ===

// @deprecated - addScreenshotToPage を使用してください
export async function addScreenshot(sessionId: string, screenshot: Screenshot & { sourceUrl?: string }): Promise<void> {
  const url = screenshot.sourceUrl || 'unknown'
  await addScreenshotToPage(sessionId, url, screenshot)
}

// @deprecated - updatePageLayoutNodes を使用してください
export async function updateLayoutNodes(sessionId: string, nodes: LayoutNode[], url?: string): Promise<void> {
  await updatePageLayoutNodes(sessionId, url || 'unknown', nodes)
}

// @deprecated - updatePageForms を使用してください
export async function updateForms(sessionId: string, forms: FormData[], url?: string): Promise<void> {
  await updatePageForms(sessionId, url || 'unknown', forms)
}

// @deprecated - addPageFormInputHistory を使用してください
export async function addFormInputHistory(sessionId: string, history: FormInputHistory & { url?: string }): Promise<void> {
  const url = history.url || 'unknown'
  await addPageFormInputHistory(sessionId, url, history)
}
