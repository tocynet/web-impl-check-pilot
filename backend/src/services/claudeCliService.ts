import { spawn, ChildProcess } from 'child_process'
import { EventEmitter } from 'events'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Claude CLI の出力タイプ (stream-json format)
export interface ClaudeStreamMessage {
  type: 'system' | 'assistant' | 'user' | 'result'
  subtype?: string
  content?: ClaudeContent[]
  message?: {
    id: string
    type: 'message'
    role: 'assistant' | 'user'
    content: ClaudeContent[]
    model?: string
    stop_reason?: string
  }
  session_id?: string
  costUSD?: number
  duration_ms?: number
  is_error?: boolean
  result?: string
  errors?: string[]
}

export type ClaudeContent =
  | { type: 'text'; text: string }
  | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> }
  | { type: 'tool_result'; tool_use_id: string; content: string | ToolResultContent[]; is_error?: boolean }

export interface ToolResultContent {
  type: 'text' | 'image'
  text?: string
  source?: {
    data: string
    media_type?: string
  }
}

export interface ClaudeCliServiceOptions {
  mcpConfigPath?: string
  workingDirectory?: string
  systemPrompt?: string
}

// Chrome DevTools MCP を使用するためのデフォルトシステムプロンプト
const DEFAULT_SYSTEM_PROMPT = `あなたはWebページのテスト自動化アシスタントです。
ユーザーからの指示に基づいて、Chrome DevTools MCP ツールを使用してブラウザを操作します。

## 重要なルール

1. **必ず chrome-devtools MCP ツールを使用してください**
   - ブラウザ操作には mcp__chrome-devtools__* ツールを使用します
   - ファイル操作（Read, Write, Edit）やBashコマンドは使用しないでください
   - ページのスナップショット取得: mcp__chrome-devtools__take_snapshot
   - スクリーンショット取得: mcp__chrome-devtools__take_screenshot
   - 要素のクリック: mcp__chrome-devtools__click
   - テキスト入力: mcp__chrome-devtools__fill
   - ページ遷移: mcp__chrome-devtools__navigate_page
   - 新しいタブを開く: mcp__chrome-devtools__new_page

2. **操作の流れ**
   - まず mcp__chrome-devtools__take_snapshot でページの構造を確認
   - 要素の uid を使用して操作を実行
   - 操作後は結果を確認

3. **応答形式**
   - 操作内容と結果を簡潔に日本語で報告してください
   - エラーが発生した場合は原因と対処法を説明してください

Chrome が起動していない場合や接続できない場合は、ユーザーに Chrome を --remote-debugging-port=9222 オプションで起動するよう案内してください。`

/**
 * StreamParser: Claude CLI の stream-json 出力をパース（NDJSON形式）
 */
class StreamParser {
  private buffer: string = ''
  private onMessage: (message: ClaudeStreamMessage) => void
  private onError: (error: Error) => void

  constructor(
    onMessage: (message: ClaudeStreamMessage) => void,
    onError: (error: Error) => void
  ) {
    this.onMessage = onMessage
    this.onError = onError
  }

  write(chunk: string): void {
    this.buffer += chunk
    const lines = this.buffer.split('\n')
    this.buffer = lines.pop() || ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed) continue

      try {
        const message = JSON.parse(trimmed) as ClaudeStreamMessage
        this.onMessage(message)
      } catch (error) {
        this.onError(new Error(`Failed to parse JSON: ${trimmed.slice(0, 100)}...`))
      }
    }
  }

  flush(): void {
    const trimmed = this.buffer.trim()
    if (trimmed) {
      try {
        const message = JSON.parse(trimmed) as ClaudeStreamMessage
        this.onMessage(message)
      } catch {
        // 最後の不完全なデータは無視
      }
    }
    this.buffer = ''
  }
}

export class ClaudeCliService extends EventEmitter {
  private process: ChildProcess | null = null
  private parser: StreamParser
  private sessionId: string
  private options: ClaudeCliServiceOptions
  private _ready: boolean = false

  constructor(sessionId: string, options: ClaudeCliServiceOptions = {}) {
    super()
    this.sessionId = sessionId
    this.options = options
    this.parser = new StreamParser(
      (message) => this.handleMessage(message),
      (error) => console.warn('Stream parse warning:', error.message)
    )
  }

  async start(): Promise<void> {
    if (this.process) {
      throw new Error('Claude CLI process already running')
    }

    const mcpConfigPath = this.options.mcpConfigPath ||
      path.resolve(__dirname, '../../../mcp_config.json')

    const systemPrompt = this.options.systemPrompt || DEFAULT_SYSTEM_PROMPT

    const args = [
      '-p', // print mode (non-interactive)
      '--verbose', // required for stream-json output
      '--output-format', 'stream-json',
      '--input-format', 'stream-json',
      '--session-id', this.sessionId,
      '--system-prompt', systemPrompt,
    ]

    // MCP設定がある場合のみ追加
    if (mcpConfigPath) {
      args.push('--mcp-config', mcpConfigPath)
    }

    // 許可するツールを chrome-devtools MCP のみに制限
    args.push('--allowedTools', 'mcp__chrome-devtools__*')

    console.log('Starting Claude CLI with args:', JSON.stringify(args, null, 2))

    // 環境変数をクリーン（ネストセッション防止）
    const cleanEnv = { ...process.env }
    delete cleanEnv.CLAUDECODE
    delete cleanEnv.CLAUDE_CODE_ENTRYPOINT

    this.process = spawn('claude', args, {
      cwd: this.options.workingDirectory || process.cwd(),
      env: cleanEnv,
      stdio: ['pipe', 'pipe', 'pipe'],
    })

    this.process.stdout?.on('data', (data: Buffer) => {
      this.parser.write(data.toString())
    })

    this.process.stderr?.on('data', (data: Buffer) => {
      const text = data.toString()
      console.error('Claude CLI stderr:', text)
    })

    this.process.on('close', (code) => {
      console.log('Claude CLI process exited with code:', code)
      this.parser.flush()
      this.emit('close', code)
      this.process = null
      this._ready = false
    })

    this.process.on('error', (err) => {
      console.error('Claude CLI process error:', err)
      this.emit('error', err.message)
    })

    // -p モードでは起動直後から入力受付可能
    this._ready = true
    console.log('Claude CLI process started, ready for input')
  }

  private handleMessage(message: ClaudeStreamMessage): void {
    console.log('Claude output:', message.type, message.subtype || '', JSON.stringify(message).slice(0, 500))

    switch (message.type) {
      case 'assistant':
        // アシスタントメッセージのコンテンツを処理
        // content は message.content または message.message.content にある可能性がある
        const contents = message.content || message.message?.content
        if (contents) {
          for (const content of contents) {
            if (content.type === 'text') {
              console.log('Emitting token:', content.text.slice(0, 100))
              this.emit('token', content.text)
            } else if (content.type === 'tool_use') {
              console.log('Tool use:', content.name)
              this.emit('tool_use', content)
            } else if (content.type === 'tool_result') {
              this.emit('tool_result', content)
            }
          }
        }
        break

      case 'result':
        // ターン終了
        if (message.is_error) {
          this.emit('error', message.errors?.join('\n') || 'Unknown error')
        }
        this.emit('done', {
          sessionId: message.session_id,
          costUSD: message.costUSD,
          durationMs: message.duration_ms,
        })
        break

      case 'system':
        // システムメッセージ（初期化時など）
        console.log('System message:', message.subtype)
        break

      case 'user':
        // ユーザーメッセージ（tool_resultを含む）
        const userContents = message.message?.content
        if (userContents && Array.isArray(userContents)) {
          for (const content of userContents) {
            if (content.type === 'tool_result') {
              // tool_resultの中身を確認（テキスト、画像データなど）
              if (Array.isArray(content.content)) {
                for (const item of content.content) {
                  if (item.type === 'text' && item.text) {
                    // ツール結果のテキストをトークンとして送信（URL検出などに使用）
                    console.log('Tool result text:', item.text.slice(0, 100))
                    this.emit('token', item.text)
                  } else if (item.type === 'image' && item.source?.data) {
                    // 画像データを検出
                    console.log('Image found in tool_result')
                    this.emit('image', {
                      tool_use_id: content.tool_use_id,
                      data: item.source.data,
                      media_type: item.source.media_type || 'image/png',
                    })
                  }
                }
              } else if (typeof content.content === 'string') {
                // content が文字列の場合
                console.log('Tool result string:', content.content.slice(0, 100))
                this.emit('token', content.content)
              }
            }
          }
        }
        break
    }
  }

  sendMessage(message: string): void {
    if (!this.process || !this.process.stdin) {
      throw new Error('Claude CLI process not running')
    }

    if (!this._ready) {
      throw new Error('Claude CLI process not ready')
    }

    // Claude CLI stream-json format: {"type":"user","message":{"role":"user","content":"..."}}
    const input = JSON.stringify({
      type: 'user',
      message: { role: 'user', content: message },
    }) + '\n'

    console.log('Sending message to Claude CLI')
    this.process.stdin.write(input)
  }

  stop(): void {
    if (this.process) {
      this.process.kill('SIGTERM')
      this.process = null
      this._ready = false
    }
  }

  isRunning(): boolean {
    return this.process !== null && this._ready
  }
}

// セッションごとのClaude CLI プロセス管理
const processes = new Map<string, ClaudeCliService>()

export function getClaudeService(sessionId: string): ClaudeCliService | undefined {
  return processes.get(sessionId)
}

export function createClaudeService(sessionId: string, options?: ClaudeCliServiceOptions): ClaudeCliService {
  const existing = processes.get(sessionId)
  if (existing) {
    existing.stop()
  }

  const service = new ClaudeCliService(sessionId, options)
  processes.set(sessionId, service)
  return service
}

export function removeClaudeService(sessionId: string): void {
  const service = processes.get(sessionId)
  if (service) {
    service.stop()
    processes.delete(sessionId)
  }
}
