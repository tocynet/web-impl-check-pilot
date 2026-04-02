'use client'

import { Menu, Trash2, Image } from 'lucide-react'
import { useScreenshotStore } from '@/store/screenshotStore'
import clsx from 'clsx'

export function ScreenshotDrawer() {
  const {
    screenshots,
    selectedId,
    isDrawerOpen,
    toggleDrawer,
    selectScreenshot,
    deleteScreenshot,
    deleteAllScreenshots,
  } = useScreenshotStore()

  return (
    <div className="border-t border-gray-200 bg-white">
      <button
        onClick={toggleDrawer}
        className="w-full flex items-center justify-between px-3 py-2 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Menu className="w-4 h-4" />
          <span className="text-sm font-medium">
            スクショ一覧 ({screenshots.length}件)
          </span>
        </div>
        <span
          className={clsx(
            'text-gray-400 transition-transform',
            isDrawerOpen && 'rotate-180'
          )}
        >
          ▼
        </span>
      </button>

      <div
        className={clsx(
          'overflow-hidden transition-all duration-300 ease-in-out',
          isDrawerOpen ? 'max-h-[300px]' : 'max-h-0'
        )}
      >
        <div className="border-t border-gray-200">
          {screenshots.length > 0 && (
            <div className="flex justify-end p-2 border-b border-gray-100">
              <button
                onClick={deleteAllScreenshots}
                className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                全て削除
              </button>
            </div>
          )}

          <div className="overflow-y-auto max-h-[240px]">
            {screenshots.length === 0 ? (
              <div className="p-4 text-center text-gray-400 text-sm">
                スクリーンショットがありません
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {screenshots.map((screenshot) => (
                  <div
                    key={screenshot.id}
                    className={clsx(
                      'flex items-center gap-3 p-2 hover:bg-gray-50 cursor-pointer transition-colors',
                      selectedId === screenshot.id && 'bg-primary-50'
                    )}
                    onClick={() => selectScreenshot(screenshot.id)}
                  >
                    <div className="w-16 h-10 bg-gray-200 rounded overflow-hidden flex-shrink-0">
                      {screenshot.dataUrl ? (
                        <img
                          src={screenshot.dataUrl}
                          alt={screenshot.filename}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Image className="w-4 h-4 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{screenshot.filename}</p>
                      <p className="text-xs text-gray-400">
                        {new Date(screenshot.timestamp).toLocaleString('ja-JP')}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteScreenshot(screenshot.id)
                      }}
                      className="p-1 hover:bg-red-100 rounded text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
