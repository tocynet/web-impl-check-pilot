import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import dotenv from 'dotenv'
import { v4 as uuidv4 } from 'uuid'

import sessionsRouter from './routes/sessions.js'
import screenshotsRouter from './routes/screenshots.js'
import {
  createClaudeService,
  getClaudeService,
  removeClaudeService,
} from './services/claudeCliService.js'
import * as sessionService from './services/sessionService.js'

dotenv.config()

const PORT = process.env.PORT || 3001
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000'

const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: {
    origin: FRONTEND_URL,
    methods: ['GET', 'POST'],
  },
})

// Middleware
app.use(cors({ origin: FRONTEND_URL }))
app.use(express.json())

// REST API Routes
app.use('/api/sessions', sessionsRouter)
app.use('/api/screenshots', screenshotsRouter)

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// WebSocket handlers
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id)

  // チャットメッセージ送信
  socket.on('chat:send', async ({ message, sessionId }) => {
    console.log('Chat message received:', { sessionId, message: message.substring(0, 50) })

    try {
      let service = getClaudeService(sessionId)

      if (!service || !service.isRunning()) {
        service = createClaudeService(sessionId)

        service.on('token', (token: string) => {
          socket.emit('chat:token', { token, sessionId })
        })

        service.on('done', () => {
          socket.emit('chat:done', { sessionId })
        })

        service.on('error', (error: string) => {
          socket.emit('chat:error', { error, sessionId })
        })

        service.on('tool_result', async (result: any) => {
          // スクリーンショット結果の処理
          if (result.tool_name === 'take_screenshot' && result.content) {
            // スクリーンショットの保存と通知はここで行う
            console.log('Screenshot taken')
          }
        })

        await service.start()
      }

      // ユーザーメッセージを保存
      await sessionService.addChatMessage(sessionId, {
        id: uuidv4(),
        role: 'user',
        content: message,
        timestamp: new Date(),
      })

      service.sendMessage(message)
    } catch (error) {
      console.error('Error sending chat message:', error)
      socket.emit('chat:error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        sessionId,
      })
    }
  })

  // 生成停止
  socket.on('chat:stop', ({ sessionId }) => {
    const service = getClaudeService(sessionId)
    if (service) {
      service.stop()
    }
  })

  // スクリーンショット要求
  socket.on('screenshot:request', ({ sessionId }) => {
    const service = getClaudeService(sessionId)
    if (service && service.isRunning()) {
      service.sendMessage('現在のページのスクリーンショットを撮影してください')
    }
  })

  // レイアウト解析要求
  socket.on('inspect:layout', ({ sessionId }) => {
    const service = getClaudeService(sessionId)
    if (service && service.isRunning()) {
      service.sendMessage(
        'ページのレイアウト構造を解析して、トップレベルのブロック要素（header, nav, main, section, article, aside, footer, div）を一覧で教えてください。各要素のid, class, aria属性も含めてください。'
      )
    }
  })

  // フォーム解析要求
  socket.on('inspect:forms', ({ sessionId }) => {
    const service = getClaudeService(sessionId)
    if (service && service.isRunning()) {
      service.sendMessage(
        'ページ内のすべてのフォームを解析して、各フォームに含まれるinput, select, textarea, button要素の詳細（type, name, id, placeholder, required, options等）を教えてください。'
      )
    }
  })

  // 要素ハイライト
  socket.on('highlight:element', ({ cssSelector }) => {
    // TODO: MCP経由でブラウザの要素をハイライト
    console.log('Highlight element:', cssSelector)
  })

  // 切断時のクリーンアップ
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id)
  })
})

// サーバー起動
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
  console.log(`Frontend URL: ${FRONTEND_URL}`)
})
