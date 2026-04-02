import fs from 'fs/promises'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import type { Session, ChatMessage } from '../types/index.js'

const SESSIONS_DIR = path.resolve(process.cwd(), 'sessions')

async function ensureSessionsDir(): Promise<void> {
  await fs.mkdir(SESSIONS_DIR, { recursive: true })
}

export async function createSession(targetUrl?: string): Promise<Session> {
  await ensureSessionsDir()

  const session: Session = {
    id: uuidv4(),
    createdAt: new Date(),
    targetUrl: targetUrl || '',
    screenshots: [],
    chatHistory: [],
  }

  await saveSession(session)
  return session
}

export async function getSession(sessionId: string): Promise<Session | null> {
  const filePath = path.join(SESSIONS_DIR, `${sessionId}.json`)

  try {
    const data = await fs.readFile(filePath, 'utf-8')
    return JSON.parse(data)
  } catch {
    return null
  }
}

export async function saveSession(session: Session): Promise<void> {
  await ensureSessionsDir()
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
        sessions.push(JSON.parse(data))
      }
    }

    // 新しい順にソート
    sessions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    return sessions
  } catch {
    return []
  }
}

export async function addChatMessage(sessionId: string, message: ChatMessage): Promise<void> {
  const session = await getSession(sessionId)
  if (session) {
    session.chatHistory.push(message)
    await saveSession(session)
  }
}
