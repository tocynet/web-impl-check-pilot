import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import dotenv from 'dotenv'
import { v4 as uuidv4 } from 'uuid'

import sessionsRouter from './routes/sessions.js'
import screenshotsRouter from './routes/screenshots.js'
import permissionsRouter from './routes/permissions.js'
import {
  createClaudeService,
  getClaudeService,
  removeClaudeService,
} from './services/claudeCliService.js'
import * as sessionService from './services/sessionService.js'
import { permissionService } from './services/permissionService.js'

dotenv.config()

const PORT = process.env.PORT || 4001
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:4000'

// 許可するオリジンのリスト
const allowedOrigins = [
  FRONTEND_URL,
  'http://localhost:4000',
  'http://127.0.0.1:4000',
  'http://192.168.0.7:4000',
]

const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
  },
})

// Middleware
app.use(cors({ origin: allowedOrigins }))
app.use(express.json())

// REST API Routes
app.use('/api/sessions', sessionsRouter)
app.use('/api/screenshots', screenshotsRouter)
app.use('/api/permissions', permissionsRouter)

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

        // トークンバッファ（構造化データをパースするため）
        let tokenBuffer = ''
        let dataSent = { links: false, layout: false, forms: false }

        service.on('token', (token: string) => {
          console.log('Sending token to client:', token.slice(0, 50))
          socket.emit('chat:token', { token, sessionId })

          // トークンを蓄積して構造化データをパースする
          tokenBuffer += token

          // JSON配列を検出してパース
          const jsonMatch = tokenBuffer.match(/```json\s*(\[[\s\S]*?\])\s*```/i) ||
                            tokenBuffer.match(/(\[\s*\{[\s\S]*?\}\s*\])/i)
          if (jsonMatch) {
            try {
              const jsonStr = jsonMatch[1]
              const data = JSON.parse(jsonStr)

              if (Array.isArray(data) && data.length > 0) {
                // リンク抽出結果
                if (!dataSent.links && data[0].id?.startsWith('link-')) {
                  console.log('Parsed links from response:', data.length)
                  socket.emit('links:extract:result', { links: data })
                  dataSent.links = true
                  tokenBuffer = ''
                }
                // レイアウト解析結果
                else if (!dataSent.layout && data[0].id?.startsWith('node-') && data[0].tagName) {
                  console.log('Parsed layout nodes from response:', data.length)
                  socket.emit('inspect:layout:result', { nodes: data })
                  dataSent.layout = true
                  tokenBuffer = ''
                }
                // フォーム解析結果
                else if (!dataSent.forms && data[0].cssSelector && data[0].fields) {
                  console.log('Parsed forms from response:', data.length)
                  socket.emit('inspect:forms:result', { forms: data })
                  dataSent.forms = true
                  tokenBuffer = ''
                }
              }
            } catch (e) {
              // パース失敗、まだ不完全かもしれないので継続
            }
          }

          // バッファが大きくなりすぎたらクリア
          if (tokenBuffer.length > 100000) {
            tokenBuffer = ''
            dataSent = { links: false, layout: false, forms: false }
          }
        })

        service.on('done', () => {
          // ターン終了時にバッファをリセット
          tokenBuffer = ''
          dataSent = { links: false, layout: false, forms: false }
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
        `ページのレイアウト構造を解析してください。evaluate_scriptを使用して、以下のJavaScriptを実行し、結果をJSON形式で返してください:

\`\`\`javascript
(function() {
  const blockTags = ['header', 'nav', 'main', 'section', 'article', 'aside', 'footer', 'div'];
  let nodeId = 0;

  function getSelector(el) {
    if (el.id) return '#' + el.id;
    let path = el.tagName.toLowerCase();
    if (el.className) path += '.' + el.className.split(' ').filter(c => c).join('.');
    return path;
  }

  function processElement(el, depth) {
    if (depth > 3) return null;
    const tagName = el.tagName.toLowerCase();
    if (!blockTags.includes(tagName)) return null;

    const children = [];
    for (const child of el.children) {
      const childNode = processElement(child, depth + 1);
      if (childNode) children.push(childNode);
    }

    return {
      id: 'node-' + (nodeId++),
      tagName: tagName,
      attributes: {
        id: el.id || undefined,
        className: el.className || undefined,
        ariaLabel: el.getAttribute('aria-label') || undefined,
        role: el.getAttribute('role') || undefined
      },
      cssSelector: getSelector(el),
      childCount: el.children.length,
      children: children.length > 0 ? children : undefined,
      isBlock: true
    };
  }

  const results = [];
  for (const child of document.body.children) {
    const node = processElement(child, 0);
    if (node) results.push(node);
  }
  return results;
})()
\`\`\`

結果は以下の形式で返してください（JSON配列のみ、説明文は不要）:
[{"id":"node-0","tagName":"header","attributes":{...},"cssSelector":"...","childCount":0,"isBlock":true}, ...]`
      )
    }
  })

  // フォーム解析要求
  socket.on('inspect:forms', ({ sessionId }) => {
    const service = getClaudeService(sessionId)
    if (service && service.isRunning()) {
      service.sendMessage(
        `ページ内のすべてのフォームを解析してください。evaluate_scriptを使用して、以下のJavaScriptを実行し、結果をJSON形式で返してください:

\`\`\`javascript
(function() {
  const forms = document.querySelectorAll('form');
  return Array.from(forms).map((form, formIdx) => {
    const fields = form.querySelectorAll('input, select, textarea, button');
    return {
      id: form.id || undefined,
      name: form.name || undefined,
      action: form.action || undefined,
      method: form.method || 'get',
      cssSelector: form.id ? '#' + form.id : 'form:nth-of-type(' + (formIdx + 1) + ')',
      fields: Array.from(fields).map((field, fieldIdx) => {
        const tagName = field.tagName.toLowerCase();
        const type = field.type || (tagName === 'select' ? 'select' : tagName === 'textarea' ? 'textarea' : 'text');
        let options;
        if (tagName === 'select') {
          options = Array.from(field.options).map(opt => ({
            value: opt.value,
            label: opt.textContent,
            selected: opt.selected
          }));
        }
        return {
          type: type,
          tagName: tagName,
          name: field.name || undefined,
          id: field.id || undefined,
          value: field.value || undefined,
          placeholder: field.placeholder || undefined,
          required: field.required || false,
          disabled: field.disabled || false,
          checked: field.checked,
          options: options,
          cssSelector: field.id ? '#' + field.id : (field.name ? '[name="' + field.name + '"]' : tagName + ':nth-of-type(' + (fieldIdx + 1) + ')')
        };
      })
    };
  });
})()
\`\`\`

結果は以下の形式で返してください（JSON配列のみ、説明文は不要）:
[{"id":"form1","cssSelector":"#form1","fields":[{"type":"text","name":"email","cssSelector":"#email",...}]}, ...]`
      )
    }
  })

  // 要素ハイライト
  socket.on('highlight:element', ({ cssSelector, sessionId }) => {
    console.log('Highlight element:', cssSelector)

    if (!cssSelector) {
      return
    }

    const service = getClaudeService(sessionId)
    if (service && service.isRunning()) {
      // MCP経由でブラウザの要素をハイライト（CSSオーバーレイを使用）
      service.sendMessage(
        `以下のCSSセレクタの要素を一時的にハイライトしてください。要素に赤い枠線（3px solid red）を追加し、3秒後に元に戻してください。JavaScriptで実装してください: ${cssSelector}`
      )
    }
  })

  // リンク抽出要求
  socket.on('links:extract', ({ sessionId }) => {
    console.log('Link extraction requested:', sessionId)
    const service = getClaudeService(sessionId)
    if (service && service.isRunning()) {
      service.sendMessage(
        `現在のページ内のすべてのリンク（aタグ）を抽出してください。evaluate_scriptを使用して、以下のJavaScriptを実行し、結果をJSON形式で返してください:

\`\`\`javascript
Array.from(document.querySelectorAll('a[href]')).map((a, i) => ({
  id: 'link-' + i,
  url: a.href,
  text: a.textContent?.trim() || '',
  href: a.getAttribute('href') || '',
  absoluteUrl: a.href,
  cssSelector: a.id ? '#' + a.id : 'a[href="' + a.getAttribute('href') + '"]',
  isExternal: a.hostname !== window.location.hostname
}))
\`\`\`

結果は以下の形式で返してください（JSON配列のみ、説明文は不要）:
[{"id":"link-0","url":"...","text":"...","href":"...","absoluteUrl":"...","cssSelector":"...","isExternal":false}, ...]`
      )
    }
  })

  // 切断時のクリーンアップ
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id)
  })
})

// パーミッションリクエストをWebSocketでブロードキャスト
permissionService.on('permission_request', (request) => {
  console.log('Broadcasting permission request:', request.id)
  io.emit('permission:request', request)
})

permissionService.on('permission_resolved', (data) => {
  console.log('Broadcasting permission resolved:', data.id)
  io.emit('permission:resolved', data)
})

// サーバー起動
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
  console.log(`Frontend URL: ${FRONTEND_URL}`)

  // sync_claude に Webhook を登録（起動時）
  const webhookUrl = `http://localhost:${PORT}/api/permissions/webhook`
  permissionService.registerWebhook(webhookUrl).then((success) => {
    if (success) {
      console.log(`Webhook registered: ${webhookUrl}`)
    } else {
      console.warn('Failed to register webhook with sync_claude')
    }
  })
})
