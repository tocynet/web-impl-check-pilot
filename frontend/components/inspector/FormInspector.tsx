'use client'

import { ChevronRight, ChevronDown, Copy } from 'lucide-react'
import { useInspectorStore } from '@/store/inspectorStore'
import { useToastStore } from '@/store/toastStore'
import { useWebSocketContext } from '@/providers'
import type { FormData, FormField } from '@/types'
import { useState } from 'react'
import clsx from 'clsx'

interface FormFieldItemProps {
  field: FormField
  onFocus: (selector: string) => void
  onCopy: (selector: string) => void
}

function FormFieldItem({ field, onFocus, onCopy }: FormFieldItemProps) {
  return (
    <div
      className="flex items-start gap-2 py-1 px-2 hover:bg-gray-50 rounded text-sm cursor-pointer group"
      onClick={() => onFocus(field.cssSelector)}
    >
      <span className="text-gray-400">├──</span>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-purple-600">{field.tagName}</span>
          <span className="text-blue-600">[{field.type}]</span>
          {field.name && <span className="text-green-600">name=&quot;{field.name}&quot;</span>}
          {field.id && <span className="text-orange-500">id=&quot;{field.id}&quot;</span>}
          <button
            onClick={(e) => {
              e.stopPropagation()
              onCopy(field.cssSelector)
            }}
            className="p-1 hover:bg-gray-200 rounded opacity-0 group-hover:opacity-100 transition-opacity"
            title="セレクタをコピー"
          >
            <Copy className="w-3 h-3" />
          </button>
        </div>

        {field.label && (
          <div className="text-xs text-gray-500 ml-4">
            └ label: {field.label}
          </div>
        )}

        {field.options && field.options.length > 0 && (
          <div className="ml-4 mt-1">
            {field.options.map((opt, i) => (
              <div key={i} className="text-xs text-gray-500">
                {i === field.options!.length - 1 ? '└──' : '├──'} option value=&quot;{opt.value}&quot; → {opt.label}
                {opt.selected && ' (selected)'}
              </div>
            ))}
          </div>
        )}

        {field.checked !== undefined && (
          <div className="text-xs text-gray-500 ml-4">
            └ checked: {field.checked ? 'true' : 'false'}
          </div>
        )}

        <div className="flex gap-2 mt-1">
          {field.required && (
            <span className="text-xs bg-red-100 text-red-600 px-1 rounded">required</span>
          )}
          {field.disabled && (
            <span className="text-xs bg-gray-100 text-gray-600 px-1 rounded">disabled</span>
          )}
          {field.placeholder && (
            <span className="text-xs text-gray-400">placeholder: &quot;{field.placeholder}&quot;</span>
          )}
        </div>
      </div>
    </div>
  )
}

interface FormGroupProps {
  form: FormData
  onFocusField: (selector: string) => void
  onCopy: (selector: string) => void
}

function FormGroup({ form, onFocusField, onCopy }: FormGroupProps) {
  const [isExpanded, setIsExpanded] = useState(true)

  return (
    <div className="border border-gray-200 rounded-lg mb-3 overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center gap-2 p-3 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        {isExpanded ? (
          <ChevronDown className="w-4 h-4" />
        ) : (
          <ChevronRight className="w-4 h-4" />
        )}
        <span className="font-medium">
          Form {form.id ? `#${form.id}` : form.name ? `[name="${form.name}"]` : '(unnamed)'}
        </span>
        {form.action && (
          <span className="text-xs text-gray-500">
            action=&quot;{form.action}&quot;
          </span>
        )}
        {form.method && (
          <span className="text-xs text-gray-500">
            method=&quot;{form.method}&quot;
          </span>
        )}
        <span className="ml-auto text-xs text-gray-400">
          {form.fields.length} fields
        </span>
      </button>

      {isExpanded && (
        <div className="p-2">
          {form.fields.map((field, index) => (
            <FormFieldItem
              key={index}
              field={field}
              onFocus={onFocusField}
              onCopy={onCopy}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function FormInspector() {
  const { forms, isLoadingForms } = useInspectorStore()
  const { addToast } = useToastStore()
  const { highlightElement, requestFormsInspect } = useWebSocketContext()

  const handleFocusField = (selector: string) => {
    highlightElement(selector)
  }

  const handleCopy = async (selector: string) => {
    try {
      await navigator.clipboard.writeText(selector)
      addToast('success', 'セレクタをコピーしました')
    } catch (err) {
      console.error('Failed to copy:', err)
      addToast('error', 'コピーに失敗しました')
    }
  }

  if (isLoadingForms) {
    return (
      <div className="flex items-center justify-center h-40">
        <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  if (forms.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-40 text-gray-400 text-sm gap-3">
        <p>フォームが見つかりません</p>
        <button
          onClick={requestFormsInspect}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm"
        >
          フォーム解析を開始
        </button>
      </div>
    )
  }

  return (
    <div className="overflow-auto p-2">
      {forms.map((form, index) => (
        <FormGroup
          key={index}
          form={form}
          onFocusField={handleFocusField}
          onCopy={handleCopy}
        />
      ))}
    </div>
  )
}
