'use client'

import { useState, useMemo } from 'react'
import { useScreenshotStore } from '@/store/screenshotStore'
import { useWebSocketContext } from '@/providers'
import { useConnectionStore } from '@/store/connectionStore'
import { useToastStore } from '@/store/toastStore'
import { Camera, RefreshCw, ExternalLink, Search, SortAsc, Trash2, Eye } from 'lucide-react'
import clsx from 'clsx'

export function ScreenshotManager() {
  const { screenshots, selectedId, selectScreenshot, deleteScreenshot } = useScreenshotStore()
  const { sendMessage } = useWebSocketContext()
  const { sessionId } = useConnectionStore()
  const { addToast } = useToastStore()

  const [urlFilter, setUrlFilter] = useState('')
  const [sortBy, setSortBy] = useState<'timestamp' | 'url'>('timestamp')
  const [navigateUrl, setNavigateUrl] = useState('')
  const [previewId, setPreviewId] = useState<string | null>(null)

  // フィルタリング・ソート
  const filteredScreenshots = useMemo(() => {
    let result = [...screenshots]

    if (urlFilter) {
      result = result.filter((s) =>
        s.sourceUrl?.toLowerCase().includes(urlFilter.toLowerCase()) ||
        s.pageTitle?.toLowerCase().includes(urlFilter.toLowerCase())
      )
    }

    result.sort((a, b) => {
      if (sortBy === 'timestamp') {
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      } else {
        return (a.sourceUrl || '').localeCompare(b.sourceUrl || '')
      }
    })

    return result
  }, [screenshots, urlFilter, sortBy])

  // 再撮影
  const handleRetake = (screenshotId: string) => {
    const screenshot = screenshots.find((s) => s.id === screenshotId)
    if (!screenshot?.sourceUrl || !sessionId) {
      addToast('error', 'URLが記録されていないため再撮影できません')
      return
    }

    sendMessage(
      `${screenshot.sourceUrl} に遷移してスクリーンショットを撮影してください。navigate_pageでURLを開き、take_screenshotで撮影してください。`
    )
    addToast('success', '再撮影を開始しました')
  }

  // URL指定でスクショ撮影
  const handleNavigateAndCapture = () => {
    if (!navigateUrl || !sessionId) {
      addToast('error', 'URLを入力してください')
      return
    }

    sendMessage(
      `${navigateUrl} に遷移してスクリーンショットを撮影してください。navigate_pageでURLを開き、take_screenshotで撮影してください。`
    )
    addToast('success', 'スクリーンショット撮影を開始しました')
    setNavigateUrl('')
  }

  const previewScreenshot = previewId ? screenshots.find((s) => s.id === previewId) : null

  return (
    <div className="h-full flex flex-col">
      {/* URL入力で撮影 */}
      <div className="p-3 border-b border-gray-200">
        <div className="flex gap-2">
          <input
            type="url"
            value={navigateUrl}
            onChange={(e) => setNavigateUrl(e.target.value)}
            placeholder="URLを入力してスクショ撮影"
            className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
          <button
            onClick={handleNavigateAndCapture}
            disabled={!navigateUrl}
            className="flex items-center gap-1 px-3 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            <Camera className="w-4 h-4" />
            <span>撮影</span>
          </button>
        </div>
      </div>

      {/* フィルター・ソート */}
      <div className="p-3 border-b border-gray-200 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={urlFilter}
            onChange={(e) => setUrlFilter(e.target.value)}
            placeholder="URL/タイトルで検索"
            className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-primary-500"
          />
        </div>
        <button
          onClick={() => setSortBy(sortBy === 'timestamp' ? 'url' : 'timestamp')}
          className="flex items-center gap-1 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg"
        >
          <SortAsc className="w-4 h-4" />
          <span>{sortBy === 'timestamp' ? '日時順' : 'URL順'}</span>
        </button>
      </div>

      {/* スクリーンショット一覧 */}
      <div className="flex-1 overflow-auto p-3">
        {filteredScreenshots.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-gray-400 text-sm">
            <Camera className="w-8 h-8 mb-2" />
            <p>スクリーンショットがありません</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filteredScreenshots.map((screenshot) => (
              <div
                key={screenshot.id}
                className={clsx(
                  'group relative rounded-lg border overflow-hidden cursor-pointer',
                  selectedId === screenshot.id
                    ? 'border-primary-500 ring-2 ring-primary-200'
                    : 'border-gray-200 hover:border-gray-300'
                )}
                onClick={() => selectScreenshot(screenshot.id)}
              >
                {/* サムネイル */}
                <div className="aspect-video bg-gray-100">
                  <img
                    src={screenshot.dataUrl}
                    alt={screenshot.pageTitle || screenshot.sourceUrl || 'Screenshot'}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* オーバーレイ */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <div className="flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setPreviewId(screenshot.id)
                      }}
                      className="p-2 bg-white rounded-full hover:bg-gray-100"
                      title="プレビュー"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {screenshot.sourceUrl && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleRetake(screenshot.id)
                        }}
                        className="p-2 bg-white rounded-full hover:bg-gray-100"
                        title="再撮影"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteScreenshot(screenshot.id)
                      }}
                      className="p-2 bg-white rounded-full hover:bg-red-50 text-red-600"
                      title="削除"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 情報 */}
                <div className="p-2 bg-white">
                  <div className="text-xs font-medium text-gray-700 truncate">
                    {screenshot.pageTitle || 'タイトルなし'}
                  </div>
                  {screenshot.sourceUrl && (
                    <div className="flex items-center gap-1 text-[10px] text-gray-500 truncate">
                      <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      <span className="truncate">{screenshot.sourceUrl}</span>
                    </div>
                  )}
                  <div className="text-[10px] text-gray-400 mt-1">
                    {new Date(screenshot.timestamp).toLocaleString('ja-JP')}
                    {screenshot.viewportSize && (
                      <span className="ml-2">
                        {screenshot.viewportSize.width}×{screenshot.viewportSize.height}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* プレビューモーダル */}
      {previewScreenshot && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setPreviewId(null)}
        >
          <div className="max-w-4xl max-h-full overflow-auto" onClick={(e) => e.stopPropagation()}>
            <img
              src={previewScreenshot.dataUrl}
              alt={previewScreenshot.pageTitle || 'Screenshot'}
              className="max-w-full h-auto rounded-lg"
            />
            <div className="mt-2 text-white text-sm">
              <p className="font-medium">{previewScreenshot.pageTitle}</p>
              {previewScreenshot.sourceUrl && (
                <p className="text-gray-300 text-xs">{previewScreenshot.sourceUrl}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
