'use client'

import { useState } from 'react'
import { usePermissionStore, PermissionRequest } from '@/store/permissionStore'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4001'

interface PermissionDialogProps {
  request: PermissionRequest
  onClose: () => void
}

function PermissionDialog({ request, onClose }: PermissionDialogProps) {
  const [isLoading, setIsLoading] = useState(false)
  const { removeRequest } = usePermissionStore()

  const handleApprove = async (addToAutoApprove: boolean = false) => {
    setIsLoading(true)
    try {
      const response = await fetch(`${BACKEND_URL}/api/permissions/${request.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addToAutoApprove }),
      })

      if (response.ok) {
        removeRequest(request.id)
        onClose()
      }
    } catch (error) {
      console.error('Failed to approve:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeny = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`${BACKEND_URL}/api/permissions/${request.id}/deny`, {
        method: 'POST',
      })

      if (response.ok) {
        removeRequest(request.id)
        onClose()
      }
    } catch (error) {
      console.error('Failed to deny:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // 入力内容を整形して表示
  const formatInput = (input: Record<string, unknown>): string => {
    return JSON.stringify(input, null, 2)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-lg w-full mx-4 overflow-hidden">
        {/* ヘッダー */}
        <div className="bg-yellow-50 border-b border-yellow-200 px-4 py-3">
          <div className="flex items-center gap-2">
            <svg
              className="w-5 h-5 text-yellow-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <h2 className="text-lg font-semibold text-yellow-800">ツール承認リクエスト</h2>
          </div>
        </div>

        {/* コンテンツ */}
        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">ツール名</label>
            <div className="bg-gray-100 rounded px-3 py-2 font-mono text-sm">{request.toolName}</div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">説明</label>
            <div className="bg-gray-100 rounded px-3 py-2 text-sm">{request.description}</div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">入力パラメータ</label>
            <pre className="bg-gray-100 rounded px-3 py-2 text-xs overflow-auto max-h-40 font-mono">
              {formatInput(request.input)}
            </pre>
          </div>
        </div>

        {/* アクションボタン */}
        <div className="bg-gray-50 border-t px-4 py-3 flex justify-end gap-2">
          <button
            onClick={handleDeny}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
          >
            拒否
          </button>
          <button
            onClick={() => handleApprove(true)}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-50"
          >
            常に許可
          </button>
          <button
            onClick={() => handleApprove(false)}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50"
          >
            許可
          </button>
        </div>
      </div>
    </div>
  )
}

export function PermissionDialogContainer() {
  const { pendingRequests, removeRequest } = usePermissionStore()
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set())

  // デバッグログ
  console.log('PermissionDialogContainer render, pendingRequests:', pendingRequests.length, pendingRequests)

  // 表示するリクエスト（dismissされていないもの）
  const visibleRequests = pendingRequests.filter((r) => !dismissedIds.has(r.id))
  const currentRequest = visibleRequests[0]

  console.log('Visible requests:', visibleRequests.length, 'Current request:', currentRequest)

  if (!currentRequest) return null

  const handleClose = () => {
    setDismissedIds((prev) => {
      const newSet = new Set(prev)
      newSet.add(currentRequest.id)
      return newSet
    })
  }

  return <PermissionDialog request={currentRequest} onClose={handleClose} />
}
