'use client'

import { useEffect } from 'react'
import { Header } from '@/components/layout'
import { StatusBar } from '@/components/layout/StatusBar'
import { MainContent } from '@/components/layout/MainContent'
import { PermissionDialogContainer } from '@/components/permissions'
import { ToastContainer } from '@/components/ui'
import { WebSocketProvider } from '@/providers'
import { useConnectionStore } from '@/store/connectionStore'
import { useToastStore } from '@/store/toastStore'
import { generateId } from '@/lib/utils'

export default function Home() {
  const { setSessionId } = useConnectionStore()
  const { toasts, removeToast } = useToastStore()

  useEffect(() => {
    // 新しいセッションIDを生成
    setSessionId(generateId())
  }, [setSessionId])

  return (
    <WebSocketProvider>
      <div className="h-screen flex flex-col">
        <Header />
        <div className="flex-1 overflow-hidden pb-10">
          <MainContent />
        </div>
        {/* ステータスバー（画面下部固定） */}
        <StatusBar />
        {/* パーミッション承認ダイアログ */}
        <PermissionDialogContainer />
        {/* トースト通知 */}
        <ToastContainer toasts={toasts} onRemove={removeToast} />
      </div>
    </WebSocketProvider>
  )
}
