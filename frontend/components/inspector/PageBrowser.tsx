'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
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
interface FormDetailViewProps {
  forms: FormDataType[]
  onFillField: (selector: string, value: string) => void
  onFillAllFields: (fields: Array<{ selector: string, value: string }>) => void
}

function FormDetailView({ forms, onFillField, onFillAllFields }: FormDetailViewProps) {
  const [selectedFormIndex, setSelectedFormIndex] = useState(0)
  const [editableValues, setEditableValues] = useState<Record<string, string>>({})
  const [showBulkInput, setShowBulkInput] = useState(false)

  if (forms.length === 0) {
    return <div className="text-gray-400 text-xs text-center py-4">フォームがありません</div>
  }

  const form = forms[selectedFormIndex]

  const getSuggestedValue = (field: FormField): string => {
    // 既存の値があればそれを返す
    if (field.value && field.value.trim()) return field.value

    const label = (field.label || field.name || field.id || '').toLowerCase()
    const name = (field.name || '').toLowerCase()

    // メールアドレス
    if (field.type === 'email' || label.includes('email') || label.includes('メール') || name.includes('mail')) {
      return 'test@example.com'
    }
    // パスワード
    if (field.type === 'password' || label.includes('password') || label.includes('パスワード')) {
      return 'Test1234!'
    }
    // 電話番号
    if (field.type === 'tel' || label.includes('tel') || label.includes('電話') || label.includes('携帯') || name.includes('phone')) {
      return '090-1234-5678'
    }
    // 郵便番号
    if (label.includes('zip') || label.includes('郵便') || label.includes('postal') || name.includes('zip') || name.includes('postal')) {
      return '150-0001'
    }
    // 住所
    if (label.includes('address') || label.includes('住所') || name.includes('addr')) {
      return '東京都渋谷区神宮前1-1-1'
    }
    // 姓
    if (label.includes('姓') || label.includes('苗字') || name === 'sei' || name === 'family' || name.includes('lastname') || name.includes('family')) {
      return '山田'
    }
    // 名
    if (label.includes('名') || name === 'mei' || name === 'given' || name.includes('firstname') || name.includes('given')) {
      return '太郎'
    }
    // 氏名（フルネーム）
    if (label.includes('氏名') || label.includes('名前') || name.includes('fullname') || name.includes('name')) {
      return '山田太郎'
    }
    // フリガナ（姓）
    if (label.includes('セイ') || (label.includes('ふりがな') && label.includes('姓')) || (name.includes('kana') && name.includes('sei'))) {
      return 'ヤマダ'
    }
    // フリガナ（名）
    if (label.includes('メイ') || (label.includes('ふりがな') && label.includes('名')) || (name.includes('kana') && name.includes('mei'))) {
      return 'タロウ'
    }
    // フリガナ（フル）
    if (label.includes('フリガナ') || label.includes('ふりがな') || name.includes('kana')) {
      return 'ヤマダ タロウ'
    }
    // 会社名
    if (label.includes('会社') || label.includes('法人') || name.includes('company') || name.includes('corp')) {
      return '株式会社テスト'
    }
    // 部署
    if (label.includes('部署') || label.includes('部門') || name.includes('dept') || name.includes('division')) {
      return '営業部'
    }
    // 日付
    if (field.type === 'date') {
      return new Date().toISOString().split('T')[0]
    }
    // 数値
    if (field.type === 'number') {
      return '1'
    }
    // URL
    if (field.type === 'url') {
      return 'https://example.com'
    }
    // テキストエリア（備考・コメント等）
    if (field.type === 'textarea' || label.includes('備考') || label.includes('コメント') || label.includes('メッセージ')) {
      return 'テスト入力です。'
    }

    return ''
  }

  // 入力可能なフィールドのみフィルタ
  const inputFields = form.fields.filter(f =>
    !['hidden', 'submit', 'button', 'reset'].includes(f.type) && !f.disabled
  )

  // ラジオボタンとチェックボックスをname属性でグルーピング
  interface FieldGroup {
    type: 'radio' | 'checkbox'
    name: string
    label: string
    fields: FormField[]
    required: boolean
  }

  const groupedFields: (FormField | FieldGroup)[] = useMemo(() => {
    const radioGroups = new Map<string, FormField[]>()
    const checkboxGroups = new Map<string, FormField[]>()
    const standaloneFields: FormField[] = []

    inputFields.forEach(field => {
      if (field.type === 'radio' && field.name) {
        const existing = radioGroups.get(field.name) || []
        existing.push(field)
        radioGroups.set(field.name, existing)
      } else if (field.type === 'checkbox' && field.name) {
        // 同じnameのチェックボックスが複数あればグループ化
        const existing = checkboxGroups.get(field.name) || []
        existing.push(field)
        checkboxGroups.set(field.name, existing)
      } else {
        standaloneFields.push(field)
      }
    })

    const result: (FormField | FieldGroup)[] = []
    const processedNames = new Set<string>()

    // 元の順序を保持しながらグループを挿入
    inputFields.forEach(field => {
      if (field.type === 'radio' && field.name) {
        if (!processedNames.has(`radio:${field.name}`)) {
          const group = radioGroups.get(field.name)!
          if (group.length > 1) {
            // グループ化
            result.push({
              type: 'radio',
              name: field.name,
              label: group[0].label || field.name,
              fields: group,
              required: group.some(f => f.required)
            })
          } else {
            // 単独のラジオボタンはそのまま
            result.push(field)
          }
          processedNames.add(`radio:${field.name}`)
        }
      } else if (field.type === 'checkbox' && field.name) {
        if (!processedNames.has(`checkbox:${field.name}`)) {
          const group = checkboxGroups.get(field.name)!
          if (group.length > 1) {
            // グループ化（複数選択可能）
            result.push({
              type: 'checkbox',
              name: field.name,
              label: group[0].label || field.name,
              fields: group,
              required: group.some(f => f.required)
            })
          } else {
            // 単独のチェックボックスはそのまま
            result.push(field)
          }
          processedNames.add(`checkbox:${field.name}`)
        }
      } else {
        result.push(field)
      }
    })

    return result
  }, [inputFields])

  // グループかどうかの判定
  const isFieldGroup = (item: FormField | FieldGroup): item is FieldGroup => {
    return 'fields' in item && Array.isArray(item.fields)
  }

  // 一括入力用のデータを生成
  const getBulkInputData = () => {
    const result: Array<{ selector: string, value: string }> = []

    groupedFields.forEach(item => {
      if (isFieldGroup(item)) {
        // グループの場合: 選択されたオプションのみ
        item.fields.forEach(field => {
          const value = editableValues[field.cssSelector]
          if (value === 'selected' || value === field.value) {
            result.push({ selector: field.cssSelector, value: field.value || 'on' })
          }
        })
      } else {
        const value = editableValues[item.cssSelector] ?? getSuggestedValue(item)
        if (value) {
          result.push({ selector: item.cssSelector, value })
        }
      }
    })

    return result
  }

  const handleBulkFill = () => {
    const data = getBulkInputData()
    if (data.length > 0) {
      onFillAllFields(data)
    }
  }

  const handleValueChange = (selector: string, value: string) => {
    setEditableValues(prev => ({ ...prev, [selector]: value }))
  }

  return (
    <div className="text-xs">
      {/* フォーム選択タブ */}
      {forms.length > 1 && (
        <div className="flex gap-1 mb-2 overflow-x-auto pb-1">
          {forms.map((f, i) => (
            <button
              key={i}
              onClick={() => {
                setSelectedFormIndex(i)
                setEditableValues({})
              }}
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

      {/* フォーム情報 */}
      <div className="mb-3 p-2 bg-gray-50 rounded text-[11px]">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-gray-500">セレクタ:</span>
            <code className="ml-1 text-gray-700">{form.cssSelector}</code>
          </div>
          <span className="text-gray-400">{form.method || 'GET'}</span>
        </div>
        {form.action && (
          <div className="mt-0.5 truncate">
            <span className="text-gray-500">送信先:</span>
            <span className="ml-1 text-gray-700">{form.action}</span>
          </div>
        )}
      </div>

      {/* 一括入力ボタン */}
      {inputFields.length > 0 && (
        <div className="mb-3 flex gap-2">
          <button
            onClick={() => setShowBulkInput(!showBulkInput)}
            className={clsx(
              'flex-1 px-3 py-1.5 rounded font-medium',
              showBulkInput
                ? 'bg-gray-200 text-gray-700'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
            )}
          >
            {showBulkInput ? '編集モードを閉じる' : '一括入力モード'}
          </button>
          {showBulkInput && (
            <button
              onClick={handleBulkFill}
              className="px-4 py-1.5 bg-primary-600 text-white rounded font-medium hover:bg-primary-700"
            >
              全て入力
            </button>
          )}
        </div>
      )}

      {/* フィールド一覧 */}
      <div className="space-y-2">
        {groupedFields.map((item, idx) => {
          if (isFieldGroup(item)) {
            // ラジオボタン/チェックボックスグループの表示
            const selectedFields = item.fields.filter(f =>
              editableValues[f.cssSelector] === 'selected' || editableValues[f.cssSelector] === f.value
            )
            const hasSelection = selectedFields.length > 0 || item.fields.some(f => f.checked)

            return (
              <div key={`group-${item.name}-${idx}`} className="border border-gray-200 rounded p-2">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-gray-700">{item.label}</span>
                    {item.required && <span className="text-red-500 text-[10px]">*必須</span>}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-gray-400">
                      {item.type === 'radio' ? '単一選択' : '複数選択'}
                    </span>
                    {hasSelection && (
                      <span className="px-1 py-0.5 bg-green-100 text-green-700 rounded text-[10px]">選択済</span>
                    )}
                  </div>
                </div>

                {/* オプション一覧 */}
                <div className="space-y-1.5 ml-1">
                  {item.fields.map((field, fieldIdx) => {
                    const isSelected = editableValues[field.cssSelector] === 'selected' ||
                      editableValues[field.cssSelector] === field.value ||
                      (field.checked && editableValues[field.cssSelector] === undefined)
                    const optionLabel = field.label || field.value || `オプション${fieldIdx + 1}`

                    return (
                      <label
                        key={field.cssSelector}
                        className={clsx(
                          'flex items-center gap-2 p-1.5 rounded cursor-pointer',
                          isSelected ? 'bg-primary-50 border border-primary-200' : 'hover:bg-gray-50'
                        )}
                      >
                        <input
                          type={item.type}
                          name={`group-${item.name}`}
                          checked={isSelected}
                          onChange={(e) => {
                            if (item.type === 'radio') {
                              // ラジオ: 他のオプションをクリアして選択
                              const newValues = { ...editableValues }
                              item.fields.forEach(f => {
                                delete newValues[f.cssSelector]
                              })
                              if (e.target.checked) {
                                newValues[field.cssSelector] = 'selected'
                              }
                              setEditableValues(newValues)
                            } else {
                              // チェックボックス: トグル
                              handleValueChange(field.cssSelector, e.target.checked ? 'selected' : '')
                            }
                          }}
                          className={item.type === 'radio' ? '' : 'rounded'}
                        />
                        <span className={clsx(
                          'text-xs',
                          isSelected ? 'text-primary-700 font-medium' : 'text-gray-700'
                        )}>
                          {optionLabel}
                        </span>
                        {field.checked && editableValues[field.cssSelector] === undefined && (
                          <span className="text-[10px] text-gray-400">(初期値)</span>
                        )}
                      </label>
                    )
                  })}
                </div>

                {/* 通常モード時: 個別入力ボタン */}
                {!showBulkInput && (
                  <div className="mt-2 pt-2 border-t border-gray-100">
                    <div className="flex flex-wrap gap-1">
                      {item.fields.map((field, fieldIdx) => (
                        <button
                          key={field.cssSelector}
                          onClick={() => onFillField(field.cssSelector, field.value || 'on')}
                          className="px-2 py-0.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded text-[10px]"
                        >
                          {field.label || field.value || `オプション${fieldIdx + 1}`}を選択
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* セレクタ表示 */}
                <div className="mt-1 text-[10px] text-gray-400">
                  name: {item.name}
                </div>
              </div>
            )
          }

          // 通常フィールドの表示
          const field = item
          const suggested = getSuggestedValue(field)
          const currentValue = editableValues[field.cssSelector] ?? suggested
          const hasValue = field.value && field.value.trim()

          return (
            <div key={field.cssSelector || idx} className="border border-gray-200 rounded p-2">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-gray-700">
                    {field.label || field.name || field.id || `フィールド${idx + 1}`}
                  </span>
                  {field.required && <span className="text-red-500 text-[10px]">*必須</span>}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-gray-400">{field.type}</span>
                  {hasValue && (
                    <span className="px-1 py-0.5 bg-green-100 text-green-700 rounded text-[10px]">入力済</span>
                  )}
                </div>
              </div>

              {/* 現在の値を表示 */}
              {hasValue && !showBulkInput && (
                <div className="mb-1.5 text-gray-600">
                  <span className="text-gray-400">現在値:</span>
                  <code className="ml-1 bg-gray-100 px-1 rounded">{field.value}</code>
                </div>
              )}

              {/* 一括入力モード */}
              {showBulkInput ? (
                <div className="flex items-center gap-2">
                  {field.type === 'select' && field.options ? (
                    <select
                      value={currentValue}
                      onChange={(e) => handleValueChange(field.cssSelector, e.target.value)}
                      className="flex-1 px-2 py-1 border border-gray-300 rounded text-xs"
                    >
                      <option value="">-- 選択 --</option>
                      {field.options.map((opt, i) => (
                        <option key={i} value={opt.value}>{opt.label || opt.value}</option>
                      ))}
                    </select>
                  ) : field.type === 'checkbox' ? (
                    <label className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={currentValue === 'on' || currentValue === 'true' || currentValue === (field.value || 'on')}
                        onChange={(e) => handleValueChange(field.cssSelector, e.target.checked ? (field.value || 'on') : '')}
                        className="rounded"
                      />
                      <span>チェック</span>
                    </label>
                  ) : (
                    <input
                      type="text"
                      value={currentValue}
                      onChange={(e) => handleValueChange(field.cssSelector, e.target.value)}
                      placeholder={field.placeholder || '入力値を設定...'}
                      className="flex-1 px-2 py-1 border border-gray-300 rounded text-xs"
                    />
                  )}
                </div>
              ) : (
                /* 通常モード: 推奨値ボタン */
                suggested && (
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500">推奨:</span>
                    <code className="bg-gray-100 px-1 rounded truncate max-w-[150px]">{suggested}</code>
                    <button
                      onClick={() => onFillField(field.cssSelector, suggested)}
                      className="ml-auto px-2 py-0.5 bg-primary-600 text-white rounded hover:bg-primary-700"
                    >
                      入力
                    </button>
                  </div>
                )
              )}

              {/* セレクタ表示 */}
              <div className="mt-1 text-[10px] text-gray-400 truncate">
                {field.cssSelector}
              </div>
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

  const handleFillAllFields = (fields: Array<{ selector: string, value: string }>) => {
    if (!sessionId || fields.length === 0) return
    const fieldsList = fields.map(f => `- セレクタ: ${f.selector}, 値: ${f.value}`).join('\n')
    sendMessage(`以下の${fields.length}件のフィールドに順番に値を入力してください:\n${fieldsList}`)
    addToast('success', `${fields.length}件のフィールドに一括入力中...`)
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
          <FormDetailView
            forms={page.forms}
            onFillField={handleFillField}
            onFillAllFields={handleFillAllFields}
          />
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
