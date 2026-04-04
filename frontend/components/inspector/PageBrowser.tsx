'use client'

import { useState } from 'react'
import { usePageStore } from '@/store/pageStore'
import { useInspectorStore } from '@/store/inspectorStore'
import { Globe, Layout, FileText, Image, ChevronRight, ChevronDown, Clock, ExternalLink } from 'lucide-react'
import clsx from 'clsx'
import type { PageData } from '@/types'

interface PageItemProps {
  page: PageData
  isSelected: boolean
  isActive: boolean
  onSelect: (url: string) => void
}

function PageItem({ page, isSelected, isActive, onSelect }: PageItemProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const formatDate = (date: Date | string) => {
    const d = new Date(date)
    return d.toLocaleString('ja-JP', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // URLからドメインとパスを抽出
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

  const toggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsExpanded(!isExpanded)
  }

  return (
    <div className="border-b border-gray-100 last:border-b-0">
      <div
        onClick={() => onSelect(page.url)}
        className={clsx(
          'px-3 py-2 cursor-pointer hover:bg-gray-50 transition-colors',
          isSelected && 'bg-primary-50 border-l-2 border-primary-500',
          isActive && !isSelected && 'bg-green-50'
        )}
      >
        <div className="flex items-center gap-2">
          <button
            onClick={toggleExpand}
            className="p-0.5 hover:bg-gray-200 rounded"
          >
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            )}
          </button>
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
        </div>

        <div className="flex items-center gap-3 mt-1 ml-7 text-xs text-gray-500">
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

      {/* 展開時の詳細 */}
      {isExpanded && (
        <div className="px-4 py-2 bg-gray-50 border-t border-gray-100">
          <div className="space-y-2 text-xs">
            {/* スクリーンショット一覧 */}
            {page.screenshots.length > 0 && (
              <div>
                <div className="font-medium text-gray-600 mb-1 flex items-center gap-1">
                  <Image className="w-3 h-3" />
                  スクリーンショット ({page.screenshots.length})
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {page.screenshots.map((ss) => (
                    <div
                      key={ss.id}
                      className="flex-shrink-0 w-20 h-14 bg-white border border-gray-200 rounded overflow-hidden"
                    >
                      {ss.dataUrl ? (
                        <img
                          src={ss.dataUrl}
                          alt={ss.filename}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                          <Image className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* レイアウト情報 */}
            {page.layoutNodes.length > 0 && (
              <div>
                <div className="font-medium text-gray-600 mb-1 flex items-center gap-1">
                  <Layout className="w-3 h-3" />
                  レイアウト ({page.layoutNodes.length}要素)
                </div>
                <div className="flex flex-wrap gap-1">
                  {page.layoutNodes.slice(0, 5).map((node) => (
                    <span
                      key={node.id}
                      className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-gray-600"
                    >
                      {node.tagName}
                    </span>
                  ))}
                  {page.layoutNodes.length > 5 && (
                    <span className="px-1.5 py-0.5 text-gray-400">
                      +{page.layoutNodes.length - 5}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* フォーム情報 */}
            {page.forms.length > 0 && (
              <div>
                <div className="font-medium text-gray-600 mb-1 flex items-center gap-1">
                  <FileText className="w-3 h-3" />
                  フォーム ({page.forms.length})
                </div>
                <div className="space-y-1">
                  {page.forms.map((form, idx) => (
                    <div
                      key={idx}
                      className="px-2 py-1 bg-white border border-gray-200 rounded"
                    >
                      <span className="text-gray-700">
                        {form.name || form.id || `フォーム ${idx + 1}`}
                      </span>
                      <span className="text-gray-400 ml-2">
                        ({form.fields.length}フィールド)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* データがない場合 */}
            {page.screenshots.length === 0 && page.layoutNodes.length === 0 && page.forms.length === 0 && (
              <div className="text-gray-400 py-2 text-center">
                このページにはまだデータがありません
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function PageBrowser() {
  const { pages, selectedPageUrl, activePageUrl, selectPage, getPageList } = usePageStore()
  const { setLayoutNodes, setForms } = useInspectorStore()

  const pageList = getPageList()

  const handleSelectPage = (url: string) => {
    selectPage(url)
    const page = pages[url]
    if (page) {
      // 選択したページのデータをインスペクターストアに反映
      setLayoutNodes(page.layoutNodes)
      setForms(page.forms)
    }
  }

  if (pageList.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400 p-4">
        <Globe className="w-12 h-12 mb-3" />
        <p className="text-sm font-medium">ページがありません</p>
        <p className="text-xs mt-1 text-center">
          ブラウザでページを開くと<br />
          ここに表示されます
        </p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* ヘッダー */}
      <div className="px-3 py-2 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">
            ページ一覧 ({pageList.length})
          </span>
        </div>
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
