import { Router } from 'express'
import * as screenshotService from '../services/screenshotService.js'

const router = Router()

// セッションのスクリーンショット一覧
router.get('/session/:sessionId', async (req, res) => {
  try {
    const screenshots = await screenshotService.getScreenshots(req.params.sessionId)

    // dataUrl を付与
    const screenshotsWithData = await Promise.all(
      screenshots.map(async (s) => ({
        ...s,
        dataUrl: await screenshotService.getScreenshotData(s.path),
      }))
    )

    res.json(screenshotsWithData)
  } catch (error) {
    res.status(500).json({ error: 'Failed to get screenshots' })
  }
})

// スクリーンショット画像取得
router.get('/:sessionId/:filename', async (req, res) => {
  try {
    const { sessionId, filename } = req.params
    const screenshots = await screenshotService.getScreenshots(sessionId)
    const screenshot = screenshots.find((s) => s.filename === filename)

    if (!screenshot) {
      return res.status(404).json({ error: 'Screenshot not found' })
    }

    const dataUrl = await screenshotService.getScreenshotData(screenshot.path)
    res.json({ dataUrl })
  } catch (error) {
    res.status(500).json({ error: 'Failed to get screenshot' })
  }
})

// スクリーンショット削除
router.delete('/:sessionId/:filename', async (req, res) => {
  try {
    const { sessionId, filename } = req.params
    const screenshots = await screenshotService.getScreenshots(sessionId)
    const screenshot = screenshots.find((s) => s.filename === filename)

    if (!screenshot) {
      return res.status(404).json({ error: 'Screenshot not found' })
    }

    await screenshotService.deleteScreenshot(screenshot.path)
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete screenshot' })
  }
})

// セッションの全スクリーンショット削除
router.delete('/session/:sessionId', async (req, res) => {
  try {
    await screenshotService.deleteAllScreenshots(req.params.sessionId)
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete screenshots' })
  }
})

export default router
