'use client'

import { useEffect, useState } from 'react'
import { useSessionStore, SessionSummary } from '@/store/sessionStore'
import { useConnectionStore } from '@/store/connectionStore'
import { useWebSocketContext } from '@/providers/WebSocketProvider'

export function SessionManager() {
  const { sessions, isLoading, error } = useSessionStore()
  const { sessionId: currentSessionId } = useConnectionStore()
  const { requestSessionList, loadSession, deleteSession, renameSession } = useWebSocketContext()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')

  useEffect(() => {
    requestSessionList()
  }, [requestSessionList])

  const handleLoad = (id: string) => {
    if (id !== currentSessionId) {
      loadSession(id)
    }
  }

  const handleDelete = (id: string) => {
    if (confirm('このセッションを削除しますか？')) {
      deleteSession(id)
    }
  }

  const handleStartEdit = (session: SessionSummary) => {
    setEditingId(session.id)
    setEditName(session.name || '')
  }

  const handleSaveEdit = () => {
    if (editingId && editName.trim()) {
      renameSession(editingId, editName.trim())
    }
    setEditingId(null)
    setEditName('')
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditName('')
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleString('ja-JP', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (isLoading) {
    return (
      <div className="p-4 text-center text-gray-400">
        <div className="animate-spin inline-block w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full" />
        <p className="mt-2 text-sm">読み込み中...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4 text-center text-red-400">
        <p className="text-sm">{error}</p>
        <button
          onClick={requestSessionList}
          className="mt-2 px-3 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded"
        >
          再読み込み
        </button>
      </div>
    )
  }

  if (sessions.length === 0) {
    return (
      <div className="p-4 text-center text-gray-400">
        <p className="text-sm">保存されたセッションがありません</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-200">セッション履歴</h3>
          <button
            onClick={requestSessionList}
            className="p-1 text-gray-400 hover:text-gray-200"
            title="更新"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="divide-y divide-gray-700">
          {sessions.map((session) => (
            <div
              key={session.id}
              className={`p-3 hover:bg-gray-700/50 cursor-pointer ${
                session.id === currentSessionId ? 'bg-primary-900/30 border-l-2 border-primary-500' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                {editingId === session.id ? (
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 px-2 py-1 text-sm bg-gray-600 border border-gray-500 rounded focus:outline-none focus:border-primary-500"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveEdit()
                        if (e.key === 'Escape') handleCancelEdit()
                      }}
                    />
                    <button
                      onClick={handleSaveEdit}
                      className="p-1 text-green-400 hover:text-green-300"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      className="p-1 text-gray-400 hover:text-gray-300"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex-1 min-w-0" onClick={() => handleLoad(session.id)}>
                      <p className="text-sm font-medium text-gray-200 truncate">
                        {session.name || 'セッション'}
                      </p>
                      <p className="text-xs text-gray-400 truncate mt-0.5">
                        {session.pageCount > 0 ? `${session.pageCount}ページ` : '(ページなし)'}
                      </p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                        <span>{formatDate(session.createdAt)}</span>
                        {session.screenshotCount > 0 && (
                          <span title="スクリーンショット">
                            <span className="inline-flex items-center gap-0.5">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                              </svg>
                              {session.screenshotCount}
                            </span>
                          </span>
                        )}
                        {session.linkCount > 0 && (
                          <span title="リンク">
                            <span className="inline-flex items-center gap-0.5">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                              </svg>
                              {session.linkCount}
                            </span>
                          </span>
                        )}
                        {session.formCount > 0 && (
                          <span title="フォーム">
                            <span className="inline-flex items-center gap-0.5">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                              {session.formCount}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleStartEdit(session)
                        }}
                        className="p-1 text-gray-400 hover:text-gray-200"
                        title="名前を変更"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDelete(session.id)
                        }}
                        className="p-1 text-gray-400 hover:text-red-400"
                        title="削除"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
