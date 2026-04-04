'use client'

import { useState } from 'react'
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch'
import { ZoomIn, ZoomOut, Maximize2, RotateCcw } from 'lucide-react'
import { useScreenshotStore } from '@/store/screenshotStore'

export function ScreenshotViewer() {
  const { screenshots, selectedId } = useScreenshotStore()
  const selectedScreenshot = screenshots.find((s) => s.id === selectedId)
  const [scale, setScale] = useState(1)

  if (!selectedScreenshot) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 border border-dashed border-gray-300 rounded-lg m-2">
        <p className="text-gray-400">スクリーンショットを選択してください</p>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col bg-gray-100 rounded-lg m-2 overflow-hidden">
      <TransformWrapper
        initialScale={1}
        minScale={0.1}
        maxScale={5}
        centerOnInit
        onTransformed={(_, state) => {
          setScale(state.scale)
        }}
      >
        {({ zoomIn, zoomOut, resetTransform }) => (
          <>
            <div className="flex items-center justify-between px-3 py-2 bg-white border-b border-gray-200">
              <span className="text-sm text-gray-600 truncate max-w-[200px]">
                {selectedScreenshot.filename}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => zoomOut()}
                  className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                  title="縮小"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-sm text-gray-600 w-12 text-center">
                  {Math.round(scale * 100)}%
                </span>
                <button
                  onClick={() => zoomIn()}
                  className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                  title="拡大"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={() => resetTransform()}
                  className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                  title="リセット"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    resetTransform()
                    setScale(1)
                  }}
                  className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                  title="フィット"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <TransformComponent
              wrapperClass="flex-1 !w-full !h-full"
              contentClass="flex items-center justify-center"
            >
              <img
                src={selectedScreenshot.dataUrl}
                alt={selectedScreenshot.filename}
                className="max-w-full max-h-full object-contain"
                draggable={false}
              />
            </TransformComponent>
          </>
        )}
      </TransformWrapper>
    </div>
  )
}
