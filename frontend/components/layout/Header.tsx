'use client'

import { Microscope, Settings, Wifi, WifiOff } from 'lucide-react'
import { useConnectionStore } from '@/store/connectionStore'
import clsx from 'clsx'

export function Header() {
  const { status, browserConnected, currentUrl } = useConnectionStore()

  return (
    <header className="h-12 flex items-center justify-between px-4 border-b border-gray-200 bg-white">
      <div className="flex items-center gap-2">
        <Microscope className="w-6 h-6 text-primary-500" />
        <h1 className="font-bold text-lg">Web Flow Sequencer</h1>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div
            className={clsx(
              'flex items-center gap-1.5 px-2 py-1 rounded text-sm',
              status === 'connected' && 'bg-green-100 text-green-700',
              status === 'connecting' && 'bg-yellow-100 text-yellow-700',
              status === 'disconnected' && 'bg-gray-100 text-gray-500',
              status === 'error' && 'bg-red-100 text-red-700'
            )}
          >
            {status === 'connected' ? (
              <Wifi className="w-4 h-4" />
            ) : (
              <WifiOff className="w-4 h-4" />
            )}
            <span>
              {status === 'connected' && 'サーバー接続中'}
              {status === 'connecting' && '接続中...'}
              {status === 'disconnected' && '未接続'}
              {status === 'error' && 'エラー'}
            </span>
          </div>

          {browserConnected && (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded text-sm bg-blue-100 text-blue-700">
              <span className="w-2 h-2 bg-blue-500 rounded-full" />
              <span className="max-w-[200px] truncate">
                {currentUrl || 'ブラウザ接続中'}
              </span>
            </div>
          )}
        </div>

        <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <Settings className="w-5 h-5 text-gray-600" />
        </button>
      </div>
    </header>
  )
}
