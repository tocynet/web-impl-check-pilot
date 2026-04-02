import { spawn, ChildProcess } from 'child_process'
import { EventEmitter } from 'events'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export interface ClaudeCliServiceOptions {
  mcpConfigPath?: string
  workingDirectory?: string
}

export class ClaudeCliService extends EventEmitter {
  private process: ChildProcess | null = null
  private sessionId: string
  private options: ClaudeCliServiceOptions

  constructor(sessionId: string, options: ClaudeCliServiceOptions = {}) {
    super()
    this.sessionId = sessionId
    this.options = options
  }

  async start(): Promise<void> {
    if (this.process) {
      throw new Error('Claude CLI process already running')
    }

    const mcpConfigPath = this.options.mcpConfigPath ||
      path.resolve(__dirname, '../../../mcp_config.json')

    const args = [
      '--mcp-config', mcpConfigPath,
      '--output-format', 'stream-json',
    ]

    this.process = spawn('claude', args, {
      cwd: this.options.workingDirectory || process.cwd(),
      env: { ...process.env },
      stdio: ['pipe', 'pipe', 'pipe'],
    })

    this.process.stdout?.on('data', (data: Buffer) => {
      const lines = data.toString().split('\n').filter(Boolean)
      for (const line of lines) {
        try {
          const parsed = JSON.parse(line)
          this.handleOutput(parsed)
        } catch {
          // Plain text output
          this.emit('token', data.toString())
        }
      }
    })

    this.process.stderr?.on('data', (data: Buffer) => {
      console.error('Claude CLI stderr:', data.toString())
      this.emit('error', data.toString())
    })

    this.process.on('close', (code) => {
      this.emit('close', code)
      this.process = null
    })

    this.process.on('error', (err) => {
      this.emit('error', err.message)
    })
  }

  private handleOutput(output: any): void {
    if (output.type === 'content_block_delta') {
      if (output.delta?.text) {
        this.emit('token', output.delta.text)
      }
    } else if (output.type === 'message_stop') {
      this.emit('done')
    } else if (output.type === 'tool_use') {
      this.emit('tool_use', output)
    } else if (output.type === 'tool_result') {
      this.emit('tool_result', output)
    }
  }

  sendMessage(message: string): void {
    if (!this.process || !this.process.stdin) {
      throw new Error('Claude CLI process not running')
    }
    this.process.stdin.write(message + '\n')
  }

  stop(): void {
    if (this.process) {
      this.process.kill('SIGTERM')
      this.process = null
    }
  }

  isRunning(): boolean {
    return this.process !== null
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
