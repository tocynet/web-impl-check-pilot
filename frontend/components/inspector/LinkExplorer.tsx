'use client'

import { useState } from 'react'
import { useLinkStore } from '@/store/linkStore'
import { useWebSocketContext } from '@/providers'
import { useConnectionStore } from '@/store/connectionStore'
import { useToastStore } from '@/store/toastStore'
import { Link2, Camera, Download, ExternalLink, RefreshCw, Play, Square, CheckCircle, Clock, ArrowRight, Plus } from 'lucide-react'
import clsx from 'clsx'

export function LinkExplorer() {
  const { links, transitions, isExtracting, isCrawling, crawlProgress, currentUrl, setExtractingStatus, setCrawlingStatus, setCrawlProgress, exportLinkMap } = useLinkStore()
  const { sendMessage, requestLinkExtract, navigateToUrl } = useWebSocketContext()
  const { sessionId } = useConnectionStore()
  const { addToast } = useToastStore()

  const [selectedLinks, setSelectedLinks] = useState<Set<string>>(new Set())
  const [filterExternal, setFilterExternal] = useState<boolean | null>(null)
  const [inputUrl, setInputUrl] = useState('')
  const [isNavigating, setIsNavigating] = useState(false)

  // URL入力からGo
  const handleGoToUrl = () => {
    if (!inputUrl.trim()) {
      addToast('error', 'URLを入力してください')
      return
    }
    if (!sessionId) {
      addToast('error', 'セッションが接続されていません')
      return
    }

    let url = inputUrl.trim()
    // プロトコルがなければhttps://を追加
    if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('file://')) {
      url = 'https://' + url
    }

    setIsNavigating(true)
    navigateToUrl(url)
    addToast('success', `${url} に遷移します`)

    // 遷移完了後にリセット（タイムアウトで仮対応）
    setTimeout(() => setIsNavigating(false), 5000)
  }

  // リンク抽出（追加で抽出）
  const handleExtractLinks = () => {
    if (!sessionId) {
      addToast('error', 'セッションが接続されていません')
      return
    }

    requestLinkExtract()
    addToast('success', '現在のページのリンクを抽出中...')
  }

  // 選択したリンクをクロール
  const handleCrawlSelected = () => {
    if (!sessionId || selectedLinks.size === 0) return

    const linksToProcess = links.filter((l) => selectedLinks.has(l.id))
    if (linksToProcess.length === 0) return

    setCrawlingStatus(true)
    setCrawlProgress({ current: 0, total: linksToProcess.length })

    const urlList = linksToProcess.map((l, i) => `${i + 1}. ${l.absoluteUrl}`).join('\n')

    sendMessage(
      `以下の${linksToProcess.length}件のURLを順番に訪問し、各ページでスクリーンショット撮影、レイアウト解析、フォーム解析を実行してください。

【各URLの処理手順】
1. navigate_pageでURLを開く
2. ページが読み込まれるのを待つ
3. take_screenshotでスクリーンショットを撮影
4. evaluate_scriptでレイアウト構造を解析（header, nav, main, section, article, aside, footer, div要素）
5. evaluate_scriptでフォーム要素を解析（input, select, textarea, button）
6. 進捗を「処理中: X/${linksToProcess.length}」の形式で報告
7. 次のURLへ進む

【URL一覧】
${urlList}

各URLの処理が完了したら「X/${linksToProcess.length} 完了」と報告してください。`
    )

    addToast('success', `${linksToProcess.length}件のリンクをクロール開始`)
  }

  // 全リンクをクロール
  const handleCrawlAll = () => {
    const internalLinks = links.filter((l) => !l.isExternal)
    if (internalLinks.length === 0) {
      addToast('error', '内部リンクがありません')
      return
    }

    setSelectedLinks(new Set(internalLinks.map((l) => l.id)))
    setTimeout(() => handleCrawlSelected(), 0)
  }

  // 個別でGoして解析
  const handleGoToLink = (linkId: string) => {
    const link = links.find((l) => l.id === linkId)
    if (!link || !sessionId) return

    navigateToUrl(link.absoluteUrl)
    addToast('success', `${link.absoluteUrl} に遷移します`)
  }

  // リンクマップをエクスポート
  const handleExportLinkMap = () => {
    if (!sessionId) return

    const linkMap = exportLinkMap(sessionId)
    const json = JSON.stringify(linkMap, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)

    const a = document.createElement('a')
    a.href = url
    a.download = `link-map-${sessionId}-${Date.now()}.json`
    a.click()

    URL.revokeObjectURL(url)
    addToast('success', 'リンクマップをエクスポートしました')
  }

  // フィルタリング
  const filteredLinks = links.filter((link) => {
    if (filterExternal === null) return true
    return link.isExternal === filterExternal
  })

  // 選択の切り替え
  const toggleLinkSelection = (linkId: string) => {
    const newSelected = new Set(selectedLinks)
    if (newSelected.has(linkId)) {
      newSelected.delete(linkId)
    } else {
      newSelected.add(linkId)
    }
    setSelectedLinks(newSelected)
  }

  // 全選択/解除
  const toggleSelectAll = () => {
    if (selectedLinks.size === filteredLinks.length) {
      setSelectedLinks(new Set())
    } else {
      setSelectedLinks(new Set(filteredLinks.map((l) => l.id)))
    }
  }

  return (
    <div className="h-full flex flex-col">
      {/* URL入力欄 */}
      <div className="p-3 border-b border-gray-200 bg-gray-50">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleGoToUrl()}
            placeholder="https://example.com"
            className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
          <button
            onClick={handleGoToUrl}
            disabled={isNavigating || !inputUrl.trim()}
            className="flex items-center gap-1 px-4 py-2 text-sm font-medium bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isNavigating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowRight className="w-4 h-4" />
            )}
            <span>Go</span>
          </button>
        </div>
        {currentUrl && (
          <div className="mt-2 text-xs text-gray-500 truncate">
            現在: {currentUrl}
          </div>
        )}
      </div>

      {/* アクションバー */}
      <div className="p-3 border-b border-gray-200 space-y-2">
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={handleExtractLinks}
            disabled={isExtracting}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {isExtracting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>現在のページのリンクを追加で抽出</span>
          </button>
          {links.length > 0 && (
            <>
              <button
                onClick={handleCrawlAll}
                disabled={isCrawling}
                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {isCrawling ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>全クロール</span>
              </button>
              <button
                onClick={handleExportLinkMap}
                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg"
              >
                <Download className="w-4 h-4" />
                <span>JSON</span>
              </button>
            </>
          )}
        </div>

        {/* フィルター */}
        {links.length > 0 && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-500">フィルター:</span>
            <button
              onClick={() => setFilterExternal(null)}
              className={clsx(
                'px-2 py-0.5 rounded',
                filterExternal === null ? 'bg-primary-100 text-primary-700' : 'hover:bg-gray-100'
              )}
            >
              すべて ({links.length})
            </button>
            <button
              onClick={() => setFilterExternal(false)}
              className={clsx(
                'px-2 py-0.5 rounded',
                filterExternal === false ? 'bg-primary-100 text-primary-700' : 'hover:bg-gray-100'
              )}
            >
              内部 ({links.filter((l) => !l.isExternal).length})
            </button>
            <button
              onClick={() => setFilterExternal(true)}
              className={clsx(
                'px-2 py-0.5 rounded',
                filterExternal === true ? 'bg-primary-100 text-primary-700' : 'hover:bg-gray-100'
              )}
            >
              外部 ({links.filter((l) => l.isExternal).length})
            </button>
          </div>
        )}

        {/* クロール進捗 */}
        {isCrawling && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
            <div className="flex items-center gap-2 text-sm text-blue-700">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>クロール中... {crawlProgress.current}/{crawlProgress.total}</span>
            </div>
            <div className="mt-1 h-1.5 bg-blue-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all"
                style={{ width: `${crawlProgress.total > 0 ? (crawlProgress.current / crawlProgress.total) * 100 : 0}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* リンク一覧 */}
      <div className="flex-1 overflow-auto">
        {links.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-gray-400 text-sm">
            <Link2 className="w-8 h-8 mb-2" />
            <p>リンクがありません</p>
            <p className="text-xs mt-1">URLを入力してGoするか、リンク抽出を実行してください</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {/* 選択ヘッダー */}
            <div className="px-3 py-2 bg-gray-50 flex items-center gap-2 sticky top-0">
              <input
                type="checkbox"
                checked={selectedLinks.size === filteredLinks.length && filteredLinks.length > 0}
                onChange={toggleSelectAll}
                className="w-4 h-4 rounded border-gray-300"
              />
              <span className="text-sm text-gray-600">
                {selectedLinks.size > 0 ? `${selectedLinks.size}件選択中` : 'すべて選択'}
              </span>
              {selectedLinks.size > 0 && (
                <button
                  onClick={handleCrawlSelected}
                  disabled={isCrawling}
                  className="ml-auto flex items-center gap-1 px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
                >
                  <Camera className="w-3 h-3" />
                  <span>選択をクロール</span>
                </button>
              )}
            </div>

            {/* リンクリスト */}
            {filteredLinks.map((link) => (
              <div
                key={link.id}
                className={clsx(
                  'px-3 py-2 hover:bg-gray-50 flex items-start gap-2',
                  selectedLinks.has(link.id) && 'bg-primary-50'
                )}
              >
                <input
                  type="checkbox"
                  checked={selectedLinks.has(link.id)}
                  onChange={() => toggleLinkSelection(link.id)}
                  className="w-4 h-4 mt-0.5 rounded border-gray-300"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-800 truncate">
                      {link.text || '(テキストなし)'}
                    </span>
                    {link.isExternal && (
                      <ExternalLink className="w-3 h-3 text-gray-400 flex-shrink-0" />
                    )}
                    {link.screenshotId && (
                      <CheckCircle className="w-3 h-3 text-green-600 flex-shrink-0" />
                    )}
                  </div>
                  <div className="text-xs text-gray-500 truncate">{link.absoluteUrl}</div>
                </div>
                <button
                  onClick={() => handleGoToLink(link.id)}
                  className="p-1.5 hover:bg-gray-200 rounded flex-shrink-0"
                  title="このURLに遷移して解析"
                >
                  <ArrowRight className="w-4 h-4 text-gray-500" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 遷移履歴 */}
      {transitions.length > 0 && (
        <div className="border-t border-gray-200 p-3 max-h-40 overflow-auto">
          <div className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
            <Clock className="w-4 h-4" />
            <span>遷移履歴 ({transitions.length})</span>
          </div>
          <div className="space-y-1 text-xs">
            {transitions.slice(0, 10).map((t) => (
              <div key={t.id} className="flex items-center gap-2 text-gray-600">
                <span className="truncate max-w-[120px]">{t.sourceUrl}</span>
                <span>→</span>
                <span className="truncate max-w-[120px]">{t.targetUrl}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
