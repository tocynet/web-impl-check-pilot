'use client'

import { LayoutTree, FormInspector } from '@/components/inspector'
import { useInspectorStore } from '@/store/inspectorStore'
import { useWebSocket } from '@/hooks/useWebSocket'
import { RefreshCw } from 'lucide-react'
import clsx from 'clsx'

export function RightPane() {
  const { activeTab, setActiveTab, layoutNodes, forms, isLoadingLayout, isLoadingForms } = useInspectorStore()
  const { requestLayoutInspect, requestFormsInspect } = useWebSocket()

  const handleRefresh = () => {
    if (activeTab === 'layout') {
      requestLayoutInspect()
    } else {
      requestFormsInspect()
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* タブヘッダー */}
      <div className="flex items-center border-b border-gray-200 bg-white">
        <button
          onClick={() => setActiveTab('layout')}
          className={clsx(
            'px-4 py-2 text-sm font-medium border-b-2 transition-colors',
            activeTab === 'layout'
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          )}
        >
          レイアウト要素 ({layoutNodes.length})
        </button>
        <button
          onClick={() => setActiveTab('forms')}
          className={clsx(
            'px-4 py-2 text-sm font-medium border-b-2 transition-colors',
            activeTab === 'forms'
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          )}
        >
          フォーム要素 ({forms.length})
        </button>
        <button
          onClick={handleRefresh}
          disabled={isLoadingLayout || isLoadingForms}
          className="ml-auto mr-2 p-1.5 hover:bg-gray-100 rounded transition-colors disabled:opacity-50"
          title="更新"
        >
          <RefreshCw
            className={clsx(
              'w-4 h-4',
              (isLoadingLayout || isLoadingForms) && 'animate-spin'
            )}
          />
        </button>
      </div>

      {/* タブコンテンツ */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'layout' ? <LayoutTree /> : <FormInspector />}
      </div>
    </div>
  )
}
