import { Router } from 'express'
import { permissionService, WebhookPayload } from '../services/permissionService.js'

const router = Router()

// Webhook 受信エンドポイント（sync_claude から呼ばれる）
router.post('/webhook', (req, res) => {
  try {
    const payload: WebhookPayload = req.body
    console.log('Webhook received:', payload)

    if (!payload.event || !payload.data) {
      return res.status(400).json({ error: 'Invalid webhook payload' })
    }

    permissionService.handleWebhook(payload)
    res.status(200).json({ success: true })
  } catch (error) {
    console.error('Webhook error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// 保留中のパーミッションリクエスト一覧
router.get('/', (req, res) => {
  const requests = permissionService.getPendingRequests()
  res.json(requests)
})

// パーミッションを承認
router.post('/:id/approve', async (req, res) => {
  const { id } = req.params
  const { addToAutoApprove } = req.body || {}

  const success = await permissionService.approve(id, addToAutoApprove === true)
  if (success) {
    res.json({ success: true })
  } else {
    res.status(500).json({ error: 'Failed to approve permission' })
  }
})

// パーミッションを拒否
router.post('/:id/deny', async (req, res) => {
  const { id } = req.params

  const success = await permissionService.deny(id)
  if (success) {
    res.json({ success: true })
  } else {
    res.status(500).json({ error: 'Failed to deny permission' })
  }
})

// Webhook を sync_claude に登録
router.post('/register-webhook', async (req, res) => {
  const { webhookUrl } = req.body

  if (!webhookUrl) {
    return res.status(400).json({ error: 'webhookUrl is required' })
  }

  const success = await permissionService.registerWebhook(webhookUrl)
  if (success) {
    res.json({ success: true })
  } else {
    res.status(500).json({ error: 'Failed to register webhook' })
  }
})

export default router
