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
        let dataSent = { links: false, layout: false, forms: false, screenshot: false }
        let currentPageUrl = ''
        let currentPageTitle = ''
        let lastCrawlProgress = { current: 0, total: 0 }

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
                  // 永続化
                  sessionService.updateLinks(sessionId, data).catch(console.error)
                  dataSent.links = true
                  tokenBuffer = ''
                }
                // レイアウト解析結果
                else if (!dataSent.layout && data[0].id?.startsWith('node-') && data[0].tagName) {
                  console.log('Parsed layout nodes from response:', data.length)
                  socket.emit('inspect:layout:result', { nodes: data, url: currentPageUrl || undefined })
                  // 永続化（ページベース）
                  if (currentPageUrl) {
                    sessionService.updatePageLayoutNodes(sessionId, currentPageUrl, data).catch(console.error)
                  }
                  dataSent.layout = true
                  tokenBuffer = ''
                }
                // フォーム解析結果
                else if (!dataSent.forms && data[0].cssSelector && data[0].fields) {
                  console.log('Parsed forms from response:', data.length)
                  socket.emit('inspect:forms:result', { forms: data, url: currentPageUrl || undefined })
                  // 永続化（ページベース）
                  if (currentPageUrl) {
                    sessionService.updatePageForms(sessionId, currentPageUrl, data).catch(console.error)
                  }
                  dataSent.forms = true
                  tokenBuffer = ''
                }
              }
            } catch (e) {
              // パース失敗、まだ不完全かもしれないので継続
            }
          }

          // スクリーンショット（base64画像データ）を検出
          if (!dataSent.screenshot) {
            const screenshotMatch = tokenBuffer.match(/data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]{100,})/i)
            if (screenshotMatch) {
              const dataUrl = screenshotMatch[0]
              console.log('Screenshot detected, sending to client')

              const screenshot = {
                id: uuidv4(),
                filename: `screenshot-${Date.now()}.png`,
                timestamp: new Date(),
                path: '',
                dataUrl: dataUrl,
                sessionId: sessionId,
                sourceUrl: currentPageUrl || undefined,
                pageTitle: currentPageTitle || undefined,
              }

              socket.emit('screenshot:new', { screenshot })
              dataSent.screenshot = true
              // スクショデータは大きいのでバッファからクリア
              tokenBuffer = tokenBuffer.replace(dataUrl, '[SCREENSHOT]')
            }
          }

          // URLを追跡（navigate_pageの結果など）
          const urlPatterns = [
            /(?:navigat(?:ed|ing)\s+to|opened|current\s+URL|URL[:\s]+|ページ[:\s]+|アクセス[:\s]*)[:\s]*["']?(https?:\/\/[^\s"'\]]+|file:\/\/[^\s"'\]]+)["']?/i,
            /(?:https?:\/\/[^\s"'\]]+|file:\/\/[^\s"'\]]+)(?:\s*に(?:遷移|移動|アクセス))/,
            /"url"\s*:\s*"(https?:\/\/[^\s"'\]]+|file:\/\/[^\s"'\]]+)"/i,
          ]
          for (const pattern of urlPatterns) {
            const urlMatch = tokenBuffer.match(pattern)
            if (urlMatch) {
              const newUrl = urlMatch[1] || urlMatch[0].match(/(https?:\/\/[^\s"'\]]+|file:\/\/[^\s"'\]]+)/)?.[0]
              if (newUrl && newUrl !== currentPageUrl) {
                currentPageUrl = newUrl
                console.log('Current page URL:', currentPageUrl)
                // ブラウザ状態を送信
                socket.emit('browser:status', { connected: true, url: currentPageUrl })
                break
              }
            }
          }

          // タイトルを追跡
          const titleMatch = tokenBuffer.match(/(?:title[:\s]+|タイトル[:\s]+|ページタイトル[:\s]+)["']?([^"'\n]+)["']?/i)
          if (titleMatch) {
            const newTitle = titleMatch[1].trim()
            if (newTitle !== currentPageTitle) {
              currentPageTitle = newTitle
              // タイトルを永続化
              if (currentPageUrl) {
                sessionService.updatePageTitle(sessionId, currentPageUrl, currentPageTitle).catch(console.error)
              }
            }
          }

          // クロール進捗を検出
          // パターン例: "1/16", "2件目/16件", "URL 3 of 16", "3番目", "進捗: 4/16"
          const progressPatterns = [
            /(\d+)\s*番目.*?全(\d+)/,                        // 1番目...全16件
            /(\d+)\s*件目.*?全(\d+)/,                        // 1件目...全16件
            /(\d+)\s*[\/／]\s*(\d+)(?:\s*件|\s*URL|\s*ページ)?/,  // 1/16, 1／16件
            /(?:URL|page|ページ)\s*(\d+)\s*(?:of|\/)\s*(\d+)/i,  // URL 1 of 16
            /進捗[:\s]*(\d+)\s*[\/／]\s*(\d+)/,              // 進捗: 1/16
            /完了[:\s]*(\d+)\s*[\/／]\s*(\d+)/,              // 完了: 1/16
          ]

          // すべてのマッチを見つけて最大のcurrentを取得
          let maxCurrent = 0
          let detectedTotal = 0
          for (const pattern of progressPatterns) {
            const matches = tokenBuffer.matchAll(new RegExp(pattern, 'g'))
            for (const match of matches) {
              const current = parseInt(match[1], 10)
              const total = parseInt(match[2], 10)
              if (current > 0 && total > 0 && current <= total && current > maxCurrent) {
                maxCurrent = current
                detectedTotal = total
              }
            }
          }

          // 進捗が更新された場合のみ送信
          if (maxCurrent > lastCrawlProgress.current ||
              (detectedTotal > 0 && detectedTotal !== lastCrawlProgress.total)) {
            lastCrawlProgress = { current: maxCurrent, total: detectedTotal }
            socket.emit('crawl:progress', { current: maxCurrent, total: detectedTotal })
            console.log('Crawl progress:', maxCurrent, '/', detectedTotal)
          }

          // バッファが大きくなりすぎたらクリア（スクショ対応で大きめに）
          if (tokenBuffer.length > 500000) {
            tokenBuffer = ''
            dataSent = { links: false, layout: false, forms: false, screenshot: false }
          }
        })

        service.on('done', () => {
          // ターン終了時にバッファをリセット
          tokenBuffer = ''
          dataSent = { links: false, layout: false, forms: false, screenshot: false }
          socket.emit('chat:done', { sessionId })
        })

        service.on('error', (error: string) => {
          socket.emit('chat:error', { error, sessionId })
        })

        service.on('tool_result', async (result: any) => {
          // スクリーンショット結果の処理
          if (result.tool_name === 'take_screenshot' && result.content) {
            console.log('Screenshot taken via tool_result')
          }
        })

        // 画像イベント（スクリーンショットなど）
        service.on('image', async (imageData: { tool_use_id: string; data: string; media_type: string }) => {
          console.log('Image received from Claude CLI')

          const dataUrl = `data:${imageData.media_type};base64,${imageData.data}`

          const screenshot = {
            id: uuidv4(),
            filename: `screenshot-${Date.now()}.png`,
            timestamp: new Date(),
            path: '',
            dataUrl: dataUrl,
            sessionId: sessionId,
            sourceUrl: currentPageUrl || undefined,
            pageTitle: currentPageTitle || undefined,
          }

          socket.emit('screenshot:new', { screenshot, url: currentPageUrl || undefined })
          console.log('Screenshot sent to client:', screenshot.id)

          // 永続化（ページベース）
          try {
            if (currentPageUrl) {
              await sessionService.addScreenshotToPage(sessionId, currentPageUrl, screenshot)
            }
            console.log('Screenshot persisted:', screenshot.id)
          } catch (err) {
            console.error('Failed to persist screenshot:', err)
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
  // フィールドに対応するラベルを取得する関数
  function getFieldLabel(field) {
    // 1. label[for="id"]による関連付け
    if (field.id) {
      const labelFor = document.querySelector('label[for="' + field.id + '"]');
      if (labelFor) return labelFor.textContent.trim();
    }
    // 2. 親要素内のlabel（fieldがlabelの子）
    const parentLabel = field.closest('label');
    if (parentLabel) {
      const text = parentLabel.textContent.replace(field.value || '', '').trim();
      if (text) return text;
    }
    // 3. 直前の兄弟要素がlabel
    let prev = field.previousElementSibling;
    while (prev) {
      if (prev.tagName.toLowerCase() === 'label') return prev.textContent.trim();
      if (prev.querySelector && prev.querySelector('label')) {
        return prev.querySelector('label').textContent.trim();
      }
      prev = prev.previousElementSibling;
    }
    // 4. aria-label属性
    if (field.getAttribute('aria-label')) return field.getAttribute('aria-label');
    // 5. aria-labelledby属性
    if (field.getAttribute('aria-labelledby')) {
      const labelledBy = document.getElementById(field.getAttribute('aria-labelledby'));
      if (labelledBy) return labelledBy.textContent.trim();
    }
    // 6. placeholder（フォールバック）
    if (field.placeholder) return field.placeholder;
    // 7. name属性から推測
    if (field.name) return field.name;
    return undefined;
  }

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
          label: getFieldLabel(field),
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
[{"id":"form1","cssSelector":"#form1","fields":[{"type":"text","name":"email","label":"メールアドレス","cssSelector":"#email",...}]}, ...]`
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

  // セッション一覧取得
  socket.on('session:list', async () => {
    try {
      const sessions = await sessionService.listSessions()
      // base64データを除外して軽量化
      const lightSessions = sessions.map(s => {
        const pages = Object.values(s.pages || {})
        const screenshotCount = pages.reduce((sum, p) => sum + (p.screenshots?.length || 0), 0)
        const formCount = pages.reduce((sum, p) => sum + (p.forms?.length || 0), 0)
        return {
          id: s.id,
          name: s.name,
          createdAt: s.createdAt,
          updatedAt: s.updatedAt,
          pageCount: pages.length,
          screenshotCount,
          linkCount: s.links?.length || 0,
          formCount,
        }
      })
      socket.emit('session:list', { sessions: lightSessions })
    } catch (err) {
      console.error('Failed to list sessions:', err)
      socket.emit('session:error', { error: 'Failed to list sessions' })
    }
  })

  // セッション読み込み（復元）
  socket.on('session:load', async ({ sessionId }) => {
    try {
      const session = await sessionService.getSession(sessionId)
      if (session) {
        socket.emit('session:loaded', { session })
        console.log('Session loaded:', sessionId)
      } else {
        socket.emit('session:error', { error: 'Session not found' })
      }
    } catch (err) {
      console.error('Failed to load session:', err)
      socket.emit('session:error', { error: 'Failed to load session' })
    }
  })

  // セッション削除
  socket.on('session:delete', async ({ sessionId }) => {
    try {
      await sessionService.deleteSession(sessionId)
      // 関連するClaudeサービスも停止
      const service = getClaudeService(sessionId)
      if (service) {
        service.stop()
        removeClaudeService(sessionId)
      }
      socket.emit('session:deleted', { sessionId })
      console.log('Session deleted:', sessionId)
    } catch (err) {
      console.error('Failed to delete session:', err)
      socket.emit('session:error', { error: 'Failed to delete session' })
    }
  })

  // セッション名更新
  socket.on('session:rename', async ({ sessionId, name }) => {
    try {
      await sessionService.updateSessionName(sessionId, name)
      socket.emit('session:renamed', { sessionId, name })
    } catch (err) {
      console.error('Failed to rename session:', err)
      socket.emit('session:error', { error: 'Failed to rename session' })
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
