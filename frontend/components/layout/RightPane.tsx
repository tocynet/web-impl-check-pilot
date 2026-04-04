'use client'

import { LayoutTree, FormInspector, LinkExplorer, ScreenshotManager, FormFiller, ViewportControl, PageBrowser } from '@/components/inspector'
import { SessionManager } from '@/components/session/SessionManager'
import { useInspectorStore } from '@/store/inspectorStore'
import { useWebSocketContext } from '@/providers'
import { useLinkStore } from '@/store/linkStore'
import { useSessionStore } from '@/store/sessionStore'
import { usePageStore } from '@/store/pageStore'
import { RefreshCw, Layout, FileText, Link2, Image, FormInput, Monitor, History, Globe } from 'lucide-react'
import clsx from 'clsx'
import type { InspectorTab } from '@/types'

interface TabConfig {
  id: InspectorTab
  label: string
  icon: React.ElementType
  count?: number
}

export function RightPane() {
  const { activeTab, setActiveTab, layoutNodes, forms, isLoadingLayout, isLoadingForms } = useInspectorStore()
  const { requestLayoutInspect, requestFormsInspect } = useWebSocketContext()
  const { links } = useLinkStore()
  const { sessions } = useSessionStore()
  const { getPageList } = usePageStore()

  const pageList = getPageList()

  const tabs: TabConfig[] = [
    { id: 'pages', label: 'ページ', icon: Globe, count: pageList.length },
    { id: 'layout', label: 'レイアウト', icon: Layout, count: layoutNodes.length },
    { id: 'forms', label: 'フォーム', icon: FileText, count: forms.length },
    { id: 'links', label: 'リンク', icon: Link2, count: links.length },
    { id: 'screenshots', label: 'スクショ管理', icon: Image },
    { id: 'formFill', label: 'フォーム入力', icon: FormInput },
    { id: 'viewport', label: '画面サイズ', icon: Monitor },
    { id: 'sessions', label: 'セッション', icon: History, count: sessions.length },
  ]

  const handleRefresh = () => {
    if (activeTab === 'layout') {
      requestLayoutInspect()
    } else if (activeTab === 'forms') {
      requestFormsInspect()
    }
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'pages':
        return <PageBrowser />
      case 'layout':
        return <LayoutTree />
      case 'forms':
        return <FormInspector />
      case 'links':
        return <LinkExplorer />
      case 'screenshots':
        return <ScreenshotManager />
      case 'formFill':
        return <FormFiller />
      case 'viewport':
        return <ViewportControl />
      case 'sessions':
        return <SessionManager />
      default:
        return <PageBrowser />
    }
  }

  const showRefresh = activeTab === 'layout' || activeTab === 'forms'

  return (
    <div className="flex flex-col h-full">
      {/* タブヘッダー */}
      <div className="flex items-center border-b border-gray-200 bg-white overflow-x-auto">
        <div className="flex items-center min-w-0">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  'flex items-center gap-1 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap',
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="ml-1 text-[10px] bg-gray-200 text-gray-600 px-1.5 rounded-full">
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        {showRefresh && (
          <button
            onClick={handleRefresh}
            disabled={isLoadingLayout || isLoadingForms}
            className="ml-auto mr-2 p-1.5 hover:bg-gray-100 rounded transition-colors disabled:opacity-50 flex-shrink-0"
            title="更新"
          >
            <RefreshCw
              className={clsx(
                'w-4 h-4',
                (isLoadingLayout || isLoadingForms) && 'animate-spin'
              )}
            />
          </button>
        )}
      </div>

      {/* タブコンテンツ */}
      <div className="flex-1 overflow-hidden">
        {renderContent()}
      </div>
    </div>
  )
}
