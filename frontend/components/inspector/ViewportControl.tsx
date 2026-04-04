'use client'

import { useState } from 'react'
import { useViewportStore } from '@/store/viewportStore'
import { useWebSocketContext } from '@/providers'
import { useConnectionStore } from '@/store/connectionStore'
import { useToastStore } from '@/store/toastStore'
import { VIEWPORT_PRESETS, ViewportPreset } from '@/types'
import { Monitor, Tablet, Smartphone, RotateCw, Check } from 'lucide-react'
import clsx from 'clsx'

const categoryIcons = {
  desktop: Monitor,
  tablet: Tablet,
  mobile: Smartphone,
  custom: Monitor,
}

const categoryLabels = {
  desktop: 'デスクトップ',
  tablet: 'タブレット',
  mobile: 'モバイル',
}

export function ViewportControl() {
  const { currentViewport, customWidth, customHeight, isChanging, setCurrentViewport, setCustomSize, setChangingStatus } = useViewportStore()
  const { sessionId } = useConnectionStore()
  const { addToast } = useToastStore()
  const { sendMessage } = useWebSocketContext()

  const [showCustom, setShowCustom] = useState(false)
  const [tempWidth, setTempWidth] = useState(customWidth)
  const [tempHeight, setTempHeight] = useState(customHeight)

  const groupedPresets = VIEWPORT_PRESETS.reduce((acc, preset) => {
    if (!acc[preset.category]) {
      acc[preset.category] = []
    }
    acc[preset.category].push(preset)
    return acc
  }, {} as Record<string, ViewportPreset[]>)

  const handleSelectPreset = async (preset: ViewportPreset) => {
    if (!sessionId) {
      addToast('error', 'セッションが接続されていません')
      return
    }

    setChangingStatus(true)
    setCurrentViewport(preset)

    const mobileParam = preset.isMobile ? ', mobile: true' : ''
    const touchParam = preset.hasTouch ? ', touch: true' : ''
    const scaleParam = preset.deviceScaleFactor ? `, deviceScaleFactor: ${preset.deviceScaleFactor}` : ''

    sendMessage(
      `ブラウザのビューポートサイズを ${preset.width}x${preset.height} に変更してください。emulateツールを使用して、viewport='${preset.width}x${preset.height}'${mobileParam}${touchParam}${scaleParam} を設定してください。`
    )

    addToast('success', `画面サイズを ${preset.name} に変更中...`)
    setChangingStatus(false)
  }

  const handleCustomApply = () => {
    if (tempWidth < 320 || tempHeight < 240) {
      addToast('error', '最小サイズは320x240です')
      return
    }

    setCustomSize(tempWidth, tempHeight)
    const customPreset: ViewportPreset = {
      id: 'custom',
      name: `カスタム (${tempWidth}×${tempHeight})`,
      width: tempWidth,
      height: tempHeight,
      category: 'custom',
    }
    handleSelectPreset(customPreset)
    setShowCustom(false)
  }

  const handleRotate = () => {
    if (currentViewport) {
      const rotated: ViewportPreset = {
        ...currentViewport,
        width: currentViewport.height,
        height: currentViewport.width,
        name: `${currentViewport.name} (回転)`,
      }
      handleSelectPreset(rotated)
    }
  }

  const handleReset = () => {
    if (!sessionId) return

    setCurrentViewport(null)
    sendMessage(
      'ブラウザのビューポートをデフォルトサイズにリセットしてください。emulateツールを使用して、viewport=""（空文字）を設定してください。'
    )
    addToast('success', '画面サイズをリセットしました')
  }

  return (
    <div className="h-full overflow-auto p-3">
      {/* 現在のビューポート */}
      {currentViewport && (
        <div className="mb-4 p-3 bg-primary-50 border border-primary-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-primary-700">現在の画面サイズ</div>
              <div className="text-lg font-bold text-primary-900">
                {currentViewport.width} × {currentViewport.height}
              </div>
              <div className="text-xs text-primary-600">{currentViewport.name}</div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleRotate}
                className="p-2 hover:bg-primary-100 rounded-lg transition-colors"
                title="回転"
              >
                <RotateCw className="w-4 h-4 text-primary-600" />
              </button>
              <button
                onClick={handleReset}
                className="px-3 py-1 text-xs bg-white border border-primary-300 text-primary-700 rounded hover:bg-primary-50"
              >
                リセット
              </button>
            </div>
          </div>
        </div>
      )}

      {/* カスタムサイズ */}
      <div className="mb-4">
        <button
          onClick={() => setShowCustom(!showCustom)}
          className="w-full px-3 py-2 text-sm text-left bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200"
        >
          カスタムサイズを指定...
        </button>

        {showCustom && (
          <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex items-center gap-2 mb-2">
              <input
                type="number"
                value={tempWidth}
                onChange={(e) => setTempWidth(Number(e.target.value))}
                className="w-24 px-2 py-1 text-sm border border-gray-300 rounded"
                min={320}
                placeholder="幅"
              />
              <span className="text-gray-500">×</span>
              <input
                type="number"
                value={tempHeight}
                onChange={(e) => setTempHeight(Number(e.target.value))}
                className="w-24 px-2 py-1 text-sm border border-gray-300 rounded"
                min={240}
                placeholder="高さ"
              />
              <button
                onClick={handleCustomApply}
                disabled={isChanging}
                className="px-3 py-1 text-sm bg-primary-600 text-white rounded hover:bg-primary-700 disabled:opacity-50"
              >
                適用
              </button>
            </div>
          </div>
        )}
      </div>

      {/* プリセット一覧 */}
      {(['desktop', 'tablet', 'mobile'] as const).map((category) => {
        const Icon = categoryIcons[category]
        const presets = groupedPresets[category] || []

        return (
          <div key={category} className="mb-4">
            <div className="flex items-center gap-2 mb-2 text-sm font-medium text-gray-700">
              <Icon className="w-4 h-4" />
              <span>{categoryLabels[category]}</span>
            </div>
            <div className="grid grid-cols-1 gap-1">
              {presets.map((preset) => {
                const isSelected = currentViewport?.id === preset.id
                return (
                  <button
                    key={preset.id}
                    onClick={() => handleSelectPreset(preset)}
                    disabled={isChanging}
                    className={clsx(
                      'flex items-center justify-between px-3 py-2 text-sm rounded-lg border transition-colors text-left',
                      isSelected
                        ? 'bg-primary-50 border-primary-300 text-primary-700'
                        : 'bg-white border-gray-200 hover:bg-gray-50 text-gray-700'
                    )}
                  >
                    <span>{preset.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">
                        {preset.width}×{preset.height}
                      </span>
                      {isSelected && <Check className="w-4 h-4 text-primary-600" />}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
