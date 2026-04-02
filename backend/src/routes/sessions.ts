import { Router } from 'express'
import * as sessionService from '../services/sessionService.js'

const router = Router()

// セッション一覧
router.get('/', async (req, res) => {
  try {
    const sessions = await sessionService.listSessions()
    res.json(sessions)
  } catch (error) {
    res.status(500).json({ error: 'Failed to list sessions' })
  }
})

// 新規セッション作成
router.post('/', async (req, res) => {
  try {
    const { targetUrl } = req.body
    const session = await sessionService.createSession(targetUrl)
    res.status(201).json(session)
  } catch (error) {
    res.status(500).json({ error: 'Failed to create session' })
  }
})

// セッション詳細
router.get('/:id', async (req, res) => {
  try {
    const session = await sessionService.getSession(req.params.id)
    if (!session) {
      return res.status(404).json({ error: 'Session not found' })
    }
    res.json(session)
  } catch (error) {
    res.status(500).json({ error: 'Failed to get session' })
  }
})

// セッション削除
router.delete('/:id', async (req, res) => {
  try {
    await sessionService.deleteSession(req.params.id)
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete session' })
  }
})

export default router
