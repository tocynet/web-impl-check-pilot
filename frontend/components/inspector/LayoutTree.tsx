'use client'

import { ChevronRight, Copy, MousePointer } from 'lucide-react'
import { useInspectorStore } from '@/store/inspectorStore'
import { useToastStore } from '@/store/toastStore'
import { useWebSocketContext } from '@/providers'
import type { LayoutNode } from '@/types'
import clsx from 'clsx'

interface LayoutTreeNodeProps {
  node: LayoutNode
  depth: number
  onHighlight: (selector: string) => void
  onCopy: (selector: string) => void
}

function LayoutTreeNode({ node, depth, onHighlight, onCopy }: LayoutTreeNodeProps) {
  const { expandedNodes, toggleNodeExpanded, highlightedSelector } = useInspectorStore()
  const isExpanded = expandedNodes.has(node.id)
  const hasChildren = node.childCount > 0

  const displayClasses = node.attributes.className
    ?.split(' ')
    .slice(0, 3)
    .map((c) => `.${c}`)
    .join('')
  const extraClassCount = (node.attributes.className?.split(' ').length || 0) - 3

  return (
    <div>
      <div
        className={clsx(
          'flex items-center gap-1 py-1 px-2 hover:bg-gray-100 rounded text-sm group',
          highlightedSelector === node.cssSelector && 'bg-primary-100'
        )}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onMouseEnter={() => onHighlight(node.cssSelector)}
        onMouseLeave={() => onHighlight('')}
      >
        <button
          onClick={() => hasChildren && toggleNodeExpanded(node.id)}
          className={clsx(
            'w-4 h-4 flex items-center justify-center transition-transform',
            !hasChildren && 'invisible',
            isExpanded && 'rotate-90'
          )}
        >
          <ChevronRight className="w-3 h-3" />
        </button>

        <span className="text-purple-600">&lt;{node.tagName}&gt;</span>

        {node.attributes.id && (
          <span className="text-blue-600">#{node.attributes.id}</span>
        )}

        {displayClasses && (
          <span className="text-green-600 truncate max-w-[150px]">
            {displayClasses}
            {extraClassCount > 0 && (
              <span className="text-gray-400"> +{extraClassCount}</span>
            )}
          </span>
        )}

        {node.attributes.ariaLabel && (
          <span className="text-orange-500 text-xs truncate max-w-[100px]">
            [{node.attributes.ariaLabel}]
          </span>
        )}

        <div className="ml-auto flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation()
              onCopy(node.cssSelector)
            }}
            className="p-1 hover:bg-gray-200 rounded"
            title="セレクタをコピー"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              // スクロール処理
            }}
            className="p-1 hover:bg-gray-200 rounded"
            title="要素にスクロール"
          >
            <MousePointer className="w-3 h-3" />
          </button>
        </div>
      </div>

      {isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
            <LayoutTreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              onHighlight={onHighlight}
              onCopy={onCopy}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function LayoutTree() {
  const { layoutNodes, isLoadingLayout, setHighlightedSelector } = useInspectorStore()
  const { addToast } = useToastStore()
  const { highlightElement, requestLayoutInspect } = useWebSocketContext()

  const handleCopy = async (selector: string) => {
    try {
      await navigator.clipboard.writeText(selector)
      addToast('success', 'セレクタをコピーしました')
    } catch (err) {
      console.error('Failed to copy:', err)
      addToast('error', 'コピーに失敗しました')
    }
  }

  const handleHighlight = (selector: string) => {
    setHighlightedSelector(selector)
    if (selector) {
      highlightElement(selector)
    }
  }

  if (isLoadingLayout) {
    return (
      <div className="flex items-center justify-center h-40">
        <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  if (layoutNodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-40 text-gray-400 text-sm gap-3">
        <p>レイアウト情報がありません</p>
        <button
          onClick={requestLayoutInspect}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm"
        >
          レイアウト解析を開始
        </button>
      </div>
    )
  }

  return (
    <div className="overflow-auto">
      {layoutNodes.map((node) => (
        <LayoutTreeNode
          key={node.id}
          node={node}
          depth={0}
          onHighlight={handleHighlight}
          onCopy={handleCopy}
        />
      ))}
    </div>
  )
}
