'use client'

import { useState, useEffect, useCallback } from 'react'
import { usePageStore } from '@/store/pageStore'
import { useWebSocketContext } from '@/providers'
import { useConnectionStore } from '@/store/connectionStore'
import { useToastStore } from '@/store/toastStore'
import { Globe, Layout, FileText, Image, ChevronRight, ChevronDown, Clock, ArrowLeft, Camera, RefreshCw, FormInput, Eye, X, ZoomIn, ZoomOut, Loader2 } from 'lucide-react'
import clsx from 'clsx'
import type { PageData, LayoutNode, FormData as FormDataType, FormField, Screenshot } from '@/types'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4001'

// スクリーンショットのdataUrlをキャッシュ
const screenshotCache = new Map<string, string>()

// スクリーンショット画像コンポーネント
function ScreenshotImage({ screenshot, className, onClick }: {
  screenshot: Screenshot
  className?: string
  onClick?: () => void
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(screenshot.dataUrl || null)
  const [loading, setLoading] = useState(!screenshot.dataUrl && !!screenshot.path)
  const [error, setError] = useState(false)

  useEffect(() => {
    // dataUrlがある場合はそれを使用
    if (screenshot.dataUrl) {
      setDataUrl(screenshot.dataUrl)
      setLoading(false)
      return
    }

    // pathがない場合は何もしない
    if (!screenshot.path) {
      setLoading(false)
      return
    }

    // キャッシュをチェック
    const cached = screenshotCache.get(screenshot.path)
    if (cached) {
      setDataUrl(cached)
      setLoading(false)
      return
    }

    // APIから取得
    const fetchScreenshot = async () => {
      try {
        setLoading(true)
        const response = await fetch(`${BACKEND_URL}/api/screenshots/by-path?path=${encodeURIComponent(screenshot.path)}`)
        if (!response.ok) throw new Error('Failed to fetch screenshot')
        const data = await response.json()
        if (data.dataUrl) {
          screenshotCache.set(screenshot.path, data.dataUrl)
          setDataUrl(data.dataUrl)
        }
      } catch (err) {
        console.error('Failed to load screenshot:', err)
        setError(true)
      } finally {
        setLoading(false)
      }
    }

    fetchScreenshot()
  }, [screenshot.dataUrl, screenshot.path])

  if (loading) {
    return (
      <div className={clsx('flex items-center justify-center bg-gray-100', className)}>
        <Loader2 className="w-6 h-6 text-gray-400 animate-spin" />
      </div>
    )
  }

  if (error || !dataUrl) {
    return (
      <div className={clsx('flex items-center justify-center bg-gray-100', className)}>
        <Image className="w-8 h-8 text-gray-300" />
      </div>
    )
  }

  return (
    <img
      src={dataUrl}
      alt={screenshot.filename}
      className={className}
      onClick={onClick}
    />
  )
}

// ページ一覧アイテム
interface PageItemProps {
  page: PageData
  isSelected: boolean
  isActive: boolean
  onSelect: (url: string) => void
}

function PageItem({ page, isSelected, isActive, onSelect }: PageItemProps) {
  const formatDate = (date: Date | string) => {
    const d = new Date(date)
    return d.toLocaleString('ja-JP', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getDisplayUrl = (url: string) => {
    try {
      const parsed = new URL(url)
      if (parsed.protocol === 'file:') {
        return parsed.pathname.split('/').pop() || url
      }
      return parsed.pathname || '/'
    } catch {
      return url
    }
  }

  return (
    <div
      onClick={() => onSelect(page.url)}
      className={clsx(
        'px-3 py-2 cursor-pointer hover:bg-gray-50 transition-colors border-b border-gray-100',
        isSelected && 'bg-primary-50 border-l-2 border-primary-500',
        isActive && !isSelected && 'bg-green-50'
      )}
    >
      <div className="flex items-center gap-2">
        <Globe className="w-4 h-4 text-gray-400 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-800 truncate">
              {page.title || getDisplayUrl(page.url)}
            </span>
            {isActive && (
              <span className="text-[10px] px-1.5 py-0.5 bg-green-100 text-green-700 rounded">
                表示中
              </span>
            )}
          </div>
          <div className="text-xs text-gray-500 truncate">{page.url}</div>
        </div>
        <ChevronRight className="w-4 h-4 text-gray-400" />
      </div>

      <div className="flex items-center gap-3 mt-1 ml-6 text-xs text-gray-500">
        <span className="flex items-center gap-0.5">
          <Clock className="w-3 h-3" />
          {formatDate(page.lastVisited)}
        </span>
        {page.screenshots.length > 0 && (
          <span className="flex items-center gap-0.5">
            <Image className="w-3 h-3" />
            {page.screenshots.length}
          </span>
        )}
        {page.layoutNodes.length > 0 && (
          <span className="flex items-center gap-0.5">
            <Layout className="w-3 h-3" />
            {page.layoutNodes.length}
          </span>
        )}
        {page.forms.length > 0 && (
          <span className="flex items-center gap-0.5">
            <FileText className="w-3 h-3" />
            {page.forms.length}
          </span>
        )}
      </div>
    </div>
  )
}

// レイアウトツリー表示
function LayoutTreeView({ nodes }: { nodes: LayoutNode[] }) {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set())

  const toggleNode = (id: string) => {
    const newExpanded = new Set(expandedNodes)
    if (newExpanded.has(id)) {
      newExpanded.delete(id)
    } else {
      newExpanded.add(id)
    }
    setExpandedNodes(newExpanded)
  }

  const renderNode = (node: LayoutNode, depth: number = 0) => {
    const hasChildren = node.children && node.children.length > 0
    const isExpanded = expandedNodes.has(node.id)

    return (
      <div key={node.id} style={{ marginLeft: depth * 12 }}>
        <div
          className="flex items-center gap-1 py-0.5 px-1 hover:bg-gray-100 rounded cursor-pointer text-xs"
          onClick={() => hasChildren && toggleNode(node.id)}
        >
          {hasChildren ? (
            isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />
          ) : (
            <span className="w-3" />
          )}
          <span className="text-blue-600">&lt;{node.tagName}</span>
          {node.attributes.id && <span className="text-green-600">#{node.attributes.id}</span>}
          {node.attributes.className && (
            <span className="text-orange-600 truncate max-w-[100px]">.{node.attributes.className.split(' ')[0]}</span>
          )}
          <span className="text-blue-600">&gt;</span>
        </div>
        {hasChildren && isExpanded && node.children?.map(child => renderNode(child, depth + 1))}
      </div>
    )
  }

  if (nodes.length === 0) {
    return <div className="text-gray-400 text-xs text-center py-4">レイアウトデータがありません</div>
  }

  return <div className="text-xs font-mono">{nodes.map(node => renderNode(node))}</div>
}

// フォーム詳細表示
function FormDetailView({ forms, onFillField }: { forms: FormDataType[], onFillField: (selector: string, value: string) => void }) {
  const [selectedFormIndex, setSelectedFormIndex] = useState(0)

  if (forms.length === 0) {
    return <div className="text-gray-400 text-xs text-center py-4">フォームがありません</div>
  }

  const form = forms[selectedFormIndex]

  const getSuggestedValue = (field: FormField): string => {
    const label = (field.label || field.name || '').toLowerCase()
    if (label.includes('email') || label.includes('メール')) return 'test@example.com'
    if (label.includes('password') || label.includes('パスワード')) return 'Test1234!'
    if (label.includes('name') || label.includes('名前') || label.includes('氏名')) return '山田太郎'
    if (label.includes('tel') || label.includes('電話')) return '090-1234-5678'
    if (label.includes('zip') || label.includes('郵便')) return '150-0001'
    if (label.includes('address') || label.includes('住所')) return '東京都渋谷区1-1-1'
    return ''
  }

  return (
    <div className="text-xs">
      {forms.length > 1 && (
        <div className="flex gap-1 mb-2 overflow-x-auto pb-1">
          {forms.map((f, i) => (
            <button
              key={i}
              onClick={() => setSelectedFormIndex(i)}
              className={clsx(
                'px-2 py-1 rounded whitespace-nowrap',
                selectedFormIndex === i ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 hover:bg-gray-200'
              )}
            >
              {f.name || f.id || `フォーム${i + 1}`}
            </button>
          ))}
        </div>
      )}

      <div className="space-y-2">
        {form.fields.filter(f => !['hidden', 'submit', 'button', 'reset'].includes(f.type)).map((field, idx) => {
          const suggested = getSuggestedValue(field)
          return (
            <div key={idx} className="border border-gray-200 rounded p-2">
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-gray-700">
                  {field.label || field.name || field.id || `フィールド${idx + 1}`}
                </span>
                <span className="text-gray-400">{field.type}</span>
              </div>
              {suggested && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">推奨値:</span>
                  <code className="bg-gray-100 px-1 rounded">{suggested}</code>
                  <button
                    onClick={() => onFillField(field.cssSelector, suggested)}
                    className="ml-auto px-2 py-0.5 bg-primary-600 text-white rounded hover:bg-primary-700"
                  >
                    入力
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// スクリーンショットプレビュー
function ScreenshotPreview({ screenshots, onClose }: { screenshots: PageData['screenshots'], onClose: () => void }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [zoom, setZoom] = useState(100)

  if (screenshots.length === 0) return null

  const current = screenshots[currentIndex]

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center">
      <div className="absolute top-4 right-4 flex gap-2">
        <button onClick={() => setZoom(z => Math.max(25, z - 25))} className="p-2 bg-white/20 rounded hover:bg-white/30">
          <ZoomOut className="w-5 h-5 text-white" />
        </button>
        <span className="px-3 py-2 bg-white/20 rounded text-white">{zoom}%</span>
        <button onClick={() => setZoom(z => Math.min(200, z + 25))} className="p-2 bg-white/20 rounded hover:bg-white/30">
          <ZoomIn className="w-5 h-5 text-white" />
        </button>
        <button onClick={onClose} className="p-2 bg-white/20 rounded hover:bg-white/30">
          <X className="w-5 h-5 text-white" />
        </button>
      </div>

      <div className="max-w-[90vw] max-h-[90vh] overflow-auto">
        <ScreenshotImage
          screenshot={current}
          className="mx-auto"
        />
      </div>

      {screenshots.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          {screenshots.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentIndex(i)}
              className={clsx(
                'w-3 h-3 rounded-full',
                i === currentIndex ? 'bg-white' : 'bg-white/40'
              )}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ページ詳細ビュー
function PageDetailView({ page, onBack }: { page: PageData, onBack: () => void }) {
  const [activeSection, setActiveSection] = useState<'screenshots' | 'layout' | 'forms'>('screenshots')
  const [showPreview, setShowPreview] = useState(false)
  const { sendMessage } = useWebSocketContext()
  const { sessionId } = useConnectionStore()
  const { addToast } = useToastStore()

  const handleRefresh = () => {
    if (!sessionId) return
    sendMessage(`現在のページ（${page.url}）のスクリーンショット撮影、レイアウト解析、フォーム解析を再実行してください。`)
    addToast('success', '再解析を開始しました')
  }

  const handleFillField = (selector: string, value: string) => {
    if (!sessionId) return
    sendMessage(`以下のフィールドに値を入力してください: セレクタ: ${selector}, 値: ${value}`)
    addToast('success', 'フィールドに入力中...')
  }

  const getDisplayUrl = (url: string) => {
    try {
      const parsed = new URL(url)
      return parsed.pathname || '/'
    } catch {
      return url
    }
  }

  return (
    <div className="h-full flex flex-col">
      {/* ヘッダー */}
      <div className="px-3 py-2 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center gap-2">
          <button onClick={onBack} className="p-1 hover:bg-gray-200 rounded">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-gray-800 truncate">
              {page.title || getDisplayUrl(page.url)}
            </div>
            <div className="text-xs text-gray-500 truncate">{page.url}</div>
          </div>
          <button
            onClick={handleRefresh}
            className="p-1.5 hover:bg-gray-200 rounded"
            title="再解析"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* セクションタブ */}
      <div className="flex border-b border-gray-200 bg-white">
        <button
          onClick={() => setActiveSection('screenshots')}
          className={clsx(
            'flex-1 flex items-center justify-center gap-1 px-2 py-2 text-xs font-medium border-b-2',
            activeSection === 'screenshots'
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          )}
        >
          <Image className="w-3.5 h-3.5" />
          <span>スクショ ({page.screenshots.length})</span>
        </button>
        <button
          onClick={() => setActiveSection('layout')}
          className={clsx(
            'flex-1 flex items-center justify-center gap-1 px-2 py-2 text-xs font-medium border-b-2',
            activeSection === 'layout'
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          )}
        >
          <Layout className="w-3.5 h-3.5" />
          <span>レイアウト ({page.layoutNodes.length})</span>
        </button>
        <button
          onClick={() => setActiveSection('forms')}
          className={clsx(
            'flex-1 flex items-center justify-center gap-1 px-2 py-2 text-xs font-medium border-b-2',
            activeSection === 'forms'
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          )}
        >
          <FormInput className="w-3.5 h-3.5" />
          <span>フォーム ({page.forms.length})</span>
        </button>
      </div>

      {/* コンテンツ */}
      <div className="flex-1 overflow-auto p-3">
        {activeSection === 'screenshots' && (
          <div>
            {page.screenshots.length === 0 ? (
              <div className="text-gray-400 text-xs text-center py-8">
                スクリーンショットがありません
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {page.screenshots.map((ss, idx) => (
                  <div
                    key={ss.id}
                    className="relative group cursor-pointer border border-gray-200 rounded overflow-hidden"
                    onClick={() => setShowPreview(true)}
                  >
                    <ScreenshotImage
                      screenshot={ss}
                      className="w-full h-24 object-cover"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                      <Eye className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[10px] px-1 py-0.5 truncate">
                      {new Date(ss.timestamp).toLocaleTimeString('ja-JP')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeSection === 'layout' && (
          <LayoutTreeView nodes={page.layoutNodes} />
        )}

        {activeSection === 'forms' && (
          <FormDetailView forms={page.forms} onFillField={handleFillField} />
        )}
      </div>

      {/* スクリーンショットプレビューモーダル */}
      {showPreview && (
        <ScreenshotPreview
          screenshots={page.screenshots}
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  )
}

// メインコンポーネント
export function PageBrowser() {
  const { pages, selectedPageUrl, activePageUrl, selectPage, getPageList } = usePageStore()
  const [viewingPageUrl, setViewingPageUrl] = useState<string | null>(null)

  const pageList = getPageList()

  const handleSelectPage = (url: string) => {
    selectPage(url)
    setViewingPageUrl(url)
  }

  const handleBack = () => {
    setViewingPageUrl(null)
  }

  // ページ詳細ビューを表示
  if (viewingPageUrl && pages[viewingPageUrl]) {
    return <PageDetailView page={pages[viewingPageUrl]} onBack={handleBack} />
  }

  // ページ一覧を表示
  if (pageList.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400 p-4">
        <Globe className="w-12 h-12 mb-3" />
        <p className="text-sm font-medium">ページがありません</p>
        <p className="text-xs mt-1 text-center">
          リンクタブでURLを入力してGoするか、<br />
          リンクをクロールしてください
        </p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* ヘッダー */}
      <div className="px-3 py-2 border-b border-gray-200 bg-gray-50">
        <span className="text-sm font-medium text-gray-700">
          ページ一覧 ({pageList.length})
        </span>
      </div>

      {/* ページリスト */}
      <div className="flex-1 overflow-y-auto">
        {pageList.map((page) => (
          <PageItem
            key={page.url}
            page={page}
            isSelected={selectedPageUrl === page.url}
            isActive={activePageUrl === page.url}
            onSelect={handleSelectPage}
          />
        ))}
      </div>
    </div>
  )
}
