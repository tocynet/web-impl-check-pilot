import fs from 'fs/promises'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import type { Screenshot } from '../types/index.js'

const SCREENSHOTS_DIR = path.resolve(process.cwd(), 'screenshots')

export async function ensureScreenshotDir(sessionId: string): Promise<string> {
  const dir = path.join(SCREENSHOTS_DIR, sessionId)
  await fs.mkdir(dir, { recursive: true })
  return dir
}

export async function saveScreenshot(
  sessionId: string,
  base64Data: string,
  sequence: number
): Promise<Screenshot> {
  const dir = await ensureScreenshotDir(sessionId)

  const now = new Date()
  const timestamp = now.toISOString().replace(/[-:]/g, '').replace('T', '_').split('.')[0]
  const filename = `shot_${String(sequence).padStart(3, '0')}_${timestamp}.png`
  const filePath = path.join(dir, filename)

  // base64データからプレフィックスを除去
  const base64Content = base64Data.replace(/^data:image\/png;base64,/, '')
  const buffer = Buffer.from(base64Content, 'base64')

  await fs.writeFile(filePath, buffer)

  const screenshot: Screenshot = {
    id: uuidv4(),
    filename,
    timestamp: now,
    path: filePath,
    sessionId,
  }

  return screenshot
}

export async function getScreenshots(sessionId: string): Promise<Screenshot[]> {
  const dir = path.join(SCREENSHOTS_DIR, sessionId)

  try {
    const files = await fs.readdir(dir)
    const screenshots: Screenshot[] = []

    for (const filename of files) {
      if (filename.endsWith('.png')) {
        const filePath = path.join(dir, filename)
        const stat = await fs.stat(filePath)

        screenshots.push({
          id: uuidv4(),
          filename,
          timestamp: stat.mtime,
          path: filePath,
          sessionId,
        })
      }
    }

    // 新しい順にソート
    screenshots.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    return screenshots
  } catch {
    return []
  }
}

export async function getScreenshotData(filePath: string): Promise<string> {
  // 相対パス（screenshots/sessionId/filename）の場合は絶対パスに変換
  const absolutePath = path.isAbsolute(filePath)
    ? filePath
    : path.resolve(process.cwd(), filePath)

  const buffer = await fs.readFile(absolutePath)
  const ext = path.extname(absolutePath).slice(1)
  const mimeType = ext === 'jpg' ? 'image/jpeg' : `image/${ext || 'png'}`
  return `data:${mimeType};base64,${buffer.toString('base64')}`
}

export async function deleteScreenshot(filePath: string): Promise<void> {
  await fs.unlink(filePath)
}

export async function deleteAllScreenshots(sessionId: string): Promise<void> {
  const dir = path.join(SCREENSHOTS_DIR, sessionId)
  try {
    await fs.rm(dir, { recursive: true })
  } catch {
    // ディレクトリが存在しない場合は無視
  }
}
