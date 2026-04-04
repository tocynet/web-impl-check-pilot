'use client'

import { useState, useEffect } from 'react'
import { useFormInputStore } from '@/store/formInputStore'
import { useInspectorStore } from '@/store/inspectorStore'
import { useWebSocketContext } from '@/providers'
import { useConnectionStore } from '@/store/connectionStore'
import { useToastStore } from '@/store/toastStore'
import { Play, Sparkles, History, AlertCircle, Check, X } from 'lucide-react'
import clsx from 'clsx'
import type { FormInputValue } from '@/types'

// フィールド名から値を推測するルール
const VALUE_SUGGESTION_RULES: { pattern: RegExp; value: string }[] = [
  { pattern: /^(email|mail|e-mail)/i, value: 'test@example.com' },
  { pattern: /^(name|username|user_name|user-name)/i, value: 'テストユーザー' },
  { pattern: /^(first.?name|given.?name)/i, value: '太郎' },
  { pattern: /^(last.?name|family.?name|surname)/i, value: '山田' },
  { pattern: /^(full.?name)/i, value: '山田太郎' },
  { pattern: /^(phone|tel|telephone|mobile)/i, value: '090-1234-5678' },
  { pattern: /^(zip|postal|postcode)/i, value: '100-0001' },
  { pattern: /^(address|addr)/i, value: '東京都千代田区1-1-1' },
  { pattern: /^(city)/i, value: '千代田区' },
  { pattern: /^(prefecture|state|region)/i, value: '東京都' },
  { pattern: /^(country)/i, value: '日本' },
  { pattern: /^(password|pass|pwd)/i, value: 'Test1234!' },
  { pattern: /^(age)/i, value: '30' },
  { pattern: /^(company|organization|org)/i, value: '株式会社テスト' },
  { pattern: /^(department|dept)/i, value: '開発部' },
  { pattern: /^(title|position)/i, value: 'エンジニア' },
  { pattern: /^(url|website|homepage|site)/i, value: 'https://example.com' },
  { pattern: /^(message|comment|body|content|note)/i, value: 'これはテストメッセージです。' },
  { pattern: /^(search|query|q)/i, value: 'テスト検索' },
  { pattern: /^(date|birthday|birth)/i, value: '1990-01-01' },
]

function suggestValue(fieldName: string | undefined, fieldType: string): string {
  if (!fieldName) {
    // typeベースの推測
    switch (fieldType) {
      case 'email':
        return 'test@example.com'
      case 'tel':
        return '090-1234-5678'
      case 'url':
        return 'https://example.com'
      case 'number':
        return '100'
      case 'date':
        return '2024-01-01'
      case 'password':
        return 'Test1234!'
      default:
        return 'テスト値'
    }
  }

  for (const rule of VALUE_SUGGESTION_RULES) {
    if (rule.pattern.test(fieldName)) {
      return rule.value
    }
  }

  return 'テスト値'
}

export function FormFiller() {
  const { forms } = useInspectorStore()
  const { currentValues, selectedFormSelector, inputHistory, isLoading, isFilling, lastError, setCurrentValues, updateFieldValue, setSelectedFormSelector, addHistory, setFilling, clearCurrentValues } = useFormInputStore()
  const { sendMessage } = useWebSocketContext()
  const { sessionId } = useConnectionStore()
  const { addToast } = useToastStore()

  const [showHistory, setShowHistory] = useState(false)

  // フォーム選択時に値を生成
  const handleSelectForm = (formSelector: string) => {
    const form = forms.find((f) => f.cssSelector === formSelector)
    if (!form) return

    setSelectedFormSelector(formSelector)

    const values: FormInputValue[] = form.fields
      .filter((f) => !['submit', 'button', 'reset', 'hidden'].includes(f.type))
      .map((field) => ({
        fieldId: field.id || field.name || field.cssSelector,
        fieldName: field.name,
        fieldType: field.type,
        cssSelector: field.cssSelector,
        suggestedValue: suggestValue(field.name || field.id, field.type),
      }))

    setCurrentValues(values)
  }

  // サンプル値を再生成
  const handleRegenerateValues = () => {
    if (!selectedFormSelector) return
    handleSelectForm(selectedFormSelector)
    addToast('success', 'サンプル値を再生成しました')
  }

  // フォームに一括入力
  const handleFillForm = async () => {
    if (!sessionId || !selectedFormSelector || currentValues.length === 0) return

    setFilling(true)

    const fillInstructions = currentValues
      .map((v) => `- ${v.cssSelector}: "${v.suggestedValue}"`)
      .join('\n')

    sendMessage(
      `以下のフォームフィールドに値を入力してください。fillツールを使用して各フィールドに値を設定してください。\n\nフォーム: ${selectedFormSelector}\n\n入力値:\n${fillInstructions}`
    )

    // 履歴に追加
    addHistory({
      id: `history-${Date.now()}`,
      formId: selectedFormSelector,
      formName: forms.find((f) => f.cssSelector === selectedFormSelector)?.name,
      sessionId,
      fields: currentValues.map((v) => ({ ...v, inputtedAt: new Date() })),
      timestamp: new Date(),
      success: true,
    })

    addToast('success', 'フォームに値を入力中...')
    setFilling(false)
  }

  // 履歴から値を復元
  const handleRestoreFromHistory = (historyId: string) => {
    const history = inputHistory.find((h) => h.id === historyId)
    if (!history) return

    setSelectedFormSelector(history.formId)
    setCurrentValues(history.fields)
    setShowHistory(false)
    addToast('success', '履歴から値を復元しました')
  }

  if (forms.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-40 text-gray-400 text-sm">
        <AlertCircle className="w-8 h-8 mb-2" />
        <p>フォームが見つかりません</p>
        <p className="text-xs mt-1">「フォーム」タブで解析を実行してください</p>
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto p-3">
      {/* フォーム選択 */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">フォームを選択</label>
        <select
          value={selectedFormSelector || ''}
          onChange={(e) => handleSelectForm(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        >
          <option value="">-- 選択してください --</option>
          {forms.map((form, idx) => (
            <option key={form.cssSelector} value={form.cssSelector}>
              {form.name || form.id || `Form ${idx + 1}`} ({form.fields.length} fields)
            </option>
          ))}
        </select>
      </div>

      {/* アクションボタン */}
      {selectedFormSelector && (
        <div className="flex gap-2 mb-4">
          <button
            onClick={handleRegenerateValues}
            disabled={isLoading}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>再生成</span>
          </button>
          <button
            onClick={handleFillForm}
            disabled={isFilling || currentValues.length === 0}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-primary-600 text-white hover:bg-primary-700 rounded-lg transition-colors disabled:opacity-50"
          >
            <Play className="w-4 h-4" />
            <span>一括入力</span>
          </button>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className={clsx(
              'flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg transition-colors',
              showHistory ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 hover:bg-gray-200'
            )}
          >
            <History className="w-4 h-4" />
            <span>履歴</span>
          </button>
        </div>
      )}

      {/* 入力履歴 */}
      {showHistory && (
        <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
          <div className="text-sm font-medium text-gray-700 mb-2">入力履歴</div>
          {inputHistory.length === 0 ? (
            <p className="text-sm text-gray-500">履歴がありません</p>
          ) : (
            <div className="space-y-2 max-h-40 overflow-auto">
              {inputHistory.slice(0, 10).map((history) => (
                <button
                  key={history.id}
                  onClick={() => handleRestoreFromHistory(history.id)}
                  className="w-full flex items-center justify-between p-2 text-sm bg-white border border-gray-200 rounded hover:bg-gray-50"
                >
                  <div className="text-left">
                    <div className="font-medium">{history.formName || history.formId}</div>
                    <div className="text-xs text-gray-500">
                      {new Date(history.timestamp).toLocaleString('ja-JP')}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {history.success ? (
                      <Check className="w-4 h-4 text-green-600" />
                    ) : (
                      <X className="w-4 h-4 text-red-600" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* フィールド一覧 */}
      {currentValues.length > 0 && (
        <div className="space-y-2">
          <div className="text-sm font-medium text-gray-700">入力値</div>
          {currentValues.map((field) => (
            <div key={field.fieldId} className="p-2 bg-white border border-gray-200 rounded-lg">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-gray-600">
                  {field.fieldName || field.fieldId}
                </label>
                <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 rounded">
                  {field.fieldType}
                </span>
              </div>
              <input
                type="text"
                value={field.suggestedValue}
                onChange={(e) => updateFieldValue(field.fieldId, e.target.value)}
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
              />
              {field.error && (
                <p className="text-xs text-red-600 mt-1">{field.error}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* エラー表示 */}
      {lastError && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center gap-2 text-red-700">
            <AlertCircle className="w-4 h-4" />
            <span className="text-sm">{lastError}</span>
          </div>
        </div>
      )}
    </div>
  )
}
