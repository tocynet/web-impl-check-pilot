import { EventEmitter } from 'events'

// sync_claude のパーミッションリクエスト型
export interface PermissionRequest {
  id: string
  sessionId: string
  toolName: string
  toolUseId: string
  input: Record<string, unknown>
  description: string
  status: 'pending' | 'approved' | 'denied'
  createdAt: string
}

export interface WebhookPayload {
  event: 'permission_request' | 'permission_resolved'
  data: PermissionRequest
}

// sync_claude サーバーの設定
const SYNC_CLAUDE_URL = process.env.SYNC_CLAUDE_URL || 'http://localhost:53000'

class PermissionService extends EventEmitter {
  private pendingRequests: Map<string, PermissionRequest> = new Map()

  // Webhook から受信したパーミッションリクエストを処理
  handleWebhook(payload: WebhookPayload): void {
    console.log('Received webhook:', payload.event, payload.data.id)

    if (payload.event === 'permission_request') {
      this.pendingRequests.set(payload.data.id, payload.data)
      this.emit('permission_request', payload.data)
    } else if (payload.event === 'permission_resolved') {
      this.pendingRequests.delete(payload.data.id)
      this.emit('permission_resolved', payload.data)
    }
  }

  // 保留中のリクエスト一覧を取得
  getPendingRequests(): PermissionRequest[] {
    return Array.from(this.pendingRequests.values())
  }

  // 特定のリクエストを取得
  getRequest(id: string): PermissionRequest | undefined {
    return this.pendingRequests.get(id)
  }

  // パーミッションを承認
  async approve(id: string, addToAutoApprove: boolean = false): Promise<boolean> {
    try {
      const body = addToAutoApprove ? JSON.stringify({ addToAutoApprove: true }) : undefined
      const response = await fetch(`${SYNC_CLAUDE_URL}/api/permissions/${id}/approve`, {
        method: 'POST',
        headers: addToAutoApprove ? { 'Content-Type': 'application/json' } : {},
        body,
      })

      if (response.ok) {
        this.pendingRequests.delete(id)
        this.emit('permission_resolved', { id, status: 'approved' })
        console.log('Permission approved:', id)
        return true
      } else {
        console.error('Failed to approve permission:', response.status)
        return false
      }
    } catch (error) {
      console.error('Error approving permission:', error)
      return false
    }
  }

  // パーミッションを拒否
  async deny(id: string): Promise<boolean> {
    try {
      const response = await fetch(`${SYNC_CLAUDE_URL}/api/permissions/${id}/deny`, {
        method: 'POST',
      })

      if (response.ok) {
        this.pendingRequests.delete(id)
        this.emit('permission_resolved', { id, status: 'denied' })
        console.log('Permission denied:', id)
        return true
      } else {
        console.error('Failed to deny permission:', response.status)
        return false
      }
    } catch (error) {
      console.error('Error denying permission:', error)
      return false
    }
  }

  // sync_claude に Webhook を登録
  async registerWebhook(webhookUrl: string): Promise<boolean> {
    try {
      const response = await fetch(`${SYNC_CLAUDE_URL}/api/webhooks/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceName: 'web-flow-sequencer',
          url: webhookUrl,
          events: ['permission_request', 'permission_resolved'],
        }),
      })

      if (response.ok) {
        console.log('Webhook registered successfully:', webhookUrl)
        return true
      } else {
        console.error('Failed to register webhook:', response.status)
        return false
      }
    } catch (error) {
      console.error('Error registering webhook:', error)
      return false
    }
  }
}

export const permissionService = new PermissionService()
