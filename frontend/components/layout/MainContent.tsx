'use client'

import { LinkExplorer, PageBrowser, ViewportControl } from '@/components/inspector'
import { SessionManager } from '@/components/session/SessionManager'
import { useInspectorStore } from '@/store/inspectorStore'
import { useLinkStore } from '@/store/linkStore'
import { useSessionStore } from '@/store/sessionStore'
import { usePageStore } from '@/store/pageStore'
import { Link2, Globe, Monitor, History } from 'lucide-react'
import clsx from 'clsx'
import type { InspectorTab } from '@/types'

interface TabConfig {
  id: InspectorTab
  label: string
  icon: React.ElementType
  count?: number
}

export function MainContent() {
  const { activeTab, setActiveTab } = useInspectorStore()
  const { links } = useLinkStore()
  const { sessions } = useSessionStore()
  const { getPageList } = usePageStore()

  const pageList = getPageList()

  const tabs: TabConfig[] = [
    { id: 'links', label: 'リンク', icon: Link2, count: links.length },
    { id: 'pages', label: 'ページ', icon: Globe, count: pageList.length },
    { id: 'viewport', label: '画面サイズ', icon: Monitor },
    { id: 'sessions', label: 'セッション', icon: History, count: sessions.length },
  ]

  const renderContent = () => {
    switch (activeTab) {
      case 'links':
        return <LinkExplorer />
      case 'pages':
        return <PageBrowser />
      case 'viewport':
        return <ViewportControl />
      case 'sessions':
        return <SessionManager />
      default:
        return <LinkExplorer />
    }
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* タブヘッダー */}
      <div className="flex items-center border-b border-gray-200 bg-gray-50 overflow-x-auto">
        <div className="flex items-center min-w-0">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  'flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600 bg-white'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                )}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="ml-1 text-xs bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded-full">
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* タブコンテンツ */}
      <div className="flex-1 overflow-hidden">
        {renderContent()}
      </div>
    </div>
  )
}
